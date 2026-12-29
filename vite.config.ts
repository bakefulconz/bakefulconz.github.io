import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const rootDirectory = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": resolve(rootDirectory, "src"),
    },
  },
  // The only local port from which the browser lets the order form read the staging API's answer.
  server: { port: 3000, strictPort: true },
  preview: { port: 3000, strictPort: true },
  build: {
    outDir: "out",
    rollupOptions: {
      input: {
        main: resolve(rootDirectory, "index.html"),
        about: resolve(rootDirectory, "about/index.html"),
        custom: resolve(rootDirectory, "custom/index.html"),
      },
    },
  },
});
