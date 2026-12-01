"use client";

import { prototype_canvas as PrototypeCanvas } from "glslesc/components/prototype";
import { color } from "glslesc/data/color";
import { shader } from "glslesc/data/shader";
import { shader_rect } from "glslesc/entities/shader_rect";
import { layer } from "glslesc/layer";
import { scene } from "glslesc/scene";
import stripe_shader from "@/shaders/stripe.glsl";

export default function HomePage() {
	return (
		<main className="bg-black h-screen w-full grid place-items-center">
			<PrototypeCanvas
				static
				resolution={{
					width: 800,
					height: 800,
				}}
				scene={(engine) => {
					return new scene([
						new layer([
							new shader_rect({
								x: 0,
								y: 0,
								width: engine.canvas.width,
								height: engine.canvas.height,
								shader: new shader(stripe_shader, {
									u_image: "/images/clouds.jpg",
									u_linePx: 4,
									u_keepColor: true,
								}),
							}),
						]),
					]);
				}}
			/>
		</main>
	);
}
