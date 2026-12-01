"use client";

import { prototype_canvas as PrototypeCanvas } from "glslesc/components/prototype";
import { color } from "glslesc/data/color";
import { shader } from "glslesc/data/shader";
import { shader_rect } from "glslesc/entities/shader_rect";
import { layer } from "glslesc/layer";
import { scene } from "glslesc/scene";
import clouds_shader from "@/shaders/dither-clouds.glsl";

export default function DitherCloudsPage() {
	return (
		<main className="h-screen w-full ">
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
								shader: new shader(clouds_shader, {
									u_ink: new color(12, 12, 11),
									u_paper: new color(232, 230, 220),
									u_pixelSize: 3.5,
									u_scale: 4,
									u_speed: 0.2,
									u_grain: 0.3,
									u_seed: 1,
								}),
							}),
						]),
					]);
				}}
			/>
		</main>
	);
}
