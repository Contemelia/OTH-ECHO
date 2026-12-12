// Tiny .env reader and writer, so the demo needs no npm packages.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

export const ROOT = dirname(fileURLToPath(import.meta.url));
export const ENV_PATH = join(ROOT, ".env");

// Reads poc/.env, then the repo's root .env (where `elevenlabs onboard` stores the key).
export function loadEnv() {
  for (const file of [ENV_PATH, join(ROOT, "..", ".env")]) readEnvFile(file);
}

function readEnvFile(file) {
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    const value = m[2].replace(/^["']|["']$/g, "");
    if (value && !process.env[m[1]]) process.env[m[1]] = value;
  }
}

// Set KEY=value in .env, keeping every other line.
export function saveEnv(key, value) {
  const text = existsSync(ENV_PATH) ? readFileSync(ENV_PATH, "utf8") : "";
  const lines = text.split("\n");
  const i = lines.findIndex((l) => l.startsWith(`${key}=`));
  if (i >= 0) lines[i] = `${key}=${value}`;
  else lines.push(`${key}=${value}`);
  writeFileSync(ENV_PATH, lines.join("\n"));
  process.env[key] = value;
}
