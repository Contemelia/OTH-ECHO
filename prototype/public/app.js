import { SCENARIO, SPEAKERS, OUTCOME, STEPS, lineHash } from "./scenario.js";
import { analyse, policy } from "./detector.js";

const $ = (id) => document.getElementById(id);
const THRESHOLD = 85;

const state = {
  mode: "demo",
  running: false,
  paused: false,
  speed: Number($("speed").value),
  run: 0,
  risk: 0,
  tactics: new Set(),
  evidence: new Map(),
  takenOver: false,
  t0: 0,
  timerId: null,
  config: { elevenlabs: false, agent: false, n8n: false },
  audio: null,
  audioCache: new Map(),
  lines: [],
  caseRefs: [],
  live: null,
  baseline: 0,
  heard: [],
  manifest: null,   // pre-rendered ElevenLabs audio (public/audio/manifest.json)
  actx: null,       // Web Audio context for the phone-line sound
};

// ---------------------------------------------------------------- setup
init();

async function init() {
  try {
    state.config = await (await fetch("/api/config")).json();
  } catch { /* opened without the server: browser voices only */ }
  $("stEleven").classList.toggle("on", state.config.elevenlabs);
  $("stAgent").classList.toggle("on", state.config.agent);
  $("stN8n").classList.toggle("on", state.config.n8n);
  $("btnPreload").classList.toggle("hidden", !state.config.elevenlabs);
  try {
    const m = await fetch("audio/manifest.json", { cache: "no-store" });
    if (m.ok) state.manifest = await m.json();
  } catch { /* no pre-rendered audio */ }
  const human = state.manifest || state.config.elevenlabs;
  $("stEleven").classList.toggle("on", Boolean(human));
  $("stEleven").textContent = state.manifest ? "ElevenLabs voices (pre-rendered)" : "ElevenLabs voices";
  renderPolicy(policy({ score: 0, tactics: [] }));
  setStep(-1);

  $("btnStart").onclick = start;
  $("btnPause").onclick = togglePause;
  $("btnReset").onclick = reset;
  $("btnTakeover").onclick = manualTakeover;
  $("btnPreload").onclick = preload;
  $("btnClose").onclick = () => $("summary").classList.add("hidden");
  $("speed").onchange = (e) => {
    state.speed = Number(e.target.value);
    if (state.audio) state.audio.playbackRate = state.speed;
  };
  $("modeDemo").onclick = () => setMode("demo");
  $("modeLive").onclick = () => setMode("live");
  document.addEventListener("keydown", (e) => {
    if (e.target.tagName === "SELECT") return;
    if (e.code === "Space") { e.preventDefault(); state.running ? togglePause() : start(); }
    if (e.key === "t" || e.key === "T") manualTakeover();
    if (e.key === "r" || e.key === "R") reset();
  });
  if ("speechSynthesis" in window) speechSynthesis.getVoices();
  renderEmpty();
}

function setMode(mode) {
  if (state.running) reset();
  state.mode = mode;
  $("modeDemo").classList.toggle("active", mode === "demo");
  $("modeLive").classList.toggle("active", mode === "live");
  $("lang").classList.toggle("hidden", mode !== "live");
  $("speed").classList.toggle("hidden", mode === "live");
  $("liveBar").classList.toggle("hidden", mode !== "live");
}

// ---------------------------------------------------------------- run control
async function start() {
  if (state.running) return;
  reset(true);
  ensureAudio();
  state.running = true;
  $("btnStart").disabled = true;
  $("btnPause").disabled = state.mode === "live";
  $("placeholder")?.remove();
  startTimer();
  if (state.mode === "live") {
    const { startLive } = await import("./live.js");
    state.live = await startLive(ui, state);
    return;
  }
  const run = state.run;
  try {
    for (const ev of SCENARIO) {
      await sleep(ev.wait || 0, run);
      await handle(ev, run);
    }
  } catch (e) {
    if (e !== ABORT) console.error(e);
  }
}

function togglePause() {
  if (!state.running || state.mode === "live") return;
  state.paused = !state.paused;
  $("btnPause").textContent = state.paused ? "▶ Resume" : "❚❚ Pause";
  if (state.audio) state.paused ? state.audio.pause() : state.audio.play();
  if ("speechSynthesis" in window) state.paused ? speechSynthesis.pause() : speechSynthesis.resume();
}

function reset(silent) {
  state.run++;
  state.running = false;
  state.paused = false;
  if (state.audio) { state.audio.pause(); state.audio = null; }
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  if (state.live) { state.live.stop(); state.live = null; }
  clearInterval(state.timerId);
  Object.assign(state, { risk: 0, takenOver: false, lines: [], caseRefs: [], baseline: 0, heard: [] });
  renderPolicy(policy({ score: 0, tactics: [] }));
  setStep(-1);
  state.tactics.clear();
  state.evidence.clear();
  $("btnStart").disabled = false;
  $("btnPause").disabled = true;
  $("btnPause").textContent = "❚❚ Pause";
  $("timer").textContent = "00:00";
  for (const id of ["transcript", "signals", "tactics", "evidence", "bank", "police", "family"]) $(id).innerHTML = "";
  $("hash").textContent = "";
  $("evCount").textContent = "0";
  $("callCard").className = "card call";
  $("legSafe").classList.add("hidden");
  $("legMainRight").className = "node maria";
  $("legMainRight").textContent = "Maria";
  $("legMain").querySelector(".wire").className = "wire";
  $("summary").classList.add("hidden");
  $("micDot").classList.remove("on");
  $("liveInfo").textContent = "Microphone off";
  setRisk(0, "Idle");
  if (!silent) {
    $("transcript").innerHTML = `<div class="placeholder" id="placeholder"><p>Reset. Press <b>Start</b> (or Space) to run again.</p></div>`;
  }
  renderEmpty();
}

async function manualTakeover() {
  if (!state.running || state.takenOver) return;
  if (state.mode === "live" && state.live) return state.live.takeover("manual");
  // Demo: jump straight to the takeover point of the script.
  reset(true);
  state.running = true;
  $("btnStart").disabled = true;
  $("btnPause").disabled = false;
  $("placeholder")?.remove();
  startTimer();
  const run = state.run;
  const idx = SCENARIO.findIndex((e) => e.type === "takeover");
  try {
    for (const ev of SCENARIO.slice(0, idx)) if (ev.type !== "line" && ev.type !== "ring") await handle(ev, run);
    for (const ev of SCENARIO.slice(0, idx)) if (ev.type === "line") { addLine(ev.speaker, ev.text, ev.tactics); if (ev.speaker.startsWith("scammer")) state.heard.push(ev.text); }
    const r = analyse(state.heard.join(" "), state.baseline);
    r.tactics.forEach((t) => addTactic(t));
    setRisk(r.score);
    renderPolicy(policy(r));
    for (const ev of SCENARIO.slice(idx)) { await sleep(ev.wait || 0, run); await handle(ev, run); }
  } catch (e) { if (e !== ABORT) console.error(e); }
}

// ---------------------------------------------------------------- scenario events
async function handle(ev, run) {
  switch (ev.type) {
    case "ring":
      $("callCard").classList.add("ringing");
      await sleep(700, run);
      $("callCard").classList.replace("ringing", "active");
      addDivider("Maria picks up · Guardian listening in the network (opted in)");
      break;
    case "signal":
      addSignal(ev);
      if (ev.risk) { state.baseline = Math.max(state.baseline, ev.risk); setRisk(Math.max(state.risk, state.baseline)); }
      break;
    case "line": {
      const el = addLine(ev.speaker, ev.text, ev.tactics, { channel: ev.channel });
      let decision = null;
      if (ev.speaker.startsWith("scammer") && !state.takenOver) {
        // Guardian's own judgement: the live detector scores everything the caller has said so far.
        state.heard.push(ev.text);
        const r = analyse(state.heard.join(" "), state.baseline);
        r.tactics.forEach((t) => addTactic(t));
        setRisk(Math.max(r.score, state.baseline));
        decision = policy(r);
        renderPolicy(decision);
      }
      el.classList.add("speaking");
      await speak(ev, run);
      el.classList.remove("speaking");
      if (decision && decision.act) await doTakeover(run);
      break;
    }
    case "takeover":
      if (!state.takenOver) await doTakeover(run); // fallback only
      break;
    case "evidence":
      addEvidence(ev);
      break;
    case "evidence-update":
      updateEvidence(ev.id, ev.status, ev.note);
      break;
    case "bank":
      agentMsg("bank", ev.from === "guardian" ? "out" : "in", ev.from === "guardian" ? "Guardian → Alpenbank agent" : "Alpenbank agent → Guardian", ev.text);
      if (ev.from === "guardian") sendCase("bank_hold_request", ev.text, "bank");
      break;
    case "police":
      agentMsg("police", ev.from === "guardian" ? "out" : "in", ev.from === "guardian" ? "Guardian → Police" : "Police → Guardian", ev.text);
      if (ev.from === "guardian") sendCase("police_case_file", ev.text, "police");
      break;
    case "contact":
      agentMsg("family", ev.step === "dialing" ? "out" : "in", ev.step === "dialing" ? "Guardian is calling" : ev.who, ev.text);
      break;
    case "step":
      setStep(ev.n);
      break;
    case "hangup":
      addDivider("Scammer hung up · call ended", "end");
      $("callCard").classList.replace("active", "ended");
      break;
    case "end":
      endCall(true);
      break;
  }
}

async function doTakeover(run) {
  if (state.takenOver) return;
  state.takenOver = true;
  $("policyNote").textContent = "All checks green · Guardian took over automatically";
  $("policyNote").classList.add("go");
  setRisk(Math.max(state.risk, 94), "Scam confirmed · taking over");
  $("flash").classList.remove("hidden");
  $("flash").style.animation = "none"; void $("flash").offsetWidth; $("flash").style.animation = "";
  setTimeout(() => $("flash").classList.add("hidden"), 2600);
  addDivider("Guardian took over by itself at a natural pause · the caller now talks to AI-Maria in Maria's own consented voice");
  $("legMainRight").className = "node ai";
  $("legMainRight").textContent = "AI-Maria";
  $("legMain").querySelector(".wire").className = "wire ai";
  $("legSafe").classList.remove("hidden");
  await sleep(350, run);
  setRisk(state.risk);
}

function endCall(already) {
  if (!already) { addDivider("Caller hung up · call ended", "end"); setStep(STEPS.length - 1); }
  $("callCard").classList.remove("active");
  $("callCard").classList.add("ended");
  clearInterval(state.timerId);
  state.running = false;
  $("btnStart").disabled = false;
  $("btnPause").disabled = true;
  setTimeout(showSummary, 800);
}

// ---------------------------------------------------------------- UI building blocks (also used by live mode)
function addLine(speaker, text, tactics = [], opts = {}) {
  const sp = SPEAKERS[speaker] || SPEAKERS.maria;
  const el = document.createElement("div");
  el.className = `msg ${sp.side} ${sp.cls}${opts.interim ? " interim" : ""}`;
  el.innerHTML = `<div class="who">${esc(opts.label || sp.label)}${opts.channel === "ear" ? " · caller can't hear this" : ""}</div><div class="bubble"></div>`;
  el.querySelector(".bubble").textContent = text;
  if (tactics && tactics.length) {
    const tags = document.createElement("div");
    tags.className = "tags";
    tags.innerHTML = tactics.map((t) => `<span class="chip${speaker === "ai_maria" ? " ai" : ""}">${esc(t)}</span>`).join("");
    el.appendChild(tags);
  }
  $("transcript").appendChild(el);
  scrollDown();
  if (!opts.interim && opts.channel !== "ear") {
    state.lines.push(`${sp.label}: ${text}`);
    seal();
  }
  return el;
}

function addDivider(text, cls = "") {
  const el = document.createElement("div");
  el.className = `divider ${cls}`;
  el.textContent = text;
  $("transcript").appendChild(el);
  scrollDown();
}

function setRisk(n, label) {
  state.risk = n;
  $("riskNum").textContent = n;
  $("riskFill").style.width = `${n}%`;
  const card = $("riskNum").closest(".risk");
  card.classList.toggle("high", n >= THRESHOLD);
  card.classList.toggle("mid", n >= 45 && n < THRESHOLD);
  $("riskState").textContent = label || (n === 0 ? "Idle" : n < 45 ? "Listening" : n < THRESHOLD ? "Suspicious · watching closely" : state.takenOver ? "Scam confirmed · Guardian on the line" : "Scam likely · checking takeover policy");
}

function addTactic(name, ai) {
  if (ai || state.tactics.has(name)) return;
  state.tactics.add(name);
  $("tactics").querySelector(".empty")?.remove();
  const c = document.createElement("span");
  c.className = "chip";
  c.textContent = name;
  $("tactics").appendChild(c);
}

function addSignal(ev) {
  $("signals").querySelector(".empty")?.remove();
  const li = document.createElement("li");
  li.className = ev.severity || "";
  li.innerHTML = `<b>${esc(ev.label)}</b>${esc(ev.value)}`;
  $("signals").appendChild(li);
}

function addEvidence(ev) {
  $("evidence").querySelector(".empty")?.remove();
  const li = document.createElement("li");
  li.dataset.id = ev.id;
  li.innerHTML = `<span class="f">${esc(ev.field)}</span><span class="badge ${ev.status}">${label(ev.status)}</span><span class="v">${esc(ev.value)}</span><span class="s">${esc(ev.source || "")}</span>`;
  $("evidence").prepend(li);
  state.evidence.set(ev.id, { ...ev });
  $("evCount").textContent = state.evidence.size;
}

function updateEvidence(id, status, note) {
  const li = $("evidence").querySelector(`li[data-id="${CSS.escape(id)}"]`);
  if (!li) return;
  const b = li.querySelector(".badge");
  b.className = `badge ${status}`;
  b.textContent = label(status);
  if (note) li.querySelector(".s").textContent = note;
  li.classList.remove("flash"); void li.offsetWidth; li.classList.add("flash");
  const rec = state.evidence.get(id);
  if (rec) Object.assign(rec, { status, note });
}

function agentMsg(panel, dir, meta, text, ref) {
  const el = document.createElement("div");
  el.className = `amsg ${dir}`;
  el.innerHTML = `<span class="meta">${esc(meta)} · ${clock()}</span>${esc(text)}${ref ? `<span class="ref">${esc(ref)}</span>` : ""}`;
  $(panel).appendChild(el);
  const box = $(panel);
  box.scrollTop = box.scrollHeight;
  const card = box.closest(".card");
  card.classList.remove("lit"); void card.offsetWidth; card.classList.add("lit");
  setTimeout(() => card.classList.remove("lit"), 2500);
  return el;
}

async function sendCase(type, message, panel) {
  try {
    const r = await fetch("/api/case", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type,
        mode: state.mode,
        victim: "Maria Gruber (78), Innsbruck",
        message,
        risk: state.risk,
        tactics: [...state.tactics],
        evidence: [...state.evidence.values()],
        transcript: state.lines,
      }),
    });
    const body = await r.json();
    state.caseRefs.push(body.ref);
    const last = $(panel).lastElementChild;
    const n8nRef = body.n8n && (body.n8n.police_ref || body.n8n.bank_ref);
    const via = body.forwarded ? `sent via n8n workflow${n8nRef ? ` → ${n8nRef}` : ""}` : "saved to case store";
    if (last) last.insertAdjacentHTML("beforeend", `<span class="ref">Case ${esc(body.ref)} · ${esc(via)}</span>`);
  } catch { /* server not running: the demo still plays */ }
}

async function seal() {
  if (!crypto.subtle) return;
  const data = new TextEncoder().encode(state.lines.join("\n"));
  const h = await crypto.subtle.digest("SHA-256", data);
  const hex = [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
  $("hash").textContent = `Tamper-evident seal (SHA-256 of transcript): ${hex.slice(0, 32)}…`;
}

function showSummary() {
  const secs = Math.round((Date.now() - state.t0) / 1000);
  $("sumSub").textContent = `Whole call: ${fmt(secs)}. After the takeover, Maria never heard the scammer again.`;
  $("sumCards").innerHTML = OUTCOME.cards.map((c) => `<div class="sum-card"><div class="ic ${c.cls}">${c.icon}</div><b>${esc(c.title)}</b><span>${esc(c.text)}</span></div>`).join("");
  $("summary").classList.remove("hidden");
}

function setStep(n) {
  $("steps").innerHTML = STEPS.map((s, i) => `<li class="${i < n ? "done" : i === n ? "now" : ""}${i === STEPS.length - 1 ? " final" : ""}">${esc(s)}</li>`).join("");
}

function renderPolicy(p) {
  $("policy").innerHTML = p.checks.map((c) => `<li class="${c.ok ? "ok" : ""}">${esc(c.label)}</li>`).join("");
  if (!state.takenOver) {
    $("policyNote").classList.remove("go");
    $("policyNote").textContent = p.act ? "All checks green · taking over…" : "Guardian takes over by itself when every check is green.";
  }
}

function renderEmpty() {
  if (!$("tactics").children.length) $("tactics").innerHTML = `<span class="empty">None yet</span>`;
  if (!$("signals").children.length) $("signals").innerHTML = `<li class="empty" style="border:0;background:none;padding:0">Waiting for a call</li>`;
  if (!$("evidence").children.length) $("evidence").innerHTML = `<li class="empty" style="background:none;padding:0">Facts the AI extracts from the scammer appear here, with how each was verified.</li>`;
}

// ---------------------------------------------------------------- voices
// Order of preference: pre-rendered ElevenLabs audio → live ElevenLabs via the server → browser voice.
// Call lines go through a telephone filter (300–3400 Hz) so they sound like a real phone line.
function ensureAudio() {
  if (state.actx || !window.AudioContext) return;
  try { state.actx = new AudioContext(); } catch { state.actx = null; }
}

function routeAudio(a, role) {
  const ctx = state.actx;
  if (!ctx) return;
  try {
    if (ctx.state === "suspended") ctx.resume();
    const src = ctx.createMediaElementSource(a);
    if (role === "guardian" || role === "guardian_out") { src.connect(ctx.destination); return; } // Guardian's private channel: clean, close
    const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 300;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 3400;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -24; comp.ratio.value = 4;
    const gain = ctx.createGain(); gain.gain.value = 1.35;
    src.connect(hp).connect(lp).connect(comp).connect(gain).connect(ctx.destination);
  } catch { /* plays unfiltered */ }
}

function cleanText(t) { return t.replace(/\[[^\]]*\]\s*/g, "").replace(/\s+/g, " ").trim(); }

async function speak(evOrText, runOrRole, maybeRun) {
  // speak(ev, run) for scenario lines; speak(text, role, run) for live mode.
  const ev = typeof evOrText === "string" ? { text: evOrText, speaker: runOrRole } : evOrText;
  const run = typeof evOrText === "string" ? maybeRun : runOrRole;
  const role = ev.speaker;
  const pre = ev.id && state.manifest && state.manifest.lines && state.manifest.lines[ev.id];
  if (pre && pre.hash === lineHash(ev)) {
    try { return await playUrl(`audio/${pre.file}`, role, run); } catch (e) { if (e === ABORT) throw e; console.warn("pre-rendered audio failed", e); }
  }
  if (state.config.elevenlabs) {
    try { return await playUrl(await ttsUrl(ev.say || ev.text, role), role, run); } catch (e) { if (e === ABORT) throw e; console.warn("ElevenLabs TTS failed, using browser voice", e); }
  }
  return speakBrowser(cleanText(ev.say || ev.text), role, run);
}

async function ttsUrl(text, role) {
  const key = `${role}|${text}`;
  if (state.audioCache.has(key)) return state.audioCache.get(key);
  const r = await fetch("/api/tts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, role }) });
  if (!r.ok) throw new Error(await r.text());
  const url = URL.createObjectURL(await r.blob());
  state.audioCache.set(key, url);
  return url;
}

async function playUrl(url, role, run) {
  check(run);
  await new Promise((resolve, reject) => {
    const a = new Audio(url);
    a.playbackRate = state.speed;
    routeAudio(a, role);
    state.audio = a;
    a.onended = resolve;
    a.onerror = reject;
    a.play().catch(reject);
  });
  state.audio = null;
  check(run);
}

const BROWSER_VOICE = {
  scammer_grandson: { pitch: 1.15, rate: 1.08, pick: ["Guy", "David", "Mark", "Male", "Daniel"] },
  scammer_police: { pitch: 0.75, rate: 0.98, pick: ["George", "David", "Ryan", "Male", "Daniel"] },
  maria: { pitch: 1.2, rate: 0.9, pick: ["Hazel", "Susan", "Zira", "Libby", "Female", "Samantha"] },
  ai_maria: { pitch: 1.2, rate: 0.9, pick: ["Hazel", "Susan", "Zira", "Libby", "Female", "Samantha"] },
  guardian: { pitch: 1.0, rate: 1.0, pick: ["Aria", "Jenny", "Zira", "Female", "Karen"] },
  guardian_out: { pitch: 1.0, rate: 1.0, pick: ["Aria", "Jenny", "Zira", "Female", "Karen"] },
};

function speakBrowser(text, role, run) {
  const words = text.split(/\s+/).length;
  const fallbackMs = ((words / 2.7) * 1000) / state.speed + 400;
  if (!("speechSynthesis" in window)) return sleep(fallbackMs, run);
  const t0 = performance.now();
  return new Promise((resolve) => {
    const cfg = BROWSER_VOICE[role] || BROWSER_VOICE.guardian;
    const u = new SpeechSynthesisUtterance(text);
    const voices = speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en"));
    // Prefer the natural "Online (Natural)" voices that Edge and Windows ship.
    const natural = voices.filter((v) => /natural|neural|online/i.test(v.name));
    const pool = natural.length ? natural : voices;
    u.voice = cfg.pick.map((p) => pool.find((v) => v.name.includes(p))).find(Boolean) || pool[0] || null;
    u.pitch = natural.length ? 1 : cfg.pitch;
    u.rate = cfg.rate * state.speed;
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(); } };
    u.onend = finish;
    u.onerror = finish;
    setTimeout(finish, fallbackMs * 2.5); // never hang the demo if the browser drops an utterance
    speechSynthesis.speak(u);
  }).then(async () => {
    // If the browser had no voice and returned instantly, still give the audience time to read the line.
    const elapsed = performance.now() - t0;
    if (elapsed < fallbackMs * 0.5) await sleep((fallbackMs - elapsed) * state.speed, run);
    check(run);
  });
}

async function preload() {
  const lines = SCENARIO.filter((e) => e.type === "line");
  const btn = $("btnPreload");
  btn.disabled = true;
  let n = 0;
  for (const l of lines) {
    btn.textContent = `Preloading ${++n}/${lines.length}…`;
    try { await ttsUrl(l.say || l.text, l.speaker); } catch (e) { btn.textContent = "Preload failed (see console)"; console.error(e); btn.disabled = false; return; }
  }
  btn.textContent = "Voices ready ✓";
}

// ---------------------------------------------------------------- utils
const ABORT = Symbol("abort");
function check(run) { if (run !== state.run) throw ABORT; }
async function sleep(ms, run) {
  const step = 50;
  let left = ms / (state.mode === "demo" ? state.speed : 1);
  while (left > 0 || state.paused) {
    if (run !== undefined) check(run);
    await new Promise((r) => setTimeout(r, step));
    if (!state.paused) left -= step;
  }
  if (run !== undefined) check(run);
}
function startTimer() {
  state.t0 = Date.now();
  clearInterval(state.timerId);
  state.timerId = setInterval(() => { if (!state.paused) $("timer").textContent = fmt(Math.round((Date.now() - state.t0) / 1000)); }, 500);
}
function fmt(s) { return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; }
function clock() { return new Date().toLocaleTimeString("de-AT", { hour: "2-digit", minute: "2-digit", second: "2-digit" }); }
function label(s) { return { verified: "Verified", false: "False claim", pending: "Checking" }[s] || s; }
function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function scrollDown() { const t = $("transcript"); t.scrollTop = t.scrollHeight; }

// Exposed to live mode
export const ui = { setStep, renderPolicy, addLine, addDivider, setRisk, addTactic, addSignal, addEvidence, updateEvidence, agentMsg, sendCase, speak, doTakeover, endCall, $, THRESHOLD };
