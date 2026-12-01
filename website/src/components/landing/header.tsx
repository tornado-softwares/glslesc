"use client";

import { useEffect, useState } from "react";
import { Link } from "waku";
import { cn } from "@/utils/cn";

export function Header({ className }: { className?: string }) {
	const [scrolled, setScrolled] = useState(false);
	useEffect(() => {
		const onScroll = () => {
			const y = window.scrollY;
			setScrolled((prev) => (prev ? y > 60 : y > 100));
		};
		onScroll();
		window.addEventListener("scroll", onScroll, { passive: true });
		return () => window.removeEventListener("scroll", onScroll);
	}, []);
	return (
		<header
			data-scrolled={scrolled}
			className={cn(
				`sticky top-0 z-10 mx-auto h-15	w-full max-w-full rounded-none border border-transparent bg-background/50 backdrop-blur-sm	transition-[top,width,max-width,border-radius,border-color,background-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[top,width,max-width]	data-[scrolled=true]:top-4	data-[scrolled=true]:w-[calc(100%-2rem)]	data-[scrolled=true]:max-w-350	data-[scrolled=true]:rounded-xl	data-[scrolled=true]:border-border`,
				className,
			)}
		>
			<div
				data-scrolled={scrolled}
				className="
					mx-auto flex size-full max-w-7xl items-center justify-between
					px-0
					transition-[max-width,padding]
					duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]
					data-[scrolled=true]:max-w-full data-[scrolled=true]:px-4
				"
			>
				<Link to="/">
					<img alt="Logo" src="/images/logo.svg" className="w-25" />
				</Link>
				<div className="flex gap-3 text-sm">
					<Link to="/gallery">
						<div className="cursor-pointer text-muted-foreground hover:text-foreground">
							Gallery
						</div>
					</Link>
					<Link to="/documentation">
						<div className="cursor-pointer text-muted-foreground hover:text-foreground">
							Documentation
						</div>
					</Link>
					<a href="https://github.com/tornado-softwares/glslesc">
						<div className="text-primary/80 cursor-pointer hover:text-primary">
							Github
							<span className="font-mss pl-1 leading-0">
								arrow_outward
							</span>
						</div>
					</a>
				</div>
			</div>
		</header>
	);
}
