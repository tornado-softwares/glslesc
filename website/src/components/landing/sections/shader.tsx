// AI Generated

"use client";

import { prototype_canvas as PrototypeCanvas } from "glslesc/components/prototype";
import { color } from "glslesc/data/color";
import { shader } from "glslesc/data/shader";
import type { engine } from "glslesc/engine";
import { shader_rect } from "glslesc/entities/shader_rect";
import { layer } from "glslesc/layer";
import { scene } from "glslesc/scene";
import {
	type ReactNode,
	type PointerEvent as ReactPointerEvent,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { createHighlighter, type ThemedToken } from "shiki";
import venus_shader from "@/shaders/venus.glsl";

const venusShader = new shader(venus_shader, {
	u_pixelSize: 2,

	u_bg: new color(20, 19, 17),
	u_dust: new color(38, 38, 38),
	u_holeCol: new color(12, 12, 10),
	u_peach: new color(240, 198, 160),
	u_cream: new color(250, 226, 200),
	u_dim: new color(82, 70, 60),
	u_star: new color(236, 232, 224),

	u_cx: 427,
	u_cy: 637,
	u_holeR: 98,

	u_dx: 380,
	u_dy: 662,
	u_diskRx: 255,
	u_diskRy: 26,
	u_tilt: 0.16,

	u_diskWL: 20,
	u_diskWR: 1.8,
	u_diskTaper: 1.2,
	u_diskDim: 0.3,
	u_diskBright: 0.8,
	u_diskGrain: 0.5,
	u_diskFill: 0.25,

	u_crescR: 137,
	u_crescH: 20,

	u_ringW: 0,
	u_ringFringe: 3.2,
	u_ringFringeDensity: 0.55,
	u_haloReach: 16,
	u_haloSide: 0.0,
	u_haloAmt: 0.95,

	u_dither: 0.9,

	u_fps: 12,
	u_dustDrift: 2.5,
	u_dustMorph: 0.03,
	u_starSpeed: 0.1,
	u_hazeDrift: 12,
	u_crescPulseSpeed: 1.6,
	u_crescShimmerSpeed: 2.2,
	u_diskSpeed: 45,
	u_clumpSpeed: 1.0,
	u_ringOrbitSpeed: 0.9,
	u_haloBreathSpeed: 1.9,
	u_haloRippleSpeed: 3.0,
});

// Kept as one full literal so tailwind-clamp can read every class statically.
const CODE_BLOCK =
	"max-w-full overflow-x-auto rounded-md border border-border bg-card font-mono leading-relaxed clamp-[text,xs,sm,20rem,96rem] clamp-[p,3,4,20rem,96rem]";

// ---- syntax highlighting ----

const highlighterPromise = createHighlighter({
	themes: ["vitesse-dark"],
	langs: ["typescript", "glsl"],
});

function token_style(token: ThemedToken) {
	return {
		color: token.color,
		fontStyle: (token.fontStyle ?? 0) & 2 ? ("italic" as const) : undefined,
		fontWeight: (token.fontStyle ?? 0) & 1 ? ("bold" as const) : undefined,
	};
}

function Highlighted({ code }: { code: string }) {
	const [lines, setLines] = useState<ThemedToken[][]>();

	useEffect(() => {
		let alive = true;
		highlighterPromise.then((h) => {
			if (alive)
				setLines(
					h.codeToTokens(code, {
						lang: "typescript",
						theme: "vitesse-dark",
					}).tokens,
				);
		});
		return () => {
			alive = false;
		};
	}, [code]);

	if (!lines) {
		return <pre className={CODE_BLOCK}>{code}</pre>;
	}
	return (
		<pre className={CODE_BLOCK}>
			<code>
				{lines.map((tokens, i) => (
					<span key={i} className="block">
						{tokens.length === 0
							? " "
							: tokens.map((token, j) => (
									<span key={j} style={token_style(token)}>
										{token.content}
									</span>
								))}
					</span>
				))}
			</code>
		</pre>
	);
}

// ---- interactive code (drag numbers, click colors) ----

type number_control = {
	value: number;
	step: number;
	min: number;
	max: number;
	on_change: (value: number) => void;
};

function step_decimals(step: number) {
	const s = step.toString();
	return s.includes(".") ? (s.split(".")[1]?.length ?? 0) : 0;
}

function ScrubbableNumber({
	value,
	control,
	token,
}: {
	value: number;
	control: number_control;
	token: ThemedToken;
}) {
	const drag = useRef<{ x: number; value: number } | null>(null);
	const decimals = step_decimals(control.step);

	const on_pointer_down = (e: ReactPointerEvent<HTMLSpanElement>) => {
		e.preventDefault();
		e.currentTarget.setPointerCapture(e.pointerId);
		drag.current = { x: e.clientX, value };
	};

	const on_pointer_move = (e: ReactPointerEvent<HTMLSpanElement>) => {
		if (!drag.current) return;
		const dx = e.clientX - drag.current.x;
		const raw = drag.current.value + dx * control.step * 0.34;
		const snapped = Math.round(raw / control.step) * control.step;
		control.on_change(
			Math.min(control.max, Math.max(control.min, snapped)),
		);
	};

	const on_pointer_up = () => {
		drag.current = null;
	};

	return (
		<span
			onPointerDown={on_pointer_down}
			onPointerMove={on_pointer_move}
			onPointerUp={on_pointer_up}
			style={token_style(token)}
			className="cursor-ew-resize select-none touch-none border-b border-dashed border-current/60"
		>
			{value.toFixed(decimals)}
		</span>
	);
}

function ColorChip({
	rgb,
	on_click,
	tokens,
}: {
	rgb: [number, number, number];
	tokens: ThemedToken[];
	on_click: () => void;
}) {
	return (
		<span
			onClick={on_click}
			className="cursor-pointer select-none border-b border-dashed border-current/60"
		>
			<span
				className="inline-block size-2.5 mr-1 align-middle border border-white/20"
				style={{ background: `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})` }}
			/>
			{tokens.map((token, i) => (
				<span key={i} style={token_style(token)}>
					{token.content}
				</span>
			))}
		</span>
	);
}

function InteractiveHighlighted({
	code,
	numbers,
	color_state,
}: {
	code: string;
	numbers: Record<string, number_control>;
	color_state?: { rgb: [number, number, number]; on_click: () => void };
}) {
	const [lines, setLines] = useState<ThemedToken[][]>();

	useEffect(() => {
		let alive = true;
		highlighterPromise.then((h) => {
			if (alive)
				setLines(
					h.codeToTokens(code, {
						lang: "typescript",
						theme: "vitesse-dark",
					}).tokens,
				);
		});
		return () => {
			alive = false;
		};
	}, [code]);

	const render_line = (
		tokens: ThemedToken[],
		line_key: number,
	): ReactNode[] => {
		const out: ReactNode[] = [];
		let current_key: string | null = null;
		let in_color = false;
		let color_group: ThemedToken[] = [];

		const flush_color = () => {
			if (color_state && color_group.length > 0) {
				out.push(
					<ColorChip
						key={`c${out.length}`}
						rgb={color_state.rgb}
						tokens={color_group}
						on_click={color_state.on_click}
					/>,
				);
			} else {
				color_group.forEach((token, i) =>
					out.push(
						<span
							key={`c${out.length}-${i}`}
							style={token_style(token)}
						>
							{token.content}
						</span>,
					),
				);
			}
			color_group = [];
		};

		tokens.forEach((token, i) => {
			const content = token.content;
			if (/^u_[A-Za-z][A-Za-z0-9_]*$/.test(content)) {
				current_key = content;
			}
			if (content === "color") in_color = true;
			if (in_color) {
				if (content === ")") {
					color_group.push(token);
					in_color = false;
					flush_color();
					return;
				}
				color_group.push(token);
				return;
			}
			const is_number = /^-?\d+(\.\d+)?$/.test(content);
			if (is_number && current_key && numbers[current_key]) {
				const control = numbers[current_key]!;
				out.push(
					<ScrubbableNumber
						key={`n${i}`}
						value={control.value}
						control={control}
						token={token}
					/>,
				);
				return;
			}
			out.push(
				<span key={`t${i}`} style={token_style(token)}>
					{content}
				</span>,
			);
		});
		if (in_color) flush_color();
		return out;
	};

	if (!lines) {
		return <pre className={CODE_BLOCK}>{code}</pre>;
	}
	return (
		<pre className={CODE_BLOCK}>
			<code>
				{lines.map((tokens, i) => (
					<span key={i} className="block">
						{tokens.length === 0 ? " " : render_line(tokens, i)}
					</span>
				))}
			</code>
		</pre>
	);
}

// ---- live uniform readout ----

function useEngineTime(fps = 10) {
	const [time, setTime] = useState(0);
	useEffect(() => {
		let raf: number;
		let last = 0;
		const start = performance.now();
		const loop = (now: number) => {
			if (now - last > 1000 / fps) {
				last = now;
				setTime((now - start) / 1000);
			}
			raf = requestAnimationFrame(loop);
		};
		raf = requestAnimationFrame(loop);
		return () => cancelAnimationFrame(raf);
	}, [fps]);
	return time;
}

function UniformPanel({ width, height }: { width: number; height: number }) {
	const t = useEngineTime();
	return (
		<div className="absolute bottom-2 left-2 space-y-0.5 rounded-md border border-border bg-card/90 px-2 py-1.5 font-mono text-[10px] sm:bottom-3 sm:left-3 sm:px-3 sm:py-2 sm:text-xs">
			<div className="text-muted-foreground">React UI, on top</div>
			<div>
				u_time <span className="float-right">{t.toFixed(2)}</span>
			</div>
			<div>
				u_resolution{" "}
				<span className="float-right">
					{width} × {height}
				</span>
			</div>
		</div>
	);
}

// ---- layout ----

function Step({
	num,
	title,
	children,
}: {
	num: string;
	title: string;
	children: ReactNode;
}) {
	return (
		<div className="flex min-w-0 flex-col clamp-[gap,2,3,20rem,96rem]">
			<div className="flex items-baseline clamp-[gap,3,4,20rem,96rem]">
				<span className="text-muted-foreground border px-2 ">
					{num}
				</span>
				<h3 className="clamp-[text,base,xl,20rem,96rem]">{title}</h3>
			</div>
			{children}
		</div>
	);
}

const IMPORT_SNIPPET = `import venus from "./venus.glsl";`;

const SCENE_SNIPPET = `const rect = new shader_rect({
  x: 0, y: 0, shader: venus_shader,
  width: e.canvas.width,
  height: e.canvas.height,
});
return new scene([new layer([rect])]);`;

const PALETTE: [number, number, number][] = [
	[240, 198, 160], // peach (original)
	[255, 89, 64], // hot coral
	[64, 220, 255], // cyan
	[255, 64, 168], // magenta
	[126, 255, 96], // green
	[255, 214, 64], // yellow
];

export function ShadersSection() {
	const [canvasSize, setCanvasSize] = useState({
		width: 0,
		height: 0,
	});

	const parentRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const element = parentRef.current;
		if (!element) return;

		const observer = new ResizeObserver(([entry]) => {
			if (!entry) return;

			const { width, height } = entry.contentRect;

			setCanvasSize({
				width: Math.round(width),
				height: Math.round(height),
			});
		});

		observer.observe(element);

		return () => observer.disconnect();
	}, []);

	const [pixel_size, set_pixel_size] = useState(2);
	const [disk_speed, set_disk_speed] = useState(45);
	const [fps, set_fps] = useState(12);
	const [disk_rgb, set_disk_rgb] = useState<[number, number, number]>(
		PALETTE[0]!,
	);

	const apply_uniforms = () => {
		venusShader.uniforms.u_pixelSize = pixel_size;
		venusShader.uniforms.u_diskSpeed = disk_speed;
		venusShader.uniforms.u_fps = fps;
		venusShader.uniforms.u_peach = new color(...disk_rgb);
	};
	apply_uniforms();

	const makeScene = useMemo(
		() => (engineInstance: engine) => {
			const venus = new shader_rect({
				x: 0,
				y: 0,
				width: engineInstance.canvas.width,
				height: engineInstance.canvas.height,
				shader: venusShader,
				uniforms: venusShader.uniforms,
			});
			return new scene([new layer([venus])]);
		},
		[],
	);

	const number_controls: Record<string, number_control> = {
		u_pixelSize: {
			value: pixel_size,
			step: 1,
			min: 1,
			max: 12,
			on_change: set_pixel_size,
		},
		u_diskSpeed: {
			value: disk_speed,
			step: 1,
			min: 0,
			max: 120,
			on_change: set_disk_speed,
		},
		u_fps: {
			value: fps,
			step: 1,
			min: 1,
			max: 30,
			on_change: set_fps,
		},
	};

	const uniform_snippet = `const venus_shader = new shader(venus, {
  u_pixelSize: ${pixel_size},
  u_disk: new color(${disk_rgb.join(", ")}),
  u_diskSpeed: ${disk_speed},
  u_fps: ${fps},
});`;

	return (
		<section className="flex flex-col clamp-[gap,6,10,20rem,96rem]  clamp-[pb,8,20,20rem,96rem]">
			<div className="grid  items-start lg:grid-cols-2 grid-cols-1 clamp-[gap,8,14,20rem,96rem]">
				{/* Left: heading + canvas */}
				<div className="flex w-full min-w-0 size-full  flex-col clamp-[gap,5,8,20rem,96rem] lg:flex-1">
					<h2 className="clamp-[text,2xl,3xl] font-bold">
						Just write the shader
					</h2>
					<div
						ref={parentRef}
						className="card relative size-full lg:max-h-full max-h-100 overflow-hidden rounded-xl border"
					>
						<PrototypeCanvas
							className="absolute inset-0 size-full   "
							resolution={canvasSize}
							scene={makeScene}
						/>
						<UniformPanel
							width={canvasSize.width}
							height={canvasSize.height}
						/>
					</div>
				</div>

				{/* Right: steps */}
				<div className="flex w-full min-w-0 flex-col clamp-[gap,8,10,20rem,96rem] clamp-[text,xs,sm,20rem,96rem] lg:flex-1">
					<p className="leading-relaxed text-muted-foreground hidden ">
						GLSLESC runs the WebGL2 side: context, loop, resizing,
						uniform types. You bring the fragment shader, written by
						hand or by your AI, and tune it from JavaScript.
					</p>

					<Step num="01" title="Import the .glsl file">
						<Highlighted code={IMPORT_SNIPPET} />
						<p className="text-muted-foreground">
							With Vite, vite-plugin-glsl turns the file into a
							string.
						</p>
					</Step>

					<Step num="02" title="Feed it uniforms from JavaScript">
						<InteractiveHighlighted
							code={uniform_snippet}
							numbers={number_controls}
							color_state={{
								rgb: disk_rgb,
								on_click: () => {
									const i = PALETTE.findIndex(
										(c) => c.join() === disk_rgb.join(),
									);
									const next =
										PALETTE[(i + 1) % PALETTE.length]!;
									set_disk_rgb(next);
									venusShader.uniforms.u_peach = new color(
										...next,
									);
								},
							}}
						/>
						<p className="text-muted-foreground">
							Uniforms are plain values: numbers, colors, arrays,
							textures. Drag a number, or click the color. It
							drives the canvas for real.
						</p>
					</Step>

					<Step num="03" title="Put it in a scene">
						<Highlighted code={SCENE_SNIPPET} />
						<p className="text-muted-foreground">
							A rect, in a layer, in a scene, returned by the
							function you hand to the canvas. Stack more layers
							to mix shaders, or render React UI on top as real
							DOM.
						</p>
					</Step>
				</div>
			</div>

			<p className="leading-relaxed text-muted-foreground clamp-[text,xs,sm,20rem,96rem] hidden">
				Declare <code>u_time</code>, <code>u_resolution</code> or{" "}
				<code>u_backdrop</code> and they arrive filled in, with{" "}
				<code>v_uv</code> across the rect. No context, buffers or render
				loop to write.
			</p>
		</section>
	);
}
