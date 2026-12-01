import "@/assets/styles/global.css";
import type { ReactNode } from "react";

export default async function RootLayout({
	children,
}: {
	children: ReactNode;
}) {
	const data = await getData();
	return (
		<div>
			<meta name="description" content={data.description} />
			<link rel="icon" type="image/png" href={data.icon} />
			{children}
		</div>
	);
}

const getData = async () => {
	const data = {
		description: "An internet website!",
		icon: "/images/favicon.png",
	};
	return data;
};

export const getConfig = async () => {
	return {
		render: "static",
	} as const;
};
