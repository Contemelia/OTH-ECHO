'use strict';
// The call you can hear, with its words popping up while they are spoken. The sound and the exact time of every word are in voices.js, written by cut_voices.py.
// first = the scammer when she picks up in the first triangle; step = she picks up in the second triangle and Guardian steps in; chart = the call next to the flowchart. On every other slide it is silent.
const CALL = (() => {
  const WHO = { scammer: "Scammer, with Lukas's cloned voice", maria: 'Maria', guardian: 'Guardian, only Maria hears this', ai: "Guardian, in Maria's voice" };
  const SHORT = { scammer: 'Scammer', maria: 'Maria', guardian: 'Guardian to Maria', ai: 'Guardian as Maria' };
  let master = null, quiet = false, ctx = null, box = null, on = null, source = null, gain = null, start = 0, shown = {}, places = null; const sounds = {};
  async function ready(frame) {
    if (typeof VOICES === 'undefined') return;
    box = document.createElement('div'); box.id = 'say'; frame.appendChild(box); ctx = new AudioContext(); master = ctx.createGain(); master.connect(ctx.destination);
    await Promise.all(Object.entries(VOICES).map(async ([name, v]) => {
      const raw = atob(v.sound), b = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) b[i] = raw.charCodeAt(i);
      const sound = await ctx.decodeAudioData(b.buffer), d = sound.getChannelData(0), step = Math.round(sound.sampleRate / 50), level = [];
      for (let i = 0; i < d.length; i += step) { let s = 0; const n = Math.min(d.length, i + step); for (let j = i; j < n; j++) s += d[j] * d[j]; level.push(Math.min(1, 4 * Math.sqrt(s / (n - i)))); }
      sounds[name] = { sound, level, lines: v.lines };
    }));
    // every bubble is drawn once while the page loads, almost invisible, so the first real one appears without a stall
    box.style.transition = 'none'; box.style.opacity = 0.01; box.innerHTML = Object.keys(WHO).map(who => `<div class="bubble ${who}"><b class="who">${WHO[who]}</b><div class="edge"><p><span class="on">Oma, it's me!</span> <span class="on key">Guardian?</span></p></div><i class="tail"></i></div>`).join('');
    await Promise.race([new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 120)))), new Promise(done => setTimeout(done, 600))]);
    box.innerHTML = ''; box.className = 'off'; box.style.opacity = ''; box.offsetWidth; box.style.transition = '';
  }
  // from, to: the story time in which the call may be heard; zero: the story time at which the sound begins; entry: where a jump to this slide starts
  const plan = () => [
    { name: 'first', from: START_OF.scene1 + 2.7, to: END_OF.scene1 + 0.02, zero: START_OF.scene1 + 2.95, entry: START_OF.scene1 + 2.3 },
    { name: 'step', from: START_OF.pickup + 0.001, to: END_OF.guard + 0.02, zero: START_OF.pickup + PICK_UP, entry: START_OF.pickup + 0.001 },
    { name: 'chart', from: START_OF.chart + 0.001, to: END_OF.chart + 0.02, zero: START_OF.chart + 0.25, entry: START_OF.chart + 0.001 },
  ];
  const time = () => ctx.currentTime - start;
  function begin(p, offset) {
    end(); on = { ...p, ...sounds[p.name] }; shown = {}; box.className = p.name; box.innerHTML = ''; start = ctx.currentTime - offset;
    gain = ctx.createGain(); gain.connect(master); source = ctx.createBufferSource(); source.buffer = on.sound; source.connect(gain); source.start(Math.max(ctx.currentTime, start), Math.max(0, offset));
  }
  function end() { if (!on) return; const g = gain, s = source; g.gain.setTargetAtTime(0, ctx.currentTime, 0.04); setTimeout(() => { s.stop(); g.disconnect(); }, 250); box.className = on.name + ' off'; on = null; }
  function follow(t) {
    if (!ctx || !box) return; places = places || plan(); const p = places.find(p => t >= p.from && t <= p.to);
    if ((p && p.name) !== (on && on.name)) { end(); if (p && ctx.state === 'running') begin(p, t - p.zero); }
    if (on) show(time());
  }
  const SLOT = [1, 1, 0, 2, 3, 0];                                        // next to the flowchart: the place of every line; 0 = at the house, 1 to 3 = on the scammer's side
  function show(now) {
    const chart = on.name === 'chart', heard = on.lines.map((l, n) => ({ l, n })).filter(x => now >= x.l.begin), last = heard[heard.length - 1]; if (!last) return;
    if (!chart && now > last.l.end + (last.n === on.lines.length - 1 ? 1 : 0.4)) { if (box.firstChild) { shown = {}; box.innerHTML = ''; } return; }
    const visible = chart ? Object.values(Object.fromEntries(heard.map(x => [SLOT[x.n], x]))) : [last];      // both conversations stay on the screen next to the flowchart
    visible.forEach(({ l, n }) => {
      const part = Math.max(0, l.parts.filter(p => now >= p[0][1] - 0.02).length - 1), key = n + '/' + part, slot = chart ? 'slot' + SLOT[n] : 'one'; if (shown[slot] === key) return;
      const same = (shown[slot] || '').startsWith(n + '/'), old = box.querySelector('.' + slot), b = document.createElement('div'); shown[slot] = key; if (old) old.remove();
      b.className = `bubble ${l.who} ${slot}${same ? ' same' : ''}${!chart && l.parts[part].map(w => w[0]).join(' ').length > 26 ? ' long' : ''}`; b.innerHTML = '<b class="who"></b><div class="edge"><p></p></div><i class="tail"></i>'; b.querySelector('.who').textContent = (chart ? SHORT : WHO)[l.who];
      l.parts[part].forEach(([word, at, important]) => { const w = document.createElement('span'); w.textContent = word; w.dataset.at = at; if (important) w.className = 'key'; b.querySelector('p').append(w, ' '); }); box.append(b);
    });
    box.querySelectorAll('span:not(.on)').forEach(w => { if (now >= +w.dataset.at - 0.02) w.classList.add('on'); });
  }
  return {
    ready, follow, again: end, mute: () => { quiet = !quiet; if (master) master.gain.setTargetAtTime(quiet ? 0 : 1, ctx.currentTime, 0.02); return quiet; }, wake: () => { if (ctx && ctx.state !== 'running') ctx.resume(); },
    story: () => on ? on.zero + time() : null,                              // the pictures follow the sound, so they cannot drift apart
    entry: stop => { if (!ctx || !sounds.chart) return null; places = places || plan(); const p = places.find(p => Math.abs(p.to - 0.02 - stop) < 1e-6); return p ? p.entry : null; },
    // a second key press while the scammer still talks: straight to Guardian's first words
    skip: () => { if (on && on.name === 'chart') { begin(places.find(q => q.name === 'chart'), on.sound.duration + 1); return true; } if (!on || on.name !== 'step') return false; const p = on, l = p.lines.find(l => l.who === 'guardian'); if (time() >= l.begin) return false; begin(places.find(q => q.name === 'step'), l.begin - 0.05); return true; },
    level: () => on ? on.level[Math.floor(time() * 50)] || 0 : 0,
    speaks: () => { if (!on) return 0; const now = time(), l = on.lines.find(l => now >= l.begin && now <= l.end); return l && (l.who === 'guardian' || l.who === 'ai') ? on.level[Math.floor(now * 50)] || 0 : 0; },
    state: () => ({ place: on && on.name, time: on ? time() : 0, sound: ctx && ctx.state, length: on ? on.sound.duration : 0, lines: on ? on.lines : [] }),
  };
})();
