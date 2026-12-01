import { prototype_canvas as PrototypeCanvas } from "glslesc/components/prototype";
import { color } from "glslesc/data/color";
import { shader } from "glslesc/data/shader";
import { shader_rect } from "glslesc/entities/shader_rect";
import { layer } from "glslesc/layer";
import { scene } from "glslesc/scene";
import better_stars_shader from "@/shaders/better-stars.glsl";
export function HeroSection() {
	return (
		<section className="flex items-center justify-center relative border">
			<PrototypeCanvas
				className="absolute"
				resolution={{
					width: 1920,
					height: 1080,
				}}
				static
				scene={(engine, scale) =>
					new scene([
						new layer([
							new shader_rect({
								x: 0,
								y: 0,
								width: engine.canvas.width,
								height: engine.canvas.height,
								shader: new shader(better_stars_shader, {
									u_pixelSize: scale * 4.5,

									// Palette
									u_dust: new color(38, 38, 38),
									u_peach: new color(240, 198, 160),
									u_dim: new color(82, 70, 60),
									u_star: new color(236, 232, 224),

									u_dither: 0.9,

									// Animation
									u_fps: 12,
									u_dustDrift: 2.5,
									u_dustMorph: 0.03,
									u_starSpeed: 0.1,
								}),
							}),
						]),
					])
				}
			/>
			<div className="size-full absolute flex items-center justify-center    p-35">
				<div className="size-full flex flex-col items-center justify-center border bg-background rounded-t-xl">
					<div className="space-y-5 h-full flex flex-col justify-center">
						<h1 className=" clamp-[text,2xl,4xl] ">
							OpenGL Shading Language <br /> Embedded Systems{" "}
							<span className="text-[#F0C6A0] transition-colors duration-500">
								Composer
							</span>
						</h1>
						<div className="text-xl flex items-center gap-2">
							<pre>{"> "}bun install glslesc</pre>
							<span className="font-mss text-muted-foreground cursor-pointer">
								content_copy
							</span>
						</div>
					</div>
					<div className="w-full border-t h-3" />
					<div className="w-full border-t h-2" />
					<div className="w-full border-t h-2" />
				</div>
			</div>
		</section>
	);
}

/*
<img
						src="/images/logo-ring.svg"
						alt="Ring"
						className="clamp-[size,30,70] clamp-[translate-x,10,46]"
					/>

*/
