// Half AI Generated

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "waku";
import { Footer } from "@/components/landing/footer";
import { Header } from "@/components/landing/header";

const BASE_W = 1920;
const BASE_H = 1080;

type Controller = { pause: () => void; play: () => void };

// Patches the iframe's timing APIs from the outside (same-origin only)
function installController(
	win: Window & typeof globalThis,
	framesBeforePause = 3,
): Controller {
	const w = win as any;
	if (w.__thumbCtrl) return w.__thumbCtrl; // never patch twice

	const realRaf = win.requestAnimationFrame.bind(win);
	const realCancel = win.cancelAnimationFrame.bind(win);
	const realNow = win.performance.now.bind(win.performance);

	let paused = false;
	let pausedAt = 0;
	let offset = 0; // total time spent paused
	let nextId = 1;
	let framesLeft = framesBeforePause;
	const pending = new Map<number, FrameRequestCallback>();

	const pause = () => {
		if (paused) return;
		paused = true;
		pausedAt = realNow();
	};

	const schedule = (cb: FrameRequestCallback) =>
		realRaf((t) => {
			cb(t - offset);
			// let a few real frames draw, then freeze on a rendered image
			if (framesLeft > 0 && --framesLeft === 0) pause();
		});

	// Keep the shader clock continuous across pauses
	win.performance.now = () => (paused ? pausedAt : realNow()) - offset;

	win.requestAnimationFrame = (cb) => {
		if (paused) {
			const id = -nextId++;
			pending.set(id, cb);
			return id;
		}
		return schedule(cb);
	};

	win.cancelAnimationFrame = (id) => {
		if (pending.delete(id)) return;
		realCancel(id);
	};

	const ctrl: Controller = {
		pause,
		play() {
			if (!paused) return;
			framesLeft = 0; // after the first hover, no more auto-pause
			offset += realNow() - pausedAt;
			paused = false;
			const cbs = [...pending.values()];
			pending.clear();
			cbs.forEach(schedule);
		},
	};

	w.__thumbCtrl = ctrl;
	return ctrl;
}
type Box = { top: number; left: number; width: number; height: number };

const HOVER_DELAY = 150;
const DURATION = 450;

function getTarget(): Box {
	const width = Math.min(
		window.innerWidth * 0.9,
		window.innerHeight * 0.85 * (16 / 9),
		1500,
	);
	const height = width * (9 / 16);
	return {
		width,
		height,
		left: (window.innerWidth - width) / 2,
		top: (window.innerHeight - height) / 2,
	};
}

const toBox = (r: DOMRect): Box => ({
	top: r.top,
	left: r.left,
	width: r.width,
	height: r.height,
});
const flip = (slot: Box, target: Box) =>
	`translate(${slot.left - target.left}px, ${slot.top - target.top}px) scale(${slot.width / target.width})`;

export function IframeThumbnail({
	src,
	title,
}: {
	src: string;
	title: string;
}) {
	const slotRef = useRef<HTMLDivElement>(null);
	const cardRef = useRef<HTMLDivElement>(null);
	const ctrlRef = useRef<Controller | null>(null);
	const [scale, setScale] = useState(1);
	const [target, setTarget] = useState<Box | null>(null); // non-null = carte en fixed
	const [transform, setTransform] = useState("none");
	const [animating, setAnimating] = useState(false);
	const [open, setOpen] = useState(false);

	// Scale au repos uniquement
	useEffect(() => {
		const el = cardRef.current;
		if (!el) return;
		const ro = new ResizeObserver(([e]) => {
			if (!target) setScale(e.contentRect.width / BASE_W);
		});
		ro.observe(el);
		return () => ro.disconnect();
	}, [target]);

	// Échelle de l'iframe : constante pendant toute l'animation
	const iframeScale = target ? target.width / BASE_W : scale;

	const openModal = useCallback(() => {
		const slot = slotRef.current;
		if (!slot) return;
		const t = getTarget();
		setAnimating(false);
		setTarget(t);
		setTransform(flip(toBox(slot.getBoundingClientRect()), t)); // pile sur la miniature
		requestAnimationFrame(() =>
			requestAnimationFrame(() => {
				setAnimating(true);
				setTransform("none");
				setOpen(true);
			}),
		);
	}, []);

	const closeModal = useCallback(() => {
		const slot = slotRef.current;
		if (!slot || !target) return;
		ctrlRef.current?.pause();
		setOpen(false);
		setTransform(flip(toBox(slot.getBoundingClientRect()), target));
	}, [target]);

	useEffect(() => {
		if (!open) return;
		const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeModal();
		const onResize = () => setTarget(getTarget());
		window.addEventListener("keydown", onKey);
		window.addEventListener("resize", onResize);
		const prev = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		return () => {
			window.removeEventListener("keydown", onKey);
			window.removeEventListener("resize", onResize);
			document.body.style.overflow = prev;
		};
	}, [open, closeModal]);

	const attach = useCallback((iframe: HTMLIFrameElement | null) => {
		if (!iframe) return;
		iframe.addEventListener("load", () => {
			const win = iframe.contentWindow as
				(Window & typeof globalThis) | null;
			if (win) ctrlRef.current = installController(win);
		});
	}, []);

	return (
		<>
			<div
				onClick={closeModal}
				className={`fixed inset-0 z-40 bg-black/70 transition-opacity ${
					open ? "opacity-100" : "pointer-events-none opacity-0"
				}`}
				style={{ transitionDuration: `${DURATION}ms` }}
			/>

			<div
				ref={slotRef}
				className="relative w-full aspect-video cursor-pointer"
				onClick={() => !target && openModal()}
			>
				<div
					ref={cardRef}
					onTransitionEnd={(e) => {
						if (
							e.target !== cardRef.current ||
							e.propertyName !== "transform"
						)
							return;
						if (open) {
							ctrlRef.current?.play(); // on relance le shader seulement ici
						} else {
							setTarget(null);
							setAnimating(false);
							setTransform("none");
						}
					}}
					className={`overflow-hidden border border-neutral-800 bg-black ${
						target ? "fixed z-50 rounded-xl" : "absolute inset-0 "
					} ${open ? "shadow-2xl shadow-black/50" : ""}`}
					style={
						target
							? {
									...target,
									transformOrigin: "top left",
									transform,
									willChange: "transform",
									transition: animating
										? `transform ${DURATION}ms cubic-bezier(.22,1,.36,1)`
										: "none",
								}
							: undefined
					}
				>
					<iframe
						ref={attach}
						title={title}
						src={src}
						loading="lazy"
						className={`absolute left-0 top-0 origin-top-left border-0 ${
							open ? "pointer-events-auto" : "pointer-events-none"
						}`}
						style={{
							width: BASE_W,
							height: BASE_H,
							transform: `scale(${iframeScale})`,
						}}
					/>

					<div
						className={`absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/70 to-transparent px-4 py-3 text-sm text-white transition-opacity duration-300 ${
							open
								? "opacity-100"
								: "pointer-events-none opacity-0"
						}`}
					>
						<span>{title}</span>
						<div className="flex gap-2">
							<Link
								onClick={(e) => {
									e.stopPropagation();
									closeModal();
								}}
								className="font-mss flex size-8 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20"
								to={src as unknown as any}
							>
								fullscreen
							</Link>
							<button
								type="button"
								onClick={(e) => {
									e.stopPropagation();
									closeModal();
								}}
								aria-label="Fermer"
								className=" cursor-pointer font-mss flex size-8 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20"
							>
								close
							</button>
						</div>
					</div>
				</div>
			</div>
		</>
	);
}
export default function Page() {
	return (
		<main className="flex flex-col w-full px-4">
			<Header />
			<div className="min-h-screen w-full max-w-7xl mx-auto flex flex-col">
				<section className="p-4 space-y-4">
					<h1 className="clamp-[text,2xl,4xl] ">Cards</h1>
					<div className="grid grid-cols-3 gap-4">
						<IframeThumbnail
							src="/cards/pipes"
							title="Moon & stars"
						/>
						<IframeThumbnail
							src="/cards/layers"
							title="Moon & stars"
						/>
						<IframeThumbnail
							src="/cards/venus"
							title="Moon & stars"
						/>
					</div>
				</section>
				<section className="p-4 space-y-4">
					<h1 className="clamp-[text,2xl,4xl] ">Space</h1>
					<div className="grid grid-cols-2 gap-4">
						<IframeThumbnail
							src="/space/moon-stars"
							title="Moon & stars"
						/>
						<IframeThumbnail
							src="/space/satelite"
							title="Moon & stars"
						/>
						<IframeThumbnail
							src="/space/moons"
							title="Moon & stars"
						/>
						<IframeThumbnail
							src="/effects/planet"
							title="Moon & stars"
						/>
					</div>
				</section>
				<section className="p-4 space-y-4">
					<h1 className="clamp-[text,2xl,4xl] ">Backgrounds</h1>
					<div className="grid grid-cols-3 gap-4">
						<IframeThumbnail
							src="/effects/clouds"
							title="Moon & stars"
						/>
						<IframeThumbnail
							src="/effects/wave"
							title="Moon & stars"
						/>
						<IframeThumbnail
							src="/effects/wave-1"
							title="Moon & stars"
						/>
						<IframeThumbnail
							src="/dither/clouds"
							title="Moon & stars"
						/>
						<IframeThumbnail
							src="/dither/ripples"
							title="Moon & stars"
						/>
					</div>
				</section>
			</div>
			<Footer />
		</main>
	);
}
