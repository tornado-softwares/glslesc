"use client";

import { prototype_canvas as PrototypeCanvas } from "glslesc/components/prototype";
import { color } from "glslesc/data/color";
import { shader } from "glslesc/data/shader";
import { shader_rect } from "glslesc/entities/shader_rect";
import { layer } from "glslesc/layer";
import { scene } from "glslesc/scene";
import { useRef } from "react";
import moon_shader from "@/shaders/moon.glsl";
import stars_shader from "@/shaders/stars.glsl";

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
								new shader_rect({
									x: engine.canvas.width / 2.8,
									y: engine.canvas.height / 4,
									width: 500,
									height: 500,
									shader: new shader(moon_shader, {
										u_moonTex: "/images/moon1.jpg",
										u_ditherPx: 2.5,
										u_moonR: 1.0,
										u_ringPx: 2.0,
										u_rotSpeed: 0.03,
										u_texLod: 2.5,
										u_albedoGain: 1.5,
										u_black: new color(13, 13, 13),
										u_night: new color(18, 18, 18),
										u_cream: new color(235, 232, 222),
										u_yellow: new color(255, 240, 140),
									}),
								}),
							]),
						],
						{ background: new color(0, 0, 0) },
					);
				}}
			/>
		</main>
	);
}
