import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { readFileSync } from "node:fs";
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
    {
      name: "blacklace-embedded-christmas-tree",
      resolveId(id) { return id === "virtual:rotas-christmas-tree" ? "\0" + id : undefined; },
      load(id) {
        if (id !== "\0virtual:rotas-christmas-tree") return;
        const source = path.resolve(__dirname, "public/assets/rotas/rotas-christmas-tree.webp");
        this.addWatchFile(source);
        return `export default ${JSON.stringify("data:image/webp;base64," + readFileSync(source).toString("base64"))};`;
      },
    },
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
