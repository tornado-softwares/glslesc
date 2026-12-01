"use client";

import { Footer } from "@/components/landing/footer";
import { Header } from "@/components/landing/header";

export default function Page() {
	return (
		<main className="flex flex-col w-full px-4">
			<Header />
			<div className="min-h-screen w-full max-w-7xl mx-auto flex flex-col items-center justify-center  border-t border-x">
				<span className="clamp-[text,2xl,4xl] font-mss">update</span>
				<h1 className="clamp-[text,2xl,3xl] ">Incoming..</h1>
			</div>
			<Footer />
		</main>
	);
}
