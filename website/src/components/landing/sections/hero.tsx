import { prototype_canvas as PrototypeCanvas } from "glslesc/components/prototype";
import { color } from "glslesc/data/color";
import { shader } from "glslesc/data/shader";
import { shader_rect } from "glslesc/entities/shader_rect";
import { layer } from "glslesc/layer";
import { scene } from "glslesc/scene";
import better_stars_shader from "@/shaders/better-stars.glsl";

export function HeroSection() {
	return (
		<section className="relative flex  items-center justify-center overflow-hidden border ">
			<PrototypeCanvas
				className="absolute inset-0 size-full object-cover"
				resolution={{ width: 1920, height: 1080 }}
				static
				scene={(engine, scale) =>
					new scene([
						new layer([
							new shader_rect({
								x: 0,
								y: 0,
								static: true,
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

			{/* Outer frame: fluid padding 3 → 35 across 320px → 1536px */}
			<div className="absolute inset-0 flex items-center justify-center clamp-[p,3,35,20rem,96rem]">
				<div className="flex size-full flex-col items-center justify-center rounded-t-xl border bg-background">
					<div className="flex h-full min-w-0 max-w-full flex-col justify-center px-4 clamp-[gap,4,5,20rem,96rem]">
						<h1 className="text-balance text-center leading-tight clamp-[text,2xl,6xl,20rem,96rem] md:text-left">
							OpenGL Shading Language{" "}
							<br className="hidden md:block" />
							Embedded Systems{" "}
							<span className="text-[#F0C6A0] transition-colors duration-500">
								Composer
							</span>
						</h1>

						<div className="flex max-w-full items-center justify-center gap-2 clamp-[text,sm,xl,20rem,96rem] md:justify-start">
							<pre className="min-w-0 overflow-x-auto whitespace-pre">
								{"> "}bun install glslesc
							</pre>
							<button
								type="button"
								aria-label="Copy install command"
								onClick={() =>
									navigator.clipboard.writeText(
										"bun install glslesc",
									)
								}
								className="font-mss shrink-0 cursor-pointer text-muted-foreground transition-colors hover:text-foreground"
							>
								content_copy
							</button>
						</div>
					</div>

					{/* Footer rail lines, scale slightly with viewport */}
					<div className="w-full border-t clamp-[h,1.5,3,20rem,96rem]" />
					<div className="w-full border-t clamp-[h,1,2,20rem,96rem]" />
					<div className="w-full border-t clamp-[h,1,2,20rem,96rem]" />
				</div>
			</div>
		</section>
	);
}
