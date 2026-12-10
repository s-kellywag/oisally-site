// Splits an evidence paragraph into one point per sentence.
// A sentence ends at . ! or ? (plus any closing quote or bracket) that is
// followed by whitespace or the end of the text. A full stop inside a number
// ("16.9%", "R$24.9T") or a name ("Music.AI") is never followed by a space, so
// it never splits. Abbreviations that ARE followed by a space are listed here.
const ABBREVIATIONS = ['U.S.', 'e.g.', 'i.e.', 'vs.', 'v.', 'No.', 'etc.', 'approx.', 'Dr.', 'St.'];

export function splitEvidence(evidence: string): string[] {
  const end = /[.!?]+['"’”)]*(?=\s|$)/g;
  const out: string[] = [];
  let start = 0;
  let m: RegExpExecArray | null;
  while ((m = end.exec(evidence))) {
    const cut = m.index + m[0].length;
    const head = evidence.slice(start, cut);
    const isAbbr = ABBREVIATIONS.some(
      (a) => head.endsWith(a) && (head.length === a.length || /[\s('"‘“]/.test(head[head.length - a.length - 1])),
    );
    if (isAbbr) continue;
    out.push(head.trim());
    start = cut;
  }
  const rest = evidence.slice(start).trim();
  if (rest) out.push(rest);
  return out.filter((s) => s.length > 0);
}
