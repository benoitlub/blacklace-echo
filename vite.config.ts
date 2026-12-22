import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { execFileSync } from "node:child_process";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  base: "/blacklace-echo/",

  build: { rollupOptions: { input: { main: path.resolve(__dirname, "index.html"), rotas360: path.resolve(__dirname, "metaverse/rotas-360/index.html"), rotas3d: path.resolve(__dirname, "metaverse/rotas/index.html"), port: path.resolve(__dirname, "port/index.html"), faceTest: path.resolve(__dirname, "public/experiments/port-visage/index.html") } } },

  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },

  plugins: [
    { name: "rotas-bubble-assets", generateBundle() {
      const faces = ["east.jpg","west.jpg","ceiling.jpg","floor.jpg","south.jpg","north.jpg"];
      const archive = path.resolve(__dirname,"assets-source/rotas-bubble-faces.zip");
      for (const face of faces) this.emitFile({type:"asset",fileName:"metaverse/bubbles/rotas/"+face,source:execFileSync("unzip",["-p",archive,face])});
      this.emitFile({type:"asset",fileName:"metaverse/bubbles/rotas/manifest.json",source:JSON.stringify({faces,status:"candidate",night:true})});
    } },
    {
      name: "blacklace-public-sherlock-config",
      generateBundle() {
        const env = loadEnv(mode, process.cwd(), "VITE_");
        const endpoint = env.VITE_SHERLOCK_PUBLIC_FEED_URL || "";
        // Public endpoint only, never expose private keys or service tokens.
        this.emitFile({ type: "asset", fileName: "world-feed-config.js",
          source: "window.BLACKLACE_SHERLOCK_PUBLIC_FEED_URL = " + JSON.stringify(endpoint) + ";" });
      },
    },
    react(),
    mode === "development" && componentTagger(),
  ].filter(Boolean),

  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },

    dedupe: [
      "react",
      "react-dom",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "@tanstack/react-query",
      "@tanstack/query-core",
    ],
  },
}));
