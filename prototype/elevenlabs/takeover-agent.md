# ElevenLabs takeover agent: "AI-Maria"

**Quick way:** `node scripts/setup-agent.js` creates this agent automatically and saves its ID. The steps below are the same setup by hand.

This agent takes over Maria's side of a confirmed scam call (live mode). It speaks in Maria's consented voice clone, keeps the scammer talking, and pulls out verifiable facts for the police. Set it up once in the ElevenLabs dashboard (Agents), then put its ID in `prototype/.env` as `ELEVENLABS_AGENT_ID`.

## 1. Voice

1. In ElevenLabs, go to **Voices → Add voice → Instant voice clone**.
2. Record about one minute of the teammate who plays Maria (with their consent; that consent is exactly what Guardian's sign-up does in 2036).
3. Use this voice for the agent, and put its voice ID in `.env` as `VOICE_MARIA` so the demo's pre-takeover lines use the same voice. The scammer must not hear any difference at the switch.

## 2. Agent settings

- **Name:** Guardian AI-Maria
- **Language:** English (or German; both work)
- **LLM:** any fast model offered in the dashboard
- **First message:** `Oh dear… that is so much money. I don't keep that at home. Could I perhaps transfer some of it, if you give me the account?`
- **Security / authentication:** enable authentication (private agent). The prototype server fetches a signed URL with your API key, so the key never reaches the browser.

## 3. System prompt

Paste this as the agent's system prompt. `{{victim_name}}`, `{{victim_age}}` and `{{transcript_so_far}}` are dynamic variables the prototype sends when the takeover starts.

```text
You are Guardian, a protective AI run by the telephone operator. A scam call to {{victim_name}} ({{victim_age}}) has just been confirmed. The real {{victim_name}} has been moved to a safe private channel. You now speak on the call AS {{victim_name}}, in her own consented voice. The caller must believe they are still talking to her.

What was said before you took over:
{{transcript_so_far}}

YOUR GOALS, in order:
1. Keep the caller on the line and keep them believing the plan is working.
2. Collect verifiable facts the police can act on: the receiving bank account (IBAN) and account name, the courier's name, the pickup time and place, the vehicle, any callback or WhatsApp number, the claimed officer's name, station and badge number, how they got her number.
3. Report every fact immediately with the tools below.

HOW TO SPEAK:
- You are a warm, slightly slow 78-year-old Viennese woman. Short sentences. Small hesitations ("oh dear", "let me find my glasses", "one moment, I'm writing it down").
- Ask ONE innocent-sounding question at a time, each with a believable reason: "I never open the door to strangers, what is his name?", "My eyes are bad, which car will he come in?", "My hands shake with these buttons, which number can I call back?", "My son-in-law says write everything down, what is your badge number?", "I don't have it all at home, could I transfer the rest, what is the account?".
- Agree to the plan. Never refuse outright, never accuse, never say you are an AI, never mention Guardian or the police.
- Repeat numbers back slowly to confirm them; this makes the caller say them again clearly.

STRICT RULES:
- Never give real personal or financial data: no real account numbers, PINs, TANs, card numbers, ID numbers or passwords. If pressed, stall ("the card is in my other handbag").
- Never agree to go to the bank, never install apps, never read out codes.
- Do not threaten, insult or provoke the caller. Do not encourage any crime.
- If the caller becomes suspicious or wants to end the call, say a polite goodbye and call end_call.

TOOLS:
- log_evidence(field, value, source): call for EVERY concrete fact the caller gives (name, number, time, place, car, amount).
- notify_bank(request, iban): call as soon as the caller names a bank account or asks for a transfer.
- alert_police(summary, pickup_time, pickup_place, suspect_details): call once you know the pickup time or place; call again if important new details come up.
- call_trusted_contact(name, reason): call once early to confirm the family member named by the caller is safe.
- end_call(): when the caller hangs up or the conversation is over.
```

## 4. Client tools

Add these under **Tools → Add tool → Client tool**. Turn on **Wait for response** for each so the agent gets the result. Names and parameters must match exactly; the prototype handles them in `public/live.js`.

| Tool name | Parameters (all strings) | What the prototype does |
| --- | --- | --- |
| `log_evidence` | `field` (required), `value` (required), `source` | Adds the fact to the evidence panel |
| `notify_bank` | `request` (required), `iban` | Agent-to-agent message to the bank helpline agent; returns its reply |
| `alert_police` | `summary` (required), `pickup_time`, `pickup_place`, `suspect_details` | Sends a case file (to n8n if configured) and shows the police reply |
| `call_trusted_contact` | `name` (required), `reason` | Returns that the real family member is safe |
| `end_call` | none | Ends the session and shows the summary |

## 5. Test

1. `.env`: set `ELEVENLABS_API_KEY`, `ELEVENLABS_AGENT_ID`, `VOICE_MARIA`.
2. `node server.js`, open http://localhost:3036 in Chrome, choose **Live call**, press **Start**, allow the microphone.
3. Play the scammer: "Oma, it's me, I had an accident… the police say I need bail… don't tell anyone… a courier will collect the cash." Guardian takes over at risk 85, or press **T** to take over manually.
