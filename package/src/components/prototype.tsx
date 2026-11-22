"use client";

import type { CSSProperties, ReactNode } from "react";
import { useEffect, useRef } from "react";
import { engine } from "@/engine";
import type { scene } from "@/scene";

export function prototype_canvas(data: {
	scene: (engine: engine) => scene;
	resolution: {
		width: number;
		height: number;
	};
	static?: boolean;
	debug?: boolean;
	children?: ReactNode;
	className?: string;
}) {
	const canvas = useRef<HTMLCanvasElement>(null);
	useEffect(() => {
		if (canvas.current) {
			const e = new engine(canvas.current, {
				lod_fps: 10,
				static: data.static ?? false,
				debug: data.debug ?? false,
				static_duration: 100,
			});
			e.play(data.scene(e));
			return () => e.destroy();
		}
	}, [data.scene, data.static, data.debug]);
	return (
		<div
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
				width={data.resolution.width}
				height={data.resolution.height}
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
