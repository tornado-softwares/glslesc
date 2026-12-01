"use client";

import { prototype_canvas as PrototypeCanvas } from "glslesc/components/prototype";
import { color } from "glslesc/data/color";
import { shader } from "glslesc/data/shader";
import { shader_rect } from "glslesc/entities/shader_rect";
import { layer } from "glslesc/layer";
import { scene } from "glslesc/scene";
import { useEffect, useState } from "react";
import clouds_shader from "@/shaders/new.glsl";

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
										u_cream: new color(50, 50, 50),
										u_pixelSize: 3.0,
										u_gridSize: 30.0,
										u_fade: 0.9,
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
