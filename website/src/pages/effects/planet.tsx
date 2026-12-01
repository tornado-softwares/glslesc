"use client";

import { prototype_canvas as PrototypeCanvas } from "glslesc/components/prototype";
import { color } from "glslesc/data/color";
import { shader } from "glslesc/data/shader";
import { shader_rect } from "glslesc/entities/shader_rect";
import { layer } from "glslesc/layer";
import { scene } from "glslesc/scene";
import { useEffect, useState } from "react";
import planet_shader from "@/shaders/planet.glsl";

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
		<main className="h-screen w-full grid place-items-center">
			{size && (
				<PrototypeCanvas
					className="absolute"
					debug
					key={`${size.w}x${size.h}`}
					resolution={{
						width: size.w,
						height: size.h,
					}}
					scene={(engine, pixel_size) =>
						new scene([
							new layer([
								new shader_rect({
									x: 0,
									y: 0,
									static: true,
									width: engine.canvas.width,
									height: engine.canvas.height,
									shader: new shader(planet_shader, {
										// global
										u_ink: new color(255, 250, 230),
										u_pixelSize: 3.0,
										u_ditherAmt: 1.0,
										u_dotSize: 0.85,
										u_dotSoft: 0.45,
										u_ditherSoft: 0.2,
										u_bloom: 0.9,
										u_gamma: 1.5,
										u_dimGray: 0.5,
										u_vignette: 2,

										// planet
										u_planetR: 0.54,
										u_planetY: -0.19,
										u_arcFalloff: 4.0,
										u_rimWidth: 0.07,
										u_rimAmt: 1.3,
										u_lineAmt: 1.0,
										u_outerHaloAmt: 0.6,
										u_outerHaloFall: 12.0,

										// dotted wash
										u_washAmt: 0.5,
										u_glowAmt: 0.5,
										u_glowFall: 6.0,
										u_insideAmt: 1.6,
										u_centerCalm: 0,
										u_mistScale: 0.6,
										u_mistSpeed: 0.02,
									}),
								}),
							]),
						])
					}
				/>
			)}
			<div className="absolute pb-50">
				<h1 className="clamp-[text,5xl,9xl] text-[#F2EDDA] font-semibold">
					GLSLESC
				</h1>
			</div>
		</main>
	);
}
