'use strict';
// The call you can hear, with its words popping up while they are spoken. The sound and the exact time of every word are in voices.js, written by cut_voices.py.
// first = the scammer's first line when she picks up in the first triangle; whole = the whole call, 1.6 times as fast, on the slide where Guardian steps in. On every other slide it is silent.
const CALL = (() => {
  const WHO = { scammer: "Scammer, with Lukas's cloned voice", maria: 'Maria', guardian: 'Guardian, only Maria hears this', ai: "Guardian, in Maria's voice" };
  let ctx = null, box = null, on = null, source = null, gain = null, start = 0, shown = '', places = null; const sounds = {};
  async function ready(frame) {
    if (typeof VOICES === 'undefined') return;
    box = document.createElement('div'); box.id = 'say'; frame.appendChild(box); ctx = new AudioContext();
    await Promise.all(Object.entries(VOICES).map(async ([name, v]) => {
      const raw = atob(v.sound), b = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) b[i] = raw.charCodeAt(i);
      const sound = await ctx.decodeAudioData(b.buffer), d = sound.getChannelData(0), step = Math.round(sound.sampleRate / 50), level = [];
      for (let i = 0; i < d.length; i += step) { let s = 0; const n = Math.min(d.length, i + step); for (let j = i; j < n; j++) s += d[j] * d[j]; level.push(Math.min(1, 4 * Math.sqrt(s / (n - i)))); }
      sounds[name] = { sound, level, lines: v.lines };
    }));
  }
  // from, to: the story time in which the call may be heard; zero: the story time at which the sound begins; entry: where a jump to this slide starts
  const plan = () => [
    { name: 'first', from: START_OF.scene1 + 2.7, to: END_OF.scene1 + 0.02, zero: START_OF.scene1 + 2.95, entry: START_OF.scene1 + 2.3 },
    { name: 'whole', from: START_OF.pickup + 0.001, to: END_OF.guard + 0.02, zero: START_OF.pickup + PICK_UP, entry: START_OF.pickup + 0.001 },
  ];
  const time = () => ctx.currentTime - start;
  function begin(p, offset) {
    end(); on = { ...p, ...sounds[p.name] }; shown = ''; box.className = p.name; box.innerHTML = ''; start = ctx.currentTime - offset;
    gain = ctx.createGain(); gain.connect(ctx.destination); source = ctx.createBufferSource(); source.buffer = on.sound; source.connect(gain); source.start(Math.max(ctx.currentTime, start), Math.max(0, offset));
  }
  function end() { if (!on) return; const g = gain, s = source; g.gain.setTargetAtTime(0, ctx.currentTime, 0.04); setTimeout(() => { s.stop(); g.disconnect(); }, 250); on = null; box.className = 'off'; }
  function follow(t) {
    if (!ctx || !box) return; places = places || plan(); const p = places.find(p => t >= p.from && t <= p.to);
    if ((p && p.name) !== (on && on.name)) { end(); if (p && ctx.state === 'running') begin(p, t - p.zero); }
    if (on) show(time());
  }
  function show(now) {
    const l = [...on.lines].reverse().find(l => now >= l.begin); if (!l) return; const n = on.lines.indexOf(l), part = Math.max(0, l.parts.filter(p => now >= p[0][1] - 0.02).length - 1), key = n + '/' + part;
    if (now > l.end + (n === on.lines.length - 1 ? 1 : 0.4)) { if (shown) { shown = ''; box.innerHTML = ''; } return; }
    if (key !== shown) { const same = shown.startsWith(n + '/'); shown = key; box.innerHTML = `<div class="bubble ${l.who}${same ? ' same' : ''}"><b class="who"></b><div class="edge"><p></p></div><i class="tail"></i></div>`; box.querySelector('.who').textContent = WHO[l.who]; const p = box.querySelector('p');
      l.parts[part].forEach(([word, at, important]) => { const s = document.createElement('span'); s.textContent = word; s.dataset.at = at; if (important) s.className = 'key'; p.append(s, ' '); }); }
    box.querySelectorAll('span:not(.on)').forEach(s => { if (now >= +s.dataset.at - 0.02) s.classList.add('on'); });
  }
  return {
    ready, follow, again: end, wake: () => { if (ctx && ctx.state !== 'running') ctx.resume(); },
    story: () => on ? on.zero + time() : null,                              // the pictures follow the sound, so they cannot drift apart
    entry: stop => { if (!ctx || !sounds.whole) return null; places = places || plan(); const p = places.find(p => Math.abs(p.to - 0.02 - stop) < 1e-6); return p ? p.entry : null; },
    // a second key press while the scammer still talks: straight to Guardian's first words
    skip: () => { if (!on || on.name !== 'whole') return false; const p = on, l = p.lines.find(l => l.who === 'guardian'); if (time() >= l.begin) return false; begin(places.find(q => q.name === 'whole'), l.begin - 0.05); return true; },
    speaks: () => { if (!on) return 0; const now = time(), l = on.lines.find(l => now >= l.begin && now <= l.end); return l && (l.who === 'guardian' || l.who === 'ai') ? on.level[Math.floor(now * 50)] || 0 : 0; },
    state: () => ({ place: on && on.name, time: on ? time() : 0, sound: ctx && ctx.state, length: on ? on.sound.duration : 0, lines: on ? on.lines : [] }),
  };
})();
