import { cp, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const destination = path.join(root, "..", "frontend", "dist", "hankook");

await mkdir(destination, { recursive: true });
await cp(path.join(root, "..", "hankook-city"), destination, {
  recursive: true,
  filter: (source) => !source.endsWith(".jsx") && !source.endsWith(".txt"),
});
