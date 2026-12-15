import type { canvas } from "@/canvas";
import {
	quad_vertex_source,
	type shader,
	type shader_instance,
	type shader_uniforms,
} from "@/data/shader";
import { entity } from "@/entity";

export class shader_rect extends entity {
	width: number;
	height: number;
	shader: shader;
	uniforms: shader_uniforms;
	time: number = 0;
	backdrop_padding: number;
	static: boolean;

	private readback_pixels: Uint32Array | null = null;
	private readback_bytes: Uint8Array | null = null;
	private static_cache: Uint32Array | null = null;

	constructor(data: {
		x?: number;
		y?: number;
		width: number;
		height: number;
		shader: shader;
		uniforms?: shader_uniforms;
		backdrop_padding?: number;
		static?: boolean;
	}) {
		super(data.x ?? 0, data.y ?? 0);
		this.width = data.width;
		this.height = data.height;
		this.shader = data.shader;
		this.uniforms = data.uniforms ?? {};
		this.backdrop_padding = data.backdrop_padding ?? 0;
		this.static = data.static ?? false;
	}

	override update(dt: number, time?: number): void {
		if (this.static) return;
		if (typeof time === "number") this.time = time;
		else this.time += dt;
		super.update(dt, time);
	}

	draw(canvas: canvas): void {
		const start_x = Math.max(0, Math.floor(this.x));
		const start_y = Math.max(0, Math.floor(this.y));
		const end_x = Math.min(canvas.width, Math.ceil(this.x + this.width));
		const end_y = Math.min(canvas.height, Math.ceil(this.y + this.height));
		const region_width = end_x - start_x;
		const region_height = end_y - start_y;
		if (region_width <= 0 || region_height <= 0) return;
		if (this.static && this.static_cache) {
			this.blit_static_cache(
				canvas,
				start_x,
				start_y,
				region_width,
				region_height,
			);
			return;
		}
		const shader: shader_instance = this.shader.instance(
			canvas,
			quad_vertex_source,
		);
		const backdrop_loc = shader.uniform("u_backdrop");
		if (backdrop_loc) {
			const pad = this.backdrop_padding;
			const ux = Math.max(0, start_x - pad);
			const uy = Math.max(0, start_y - pad);
			const uw = Math.min(canvas.width, end_x + pad) - ux;
			const uh = Math.min(canvas.height, end_y + pad) - uy;
			canvas.context.activeTexture(canvas.context.TEXTURE0);
			canvas.context.bindTexture(
				canvas.context.TEXTURE_2D,
				canvas.backdrop_tex,
			);
			canvas.context.pixelStorei(
				canvas.context.UNPACK_ROW_LENGTH,
				canvas.width,
			);
			canvas.context.pixelStorei(canvas.context.UNPACK_SKIP_PIXELS, ux);
			canvas.context.pixelStorei(canvas.context.UNPACK_SKIP_ROWS, uy);
			canvas.context.texSubImage2D(
				canvas.context.TEXTURE_2D,
				0,
				ux,
				uy,
				uw,
				uh,
				canvas.context.RGBA,
				canvas.context.UNSIGNED_BYTE,
				canvas.byte_view,
			);
			canvas.context.pixelStorei(canvas.context.UNPACK_ROW_LENGTH, 0);
			canvas.context.pixelStorei(canvas.context.UNPACK_SKIP_PIXELS, 0);
			canvas.context.pixelStorei(canvas.context.UNPACK_SKIP_ROWS, 0);
		}
		canvas.context.bindFramebuffer(canvas.context.FRAMEBUFFER, canvas.fbo);
		canvas.context.viewport(0, 0, canvas.width, canvas.height);
		shader.bind();
		shader.apply(this.uniforms);
		const rect_loc = shader.uniform("u_rect");
		if (rect_loc) {
			canvas.context.uniform4f(
				rect_loc,
				start_x / canvas.width,
				start_y / canvas.height,
				region_width / canvas.width,
				region_height / canvas.height,
			);
		}
		const time_loc = shader.uniform("u_time");
		if (time_loc) canvas.context.uniform1f(time_loc, this.time);
		const res_loc = shader.uniform("u_resolution");
		if (res_loc)
			canvas.context.uniform2f(res_loc, canvas.width, canvas.height);
		if (backdrop_loc) {
			canvas.context.activeTexture(canvas.context.TEXTURE0);
			canvas.context.bindTexture(
				canvas.context.TEXTURE_2D,
				canvas.backdrop_tex,
			);
			canvas.context.uniform1i(backdrop_loc, 0);
		}
		this.bind_quad(canvas.context, canvas.shader_quad_buffer, shader);
		canvas.context.drawArrays(canvas.context.TRIANGLE_STRIP, 0, 4);
		this.read_back(canvas, start_x, start_y, region_width, region_height);
		canvas.context.bindFramebuffer(canvas.context.FRAMEBUFFER, null);
		if (this.static) {
			this.static_cache = new Uint32Array(region_width * region_height);
			this.copy_region(
				canvas.pixels,
				this.static_cache,
				canvas.width,
				start_x,
				start_y,
				region_width,
				region_height,
				true,
			);
		}
	}

	/** Re-renders a static rect on the next frame after its uniforms changed. */
	invalidate(): void {
		this.static_cache = null;
	}

	private blit_static_cache(
		canvas: canvas,
		start_x: number,
		start_y: number,
		region_width: number,
		region_height: number,
	): void {
		this.copy_region(
			this.static_cache!,
			canvas.pixels,
			canvas.width,
			start_x,
			start_y,
			region_width,
			region_height,
			false,
		);
	}

	private copy_region(
		source: Uint32Array,
		destination: Uint32Array,
		destination_width: number,
		start_x: number,
		start_y: number,
		region_width: number,
		region_height: number,
		read: boolean,
	): void {
		for (let row = 0; row < region_height; row++) {
			const source_row = row * region_width;
			if (read) {
				destination.set(
					source.subarray(
						(start_y + row) * destination_width + start_x,
						(start_y + row) * destination_width +
						start_x +
						region_width,
					),
					source_row,
				);
			} else {
				destination.set(
					source.subarray(source_row, source_row + region_width),
					(start_y + row) * destination_width + start_x,
				);
			}
		}
	}

	private bind_quad(
		context: WebGL2RenderingContext,
		buffer: WebGLBuffer,
		shader: shader_instance,
	): void {
		context.bindBuffer(context.ARRAY_BUFFER, buffer);
		const pos_loc = shader.attrib("a_pos");
		if (pos_loc >= 0) {
			context.enableVertexAttribArray(pos_loc);
			context.vertexAttribPointer(
				pos_loc,
				2,
				context.FLOAT,
				false,
				16,
				0,
			);
		}

		const uv_loc = shader.attrib("a_uv");
		if (uv_loc >= 0) {
			context.enableVertexAttribArray(uv_loc);
			context.vertexAttribPointer(uv_loc, 2, context.FLOAT, false, 16, 8);
		}
	}

	private read_back(
		canvas: canvas,
		x: number,
		y: number,
		width: number,
		height: number,
	): void {
		const pixel_count = width * height;
		let pixels = this.readback_pixels;
		let bytes = this.readback_bytes;
		if (!pixels || !bytes || pixels.length < pixel_count) {
			pixels = new Uint32Array(pixel_count);
			bytes = new Uint8Array(pixels.buffer);
			this.readback_pixels = pixels;
			this.readback_bytes = bytes;
		}
		canvas.context.readPixels(
			x,
			y,
			width,
			height,
			canvas.context.RGBA,
			canvas.context.UNSIGNED_BYTE,
			bytes,
		);
		const destination = canvas.pixels;
		for (let row = 0; row < height; row++) {
			destination.set(
				pixels.subarray(row * width, (row + 1) * width),
				(y + row) * canvas.width + x,
			);
		}
	}
}
