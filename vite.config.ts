// vite — cacheable assets and a sandbox-friendly dev server
import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// Dev and preview proxy /api to the Worker, matching vercel.json in production.
const DONATION_ORIGIN = process.env.DONATION_API ?? "https://mmpay-webhook.kt007441.workers.dev";
const apiProxy = { "/api": { target: DONATION_ORIGIN, changeOrigin: true } };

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
    proxy: apiProxy
  },
  preview: {
    host: "0.0.0.0",
    allowedHosts: true,
    proxy: apiProxy
  }
});
