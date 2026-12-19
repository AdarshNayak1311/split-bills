import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";

if (process.env.VERCEL && !process.env.VITE_API_URL?.startsWith("https://")) {
  throw new Error("Set VITE_API_URL to the HTTPS Render origin before building.");
}

export default defineConfig({ plugins: [react(), tailwind()] });
