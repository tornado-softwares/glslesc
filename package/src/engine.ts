import { canvas } from "@/canvas";
import type { scene } from "@/scene";

export type engine_options = {
	max_fps?: number;
	lod_fps?: number;
	lod_ratio?: number;
	root_margin?: string;
	static?: boolean;
	static_duration?: number;
	debug?: boolean;
	manual?: boolean;
};

const running = new Set<engine>();
let raf_id: number | null = null;

function frame(now: number): void {
	raf_id = null;
	for (const e of [...running]) {
		try {
			e.step(now);
		} catch (error) {
			console.error("engine step failed, pausing this scene:", error);
			e.stop();
		}
	}
	if (running.size > 0) raf_id = requestAnimationFrame(frame);
}

function register(e: engine): void {
	running.add(e);
	if (raf_id === null) raf_id = requestAnimationFrame(frame);
}

function unregister(e: engine): void {
	running.delete(e);
	if (running.size === 0 && raf_id !== null) {
		cancelAnimationFrame(raf_id);
		raf_id = null;
	}
}

export class engine {
	readonly canvas: canvas;

	time = 0;

	private readonly options: Required<engine_options>;
	private active_scene: scene | null = null;
	private playing = false;
	private visible = true;
	private ratio = 1;
	private last_timestamp = 0;
	private last_render = 0;
	private started_at: number | null = null;
	private frozen = false;
	private observer: IntersectionObserver | null = null;

	private frame_count = 0;
	private fps_timer = 0;

	private readonly on_visibility_change = () => this.sync();

	constructor(element: HTMLCanvasElement, options: engine_options = {}) {
		this.options = {
			max_fps: options.max_fps ?? 60,
			lod_fps: options.lod_fps ?? 20,
			lod_ratio: options.lod_ratio ?? 0.5,
			root_margin: options.root_margin ?? "100px",
			static: options.static ?? false,
			static_duration: options.static_duration ?? 5000,
			debug: options.debug ?? false,
			manual: options.manual ?? false,
		};

		this.canvas = new canvas(element);
		this.canvas.render();

		if (typeof IntersectionObserver !== "undefined") {
			this.visible = false;
			this.observer = new IntersectionObserver(
				(entries) => {
					const entry = entries[entries.length - 1];
					if (!entry) return;
					this.visible = entry.isIntersecting;
					this.ratio = entry.intersectionRatio;
					this.sync();
				},
				{
					rootMargin: this.options.root_margin,
					threshold: [0, 0.25, 0.5, 0.75, 1],
				},
			);
			this.observer.observe(element);
		}

		document.addEventListener(
			"visibilitychange",
			this.on_visibility_change,
		);
	}

	play(scene: scene): void {
		this.active_scene = scene;
		this.playing = true;
		this.started_at = null;
		this.frozen = false;
		this.frame_count = 0;
		this.fps_timer = 0;
		this.time = 0;
		this.sync();
		if (this.options.manual) this.render_at(0);
	}

	stop(): void {
		this.playing = false;
		this.sync();
	}
	redraw(): void {
		if (!this.active_scene) return;
		this.tick(0, false);
	}

	render_at(time: number): void {
		this.time = time;
		this.tick(0, false);
	}

	destroy(): void {
		this.stop();
		this.observer?.disconnect();
		this.observer = null;
		document.removeEventListener(
			"visibilitychange",
			this.on_visibility_change,
		);
	}

	step(now: number): void {
		const use_lod = this.ratio < this.options.lod_ratio;
		const fps = use_lod ? this.options.lod_fps : this.options.max_fps;
		const interval = 1000 / fps;

		if (now - this.last_render < interval - 1) return;

		const dt = Math.min((now - this.last_timestamp) / 1000, 0.1);
		this.last_timestamp = now;
		this.last_render = now;

		if (this.options.debug) {
			this.frame_count++;
			this.fps_timer += dt;
			if (this.fps_timer >= 1) {
				console.log(
					`FPS: ${Math.round(this.frame_count / this.fps_timer)}`,
				);
				this.frame_count = 0;
				this.fps_timer = 0;
			}
		}

		this.tick(dt, true);

		if (this.options.static) {
			if (this.started_at === null) this.started_at = now;
			if (now - this.started_at >= this.options.static_duration) {
				this.frozen = true;
				unregister(this);
			}
		}
	}

	private sync(): void {
		if (this.options.manual) return;
		const should_run =
			this.playing &&
			this.visible &&
			!document.hidden &&
			!!this.active_scene &&
			!this.frozen;

		if (should_run && !running.has(this)) {
			const now = performance.now();
			this.last_timestamp = now;
			this.last_render = 0;
			register(this);
		} else if (!should_run) {
			unregister(this);
		}
	}

	private tick(dt: number, advance: boolean): void {
		if (!this.active_scene) return;
		if (advance) this.time += dt;
		this.canvas.clear(this.active_scene.background);
		for (const layer of this.active_scene.layers) {
			if (!layer.visible) continue;

			for (const obj of layer.objects) {
				obj.update(dt, this.time);
				obj.draw(this.canvas);
			}
		}
		this.canvas.render();
	}
}
