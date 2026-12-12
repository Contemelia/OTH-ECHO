// Renders every line of the demo call with ElevenLabs once and saves it as MP3 in public/audio/.
// The dashboard then plays these files: human voices, no waiting, works offline and on the hosted page.
// Usage: node scripts/prerender.js           (skips lines that are already rendered and unchanged)
//        node scripts/prerender.js --force   (renders everything again)

const fs = require("fs");
const { execFileSync } = require("child_process");
const path = require("path");
const { ROOT, apiKey, xi, loadScenario } = require("./common");

const DEFAULT_VOICES = {
  maria: "XrExE9yKIg1WjnnlVkGX",
  scammer_grandson: "TxGEqnHWrfWFTfGW9XjX",
  scammer_police: "pNInz6obpgDQGcFmaJgB",
  guardian: "EXAVITQu4vr4xnSDxMaL",
};

const OUT = path.join(ROOT, "public", "audio");
// Same stability and a fixed seed per speaker, so each person sounds the same in every line.
const SEEDS = { scammer_grandson: 1101, scammer_police: 1102, maria: 2201, ai_maria: 2201, guardian: 3301, guardian_out: 3301 };
const SPEED = Number(process.env.ELEVENLABS_SPEED || 1.12); // 0.7–1.2 (not every model honours it)
const TEMPO = Number(process.env.DEMO_TEMPO || 1.08);       // ffmpeg time-stretch, pitch unchanged; keeps the demo near 40 s
const MANIFEST = path.join(OUT, "manifest.json");

(async () => {
  const key = apiKey();
  const voices = {
    maria: process.env.VOICE_MARIA || DEFAULT_VOICES.maria,
    scammer_grandson: process.env.VOICE_SCAMMER_GRANDSON || DEFAULT_VOICES.scammer_grandson,
    scammer_police: process.env.VOICE_SCAMMER_POLICE || DEFAULT_VOICES.scammer_police,
    guardian: process.env.VOICE_GUARDIAN || DEFAULT_VOICES.guardian,
  };
  voices.ai_maria = process.env.VOICE_AI_MARIA || voices.maria; // same voice: the switch must be inaudible
  voices.guardian_out = voices.guardian;

  const models = (process.env.ELEVENLABS_TTS_MODEL || "eleven_v4,eleven_v3,eleven_multilingual_v2").split(",").map((s) => s.trim());
  const { SCENARIO, lineHash } = loadScenario();
  const lines = SCENARIO.filter((e) => e.type === "line");
  fs.mkdirSync(OUT, { recursive: true });
  const old = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, "utf8")) : { lines: {} };
  const force = process.argv.includes("--force");
  const manifest = { generated_at: new Date().toISOString(), voices, model: null, lines: {} };

  let model = null;
  let n = 0;
  for (const line of lines) {
    n++;
    const hash = lineHash(line);
    const file = `${line.id}.mp3`;
    const prev = old.lines && old.lines[line.id];
    if (!force && prev && prev.hash === hash && prev.voice === voices[line.speaker] && fs.existsSync(path.join(OUT, file))) {
      manifest.lines[line.id] = prev;
      console.log(`  [${n}/${lines.length}] ${line.id} unchanged`);
      continue;
    }
    const tryModels = model ? [model] : models;
    let done = false;
    for (const m of tryModels) {
      const expressive = /eleven_v[34]/.test(m);
      const text = expressive ? (line.say || line.text) : (line.say || line.text).replace(/\[[^\]]*\]\s*/g, "").trim();
      const settings = expressive
        ? { stability: 0.5, similarity_boost: 0.9, speed: SPEED }
        : { stability: 0.5, similarity_boost: 0.9, style: 0.25, use_speaker_boost: true, speed: SPEED };
      const r = await xi("POST", `/v1/text-to-speech/${voices[line.speaker]}?output_format=mp3_44100_128`, { text, model_id: m, voice_settings: settings, seed: SEEDS[line.speaker] || 7 }, key);
      if (!r.ok) {
        const msg = Buffer.isBuffer(r.data) ? r.data.toString() : JSON.stringify(r.data);
        console.log(`    ${m} failed (${r.status}): ${msg.slice(0, 160)}`);
        continue;
      }
      fs.writeFileSync(path.join(OUT, file), r.data);
      tighten(path.join(OUT, file));
      model = m;
      manifest.lines[line.id] = { file, hash, voice: voices[line.speaker], speaker: line.speaker, model: m };
      console.log(`  [${n}/${lines.length}] ${line.id} ${line.speaker.padEnd(16)} ✓ ${m}`);
      done = true;
      break;
    }
    if (!done) { console.error(`\n  Could not render ${line.id}. Check the API key, credits and voice IDs.\n`); process.exit(1); }
  }
  manifest.model = model || old.model || null;
  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2));
  console.log(`\n  ${Object.keys(manifest.lines).length} lines ready in public/audio/. Reload the dashboard.\n`);
})().catch((e) => { console.error(e); process.exit(1); });

// If ffmpeg is installed, cut dead air at the start/end and long pauses inside a line (keeps the demo snappy).
function tighten(file) {
  try {
    const tmp = `${file}.tmp.mp3`;
    execFileSync("ffmpeg", ["-v", "error", "-y", "-i", file, "-af",
      `silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05:stop_periods=-1:stop_threshold=-45dB:stop_silence=0.2:detection=peak,atempo=${TEMPO}`,
      "-c:a", "libmp3lame", "-b:a", "128k", tmp], { stdio: "ignore" });
    fs.renameSync(tmp, file);
  } catch { /* no ffmpeg: keep the original */ }
}
