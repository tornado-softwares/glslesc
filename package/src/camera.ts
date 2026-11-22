import {
	type mat4,
	mat4_look_at,
	mat4_perspective,
	type vec3,
} from "@/utils/math3d";

export class perspective_camera {
	position: vec3;
	target: vec3;
	up: vec3;
	fov_y: number;
	near: number;
	far: number;

	constructor(
		data: {
			position?: vec3;
			target?: vec3;
			up?: vec3;
			fov_y?: number;
			near?: number;
			far?: number;
		} = {},
	) {
		this.position = data.position ?? [0, 0, 4];
		this.target = data.target ?? [0, 0, 0];
		this.up = data.up ?? [0, 1, 0];
		this.fov_y = data.fov_y ?? Math.PI / 4;
		this.near = data.near ?? 0.1;
		this.far = data.far ?? 100;
	}

	view_matrix(): mat4 {
		return mat4_look_at(this.position, this.target, this.up);
	}

	projection_matrix(aspect: number): mat4 {
		return mat4_perspective(this.fov_y, aspect, this.near, this.far);
	}
}

type perspective_data = NonNullable<
	ConstructorParameters<typeof perspective_camera>[0]
>;

export class oblique_camera extends perspective_camera {
	height: number;
	angle: number;
	depth_scale: number;

	constructor(
		data: perspective_data & {
			height?: number;
			angle?: number;
			depth_scale?: number;
		} = {},
	) {
		super({
			...data,
			position: data.position ?? [0, 0, 1000],
			near: data.near ?? 1,
			far: data.far ?? 3000,
		});
		this.height = data.height ?? 1080;
		this.angle = data.angle ?? Math.PI / 4;
		this.depth_scale = data.depth_scale ?? 0.5;
	}

	override projection_matrix(aspect: number): mat4 {
		const half_height = this.height / 2;
		const half_width = half_height * aspect;
		const n = this.near;
		const f = this.far;
		const dist = Math.hypot(
			this.position[0] - this.target[0],
			this.position[1] - this.target[1],
			this.position[2] - this.target[2],
		);
		const kx = this.depth_scale * Math.cos(this.angle);
		const ky = this.depth_scale * Math.sin(this.angle);
		const sx = 1 / half_width;
		const sy = 1 / half_height;
		const m = new Float32Array(16);
		m[0] = sx;
		m[5] = sy;
		m[8] = -sx * kx;
		m[9] = -sy * ky;
		m[10] = -2 / (f - n);
		m[12] = -sx * kx * dist;
		m[13] = -sy * ky * dist;
		m[14] = -(f + n) / (f - n);
		m[15] = 1;
		return m as unknown as mat4;
	}
}
