export type texture_source = string | TexImageSource;

export class texture {
	image: TexImageSource | null = null;
	source: texture_source;
	version = 0;

	constructor(source: texture_source) {
		this.source = source;
		this.assign(source);
	}

	set(source: texture_source): void {
		this.source = source;
		this.assign(source);
	}

	private assign(source: texture_source): void {
		if (typeof source !== "string") {
			this.image = source;
			this.version++;
			return;
		}

		this.image = null;
		if (typeof Image === "undefined") return;

		const image = new Image();
		image.crossOrigin = "anonymous";
		image.onload = () => {
			if (this.source !== source) return;
			this.image = image;
			this.version++;
		};
		image.src = source;
	}
}
