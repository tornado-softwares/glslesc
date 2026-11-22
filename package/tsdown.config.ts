import { defineConfig } from "tsdown";

export default defineConfig({
	exports: {
		legacy: true,
	},
	entry: ["src/**/*"],
	fixedExtension: false,
	format: "esm",
	clean: true,
	external: [
		"react",
		"react-dom",
		"react/jsx-runtime",
		"react/jsx-dev-runtime",
	],
	dts: {
		sourcemap: false,
	},
});
