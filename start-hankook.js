import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
const apiPort = process.env.HANKOOK_API_PORT || "5050";
let stopping = false;

console.log("Starting Hankook City with its Express API and React portal...");

const backend = spawn(
  process.execPath,
  ["--env-file-if-exists=backend/.env", "backend/index.js"],
  { cwd: root, stdio: "inherit", env: { ...process.env, PORT: apiPort } }
);
const frontend = spawn(
  npmCommand,
  [
    "--prefix",
    "frontend",
    "run",
    "dev",
    "--",
    "../hankook-city",
    "--config",
    path.join(root, "frontend", "vite.config.js"),
    "--port",
    "5174",
  ],
  { cwd: root, stdio: "inherit", env: { ...process.env, HANKOOK_API_PORT: apiPort } }
);

function stop(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  process.exitCode = exitCode;
  for (const child of [backend, frontend]) {
    if (child.exitCode === null && !child.killed) child.kill("SIGTERM");
  }
}

for (const child of [backend, frontend]) {
  child.on("error", (error) => {
    console.error("Unable to start a Hankook City process:", error.message);
    stop(1);
  });
  child.on("exit", (code) => {
    if (!stopping) stop(code || 1);
  });
}

process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));
