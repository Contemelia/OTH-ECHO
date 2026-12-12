'use strict';
// The call you can hear: the voices of the prototype, the words popping up while they are spoken, and what the network finds at every moment.
// The sound is inside voices.js, which one_file.py writes from ../prototype/public/audio. The texts are the ones of ../prototype/public/scenario.js.
const CALL = (() => {
  // find: which point of the network lights up, and at which word (the number of the word in the line, counted from 0)
  const TALK = [
    { id: 'l03', who: 'scammer', text: "Oma, it's Lukas! | I crashed the car. | I need twenty thousand | euros bail, today!", find: { 2: 'Family', 4: 'Emergency', 9: 'Money', 13: 'Urgency' }, mark: [10] },
    { id: 'l06', who: 'maria', text: 'Oh God, Lukas! | What do I do?' },
    { id: 'l07', who: 'scammer', text: "A courier picks up the cash. | Don't tell anyone, | not even the bank!", find: { 1: 'Courier', 7: 'Secrecy' } },
    { id: 'l10', who: 'guardian', text: "Maria, this is Guardian. | It's a scam. | Lukas is safe. | I'll handle it.", find: { 6: 'Scam', 9: 'Warns the family', 11: 'Takes over the call' }, wait: 0.35 },
    { id: 'l15', who: 'ai', text: "Oh dear, twenty thousand\u2026 | What's the courier's name, | so I know when | to open the door?", wait: 0.3 },
    { id: 'l16', who: 'scammer', text: 'Markovi\u0107. | He comes at five.', find: { 0: 'Saves the evidence' }, mark: [4] },
    { id: 'l18', who: 'ai', text: "Five o'clock. | And how will I know him?" },
    { id: 'l19', who: 'scammer', text: 'A grey Skoda car. | Just have the cash ready!', mark: [1, 2] },
    { id: 'l21', who: 'ai', text: "Ready, dear. | I'll even bake him | a strudel.", mark: [7] },
    { id: 'l28', who: 'guardian', text: "Maria, you're safe. | I've informed the police, | your bank | and the cybercrime unit. | With this evidence\u2026 | they'll catch them.", find: { 6: 'Alerts the police' }, mark: [2, 8, 11], wait: 0.35 },
  ];
  const WHO = { scammer: "Scammer, with Lukas's cloned voice", maria: 'Maria', guardian: 'Guardian, only Maria hears this', ai: "Guardian, in Maria's voice" };
  const clamp01 = v => Math.min(1, Math.max(0, v));
  let ctx = null, box = null, place = null, start = 0, shown = '', gain = null, sounds = [];

  // when is each word spoken: the pauses are measured in the sound, the words share the spoken time by their length
  function measure(line, sound) {
    const d = sound.getChannelData(0), step = Math.round(sound.sampleRate * 0.02), level = [];
    for (let i = 0; i < d.length; i += step) { let s = 0, n = Math.min(d.length, i + step); for (let j = i; j < n; j++) s += d[j] * d[j]; level.push(Math.sqrt(s / (n - i))); }
    const top = Math.max(...level), on = level.map(v => v > 0.07 * top ? 1 : 0), all = on.reduce((a, b) => a + b, 0);
    const parts = line.text.split('|').map(p => p.trim().split(' ')), words = parts.flat(), weight = words.map(w => w.replace(/[^\p{L}]/gu, '').length + 1.6), sum = weight.reduce((a, b) => a + b, 0);
    let q = 0, i = 0, heard = 0; const at = words.map((w, n) => { const goal = q / sum * all; while (i < on.length - 1 && (heard < goal || !on[i])) { heard += on[i]; i++; } q += weight[n]; return i * 0.02; });
    let peak = 0; for (let j = 0; j < d.length; j++) peak = Math.max(peak, Math.abs(d[j]));
    return { level: level.map(v => v / top), at, parts, loud: 0.74 / peak };      // every voice equally loud, none distorted
  }
  async function ready(frame) {
    if (typeof VOICES === 'undefined') return;
    box = document.createElement('div'); box.id = 'say'; frame.appendChild(box); ctx = new AudioContext();
    await Promise.all(TALK.map(async l => { const raw = atob(VOICES[l.id]), b = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) b[i] = raw.charCodeAt(i); l.sound = await ctx.decodeAudioData(b.buffer); Object.assign(l, measure(l, l.sound)); }));
  }
  // a place in the story with its part of the call
  const PLACES = () => [
    { name: 'without', from: START_OF.scene1 + 2.8, to: END_OF.scene1 + 0.02, lines: TALK.slice(0, 3) },
    { name: 'with', from: END_OF.guard - 0.5, to: END_OF.guard + 0.02, lines: TALK.slice(3) },
    { name: 'mind', from: END_OF.mind - 0.15, to: Infinity, lines: TALK },
  ];
  let places = null;
  function plan(lines) { let t = 0.15; const out = lines.map((l, i) => { t += i ? (l.wait || 0.12) : 0; const o = { ...l, begin: t }; t += l.sound.duration; return { ...o, end: t }; }); return out; }
  function begin(p) {
    place = { ...p, lines: plan(p.lines) }; start = ctx.currentTime; shown = ''; gain = ctx.createGain(); gain.connect(ctx.destination); box.className = p.name; box.innerHTML = '';
    sounds = place.lines.map(l => { const s = ctx.createBufferSource(), v = ctx.createGain(); s.buffer = l.sound; v.gain.value = l.loud; s.connect(v); let out = v;      // the call sounds like a telephone, Guardian's private words to Maria stay clear
      if (l.who !== 'guardian') { const hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 320; lp.type = 'lowpass'; lp.frequency.value = 3600; v.connect(hp); hp.connect(lp); out = lp; }
      out.connect(gain); s.start(start + l.begin); return s; });
  }
  function end() { if (!place) return; const g = gain, s = sounds; g.gain.setTargetAtTime(0, ctx.currentTime, 0.07); setTimeout(() => { s.forEach(x => { try { x.stop(); } catch (e) { /* not started yet */ } }); g.disconnect(); }, 400); box.className = 'off'; place = null; sounds = []; }
  function follow(t) {
    if (!ctx || !box) return; places = places || PLACES(); const p = places.find(p => t >= p.from && t <= p.to);
    if ((p && p.name) !== (place && place.name)) { end(); if (p && ctx.state === 'running') begin(p); }
    if (place) show(ctx.currentTime - start);
  }
  function show(time) {
    const l = [...place.lines].reverse().find(l => time >= l.begin - 0.02); if (!l) return; let n = 0, part = 0, first = 0;
    for (let i = 0; i < l.parts.length; i++) { if (time - l.begin >= l.at[n] - 0.03) { part = i; first = n; } n += l.parts[i].length; }
    const key = l.id + part, last = l === place.lines[place.lines.length - 1]; if (time > l.end + (last ? 1.2 : 0.5)) { if (shown) { shown = ''; box.innerHTML = ''; } return; }
    if (key !== shown) { const same = shown.startsWith(l.id); shown = key; box.innerHTML = `<div class="bubble ${l.who}${same ? ' same' : ''}"><b class="who"></b><div class="edge"><p></p></div><i class="tail"></i></div>`; box.querySelector('.who').textContent = WHO[l.who]; const p = box.querySelector('p');
      l.parts[part].forEach((w, i) => { const s = document.createElement('span'), q = first + i; s.textContent = w; s.dataset.at = l.at[q]; if ((l.find && l.find[q]) || (l.mark || []).includes(q)) s.className = 'key'; p.append(s, ' '); }); }
    box.querySelectorAll('span:not(.on)').forEach(s => { if (time - l.begin >= +s.dataset.at - 0.03) s.classList.add('on'); });
  }
  // what the network has found so far, for mind.js
  function heard() {
    if (!place || place.name !== 'mind') return null; const time = ctx.currentTime - start, at = {}, l = [...place.lines].reverse().find(l => time >= l.begin), speaks = l && time < l.end;
    place.lines.forEach(l => Object.entries(l.find || {}).forEach(([i, name]) => { at[name] = l.begin + l.at[i] + 0.12; }));
    return { time, at, who: l ? l.who : 'scammer', level: speaks ? clamp01(l.level[Math.floor((time - l.begin) / 0.02)] || 0) : 0 };
  }
  return { ready, follow, heard, wake: () => { if (ctx && ctx.state !== 'running') ctx.resume(); }, again: end, state: () => ({ place: place && place.name, time: place ? ctx.currentTime - start : 0, sound: ctx && ctx.state, length: place ? place.lines[place.lines.length - 1].end : 0 }), TALK };
})();
