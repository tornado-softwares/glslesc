import type { canvas } from "@/canvas";

export abstract class entity {
	x: number;
	y: number;

	on_update?: (dt: number, time?: number) => void;

	constructor(x: number = 0, y: number = 0) {
		this.x = x;
		this.y = y;
	}

	update(dt: number, time?: number): void {
		if (this.on_update) this.on_update(dt, time);
	}

	abstract draw(canvas: canvas): void;
}
