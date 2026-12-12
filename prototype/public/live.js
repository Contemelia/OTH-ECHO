// Live mode: a teammate or a juror plays the scammer into the laptop microphone.
//
// Phase 1  Guardian listens: browser speech recognition → live scam detector → risk score.
// Phase 2  Takeover: Guardian reassures Maria on the private channel, then AI-Maria takes the call.
//          With ELEVENLABS_AGENT_ID set, AI-Maria is an ElevenLabs agent speaking in Maria's (cloned) voice,
//          using client tools to log evidence, alert the police, ask the bank to hold payments and call family.
//          Without an agent, a built-in fallback AI-Maria asks the elicitation questions with browser voices.

import { analyse, tacticsInLine, policy } from "./detector.js";

const ELEVEN_CLIENT = "https://cdn.jsdelivr.net/npm/@elevenlabs/client/+esm";

export async function startLive(ui, state) {
  const { $ } = ui;
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const heard = [];
  let rec = null;
  let interimEl = null;
  let stopped = false;
  let conversation = null;
  let phase = "listen";
  let speakingNow = false;
  const seen = new Set();
  const run = state.run;

  // ---- network signals (simulated in the proof of concept)
  $("callCard").classList.add("active");
  ui.setStep(0);
  ui.addDivider("Live call · Guardian is listening in the network (opted in)");
  setTimeout(() => {
    ui.addSignal({ label: "Caller ID check", value: "Simulated: number shown as Austrian mobile, call arrived via international VoIP gateway", severity: "high" });
    ui.setRisk(15);
  }, 800);

  if (!Recognition) {
    ui.addDivider("This browser has no speech recognition. Use Chrome or Edge, or press T to take over.", "end");
  } else {
    listen();
  }

  function listen() {
    rec = new Recognition();
    rec.lang = $("lang").value;
    rec.continuous = true;
    rec.interimResults = true;
    rec.onstart = () => { $("micDot").classList.add("on"); $("liveInfo").textContent = phase === "listen" ? "Listening to the call…" : "AI-Maria is listening to the caller…"; };
    rec.onend = () => { $("micDot").classList.remove("on"); if (!stopped && !speakingNow && phase !== "agent" && phase !== "takeover") setTimeout(() => { try { rec.start(); } catch {} }, 250); };
    rec.onerror = (e) => { if (e.error === "not-allowed") $("liveInfo").textContent = "Microphone blocked: allow it in the address bar"; };
    rec.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) onFinal(r[0].transcript.trim());
        else interim += r[0].transcript;
      }
      if (interim) {
        if (!interimEl) interimEl = ui.addLine(phase === "listen" ? "live_call" : "live_scammer", interim, [], { interim: true });
        else interimEl.querySelector(".bubble").textContent = interim;
      }
    };
    try { rec.start(); } catch {}
  }

  function onFinal(text) {
    if (!text) return;
    interimEl?.remove();
    interimEl = null;
    const speaker = phase === "listen" ? "live_call" : "live_scammer";
    const tactics = tacticsInLine(text);
    ui.addLine(speaker, text, tactics);
    heard.push(text);
    extractEvidence(text);
    if (phase === "listen") {
      const result = analyse(heard.join(" "), 15);
      result.tactics.forEach((t) => ui.addTactic(t));
      ui.setRisk(Math.max(state.risk, result.score));
      const decision = policy(result);
      ui.renderPolicy(decision);
      if (decision.act) takeover("auto");
    } else if (phase === "fallback") {
      fallbackReply(text);
    }
  }

  async function takeover(reason) {
    if (phase !== "listen") return;
    phase = "takeover";
    try { rec && rec.abort(); } catch {}
    await ui.doTakeover(run);
    ui.setStep(2);
    if (reason === "manual") ui.setRisk(Math.max(state.risk, 90), "Taken over manually (safety net)");
    ui.addLine("guardian", "Maria, this is your A1 Guardian. This caller is a scammer, not your family. I'm calling Lukas now. You can put the phone down, I'll handle the rest.", [], { channel: "ear" });
    callFamily();
    askBank("Active scam call on customer Maria Gruber (acct …4471). Please hold cash withdrawals over €1,000 and outgoing instant transfers for 24 h.");
    if (state.config.agent) {
      await startAgent();
    } else {
      ui.addDivider("No ElevenLabs agent configured · built-in AI-Maria takes the call (browser voice)");
      phase = "fallback";
      await say(FALLBACK_OPENING);
      listen();
    }
  }

  // ---- ElevenLabs takeover agent
  async function startAgent() {
    phase = "agent";
    $("liveInfo").textContent = "Connecting AI-Maria (ElevenLabs agent)…";
    try {
      const [{ Conversation }, signed] = await Promise.all([
        import(ELEVEN_CLIENT),
        fetch("/api/signed-url").then((r) => r.json()),
      ]);
      if (!signed.signed_url) throw new Error(signed.error || "no signed URL");
      conversation = await Conversation.startSession({
        signedUrl: signed.signed_url,
        connectionType: "websocket",
        clientTools: {
          log_evidence: async ({ field, value, source }) => {
            addFact(field || "Detail", value || "", "pending", source || "Said by caller (agent)");
            return "Logged. Keep the caller talking and ask for the next verifiable detail.";
          },
          notify_bank: async ({ request, iban }) => {
            if (iban) addFact("Receiving account (IBAN)", iban, "pending", "Said by caller");
            return askBank(request || `Caller named IBAN ${iban}. Please check and freeze if it is a mule account.`);
          },
          alert_police: async (params = {}) => {
            const text = Object.entries(params).filter(([, v]) => v).map(([k, v]) => `${k.replace(/_/g, " ")}: ${v}`).join(" · ");
            for (const [k, v] of Object.entries(params)) if (v && k !== "summary" && k !== "story") addFact(k.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()), String(v), "verified", "Reported to police by AI-Maria");
            ui.agentMsg("police", "out", "Guardian → Police", text || "Scam call in progress, evidence attached.");
            ui.sendCase("police_case_file", text, "police");
            await wait(1800);
            ui.agentMsg("police", "in", "Police → Guardian", "Case opened. Unit assigned. Keep collecting details if safe.");
            return "Police case opened and a unit is assigned. Continue stalling politely.";
          },
          call_trusted_contact: async () => "Lukas Gruber was reached on his registered number. He is safe at work. The accident story is false.",
          // Tools defined on the team's ElevenLabs agent
          notify_family: async ({ message }) => {
            ui.agentMsg("family", "out", "Guardian → Anna Gruber (daughter)", message || "A scam call to your mother is being handled. She is safe.");
            callFamily();
            return "Anna was informed.";
          },
          end_call: async () => { finish(); return "ok"; },
        },
        onConnect: () => { $("liveInfo").textContent = "AI-Maria is on the line (ElevenLabs agent)"; $("micDot").classList.add("on"); },
        onDisconnect: () => finish(),
        onError: (e) => { console.error(e); ui.addDivider(`Agent error: ${e?.message || e}`, "end"); },
        onModeChange: ({ mode }) => { $("liveInfo").textContent = mode === "speaking" ? "AI-Maria is speaking…" : "AI-Maria is listening to the caller…"; },
        onMessage: ({ message, source }) => {
          if (!message) return;
          if (source === "ai") ui.addLine("ai_maria", message);
          else { ui.addLine("live_scammer", message, tacticsInLine(message)); extractEvidence(message); }
        },
      });
      // Give the agent what the caller said before the takeover (works with any agent, no variables needed).
      try {
        conversation.sendContextualUpdate(`Before you took over, the caller said: ${heard.join(" ").slice(-2500) || "(he demanded money)"}`);
      } catch { /* older SDK */ }
    } catch (err) {
      console.error(err);
      ui.addDivider(`Could not start the ElevenLabs agent (${err.message}) · built-in AI-Maria takes over`);
      phase = "fallback";
      await say(FALLBACK_OPENING);
      listen();
    }
  }

  // ---- built-in fallback AI-Maria: walks through the elicitation questions
  const FALLBACK_OPENING = "Oh dear, that is so much money. I don't have it all at home. Could I transfer some of it? What is the account number?";
  const QUESTIONS = [
    "Let me write that down. And the colleague who comes, what is his name? I never open the door to strangers.",
    "What time will he come? I have to go to the bank first, they close early.",
    "Which car will he come in? Then I can watch from the window.",
    "If the line breaks, which number can I call you back on? My hands shake with these buttons.",
    "And your name and badge number, for my notes? My son-in-law always says, write everything down.",
    "Thank you. I'll have everything ready. Goodbye.",
  ];
  let qi = 0;
  async function fallbackReply() {
    if (qi >= QUESTIONS.length) return;
    try { rec.abort(); } catch {}
    const q = QUESTIONS[qi++];
    await wait(700);
    await say(q);
    if (qi >= QUESTIONS.length) {
      const facts = [...state.evidence.values()];
      const pickup = facts.find((f) => f.field === "Time mentioned");
      ui.agentMsg("police", "out", "Guardian → Police", `Shock-call scam in progress against Maria Gruber (78). ${facts.length} facts attached${pickup ? `, pickup ${pickup.value}` : ""}.`);
      ui.sendCase("police_case_file", "Live demo case file", "police");
      await wait(1500);
      ui.agentMsg("police", "in", "Police → Guardian", "Case opened. Unit assigned to the pickup.");
      return finish();
    }
    if (!stopped) listen();
  }
  async function say(text) {
    speakingNow = true;
    try { rec && rec.abort(); } catch {}
    ui.addLine("ai_maria", text);
    await ui.speak(text, "ai_maria", run).catch(() => {});
    speakingNow = false;
  }

  // ---- evidence extraction from what the caller says
  function extractEvidence(text) {
    const iban = text.replace(/\s+/g, "").match(/AT\d{18}/i) || text.match(/\bA\s?T\s?\d[\d\s]{16,30}/i);
    if (iban) {
      const v = iban[0].replace(/\s+/g, "").toUpperCase();
      if (addFact("Receiving account (IBAN)", v, "pending", "Said by caller")) {
        askBank(`Caller named IBAN ${v} as destination. Please check it.`).then(() => ui.updateEvidence(key("Receiving account (IBAN)", v), "verified", "Real account, recently opened → frozen by receiving bank (simulated)"));
      }
    }
    if (!iban) for (const m of text.matchAll(/(\+?\d[\d\s/-]{7,}\d)/g)) {
      const v = m[1].replace(/\s+/g, " ");
      if (/^\+?[\d ]+$/.test(v) && v.replace(/\D/g, "").length >= 9) {
        if (addFact("Phone number mentioned", v, "pending", "Said by caller")) setTimeout(() => ui.updateEvidence(key("Phone number mentioned", v), "verified", "Active number · lawful trace requested via police (simulated)"), 2500);
      }
    }
    const time = text.match(/\b(\d{1,2}([:.]\d{2})?\s?(am|pm|uhr|o'?\s?clock))\b|\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve) o'?\s?clock\b/i);
    if (time) addFact("Time mentioned", time[0], "pending", "Said by caller");
    const name = text.match(/\b(?:my name is|his name is|name is|ich bin|er heißt|ich heiße|inspector|inspektor)\s+([A-ZÄÖÜ][\wäöüßć-]+)/i);
    if (name) addFact("Name given", name[1], "pending", "Said by caller");
    const car = text.match(/\b(skoda|vw|volkswagen|bmw|audi|mercedes|opel|ford|toyota|renault|seat|fiat)\b[\w\s-]{0,20}/i);
    if (car) addFact("Vehicle", car[0].trim(), "pending", "Said by caller");
    const amount = text.match(/(\d[\d.,]*\s?(euro|€|thousand|tausend))|((twenty|thirty|forty|fifty|ten|fifteen)[\w-]*\s(thousand|tausend))/i);
    if (amount) addFact("Amount demanded", amount[0], "verified", "Recorded statement");
  }

  function key(field, value) { return `${field}:${value}`.toLowerCase(); }
  function addFact(field, value, status, source) {
    const id = key(field, value);
    if (!value || seen.has(id)) return false;
    seen.add(id);
    ui.addEvidence({ id, field, value, status, source });
    return true;
  }

  // ---- other agents (simulated replies; real messages go to /api/case → n8n)
  let bankStep = 0;
  async function askBank(request) {
    ui.agentMsg("bank", "out", "Guardian → Alpenbank agent", request);
    ui.sendCase("bank_hold_request", request, "bank");
    await wait(1800);
    const reply = bankStep++ === 0
      ? "Confirmed. 24 h hold on cash withdrawals and instant transfers. Branch alerted. Ref ALB-88172."
      : "Checked with the receiving bank: account opened recently, several payments from elderly customers. Frozen.";
    ui.agentMsg("bank", "in", "Alpenbank agent → Guardian", reply);
    return reply;
  }

  async function callFamily() {
    ui.agentMsg("family", "out", "Guardian is calling", "Calling Lukas Gruber (grandson) on his registered number…");
    await wait(3000);
    ui.agentMsg("family", "in", "Lukas Gruber", "\"I'm at work in Graz, I'm fine! Is Oma okay?\"");
    addFact("Grandson's emergency story", "False. Real Lukas reached on his registered number, safe", "false", "Trusted-contact callback");
  }

  function finish() {
    if (stopped) return;
    stopped = true;
    try { rec && rec.abort(); } catch {}
    try { conversation && conversation.endSession(); } catch {}
    $("micDot").classList.remove("on");
    $("liveInfo").textContent = "Call ended";
    ui.agentMsg("family", "in", "Guardian → Anna Gruber (daughter)", "Your mother was targeted by a scam call. She is safe and no money left her account.");
    ui.endCall();
  }

  function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }

  return {
    takeover,
    stop() {
      stopped = true;
      try { rec && rec.abort(); } catch {}
      try { conversation && conversation.endSession(); } catch {}
    },
  };
}
