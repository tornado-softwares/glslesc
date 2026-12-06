"use client";

import { prototype_canvas as PrototypeCanvas } from "glslesc/components/prototype";
import { color } from "glslesc/data/color";
import { shader } from "glslesc/data/shader";
import { shader_rect } from "glslesc/entities/shader_rect";
import { layer } from "glslesc/layer";
import { scene } from "glslesc/scene";
import stars_shader from "@/shaders/stars.glsl";

export default function HomePage() {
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
					return new scene([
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
						]),
					]);
				}}
			/>
		</main>
	);
}
