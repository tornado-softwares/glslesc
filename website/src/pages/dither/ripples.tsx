"use client";

import { prototype_canvas as PrototypeCanvas } from "glslesc/components/prototype";
import { color } from "glslesc/data/color";
import { shader } from "glslesc/data/shader";
import { shader_rect } from "glslesc/entities/shader_rect";
import { layer } from "glslesc/layer";
import { scene } from "glslesc/scene";
import ripples_shader from "@/shaders/dither-ripples.glsl";

export default function DitherRipplesPage() {
	return (
		<main className="h-screen w-full bg-black">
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
								shader: new shader(ripples_shader, {
									u_ink: new color(12, 12, 11),
									u_paper: new color(232, 230, 220),
									u_accent: new color(206, 60, 48),
									u_pixelSize: 2,
									u_rings: 14,
									u_speed: 0.6,
									u_twist: 3,
								}),
							}),
						]),
					]);
				}}
			/>
		</main>
	);
}
