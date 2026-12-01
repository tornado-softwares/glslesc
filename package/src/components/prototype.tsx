"use client";

import type { CSSProperties, ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { engine } from "@/engine";
import type { scene } from "@/scene";

export function prototype_canvas(data: {
	scene: (engine: engine, scale: number) => scene;
	resolution: { width: number; height: number };
	static?: boolean;
	debug?: boolean;
	children?: ReactNode;
	className?: string;
}) {
	const wrapper = useRef<HTMLDivElement>(null);
	const canvas = useRef<HTMLCanvasElement>(null);
	// buffer width in DEVICE pixels
	const [bufferWidth, setBufferWidth] = useState(0);

	// 1. measure the real size in device pixels
	useEffect(() => {
		const el = wrapper.current;
		if (!el) return;
		let timer: ReturnType<typeof setTimeout>;
		const measure = (entry?: ResizeObserverEntry) => {
			const dpb = entry?.devicePixelContentBoxSize?.[0]?.inlineSize;
			const w =
				dpb ??
				Math.round(el.clientWidth * (window.devicePixelRatio || 1));
			clearTimeout(timer);
			timer = setTimeout(
				() => setBufferWidth((prev) => (prev === w ? prev : w)),
				120,
			);
		};
		const ro = new ResizeObserver((entries) => measure(entries[0]));
		try {
			ro.observe(el, { box: "device-pixel-content-box" });
		} catch {
			ro.observe(el); // Safari fallback
		}
		measure();
		// zoom changes devicePixelRatio without always resizing the element
		const onResize = () => measure();
		window.addEventListener("resize", onResize);
		return () => {
			clearTimeout(timer);
			ro.disconnect();
			window.removeEventListener("resize", onResize);
		};
	}, []);

	// 2. (re)create the engine at native resolution
	useEffect(() => {
		const c = canvas.current;
		if (!c || bufferWidth <= 0) return;
		const w = bufferWidth;
		const h = Math.round(
			(w * data.resolution.height) / data.resolution.width,
		);
		c.width = w;
		c.height = h;
		const e = new engine(c, {
			lod_fps: 10,
			static: data.static ?? false,
			debug: data.debug ?? false,
			static_duration: 100,
		});
		e.play(data.scene(e, w / data.resolution.width));
		return () => e.destroy();
	}, [
		bufferWidth,
		data.scene,
		data.static,
		data.debug,
		data.resolution.width,
		data.resolution.height,
	]);

	return (
		<div
			ref={wrapper}
			className={data.className}
			style={{
				position: "relative",
				width: "100%",
				aspectRatio: `${data.resolution.width} / ${data.resolution.height}`,
				containerType: "inline-size",
			}}
		>
			<canvas
				ref={canvas}
				style={{
					display: "block",
					width: "100%",
					height: "100%",
					imageRendering: "pixelated",
				}}
			/>
			{data.children && (
				<div
					data-canvas-space={data.resolution.width}
					style={
						{
							position: "absolute",
							inset: 0,
							"--u": `calc(100cqw / ${data.resolution.width})`,
							"--spacing": "calc(var(--u) * 4)",
							fontSize: "var(--u)",
						} as CSSProperties
					}
				>
					{data.children}
				</div>
			)}
		</div>
	);
}
