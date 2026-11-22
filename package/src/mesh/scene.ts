import { perspective_camera } from "@/camera";
import type { canvas } from "@/canvas";
import { entity } from "@/entity";
import type { mesh } from "@/mesh";
import {
	mat3_normal_from_mat4,
	type mat4,
	mat4_identity,
	mat4_multiply,
	transform_point,
	type vec3,
} from "@/utils/math3d";

export type screen_point = {
	x: number;
	y: number;
	in_front: boolean;
};

type query_state = {
	query: WebGLQuery;
	pending: boolean;
};

type scene_target = {
	depth: WebGLRenderbuffer;
	pixels: Uint8Array;
	queries: Map<mesh, query_state>;
};

export class mesh_sub_scene extends entity {
	readonly objects: mesh[];
	readonly camera: perspective_camera;
	width: number;
	height: number;
	on_draw?: (data: { sub_scene: mesh_sub_scene }) => void;

	private readonly instances = new WeakMap<canvas, scene_target>();
	private view_projection: mat4 = mat4_identity();
	private draw_x = 0;
	private draw_y = 0;
	private draw_width = 1;
	private draw_height = 1;

	constructor(data: {
		width: number;
		height: number;
		x?: number;
		y?: number;
		objects?: mesh[];
		camera?: perspective_camera;
		on_draw?: (data: { sub_scene: mesh_sub_scene }) => void;
	}) {
		super(data.x ?? 0, data.y ?? 0);
		this.width = data.width;
		this.height = data.height;
		this.objects = data.objects ?? [];
		this.camera = data.camera ?? new perspective_camera();
		this.on_draw = data.on_draw;
	}

	add(...objects: mesh[]): void {
		this.objects.push(...objects);
	}

	override update(dt: number): void {
		for (const object of this.objects) object.update(dt);
		super.update(dt);
	}

	project(point: vec3): screen_point {
		const clip = transform_point(this.view_projection, point);
		const w = clip[3];
		if (Math.abs(w) < 0.000001) return { x: 0, y: 0, in_front: false };
		const ndc_x = clip[0] / w;
		const ndc_y = clip[1] / w;
		return {
			x: this.draw_x + (ndc_x * 0.5 + 0.5) * this.draw_width,
			y: this.draw_y + (0.5 - ndc_y * 0.5) * this.draw_height,
			in_front: w > 0,
		};
	}

	draw(canvas: canvas): void {
		const start_x = Math.max(0, Math.floor(this.x));
		const start_y = Math.max(0, Math.floor(this.y));
		const end_x = Math.min(canvas.width, Math.ceil(this.x + this.width));
		const end_y = Math.min(canvas.height, Math.ceil(this.y + this.height));
		const region_width = end_x - start_x;
		const region_height = end_y - start_y;
		if (region_width <= 0 || region_height <= 0) return;
		this.draw_x = start_x;
		this.draw_y = start_y;
		this.draw_width = region_width;
		this.draw_height = region_height;
		const target = this.instance(canvas);
		canvas.context.bindFramebuffer(canvas.context.FRAMEBUFFER, canvas.fbo);
		canvas.context.framebufferRenderbuffer(
			canvas.context.FRAMEBUFFER,
			canvas.context.DEPTH_ATTACHMENT,
			canvas.context.RENDERBUFFER,
			target.depth,
		);
		canvas.context.viewport(start_x, start_y, region_width, region_height);
		canvas.context.scissor(start_x, start_y, region_width, region_height);
		canvas.context.enable(canvas.context.SCISSOR_TEST);
		canvas.context.depthMask(true);
		canvas.context.clearColor(0, 0, 0, 0);
		canvas.context.clearDepth(1);
		canvas.context.clear(
			canvas.context.COLOR_BUFFER_BIT | canvas.context.DEPTH_BUFFER_BIT,
		);
		canvas.context.enable(canvas.context.DEPTH_TEST);
		canvas.context.depthFunc(canvas.context.LEQUAL);
		canvas.context.depthMask(true);
		canvas.context.disable(canvas.context.BLEND);
		canvas.context.enable(canvas.context.CULL_FACE);
		canvas.context.cullFace(canvas.context.BACK);
		canvas.context.frontFace(canvas.context.CW);
		const view = this.camera.view_matrix();
		const projection = this.camera.projection_matrix(
			region_width / region_height,
		);
		this.view_projection = mat4_multiply(projection, view);
		for (const object of this.objects) {
			if (object.visible)
				this.draw_mesh(canvas, object, view, projection);
		}
		this.update_visibility_queries(canvas, target, view, projection);
		canvas.context.bindVertexArray(null);
		canvas.context.readPixels(
			start_x,
			start_y,
			region_width,
			region_height,
			canvas.context.RGBA,
			canvas.context.UNSIGNED_BYTE,
			target.pixels,
		);
		canvas.context.framebufferRenderbuffer(
			canvas.context.FRAMEBUFFER,
			canvas.context.DEPTH_ATTACHMENT,
			canvas.context.RENDERBUFFER,
			null,
		);
		canvas.context.disable(canvas.context.DEPTH_TEST);
		canvas.context.disable(canvas.context.CULL_FACE);
		canvas.context.disable(canvas.context.SCISSOR_TEST);
		canvas.context.depthMask(true);
		canvas.context.bindFramebuffer(canvas.context.FRAMEBUFFER, null);
		canvas.context.viewport(0, 0, canvas.width, canvas.height);
		this.composite(
			canvas,
			target.pixels,
			start_x,
			start_y,
			region_width,
			region_height,
		);
		this.on_draw?.({ sub_scene: this });
	}

	private draw_mesh(
		canvas: canvas,
		object: mesh,
		view: mat4,
		projection: mat4,
	): void {
		const shader = object.shader.instance(canvas);
		shader.bind();
		shader.apply(object.uniforms);
		const model = object.model_matrix();
		set_matrix(canvas.context, shader.uniform("u_model"), model, 4);
		set_matrix(canvas.context, shader.uniform("u_view"), view, 4);
		set_matrix(
			canvas.context,
			shader.uniform("u_projection"),
			projection,
			4,
		);
		set_matrix(
			canvas.context,
			shader.uniform("u_normalMatrix"),
			mat3_normal_from_mat4(model),
			3,
		);
		const camera_position = shader.uniform("u_cameraPosition");
		if (camera_position) {
			canvas.context.uniform3f(
				camera_position,
				this.camera.position[0],
				this.camera.position[1],
				this.camera.position[2],
			);
		}
		const time = shader.uniform("u_time");
		if (time) canvas.context.uniform1f(time, object.time);
		const geometry = object.geometry.instance(canvas, shader);
		canvas.context.bindVertexArray(geometry.vertex_array);
		const primitive =
			object.primitive === "lines"
				? canvas.context.LINES
				: object.primitive === "line-strip"
					? canvas.context.LINE_STRIP
					: canvas.context.TRIANGLES;
		if (geometry.indexed) {
			canvas.context.drawElements(
				primitive,
				geometry.count,
				canvas.context.UNSIGNED_INT,
				0,
			);
		} else {
			canvas.context.drawArrays(primitive, 0, geometry.count);
		}
	}

	private update_visibility_queries(
		canvas: canvas,
		target: scene_target,
		view: mat4,
		projection: mat4,
	): void {
		canvas.context.colorMask(false, false, false, false);
		canvas.context.depthMask(false);
		for (const object of this.objects) {
			if (!object.track_visibility) continue;
			let state = target.queries.get(object);
			if (!state) {
				const query = canvas.context.createQuery();
				if (!query) throw new Error("createQuery failed");
				state = { query, pending: false };
				target.queries.set(object, state);
			}
			if (
				state.pending &&
				canvas.context.getQueryParameter(
					state.query,
					canvas.context.QUERY_RESULT_AVAILABLE,
				)
			) {
				object.raster_visible = Boolean(
					canvas.context.getQueryParameter(
						state.query,
						canvas.context.QUERY_RESULT,
					),
				);
				state.pending = false;
			}
			if (!object.visible) {
				object.raster_visible = false;
				continue;
			}
			if (state.pending) continue;
			canvas.context.beginQuery(
				canvas.context.ANY_SAMPLES_PASSED,
				state.query,
			);
			this.draw_mesh(canvas, object, view, projection);
			canvas.context.endQuery(canvas.context.ANY_SAMPLES_PASSED);
			state.pending = true;
		}
		canvas.context.colorMask(true, true, true, true);
		canvas.context.depthMask(true);
	}

	private composite(
		canvas: canvas,
		source: Uint8Array,
		x: number,
		y: number,
		width: number,
		height: number,
	): void {
		const destination = canvas.byte_view;
		for (let row = 0; row < height; row++) {
			for (let column = 0; column < width; column++) {
				const source_index = (row * width + column) * 4;
				const alpha = source[source_index + 3]!;
				if (alpha === 0) continue;
				const destination_index =
					((y + row) * canvas.width + x + column) * 4;
				if (alpha === 255) {
					destination[destination_index] = source[source_index]!;
					destination[destination_index + 1] =
						source[source_index + 1]!;
					destination[destination_index + 2] =
						source[source_index + 2]!;
					destination[destination_index + 3] = 255;
					continue;
				}

				const inverse_alpha = 255 - alpha;
				for (let channel = 0; channel < 3; channel++) {
					destination[destination_index + channel] = Math.round(
						(source[source_index + channel]! * alpha +
							destination[destination_index + channel]! *
								inverse_alpha) /
							255,
					);
				}
				destination[destination_index + 3] =
					alpha +
					Math.round(
						(destination[destination_index + 3]! * inverse_alpha) /
							255,
					);
			}
		}
	}

	private instance(canvas: canvas): scene_target {
		const cached = this.instances.get(canvas);
		if (cached) return cached;
		const depth = canvas.context.createRenderbuffer();
		if (!depth) throw new Error("createRenderbuffer failed");
		canvas.context.bindRenderbuffer(canvas.context.RENDERBUFFER, depth);
		canvas.context.renderbufferStorage(
			canvas.context.RENDERBUFFER,
			canvas.context.DEPTH_COMPONENT24,
			canvas.width,
			canvas.height,
		);
		canvas.context.bindRenderbuffer(canvas.context.RENDERBUFFER, null);
		const target: scene_target = {
			depth,
			pixels: new Uint8Array(canvas.width * canvas.height * 4),
			queries: new Map<mesh, query_state>(),
		};
		this.instances.set(canvas, target);
		return target;
	}
}

function set_matrix(
	context: WebGL2RenderingContext,
	location: WebGLUniformLocation | null,
	value: Float32Array,
	size: 3 | 4,
): void {
	if (!location) return;
	if (size === 3) context.uniformMatrix3fv(location, false, value);
	else context.uniformMatrix4fv(location, false, value);
}
