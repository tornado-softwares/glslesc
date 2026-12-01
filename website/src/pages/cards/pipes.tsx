"use client";

import { prototype_canvas as PrototypeCanvas } from "glslesc/components/prototype";
import { react_entity_node as ReactEntityNode } from "glslesc/components/react_node";
import { color } from "glslesc/data/color";
import { shader } from "glslesc/data/shader";
import type { engine } from "glslesc/engine";
import { react_entity } from "glslesc/entities/react_entity";
import { shader_rect } from "glslesc/entities/shader_rect";
import { layer } from "glslesc/layer";
import { scene } from "glslesc/scene";
import React, { useMemo } from "react";
import pipes_shader from "@/shaders/pipes.glsl";

const pipesShader = new shader(pipes_shader, {
	u_pixel: 1,
	u_radius: 3.5,
	u_speed: 100,
	u_trail: 50,
	u_packets: 5,
	u_body: new color(9, 10, 9, 0),
	u_edge: new color(45, 45, 48),
	u_packet: new color(255, 255, 255),
	u_core: new color(255, 255, 255),
});

const CHUNKS = [
	{ id: "01", scope: "nav, hero", tokens: "3.9k" },
	{ id: "02", scope: "pricing", tokens: "4.0k" },
	{ id: "03", scope: "auth, faq", tokens: "3.7k" },
];
const PROVIDERS = ["OpenAI", "Claude", "DeepL", "Ollama"];

export default function Layers() {
	const html = useMemo(() => new react_entity(), []);

	const makeScene = useMemo(
		() => (engineInstance: engine, scale: number) => {
			const points = new Float32Array(8 * 2);
			const axis = new Float32Array(8);
			const pipes = new shader_rect({
				x: 0,
				y: 0,
				width: engineInstance.canvas.width,
				height: engineInstance.canvas.height,
				shader: pipesShader,
				uniforms: {
					u_points: points,
					u_axis: axis,
					u_count: 0,
				},
			});
			pipes.on_update = () => {
				const FLOW_PORTS = [
					{ card: "detect", fx: 1, fy: 0.5, axis: 0 },
					{ card: "chunk", fx: 0, fy: 0.5, axis: 1 },

					{ card: "chunk", fx: 0.5, fy: 1, axis: 1 },
					{ card: "translate", fx: 0.5, fy: 0, axis: 3 },

					{ card: "translate", fx: 1, fy: 0.5, axis: 0 },
					{ card: "write", fx: 0, fy: 0.5, axis: 2 },
				];
				let count = 0;
				for (const port of FLOW_PORTS) {
					const position = html.port(port.card, port.fx, port.fy);
					if (!position) continue;
					points[count * 2] = position[0] * scale;
					points[count * 2 + 1] = position[1] * scale;
					axis[count] = port.axis;
					count++;
				}
				pipes.uniforms.u_count = count;
			};

			return new scene([new layer([html, pipes])]);
		},
		[html],
	);
	return (
		<section className="h-screen grid place-items-center">
			<section className="max-w-6xl w-full card border px-8 pt-8 rounded-xl">
				<h1 className="text-3xl">How it works under the hood</h1>
				<p className="text-lg text-neutral-400">
					A provider-agnostic pipeline designed for structured content
					and predictable results.
				</p>
				<PrototypeCanvas
					className="w-full"
					resolution={{
						width: 1000,
						height: 650,
					}}
					scene={makeScene}
				>
					<ReactEntityNode
						anchor_x={0}
						anchor_y={0}
						entity={html}
						id={"detect"}
						x={50}
						y={20}
						className="z-10  flex h-56 w-80 flex-col justify-between rounded-lg border border-[#222222] bg-[#0d0d0e] p-3"
					>
						<div className="flex items-center justify-between border-b border-[#1e1e1e] pb-2">
							<span className="font-mono text-[10px] text-[#777777]">
								ast-linter · 3 keys
							</span>
						</div>

						{/* Schema & Locale Matrix Table */}
						<div className="my-auto space-y-1.5 font-mono text-[10px]">
							<div className="grid grid-cols-12 px-1.5 text-[9px] uppercase tracking-wider text-[#555555]">
								<div className="col-span-5">Key</div>
								<div className="col-span-1 text-center">EN</div>
								<div className="col-span-2 text-center">FR</div>
								<div className="col-span-2 text-center">JA</div>
								<div className="col-span-2 text-center">DE</div>
							</div>

							{/* Row 1: Missing locale */}
							<div className="grid grid-cols-12 items-center rounded-md border border-[#2d2d30] bg-[#131314] px-1.5 py-1.5">
								<div className="col-span-5 truncate text-[#cccccc]">
									hero.title
								</div>
								<div className="col-span-1 text-center text-[#FFFFFF]">
									✓
								</div>
								<div className="col-span-2 text-center text-[#FFFFFF]">
									✓
								</div>
								<div className="col-span-2 text-center">
									<span className="rounded bg-amber-500/15 px-1 py-0.5 text-[9px] text-amber-400">
										undef
									</span>
								</div>
								<div className="col-span-2 text-center text-[#FFFFFF]">
									✓
								</div>
							</div>

							{/* Row 2: Structural mismatch */}
							<div className="grid grid-cols-12 items-center rounded-md border border-[#2d2d30] bg-[#131314] px-1.5 py-1.5">
								<div className="col-span-5 truncate text-[#cccccc]">
									pricing.cta
								</div>
								<div className="col-span-1 text-center text-[#FFFFFF]">
									✓
								</div>
								<div className="col-span-2 text-center">
									<span className="rounded bg-rose-500/15 px-1 py-0.5 text-[9px] text-rose-400">
										[]≠""
									</span>
								</div>
								<div className="col-span-2 text-center text-[#FFFFFF]">
									✓
								</div>
								<div className="col-span-2 text-center text-[#FFFFFF]">
									✓
								</div>
							</div>

							{/* Row 3: Type mismatch */}
							<div className="grid grid-cols-12 items-center rounded-md border border-[#2d2d30] bg-[#131314] px-1.5 py-1.5">
								<div className="col-span-5 truncate text-[#cccccc]">
									auth.error
								</div>
								<div className="col-span-1 text-center text-[#FFFFFF]">
									✓
								</div>
								<div className="col-span-2 text-center text-[#FFFFFF]">
									✓
								</div>
								<div className="col-span-2 text-center text-[#FFFFFF]">
									✓
								</div>
								<div className="col-span-2 text-center">
									<span className="rounded bg-sky-500/15 px-1 py-0.5 text-[9px] text-sky-400">
										123≠""
									</span>
								</div>
							</div>
						</div>

						{/* Diagnostic Summary Pill */}
						<div className="flex items-center justify-between rounded-md border border-[#2d2d30] bg-[#141415] px-2 py-1 font-mono text-[9.5px]">
							<span className="text-amber-400">1 missing</span>
							<span className="text-rose-400">1 structure</span>
							<span className="text-sky-400">1 type</span>
						</div>
					</ReactEntityNode>

					<ReactEntityNode
						anchor_x={0}
						anchor_y={0}
						entity={html}
						id={"chunk"}
						x={650}
						y={50}
						className="z-10  flex h-56 w-80 flex-col justify-between rounded-lg border border-[#222222] bg-[#0d0d0e] p-3"
					>
						<div className="flex items-center justify-between border-[#1e1e1e] pb-2">
							<span className="font-mono text-[10px] text-[#888888]">
								Payload:{" "}
								<strong className="font-medium text-[#ededed]">
									24.8k
								</strong>{" "}
								tok
							</span>
						</div>
						<div
							className={`my-auto flex flex-col font-mono text-[10px] transition-all duration-300 gap-1.5`}
						>
							{CHUNKS.map((chunk, idx) => (
								<React.Fragment key={chunk.id}>
									<div className="flex items-center justify-between rounded-md border border-[#FFFFFF]/10  px-2.5 py-1.5">
										<div className="flex items-center gap-1.5">
											<span className="text-[#FFFFFF]">
												{"{"}
											</span>
											<span className="text-[#ededed]">
												Chunk {chunk.id}
											</span>
											<span className="text-[#666666]">
												· {chunk.scope}
											</span>
											<span className="text-[#FFFFFF]">
												{"}"}
											</span>
										</div>
										<span className="rounded px-1.5 py-0.5 text-[9px] text-[#FFFFFF]">
											{chunk.tokens}
										</span>
									</div>

									{idx < CHUNKS.length - 1 && (
										<div className="flex items-center gap-1.5 px-1">
											<div className="h-[1px] flex-1 border-t border-dashed border-[#FFFFFF]/40" />
											<span className="text-[8.5px] text-[#666666]">
												AST boundary
											</span>
											<div className="h-[1px] flex-1 border-t border-dashed border-[#FFFFFF]/40" />
										</div>
									)}
								</React.Fragment>
							))}
						</div>

						<div className="flex items-center justify-between  pt-1.5 font-mono text-[9.5px] text-[#777777]">
							<span>Window limit: 4.0k</span>
							<span className={"text-[#FFFFFF]"}>
								"0 broken nodes"
							</span>
						</div>
					</ReactEntityNode>

					<ReactEntityNode
						anchor_x={0}
						anchor_y={0}
						entity={html}
						id={"translate"}
						x={50}
						y={400}
						className="z-10  flex h-56 w-80 flex-col justify-between rounded-lg border border-[#222222] bg-[#0d0d0e] p-3"
					>
						<div className="flex items-center justify-between gap-1 rounded-md border border-[#2d2d30] bg-[#141415] p-0.5 font-mono text-[9.5px]">
							{PROVIDERS.map((item, idx) => (
								<span
									key={item}
									className={`flex-1 rounded py-0.5 text-center ${
										idx === 0
											? "bg-[#FFFFFF] font-semibold text-[#0a0a0a]"
											: "text-[#888888]"
									}`}
								>
									{item}
								</span>
							))}
						</div>

						<div className="my-auto space-y-2 font-mono text-[10px]">
							<div className="flex items-center justify-between rounded-md border border-[#2d2d30] bg-[#131314] px-2.5 py-1.5">
								<div className="flex items-center gap-1.5 text-[#999999]">
									<svg
										className="h-3 w-3 text-[#FFFFFF]"
										viewBox="0 0 24 24"
										fill="none"
										stroke="currentColor"
										strokeWidth={2}
										strokeLinecap="round"
										strokeLinejoin="round"
									>
										<rect
											x="3"
											y="11"
											width="18"
											height="11"
											rx="2"
											ry="2"
										/>
										<path d="M7 11V7a5 5 0 0 1 10 0v4" />
									</svg>
									<span>nav.home (FR)</span>
								</div>
								<span className="rounded bg-[#1e1e20] px-1.5 py-0.5 text-[9px] text-[#888888]">
									preserved
								</span>
							</div>

							<div className="rounded-md border border-[#2d2d30] bg-[#131314] p-2">
								<div className="flex items-center justify-between text-[9.5px]">
									<span className="text-[#888888]">
										via OpenAI · context injected
									</span>
									<span className="text-[#FFFFFF]">
										retry: 1
									</span>
								</div>
								<div className="mt-1.5 space-y-1 text-[9.5px]">
									<div className="flex items-center justify-between text-[#777777] line-through">
										<span>
											Attempt 1: Missing {"{count}"} var
										</span>
										<span className="text-rose-400">✗</span>
									</div>
									<div className="flex items-center justify-between font-medium text-[#FFFFFF]">
										<span>
											Attempt 2: Schema &amp; vars OK
										</span>
										<span>Validated ✓</span>
									</div>
								</div>
							</div>
						</div>

						<div className="flex items-center justify-between border-t border-[#1e1e1e] pt-1.5 font-mono text-[9.5px] text-[#777777]">
							<span>Guardrails: Zod + ICU</span>
							<span className="text-[#FFFFFF]">
								100% compliant
							</span>
						</div>
					</ReactEntityNode>

					<ReactEntityNode
						anchor_x={0}
						anchor_y={0}
						entity={html}
						id={"write"}
						x={600}
						y={400}
						className="z-10  flex h-56 w-80 flex-col justify-between rounded-lg border border-[#222222] bg-[#0d0d0e] p-3"
					>
						<div className="flex items-center gap-10 justify-between border-b border-[#1e1e1e] pb-2 font-mono text-[10px]">
							<span className="text-[#cccccc]">
								hero.content.ts
							</span>
							<span className="rounded border border-[#2d2d30] bg-[#161616] px-2 py-0.5 text-[9.5px] text-[#FFFFFF]">
								AST Clean Diff
							</span>
						</div>

						<div className="my-auto overflow-hidden rounded-md border border-[#2d2d30] bg-[#121213] p-2 font-mono text-[10px] leading-[1.55]">
							<div className="text-[#555555]">
								{" "}
								// Hero dictionary
							</div>
							<div className="text-[#999999]">
								{" "}
								title: t({"{"}
							</div>
							<div className="text-[#999999]">
								{" "}
								en: &apos;Ship globally&apos;,
							</div>
							<div className="text-[#999999]">
								{" "}
								fr: &apos;Déployer partout&apos;,
							</div>
							<div className="-mx-2 bg-[#58a63c]/15 px-2 font-medium text-[#FFFFFF]">
								+ ja: &apos;世界中にデプロイ&apos;,
							</div>
							<div className="text-[#999999]"> {"}"}),</div>
						</div>

						<div className="flex items-center justify-between border-t border-[#1e1e1e] pt-1.5 font-mono text-[9.5px]">
							<span className="text-[#FFFFFF]">
								+1 addition · 0 churn
							</span>
							<span className="text-[#666666]">LF · 2-space</span>
						</div>
					</ReactEntityNode>
				</PrototypeCanvas>
			</section>
		</section>
	);
}
