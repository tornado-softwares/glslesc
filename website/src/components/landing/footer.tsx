"use client";

import { Link } from "waku";
import { cn } from "@/utils/cn";

export function Footer({ className }: { className?: string }) {
	return (
		<footer
			className={cn(
				`sticky top-0 z-10 py-10 w-full border-t mt-10`,
				className,
			)}
		>
			<div
				className="
					mx-auto flex size-full max-w-7xl items-center justify-between
					px-0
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
				</div>
			</div>
		</footer>
	);
}
