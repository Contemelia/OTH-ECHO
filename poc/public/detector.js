// Built-in scam detector: looks for the manipulation tactics that fake-police and shock calls rely on.
// English and German phrases. If the server has a Claude key, its judgement is combined with this one.
export const TACTICS = [
  { id: "authority", label: "Authority", weight: 15,
    re: /\b(police|officer|inspector|detective|prosecutor|court|judge|lawyer|bank security|polizei|polizist|inspektor|kriminal\w*|staatsanwalt\w*|gericht|anwalt)\b/i },
  { id: "shock", label: "Shock / emergency", weight: 15,
    re: /\b(accident|hospital|arrested|custody|prison|jail|injured|killed|died|unfall|krankenhaus|spital|verhaftet|gefängnis|verletzt|tot)\b/i },
  { id: "urgency", label: "Urgency", weight: 10,
    re: /\b(immediately|right now|tonight|today|no time|hurry|quickly|at once|sofort|heute( noch)?|schnell|keine zeit|dringend)\b/i },
  { id: "money", label: "Money demand", weight: 20,
    re: /\b(bail|deposit|cash|money|gold|jewell?ery|euros?|transfer|savings|kaution|bargeld|geld|schmuck|goldmünzen|überweis\w*)\b/i },
  { id: "pickup", label: "Courier pickup", weight: 15,
    re: /\b(colleague will come|courier|collect|pick (it )?up|come to (you|your)|send someone|abholen|kollege kommt|bote)\b/i },
  { id: "isolation", label: "Isolation / secrecy", weight: 25,
    re: /(not tell anyone|don't tell|do not tell|tell no ?one|nobody must know|keep this (between|secret)|not your daughter|not the bank|stay on the line|do not hang up|don't hang up|niemandem|nicht auflegen|sagen sie niemand)/i },
];

export const TAKEOVER_AT = 90;

// Returns { risk, hits: {id: quote} } for all caller text so far.
export function analyse(callerLines) {
  const hits = {};
  for (const line of callerLines) {
    for (const t of TACTICS) {
      if (hits[t.id]) continue;
      const m = line.match(t.re);
      if (m) hits[t.id] = quoteAround(line, m.index, m[0].length);
    }
  }
  const risk = Math.min(100, TACTICS.reduce((sum, t) => sum + (hits[t.id] ? t.weight : 0), 0));
  return { risk, hits };
}

function quoteAround(text, i, len) {
  const start = Math.max(0, text.lastIndexOf(" ", Math.max(0, i - 18)) + 1);
  const end = Math.min(text.length, (text.indexOf(" ", i + len + 18) + 1 || text.length + 1) - 1);
  return (start > 0 ? "…" : "") + text.slice(start, end).trim() + (end < text.length ? "…" : "");
}

// Wrap matched phrases in <mark> for the transcript.
export function highlight(text) {
  // One combined pass, so a <mark title="..."> we inserted is never matched again.
  const all = new RegExp(TACTICS.map((t) => `(?:${t.re.source})`).join("|"), "gi");
  return escapeHtml(text).replace(all, (m) => {
    const t = TACTICS.find((x) => x.re.test(m));
    return `<mark title="${t ? t.label : ""}">${m}</mark>`;
  });
}

export function escapeHtml(s) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
}
