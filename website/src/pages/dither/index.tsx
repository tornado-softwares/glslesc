const PAGES = [
	{
		href: "/dither/plasma",
		name: "Bayer plasma",
		desc: "1-bit ordered dither over a drifting plasma field",
	},
	{
		href: "/dither/halftone",
		name: "Halftone blobs",
		desc: "Classic 45° print halftone with roaming light blobs",
	},
	{
		href: "/dither/clouds",
		name: "Dithered clouds",
		desc: "Value-noise clouds, from clean Bayer to pure noise grain",
	},
	{
		href: "/dither/hatch",
		name: "Hatch shading",
		desc: "Diagonal line halftone with posterized levels",
	},
	{
		href: "/dither/ripples",
		name: "Spiral ripples",
		desc: "Quantized concentric rings with a rotating dither grid",
	},
	{
		href: "/dither/rain",
		name: "Glyph rain",
		desc: "Dithered terminal rain built from bitmap glyphs",
	},
];

export default function DitherIndex() {
	return (
		<main className="h-screen w-full overflow-auto bg-[#0A0A0A] p-10">
			<h1 className="mb-6 font-mono text-2xl text-neutral-200">
				Dither / halftone backgrounds
			</h1>
			<ul className="grid max-w-3xl grid-cols-2 gap-3">
				{PAGES.map((p) => (
					<li key={p.href}>
						<a
							href={p.href}
							className="block rounded border border-neutral-800 p-4 hover:border-emerald-700"
						>
							<div className="font-mono text-neutral-100">
								{p.name}
							</div>
							<div className="text-sm text-neutral-500">
								{p.desc}
							</div>
						</a>
					</li>
				))}
			</ul>
		</main>
	);
}
