"use client";

import { prototype_canvas as PrototypeCanvas } from "glslesc/components/prototype";
import { color } from "glslesc/data/color";
import { shader } from "glslesc/data/shader";
import { shader_rect } from "glslesc/entities/shader_rect";
import { layer } from "glslesc/layer";
import { scene } from "glslesc/scene";
import moon_shader from "@/shaders/moon.glsl";

export default function HomePage() {
	return (
		<main className="bg-black h-screen w-full grid place-items-center">
			<PrototypeCanvas
				className="max-w-200"
				resolution={{
					width: 800,
					height: 800,
				}}
				scene={(engine) => {
					return new scene([
						new layer([
							new shader_rect({
								x: 150,
								y: 150,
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
									u_black: new color(13, 13, 13), // 0.05
									u_night: new color(18, 18, 18), // 0.075
									u_cream: new color(235, 232, 222), // 0.92, 0.91, 0.87
									u_yellow: new color(255, 240, 140), // 1.00, 0.94, 0.55
								}),
							}),
						]),
					]);
				}}
			/>
		</main>
	);
}
