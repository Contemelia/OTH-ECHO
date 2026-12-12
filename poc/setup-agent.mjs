// One-time setup: picks voices (or clones Maria's), creates the agent's tools and the takeover agent,
// and writes the ids into .env. Safe to run again: it updates instead of duplicating.
// Run: node setup-agent.mjs
import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import { loadEnv, saveEnv } from "./env.mjs";
import { AGENT_PROMPT, FIRST_MESSAGE } from "./agent-prompt.mjs";

loadEnv();
const XI = "https://api.elevenlabs.io";
const KEY = process.env.ELEVENLABS_API_KEY;
if (!KEY) {
  console.error("No ELEVENLABS_API_KEY: run `npx -y @elevenlabs/cli@latest onboard init` in the repo root, or add it to poc/.env.");
  process.exit(1);
}

async function xi(path, options = {}) {
  const r = await fetch(XI + path, { ...options, headers: { "xi-api-key": KEY, ...(options.body && !(options.body instanceof FormData) ? { "content-type": "application/json" } : {}), ...options.headers } });
  const text = await r.text();
  if (!r.ok) throw new Error(`${options.method || "GET"} ${path} -> ${r.status}: ${text}`);
  return text ? JSON.parse(text) : {};
}

// 1. Voices
async function pickVoices() {
  if (!process.env.MARIA_VOICE_ID && process.env.MARIA_SAMPLE) {
    const form = new FormData();
    form.append("name", "Maria (Guardian demo)");
    form.append("description", "Consented voice of the teammate playing Maria, for the hackathon demo.");
    form.append("remove_background_noise", "true");
    form.append("files", new Blob([await readFile(process.env.MARIA_SAMPLE)]), basename(process.env.MARIA_SAMPLE));
    const v = await xi("/v1/voices/add", { method: "POST", body: form });
    saveEnv("MARIA_VOICE_ID", v.voice_id);
    console.log(`Cloned Maria's voice: ${v.voice_id}`);
  }
  if (process.env.MARIA_VOICE_ID && process.env.SCAMMER_VOICE_ID) return;

  const { voices = [] } = await xi("/v1/voices");
  const label = (v, k) => String(v.labels?.[k] || "").toLowerCase();
  const female = voices.filter((v) => label(v, "gender") === "female");
  const male = voices.filter((v) => label(v, "gender") === "male");
  const maria = female.find((v) => /old|elder|senior/.test(label(v, "age") + label(v, "description"))) || female[0] || voices[0];
  const scammer = male.find((v) => /middle/.test(label(v, "age"))) || male[0] || voices[1] || voices[0];
  if (!process.env.MARIA_VOICE_ID) saveEnv("MARIA_VOICE_ID", maria.voice_id);
  if (!process.env.SCAMMER_VOICE_ID) saveEnv("SCAMMER_VOICE_ID", scammer.voice_id);
  console.log(`Maria's voice: ${maria.name} (${process.env.MARIA_VOICE_ID})`);
  console.log(`Scammer's voice: ${scammer.name} (${process.env.SCAMMER_VOICE_ID})`);
  console.log("To change one, set MARIA_VOICE_ID or SCAMMER_VOICE_ID in .env. All voices:");
  for (const v of voices) console.log(`  ${v.voice_id}  ${v.name}  ${label(v, "gender")} ${label(v, "age")}`);
}

// 2. Client tools: they run in the browser, which shows them on the dashboard and calls n8n.
const TOOLS = [
  {
    type: "client",
    name: "alert_police",
    description:
      "Send the evidence to the police. Call it as soon as you know when and where the cash or valuables are to be picked up. You may call it again when you learn more.",
    expects_response: true,
    response_timeout_secs: 20,
    parameters: {
      type: "object",
      properties: {
        claimed_identity: { type: "string", description: "Who the caller claims to be, e.g. 'Inspector Huber, Innsbruck police'" },
        story: { type: "string", description: "The caller's story in one sentence" },
        demand: { type: "string", description: "What the caller wants: amount of cash, gold, jewellery" },
        pickup_time: { type: "string", description: "When the courier is coming, e.g. 'today 15:00'" },
        pickup_location: { type: "string", description: "Where the handover is to happen" },
        courier: { type: "string", description: "Name or description of the courier, code word, if mentioned" },
      },
      required: ["claimed_identity", "story", "demand"],
    },
  },
  {
    type: "client",
    name: "notify_family",
    description: "Tell Maria's trusted contact (her daughter Anna) that a scam call is being handled. Call it once, early in the call.",
    expects_response: false,
    parameters: {
      type: "object",
      properties: { message: { type: "string", description: "Short message for Anna" } },
      required: ["message"],
    },
  },
];

async function ensureTools() {
  const existing = (await xi("/v1/convai/tools")).tools || [];
  const ids = [];
  for (const tool of TOOLS) {
    const found = existing.find((t) => t.tool_config?.name === tool.name);
    if (found) {
      await xi(`/v1/convai/tools/${found.id}`, { method: "PATCH", body: JSON.stringify({ tool_config: tool }) });
      ids.push(found.id);
    } else {
      ids.push((await xi("/v1/convai/tools", { method: "POST", body: JSON.stringify({ tool_config: tool }) })).id);
    }
  }
  console.log(`Tools ready: ${ids.join(", ")}`);
  return ids;
}

// 3. The takeover agent
async function ensureAgent(toolIds) {
  const body = {
    name: `${process.env.PRODUCT_NAME || "Guardian"} takeover agent (Maria)`,
    tags: ["hackathon", "guardian"],
    conversation_config: {
      agent: { first_message: FIRST_MESSAGE, language: "en", prompt: { prompt: AGENT_PROMPT, llm: "gemini-3.5-flash", tool_ids: toolIds } },
      tts: { voice_id: process.env.MARIA_VOICE_ID, model_id: "eleven_v4_turbo" },
    },
    platform_settings: { auth: { enable_auth: true } },
  };
  if (process.env.AGENT_ID) {
    await xi(`/v1/convai/agents/${process.env.AGENT_ID}`, { method: "PATCH", body: JSON.stringify(body) });
    console.log(`Agent updated: ${process.env.AGENT_ID}`);
  } else {
    const { agent_id } = await xi("/v1/convai/agents/create", { method: "POST", body: JSON.stringify(body) });
    saveEnv("AGENT_ID", agent_id);
    console.log(`Agent created: ${agent_id}`);
  }
}

await pickVoices();
await ensureAgent(await ensureTools());
console.log("\nDone. Start the demo with: node server.mjs");
