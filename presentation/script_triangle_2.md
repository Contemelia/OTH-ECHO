# Triangle 2: the same call, paused, and then Guardian takes over

The tone is a scam-baiter's: the scammer thinks he's winning, while the "grandmother" wastes his time, gets him to give away everything, and walks him into the police. This is our own script in that genre; it doesn't copy any channel's videos or catchphrases. All names are made up.

**Cast (ElevenLabs)**

| Who | Voice | Notes |
|---|---|---|
| **"Inspector Berger"** (scammer) | Same voice as in triangle 1 | He gets more and more tired as the call goes on |
| **Guardian-as-Maria** | Instant voice clone of the teammate who plays Maria. For the pre-voiced version, use the same voice as triangle 1. | Sweet, slow, never in a hurry. Eleven v3 audio tags like `[laughs]`, `[sighs]`, `[whispers]`, `[confused]` are written in. |
| **Guardian (safe channel)** | Calm neutral voice, quieter | Only Maria hears it |
| **Real Maria** | Same as triangle 1 | Two lines |

On-screen text in `monospace` is the dashboard: the tool calls from `docs/architecture.md`.

---

## Part A: inside the triangle (pre-rendered, about 3 seconds)

| Time (s) | Picture | Sound |
|---|---|---|
| 0.0–2.6 | Exactly the same ring as triangle 1 | Ring, ring |
| 2.8 | **Freeze.** Her finger stops just before the green button, which glows. | Ring cuts out |

## Part B: the speaker, during the freeze (about 12 seconds)

> "Same call. Same Maria. Same Tuesday afternoon. But this is 2036, and the call doesn't go straight to her any more. It goes through the network first, and the network has been listening for exactly this."

*(Press the key. The demo starts.)*

## Part C: the takeover (live demo or pre-voiced; about 60 seconds for the pitch)

| # | Who | Line | Dashboard |
|---|---|---|---|
| 1 | Berger | "Mrs Huber? Inspector Berger, Innsbruck police. Your grandson Lukas caused an accident." | Risk 12 % |
| 2 | Maria (real) | [worried] "Lukas? Is he hurt?" | |
| 3 | Berger | "He'll go to prison tonight unless we pay bail. Forty thousand. And tell nobody, not even your son." | Risk 94 %. Tags: `authority` `urgency` `isolation` `money` |
| 4 | Guardian → Maria only | [calm] "Maria, this is Guardian. This call is a scam. Lukas is fine, he's at work. Put the phone down. I'll keep him busy." | `policy: takeover ✔ (opt-in, threshold 0.9, family check failed)` |
| 5 | Guardian-as-Maria | [confused] "Bail? Like hay? We haven't had hay since the cows, Inspector." | `takeover: active, voice = Maria (consented)` |
| 6 | Berger | "No. Money. Cash. Do you have cash, or gold?" | |
| 7 | Guardian-as-Maria | "Gold, yes! In the cupboard. Hold on, I'll count them." [long pause, a kettle whistles] "…One." [pause] "One… I've lost count. One." | `stall: 0:47` |
| 8 | Berger | [sighs] "Madam. Please. How many coins?" | |
| 9 | Guardian-as-Maria | "Hard to say. Some are the chocolate ones, Mozartkugeln. They're in gold paper. Does the court take those?" | |
| 10 | Berger | "Only the real ones! My colleague will collect them. What is your address?" | |
| 11 | Guardian-as-Maria | "Oh, you're the police, dear, you know my address." [laughs] "But tell me, what time is your colleague coming? I need to put on my good cardigan." | |
| 12 | Berger | "Half past three. His name is Daniel. He'll have a black jacket." | `log_evidence(pickup 15:30, "Daniel", black jacket)` |
| 13 | Guardian-as-Maria | "Daniel, half past three, black jacket. I've written it on the calendar with the big pen. And your badge number, Inspector? For my diary." | `alert_police(address, 15:30, description, recording) → case opened` |
| 14 | Berger | "…Badge number four, four, seven, one—" | `notify_trusted_contact(daughter) ✔` |
| 15 | Guardian-as-Maria | "Four, four, seven… slower, dear, my pen is old. Is that a four or a sad seven?" | `stall: 6:12` |

**Ending (over a black screen with the dashboard, about 8 seconds)**

| Who | Line | Dashboard |
|---|---|---|
| *(SFX)* | Doorbell. Muffled: "Police! Hands where we can see them." | `police: suspect at the door 15:31` |
| Guardian-as-Maria | [sweetly] "Inspector? Your colleague Daniel is here. He's met my other visitors. The real ones." | |
| Berger | "…" *(click)* | `call ended. Held 11:40. Evidence sent to the Bundeskriminalamt. Script fingerprint shared with the network.` |
| Maria (real) | [laughs softly, to her daughter on the other phone] "I didn't even have to get up." | |

**Last card:** Maria lost nothing. The scammer lost an afternoon and a courier.

---

## Longer bits, for the live demo if the scammer (a teammate) improvises

Guardian-as-Maria uses these to keep him talking. The agent's prompt can take them as examples of tone, not as a fixed script.

- "Lukas? I have three grandsons called Lukas. Is it the tall one? They're all tall. Is it the one who still owes me for the moped?"
- "Can you hold, dear? My budgie wants out." *(two seconds of hold music, the Radetzky March, then:)* "Sorry, he bites."
- "Bitcoin? No, dear, I only have apple strudel. Shall I send a piece with the money?"
- "You sound thin, Inspector. Are you eating properly? The police in my day were much rounder."
- "My hearing aid whistles when people lie. [pause] Oh, it's whistling now. Never mind, keep going."
- "Should I go to the bank? I'll take the bus. It comes on Thursdays."
- If he gets angry: [hurt] "There's no need to shout. My late husband never shouted, and he was in customs."

## Rules for the agent (put these in its prompt as well)

1. Never say a real name, real address, real bank, IBAN, PIN or date of birth. If asked, stall or invent obviously fake details.
2. Always get the pickup **time, place, the collector's description, and any account or number**, then call `alert_police`.
3. Stay polite, slow and a little confused; never insult him, and never reveal that the police are coming.
4. If the caller passes the family check (the memory question), hand the call straight back to Maria.

## ElevenLabs notes

- Use **Eleven v3** for the pre-voiced lines; the bracket tags (`[sighs]`, `[laughs]`, `[whispers]`, `[confused]`) work there. Remove them for the Agent's live voice if they're read out loud.
- For the live agent: an ElevenLabs Agent with the Maria voice clone, the rules above as its system prompt, and the tools `alert_police`, `log_evidence` and `notify_trusted_contact` as client tools that update the dashboard.
- Sound effects (ring, kettle, doorbell, muffled "Police!") can come from ElevenLabs Sound Effects.
