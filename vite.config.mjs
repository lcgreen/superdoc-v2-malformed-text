import { defineConfig } from "vite";

export default defineConfig({
  // Pre-bundling rewrites the `new Worker(new URL(...))` specifiers the v2
  // engine workers resolve through, so the engine must be excluded.
  optimizeDeps: { exclude: ["superdoc", "@superdoc/docx-engine"] },
  server: { port: 5199, strictPort: true },
});
