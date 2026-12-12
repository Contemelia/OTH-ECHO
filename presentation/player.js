'use strict';
// Plays the story: right arrow / space / click = on, left arrow = back, number keys = jump (with Shift: stop 11 and more), F = full screen.
(async () => {
  const ask = new URLSearchParams(location.search), canvas = document.getElementById('stage'), hint = document.getElementById('hint'), veil = document.getElementById('veil');
  await Promise.allSettled([...document.fonts].map(f => f.load()));
  const kit = { font: 'Titillium Web', colors: { light: COLOR.light, blue: COLOR.blue, dark: COLOR.dark, lime: COLOR.lime } };
  const story = makeStory(canvas, { orb: (T, r) => ORB.make(T, r), inside: T => INSIDE.make(T, kit), pixels: (T, r) => INSIDE.pixels(T, r), news: T => NEWS.make(T, kit), agent: (T, k) => AGENT.make(T, k), mind: (T, k) => ENDING.make(T, k), house: T => HOUSE.make(T), cells: OTH_ECHO, outlines: OUTLINES });

  // ---------- film: every picture is sent to the small local server ----------
  if (ask.has('render')) {
    const fps = +(ask.get('fps') || 30), w = +(ask.get('w') || 1920), only = ask.get('at'), log = m => fetch('/log', { method: 'POST', body: String(m) });
    window.onerror = (m, f, l) => log('ERROR ' + m + ' ' + f + ':' + l);
    window.addEventListener('unhandledrejection', e => log('ERROR ' + (e.reason && e.reason.stack || e.reason)));
    story.size(w, w * 9 / 16);
    const HOLD = { 'Step 1: who is calling': 1.0, 'Step 2: what he says': 1.0, 'Step 3: sure enough, Guardian takes over': 1.0, 'OTH-ECHO': 1.1, 'Small timeline': 0.5, 'START points at today': 1.2, '2036, first triangle': 0.6, 'Inside: without our solution': 1.0, 'Back at START': 0.7, 'Past: October 2026': 2.2, 'Past: November 2025': 2.2, 'Past: 2025 in numbers': 2.2, 'Today again': 0.6, '2036, second triangle': 0.7, 'Inside: paused before the pick-up': 1.2, 'Inside: Guardian steps in': 2.2, 'The house from outside': 1.0, 'Guardian protects the valley': 4.0, 'Thank you': 4.5, 'Both triangles, the first one grey': 1.1, 'World Direct logo': 1.8, 'The agent': 2.2, 'How Guardian works': 5 };
    const send = async (id) => { const b = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.95)); await fetch(`/frame?id=${id}`, { method: 'POST', body: b }); };
    const frames = []; let t = 0, live = 0, flow = 0; const dt = 1 / fps;
    for (const stop of STOPS) {
      for (; t < stop.t - 1e-6; t = Math.min(stop.t, t + dt)) { frames.push([t, live, flow, story.clock(t, live)]); live += dt; flow += dt * flowSpeed(t); }
      t = stop.t; for (let h = 0; h < HOLD[stop.name]; h += dt) { frames.push([t, live, flow, story.clock(t, live)]); live += dt; flow += dt * flowSpeed(t); }
    }
    await log(`story ${total.toFixed(2)} s, film ${(frames.length / fps).toFixed(2)} s, stops ${STOPS.map(s => s.name + ' ' + s.t.toFixed(2)).join(' | ')}`);
    if (only) { for (const v of only.split(',')) { const i = frames.findIndex(f => f[0] >= +v - 1e-6), f = frames[i < 0 ? frames.length - 1 : i]; story.draw(...f); await send((+v).toFixed(2).padStart(5, '0')); } }
    else { const [n, all] = (ask.get('share') || '0/1').split('/').map(Number), cut = q => Math.round(frames.length * q / all); for (let i = cut(n); i < cut(n + 1); i++) { story.draw(...frames[i]); await send(String(i).padStart(5, '0')); } }
    await fetch('/done', { method: 'POST' }); return;
  }

  // ---------- live ----------
  let t = 0, goal = STOPS[0].t, rate = 1, live = 0, flow = 0, last = 0, note = 0, pressed = 0, away = false;
  const fit = () => { const w = Math.min(innerWidth, innerHeight * 16 / 9), px = Math.min(1920, Math.round(w * Math.min(devicePixelRatio || 1, 2))); canvas.parentNode.style.setProperty('--p', w * 9 / 16 / 270 + 'px'); canvas.style.width = w + 'px'; canvas.style.height = w * 9 / 16 + 'px'; story.size(px, Math.round(px * 9 / 16)); };
  const tell = text => { hint.textContent = text; hint.classList.add('on'); clearTimeout(note); note = setTimeout(() => hint.classList.remove('on'), 2600); };
  const next = () => {                                                      // a second press within 0.3 s does nothing (bouncing clicker), a later one finishes the move quickly
    const now = performance.now(); if (t < goal - 1e-4) { if (now - pressed > 300) { if (CALL.story() !== null) { soft(); CALL.finish(); t = goal; rate = 1; story.clock(t, live, true); } else rate = Math.max(rate, (goal - t) / 0.4); } return; }
    const s = STOPS.find(s => s.t > t + 1e-3); if (s) { goal = s.t; rate = 1; pressed = now; }
  };
  const soft = () => { veil.width = canvas.width; veil.height = canvas.height; story.draw(t, live, flow); veil.getContext('2d').drawImage(canvas, 0, 0); veil.style.transition = 'none'; veil.style.opacity = 1; veil.offsetWidth; veil.style.transition = 'opacity .3s'; veil.style.opacity = 0; };
  const go = (from, to) => { soft(); CALL.stop(); t = from; goal = to; rate = 1; pressed = performance.now(); story.clock(t, live, true); };
  const play = i => go(i > 0 ? STOPS[i - 1].t : 0, STOPS[i].t), current = () => STOPS.findIndex(s => s.t >= goal - 1e-3);
  const jump = s => CALL.talks(s.t) ? play(STOPS.indexOf(s)) : go(s.t, s.t);                          // a number key plays a conversation from its beginning
  const back = () => { let i = current() - 1; while (i > 0 && CALL.talks(STOPS[i].t, true)) i--; if (i >= 0) go(STOPS[i].t, STOPS[i].t); };      // back: always silent; it stops just before a conversation, the next key plays it again
  const replay = () => { const i = current(); if (i >= 0) play(i); };
  const full = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); }, keys = document.getElementById('keys'), bar = document.getElementById('bar'), frame = canvas.parentNode, sound = () => { document.getElementById('sound').textContent = CALL.mute() ? 'Sound on' : 'Sound off'; tell(document.getElementById('sound').textContent === 'Sound on' ? 'Sound is off' : 'Sound is on'); };
  const DO = { back: () => back(), next: () => next(), replay, sound, full, keys: () => keys.classList.toggle('on') }; let sleep = 0;
  const wakeBar = () => { frame.classList.add('awake'); clearTimeout(sleep); sleep = setTimeout(() => frame.classList.remove('awake'), 2200); };
  addEventListener('mousemove', e => { if (e.movementX || e.movementY) wakeBar(); }); bar.addEventListener('mousedown', e => e.preventDefault());
  bar.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { CALL.wake(); away = false; DO[b.dataset.do](); } }); keys.addEventListener('click', () => keys.classList.remove('on'));
  document.addEventListener('fullscreenchange', () => { document.getElementById('full').textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen'; });
  addEventListener('keydown', e => {
    if (['F5', 'b', 'B', '.'].includes(e.key)) e.preventDefault();            // some clickers send these
    CALL.wake(); if (e.repeat) return; const k = e.key; away = false;
    if (['ArrowRight', ' ', 'Enter', 'PageDown', 'ArrowDown'].includes(k)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'PageUp', 'ArrowUp', 'Backspace'].includes(k)) { e.preventDefault(); back(); }
    else if (/^(Digit|Numpad)\d$/.test(e.code)) { const s = STOPS[(+e.code.slice(-1) || 10) - 1 + (e.shiftKey ? 10 : 0)]; if (s) jump(s); }      // 1 to 9 and 0 = stop 1 to 10, with Shift = stop 11 and more
    else if (k === 'Home') { t = 0; goal = STOPS[0].t; rate = 1; story.clock(t, live, true); }
    else if (k === 'End') jump(STOPS[STOPS.length - 1]);
    else if (k === 'f' || k === 'F') full();
    else if (k === 'r' || k === 'R') replay();
    else if (k === 'm' || k === 'M') sound();
    else if (k === 'h' || k === 'H' || k === '?') DO.keys();
    else if (k === 'Escape') keys.classList.remove('on');                      // the browser itself leaves full screen with Esc
  });
  addEventListener('blur', () => { away = true; });                          // the click that brings this window back does not move the story
  canvas.addEventListener('click', () => { CALL.wake(); if (away) away = false; else next(); }); veil.style.pointerEvents = 'none'; addEventListener('resize', fit); fit();
  await CALL.ready(canvas.parentNode); story.warm(); if (ask.has('t')) t = goal = +ask.get('t'); story.clock(t, live, true);
  tell('Right arrow: next  \u00b7  Left arrow: back  \u00b7  F: full screen  \u00b7  H: all keys'); const where = document.getElementById('where');
  const loop = now => {
    requestAnimationFrame(loop);
    const real = last ? Math.min(0.5, (now - last) / 1000) : 0, dt = Math.min(0.05, real); last = now; live += dt; flow += dt * flowSpeed(t);
    if (t < goal) {                                                          // while somebody talks, the pictures follow the voice, also on a slow computer
      const voice = rate === 1 ? CALL.story() : null, off = voice === null ? 0 : voice - t - real;
      t = Math.min(goal, voice === null ? t + dt * rate : Math.max(t, Math.abs(off) > 0.15 ? voice : t + real * (1 + Math.min(0.3, Math.max(-0.3, 3 * off)))));
    }
    const at = 1 + STOPS.findIndex(s => s.t >= goal - 1e-3) + ' / ' + STOPS.length; if (where.textContent !== at) where.textContent = at;
    CALL.follow(t, t < goal && rate === 1); story.clock(t, live); story.draw(t, live, flow);
  };
  requestAnimationFrame(loop); window.story = Object.assign(story, { at: () => ({ t, goal }) });
})();
