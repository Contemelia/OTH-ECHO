# Guardian: proof of concept

A scam call to an older person is detected inside the phone network. Guardian quietly moves the victim to a private channel, and an AI continues the call **in her own consented voice**. The scammer doesn't notice the switch. While it stalls, the AI pulls out verifiable facts (mule IBAN, courier, pickup time, car, WhatsApp number, fake badge number), and Guardian's agents work in parallel:

- the **real grandson** is called and confirmed safe;
- the **bank's helpline agent** holds withdrawals and freezes the mule account (agent-to-agent);
- the **police cybercrime unit** gets a sealed case file and sends a unit to the cash pickup.

Architecture and feasibility: [`../docs/architecture.md`](../docs/architecture.md).

## Run it (2 minutes)

Needs [Node.js 18+](https://nodejs.org). No `npm install`; the server has no dependencies.

```powershell
cd prototype
copy .env.example .env      # optional: add ElevenLabs / n8n keys
node server.js
```

Open **http://localhost:3036** in **Chrome or Edge**.

| Key / button | What it does |
| --- | --- |
| **Start** or Space | Play the call |
| **Pause** | Pause and resume |
| **Take over now** or T | Manual safety net: jump straight to the takeover |
| **Reset** or R | Start over |
| Speed | 1.25× is a good pace for the pitch |
| **Preload voices** | Generates and caches all ElevenLabs voices before you present (only shown when a key is set) |

## Human voices and the talking agent (ElevenLabs, 3 commands)

Put your ElevenLabs API key in `prototype/.env` (`ELEVENLABS_API_KEY=...`), then:

```powershell
node scripts/pick-voices.js    # picks natural voices from the ElevenLabs library for each role
node scripts/prerender.js      # renders every line of the demo once (expressive v4/v3 voices with [crying], [sighs] …)
node scripts/setup-agent.js    # creates the AI-Maria takeover agent with its tools, saves its ID in .env
```

The demo then plays the pre-rendered MP3s from `public/audio/` (no waiting, works offline and on the hosted page), through a telephone filter so the call sounds like a real phone line. Guardian's private channel to Maria stays clean. For the strongest effect, clone the voice of the teammate playing Maria (ElevenLabs → Voices → Instant clone), put that ID in `VOICE_MARIA` and run `prerender.js` and `setup-agent.js` again.

## Automatic takeover

Guardian decides on its own. After every sentence from the caller, `detector.js` scores the tactics and checks the takeover policy shown under the risk score:

- scam risk 85 or higher,
- money or valuables demanded,
- pickup, secrecy or isolation pressure,
- the client opted in.

When all four are green it takes over at the next pause, with no button press. In the demo that happens right after the scammer says a courier will pick up the cash and she must tell no one. **Manual takeover** (T) is only a safety net.

## Two modes

**Demo: Maria's call** (use this for the pitch, about 38 seconds). Three voices only: the scammer, Maria (and AI-Maria, same voice), and Guardian. A step bar across the top shows where the story is: 1 Scam call → 2 Guardian detects it → 3 AI takes over → 4 AI collects evidence → 5 Police & bank alerted.

1. The scammer, using an AI clone of grandson Lukas's voice, cries that he crashed the car and needs €20,000 bail today. Maria panics.
2. He says a courier will pick up the cash and she must tell no one, not even the bank. All policy checks turn green and Guardian takes over by itself.
3. Guardian tells Maria privately: "It's a scam. Lukas is safe. I'll handle it."
4. AI-Maria, in Maria's voice, gets the courier's name (Marković), the time (five o'clock) and the car (grey Skoda), and offers to bake him a strudel.
5. After he hangs up, Guardian tells the police who, when and where, and tells the bank to block every transfer. Both confirm. Summary: police informed, transfers blocked, Maria safe.

All names and numbers are fictional. The script is original, written in the spirit of scam-baiting videos.

**Live call.** A teammate or a juror plays the scammer into the microphone.

- Phase 1: Chrome's speech recognition transcribes the call; `public/detector.js` scores the scam tactics live (English and German). At 85 Guardian takes over (or press T).
- Phase 2: with `ELEVENLABS_AGENT_ID` set, AI-Maria is an **ElevenLabs agent** in Maria's cloned voice that talks to the "scammer" and uses client tools (`log_evidence`, `notify_bank`, `alert_police`, `call_trusted_contact`, `end_call`). Without an agent, a built-in AI-Maria asks the elicitation questions with a browser voice, so live mode always works.

Scammer lines that trigger it reliably: *"Oma, it's me, I had an accident… the police say I need bail… don't tell anyone… a courier will collect the cash today."*

## Partner tools used

| Tool | Where | Setup |
| --- | --- | --- |
| **ElevenLabs** text to speech | Every voice in the demo; AI-Maria uses Maria's voice so the switch is inaudible | `ELEVENLABS_API_KEY`, voices in `.env` |
| **ElevenLabs** instant voice clone | Maria's consented voice (record the teammate playing her) | `VOICE_MARIA` |
| **ElevenLabs Agents** | AI-Maria takeover agent with client tools (live mode) | [`elevenlabs/takeover-agent.md`](elevenlabs/takeover-agent.md) |
| **n8n** | Routes each case file to the bank agent or the police intake and replies with their reference | Import [`n8n/guardian-case-workflow.json`](n8n/guardian-case-workflow.json), activate it, put the Production webhook URL in `N8N_WEBHOOK_URL` |

Without any keys the demo still runs: browser voices replace ElevenLabs and case files are saved to `prototype/cases/`.

Tick **"Yes, we used ElevenLabs"** in the submission form (separate prize).

## What's real and what's simulated

| Real in this prototype | Simulated (2036 pieces, see the architecture doc) |
| --- | --- |
| Live speech transcription and scam-tactic scoring (live mode) | The operator network forking the call audio and swapping the call leg |
| ElevenLabs voices, voice clone and the talking takeover agent | Network signals (spoofed caller ID, number reputation, deepfake score) |
| Evidence extraction from what the caller says (IBAN, numbers, times, names, cars) | Bank and police replies (n8n mock nodes stand in for their APIs) |
| Case files written to disk and sent through n8n; SHA-256 seal of the transcript | Calling the real grandson |

## Files

```
prototype/
├── server.js                  zero-dependency server: static files, TTS proxy + cache, agent signed URL, case files → n8n
├── public/
│   ├── index.html, styles.css the operations dashboard
│   ├── app.js                 player, UI, voices (ElevenLabs or browser fallback)
│   ├── scenario.js            the real conversation example (Maria's call)
│   ├── detector.js            live scam-tactic detector (EN/DE) + takeover policy
│   └── audio/                 pre-rendered ElevenLabs voices (created by scripts/prerender.js)
│   └── live.js                live mode: mic → detector → takeover → ElevenLabs agent or fallback
├── scripts/                   pick-voices.js, prerender.js, setup-agent.js (ElevenLabs setup)
├── elevenlabs/takeover-agent.md   agent prompt, voice and client tools (what setup-agent.js creates)
├── n8n/guardian-case-workflow.json importable case router (bank / police)
└── .env.example
```

## Pitch run-through (about 80 seconds of demo)

1. Before the pitch: `node server.js`, open the page, press **Preload voices**, set speed to 1.25×, full screen (F11).
2. "This is Maria, 78. Her phone rings." Press **Start**.
3. Let the grandson and the fake inspector talk. Point at the risk score climbing and the tactics lighting up.
4. At the takeover flash: "Maria is now on a private line with Guardian. The scammer is talking to an AI, in Maria's own voice."
5. Point at the right side while AI-Maria works: grandson verified safe, bank hold, mule IBAN frozen, police case with pickup time.
6. Summary screen: "€20,000 saved, a police unit at the door at five o'clock. In 2036 we'll find it unbelievable that a cloned voice could empty a grandmother's savings."
