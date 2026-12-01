"use client";

import { prototype_canvas as PrototypeCanvas } from "glslesc/components/prototype";
import { color } from "glslesc/data/color";
import { shader } from "glslesc/data/shader";
import { shader_rect } from "glslesc/entities/shader_rect";
import { layer } from "glslesc/layer";
import { scene } from "glslesc/scene";
import moon_shader from "@/shaders/moon.glsl";

export default function HomePage() {
	return (
		<main className="bg-black h-screen py-20 w-full grid place-items-center">
			<div className="flex gap-10 items-end-safe ">
				<div style={{ width: "90px", height: "90px", flexShrink: 0 }}>
					<PrototypeCanvas
						resolution={{
							width: 90,
							height: 90,
						}}
						scene={(engine) => {
							return new scene([
								new layer([
									new shader_rect({
										x: 0,
										y: 0,
										width: 90,
										height: 90,
										shader: new shader(moon_shader, {
											u_moonTex: "/images/moon1.jpg",
											u_ditherPx: 1.5,
											u_moonR: 1.0,
											u_ringPx: 2.0,
											u_rotSpeed: 0.055,
											u_texLod: 2.5,
											u_albedoGain: 1.5,
											u_black: new color(13, 13, 13),
											u_night: new color(15, 20, 30),
											u_cream: new color(210, 232, 255),
											u_yellow: new color(115, 185, 255),
										}),
									}),
								]),
							]);
						}}
					/>
				</div>
				<div style={{ width: "140px", height: "140px", flexShrink: 0 }}>
					<PrototypeCanvas
						resolution={{
							width: 140,
							height: 140,
						}}
						scene={(engine) => {
							return new scene([
								new layer([
									new shader_rect({
										x: 0,
										y: 0,
										width: 140,
										height: 140,
										shader: new shader(moon_shader, {
											u_moonTex: "/images/moon1.jpg",
											u_ditherPx: 2.0,
											u_moonR: 1.0,
											u_ringPx: 2.0,
											u_rotSpeed: 0.045,
											u_texLod: 2.5,
											u_albedoGain: 1.5,
											u_black: new color(13, 13, 13),
											u_night: new color(14, 24, 20),
											u_cream: new color(210, 248, 230),
											u_yellow: new color(95, 235, 175),
										}),
									}),
								]),
							]);
						}}
					/>
				</div>
				<div style={{ width: "200px", height: "200px", flexShrink: 0 }}>
					<PrototypeCanvas
						resolution={{
							width: 200,
							height: 200,
						}}
						scene={(engine) => {
							return new scene([
								new layer([
									new shader_rect({
										x: 0,
										y: 0,
										width: 200,
										height: 200,
										shader: new shader(moon_shader, {
											u_moonTex: "/images/moon1.jpg",
											u_ditherPx: 2.5,
											u_moonR: 1.0,
											u_ringPx: 2.0,
											u_rotSpeed: 0.035,
											u_texLod: 2.5,
											u_albedoGain: 1.5,
											u_black: new color(13, 13, 13),
											u_night: new color(18, 18, 18),
											u_cream: new color(235, 232, 222),
											u_yellow: new color(255, 240, 140),
										}),
									}),
								]),
							]);
						}}
					/>
				</div>
				<div style={{ width: "280px", height: "280px", flexShrink: 0 }}>
					<PrototypeCanvas
						resolution={{
							width: 280,
							height: 280,
						}}
						scene={(engine) => {
							return new scene([
								new layer([
									new shader_rect({
										x: 0,
										y: 0,
										width: 280,
										height: 280,
										shader: new shader(moon_shader, {
											u_moonTex: "/images/moon1.jpg",
											u_ditherPx: 2.5,
											u_moonR: 1.0,
											u_ringPx: 2.0,
											u_rotSpeed: 0.025,
											u_texLod: 2.5,
											u_albedoGain: 1.5,
											u_black: new color(13, 13, 13),
											u_night: new color(28, 14, 14),
											u_cream: new color(255, 205, 190),
											u_yellow: new color(255, 105, 75),
										}),
									}),
								]),
							]);
						}}
					/>
				</div>
				<div style={{ width: "380px", height: "380px", flexShrink: 0 }}>
					<PrototypeCanvas
						resolution={{
							width: 380,
							height: 380,
						}}
						scene={(engine) => {
							return new scene([
								new layer([
									new shader_rect({
										x: 0,
										y: 0,
										width: 380,
										height: 380,
										shader: new shader(moon_shader, {
											u_moonTex: "/images/moon1.jpg",
											u_ditherPx: 3.0,
											u_moonR: 1.0,
											u_ringPx: 2.0,
											u_rotSpeed: 0.018,
											u_texLod: 2.5,
											u_albedoGain: 1.5,
											u_black: new color(13, 13, 13),
											u_night: new color(22, 14, 28),
											u_cream: new color(238, 212, 255),
											u_yellow: new color(190, 120, 255),
										}),
									}),
								]),
							]);
						}}
					/>
				</div>
			</div>
		</main>
	);
}
