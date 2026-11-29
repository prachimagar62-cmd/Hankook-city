import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { fileURLToPath } from "node:url";

const frontendRoot = path.dirname(fileURLToPath(import.meta.url));
const hankookRoot = path.resolve(frontendRoot, "../hankook-city");

export default defineConfig({
  root: hankookRoot,
  base: "./",
  plugins: [react()],
  build: {
    outDir: path.resolve(frontendRoot, "dist/hankook"),
    emptyOutDir: false,
    rollupOptions: {
      input: {
        account: path.join(hankookRoot, "account.html"),
        admin: path.join(hankookRoot, "admin.html"),
      },
    },
  },
});
