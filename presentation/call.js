'use strict';
// The call you can hear, with its words popping up while they are spoken, and the ringtone. The sounds and the exact time of every word are in voices.js, written by cut_voices.py.
// ring = the phone rings (both triangles); first = the scammer in the first triangle; step = she picks up in the second triangle and Guardian steps in; chart = the call goes on next to the flowchart.
// A sound only starts while the story moves forward, so the back key always stops it, and the next key plays that part again from its beginning.
const CALL = (() => {
  const WHO = { scammer: "Scammer, with Lukas's cloned voice", maria: 'Maria', guardian: 'Guardian, only Maria hears this', ai: "Guardian, in Maria's voice" };
  const SHORT = { scammer: 'Scammer', maria: 'Maria', guardian: 'Guardian to Maria', ai: 'Guardian as Maria' };
  const GONE = '<div class="gone"><b>&minus; &euro;20,000</b><span>Maria gives the cash to the courier</span></div>' + Array.from({ length: 9 }, (_, i) => `<i class="note" style="--d:${(i * 0.11).toFixed(2)}s;--y:${(i * 37) % 23 - 11}"></i>`).join('');      // nine notes fly from Maria to the scammer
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
    box.style.transition = 'none'; box.style.opacity = 0.01; box.innerHTML = Object.keys(WHO).map(who => `<div class="bubble ${who}"><b class="who">${WHO[who]}</b><div class="edge"><p><span class="on">Oma, it's me!</span> <span class="on key">Guardian?</span></p></div><i class="tail"></i></div>`).join('') + GONE;
    await Promise.race([new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 120)))), new Promise(done => setTimeout(done, 600))]);
    box.innerHTML = ''; box.className = 'off'; box.style.opacity = ''; box.offsetWidth; box.style.transition = '';
  }
  // from, to: the story time in which the sound may be heard; zero: the story time at which it begins; stop: the stop this part belongs to
  const ROUND = 2 * Math.PI / 4.2;                                        // one round of the ringtone = one shake of the phone in the picture
  const plan = () => [
    { id: 'ring 1', name: 'ring', from: moment('in1', 0.25), to: START_OF.scene1 + 2.45, zero: START_OF.scene1 },
    { id: 'first', name: 'first', from: START_OF.scene1 + 2.7, to: END_OF.scene1 + 0.02, zero: START_OF.scene1 + 2.95, stop: END_OF.scene1 },
    { id: 'ring 2', name: 'ring', from: moment('in2', 0.25), to: START_OF.freeze + 0.05, zero: START_OF.scene2, brake: true },
    { id: 'step', name: 'step', from: START_OF.pickup + 0.001, to: END_OF.guard + 0.02, zero: START_OF.pickup + PICK_UP, stop: END_OF.guard },
    ...[...STEPS.map(s => s.t), END_OF.chart].map((t, i, all) => ({ id: 'chart ' + (i + 1), name: 'chart', from: (i ? all[i - 1] + 0.02 : START_OF.chart) + 0.001, to: t + 0.02, zero: START_OF.chart + 0.25, stop: t, until: t - START_OF.chart - 0.25 })),
  ];
  let late = 0;                                                            // how much later the loudspeaker plays than the computer thinks
  const time = () => on.over ? on.until || 1e3 : Math.min(on.until || 1e3, ctx.currentTime - start - late);
  function begin(p, offset) {
    end(); on = { ...p, ...sounds[p.name] }; if (p.name !== 'ring' && !(p.name === 'chart' && box.className === 'chart')) { shown = {}; box.className = p.name; box.innerHTML = ''; } start = ctx.currentTime - offset;
    gain = ctx.createGain(); gain.gain.value = p.name === 'ring' ? 0.9 : 1; gain.connect(master); source = ctx.createBufferSource(); source.buffer = on.sound; source.connect(gain);
    if (p.name === 'ring') { source.loop = true; source.start(0, ((offset % ROUND) + ROUND) % ROUND); } else source.start(Math.max(ctx.currentTime, start), Math.max(0, offset), p.until ? Math.max(0, p.until - Math.max(0, offset)) : 60);
  }
  function silence(brake) { if (!source) return; const g = gain, s = source, now = ctx.currentTime; source = null; if (brake) s.playbackRate.setTargetAtTime(0.25, now, 0.12); g.gain.setTargetAtTime(0, now, brake ? 0.13 : 0.03); setTimeout(() => { try { s.stop(); } catch (e) { } g.disconnect(); }, brake ? 900 : 250); }
  function end(next) { if (!on) return; silence(on.brake && !leaving); if (on.name !== 'ring' && !(next && next.name === 'chart' && on.name === 'chart')) box.className = on.name + ' off'; on = null; }
  let leaving = false;
  function follow(t, forward) {
    if (!ctx || !box) return; places = places || plan(); late += (Math.min(0.35, ctx.outputLatency || 0) - late) * 0.1;
    const p = places.find(p => t >= p.from && t <= p.to);
    if (on && (!p || p.id !== on.id)) end(p);
    if (!on && p && forward && ctx.state === 'running') begin(p, t - p.zero);
    if (!on && p && !forward && p.name === 'chart') { on = { ...p, ...sounds.chart, over: true }; shown = {}; box.className = 'chart'; box.innerHTML = ''; }      // back on a finished step: silent, the conversation so far stays readable
    if (on && on.name !== 'ring') show(time());
  }
  const SLOT = [1, 1, 1, 0, 2, 3];                                        // next to the flowchart: the place of every line; 0 = at the house, 1 to 3 = on the scammer's side
  const size = words => { const n = words.map(w => w[0]).join(' ').length; return n > 32 ? ' two' : n > 26 ? ' long' : ''; };
  function show(now) {
    const chart = on.name === 'chart', heard = on.lines.map((l, n) => ({ l, n })).filter(x => now >= x.l.begin), last = heard[heard.length - 1]; if (!last) return;
    if (on.name === 'first' && last.n === on.lines.length - 1 && now > last.l.end + 0.45) {      // she believed him: the money flies to the scammer
      if (shown.one !== 'gone') { shown = { one: 'gone' }; box.innerHTML = GONE; } return; }
    if (!chart && now > last.l.end + (last.n === on.lines.length - 1 ? 1 : 0.4)) { if (box.firstChild) { shown = {}; box.innerHTML = ''; } return; }
    const visible = chart ? Object.values(Object.fromEntries(heard.map(x => [SLOT[x.n], x]))) : [last];      // both conversations stay on the screen next to the flowchart
    visible.forEach(({ l, n }) => {
      const part = Math.max(0, l.parts.filter(p => now >= p[0][1] - 0.05).length - 1), key = n + '/' + part, slot = chart ? 'slot' + SLOT[n] : 'one'; if (shown[slot] === key) return;
      const same = (shown[slot] || '').startsWith(n + '/'), old = box.querySelector('.' + slot), b = document.createElement('div'); shown[slot] = key; if (old) old.remove();
      b.className = `bubble ${l.who} ${slot}${same ? ' same' : ''}${chart ? '' : size(l.parts[part])}`; b.innerHTML = '<b class="who"></b><div class="edge"><p></p></div><i class="tail"></i>'; b.querySelector('.who').textContent = (chart ? SHORT : WHO)[l.who];
      l.parts[part].forEach(([word, at, important]) => { const w = document.createElement('span'); w.textContent = word; w.dataset.at = at; if (important) w.className = 'key'; b.querySelector('p').append(w, ' '); }); box.append(b);
    });
    box.querySelectorAll('span:not(.on)').forEach(w => { if (now >= +w.dataset.at - 0.03) w.classList.add('on'); });
  }
  return {
    ready, follow, wake: () => { if (ctx && ctx.state !== 'running') ctx.resume(); },
    stop: () => { leaving = true; end(); leaving = false; },                 // at once, for the back key and for jumps
    mute: () => { quiet = !quiet; if (master) master.gain.setTargetAtTime(quiet ? 0 : 1, ctx.currentTime, 0.02); return quiet; },
    story: () => { const s = on && on.name !== 'ring' && !on.over ? on.zero + time() : null; return s === null || s > on.to ? null : s; },      // the pictures follow the voices, so they cannot drift apart
    talks: (stop, still) => { places = places || plan(); return places.some(p => p.stop && Math.abs(p.stop - stop) < 1e-6 && !(still && p.name === 'chart')); },      // does this stop have a conversation?
    // a second key press while somebody talks: silence, and the last picture of this part; next to the flowchart the conversation stays readable
    finish: () => { if (!on) return false; if (on.name === 'chart') { silence(); on.over = true; } else end(); return true; },
    level: () => on && !on.over ? on.level[Math.floor(time() * 50)] || 0 : 0,
    speaks: () => { if (!on || on.over || on.name === 'ring') return 0; const now = time(), l = on.lines.find(l => now >= l.begin && now <= l.end); return l && (l.who === 'guardian' || l.who === 'ai') ? on.level[Math.floor(now * 50)] || 0 : 0; },
    state: () => ({ place: on && on.id, time: on ? time() : 0, sound: ctx && ctx.state, length: on ? on.sound.duration : 0, lines: on ? on.lines : [], late }),
  };
})();
