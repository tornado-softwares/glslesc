import type { entity } from "@/entity";

export class layer {
	readonly objects: entity[] = [];
	visible: boolean = true;

	constructor(objects: entity[] = []) {
		this.objects.push(...objects);
	}

	add(...entities: entity[]): this {
		this.objects.push(...entities);
		return this;
	}
}
