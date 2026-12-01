"use client";

import { oblique_camera } from "glslesc/camera";
import { prototype_canvas as PrototypeCanvas } from "glslesc/components/prototype";
import { color } from "glslesc/data/color";
import { shader } from "glslesc/data/shader";
import { layer } from "glslesc/layer";
import { mesh } from "glslesc/mesh";
import { mesh_sub_scene } from "glslesc/mesh/scene";
import { scene } from "glslesc/scene";
import { create_cube_geometry } from "glslesc/utils/primitives";
import { useMemo, useRef, useState } from "react";
import fragment_shader from "@/shaders/dithered-cube.glsl";
import vertex_shader from "@/shaders/mesh.vert.glsl";

// Wider than the slabs need, so the right side can hold the detail panel.
const CANVAS_WIDTH = 950;
const CANVAS_HEIGHT = 1080;

const FRONT_Z = 0; // front face sits on the unsheared plane (pixel-exact)
const CUBE_DEPTH = 400;

const videoCubeMaterial = new shader(
	fragment_shader,
	{
		u_ditherPx: 2, // canvas pixels per dither cell (meshes override this)
		u_randomness: 0.2, // 0 = clean ordered pattern, 1 = pure noise
		u_contrast: 1.0, // higher = punchier black/white split
		u_seed: 1.0, // shifts the dither phase per instance
		u_midTint: 1, // 0 = strict black/white, > 0 = use the mid tone too

		u_shadow: new color(17, 17, 17),
		u_mid: new color(105, 105, 102),
		u_light: new color(224, 223, 218),
		u_edge: new color(38, 38, 38),
	},
	vertex_shader,
);

type Floor = {
	id: string;
	n: number;
	title: string;
	description: string;
	x: number; // px, top-left origin of the front face
	y: number;
	width: number;
	height: number;
};

const FLOORS: Floor[] = [
	{
		id: "floor-1",
		n: 1,
		title: "AI / MCP",
		description:
			"An MCP server exposes the docs and CLI to Cursor, VS Code, Claude and ChatGPT. Agent skills teach an agent the config and the content node types. intlayer fill uses AI to fill, audit and translate dictionaries.",
		x: 100,
		y: 200,
		width: 600,
		height: 100,
	},
	{
		id: "floor-2",
		n: 2,
		title: "Visual Editor + CMS",
		description:
			"The editor is optional and lets teams edit content without touching code. A full CMS lives at app.intlayer.org.",
		x: 100,
		y: 400,
		width: 600,
		height: 100,
	},
	{
		id: "floor-3",
		n: 3,
		title: "CLI + Compiler",
		description:
			"The CLI can push and pull dictionaries to and from the editor and CMS. npx intlayer extract pulls user-facing strings out of your source and writes a .content file next to each one.",
		x: 100,
		y: 560,
		width: 600,
		height: 200,
	},
	{
		id: "floor-4",
		n: 4,
		title: "Framework libs",
		description:
			"There are integrations for Next.js, React, Vite, React Native, Vue, Nuxt, Svelte, Angular, Express, NestJS, Hono and more. Components use the useIntlayer hook.",
		x: 100,
		y: 800,
		width: 600,
		height: 100,
	},
	{
		id: "floor-5",
		n: 5,
		title: "Core content",
		description:
			"You declare content in *.content.ts files with t({ en, fr, es }). Intlayer converts these into structured dictionaries, and TypeScript types them.",
		x: 100,
		y: 940,
		width: 600,
		height: 120,
	},
];

/** Vertical gap (canvas px) left between slabs when they are stacked. */
const STACK_GAP = 6;

type stacked_floor = Floor & { stackedY: number };

/**
 * Compress the floors into one tight tower: gaps shrink to STACK_GAP while
 * the slab heights are preserved. The tower stays centered on the floor
 * layout, so the transition reads as the stack opening up.
 */
function stackFloors(floors: Floor[]): stacked_floor[] {
	const top = Math.min(...floors.map((f) => f.y));
	const bottom = Math.max(...floors.map((f) => f.y + f.height));
	const center = (top + bottom) / 2;
	const totalHeight =
		floors.reduce((sum, f) => sum + f.height, 0) +
		STACK_GAP * (floors.length - 1);

	let cursor = center - totalHeight / 2;
	return floors.map((f) => {
		const stackedY = cursor;
		cursor += f.height + STACK_GAP;
		return { ...f, stackedY };
	});
}

const LAYOUT = stackFloors(FLOORS);

export default function Layers() {
	// `true` while the pointer is over the scene, drives the unstack animation.
	const hovered = useRef(false);
	// Index into LAYOUT of the slab whose details show in the right panel.
	const [selected, setSelected] = useState(0);
	// Overlay labels, moved in lockstep with their cube by the engine.
	const labelRefs = useRef<Array<HTMLElement | null>>([]);

	const selectedFloor = LAYOUT[selected] ?? LAYOUT[0];

	const makeScene = useMemo(
		() => () => {
			const cubes = LAYOUT.map((f, index) => {
				const x = f.x + f.width / 2 - CANVAS_WIDTH / 2;
				const z = FRONT_Z - CUBE_DEPTH / 2;
				const stackedY =
					CANVAS_HEIGHT / 2 - (f.stackedY + f.height / 2);
				const unstackedY = CANVAS_HEIGHT / 2 - (f.y + f.height / 2);
				const rate = 10 - index * 1.1;
				const dir = index % 2 === 0 ? 1 : -1;
				let progress = 0;
				let wiggle = 0;

				return new mesh(create_cube_geometry(), videoCubeMaterial, {
					position: [x, stackedY, z],
					scale: [f.width / 2, f.height / 2, CUBE_DEPTH / 2],
					on_update: ({ time, mesh: m }) => {
						const target = hovered.current ? 1 : 0;
						progress +=
							(target - progress) * (1 - Math.exp(-rate * time));
						const y = stackedY + (unstackedY - stackedY) * progress;

						// Overall hover: slabs fan out horizontally, alternating sides
						const wTarget = hovered.current ? 1 : 0;
						wiggle +=
							(wTarget - wiggle) * (1 - Math.exp(-rate * time));

						const px = x + 44 * dir * wiggle;
						const py = y;
						m.position = [px, py, z];
						const dx = px - x;
						const dy = py - y;

						// Front faces sit on the unsheared plane, so a world y maps
						// 1:1 to canvas y and the label stays glued to its slab. A
						// custom property keeps it out of React's control, so a
						// re-render (e.g. selecting a slab) can't snap it back.
						const label = labelRefs.current[index];
						if (label) {
							const top =
								CANVAS_HEIGHT / 2 - (y + dy + f.height / 2);
							label.style.setProperty(
								"--label-y",
								`${(top / CANVAS_HEIGHT) * 100}%`,
							);
							label.style.setProperty(
								"--label-x",
								`${((f.x + dx) / CANVAS_WIDTH) * 100 + 1}%`,
							);
						}
					},
				});
			});

			const cubeScene = new mesh_sub_scene({
				width: CANVAS_WIDTH,
				height: CANVAS_HEIGHT,
				camera: new oblique_camera({
					target: [0, 0, 0],
					height: CANVAS_HEIGHT,
					angle: Math.PI / 4,
					depth_scale: 0.5,
				}),
				objects: cubes,
			});
			return new scene([new layer([cubeScene])]);
		},
		[],
	);

	return (
		<section className="h-screen   flex flex-col items-center justify-center">
			<div className="grid grid-cols-2 max-w-7xl">
				<div
					className="relative overflow-hidden rounded-lg "
					style={{ containerType: "inline-size" }}
					onPointerEnter={() => {
						hovered.current = true;
					}}
					onPointerLeave={() => {
						hovered.current = false;
					}}
				>
					<PrototypeCanvas
						resolution={{
							width: CANVAS_WIDTH,
							height: CANVAS_HEIGHT,
						}}
						scene={makeScene}
						className="block w-full "
					/>

					{/* overlay: same coordinate space as the canvas, in % so it scales */}
					<div className="pointer-events-none absolute inset-0">
						{LAYOUT.map((f, index) => (
							<button
								key={f.id}
								ref={(el) => {
									labelRefs.current[index] = el;
								}}
								type="button"
								onClick={() => setSelected(index)}
								className={`  pointer-events-auto absolute block cursor-pointer appearance-none border-0 bg-transparent p-0 text-left`}
								style={{
									left: `calc(var(--label-x, ${(f.x / CANVAS_WIDTH) * 100 + 1}%) + 4px)`,
									top: `calc(var(--label-y, ${(f.stackedY / CANVAS_HEIGHT) * 100}%) + 4px)`,
									width: `calc(${(f.width / CANVAS_WIDTH) * 100 - 2}% - 8px)`,
									height: `calc(${(f.height / CANVAS_HEIGHT) * 100}% - 8px)`,
								}}
							>
								<div className="flex h-full w-full items-center justify-between p-[0.5%]">
									<div
										data-selected={selected === index}
										className="relative flex size-full flex-col justify-between overflow-hidden rounded-[3px] border border-neutral-700/50 bg-[#0A0A0A] p-2 data-[selected=true]:border-emerald-900"
									>
										<div className="flex items-center justify-between gap-2">
											<h1 className="font-medium font-mono">
												{f.title}
											</h1>
											<div className="flex shrink-0 items-center gap-1.5 font-mono text-[10px] text-neutral-500">
												{f.height > 100 && (
													<span>2U</span>
												)}
												<span
													className={`size-1.5 rounded-full ${
														selected === index
															? "bg-emerald-500 shadow-[0_0_4px] shadow-emerald-400"
															: "bg-neutral-700"
													}`}
												/>
												<span className="size-1.5 animate-pulse rounded-full bg-amber-400/80" />
											</div>
										</div>
										{f.height > 100 && (
											<div className="flex items-center gap-2">
												<div
													className="h-1.5 flex-1 opacity-60"
													style={{
														backgroundImage:
															"repeating-linear-gradient(90deg, #2a2a2a 0 5px, transparent 5px 10px)",
													}}
												/>
												<div className="flex gap-1">
													{[0, 1, 2].map((b) => (
														<span
															key={b}
															className="h-3 w-6 rounded-[2px] border border-neutral-600/60 bg-neutral-900"
														/>
													))}
												</div>
											</div>
										)}
									</div>
								</div>
							</button>
						))}
					</div>
				</div>

				{selectedFloor && (
					<div className="pointer-events-auto relative pt-20 px-8 space-y-3">
						<div className="h-60 border border-dashed text-neutral-500 border-neutral-800 mb-6 rounded-sm grid place-items-center">
							Une image cool ici
						</div>
						<h1 className="text-3xl">{selectedFloor.title}</h1>
						<p className="text-lg text-neutral-400">
							{selectedFloor.description}
						</p>
						<div className="bg-white text-black  flex items-center justify-center w-50 rounded-full py-1.5">
							Open documentation
						</div>
					</div>
				)}
			</div>
		</section>
	);
}
