import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { resolve } from "path";

export default defineConfig({
  resolve: {
    alias: {
      "@": resolve(__dirname, "src"),
    },
  },
  plugins: [
    react(),
  ],
  // Not the default "assets": Cloudflare still holds wrong copies of files from there, saved before they were kept out
  // of its shared cache. The name is also written in public/_headers, public/_routes.json and public/recover.js.
  build: { assetsDir: "static" },
  // vitest: only the app's own tests (skills under .claude/ ship their own node:test files)
  test: {
    exclude: ["node_modules/**", "dist/**", ".claude/**"],
  },
});
