import type { shader, shader_uniforms } from "@/data/shader";
import type { mesh_geometry } from "@/mesh/geometry";
import {
	type mat4,
	mat4_compose,
	transform_point,
	type vec3,
} from "@/utils/math3d";

export type mesh_primitive = "triangles" | "lines" | "line-strip";

export class mesh {
	position: vec3;
	rotation: vec3;
	scale: vec3;
	uniforms: shader_uniforms;
	primitive: mesh_primitive;
	visible = true;
	time = 0;

	track_visibility: boolean;
	raster_visible = false;

	on_update?: (data: { time: number; mesh: mesh }) => void;

	constructor(
		readonly geometry: mesh_geometry,
		readonly shader: shader,
		data: {
			position?: vec3;
			rotation?: vec3;
			scale?: vec3 | number;
			uniforms?: shader_uniforms;
			primitive?: mesh_primitive;
			track_visibility?: boolean;
			on_update?: (data: { time: number; mesh: mesh }) => void;
			on_start?: (data: { time: number; mesh: mesh }) => void;
		} = {},
	) {
		this.position = data.position ?? [0, 0, 0];
		this.rotation = data.rotation ?? [0, 0, 0];
		this.scale =
			typeof data.scale === "number"
				? [data.scale, data.scale, data.scale]
				: (data.scale ?? [1, 1, 1]);
		this.uniforms = data.uniforms ?? {};
		this.primitive = data.primitive ?? "triangles";
		this.track_visibility = data.track_visibility ?? false;
		this.on_update = data.on_update;
		data?.on_start?.({ time: 0, mesh: this });
	}

	update(dt: number): void {
		this.time += dt;
		this.on_update?.({ time: dt, mesh: this });
	}

	model_matrix(): mat4 {
		return mat4_compose(this.position, this.rotation, this.scale);
	}

	local_to_world(point: vec3): vec3 {
		const transformed = transform_point(this.model_matrix(), point);
		const w = transformed[3] || 1;
		return [transformed[0] / w, transformed[1] / w, transformed[2] / w];
	}
}
