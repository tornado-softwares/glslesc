import type { canvas } from "@/canvas";
import { color } from "@/data/color";
import { entity } from "@/entity";

export class rect extends entity {
	width: number;
	height: number;
	color: color;

	constructor(data: {
		x?: number;
		y?: number;
		width: number;
		height: number;
		color?: color;
	}) {
		super(data.x ?? 0, data.y ?? 0);
		this.width = data.width;
		this.height = data.height;
		this.color = data.color ?? new color(0, 0, 0, 0);
	}

	draw(c: canvas): void {
		const start_x = Math.max(0, Math.floor(this.x));
		const start_y = Math.max(0, Math.floor(this.y));
		const end_x = Math.min(c.width, Math.floor(this.x + this.width));
		const end_y = Math.min(c.height, Math.floor(this.y + this.height));
		const packed_color = this.color.packed;
		const pixels = c.pixels;
		const stride = c.width;
		for (let y = start_y; y < end_y; y++) {
			const row_offset = y * stride;
			pixels.fill(packed_color, row_offset + start_x, row_offset + end_x);
		}
	}
}
