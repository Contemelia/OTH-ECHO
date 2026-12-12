// Picks natural, human-sounding voices from the ElevenLabs Voice Library for each role,
// adds them to your account and writes VOICE_* into .env.
// Usage: node scripts/pick-voices.js            (keeps voices already set in .env)
//        node scripts/pick-voices.js --force    (picks new ones for every role)

const { apiKey, xi, setEnv, loadEnv } = require("./common");

const ROLES = [
  { env: "VOICE_MARIA", label: "Maria (78, warm grandmother)", tries: [
    { gender: "female", age: "old", search: "grandmother" },
    { gender: "female", age: "old", search: "elderly" },
    { gender: "female", age: "old" },
  ] },
  { env: "VOICE_SCAMMER_GRANDSON", label: "Fake grandson (young, emotional)", tries: [
    { gender: "male", age: "young", search: "emotional" },
    { gender: "male", age: "young", search: "conversational" },
    { gender: "male", age: "young" },
  ] },
  { env: "VOICE_SCAMMER_POLICE", label: "Fake police officer (calm authority)", tries: [
    { gender: "male", age: "middle_aged", search: "authoritative" },
    { gender: "male", age: "middle_aged", search: "deep" },
    { gender: "male", age: "middle_aged" },
  ] },
  { env: "VOICE_GUARDIAN", label: "Guardian (calm, reassuring)", tries: [
    { gender: "female", age: "middle_aged", search: "calm soothing" },
    { gender: "female", age: "young", search: "calm" },
  ] },
];

(async () => {
  const key = apiKey();
  loadEnv();
  const force = process.argv.includes("--force");
  for (const role of ROLES) {
    if (process.env[role.env] && !force) {
      console.log(`  ${role.label}: keeping ${process.env[role.env]}`);
      continue;
    }
    let picked = null;
    for (const t of role.tries) {
      const q = new URLSearchParams({ page_size: "30", language: "en", ...t });
      const r = await xi("GET", `/v1/shared-voices?${q}`, null, key);
      const list = (r.ok && r.data.voices) || [];
      list.sort((a, b) => (b.cloned_by_count || 0) - (a.cloned_by_count || 0));
      if (list.length) { picked = list[0]; break; }
    }
    if (!picked) { console.log(`  ${role.label}: nothing found, keeping the default voice`); continue; }
    const add = await xi("POST", `/v1/voices/add/${picked.public_owner_id}/${picked.voice_id}`, { new_name: `Guardian · ${picked.name}` }, key);
    const id = (add.ok && add.data.voice_id) || picked.voice_id;
    if (!add.ok) console.log(`    (could not add to your library: ${add.status}; trying the shared id directly)`);
    setEnv(role.env, id);
    console.log(`  ${role.label}: ${picked.name} (${picked.accent || "?"} accent) → ${id}`);
  }
  console.log("\n  Done. Voices saved in .env. Next: node scripts/prerender.js\n");
})().catch((e) => { console.error(e); process.exit(1); });
