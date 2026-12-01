"use client";

import { Footer } from "@/components/landing/footer";
import { Header } from "@/components/landing/header";
import { HeroSection } from "@/components/landing/sections/hero";
import { LayersSection } from "@/components/landing/sections/layers";
import { ShadersSection } from "@/components/landing/sections/shader";
import { StarSection } from "@/components/landing/sections/star";
import { GallerySection } from "@/components/landing/sections/gallery";

export default function Page() {
	return (
		<main className="flex flex-col w-full px-4">
			<Header />
			<div className="min-h-screen w-full max-w-7xl mx-auto flex flex-col space-y-4">
				<HeroSection />
				<StarSection />
				<LayersSection />
				<ShadersSection />
				<GallerySection />
			</div>
			<Footer />
		</main>
	);
}
