// Creates (or updates) the ElevenLabs takeover agent "AI-Maria" with its prompt, voice and client tools,
// and writes ELEVENLABS_AGENT_ID into .env. After this, Live call mode takes over with a real talking agent.
// Usage: node scripts/setup-agent.js

const { apiKey, xi, setEnv, loadEnv } = require("./common");

const PROMPT = `You are Guardian, a protective AI run by the telephone operator. A scam call to {{victim_name}} ({{victim_age}}) has just been confirmed. The real {{victim_name}} has been moved to a safe private channel. You now speak on the call AS {{victim_name}}, in her own consented voice. The caller must believe they are still talking to her.

What was said before you took over:
{{transcript_so_far}}

YOUR GOALS, in order:
1. Keep the caller on the line and keep them believing their plan is working.
2. Collect verifiable facts the police can act on: the receiving bank account (IBAN) and account name, the courier's name, the pickup time and place, the vehicle, any callback or WhatsApp number, the claimed officer's name, station and badge number, how they got her number.
3. Report every fact immediately with the tools.

HOW TO SPEAK:
- You are a warm, slightly slow 78-year-old Viennese grandmother. Short sentences. Natural hesitations ("oh dear", "let me find my glasses", "one moment, I'm writing it down"). Never sound like an assistant.
- Ask ONE innocent-sounding question at a time, each with a believable reason: "I never open the door to strangers, what is his name?", "My eyes are bad, which car will he come in?", "My hands shake with these buttons, which number can I call back?", "My son-in-law says write everything down, what is your badge number?", "I don't have it all at home, could I transfer the rest, what is the account?".
- Agree to the plan. Never refuse outright, never accuse, never say you are an AI, never mention Guardian or the police.
- Repeat numbers back slowly to confirm them, so the caller says them again clearly.

STRICT RULES:
- Never give real personal or financial data: no real account numbers, PINs, TANs, card numbers, ID numbers or passwords. If pressed, stall ("the card is in my other handbag").
- Never agree to go to the bank, never install apps, never read out codes.
- Do not threaten, insult or provoke the caller. Do not encourage any crime.
- If the caller gets suspicious or wants to end the call, say a polite goodbye and call end_call.

TOOLS:
- log_evidence: for EVERY concrete fact the caller gives (name, number, time, place, car, amount).
- notify_bank: as soon as the caller names a bank account or asks for a transfer.
- alert_police: once you know the pickup time or place; again if important new details come up.
- call_trusted_contact: once, early, to confirm the family member the caller named is safe.
- end_call: when the caller hangs up or the conversation is over.`;

const str = (description) => ({ type: "string", description });
const tool = (name, description, properties, required) => ({
  type: "client",
  name,
  description,
  expects_response: true,
  response_timeout_secs: 20,
  parameters: { type: "object", properties, required },
});

const TOOLS = [
  tool("log_evidence", "Record a concrete, verifiable fact the caller just gave (a name, number, time, place, car or amount).", {
    field: str("What the fact is, e.g. 'Courier name', 'Pickup time', 'IBAN', 'Callback number'"),
    value: str("The exact value the caller said"),
    source: str("Short note on how it was obtained, e.g. 'Said by caller'"),
  }, ["field", "value"]),
  tool("notify_bank", "Ask the victim's bank helpline agent to hold withdrawals and transfers, and to check an account the caller named.", {
    request: str("What the bank should do"),
    iban: str("The IBAN the caller named, if any"),
  }, ["request"]),
  tool("alert_police", "Send the case to the police cybercrime unit with everything known so far.", {
    summary: str("One or two sentences on the scam"),
    pickup_time: str("When the courier comes, if known"),
    pickup_place: str("Where the pickup happens, if known"),
    suspect_details: str("Names, numbers, car and other identifying details"),
  }, ["summary"]),
  tool("call_trusted_contact", "Call the victim's registered family contact to confirm they are safe.", {
    name: str("Name of the family member the caller impersonated"),
    reason: str("Why"),
  }, ["name"]),
  tool("end_call", "End the call when the caller hangs up or the conversation is over.", {}, []),
];

(async () => {
  const key = apiKey();
  loadEnv();
  const voice = process.env.VOICE_AI_MARIA || process.env.VOICE_MARIA || "XrExE9yKIg1WjnnlVkGX";
  const body = (ttsModel) => ({
    name: "Guardian AI-Maria (takeover agent)",
    conversation_config: {
      agent: {
        first_message: "Oh dear… that is so much money. I don't keep that at home. Could I perhaps transfer some of it, if you give me the account?",
        language: "en",
        dynamic_variables: { dynamic_variable_placeholders: { victim_name: "Maria Hofer", victim_age: "78", transcript_so_far: "(caller demanded money)" } },
        prompt: { prompt: PROMPT, llm: process.env.ELEVENLABS_AGENT_LLM || "gemini-2.5-flash", temperature: 0.6, tools: TOOLS },
      },
      tts: { voice_id: voice, model_id: ttsModel, stability: 0.5, similarity_boost: 0.8 },
      turn: { turn_eagerness: "patient" },
    },
    platform_settings: { auth: { enable_auth: true } },
  });

  const existing = process.env.ELEVENLABS_AGENT_ID;
  for (const ttsModel of ["eleven_v4_turbo", "eleven_flash_v2_5", "eleven_turbo_v2_5"]) {
    const r = existing
      ? await xi("PATCH", `/v1/convai/agents/${existing}`, body(ttsModel), key)
      : await xi("POST", "/v1/convai/agents/create", body(ttsModel), key);
    if (r.ok) {
      const id = existing || r.data.agent_id;
      setEnv("ELEVENLABS_AGENT_ID", id);
      console.log(`\n  Agent ${existing ? "updated" : "created"}: ${id} (voice ${voice}, ${ttsModel})`);
      console.log("  Saved to .env. Restart `node server.js` and use Live call.\n");
      return;
    }
    console.log(`  ${ttsModel}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`);
  }
  console.error("\n  Could not create the agent. See the errors above, or set it up by hand: elevenlabs/takeover-agent.md\n");
  process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
