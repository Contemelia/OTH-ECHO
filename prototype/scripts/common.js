// Shared helpers for the setup scripts (no dependencies).
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const ENV_FILE = path.join(ROOT, ".env");

function loadEnv() {
  if (!fs.existsSync(ENV_FILE)) return;
  for (const line of fs.readFileSync(ENV_FILE, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m || line.trim().startsWith("#")) continue;
    let v = m[2];
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    if (!process.env[m[1]]) process.env[m[1]] = v;
  }
}

// Writes or replaces KEY=value in .env, keeping everything else.
function setEnv(key, value) {
  let text = fs.existsSync(ENV_FILE) ? fs.readFileSync(ENV_FILE, "utf8") : "";
  const re = new RegExp(`^${key}=.*$`, "m");
  text = re.test(text) ? text.replace(re, `${key}=${value}`) : `${text.replace(/\s*$/, "")}\n${key}=${value}\n`;
  fs.writeFileSync(ENV_FILE, text);
  process.env[key] = value;
}

function apiKey() {
  loadEnv();
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) {
    console.error("\n  ELEVENLABS_API_KEY is missing. Put it in prototype/.env (ElevenLabs → Profile → API keys).\n");
    process.exit(1);
  }
  return key;
}

async function xi(method, url, body, key) {
  const r = await fetch(`https://api.elevenlabs.io${url}`, {
    method,
    headers: { "xi-api-key": key, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const type = r.headers.get("content-type") || "";
  const data = type.includes("json") ? await r.json().catch(() => ({})) : Buffer.from(await r.arrayBuffer());
  return { ok: r.ok, status: r.status, data };
}

// Loads public/scenario.js (an ES module) without needing "type": "module".
function loadScenario() {
  const src = fs.readFileSync(path.join(ROOT, "public", "scenario.js"), "utf8").replace(/^export\s+/gm, "");
  // eslint-disable-next-line no-new-func
  return new Function(`${src}\nreturn { SCENARIO, SPEAKERS, lineHash };`)();
}

module.exports = { ROOT, ENV_FILE, loadEnv, setEnv, apiKey, xi, loadScenario };
