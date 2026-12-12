'use strict';
// The takeover call (script_triangle_2.md, part C and ending), one entry per line.
// who:   berger | maria | safe (Guardian to Maria only) | guardian (Guardian speaking as Maria) | sfx | card
// audio: flow-audio/NN.mp3 is played if it exists (NN = position in this list, 01, 02, ...). Without it, `dur` seconds.
// risk:  scam risk shown in the detector from this line on
// on:    parts of the system that light up; go: connections that carry signal; cut: connections that stop
// log:   lines for the dashboard (tool calls), in monospace
// tags:  manipulation tactics the detector has found so far
const CUES = [
  { who: 'sfx', text: 'Ring, ring. The call runs through the network first.', dur: 3,
    on: ['caller', 'core', 'phone'], go: ['call', 'media'], log: ['call: +43 512 99 87 61 → Maria Huber, 78 · landline'] },

  { who: 'berger', text: 'Mrs Huber? Inspector Berger, Innsbruck police. Your grandson Lukas caused an accident.', dur: 5,
    on: ['stt', 'detector'], go: ['fork', 'text'], risk: 12, tags: ['authority', 'shock'],
    log: ['stt: "Inspector Berger … police … accident"'] },

  { who: 'maria', text: '[worried] Lukas? Is he hurt?', dur: 2.5 },

  { who: 'berger', text: "He'll go to prison tonight unless we pay bail. Forty thousand. And tell nobody, not even your son.", dur: 6,
    on: ['policy'], go: ['score'], risk: 94, tags: ['authority', 'shock', 'urgency', 'money', 'isolation'],
    log: ['detector: risk 0.94 · authority urgency isolation money', 'policy: takeover ✔ (opt-in, threshold 0.9, family check failed)'] },

  { who: 'safe', text: "[calm] Maria, this is Guardian. This call is a scam. Lukas is fine, he's at work. Put the phone down. I'll keep him busy.", dur: 6,
    go: ['safe'], cut: ['media'], state: { phone: 'safe channel' }, log: ['safe channel → Maria only'] },

  { who: 'guardian', text: "[confused] Bail? Like hay? We haven't had hay since the cows, Inspector.", dur: 4.5,
    on: ['agent'], go: ['take', 'speak'], state: { agent: 'speaking as Maria' }, log: ['takeover: active, voice = Maria (consented)'] },

  { who: 'berger', text: 'No. Money. Cash. Do you have cash, or gold?', dur: 3 },

  { who: 'guardian', text: "Gold, yes! In the cupboard. Hold on, I'll count them. [long pause] …One. [pause] One… I've lost count. One.", dur: 7,
    log: ['stall: 0:47'] },

  { who: 'berger', text: '[sighs] Madam. Please. How many coins?', dur: 3 },

  { who: 'guardian', text: "Hard to say. Some are the chocolate ones, Mozartkugeln. They're in gold paper. Does the court take those?", dur: 5.5 },

  { who: 'berger', text: 'Only the real ones! My colleague will collect them. What is your address?', dur: 4,
    tags: ['authority', 'shock', 'urgency', 'money', 'isolation', 'pickup'] },

  { who: 'guardian', text: "Oh, you're the police, dear, you know my address. [laughs] But tell me, what time is your colleague coming? I need to put on my good cardigan.", dur: 7 },

  { who: 'berger', text: "Half past three. His name is Daniel. He'll have a black jacket.", dur: 4,
    on: ['evidence'], go: ['ev'], log: ['log_evidence(pickup 15:30, "Daniel", black jacket)'] },

  { who: 'guardian', text: "Daniel, half past three, black jacket. I've written it on the calendar with the big pen. And your badge number, Inspector? For my diary.", dur: 7,
    on: ['alert', 'police'], go: ['al'], state: { police: 'case opened · officers to 15:30' },
    log: ['alert_police(address, 15:30, description, recording) → case opened'] },

  { who: 'berger', text: '…Badge number four, four, seven, one—', dur: 3,
    on: ['notify', 'family'], go: ['nt'], state: { family: 'Anna informed' }, log: ['notify_trusted_contact(daughter) ✔'] },

  { who: 'guardian', text: 'Four, four, seven… slower, dear, my pen is old. Is that a four or a sad seven?', dur: 5,
    log: ['stall: 6:12'] },

  { who: 'sfx', text: 'Doorbell. Muffled: "Police! Hands where we can see them."', dur: 3.5,
    state: { police: 'suspect at the door 15:31' }, log: ['police: suspect at the door 15:31'] },

  { who: 'guardian', text: '[sweetly] Inspector? Your colleague Daniel is here. He\'s met my other visitors. The real ones.', dur: 5 },

  { who: 'berger', text: '… (click)', dur: 2.5,
    on: ['immunity'], go: ['imm'], cut: ['call', 'speak', 'fork', 'text'], state: { agent: 'call ended · held 11:40' },
    log: ['call ended · held 11:40', 'evidence → Bundeskriminalamt', 'script fingerprint shared with the network'] },

  { who: 'maria', text: "[laughs softly, to her daughter] I didn't even have to get up.", dur: 3.5 },

  { who: 'card', text: 'Maria lost nothing. The scammer lost an afternoon and a courier.', dur: 5 },
];
