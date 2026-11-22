import { color } from "@/data/color";
import { layer } from "@/layer";

export class scene {
	readonly layers: layer[] = [];
	background: color = new color(0, 0, 0, 0);

	constructor(
		layers: layer[] = [new layer([])],
		data?: { background?: color },
	) {
		if (data) {
			if (data.background) {
				this.background = data.background;
			}
		}
		this.layers.push(...layers);
	}
}
