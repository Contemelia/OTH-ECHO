import { Conversation } from "https://esm.sh/@elevenlabs/client@1.42.0";
import { SCRIPT, CALLER_NUMBER, CLAIMED } from "./scenario.js";
import { TACTICS, TAKEOVER_AT, analyse, highlight, escapeHtml } from "./detector.js";

const $ = (id) => document.getElementById(id);
let config = {};
let state;

function freshState() {
  return {
    phase: "idle", // idle | ringing | monitoring | takeover | ended
    callerLines: [],
    risk: 0,
    hits: {},
    claude: null,
    run: Symbol("run"), // changes on reset/takeover so a running script stops
    audio: null,
    conversation: null,
    recognition: null,
    alerts: [],
  };
}

// ---------- rendering ----------
const STATUS_ROWS = ["Maria", "Call", "Agent", "Family", "Police", "Pickup"];
const status = {};
function setStatus(key, text, tone = "") {
  status[key] = { text, tone };
  $("status").innerHTML = STATUS_ROWS.map((k) => {
    const s = status[k] || { text: "–", tone: "" };
    return `<span class="k">${k}</span><span class="v ${s.tone}">${escapeHtml(s.text)}</span>`;
  }).join("");
}

function log(text) {
  const li = document.createElement("li");
  li.innerHTML = `<b>${new Date().toLocaleTimeString()}</b> ${text}`;
  $("log").prepend(li);
}

function addMessage(kind, text) {
  const box = $("transcript");
  box.querySelector(".empty")?.remove();
  const who = { caller: "Caller", maria: "Maria", agent: `${config.productName} as Maria`, system: "" }[kind];
  const div = document.createElement("div");
  div.className = `msg ${kind}`;
  div.innerHTML = (who ? `<div class="who">${who}</div>` : "") + (kind === "caller" ? highlight(text) : escapeHtml(text));
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

function banner(text, tone) {
  const b = $("banner");
  b.className = `banner ${tone}`;
  b.textContent = text;
}

function renderRisk() {
  const risk = Math.max(state.risk, state.claude?.risk || 0);
  $("meterFill").style.width = `${risk}%`;
  $("meterFill").style.backgroundPosition = `${100 - risk}% 0`;
  $("riskValue").textContent = risk;
  $("riskText").textContent =
    state.phase === "takeover" ? "Scam confirmed: call taken over" :
    risk >= TAKEOVER_AT ? "Scam confirmed" :
    risk >= 50 ? "Suspicious: likely scam pattern" :
    risk > 0 ? "Watching" : "Listening…";
  if (state.claude?.reason) $("riskText").textContent += ` · ${state.claude.reason}`;
  const claudeTactics = new Set(state.claude?.tactics || []);
  $("tactics").innerHTML = TACTICS.map((t) => {
    const quote = state.hits[t.id];
    const hit = quote || claudeTactics.has(t.id);
    return `<span class="tactic ${hit ? "hit" : ""}">${t.label}${quote ? `<span class="q">“${escapeHtml(quote)}”</span>` : ""}</span>`;
  }).join("");
}

// ---------- detection ----------
async function onCallerSpeech(text, deferTakeover = false) {
  addMessage("caller", text);
  if (state.phase === "takeover") return;
  state.callerLines.push(text);
  const before = Object.keys(state.hits);
  Object.assign(state, analyse(state.callerLines));
  for (const id of Object.keys(state.hits)) {
    if (!before.includes(id)) log(`Tactic detected: <b>${TACTICS.find((t) => t.id === id).label}</b>`);
  }
  renderRisk();
  if (state.risk >= 50 && state.phase === "monitoring" && !$("banner").classList.contains("warn")) {
    banner("⚠ Scam pattern forming: fake authority + emergency story", "warn");
  }
  if (config.claude) {
    fetch("/api/detect", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ transcript: state.callerLines.join("\n") }) })
      .then((r) => (r.status === 200 ? r.json() : null))
      .then((c) => { if (c) { state.claude = c; renderRisk(); if (!deferTakeover) maybeTakeover(); } })
      .catch(() => {});
  }
  if (!deferTakeover) maybeTakeover();
}

function maybeTakeover() {
  const risk = Math.max(state.risk, state.claude?.risk || 0);
  if (risk >= TAKEOVER_AT && state.phase === "monitoring") takeover("automatic");
}

// ---------- scripted call ----------
async function fetchVoice(line) {
  if (!config.voicesReady) return null;
  try {
    const r = await fetch("/api/tts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: line.text, role: line.who }) });
    if (!r.ok) throw new Error(await r.text());
    return URL.createObjectURL(await r.blob());
  } catch (e) {
    log(`Voice unavailable, showing text only (${escapeHtml(String(e.message).slice(0, 80))})`);
    return null;
  }
}

function play(url, text, run) {
  return new Promise((resolve) => {
    if (state.run !== run) return resolve();
    if (!url) return setTimeout(resolve, 900 + text.length * 45);
    state.audio = new Audio(url);
    state.audio.onended = resolve;
    state.audio.onerror = resolve;
    state.audio.play().catch(resolve);
  });
}

async function startScript() {
  reset();
  const run = state.run;
  state.phase = "ringing";
  $("btnScript").disabled = true;
  setStatus("Call", "ringing…", "warn");
  addMessage("system", "Preparing voices…");
  const voices = await Promise.all(SCRIPT.map(fetchVoice));
  if (state.run !== run) return;
  addMessage("system", "📞 Maria picks up");
  startMonitoring();
  for (let i = 0; i < SCRIPT.length; i++) {
    if (state.run !== run || state.phase !== "monitoring") return;
    const line = SCRIPT[i];
    if (line.who === "caller") onCallerSpeech(line.text, true);
    else addMessage("maria", line.text);
    await play(voices[i], line.text, run);
    if (state.run === run) maybeTakeover(); // let the caller's line be heard, then take over
    await new Promise((r) => setTimeout(r, 250));
  }
}

function startMonitoring() {
  state.phase = "monitoring";
  setStatus("Maria", "on the call", "warn");
  setStatus("Call", "connected · Guardian listening", "");
  $("claimed").textContent = CLAIMED;
  log(`Call connected from <b>${CALLER_NUMBER}</b>. Number reputation: new, never seen. Origin check: routed via VoIP abroad.`);
}

// ---------- live mic (phase 1 without the script) ----------
function toggleLive() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (state.recognition) {
    state.recognition.onend = null;
    state.recognition.stop();
    state.recognition = null;
    $("btnLive").classList.remove("on");
    return;
  }
  if (!SR) return alert("Live mic needs Chrome or Edge (Web Speech API).");
  if (state.phase === "idle") { reset(); startMonitoring(); addMessage("system", "🎙 Live: speak as the caller"); }
  const rec = new SR();
  rec.lang = "en-US";
  rec.continuous = true;
  rec.interimResults = false;
  rec.onresult = (e) => {
    const text = e.results[e.results.length - 1][0].transcript.trim();
    if (text && state.phase === "monitoring") onCallerSpeech(text);
  };
  rec.onend = () => { if (state.recognition === rec && state.phase === "monitoring") rec.start(); };
  rec.start();
  state.recognition = rec;
  $("btnLive").classList.add("on");
}

// ---------- takeover ----------
async function takeover(reason) {
  if (state.phase === "takeover" || state.phase === "ended") return;
  state.phase = "takeover";
  state.run = Symbol("run");
  state.audio?.pause();
  if (state.recognition) toggleLive();
  renderRisk();
  banner(`✓ Scam confirmed. Maria moved to a safe channel. ${config.productName} has taken over the call in her voice.`, "take");
  $("safeCard").classList.remove("hidden");
  setStatus("Maria", "safe · off the call", "good");
  setStatus("Call", "scammer still connected, unaware", "warn");
  setStatus("Agent", "speaking as Maria", "good");
  log(`<b>Takeover</b> (${reason}). Maria moved to safe channel. Evidence recording started.`);
  addMessage("system", `— ${config.productName} takes over: the caller now talks to the agent —`);

  if (!config.agentReady) {
    log("<b>Agent not configured</b>: add the ElevenLabs key and run <code>node setup-agent.mjs</code>.");
    return;
  }
  try {
    const { signed_url, error } = await (await fetch("/api/signed-url")).json();
    if (!signed_url) throw new Error(error || "no signed url");
    state.conversation = await Conversation.startSession({
      signedUrl: signed_url,
      clientTools: { alert_police, notify_family },
      onConnect: () => log("Takeover agent connected. <b>Speak as the caller into the mic.</b>"),
      onMessage: (m) => {
        const text = m.message ?? m.text ?? "";
        if ((m.source ?? m.role) === "user") return showCallerLive(text);
        if (text) addMessage("agent", text);
      },
      onUserTranscript: (t) => showCallerLive(t.message ?? t.text ?? ""),
      onModeChange: ({ mode }) => setStatus("Agent", mode === "speaking" ? "speaking as Maria" : "listening to caller", "good"),
      onDisconnect: () => { log("Takeover agent disconnected."); setStatus("Call", "ended", ""); },
      onError: (e) => log(`Agent error: ${escapeHtml(String(e?.message || e))}`),
    });
  } catch (e) {
    log(`<b>Could not start agent</b>: ${escapeHtml(String(e.message || e))}`);
  }
}

// The caller's live words after takeover (the SDK may report them twice, so skip repeats).
function showCallerLive(text) {
  if (!text || text === state.lastCallerLive) return;
  state.lastCallerLive = text;
  addMessage("caller", text);
  state.callerLines.push(text);
}

async function alert_police(p) {
  setStatus("Police", "alert sent…", "warn");
  const evidence = {
    victim: "Maria Gruber, 78, Höttinger Gasse 12, Innsbruck",
    caller_number: CALLER_NUMBER,
    risk: Math.max(state.risk, state.claude?.risk || 0),
    tactics: Object.keys(state.hits),
    transcript_excerpt: state.callerLines.slice(-6),
    ...p,
  };
  try {
    const r = await (await fetch("/api/alert", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(evidence) })).json();
    setStatus("Police", `case ${r.caseId} · officers dispatched`, "good");
    if (p.pickup_time || p.pickup_location) setStatus("Pickup", `${p.pickup_time || "?"} · ${p.pickup_location || "?"} · police waiting`, "good");
    log(`<b>Police alerted</b>: case ${r.caseId}${r.forwarded ? " (via n8n)" : ""}. ${escapeHtml(p.demand || "")}`);
    return `Police alerted, case ${r.caseId}. Officers will be waiting at the pickup. Keep the caller calm and confirm the pickup.`;
  } catch (e) {
    setStatus("Police", "alert failed", "bad");
    return "Alert failed. Keep the caller talking.";
  }
}

function notify_family({ message }) {
  setStatus("Family", "Anna (daughter) notified", "good");
  log(`<b>Message to Anna</b>: ${escapeHtml(message || "")}`);
  fetch("/api/alert", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ type: "family", to: "Anna", message }) }).catch(() => {});
  return "Anna has been notified.";
}

// ---------- controls ----------
async function endCall() {
  state.run = Symbol("run");
  state.audio?.pause();
  if (state.recognition) toggleLive();
  if (state.conversation) { await state.conversation.endSession().catch(() => {}); state.conversation = null; }
  state.phase = "ended";
  setStatus("Call", "ended", "");
  setStatus("Agent", "–", "");
  $("btnScript").disabled = false;
  log("Call ended. Evidence sealed.");
}

function reset() {
  if (state?.conversation) state.conversation.endSession().catch(() => {});
  if (state?.recognition) { state.recognition.onend = null; state.recognition.stop(); }
  state?.audio?.pause();
  state = freshState();
  for (const k of STATUS_ROWS) delete status[k];
  setStatus("Maria", "at home", "");
  $("transcript").innerHTML = '<div class="empty">Press <b>Start scam call</b> (or Space) to begin.</div>';
  $("log").innerHTML = "";
  $("banner").className = "banner hidden";
  $("safeCard").classList.add("hidden");
  $("claimed").textContent = "–";
  $("btnScript").disabled = false;
  $("btnLive").classList.remove("on");
  renderRisk();
}

async function init() {
  config = await (await fetch("/api/config")).json();
  document.title = `${config.productName} · live call protection`;
  $("product").textContent = config.productName;
  document.querySelectorAll(".pname").forEach((e) => (e.textContent = config.productName));
  $("callerId").textContent = CALLER_NUMBER;
  const pill = (ok, text) => `<span class="pill ${ok ? "ok" : "off"}">${text}</span>`;
  $("pills").innerHTML =
    pill(config.voicesReady, "ElevenLabs voices") + pill(config.agentReady, "Takeover agent") +
    pill(config.n8n, "n8n police alert") + pill(config.claude, "Claude detection");
  reset();
  $("btnScript").onclick = startScript;
  $("btnLive").onclick = toggleLive;
  $("btnTakeover").onclick = () => { if (state.phase === "idle") startMonitoring(); takeover("manual"); };
  $("btnEnd").onclick = endCall;
  $("btnReset").onclick = reset;
  document.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT") return;
    if (e.code === "Space" && state.phase === "idle") { e.preventDefault(); startScript(); }
    if (e.key === "t" || e.key === "T") $("btnTakeover").click();
    if (e.key === "r" || e.key === "R") reset();
  });
}

init();
