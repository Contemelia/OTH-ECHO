// The demo conversation (about 25 seconds of speech): a "Schockanruf" (shock call), the scam the
// Austrian police warn about most. A deepfaked grandson, a fake inspector demanding bail, a courier
// pickup. Then Guardian takes over, and AI-Maria trolls the scammer while pulling out every detail.
// Original script in the spirit of scam-baiting channels. Names and numbers are fictional.
//
// Event types
//   line      someone speaks on a channel (call | ear). `speaker` picks the voice; `say` is the
//             expressive version for ElevenLabs (audio tags like [crying]); `text` is what is shown.
//   signal    a network signal Guardian sees before/while words are spoken
//   takeover  fallback only: Guardian normally takes over by itself (detector.js policy)
//   evidence  a fact extracted from the call, with how it was verified
//   bank / police / contact   agent-to-agent messages that run alongside the call
//   end       call over, summary
// `wait` = ms before the event. Lines block until spoken; everything else runs alongside.

export const PEOPLE = {
  victim: { name: "Maria Gruber", age: 78, place: "Innsbruck", line: "Landline +43 512 58 41 07", bank: "Alpenbank, acct …4471" },
  trusted: [
    { name: "Lukas Gruber", relation: "Grandson", phone: "+43 660 512 88 30" },
    { name: "Anna Gruber", relation: "Daughter", phone: "+43 664 207 41 19" },
  ],
  caller: { shown: "+43 664 231 89 07", label: "Unknown mobile" },
};

export const SPEAKERS = {
  scammer_grandson: { label: "Scammer · fake \"Lukas\" (AI voice clone)", side: "left", cls: "scam" },
  scammer_police: { label: "Scammer", side: "left", cls: "scam" },
  maria: { label: "Maria (the real grandmother)", side: "right", cls: "maria" },
  ai_maria: { label: "AI-Maria · Guardian speaking in Maria's voice", side: "right", cls: "ai" },
  guardian: { label: "Guardian → Maria (only she hears this)", side: "right", cls: "guardian" },
  guardian_out: { label: "Guardian", side: "right", cls: "guardian" },
  live_call: { label: "Call audio (live microphone)", side: "left", cls: "scam" },
  live_scammer: { label: "Caller (live)", side: "left", cls: "scam" },
};

export const STEPS = ["Scam call", "Guardian detects it", "AI takes over", "AI collects evidence", "Police & bank alerted"];

export const SCENARIO = [
  { type: "step", n: 0 },
  { type: "ring", wait: 0 },
  { type: "signal", wait: 0, id: "cli", label: "Caller ID check", value: "Shows an Austrian number, but the call comes from abroad → faked number", severity: "high", risk: 20 },

  { type: "line", wait: 100, speaker: "scammer_grandson",
    text: "Oma, it's Lukas! I crashed the car. I need twenty thousand euros bail, today!",
    say: "[upset] Oma, it's Lukas! I crashed the car… I need twenty thousand euros bail, today!",
    tactics: ["Pretends to be family", "Fake emergency", "Money demand"] },
  { type: "step", n: 1 },
  { type: "signal", wait: 0, id: "voice", label: "Voice check", value: "This is not Lukas: AI voice clone detected", severity: "high", risk: 30 },
  { type: "line", wait: 50, speaker: "maria",
    text: "Oh God, Lukas! What do I do?",
    say: "[worried] Oh God, Lukas! What do I do?" },
  { type: "line", wait: 50, speaker: "scammer_grandson",
    text: "A courier picks up the cash. Don't tell anyone, not even the bank!",
    say: "[urgent] A courier picks up the cash. Don't tell anyone… not even the bank!",
    tactics: ["Courier pickup", "Secrecy"] },

  // Guardian takes over here by itself (all policy checks green after the line above).
  { type: "takeover", wait: 0 },
  { type: "step", n: 2 },
  { type: "line", wait: 0, speaker: "guardian", channel: "ear",
    text: "Maria, this is Guardian. It's a scam. Lukas is safe. I'll handle it.",
    say: "[calm] Maria, this is Guardian. It's a scam. Lukas is safe. I'll handle it." },
  { type: "contact", wait: 0, step: "answered", who: "Lukas Gruber", text: "Real Lukas reached on his own number: \"I'm fine, I'm at work!\"" },
  { type: "evidence", wait: 0, id: "voice", field: "Caller's voice", value: "AI clone of Lukas. The real Lukas is safe at work", status: "false", source: "Voice check + call to the real Lukas" },
  { type: "evidence", wait: 0, id: "demand", field: "Demand", value: "€20,000 in cash, picked up by a courier today", status: "verified", source: "Recorded" },

  { type: "step", n: 3 },
  { type: "line", wait: 100, speaker: "ai_maria",
    text: "Oh dear, twenty thousand… What's the courier's name, so I open the door?",
    say: "[sighs] Oh dear, twenty thousand… What's the courier's name, so I know when to open the door?",
    tactics: ["Asks: courier's name"] },
  { type: "line", wait: 50, speaker: "scammer_grandson",
    text: "Marković. He comes at five.",
    say: "Marković. He comes at five." },
  { type: "evidence", wait: 0, id: "courier", field: "Courier", value: "\"Marković\", today at 17:00", status: "verified", source: "Said by the scammer, recorded" },
  { type: "line", wait: 50, speaker: "ai_maria",
    text: "Five o'clock. And how will I know him?",
    say: "Five o'clock. [innocently] And how will I know him?",
    tactics: ["Asks: description"] },
  { type: "line", wait: 50, speaker: "scammer_grandson",
    text: "Grey Skoda. Just have the cash ready!",
    say: "[impatient] A grey Skoda car. Just have the cash ready!" },
  { type: "evidence", wait: 0, id: "car", field: "Car", value: "Grey Skoda, arriving 17:00 at Maria's door", status: "verified", source: "Said by the scammer, recorded" },
  { type: "line", wait: 50, speaker: "ai_maria",
    text: "Ready, dear. I'll even bake him a strudel.",
    say: "Ready, dear. [sweetly] I'll even bake him a strudel." },
  { type: "hangup", wait: 100 },

  { type: "step", n: 4 },
  { type: "police", wait: 200, from: "guardian", text: "To police + cybercrime unit: scam in progress against Maria Gruber (78), Innsbruck. Courier \"Marković\" arrives at her door today 17:00 in a grey Skoda. Recording attached." },
  { type: "bank", wait: 300, from: "guardian", text: "Block all transfers and cash withdrawals from Maria Gruber's account for 24 h. Do not pay anything to this caller." },
  { type: "police", wait: 500, from: "police", text: "Police: Got it. A unit will be waiting at her door at 17:00." },
  { type: "bank", wait: 200, from: "bank", text: "Bank: Done. All transfers and withdrawals blocked." },
  { type: "line", wait: 200, speaker: "guardian", channel: "ear",
    text: "Maria, you're safe. I've informed the police, your bank and the cybercrime unit. With this evidence, they'll catch them.",
    say: "[warm, reassuring] Maria, you're safe. I've informed the police, your bank and the cybercrime unit. With this evidence… they'll catch them." },
  { type: "end", wait: 300 },
];

// Shown in the final summary. Illustrative network numbers for the pitch.
export const OUTCOME = {
  saved: 20000,
  cards: [
    { icon: "★", cls: "police", title: "Police & cybercrime unit informed", text: "Courier Marković, today 17:00, grey Skoda, plus the recording and the caller's number. A unit is waiting at the door." },
    { icon: "€", cls: "bank", title: "Bank: transfers blocked", text: "No transfer or cash withdrawal can leave Maria's account for 24 h." },
    { icon: "♥", cls: "family", title: "Maria is safe", text: "She never talked to the scammer again. €20,000 stays in her account." },
  ],
};

// Stable ids for each spoken line (used to match pre-rendered ElevenLabs audio).
SCENARIO.forEach((e, i) => { if (e.type === "line" && !e.id) e.id = `l${String(i).padStart(2, "0")}`; });

// Same hash in the browser and in scripts/prerender.js: audio is reused only if the line is unchanged.
export function lineHash(e) {
  const s = `${e.speaker}|${e.say || e.text}`;
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(16);
}
