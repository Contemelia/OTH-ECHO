// Guardian demo server: serves the dashboard and keeps the API keys away from the browser.
// Run: node server.mjs   (Node 18+, no npm install needed)
import { createServer } from "node:http";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { createHash, randomInt } from "node:crypto";
import { join, extname, normalize } from "node:path";
import { loadEnv, ROOT } from "./env.mjs";

loadEnv();
const XI = "https://api.elevenlabs.io";
const KEY = () => process.env.ELEVENLABS_API_KEY;
const PORT = Number(process.env.PORT || 5173);
const CACHE = join(ROOT, ".cache");
const PUBLIC = join(ROOT, "public");
const FONTS = join(ROOT, "..", "presentation", "fonts");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png" };

const json = (res, status, body) => {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
};
const readBody = async (req) => {
  let data = "";
  for await (const chunk of req) data += chunk;
  return data ? JSON.parse(data) : {};
};

// Text to speech for the scripted part of the call, cached so the demo replays instantly.
async function tts(text, role) {
  const voice = role === "maria" ? process.env.MARIA_VOICE_ID : process.env.SCAMMER_VOICE_ID;
  if (!KEY() || !voice) throw new Error("ELEVENLABS_API_KEY or voice id missing; run node setup-agent.mjs");
  const file = join(CACHE, createHash("sha1").update(`${voice}|${text}`).digest("hex") + ".mp3");
  if (existsSync(file)) return readFile(file);
  const r = await fetch(`${XI}/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": KEY(), "content-type": "application/json" },
    body: JSON.stringify({ text, model_id: "eleven_multilingual_v2" }),
  });
  if (!r.ok) throw new Error(`TTS ${r.status}: ${await r.text()}`);
  const audio = Buffer.from(await r.arrayBuffer());
  await mkdir(CACHE, { recursive: true });
  await writeFile(file, audio);
  return audio;
}

// Optional smarter detection with Claude. The browser falls back to its own detector.
async function detectWithClaude(transcript) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: "claude-haiku-5-5",
      max_tokens: 300,
      system:
        "You detect phone scams targeting older people (fake police, shock calls, grandchild trick). " +
        'Reply with JSON only: {"risk":0-100,"tactics":["authority"|"shock"|"urgency"|"isolation"|"money"|"pickup"],"reason":"one short sentence"}.',
      messages: [{ role: "user", content: `Caller's words so far:\n${transcript}` }],
    }),
  });
  if (!r.ok) throw new Error(`Claude ${r.status}`);
  const data = await r.json();
  const text = data.content?.[0]?.text || "{}";
  return JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
}

async function alertPolice(evidence) {
  const caseId = `GRD-${new Date().getFullYear()}-${randomInt(1000, 9999)}`;
  const payload = { caseId, receivedAt: new Date().toISOString(), ...evidence };
  console.log("\n[POLICE ALERT]", JSON.stringify(payload, null, 2));
  let forwarded = false, n8n = null;
  if (process.env.N8N_WEBHOOK_URL) {
    try {
      const r = await fetch(process.env.N8N_WEBHOOK_URL, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      forwarded = r.ok;
      n8n = await r.text();
      try { n8n = JSON.parse(n8n); } catch {}
    } catch (e) {
      n8n = String(e);
    }
  }
  return { ok: true, caseId: (n8n && n8n.caseId) || caseId, forwarded, n8n };
}

async function serveFile(res, base, rel) {
  const path = normalize(join(base, rel));
  if (!path.startsWith(base) || !existsSync(path)) return json(res, 404, { error: "not found" });
  res.writeHead(200, { "content-type": TYPES[extname(path)] || "application/octet-stream" });
  res.end(await readFile(path));
}

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (url.pathname === "/api/config") {
      return json(res, 200, {
        productName: process.env.PRODUCT_NAME || "Guardian",
        hasKey: Boolean(KEY()),
        agentReady: Boolean(KEY() && process.env.AGENT_ID),
        voicesReady: Boolean(process.env.MARIA_VOICE_ID && process.env.SCAMMER_VOICE_ID),
        n8n: Boolean(process.env.N8N_WEBHOOK_URL),
        claude: Boolean(process.env.ANTHROPIC_API_KEY),
      });
    }
    if (url.pathname === "/api/signed-url") {
      const r = await fetch(`${XI}/v1/convai/conversation/get-signed-url?agent_id=${process.env.AGENT_ID}`, { headers: { "xi-api-key": KEY() } });
      if (!r.ok) return json(res, 502, { error: `ElevenLabs ${r.status}: ${await r.text()}` });
      return json(res, 200, await r.json());
    }
    if (url.pathname === "/api/tts" && req.method === "POST") {
      const { text, role } = await readBody(req);
      const audio = await tts(text, role);
      res.writeHead(200, { "content-type": "audio/mpeg" });
      return res.end(audio);
    }
    if (url.pathname === "/api/detect" && req.method === "POST") {
      if (!process.env.ANTHROPIC_API_KEY) return json(res, 204, {});
      const { transcript } = await readBody(req);
      return json(res, 200, await detectWithClaude(transcript));
    }
    if (url.pathname === "/api/alert" && req.method === "POST") {
      return json(res, 200, await alertPolice(await readBody(req)));
    }
    if (url.pathname.startsWith("/fonts/")) return serveFile(res, FONTS, url.pathname.slice(7));
    return serveFile(res, PUBLIC, url.pathname === "/" ? "index.html" : url.pathname.slice(1));
  } catch (e) {
    console.error(e);
    return json(res, 500, { error: String(e.message || e) });
  }
}).listen(PORT, () => {
  console.log(`Guardian demo on http://localhost:${PORT}`);
  if (!KEY()) console.log("No ELEVENLABS_API_KEY yet: copy .env.example to .env and add it.");
  else if (!process.env.AGENT_ID) console.log("No AGENT_ID yet: run node setup-agent.mjs");
});
