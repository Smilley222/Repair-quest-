import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

/** Puts the script and styles inside index.html, for hosts that take a single file. */
const singleFile = (): Plugin => ({
  name: "single-file",
  enforce: "post",
  generateBundle(_options, bundle) {
    const page = bundle["index.html"];
    if (page?.type !== "asset") return;
    let html = String(page.source);
    for (const [name, file] of Object.entries(bundle)) {
      if (file.type === "chunk") {
        const code = file.code.replaceAll("</script", "<\\/script");
        html = html.replace(/<script type="module"[^>]*src="[^"]*"[^>]*><\/script>/, "");
        html = html.replace("</body>", () => `<script type="module">${code}</script>\n  </body>`);
        delete bundle[name];
      } else if (name.endsWith(".css")) {
        html = html.replace(/<link rel="stylesheet"[^>]*href="\.\/assets[^>]*>/, () => `<style>${file.source}</style>`);
        delete bundle[name];
      }
    }
    page.source = html.replace(/ *<link rel="(icon|apple-touch-icon)"[^>]*>\n/g, "");
  },
});

export default defineConfig(({ mode }) => ({
  // Relative paths let the built files be served from any folder.
  base: "./",
  ...(mode === "page" ? { build: { outDir: "dist-page" }, publicDir: false as const } : {}),
  plugins: [
    react(),
    mode === "page" ? singleFile() : VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon.svg", "apple-touch-icon.png"],
      manifest: {
        name: "Repair Quest",
        short_name: "Repair Quest",
        description: "Learn to clean and maintain real laptops safely.",
        theme_color: "#141a1f",
        background_color: "#141a1f",
        display: "standalone",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
        ],
      },
    }),
  ],
  test: { include: ["tests/**/*.test.ts"] },
}));
