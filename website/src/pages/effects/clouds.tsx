"use client";

import { prototype_canvas as PrototypeCanvas } from "glslesc/components/prototype";
import { color } from "glslesc/data/color";
import { shader } from "glslesc/data/shader";
import { shader_rect } from "glslesc/entities/shader_rect";
import { layer } from "glslesc/layer";
import { scene } from "glslesc/scene";
import { useEffect, useState } from "react";
import clouds_shader from "@/shaders/clouds.glsl";

export default function Page() {
	const [size, setSize] = useState<{ w: number; h: number } | null>(null);

	useEffect(() => {
		const update = () =>
			setSize({ w: window.innerWidth, h: window.innerHeight });
		update();
		window.addEventListener("resize", update);
		return () => window.removeEventListener("resize", update);
	}, []);

	return (
		<main className="bg-black h-screen w-full grid place-items-center">
			{size && (
				<PrototypeCanvas
					key={`${size.w}x${size.h}`}
					resolution={{
						width: size.w,
						height: size.h,
					}}

					scene={(engine) =>
						new scene([
							new layer([
								new shader_rect({
									x: 0,
									y: 0,
									width: engine.canvas.width,
									height: engine.canvas.height,
									shader: new shader(clouds_shader, {
										u_violet: new color(38, 38, 38), // shadows
										u_cream: new color(190, 190, 190), // highlights
										u_yellow: new color(255, 255, 255), // rim light, pure white
										u_pixelSize: 3.0,
										u_cloudScale: 2.2,
										u_cloudSpeed: 0.02,
										u_coverage: 0.5,
										u_ditherAmt: 1.0,
									}),
								}),
							]),
						])
					}
				/>
			)}
		</main>
	);
}
