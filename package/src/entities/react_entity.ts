import type { canvas } from "@/canvas";
import { entity } from "@/entity";

export type react_node_options = {
	x: number;
	y: number;
	anchor_x?: number;
	anchor_y?: number;
	visible?: boolean;
};

type react_node = {
	element: HTMLElement;
	x: number;
	y: number;
	anchor_x: number;
	anchor_y: number;
	visible: boolean;
	width: number;
	height: number;
	observer: ResizeObserver | null;
	applied_key: string;
	applied_visibility: boolean;
};

export function react_position(data: {
	x: number;
	y: number;
	width: number;
	height: number;
	anchor_x?: number;
	anchor_y?: number;
}): { left: string; top: string } {
	const anchor_x = data.anchor_x ?? 0.5;
	const anchor_y = data.anchor_y ?? 0.5;
	const x = data.x - anchor_x * data.width;
	const y = data.y - anchor_y * data.height;
	return {
		left: `calc(${x} * var(--u))`,
		top: `calc(${y} * var(--u))`,
	};
}

export function react_layout_size(element: HTMLElement): {
	width: number;
	height: number;
} {
	const space = element.closest<HTMLElement>("[data-canvas-space]");
	const canvas_width = Number(space?.dataset.canvasSpace ?? 0);
	const space_width = space?.getBoundingClientRect().width ?? 0;
	const scale =
		canvas_width > 0 && space_width > 0 ? space_width / canvas_width : 1;
	const rect = element.getBoundingClientRect();
	return {
		width: rect.width / scale,
		height: rect.height / scale,
	};
}

export class react_entity extends entity {
	private readonly nodes = new Map<string, react_node>();
	mount(
		id: string,
		element: HTMLElement,
		options: react_node_options,
	): () => void {
		this.unmount(id, element);
		const size = react_layout_size(element);
		const node: react_node = {
			element,
			x: options.x,
			y: options.y,
			anchor_x: options.anchor_x ?? 0.5,
			anchor_y: options.anchor_y ?? 0.5,
			visible: options.visible ?? true,
			width: size.width,
			height: size.height,
			observer: null,
			applied_key: "",
			applied_visibility: true,
		};
		if (typeof ResizeObserver !== "undefined") {
			node.observer = new ResizeObserver(() => {
				const measured = react_layout_size(element);
				node.width = measured.width;
				node.height = measured.height;
			});
			node.observer.observe(element);
		}

		this.nodes.set(id, node);
		this.place(id);
		return () => this.unmount(id, element);
	}

	unmount(id: string, element?: HTMLElement): void {
		const node = this.nodes.get(id);
		if (!node) return;
		if (element && node.element !== element) return;
		node.observer?.disconnect();
		this.nodes.delete(id);
	}

	set(id: string, options: Partial<react_node_options>): void {
		const node = this.nodes.get(id);
		if (!node) return;

		if (options.x !== undefined) node.x = options.x;
		if (options.y !== undefined) node.y = options.y;
		if (options.anchor_x !== undefined) node.anchor_x = options.anchor_x;
		if (options.anchor_y !== undefined) node.anchor_y = options.anchor_y;
		if (options.visible !== undefined) node.visible = options.visible;

		this.place(id);
	}

	port(
		id: string,
		fraction_x = 0.5,
		fraction_y = 0.5,
	): [number, number] | null {
		const node = this.nodes.get(id);
		if (!node) return null;
		return [
			node.x + (fraction_x - node.anchor_x) * node.width,
			node.y + (fraction_y - node.anchor_y) * node.height,
		];
	}

	draw(_c: canvas): void {
		for (const id of this.nodes.keys()) this.place(id);
	}

	private place(id: string): void {
		const node = this.nodes.get(id);
		if (!node) return;
		const style = node.element.style;
		const position = react_position(node);
		const key = `${position.left}|${position.top}`;
		if (key !== node.applied_key) {
			style.position = "absolute";
			style.transform = "none";
			style.left = position.left;
			style.top = position.top;
			node.applied_key = key;
		}
		if (node.visible !== node.applied_visibility) {
			style.visibility = node.visible ? "visible" : "hidden";
			node.applied_visibility = node.visible;
		}
	}
}
