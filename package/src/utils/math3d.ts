export type vec3 = readonly [number, number, number];
export type mat4 = Float32Array;

export function mat4_identity(): mat4 {
	return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
}

export function mat4_multiply(a: mat4, b: mat4): mat4 {
	const out = new Float32Array(16);
	for (let column = 0; column < 4; column++) {
		for (let row = 0; row < 4; row++) {
			let value = 0;
			for (let k = 0; k < 4; k++) {
				value += a[k * 4 + row]! * b[column * 4 + k]!;
			}
			out[column * 4 + row] = value;
		}
	}
	return out;
}

export function mat4_perspective(
	fov_y: number,
	aspect: number,
	near: number,
	far: number,
): mat4 {
	const f = 1 / Math.tan(fov_y / 2);
	const range = 1 / (near - far);
	const out = new Float32Array(16);
	out[0] = f / aspect;
	out[5] = f;
	out[10] = (far + near) * range;
	out[11] = -1;
	out[14] = 2 * far * near * range;
	return out;
}

export function mat4_look_at(eye: vec3, target: vec3, up: vec3): mat4 {
	let zx = eye[0] - target[0];
	let zy = eye[1] - target[1];
	let zz = eye[2] - target[2];
	let length = Math.hypot(zx, zy, zz) || 1;
	zx /= length;
	zy /= length;
	zz /= length;

	let xx = up[1] * zz - up[2] * zy;
	let xy = up[2] * zx - up[0] * zz;
	let xz = up[0] * zy - up[1] * zx;
	length = Math.hypot(xx, xy, xz) || 1;
	xx /= length;
	xy /= length;
	xz /= length;

	const yx = zy * xz - zz * xy;
	const yy = zz * xx - zx * xz;
	const yz = zx * xy - zy * xx;

	return new Float32Array([
		xx,
		yx,
		zx,
		0,
		xy,
		yy,
		zy,
		0,
		xz,
		yz,
		zz,
		0,
		-(xx * eye[0] + xy * eye[1] + xz * eye[2]),
		-(yx * eye[0] + yy * eye[1] + yz * eye[2]),
		-(zx * eye[0] + zy * eye[1] + zz * eye[2]),
		1,
	]);
}

export function mat4_compose(
	position: vec3,
	rotation: vec3,
	scale: vec3,
): mat4 {
	const sx = Math.sin(rotation[0]);
	const cx = Math.cos(rotation[0]);
	const sy = Math.sin(rotation[1]);
	const cy = Math.cos(rotation[1]);
	const sz = Math.sin(rotation[2]);
	const cz = Math.cos(rotation[2]);

	const r00 = cz * cy;
	const r01 = cz * sy * sx - sz * cx;
	const r02 = cz * sy * cx + sz * sx;
	const r10 = sz * cy;
	const r11 = sz * sy * sx + cz * cx;
	const r12 = sz * sy * cx - cz * sx;
	const r20 = -sy;
	const r21 = cy * sx;
	const r22 = cy * cx;

	return new Float32Array([
		r00 * scale[0],
		r10 * scale[0],
		r20 * scale[0],
		0,
		r01 * scale[1],
		r11 * scale[1],
		r21 * scale[1],
		0,
		r02 * scale[2],
		r12 * scale[2],
		r22 * scale[2],
		0,
		position[0],
		position[1],
		position[2],
		1,
	]);
}

export function mat3_normal_from_mat4(matrix: mat4): Float32Array {
	const a00 = matrix[0]!;
	const a10 = matrix[1]!;
	const a20 = matrix[2]!;
	const a01 = matrix[4]!;
	const a11 = matrix[5]!;
	const a21 = matrix[6]!;
	const a02 = matrix[8]!;
	const a12 = matrix[9]!;
	const a22 = matrix[10]!;

	const c00 = a11 * a22 - a12 * a21;
	const c01 = a12 * a20 - a10 * a22;
	const c02 = a10 * a21 - a11 * a20;
	const c10 = a02 * a21 - a01 * a22;
	const c11 = a00 * a22 - a02 * a20;
	const c12 = a01 * a20 - a00 * a21;
	const c20 = a01 * a12 - a02 * a11;
	const c21 = a02 * a10 - a00 * a12;
	const c22 = a00 * a11 - a01 * a10;
	const determinant = a00 * c00 + a01 * c01 + a02 * c02;

	if (Math.abs(determinant) < 0.000000000001) {
		return new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
	}

	const inverse_determinant = 1 / determinant;
	return new Float32Array([
		c00 * inverse_determinant,
		c10 * inverse_determinant,
		c20 * inverse_determinant,
		c01 * inverse_determinant,
		c11 * inverse_determinant,
		c21 * inverse_determinant,
		c02 * inverse_determinant,
		c12 * inverse_determinant,
		c22 * inverse_determinant,
	]);
}

export function transform_point(
	matrix: mat4,
	point: vec3,
): [number, number, number, number] {
	return [
		matrix[0]! * point[0] +
			matrix[4]! * point[1] +
			matrix[8]! * point[2] +
			matrix[12]!,
		matrix[1]! * point[0] +
			matrix[5]! * point[1] +
			matrix[9]! * point[2] +
			matrix[13]!,
		matrix[2]! * point[0] +
			matrix[6]! * point[1] +
			matrix[10]! * point[2] +
			matrix[14]!,
		matrix[3]! * point[0] +
			matrix[7]! * point[1] +
			matrix[11]! * point[2] +
			matrix[15]!,
	];
}
