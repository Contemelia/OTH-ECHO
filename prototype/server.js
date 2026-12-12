// Guardian prototype server: zero dependencies, runs with `node server.js`.
// - Serves the dashboard from ./public
// - Proxies ElevenLabs text-to-speech (keeps the API key off the browser, caches audio)
// - Hands the browser a signed URL for the ElevenLabs takeover agent (live mode)
// - Stores case files and forwards them to an n8n webhook (police / bank / trusted contact)

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = __dirname;
loadEnv(path.join(ROOT, ".env"));

const PORT = Number(process.env.PORT || 3036);
const XI_KEY = process.env.ELEVENLABS_API_KEY || "";
const AGENT_ID = process.env.ELEVENLABS_AGENT_ID || "";
const N8N_URL = process.env.N8N_WEBHOOK_URL || "";
// Expressive models understand audio tags like [crying] or [sighs]; older models would read them aloud.
const TTS_MODELS = (process.env.ELEVENLABS_TTS_MODEL || "eleven_v4,eleven_v3,eleven_multilingual_v2").split(",").map((m) => m.trim()).filter(Boolean);
const EXPRESSIVE = (m) => /eleven_v[34]/.test(m);
const stripTags = (t) => t.replace(/\[[^\]]*\]\s*/g, "").replace(/\s+/g, " ").trim();
let workingModel = null;

// Voice per speaker role. Replace with your own voices (e.g. a consented clone of the teammate playing Maria).
const VOICES = {
  maria: process.env.VOICE_MARIA || "XrExE9yKIg1WjnnlVkGX",
  scammer_grandson: process.env.VOICE_SCAMMER_GRANDSON || "TxGEqnHWrfWFTfGW9XjX",
  scammer_police: process.env.VOICE_SCAMMER_POLICE || "pNInz6obpgDQGcFmaJgB",
  guardian: process.env.VOICE_GUARDIAN || "EXAVITQu4vr4xnSDxMaL",
  lukas: process.env.VOICE_LUKAS || "ErXwobaYiN019PkySvjV",
};
// AI-Maria deliberately uses Maria's own voice: the scammer must not hear the switch.
VOICES.ai_maria = process.env.VOICE_AI_MARIA || VOICES.maria;
VOICES.guardian_out = VOICES.guardian;

const CACHE_DIR = path.join(ROOT, "audio-cache");
const CASES_DIR = path.join(ROOT, "cases");
for (const d of [CACHE_DIR, CASES_DIR]) fs.mkdirSync(d, { recursive: true });

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".mp3": "audio/mpeg",
  ".ico": "image/x-icon",
};

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (url.pathname === "/api/config") return json(res, 200, config());
    if (url.pathname === "/api/tts" && req.method === "POST") return tts(req, res);
    if (url.pathname === "/api/signed-url") return signedUrl(res);
    if (url.pathname === "/api/case" && req.method === "POST") return caseFile(req, res);
    return serveStatic(url.pathname, res);
  } catch (err) {
    console.error(err);
    json(res, 500, { error: String(err.message || err) });
  }
});

server.listen(PORT, () => {
  const c = config();
  console.log(`\n  Guardian prototype running:  http://localhost:${PORT}\n`);
  console.log(`  ElevenLabs voices : ${c.elevenlabs ? "ON" : "off (browser voices used instead)"}`);
  console.log(`  Takeover agent    : ${c.agent ? "ON" : "off (set ELEVENLABS_AGENT_ID for live mode)"}`);
  console.log(`  n8n case webhook  : ${c.n8n ? "ON" : "off (case files saved to ./cases only)"}\n`);
});

function config() {
  return { elevenlabs: Boolean(XI_KEY), agent: Boolean(XI_KEY && AGENT_ID), n8n: Boolean(N8N_URL) };
}

async function tts(req, res) {
  const { text, role } = await readJson(req);
  if (!XI_KEY) return json(res, 503, { error: "ELEVENLABS_API_KEY not set" });
  const voice = VOICES[role] || VOICES.guardian;
  const models = workingModel ? [workingModel] : TTS_MODELS;
  let lastErr = "";
  for (const model of models) {
    const spoken = EXPRESSIVE(model) ? text : stripTags(text);
    const key = crypto.createHash("sha1").update(`${voice}|${model}|${spoken}`).digest("hex");
    const file = path.join(CACHE_DIR, `${key}.mp3`);
    if (fs.existsSync(file)) return sendFile(res, file, ".mp3");
    const r = await synth(spoken, voice, model, role);
    if (!r.ok) { lastErr = r.error; continue; }
    workingModel = model;
    fs.writeFileSync(file, r.buf);
    res.writeHead(200, { "Content-Type": "audio/mpeg", "Content-Length": r.buf.length });
    return res.end(r.buf);
  }
  json(res, 502, { error: `ElevenLabs TTS failed: ${lastErr}` });
}

async function synth(text, voice, model, role) {
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": XI_KEY, "Content-Type": "application/json", Accept: "audio/mpeg" },
    body: JSON.stringify({ text, model_id: model, voice_settings: voiceSettings(role, model) }),
  });
  if (!r.ok) return { ok: false, error: `${model}: ${r.status} ${await r.text()}` };
  return { ok: true, buf: Buffer.from(await r.arrayBuffer()) };
}

function voiceSettings(role, model) {
  // Same settings for every line, so each speaker sounds consistent from start to end.
  if (EXPRESSIVE(model)) return { stability: 0.5, similarity_boost: 0.9 };
  return { stability: 0.5, similarity_boost: 0.9, style: 0.25, use_speaker_boost: true };
}

async function signedUrl(res) {
  if (!XI_KEY || !AGENT_ID) return json(res, 503, { error: "Set ELEVENLABS_API_KEY and ELEVENLABS_AGENT_ID in .env" });
  const r = await fetch(
    `https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${encodeURIComponent(AGENT_ID)}`,
    { headers: { "xi-api-key": XI_KEY } }
  );
  const body = await r.json().catch(() => ({}));
  if (!r.ok) return json(res, r.status, { error: body.detail || "Could not get signed URL" });
  json(res, 200, { signed_url: body.signed_url });
}

async function caseFile(req, res) {
  const payload = await readJson(req);
  const ref = `G-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const record = { ref, received_at: new Date().toISOString(), ...payload };
  fs.writeFileSync(path.join(CASES_DIR, `${ref}-${payload.type || "case"}.json`), JSON.stringify(record, null, 2));

  let forwarded = false;
  let n8n = null;
  if (N8N_URL) {
    try {
      const r = await fetch(N8N_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record),
      });
      forwarded = r.ok;
      n8n = await r.json().catch(() => null);
    } catch (err) {
      n8n = { error: String(err.message || err) };
    }
  }
  json(res, 200, { ok: true, ref, forwarded, n8n });
}

// ---------- helpers ----------
function serveStatic(p, res) {
  const rel = p === "/" ? "index.html" : decodeURIComponent(p).replace(/^\/+/, "");
  const file = path.normalize(path.join(ROOT, "public", rel));
  if (!file.startsWith(path.join(ROOT, "public"))) return json(res, 403, { error: "forbidden" });
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return json(res, 404, { error: "not found" });
  sendFile(res, file, path.extname(file));
}

function sendFile(res, file, ext) {
  const buf = fs.readFileSync(file);
  res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream", "Content-Length": buf.length, "Cache-Control": "no-cache" });
  res.end(buf);
}

function json(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(body);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (c) => (data += c));
    req.on("end", () => {
      try { resolve(data ? JSON.parse(data) : {}); } catch (e) { reject(e); }
    });
    req.on("error", reject);
  });
}

function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m || line.trim().startsWith("#")) continue;
    let v = m[2];
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    if (!(m[1] in process.env)) process.env[m[1]] = v;
  }
}
