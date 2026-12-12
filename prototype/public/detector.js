// Live scam detector for the proof of concept.
// Scores a rolling transcript against the tactics used in shock calls / grandparent scams.
// English and German keywords, so the live demo works in either language.
// In the 2036 architecture this is an LLM in the operator network; the tactics stay the same.

const TACTICS = [
  { name: "Family impersonation", weight: 14, re: /\b(oma|opa|grandma|granny|grandpa|it'?s me|ich bin'?s|dein enkel|your grandson|your granddaughter)\b/i },
  { name: "Invented emergency", weight: 16, re: /\b(accident|crash(ed)?|unfall|hospital|krankenhaus|arrest|verhaftet|prison|gef[aä]ngnis|jail|injured|verletzt|pregnant|schwanger)\b/i },
  { name: "False authority", weight: 16, re: /\b(police|polizei|inspector|inspektor|officer|beamte?r?|lawyer|anwalt|court|gericht|staatsanwalt|prosecutor|bank security|europol|interpol)\b/i },
  { name: "Secrecy / isolation", weight: 18, re: /(don'?t tell|do not tell|nobody|no one|niemandem|nicht erz[aä]hlen|confidential|vertraulich|secret|geheim|not even your|auch nicht (der|ihrer) bank)/i },
  { name: "Urgency", weight: 10, re: /\b(right now|immediately|sofort|today|heute|hurry|schnell|tonight|quick(ly)?|before it'?s too late)\b/i },
  { name: "Money demand", weight: 22, re: /(bail|kaution|cash|bargeld|gold|jewel|schmuck|euro|€|\btransfer\b|[uü]berweis|iban|account number|kontonummer|bitcoin|gift ?card)/i },
  { name: "Courier pickup", weight: 18, re: /(courier|kurier|colleague will (come|collect)|pick (it )?up|abholen|collects? it|send someone|vorbeikommen)/i },
  { name: "Keep on the line", weight: 8, re: /(stay on the line|don'?t hang up|bleiben sie dran|nicht auflegen|stay by the phone)/i },
];

export function analyse(transcript, baseline = 0) {
  const found = new Set();
  for (const t of TACTICS) if (t.re.test(transcript)) found.add(t.name);
  let score = baseline;
  for (const t of TACTICS) if (found.has(t.name)) score += t.weight;
  // Combinations that are almost never innocent push the score further.
  if (found.has("Money demand") && (found.has("Secrecy / isolation") || found.has("Courier pickup"))) score += 12;
  if (found.has("False authority") && found.has("Money demand")) score += 8;
  return { score: Math.min(99, Math.round(score)), tactics: [...found] };
}

export function tacticsInLine(line) {
  return TACTICS.filter((t) => t.re.test(line)).map((t) => t.name);
}

// Guardian never acts on suspicion alone. It takes over only when all of these hold.
export function policy(result, optedIn = true) {
  const t = new Set(result.tactics);
  const checks = [
    { label: "Scam risk 85 or higher", ok: result.score >= 85 },
    { label: "Money or valuables demanded", ok: t.has("Money demand") },
    { label: "Pickup, secrecy or isolation pressure", ok: t.has("Courier pickup") || t.has("Secrecy / isolation") },
    { label: "Client opted in to Guardian", ok: optedIn },
  ];
  return { checks, act: checks.every((c) => c.ok) };
}
