"use client";

import { prototype_canvas as PrototypeCanvas } from "glslesc/components/prototype";
import { color } from "glslesc/data/color";
import { shader } from "glslesc/data/shader";
import { shader_rect } from "glslesc/entities/shader_rect";
import { layer } from "glslesc/layer";
import { scene } from "glslesc/scene";
import wave_shader from "@/shaders/wave.glsl";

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
								shader: new shader(wave_shader, {
									u_base: new color(0, 255, 90),
									u_shine: new color(200, 255, 220),
									u_pixelSize: 2,
									u_cell: 10,
									u_dot: 6,
									u_waveMin: 0.8,
									u_waveMax: 0.5,
									u_waveRough: 0.02,
									u_waveSpeed: 0.0,
									u_shineChance: 0,
									u_shineSpeed: 0.0,
									u_shineTrail: 0.0,
									u_flipY: false,
								}),
							}),
						]),
					]);
				}}
			/>
		</main>
	);
}
