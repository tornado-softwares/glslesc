import type { canvas } from "@/canvas";
import { color } from "@/data/color";
import { texture } from "@/data/texture";

export type shader_uniform_value =
	| number
	| boolean
	| string
	| color
	| texture
	| TexImageSource
	| readonly number[]
	| Float32Array;

export type shader_uniforms = Record<string, shader_uniform_value>;

export const quad_vertex_source = `#version 300 es
	in vec2 a_pos;
	in vec2 a_uv;
	out vec2 v_uv;
	out vec2 v_screenUv;
	out vec3 v_normal;
	out vec3 v_worldPosition;
	flat out float v_isMesh;
	uniform vec4 u_rect; // x, y, w, h

	void main() {
		v_uv = a_uv;
		vec2 screenPos = u_rect.xy + (a_pos * 0.5 + 0.5) * u_rect.zw;
		v_screenUv = screenPos;

	    v_normal = vec3(0.0);
		v_worldPosition = vec3(0.0);
		v_isMesh = 0.0;

		vec2 clipPos = screenPos * 2.0 - 1.0;
		gl_Position = vec4(clipPos, 0.0, 1.0);
	}
`;

type reflected_uniform = {
	type: number;
	size: number;
	location: WebGLUniformLocation;
};

type texture_slot = {
	record: texture;
	handle: WebGLTexture;
	unit: number;
	uploaded: number;
};

export class shader {
	private readonly instances = new WeakMap<
		canvas,
		Map<string, shader_instance>
	>();

	constructor(
		readonly fragment_source: string,
		readonly uniforms: shader_uniforms = {},
		readonly vertex_source: string = quad_vertex_source,
	) {}

	instance(
		c: canvas,
		vert_source: string = this.vertex_source,
	): shader_instance {
		let variants = this.instances.get(c);
		if (!variants) {
			variants = new Map();
			this.instances.set(c, variants);
		}
		let instance = variants.get(vert_source);
		if (!instance) {
			instance = new shader_instance(c, this, vert_source);
			variants.set(vert_source, instance);
		}
		return instance;
	}

	is_compiled(
		c: canvas,
		vertex_source: string = this.vertex_source,
	): boolean {
		return this.instances.get(c)?.has(vertex_source) ?? false;
	}
}

export class shader_instance {
	readonly program: WebGLProgram;
	private readonly uniforms = new Map<string, reflected_uniform>();
	private readonly attribs = new Map<string, number>();
	private readonly slots = new Map<string, texture_slot>();
	private readonly wrappers = new Map<
		string,
		{ source: string | TexImageSource; record: texture }
	>();
	private next_unit = 2;
	constructor(
		private readonly canvas: canvas,
		declaration: shader,
		vertex_source: string,
	) {
		this.program = compile_program(
			this.canvas.context,
			vertex_source,
			declaration.fragment_source,
		);
		this.reflect();
		this.bind();
		this.apply(declaration.uniforms);
	}

	bind(): void {
		this.canvas.context.useProgram(this.program);
	}

	has(name: string): boolean {
		return this.uniforms.has(name);
	}

	uniform(name: string): WebGLUniformLocation | null {
		return this.uniforms.get(name)?.location ?? null;
	}

	attrib(name: string): number {
		let location = this.attribs.get(name);
		if (location === undefined) {
			location = this.canvas.context.getAttribLocation(
				this.program,
				name,
			);
			this.attribs.set(name, location);
		}
		return location;
	}

	apply(values: shader_uniforms): void {
		for (const [name, value] of Object.entries(values)) {
			const uniform = this.uniforms.get(name);
			if (!uniform) continue;
			if (this.is_sampler(uniform.type)) {
				this.texture_slot(name, value);
			} else {
				this.set_uniform(uniform, value);
			}
		}
		for (const [name, slot] of this.slots) {
			const uniform = this.uniforms.get(name);
			if (uniform) this.bind_slot(slot, uniform.location);
		}
		this.canvas.context.activeTexture(this.canvas.context.TEXTURE0);
	}

	private reflect(): void {
		const count = this.canvas.context.getProgramParameter(
			this.program,
			this.canvas.context.ACTIVE_UNIFORMS,
		);
		for (let i = 0; i < count; i++) {
			const info = this.canvas.context.getActiveUniform(this.program, i);
			if (!info) continue;
			const name = info.name.replace(/\[0\]$/, "");
			const location = this.canvas.context.getUniformLocation(
				this.program,
				info.name,
			);
			if (!location) continue;
			this.uniforms.set(name, {
				type: info.type,
				size: info.size,
				location,
			});
		}
	}

	private set_uniform(
		uniform: reflected_uniform,
		value: shader_uniform_value,
	): void {
		switch (uniform.type) {
			case this.canvas.context.FLOAT:
				if (uniform.size > 1) {
					this.canvas.context.uniform1fv(
						uniform.location,
						to_floats(value, uniform.size),
					);
				} else {
					this.canvas.context.uniform1f(
						uniform.location,
						to_scalar(value),
					);
				}
				break;
			case this.canvas.context.FLOAT_VEC2:
				this.canvas.context.uniform2fv(
					uniform.location,
					to_floats(value, 2 * uniform.size),
				);
				break;
			case this.canvas.context.FLOAT_VEC3:
				this.canvas.context.uniform3fv(
					uniform.location,
					to_floats(value, 3 * uniform.size),
				);
				break;
			case this.canvas.context.FLOAT_VEC4:
				this.canvas.context.uniform4fv(
					uniform.location,
					to_floats(value, 4 * uniform.size),
				);
				break;
			case this.canvas.context.INT:
			case this.canvas.context.BOOL:
				if (uniform.size > 1) {
					this.canvas.context.uniform1iv(
						uniform.location,
						to_ints(value, uniform.size),
					);
				} else {
					this.canvas.context.uniform1i(
						uniform.location,
						Math.round(to_scalar(value)),
					);
				}
				break;
			case this.canvas.context.INT_VEC2:
			case this.canvas.context.BOOL_VEC2:
				this.canvas.context.uniform2iv(
					uniform.location,
					to_ints(value, 2 * uniform.size),
				);
				break;
			case this.canvas.context.INT_VEC3:
			case this.canvas.context.BOOL_VEC3:
				this.canvas.context.uniform3iv(
					uniform.location,
					to_ints(value, 3 * uniform.size),
				);
				break;
			case this.canvas.context.INT_VEC4:
			case this.canvas.context.BOOL_VEC4:
				this.canvas.context.uniform4iv(
					uniform.location,
					to_ints(value, 4 * uniform.size),
				);
				break;
			case this.canvas.context.UNSIGNED_INT:
				if (uniform.size > 1) {
					this.canvas.context.uniform1uiv(
						uniform.location,
						to_uints(value, uniform.size),
					);
				} else {
					this.canvas.context.uniform1ui(
						uniform.location,
						Math.max(0, Math.round(to_scalar(value))),
					);
				}
				break;
			case this.canvas.context.UNSIGNED_INT_VEC2:
				this.canvas.context.uniform2uiv(
					uniform.location,
					to_uints(value, 2 * uniform.size),
				);
				break;
			case this.canvas.context.UNSIGNED_INT_VEC3:
				this.canvas.context.uniform3uiv(
					uniform.location,
					to_uints(value, 3 * uniform.size),
				);
				break;
			case this.canvas.context.UNSIGNED_INT_VEC4:
				this.canvas.context.uniform4uiv(
					uniform.location,
					to_uints(value, 4 * uniform.size),
				);
				break;

			case this.canvas.context.FLOAT_MAT2:
				this.canvas.context.uniformMatrix2fv(
					uniform.location,
					false,
					to_floats(value, 4 * uniform.size),
				);
				break;
			case this.canvas.context.FLOAT_MAT3:
				this.canvas.context.uniformMatrix3fv(
					uniform.location,
					false,
					to_floats(value, 9 * uniform.size),
				);
				break;
			case this.canvas.context.FLOAT_MAT4:
				this.canvas.context.uniformMatrix4fv(
					uniform.location,
					false,
					to_floats(value, 16 * uniform.size),
				);
				break;

			default:
				break;
		}
	}

	private texture_slot(
		name: string,
		value: shader_uniform_value,
	): texture_slot {
		const record = this.texture_record(name, value);
		let slot = this.slots.get(name);
		if (!slot || slot.record !== record) {
			const unit = slot?.unit ?? this.next_unit++;
			if (slot) this.canvas.context.deleteTexture(slot.handle);
			slot = {
				record,
				handle: this.canvas.create_texture(),
				unit,
				uploaded: -1,
			};
			this.slots.set(name, slot);
		}
		return slot;
	}

	private bind_slot(
		slot: texture_slot,
		location: WebGLUniformLocation,
	): void {
		this.canvas.context.activeTexture(
			this.canvas.context.TEXTURE0 + slot.unit,
		);
		this.canvas.context.bindTexture(
			this.canvas.context.TEXTURE_2D,
			slot.handle,
		);
		if (slot.record.image && slot.uploaded !== slot.record.version) {
			this.canvas.upload_texture(slot.handle, slot.record.image);
			slot.uploaded = slot.record.version;
		}
		this.canvas.context.uniform1i(location, slot.unit);
	}

	private texture_record(name: string, value: shader_uniform_value): texture {
		if (value instanceof texture) return value;
		const source = value as string | TexImageSource;
		const wrapped = this.wrappers.get(name);
		if (wrapped && wrapped.source === source) return wrapped.record;
		const record = new texture(source);
		this.wrappers.set(name, { source, record });
		return record;
	}

	private is_sampler(type: number): boolean {
		switch (type) {
			case this.canvas.context.SAMPLER_2D:
			case this.canvas.context.SAMPLER_3D:
			case this.canvas.context.SAMPLER_CUBE:
			case this.canvas.context.SAMPLER_2D_ARRAY:
			case this.canvas.context.SAMPLER_2D_SHADOW:
			case this.canvas.context.SAMPLER_CUBE_SHADOW:
			case this.canvas.context.SAMPLER_2D_ARRAY_SHADOW:
			case this.canvas.context.INT_SAMPLER_2D:
			case this.canvas.context.INT_SAMPLER_3D:
			case this.canvas.context.INT_SAMPLER_CUBE:
			case this.canvas.context.INT_SAMPLER_2D_ARRAY:
			case this.canvas.context.UNSIGNED_INT_SAMPLER_2D:
			case this.canvas.context.UNSIGNED_INT_SAMPLER_3D:
			case this.canvas.context.UNSIGNED_INT_SAMPLER_CUBE:
			case this.canvas.context.UNSIGNED_INT_SAMPLER_2D_ARRAY:
				return true;
			default:
				return false;
		}
	}
}

function to_scalar(value: shader_uniform_value): number {
	if (typeof value === "number") return value;
	if (typeof value === "boolean") return value ? 1 : 0;
	if (typeof value === "string") {
		const parsed = Number(value);
		return Number.isNaN(parsed) ? 0 : parsed;
	}
	if (value instanceof color) return value.red / 255;
	if (Array.isArray(value) || value instanceof Float32Array) {
		const first = (value as ArrayLike<number>)[0];
		return typeof first === "number" ? first : 0;
	}
	return 0;
}

function to_floats(value: shader_uniform_value, size: number): Float32Array {
	const out = new Float32Array(size);
	if (value instanceof color) {
		const rgba = value.vec4;
		for (let i = 0; i < size; i++) out[i] = rgba[i] ?? 0;
		return out;
	}
	if (
		typeof value === "number" ||
		typeof value === "boolean" ||
		typeof value === "string"
	) {
		out.fill(to_scalar(value));
		return out;
	}
	if (Array.isArray(value) || value instanceof Float32Array) {
		const list = value as ArrayLike<number>;
		for (let i = 0; i < size; i++) out[i] = list[i] ?? 0;
		return out;
	}
	out.fill(to_scalar(value));
	return out;
}

function to_ints(value: shader_uniform_value, size: number): Int32Array {
	const floats = to_floats(value, size);
	const out = new Int32Array(size);
	if (value instanceof color) {
		const raw = value.vector4;
		for (let i = 0; i < size; i++) out[i] = raw[i] ?? 0;
		return out;
	}
	for (let i = 0; i < size; i++) out[i] = Math.round(floats[i] ?? 0);
	return out;
}

function to_uints(value: shader_uniform_value, size: number): Uint32Array {
	const ints = to_ints(value, size);
	const out = new Uint32Array(size);
	for (let i = 0; i < size; i++) out[i] = Math.max(0, ints[i] ?? 0);
	return out;
}

function compile_program(
	context: WebGL2RenderingContext,
	vertex_source: string,
	fragment_source: string,
): WebGLProgram {
	if (context.isContextLost()) {
		throw new Error("WebGL context lost.");
	}
	const compile = (type: number, src: string) => {
		const shader = context.createShader(type);
		if (!shader) throw new Error("createShader failed (context lost?)");
		context.shaderSource(shader, src);
		context.compileShader(shader);
		if (!context.getShaderParameter(shader, context.COMPILE_STATUS)) {
			const log = context.getShaderInfoLog(shader) || "(empty log)";
			const kind = type === context.VERTEX_SHADER ? "vertex" : "fragment";
			const numbered = src
				.split("\n")
				.map((line, i) => `${String(i + 1).padStart(3)}| ${line}`)
				.join("\n");
			throw new Error(
				`${kind} shader compile error:\n${log}\n\n${numbered}`,
			);
		}
		return shader;
	};

	const program = context.createProgram();
	if (!program) throw new Error("createProgram failed (context lost?)");
	context.attachShader(
		program,
		compile(context.VERTEX_SHADER, vertex_source),
	);
	context.attachShader(
		program,
		compile(context.FRAGMENT_SHADER, fragment_source),
	);
	context.linkProgram(program);
	if (!context.getProgramParameter(program, context.LINK_STATUS)) {
		throw new Error(
			`Program link error:\n${context.getProgramInfoLog(program) || "(empty log)"}`,
		);
	}
	return program;
}
