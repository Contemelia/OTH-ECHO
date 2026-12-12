'use strict';
// The call on the left, the system on the right, one line at a time.
// Right arrow / space / click: next line · Left arrow: back · A: play all on its own · Home: start again · F: full screen
(async () => {
  const $ = (id) => document.getElementById(id), NS = 'http://www.w3.org/2000/svg';
  const frame = $('frame'), talk = $('talk'), sys = $('sys'), logBox = $('log'), hint = $('hint');
  await Promise.allSettled([...document.fonts].map((f) => f.load()));

  // ---------- the system: boxes (x, y, w, h in the 1100 x 900 drawing) ----------
  const NODES = {
    phone:    { x: 0,   y: 20,  w: 220, h: 90,  t: "Maria's phone", s: 'Maria Huber, 78 · landline' },
    core:     { x: 420, y: 20,  w: 260, h: 90,  t: 'Network call core', s: 'A1 · WorldDirect CCS' },
    caller:   { x: 860, y: 20,  w: 220, h: 90,  t: 'Caller', s: '"Inspector Berger"' },
    stt:      { x: 0,   y: 170, w: 220, h: 86,  t: 'Speech to text', s: 'live transcript' },
    detector: { x: 0,   y: 300, w: 330, h: 170, t: 'Scam detector', s: '' },
    policy:   { x: 0,   y: 520, w: 220, h: 90,  t: 'Policy engine', s: 'opt-in · threshold 0.9', green: true },
    agent:    { x: 420, y: 520, w: 260, h: 100, t: 'Takeover agent', s: "Maria's consented voice", green: true },
    evidence: { x: 830, y: 200, w: 280, h: 86,  t: 'log_evidence', s: 'time · place · courier', green: true, mono: true },
    alert:    { x: 830, y: 330, w: 280, h: 86,  t: 'alert_police', s: 'police intake', green: true, mono: true },
    notify:   { x: 830, y: 460, w: 280, h: 86,  t: 'notify_trusted_contact', s: 'daughter Anna', green: true, mono: true },
    immunity: { x: 830, y: 590, w: 280, h: 86,  t: 'Network immunity', s: 'script fingerprint', green: true },
  };
  // connections: path, label, colour when it carries signal
  const EDGES = {
    call:  { d: 'M860 65 H680', label: 'voice', lx: 770, ly: 55 },
    media: { d: 'M420 65 H220', label: 'voice', lx: 320, ly: 55 },
    fork:  { d: 'M550 110 C550 190 380 213 220 213', label: 'audio copy', lx: 420, ly: 170 },
    text:  { d: 'M110 256 V300' },
    score: { d: 'M110 470 V520' },
    safe:  { d: 'M0 565 H-26 Q-38 565 -38 553 V77 Q-38 65 -26 65 H0', label: 'safe channel', lx: -46, ly: 320, vertical: true, green: true },
    take:  { d: 'M220 568 H420', label: 'take over', lx: 320, ly: 556, green: true },
    speak: { d: 'M550 520 V110', label: "Maria's voice", lx: 562, ly: 330, green: true },
    ev:    { d: 'M680 555 C770 555 740 243 830 243', green: true },
    al:    { d: 'M680 570 C780 570 740 373 830 373', green: true },
    nt:    { d: 'M680 585 C770 585 750 503 830 503', green: true },
    imm:   { d: 'M1110 243 H1122 Q1134 243 1134 255 V621 Q1134 633 1122 633 H1110', green: true },
  };
  const TACTICS = [['authority', 'Authority'], ['shock', 'Shock'], ['urgency', 'Urgency'], ['money', 'Money'], ['isolation', 'Isolation'], ['pickup', 'Courier']];

  const el = (tag, attrs = {}, parent = sys) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
  const edgeEls = {}, nodeEls = {};
  for (const [id, e] of Object.entries(EDGES)) {
    edgeEls[id] = el('path', { d: e.d, class: 'edge' + (e.green ? '' : '') });
    if (e.label) {
      const t = el('text', { x: e.lx, y: e.ly, class: 'elabel', 'text-anchor': 'middle' });
      if (e.vertical) t.setAttribute('transform', `rotate(-90 ${e.lx} ${e.ly})`);
      t.textContent = e.label;
    }
  }
  const pulses = el('g');
  for (const [id, n] of Object.entries(NODES)) {
    const g = el('g', { class: 'node' });
    el('rect', { x: n.x, y: n.y, width: n.w, height: n.h, rx: 16 }, g);
    const t = el('text', { x: n.x + 20, y: n.y + 36, class: 't' }, g);
    t.textContent = n.t;
    if (n.mono) t.setAttribute('style', "font-family: ui-monospace, 'SF Mono', Menlo, monospace; font-size: 19px");
    const s = el('text', { x: n.x + 20, y: n.y + 62, class: 's' }, g);
    s.textContent = n.s;
    nodeEls[id] = { g, s };
  }
  // the detector's meter and tactic chips
  const D = NODES.detector;
  const riskText = el('text', { x: D.x + D.w - 20, y: D.y + 36, class: 't', 'text-anchor': 'end' });
  el('rect', { x: D.x + 20, y: D.y + 52, width: D.w - 40, height: 12, rx: 6, class: 'meter-bg' });
  const meter = el('rect', { x: D.x + 20, y: D.y + 52, width: 0, height: 12, rx: 6, class: 'meter', fill: '#6EA1CF' });
  const chips = {};
  TACTICS.forEach(([id, label], i) => {
    const g = el('g', { class: 'chip off' }), cx = D.x + 20 + (i % 3) * 98, cy = D.y + 80 + Math.floor(i / 3) * 40;
    el('rect', { x: cx, y: cy, width: 92, height: 30 }, g);
    const t = el('text', { x: cx + 46, y: cy + 20, 'text-anchor': 'middle' }, g);
    t.textContent = label;
    chips[id] = g;
  });

  // ---------- state built from the cues up to the current line ----------
  const TAKEOVER = CUES.findIndex((c) => c.who === 'guardian');
  function stateAt(i) {
    const s = { on: new Set(), go: new Set(), risk: 0, tags: [], state: {}, log: [] };
    for (let k = 0; k <= i; k++) {
      const c = CUES[k];
      (c.on || []).forEach((n) => s.on.add(n));
      (c.go || []).forEach((e) => s.go.add(e));
      (c.cut || []).forEach((e) => s.go.delete(e));
      if (c.risk != null) s.risk = c.risk;
      if (c.tags) s.tags = c.tags;
      Object.assign(s.state, c.state || {});
      (c.log || []).forEach((l) => s.log.push(l));
    }
    return s;
  }

  let idx = -1, auto = false, timer = 0, audio = null, look = { now: null };
  const SUB = { phone: 'phone', agent: 'agent', police: 'alert', family: 'notify' };

  function render(prev) {
    const s = idx >= 0 ? stateAt(idx) : stateAt(-1);
    const old = prev ?? { on: new Set() };
    for (const [id, n] of Object.entries(nodeEls)) {
      const on = s.on.has(id);
      n.g.classList.toggle('on', on);
      n.g.classList.toggle('green', on && !!NODES[id].green);
      n.g.classList.toggle('alarm', id === 'detector' && s.risk >= 50);
      if (on && !old.on.has(id)) { n.g.classList.remove('flash'); void n.g.getBBox(); n.g.classList.add('flash'); }
      n.s.textContent = NODES[id].s;
    }
    for (const [key, node] of Object.entries(SUB)) if (s.state[key]) nodeEls[node].s.textContent = s.state[key];
    for (const [id, e] of Object.entries(edgeEls)) {
      const go = s.go.has(id), wasUsed = CUES.slice(0, idx + 1).some((c) => (c.go || []).includes(id));
      e.setAttribute('class', 'edge' + (go ? ' go' + (EDGES[id].green ? ' green' : '') : wasUsed ? ' cut' : ''));
    }
    riskText.textContent = s.risk ? `${s.risk} %` : '';
    meter.setAttribute('width', ((D.w - 40) * s.risk) / 100);
    meter.setAttribute('fill', s.risk >= 50 ? '#FF5A5F' : '#6EA1CF');
    for (const [id] of TACTICS) chips[id].setAttribute('class', 'chip ' + (s.tags.includes(id) ? 'on' : 'off'));
    logBox.innerHTML = s.log.slice(-7).map((l) => `<div>${esc(l)}</div>`).join('');
    // dialogue
    talk.innerHTML = '';
    CUES.slice(Math.max(0, idx - 5), idx + 1).forEach((c, k, list) => talk.appendChild(lineEl(c, k === list.length - 1)));
    // background mood
    const L = orb.LOOKS, at = { x: -1.05, y: 0.05, r: 0.82 };
    if (idx >= TAKEOVER) look.goal = { ...L.safe, ...at, r: idx === CUES.length - 1 ? 0.86 : 0.8 };
    else look.goal = orb.mix({ ...L.calm, ...at }, { ...L.danger, ...at }, Math.min(1, s.risk / 90));
    return s;
  }

  const WHO = { berger: 'Inspector Berger · caller', maria: 'Maria', safe: 'Guardian → Maria only', guardian: 'Guardian, as Maria', sfx: '', card: '' };
  const esc = (t) => t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  function lineEl(c, now) {
    const d = document.createElement('div');
    d.className = `line ${c.who}${now ? ' now' : ''}`;
    const text = esc(c.text).replace(/\[([^\]]+)\]/g, '<span class="tag">($1)</span>');
    d.innerHTML = (WHO[c.who] ? `<div class="who"><span class="bars"><i></i><i></i><i></i><i></i></span>${WHO[c.who]}</div>` : '') + text;
    return d;
  }

  // ---------- moving dots on the connections that carry signal ----------
  function drawPulses(time) {
    pulses.innerHTML = '';
    if (idx < 0) return;
    const s = stateAt(idx);
    for (const id of s.go) {
      const p = edgeEls[id]; if (!p) continue; const len = p.getTotalLength();
      for (let k = 0; k < 2; k++) {
        const f = ((time * 0.45 + k / 2 + id.length * 0.13) % 1);
        const pt = p.getPointAtLength(f * len);
        el('circle', { cx: pt.x, cy: pt.y, r: 5, class: 'pulse', fill: EDGES[id].green ? '#AFCA0B' : '#ffffff' }, pulses);
      }
    }
  }

  // ---------- sound: flow-audio/01.mp3, 02.mp3 ... (missing files fall back to the timing in flow-cues.js) ----------
  function speak(i) {
    clearTimeout(timer);
    if (audio) { audio.pause(); audio = null; }
    const c = CUES[i], line = talk.lastElementChild;
    line?.classList.add('speaking');
    const done = () => { line?.classList.remove('speaking'); if (auto && idx === i) timer = setTimeout(next, 500); };
    const a = new Audio(`flow-audio/${String(i + 1).padStart(2, '0')}.mp3`);
    let fell = false;
    const fallback = () => { if (fell) return; fell = true; timer = setTimeout(done, (c.dur || 3) * 1000); };
    a.onended = done;
    a.onerror = fallback;
    a.play().then(() => { audio = a; }).catch(fallback);
  }

  let last = null;
  function go(i, withSound = true) {
    idx = Math.max(-1, Math.min(CUES.length - 1, i));
    last = render(last);
    if (idx >= 0 && withSound) speak(idx); else { clearTimeout(timer); audio?.pause(); }
  }
  const next = () => { if (idx < CUES.length - 1) go(idx + 1); else auto = false; };
  const back = () => go(idx - 1, false);

  // ---------- keys, like the logo story ----------
  const tell = (text) => { hint.textContent = text; hint.classList.add('on'); clearTimeout(tell.n); tell.n = setTimeout(() => hint.classList.remove('on'), 2600); };
  addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key;
    if (['ArrowRight', ' ', 'Enter', 'PageDown', 'ArrowDown'].includes(k)) { e.preventDefault(); auto = false; next(); }
    else if (['ArrowLeft', 'PageUp', 'ArrowUp', 'Backspace'].includes(k)) { e.preventDefault(); auto = false; back(); }
    else if (k === 'a' || k === 'A') { auto = !auto; tell(auto ? 'Playing on its own · A to stop' : 'Stopped'); if (auto) next(); }
    else if (k === 'Home') { auto = false; go(-1); }
    else if (k === 'f' || k === 'F') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); }
  });
  frame.addEventListener('click', () => { auto = false; next(); });

  // ---------- fit the 1920 x 1080 picture into the window ----------
  const fit = () => {
    const k = Math.min(innerWidth / 1920, innerHeight / 1080);
    frame.style.transform = `translate(${(innerWidth - 1920 * k) / 2}px, ${(innerHeight - 1080 * k) / 2}px) scale(${k})`;
    frame.style.left = frame.style.top = '0';
  };
  addEventListener('resize', fit); fit();

  // ---------- background: Emranul's orb ----------
  const renderer = new THREE.WebGLRenderer({ canvas: $('bg'), antialias: false });
  renderer.setPixelRatio(1); renderer.setSize(1920, 1080, false); renderer.autoClear = false;
  const orb = ORB.make(THREE, renderer);
  look.now = { ...orb.LOOKS.calm, x: -1.05, y: 0.05, r: 0.82 };
  go(-1);
  talk.innerHTML = '<div class="line card now">A call to Maria, 78.<br><span style="font-weight:300;font-size:26px;color:#9fb6c9">Left: what is said. Right: what the network does.</span></div>';
  tell('Right arrow, space or click: next line  ·  A: play all  ·  F: full screen');

  let t0 = performance.now();
  const loop = (now) => {
    requestAnimationFrame(loop);
    const time = (now - t0) / 1000;
    look.now = orb.mix(look.now, look.goal, 0.03);
    renderer.setRenderTarget(null); renderer.clear();
    orb.draw(null, look.now, time);
    drawPulses(time);
  };
  requestAnimationFrame(loop);
  window.flow = { go, next, back, at: () => idx };
})();
