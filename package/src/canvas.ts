import type { color } from "@/data/color";

export class canvas {
	readonly element: HTMLCanvasElement;
	readonly context: WebGL2RenderingContext;
	readonly width: number;
	readonly height: number;
	readonly pixels: Uint32Array;
	readonly texture: WebGLTexture;
	readonly byte_view: Uint8Array;
	readonly blit_program: WebGLProgram;
	readonly fullscreen_buffer: WebGLBuffer;
	readonly shader_quad_buffer: WebGLBuffer;
	readonly fbo: WebGLFramebuffer;
	readonly backdrop_tex: WebGLTexture;

	constructor(element: HTMLCanvasElement) {
		this.element = element;
		const context = element.getContext("webgl2", {
			alpha: true,
			antialias: false,
			preserveDrawingBuffer: true,
		});
		if (!context) throw new Error("WebGL2 not supported");
		this.context = context;
		this.width = element.width;
		this.height = element.height;
		this.pixels = new Uint32Array(this.width * this.height);
		this.byte_view = new Uint8Array(this.pixels.buffer);
		this.blit_program = this.create_blit_shader_program();
		this.fullscreen_buffer = context.createBuffer()!;
		context.bindBuffer(context.ARRAY_BUFFER, this.fullscreen_buffer);
		const vertices = new Float32Array([
			-1, -1, 0, 1, 1, -1, 1, 1, -1, 1, 0, 0, 1, 1, 1, 0,
		]);
		context.bufferData(context.ARRAY_BUFFER, vertices, context.STATIC_DRAW);
		this.shader_quad_buffer = context.createBuffer()!;
		context.bindBuffer(context.ARRAY_BUFFER, this.shader_quad_buffer);
		const rect_vertices = new Float32Array([
			-1, -1, 0, 1, 1, -1, 1, 1, -1, 1, 0, 0, 1, 1, 1, 0,
		]);
		context.bufferData(
			context.ARRAY_BUFFER,
			rect_vertices,
			context.STATIC_DRAW,
		);
		this.texture = this.create_empty_texture();
		this.backdrop_tex = this.create_empty_texture();
		this.fbo = context.createFramebuffer()!;
		context.bindFramebuffer(context.FRAMEBUFFER, this.fbo);
		context.framebufferTexture2D(
			context.FRAMEBUFFER,
			context.COLOR_ATTACHMENT0,
			context.TEXTURE_2D,
			this.texture,
			0,
		);
		const status = context.checkFramebufferStatus(context.FRAMEBUFFER);
		context.bindFramebuffer(context.FRAMEBUFFER, null);
		if (status !== context.FRAMEBUFFER_COMPLETE) {
			throw new Error(
				`Incomplete framebuffer (0x${status.toString(16)})`,
			);
		}
	}

	private create_empty_texture(): WebGLTexture {
		const tex = this.context.createTexture()!;
		this.context.bindTexture(this.context.TEXTURE_2D, tex);
		this.context.texImage2D(
			this.context.TEXTURE_2D,
			0,
			this.context.RGBA,
			this.width,
			this.height,
			0,
			this.context.RGBA,
			this.context.UNSIGNED_BYTE,
			null,
		);
		this.context.texParameteri(
			this.context.TEXTURE_2D,
			this.context.TEXTURE_MIN_FILTER,
			this.context.NEAREST,
		);
		this.context.texParameteri(
			this.context.TEXTURE_2D,
			this.context.TEXTURE_MAG_FILTER,
			this.context.NEAREST,
		);
		this.context.texParameteri(
			this.context.TEXTURE_2D,
			this.context.TEXTURE_WRAP_S,
			this.context.CLAMP_TO_EDGE,
		);
		this.context.texParameteri(
			this.context.TEXTURE_2D,
			this.context.TEXTURE_WRAP_T,
			this.context.CLAMP_TO_EDGE,
		);
		return tex;
	}

	private create_blit_shader_program(): WebGLProgram {
		const vs_source = `#version 300 es
			in vec2 a_pos;
			in vec2 a_uv;
			out vec2 v_uv;
			void main() {
				v_uv = a_uv;
				gl_Position = vec4(a_pos, 0.0, 1.0);
			}
		`;
		const fs_source = `#version 300 es
			precision mediump float;
			in vec2 v_uv;
			uniform sampler2D u_tex;
			out vec4 outColor;
			void main() {
				outColor = texture(u_tex, v_uv);
			}
		`;

		const compile = (type: number, src: string) => {
			const shader = this.context.createShader(type)!;
			this.context.shaderSource(shader, src);
			this.context.compileShader(shader);
			if (
				!this.context.getShaderParameter(
					shader,
					this.context.COMPILE_STATUS,
				)
			) {
				throw new Error(
					this.context.getShaderInfoLog(shader) || "Shader error",
				);
			}
			return shader;
		};

		const prog = this.context.createProgram()!;
		this.context.attachShader(
			prog,
			compile(this.context.VERTEX_SHADER, vs_source),
		);
		this.context.attachShader(
			prog,
			compile(this.context.FRAGMENT_SHADER, fs_source),
		);
		this.context.linkProgram(prog);
		if (!this.context.getProgramParameter(prog, this.context.LINK_STATUS)) {
			throw new Error(
				this.context.getProgramInfoLog(prog) || "Program link error",
			);
		}
		return prog;
	}

	clear(bg_color: color): void {
		this.pixels.fill(bg_color.packed);
	}

	render(): void {
		this.context.activeTexture(this.context.TEXTURE0);
		this.context.bindTexture(this.context.TEXTURE_2D, this.texture);
		this.context.texSubImage2D(
			this.context.TEXTURE_2D,
			0,
			0,
			0,
			this.width,
			this.height,
			this.context.RGBA,
			this.context.UNSIGNED_BYTE,
			this.byte_view,
		);

		/*biome-ignore lint/correctness/useHookAtTopLevel: expected */
		this.context.useProgram(this.blit_program);
		this.context.viewport(0, 0, this.width, this.height);
		this.context.uniform1i(
			this.context.getUniformLocation(this.blit_program, "u_tex"),
			0,
		);

		this.context.bindBuffer(
			this.context.ARRAY_BUFFER,
			this.fullscreen_buffer,
		);
		const pos_loc = this.context.getAttribLocation(
			this.blit_program,
			"a_pos",
		);
		const uv_loc = this.context.getAttribLocation(
			this.blit_program,
			"a_uv",
		);
		this.context.enableVertexAttribArray(pos_loc);
		this.context.vertexAttribPointer(
			pos_loc,
			2,
			this.context.FLOAT,
			false,
			16,
			0,
		);
		this.context.enableVertexAttribArray(uv_loc);
		this.context.vertexAttribPointer(
			uv_loc,
			2,
			this.context.FLOAT,
			false,
			16,
			8,
		);
		this.context.drawArrays(this.context.TRIANGLE_STRIP, 0, 4);
	}

	create_texture(): WebGLTexture {
		const tex = this.context.createTexture()!;
		this.context.bindTexture(this.context.TEXTURE_2D, tex);
		this.context.texImage2D(
			this.context.TEXTURE_2D,
			0,
			this.context.RGBA,
			1,
			1,
			0,
			this.context.RGBA,
			this.context.UNSIGNED_BYTE,
			new Uint8Array([128, 128, 128, 255]),
		);
		this.set_texture_params(this.context.NEAREST);
		return tex;
	}

	upload_texture(tex: WebGLTexture, source: TexImageSource): void {
		if (this.context.isContextLost()) return;
		this.context.bindTexture(this.context.TEXTURE_2D, tex);
		this.context.texImage2D(
			this.context.TEXTURE_2D,
			0,
			this.context.RGBA,
			this.context.RGBA,
			this.context.UNSIGNED_BYTE,
			source,
		);
		this.set_texture_params(this.context.LINEAR);
	}

	private set_texture_params(filter: number): void {
		this.context.texParameteri(
			this.context.TEXTURE_2D,
			this.context.TEXTURE_MIN_FILTER,
			filter,
		);
		this.context.texParameteri(
			this.context.TEXTURE_2D,
			this.context.TEXTURE_MAG_FILTER,
			filter,
		);
		this.context.texParameteri(
			this.context.TEXTURE_2D,
			this.context.TEXTURE_WRAP_S,
			this.context.REPEAT,
		);
		this.context.texParameteri(
			this.context.TEXTURE_2D,
			this.context.TEXTURE_WRAP_T,
			this.context.CLAMP_TO_EDGE,
		);
	}
}
