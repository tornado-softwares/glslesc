"use client";

import type { CSSProperties, ReactNode } from "react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { engine } from "@/engine";
import type { scene } from "@/scene";

const CanvasComponent = (data: {
	scene: (engine: engine, scale: number) => scene;
	resolution: { width: number; height: number };
	static?: boolean;
	debug?: boolean;
	time?: number;
	manual?: boolean;
	buffer_width?: number;
	buffer_height?: number;
	children?: ReactNode;
	className?: string;
}) => {
	const wrapper = useRef<HTMLDivElement>(null);
	const canvas = useRef<HTMLCanvasElement>(null);
	const engineRef = useRef<engine | null>(null);

	const sceneRef = useRef(data.scene);
	sceneRef.current = data.scene;

	const controlled = data.manual === true || data.time !== undefined;
	const has_explicit_buffer =
		data.buffer_width !== undefined && data.buffer_height !== undefined;

	const [bufferWidth, setBufferWidth] = useState(0);

	useEffect(() => {
		if (has_explicit_buffer) return;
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
			ro.observe(el);
		}
		measure();
		const onResize = () => measure();
		window.addEventListener("resize", onResize);
		return () => {
			clearTimeout(timer);
			ro.disconnect();
			window.removeEventListener("resize", onResize);
		};
	}, [has_explicit_buffer]);

	useLayoutEffect(() => {
		const c = canvas.current;
		if (!c) return;

		const width = has_explicit_buffer ? data.buffer_width! : bufferWidth;
		if (width <= 0) return;
		const height = has_explicit_buffer
			? data.buffer_height!
			: Math.round((width * data.resolution.height) / data.resolution.width);
		c.width = width;
		c.height = height;

		const e = new engine(c, {
			lod_fps: 10,
			static: data.static ?? false,
			debug: data.debug ?? false,
			static_duration: 100,
			manual: controlled,
		});
		engineRef.current = e;
		e.play(sceneRef.current(e, width / data.resolution.width));
		if (controlled) e.render_at(data.time ?? 0);
		return () => {
			engineRef.current = null;
			e.destroy();
		};
	}, [
		bufferWidth,
		has_explicit_buffer,
		data.buffer_width,
		data.buffer_height,
		controlled,
		data.static,
		data.debug,
		data.resolution.width,
		data.resolution.height,
	]);

	useLayoutEffect(() => {
		if (!controlled || data.time === undefined) return;
		engineRef.current?.render_at(data.time);
	}, [controlled, data.time]);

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

export const prototype_canvas = CanvasComponent;
export const PrototypeCanvas = CanvasComponent;
