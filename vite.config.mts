// `react` lets Vite prepare React pages and refresh them when we save edits.
import react from "@vitejs/plugin-react";
// `defineConfig` gives TypeScript the names and values Vite expects here.
import { defineConfig } from "vite";

// `export default` gives Vite these settings when it starts or builds the app.
export default defineConfig({ plugins: [react()] });
