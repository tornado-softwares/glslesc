"use client";

import {
	type CSSProperties,
	type ReactNode,
	useEffect,
	useLayoutEffect,
	useRef,
} from "react";

import type { react_entity } from "../entities/react_entity";

const use_isomorphic_layout_effect =
	typeof window === "undefined" ? useEffect : useLayoutEffect;

export function react_entity_node(data: {
	entity: react_entity;
	id: string;
	x: number;
	y: number;
	anchor_x?: number;
	anchor_y?: number;
	className?: string;
	style?: CSSProperties;
	children?: ReactNode;
}) {
	const ref = useRef<HTMLDivElement>(null);
	const { entity, id, x, y, anchor_x = 0.5, anchor_y = 0.5 } = data;
	// biome-ignore lint/correctness/useExhaustiveDependencies: expected
	use_isomorphic_layout_effect(() => {
		const element = ref.current;
		if (!element) return;
		return entity.mount(id, element, {
			x,
			y,
			anchor_x: anchor_x,
			anchor_y: anchor_y,
		});
	}, [entity, id]);

	use_isomorphic_layout_effect(() => {
		entity.set(id, { x, y, anchor_x: anchor_x, anchor_y: anchor_y });
	}, [entity, id, x, y, anchor_x, anchor_y]);

	return (
		<div
			ref={ref}
			className={data.className}
			style={{
				position: "absolute",
				...data.style,
			}}
		>
			{data.children}
		</div>
	);
}
