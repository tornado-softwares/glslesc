export class color {
	readonly packed: number;
	readonly vector4: [number, number, number, number];
	constructor(
		readonly red: number,
		readonly green: number,
		readonly blue: number,
		readonly alpha: number = 255,
	) {
		if (red > 255 || green > 255 || blue > 255 || alpha > 255) {
			throw new Error("RGBA values must be <= 255");
		}
		if (red < 0 || green < 0 || blue < 0 || alpha < 0) {
			throw new Error("RGBA values must be >= 0");
		}
		this.packed =
			((alpha & 0xff) << 24) |
			((blue & 0xff) << 16) |
			((green & 0xff) << 8) |
			(red & 0xff);
		this.vector4 = [red, green, blue, alpha];
	}

	get vec4(): [number, number, number, number] {
		return [
			this.red / 255,
			this.green / 255,
			this.blue / 255,
			this.alpha / 255,
		];
	}

	get vec3(): [number, number, number] {
		return [this.red / 255, this.green / 255, this.blue / 255];
	}
}
