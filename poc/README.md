# Guardian proof of concept

A scam call is detected live. The network moves Maria to a safe channel, and an **ElevenLabs agent takes over the call in her voice**, stalls the scammer, finds out when the courier comes, and alerts the police through **n8n**.

How it maps to the full 2036 system: see [../docs/architecture.md](../docs/architecture.md), part 4.

## Teammates: run the shared demo (2 minutes)

The agent and voices already exist on Marshall's ElevenLabs account. You only need the shared settings file.

1. `git pull` on `development`.
2. Get `guardian-team.env` from Marshall (sent privately, never committed) and save it as `.env` in the repo root.
3. `node poc/server.mjs`, then open http://localhost:5173 in Chrome.

Do not run `setup-agent.mjs` unless you mean to change the shared agent.

## Run it from scratch on your own account (5 minutes)

Needs Node 18 or newer. No `npm install`.

```bash
cd poc
cp .env.example .env        # then put the ElevenLabs key into .env
node setup-agent.mjs        # picks voices, creates the agent and its tools, writes the ids into .env
node server.mjs             # open http://localhost:5173 in Chrome
```

Optional, in `.env`:

- `MARIA_SAMPLE=samples/maria.mp3`: 1 to 2 minutes of the teammate who plays Maria, **with their consent**. `setup-agent.mjs` clones the voice, so the takeover really sounds like her. Delete `MARIA_VOICE_ID` first if one is already set.
- `N8N_WEBHOOK_URL`: import `n8n/guardian-police-alert.json` into n8n, activate it, and paste its production webhook URL. Add a Telegram, Gmail or Slack node after "Build police case" to make a real phone buzz on stage.
- `ANTHROPIC_API_KEY`: adds Claude's judgement to the built-in detector.
- `PRODUCT_NAME`: the name shown on the dashboard.

Run `node setup-agent.mjs` again after changing the prompt (`agent-prompt.mjs`) or the voice.

## The demo

| Step | What happens | What you do |
|---|---|---|
| 1 | **Start scam call** (or Space). A fake police officer calls Maria, both in ElevenLabs voices | Nothing, let it play (about 50 s) |
| 2 | The transcript highlights the tactics; the X-ray fills up: authority, shock, urgency, money, courier, secrecy | Point at the X-ray |
| 3 | On "tell nobody", risk hits 100: **takeover**. Maria is moved to a safe channel | Allow the microphone when Chrome asks |
| 4 | The agent answers in Maria's voice: "The receiver slipped out of my hand…" | **A teammate now speaks as the scammer** into the mic: insists on the cash, names a pickup time and place |
| 5 | The agent stalls, agrees, and calls `alert_police`: case number, pickup time, "police waiting" on the dashboard (and n8n) | Reveal: "Maria left the call a minute ago" |

Keys: **Space** start · **T** take over now (safety net) · **R** reset. **Live mic** replaces step 1: speak as the caller yourself (Chrome or Edge).

Tips for the scammer in step 4: "Mrs Gruber, the bail is forty thousand euros", "My colleague Mr Berger will come to your door at three o'clock", "The code word is Edelweiss". The agent asks for these details if you don't give them.

## Files

| File | What it does |
|---|---|
| `server.mjs` | Serves the page; keeps the keys on the server; text to speech with cache; signed URL for the agent; forwards alerts to n8n |
| `setup-agent.mjs` | Voices (or voice clone), the two client tools `alert_police` and `notify_family`, the takeover agent |
| `agent-prompt.mjs` | Who Maria is and how the agent stalls. Edit and rerun setup |
| `public/scenario.js` | The scripted first part of the call |
| `public/detector.js` | The scam detector: tactics, weights, takeover threshold |
| `public/app.js` | Dashboard, takeover, agent session, tool handlers |
| `n8n/guardian-police-alert.json` | n8n workflow: webhook → police case → reply with case number |

## Known limits (fine for a proof of concept)

- The "call" runs on the laptop's mic and speakers, not a phone line. In 2036 it runs in the operator network (see the architecture doc).
- The built-in detector uses phrase patterns; it is tuned to this script. With a Claude key the judgement is model-based.
- `.env` (here or in the repo root, where `elevenlabs onboard` puts it) holds the keys and is ignored by git. Never commit it.
