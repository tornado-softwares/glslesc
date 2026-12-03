import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import glsl from "vite-plugin-glsl";
import { defineConfig } from "waku/config";

import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig({
	vite: {
		resolve: {
			tsconfigPaths: true,
			dedupe: [
				"react",
				"react-dom",
				"react/jsx-runtime",
				"react/jsx-dev-runtime",
				"react-server-dom-webpack",
			],
		},
		plugins: [
            tailwindcss(),
            react(),
            babel({ presets: [reactCompilerPreset()] }),
            glsl(),
            cloudflare({
                viteEnvironment: {
                    name: "rsc",
                    childEnvironments: ["ssr"]
                },

                inspectorPort: false
            })
        ],
	},
});