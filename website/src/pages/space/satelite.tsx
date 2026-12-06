"use client";

import { perspective_camera } from "glslesc/camera";
import { prototype_canvas as PrototypeCanvas } from "glslesc/components/prototype";
import { color } from "glslesc/data/color";
import { shader } from "glslesc/data/shader";
import { shader_rect } from "glslesc/entities/shader_rect";
import { layer } from "glslesc/layer";
import { mesh } from "glslesc/mesh";
import { mesh_sub_scene } from "glslesc/mesh/scene";
import { scene } from "glslesc/scene";
import {
	create_cube_geometry,
	create_orbit_geometry,
	create_sphere_geometry,
} from "glslesc/utils/primitives";
import { useRef } from "react";
import mesh_vertex from "@/shaders/mesh.vert.glsl";
import mesh_solid_vertex from "@/shaders/mesh-solid.vert.glsl";
import moon_shader from "@/shaders/moon.glsl";
import satellite_mesh_shader from "@/shaders/satellite-mesh.glsl";
import solid_mesh_shader from "@/shaders/solid-mesh.glsl";
import stars_shader from "@/shaders/stars.glsl";

const moonShader = new shader(
	moon_shader,
	{
		u_moonTex: "/images/moon1.jpg",
		u_ditherPx: 3,
		u_moonR: 1.0,
		u_ringPx: 2.0,
		u_rotSpeed: 0.03,
		u_texLod: 2.5,
		u_albedoGain: 1.5,
		u_black: new color(13, 13, 13),
		u_night: new color(18, 18, 18),
		u_cream: new color(235, 232, 222),
		u_yellow: new color(255, 240, 140),
	},
	mesh_vertex,
);

const satelliteMeshShader = new shader(
	satellite_mesh_shader,
	{
		u_ditherPx: 1,
		u_black: new color(13, 13, 13),
		u_cream: new color(235, 232, 222),
		u_yellow: new color(255, 240, 140),
	},
	mesh_vertex,
);

const orbitMeshShader = new shader(
	solid_mesh_shader,
	{
		u_color: new color(255, 240, 140),
	},
	mesh_solid_vertex,
);

export default function HomePage() {
	const satelliteLabel = useRef<HTMLSpanElement>(null);

	return (
		<main className="bg-black h-screen w-full grid place-items-center">
			<PrototypeCanvas
				resolution={{
					width:
						typeof window === "undefined"
							? 1920
							: window.innerWidth,
					height:
						typeof window === "undefined"
							? 1080
							: window.innerHeight,
				}}
				scene={(engine) => {
					const orbitRadius = 1.32;
					const orbitSpeed = 1;
					const orbitTilt = 2.9;
					const showTrajectory = true;
					const satellite = new mesh(
						create_cube_geometry(),
						satelliteMeshShader,
						{
							scale: 0.11,
							track_visibility: true,
							on_update: ({ mesh }) => {
								const angle = mesh.time * orbitSpeed;
								mesh.position = [
									Math.cos(angle) * orbitRadius,
									Math.sin(angle) *
										orbitRadius *
										Math.sin(orbitTilt),
									Math.sin(angle) *
										orbitRadius *
										Math.cos(orbitTilt),
								];
								const spin = mesh.time * 0.8;
								mesh.rotation = [
									spin * 0.73,
									spin,
									spin * 0.41,
								];
							},
						},
					);
					return new scene(
						[
							new layer([
								new shader_rect({
									x: 0,
									y: 0,
									width: engine.canvas.width,
									height: engine.canvas.height,
									shader: new shader(stars_shader, {
										u_pixelSize: 3,
										u_cell: 48,
										u_density: 0.3,
										u_sparkChance: 0.7,
										u_violetChance: 0.12,
										u_cream: new color(235, 232, 222),
										u_yellow: new color(255, 240, 140),
										u_violet: new color(255, 213, 80),
									}),
								}),
								new mesh_sub_scene({
									width: engine.canvas.width,
									height: engine.canvas.height,
									camera: new perspective_camera({
										position: [0, 0, 4],
									}),
									objects: [
										new mesh(
											create_sphere_geometry(1, 64, 32),
											moonShader,
											{
												on_update: ({ mesh }) => {
													mesh.rotation = [
														0,
														mesh.time * 0.03,
														0,
													];
												},
											},
										),
										new mesh(
											create_orbit_geometry(
												orbitRadius,
												orbitTilt,
											),
											orbitMeshShader,
											{
												primitive: "line-strip",
												on_start: ({ mesh }) => {
													mesh.visible =
														showTrajectory;
												},
											},
										),
										satellite,
									],
									on_draw: ({ sub_scene }) => {
										const label = satelliteLabel.current;
										if (!label) return;
										const anchor = satellite.local_to_world(
											[0, 1.6, 0],
										);
										const point = sub_scene.project(anchor);
										label.style.left = `${point.x}px`;
										label.style.top = `${point.y - 8}px`;
										label.style.opacity =
											satellite.raster_visible &&
											point.in_front
												? "1"
												: "0";
									},
								}),
							]),
						],
						{ background: new color(0, 0, 0) },
					);
				}}
			>
				<span
					ref={satelliteLabel}
					className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full border border-[#fff08c] bg-[#0d0d0d]/90 px-2 py-1 font-mono text-xs tracking-widest whitespace-nowrap text-[#fff08c] transition-opacity duration-150"
					style={{ opacity: 0 }}
				>
					Intlayer
				</span>
			</PrototypeCanvas>
		</main>
	);
}
