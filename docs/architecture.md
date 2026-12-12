# Guardian: technical feasibility and architecture

**Idea in one line:** when a call is confirmed as a scam, the network quietly moves the client off the call, an AI agent carries on in the client's own (consented) voice, stalls the scammer, collects evidence and alerts the police.

This document answers the jury's "could this really work?" questions. It has four parts: the 2036 architecture, what exists today, how today's proof of concept maps onto it, and the open risks.

---

## 1. Where Guardian lives: in the network, not on the phone

A phone app can only see its own phone. Guardian has to sit **inside the telecom operator's network**, where every call passes through, so that:

- it protects landlines and old phones, which most targeted older people use;
- it can swap who is on the call mid-conversation, without the scammer noticing;
- one caught scam teaches the whole network.

WorldDirect already builds this layer: **CCS (Cloud Communication Service)** is an open-source, Kubernetes-based cloud phone system with an API, run for A1, and **A1 HCS** has 80,000+ lines. Guardian is a service plugged into that call path.

## 2. The 2036 architecture

```mermaid
flowchart LR
    S[Scammer's phone] -->|call| N[Operator call core<br/>e.g. A1 / CCS]
    N -->|normal media| C[Client's phone<br/>Maria, 78]
    N -. copy of audio .-> G

    subgraph G[Guardian service in the network]
        direction TB
        SIG[Signals<br/>caller-ID check, number reputation,<br/>known scam fingerprints]
        STT[Live speech to text]
        DET[Scam detector<br/>risk score + tactics:<br/>urgency, authority, isolation]
        POL[Policy engine<br/>client's consent, thresholds,<br/>trusted contacts]
        AG[Takeover agent<br/>client's consented voice<br/>+ persona and memory]
        EV[Evidence store<br/>encrypted, tamper-evident]
        SIG --> DET
        STT --> DET --> POL
        POL -->|takeover| AG
        AG --> EV
    end

    POL -->|safe-channel message| C
    AG -->|takes over the call| N
    EV -->|case file| P[Police<br/>Bundeskriminalamt]
    POL -->|alert| T[Trusted contact<br/>daughter]
    EV -->|anonymous script fingerprint| NET[Network-wide<br/>scam immunity]
    NET --> SIG
```

### What happens during one call

```mermaid
sequenceDiagram
    participant S as Scammer
    participant N as Network + Guardian
    participant M as Maria
    participant A as Takeover agent
    participant P as Police

    S->>N: Call to Maria
    N->>M: Rings normally
    Note over N: Audio copy analysed live:<br/>"police", "your grandson", "don't tell anyone"
    N->>N: Risk score passes threshold
    N->>M: Moves Maria to a safe channel:<br/>"This is a scam. You're safe. Guardian has it."
    N->>A: Agent takes over Maria's side, in her voice
    S->>A: "Bring the cash, a colleague will collect it"
    A->>S: Stalls, agrees to a pickup, asks time and place
    A->>P: alert_police(evidence, pickup time, address)
    P-->>N: Case opened, officers sent
    A->>S: Keeps the call going until it ends
```

### Components

| Component | What it does | How it works |
|---|---|---|
| **Call insertion** | Gets a copy of the audio and can swap the client's leg of the call | The operator's call server acts as a middleman between the two phones. It forks the audio to Guardian and can reroute either side mid-call. This is standard telephony (SIP), as used for call recording and transfer today. |
| **Signals** | Context before a word is spoken | Was the caller ID spoofed? Is the number new or flagged? Does the start of the call match a known scam script? |
| **Live speech to text** | Transcript within a fraction of a second | Streaming speech recognition, as ElevenLabs Scribe or on-device models already do |
| **Scam detector** | Risk score plus the tactics being used | A language model looks for the scam pattern: authority claim, urgency, isolation ("don't tell anyone"), request for money or valuables |
| **Policy engine** | Decides whether to act | Takes over only above a high confidence threshold, only for clients who opted in, and only where the client's settings allow it |
| **Takeover agent** | Continues the call as the client | Voice agent using the client's voice, recorded with consent at sign-up, plus a persona: name, age, how they speak, safe facts to share. Goal: stall, agree to a pickup, learn time and place. Never gives real data. |
| **Agent tools** | Actions during the call | `alert_police`, `notify_trusted_contact`, `log_evidence`, `give_decoy_details` |
| **Evidence store** | Usable case file | Recording, transcript, caller number, requested pickup, all timestamped and tamper-evident |
| **Network immunity** | One scam protects everyone | Anonymous fingerprint of the script and numbers, shared so the next call is flagged sooner |

## 3. Feasibility: what exists in 2026, and what is missing

| Building block | Exists today? | Evidence | Gap to 2036 |
|---|---|---|---|
| Live scam detection on calls | **Yes** | Google's Scam Detection flags scam speech patterns live with on-device Gemini (Pixel, several countries including Germany) | Move it from one phone into the network, for every phone |
| Detecting spoofed callers | **Yes, partly** | Google fake-call detection (2026) checks the calling device; Austria's TKG 2021 obliges operators to act against caller-ID spoofing | Shared, verified caller identity across networks |
| Voice clone of the client | **Yes** | ElevenLabs instant voice cloning from a short sample | Consent and safe storage rules |
| Real-time voice agent on a phone line | **Yes** | ElevenLabs Agents connect to phone networks via SIP trunking, with tool calls and webhooks; community tests report about 0.5–0.8 s response time | Lower latency so the scammer never hears a pause |
| Swapping who is on a call | **Yes** | Standard call-server feature (transfer, call recording forks) in platforms like CCS | None technically |
| AI decoy that talks to scammers | **Yes, as a stunt** | O2's "dAIsy" (2024) wastes scammers' time with an AI grandmother | Guardian does it inside a real attack, in the victim's own voice, and ends with police |
| Automatic police case files | **No** | Reports are filed manually today | A police intake interface for operators |
| Legal basis for the takeover | **No** | The EU AI Act (Art. 50) requires deepfakes to be disclosed, except where use is **authorised by law** to detect or prevent crime. Austria's TKG protects the secrecy of call content. | A national law authorising operators to do this with safeguards, like the rules for emergency calls |

**Conclusion:** every technical piece exists in 2026. What's missing is putting them in the network, connecting them to the police, and the law that allows it. That is why it is a 2036 vision and not a 2026 product.

## 4. Today's proof of concept, mapped to the architecture

| 2036 component | Proof of concept today |
|---|---|
| Operator call core | Laptop mic and speakers stand in for the phone call |
| Live speech to text | ElevenLabs Scribe, real-time |
| Scam detector | LLM prompt on the rolling transcript: risk score and tactic tags |
| Policy engine | Simple threshold, plus a manual override key as a safety net |
| Takeover agent | ElevenLabs agent with an instant voice clone of the teammate playing Maria |
| `alert_police` tool | Agent tool call that updates the dashboard |
| Police, trusted contact | Panels on the dashboard (mocked) |
| Network immunity | Not built; pitch only |

## 5. Risks and how the design handles them

| Risk | Answer |
|---|---|
| **False alarm:** it takes over a real call from the grandson | Two steps before takeover: a high risk score **and** a check only family can pass (a family memory question or a secret token on family phones). The client can take the call back with one tap. |
| **The scammer notices a pause** | The audio copy is analysed in parallel, so the agent is ready before the switch. The switch happens at a natural pause in the conversation. |
| **The scammer tests the "grandmother"** | The agent has the client's persona and a memory of what was said so far; it improvises instead of following a script. If the scammer hangs up, the evidence and fingerprint are still captured. |
| **Misuse of the voice clone** | The voice is recorded by the client with consent, stored in the operator network, and can only be used on that client's own line during a confirmed scam. |
| **Privacy** | Opt-in only. Audio is analysed in the network and deleted unless the call is confirmed as a scam. Only confirmed scam calls become evidence. |
| **Legality** | Needs a law authorising operators to do this, as the EU AI Act's crime-prevention exception anticipates. Part of the 2036 roadmap. |

## 6. Road from 2026 to 2036 (illustrative)

1. **2027:** opt-in app pilot. Detection, alerts to a trusted contact, a pause on bank transfers right after a flagged call.
2. **2029:** network-level detection with an operator such as A1, for landlines too.
3. **2032:** legal framework and a police intake interface; first takeover pilots with police.
4. **2036:** on by default for vulnerable clients; network-wide scam immunity across operators.

## Sources

- WorldDirect CCS: https://www.world-direct.at/produkte/telekommunikation/ccs
- WorldDirect references (A1 HCS, 80,000+ lines): https://www.world-direct.at/referenzen
- Google Scam Detection: https://blog.google/security/new-ai-powered-scam-detection-features/
- Google fake-call detection (2026): https://www.bleepingcomputer.com/news/security/google-adds-android-protection-against-ai-deepfake-scam-calls/amp/
- ElevenLabs SIP trunking: https://elevenlabs.io/agents/integrations/sip-trunking
- Latency report (community, anecdotal): https://dev.to/moisi_trungu_31647b7ac300/voice-agent-tech-stack-comparison-local-vs-cloud-with-shared-booking-backend-lll
- EU AI Act Article 50: https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-50
- TKG 2021 (Austria): https://www.jusline.at/gesetz/tkg_2021
- O2 dAIsy: https://www.npr.org/2024/12/10/nx-s1-5220362/daisy-ai-granny-o2-fraud-spam-prevention
- OeNB fraud figures 2025 (via ORF): https://orf.at/stories/3439704/
