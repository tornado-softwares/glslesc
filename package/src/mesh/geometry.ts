import type { canvas } from "../canvas";
import type { shader_instance } from "../data/shader";

export type mesh_geometry_instance = {
	vertex_array: WebGLVertexArrayObject;
	count: number;
	indexed: boolean;
};

export class mesh_geometry {
	readonly positions: Float32Array;
	readonly normals: Float32Array | null;
	readonly uvs: Float32Array | null;
	readonly indices: Uint32Array | null;

	private readonly instances = new WeakMap<
		canvas,
		WeakMap<WebGLProgram, mesh_geometry_instance>
	>();

	constructor(data: {
		positions: Float32Array | readonly number[];
		normals?: Float32Array | readonly number[];
		uvs?: Float32Array | readonly number[];
		indices?: Uint32Array | readonly number[];
	}) {
		if (data.positions.length % 3 !== 0) {
			throw new Error("Mesh positions must contain XYZ triplets");
		}
		this.positions = to_float32(data.positions);
		this.normals = data.normals ? to_float32(data.normals) : null;
		this.uvs = data.uvs ? to_float32(data.uvs) : null;
		this.indices = data.indices ? new Uint32Array(data.indices) : null;
	}

	instance(canvas: canvas, shader: shader_instance): mesh_geometry_instance {
		let programs = this.instances.get(canvas);
		if (!programs) {
			programs = new WeakMap();
			this.instances.set(canvas, programs);
		}
		const cached = programs.get(shader.program);
		if (cached) return cached;
		const vertex_array = canvas.context.createVertexArray();
		if (!vertex_array) throw new Error("createVertexArray failed");
		canvas.context.bindVertexArray(vertex_array);
		this.bind_attribute(
			canvas.context,
			shader,
			"a_position",
			this.positions,
			3,
		);
		this.bind_attribute(canvas.context, shader, "a_normal", this.normals, 3);
		this.bind_attribute(canvas.context, shader, "a_uv", this.uvs, 2);
		if (this.indices) {
			const buffer = create_buffer(canvas.context);
			canvas.context.bindBuffer(
				canvas.context.ELEMENT_ARRAY_BUFFER,
				buffer,
			);
			canvas.context.bufferData(
				canvas.context.ELEMENT_ARRAY_BUFFER,
				this.indices,
				canvas.context.STATIC_DRAW,
			);
		}
		canvas.context.bindVertexArray(null);
		const instance = {
			vertex_array: vertex_array,
			count: this.indices?.length ?? this.positions.length / 3,
			indexed: this.indices !== null,
		};
		programs.set(shader.program, instance);
		return instance;
	}

	private bind_attribute(
		context: WebGL2RenderingContext,
		shader: shader_instance,
		name: string,
		data: Float32Array | null,
		size: number,
	): void {
		const location = shader.attrib(name);
		if (location < 0) return;
		if (!data) throw new Error(`Shader requires mesh attribute ${name}`);
		const buffer = create_buffer(context);
		context.bindBuffer(context.ARRAY_BUFFER, buffer);
		context.bufferData(context.ARRAY_BUFFER, data, context.STATIC_DRAW);
		context.enableVertexAttribArray(location);
		context.vertexAttribPointer(location, size, context.FLOAT, false, 0, 0);
	}
}

function to_float32(data: Float32Array | readonly number[]): Float32Array {
	return data instanceof Float32Array ? data : new Float32Array(data);
}

function create_buffer(context: WebGL2RenderingContext): WebGLBuffer {
	const buffer = context.createBuffer();
	if (!buffer) throw new Error("createBuffer failed");
	return buffer;
}
