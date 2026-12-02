// vite — cacheable assets and a sandbox-friendly dev server
import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MMPAY_API = process.env.MMPAY_API ?? "http://127.0.0.1:5181";

export default defineConfig({
  base: "./",
  plugins: [svelte(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src")
    }
  },
  server: {
    host: "0.0.0.0",
    allowedHosts: true,
    proxy: { "/api": MMPAY_API }
  },
  preview: {
    host: "0.0.0.0",
    allowedHosts: true,
    proxy: { "/api": MMPAY_API }
  }
});
