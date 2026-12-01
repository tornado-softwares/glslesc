"use client";

import { prototype_canvas as PrototypeCanvas } from "glslesc/components/prototype";
import { color } from "glslesc/data/color";
import { shader } from "glslesc/data/shader";
import type { engine } from "glslesc/engine";
import { shader_rect } from "glslesc/entities/shader_rect";
import { layer } from "glslesc/layer";
import { scene } from "glslesc/scene";
import { useMemo } from "react";
import venus_shader from "@/shaders/venus.glsl";

const venusShader = new shader(venus_shader, {
	u_pixelSize: 2,

	// palette
	u_bg: new color(20, 19, 17),
	u_dust: new color(38, 38, 38),
	u_holeCol: new color(12, 12, 10),
	u_peach: new color(240, 198, 160),
	u_cream: new color(250, 226, 200),
	u_dim: new color(82, 70, 60),
	u_star: new color(236, 232, 224),

	// hole
	u_cx: 427,
	u_cy: 637,
	u_holeR: 98,

	// disk geometry
	u_dx: 380,
	u_dy: 662,
	u_diskRx: 255,
	u_diskRy: 26,
	u_tilt: 0.16,

	// disk look
	u_diskWL: 20, // half-width at left tip (px)
	u_diskWR: 1.8, // half-width at right tip (px)
	u_diskTaper: 1.2, // left→right taper curve
	u_diskDim: 0.3, // brightness at right tip
	u_diskBright: 0.8, // brightness falloff (<1 stays bright longer)
	u_diskGrain: 0.5, // edge speckle
	u_diskFill: 0.25, // dim fill inside the ellipse

	// crescent
	u_crescR: 137,
	u_crescH: 20,

	// ring + halo around the hole
	u_ringW: 0,
	u_ringFringe: 3.2,
	u_ringFringeDensity: 0.55,
	u_haloReach: 16,
	u_haloSide: 0.0,
	u_haloAmt: 0.95,

	u_dither: 0.9,

	u_fps: 12, // stepped time, lower = choppier
	u_dustDrift: 2.5, // dust drift (px/sec)
	u_dustMorph: 0.03, // dust pattern evolution
	u_starSpeed: 0.1, // star twinkle multiplier
	u_hazeDrift: 12, // haze drift along the disk (px/sec)
	u_crescPulseSpeed: 1.6, // crescent breathing (rad/sec)
	u_crescShimmerSpeed: 2.2, // shimmer across the crescent
	u_diskSpeed: 45, // speckle flow along the disk (px/sec)
	u_clumpSpeed: 1.0, // hot-spot speed (multiplier of diskSpeed)
	u_ringOrbitSpeed: 0.9, // orbiting cream highlight (rad/sec)
	u_haloBreathSpeed: 1.9, // halo breathing (rad/sec)
	u_haloRippleSpeed: 3.0, // halo ripple around the ring (rad/sec)
});

export default function Venus() {
	const makeScene = useMemo(
		() => (engineInstance: engine) => {
			const venus = new shader_rect({
				x: 0,
				y: 0,
				width: engineInstance.canvas.width,
				height: engineInstance.canvas.height,
				shader: venusShader,
			});
			return new scene([new layer([venus])]);
		},
		[],
	);

	return (
		<section className="h-screen grid place-items-center">
			<div className="w-full flex gap-2 justify-center items-stretch">
				<section className="relative max-w-3xl w-full aspect-[810/880] card border rounded-xl overflow-hidden">
					<div className="absolute size-full grid place-items-center z-10">
						<h1 className="absolute text-8xl pb-90 text-[#F0C6A0] ">
							GLSLESC
						</h1>
					</div>
					<PrototypeCanvas
						className="absolute w-full"
						resolution={{
							width: 810,
							height: 880,
						}}
						scene={makeScene}
					/>
				</section>

				<section className="relative max-w-100 w-full bg-card card border rounded-xl overflow-hidden">
					<div className="absolute inset-0 overflow-y-auto p-4">
						<h1 className="text-2xl mb-3 pb-2 border-b">Venus ?</h1>
						<p className="text-muted-foreground text-sm">
							Venus is the second planet from the Sun. Similar in
							size and mass to Earth, Venus has no liquid water,
							and its atmosphere is far thicker and denser than
							that of any other rocky body in the Solar System.
							The atmosphere is composed mostly of carbon dioxide
							and has a thick cloud layer of sulfuric acid that
							spans the whole planet. At the mean surface level,
							the atmosphere reaches a temperature of 737 K (464
							°C; 867 °F), making it the hottest planet in the
							solar system and also a pressure 92 times greater
							than Earth's at sea level, turning the lowest layer
							of the atmosphere into a supercritical fluid. From
							Earth, Venus is visible as a star-like point of
							light, appearing brighter than any other natural
							point of light in the sky,[20][21] as either the
							brightest "morning star" or "evening star". It was
							also given the poetic name Ēarendel in Old English,
							meaning "ray of light" along with the two previous
							epithets.
							<br />
							<br />
							Venus orbits closer to the Sun than the Earth does.
							The orbits of Venus and Earth make the two planets
							approach each other in synodic periods of 1.6 years.
							In the course of this, Venus comes closer to Earth
							than any other planet. In interplanetary spaceflight
							from Earth, Venus is frequently used as a waypoint
							for gravity assists, offering a more economical
							route allowing spacecraft to save fuel. Venus has no
							moons and a very slow retrograde rotation about its
							axis, a result of competing forces of solar tidal
							locking and differential heating of Venus's massive
							atmosphere. As a result, a Venusian day is 116.75
							Earth days long, about half a Venusian solar year,
							which is 224.7 Earth days long.
							<br />
							<br />
							Venus has a weak magnetosphere; lacking an internal
							dynamo, it is induced by the solar wind interacting
							with the atmosphere. Internally, Venus has a core, a
							mantle, and a crust. The latter undergoes stagnant
							lid tectonics, which means that internal heat
							escapes through active volcanism,[22][23] resulting
							in periodic resurfacing events. Venus may have had
							liquid surface water early in its history with a
							habitable environment,[24][25] before a runaway
							greenhouse effect evaporated any water and turned
							Venus into its present state.[26][27][28] There are
							atmospheric conditions at cloud layer altitudes that
							are the most similar ones to Earth in the Solar
							System and have been identified as possibly
							favourable for life on Venus, with potential
							biomarkers found in 2020, spurring new research and
							missions to Venus.
							<br />
							<br />
							Throughout history humans across the globe have
							observed Venus and it has acquired particular
							importance in many cultures. With telescopes, the
							phases of Venus became discernible and, by 1613,
							were presented as decisive evidence disproving the
							then-dominant geocentric model and supporting the
							heliocentric model. Venus was visited for the first
							time in 1961 by Venera 1, which flew past the
							planet, achieving the first interplanetary
							spaceflight. The first data from Venus were returned
							during the second interplanetary mission, Mariner 2,
							in 1962. In 1967, the first interplanetary impactor,
							Venera 4, reached Venus, followed by the lander
							Venera 7 in 1970, with the first images captured by
							Mariner 10 during its 1974 gravity assist en route
							to Mercury. As of 2025, Solar Orbiter is on its way
							to fly by Venus in 2026, and the next mission
							planned to launch to Venus is the Venus Life Finder,
							scheduled for 2026 as well.
						</p>
					</div>
				</section>
			</div>
		</section>
	);
}
