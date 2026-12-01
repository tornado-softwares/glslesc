import { Button } from "@/components/ui/button";
import { IframeThumbnail } from "@/pages/gallery";
import { Link } from "waku";

export function GallerySection() {
	return (
		<section className="relative flex flex-col gap-4">
			<div className="flex justify-between  w-full min-w-0 size-full clamp-[gap,5,8,20rem,96rem] lg:flex-1">
				<h2 className="clamp-[text,2xl,3xl] font-bold">
					Lost ? Check the Gallery
				</h2>
				<Link to={"/gallery"}>
					<Button variant="ghost">Open +10 Examples</Button>
				</Link>
			</div>
			<div className="grid grid-cols-2 gap-4 w-full ">
				<IframeThumbnail
					src="/cards/pipes"
					title="Intlayer Translation Pipeline"
				/>
				<IframeThumbnail
					src="/cards/layers"
					title="Intlayer Server-Like Structure"
				/>
			</div>
			<p className="text-sm text-muted-foreground">Click to open the previews.</p>
		</section>
	);
}
