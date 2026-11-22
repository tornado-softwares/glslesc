import { mesh_geometry } from "@/mesh/geometry";

export function create_cube_geometry(): mesh_geometry {
	const faces = [
		{
			normal: [0, 0, 1],
			corners: [
				[-1, -1, 1],
				[1, -1, 1],
				[1, 1, 1],
				[-1, 1, 1],
			],
		},
		{
			normal: [0, 0, -1],
			corners: [
				[1, -1, -1],
				[-1, -1, -1],
				[-1, 1, -1],
				[1, 1, -1],
			],
		},
		{
			normal: [1, 0, 0],
			corners: [
				[1, -1, 1],
				[1, -1, -1],
				[1, 1, -1],
				[1, 1, 1],
			],
		},
		{
			normal: [-1, 0, 0],
			corners: [
				[-1, -1, -1],
				[-1, -1, 1],
				[-1, 1, 1],
				[-1, 1, -1],
			],
		},
		{
			normal: [0, 1, 0],
			corners: [
				[-1, 1, 1],
				[1, 1, 1],
				[1, 1, -1],
				[-1, 1, -1],
			],
		},
		{
			normal: [0, -1, 0],
			corners: [
				[-1, -1, -1],
				[1, -1, -1],
				[1, -1, 1],
				[-1, -1, 1],
			],
		},
	];
	const positions: number[] = [];
	const normals: number[] = [];
	const uvs: number[] = [];
	const indices: number[] = [];
	for (const face of faces) {
		const base = positions.length / 3;
		for (const [corner_index, corner] of face.corners.entries()) {
			positions.push(...corner);
			normals.push(...face.normal);
			uvs.push(
				corner_index === 1 || corner_index === 2 ? 1 : 0,
				corner_index >= 2 ? 1 : 0,
			);
		}
		indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
	}
	return new mesh_geometry({ positions, normals, uvs, indices });
}

export function create_sphere_geometry(
	radius = 1,
	segments = 64,
	rings = 32,
): mesh_geometry {
	const positions: number[] = [];
	const normals: number[] = [];
	const uvs: number[] = [];
	const indices: number[] = [];
	for (let ring = 0; ring <= rings; ring++) {
		const v = ring / rings;
		const theta = v * Math.PI;
		const y = Math.cos(theta);
		const ring_radius = Math.sin(theta);
		for (let segment = 0; segment <= segments; segment++) {
			const u = segment / segments;
			const phi = u * Math.PI * 2;
			const x = Math.sin(phi) * ring_radius;
			const z = Math.cos(phi) * ring_radius;
			positions.push(x * radius, y * radius, z * radius);
			normals.push(x, y, z);
			uvs.push(u, v);
		}
	}
	for (let ring = 0; ring < rings; ring++) {
		for (let segment = 0; segment < segments; segment++) {
			const a = ring * (segments + 1) + segment;
			const b = a + segments + 1;
			indices.push(a, b, a + 1, a + 1, b, b + 1);
		}
	}
	return new mesh_geometry({ positions, normals, uvs, indices });
}

export function create_orbit_geometry(
	radius: number,
	tilt: number,
	segments = 192,
): mesh_geometry {
	const positions: number[] = [];
	const indices: number[] = [];
	for (let i = 0; i <= segments; i++) {
		const angle = (i / segments) * Math.PI * 2;
		positions.push(
			Math.cos(angle) * radius,
			Math.sin(angle) * radius * Math.sin(tilt),
			Math.sin(angle) * radius * Math.cos(tilt),
		);
		indices.push(i);
	}
	return new mesh_geometry({ positions, indices });
}
