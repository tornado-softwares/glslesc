"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

const layers = [
	{
		label: "React DOM",
		flatBorder: false,
		content: (
			<img
				src="/images/layer3.png"
				alt="Background"
				className="absolute inset-0 h-full w-full object-cover"
			/>
		),
	},
	{
		label: "React DOM",
		flatBorder: false,
		content: (
			<img
				src="/images/layer2.png"
				alt="Middle"
				className="absolute inset-0 h-full w-full object-cover"
			/>
		),
	},
	{
		label: "GLSL ES",
		flatBorder: true, // the only layer that shows a border in 2D
		content: (
			<img
				src="/images/layer1.png"
				alt="Foreground"
				className="absolute inset-0 h-full w-full object-cover"
			/>
		),
	},
];

const N = layers.length;

export function LayersSection() {
	const [tilted, setTilted] = useState(false);

	useEffect(() => {
		const id = setInterval(() => setTilted((t) => !t), 2500);
		return () => clearInterval(id);
	}, []);

	return (
		<section className="clamp-[px,1rem,0rem] clamp-[pt,4rem,5rem] clamp-[pb,5rem,10rem] clamp-[space-y,2.5rem,5rem]">
			<h1 className="clamp-[text,2xl,4xl] text-center">
				What does this thing do ?
			</h1>

			<div className="grid grid-cols-1 xl:grid-cols-2 clamp-[gap,3rem,8.75rem]">
				<div className="flex flex-col items-start justify-between clamp-[gap,0.75rem,1rem]">
					<h2 className="clamp-[text,2xl,3xl] font-bold">
						Layer composition
					</h2>
					<div className="clamp-[text,sm,base] clamp-[space-y,0.375rem,0.5rem] text-muted-foreground">
						<p>
							{">"} A scene is a list of layers, each containing
							entities such as GLSL shaders, rectangles, text, or
							even a React element.
						</p>
						<p>
							{">"} The engine renders the layers into a single
							pixel buffer. The DOM is layered on top, aligned
							with those same pixels.
						</p>
						<p>
							{">"} Each canvas is loaded only when it becomes
							visible and can be rendered either statically or
							dynamically.
						</p>
					</div>
					<Button>Read the docs</Button>
				</div>

				<div className="flex items-center justify-center perspective-distant clamp-[py,2rem,0rem]">
					<div
						data-tilted={tilted}
						className="group relative aspect-[16/9] max-w-full clamp-[w,16rem,35.5rem] clamp-[--gap,3rem,6rem] clamp-[--label-y,2.5rem,3.75rem] transform-3d rotate-x-0 rotate-z-0 data-[tilted=true]:rotate-x-60 data-[tilted=true]:-rotate-z-35 transition-transform duration-1500 ease-in-out motion-reduce:transition-none"
					>
						{layers.map((layer, i) => {
							const depth = N - 1 - i;
							// centre le stack autour de z=0 : -GAP, 0, +GAP
							const centered = depth - (N - 1) / 2;
							return (
								<div
									key={`${layer.label}-${i}`}
									data-flat-border={layer.flatBorder}
									style={
										{
											"--z": `calc(${centered} * var(--gap))`,
											"--z-flat": `${depth * 0.01}px`,
											zIndex: depth + 1,
										} as React.CSSProperties
									}
									className="absolute inset-0 border border-transparent clamp-[p,0.5rem,1rem] shadow-none [translate:0_0_var(--z-flat)] transition-[translate,border-color,box-shadow] duration-1000 ease-in-out motion-reduce:transition-none data-[flat-border=true]:border-border group-data-[tilted=true]:border-border group-data-[tilted=true]:shadow-lg group-data-[tilted=true]:[translate:0_0_var(--z)]"
								>
									<p className="relative z-10 clamp-[text,xs,base] opacity-0 [translate:0_0] transition-[translate,opacity] duration-1000 ease-in-out motion-reduce:transition-none group-data-[tilted=true]:opacity-100 group-data-[tilted=true]:[translate:0_calc(var(--label-y)*-1)]">
										{layer.label}
									</p>
									{layer.content}
								</div>
							);
						})}
					</div>
				</div>
			</div>
		</section>
	);
}
