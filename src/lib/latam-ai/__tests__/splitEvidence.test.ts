import { describe, it, expect } from 'vitest';
import { splitEvidence } from '../splitEvidence';
import { strategicClaims } from '../data';

describe('splitEvidence', () => {
  it('does not split decimals', () => {
    expect(splitEvidence('IBGE 2022: 16.9% to 41.9%. Next.')).toEqual(['IBGE 2022: 16.9% to 41.9%.', 'Next.']);
  });
  it('does not split abbreviations or names', () => {
    expect(splitEvidence('Folha v. OpenAI is big. Music.AI/Moises raised $50.2M. Made in the U.S. today.')).toEqual([
      'Folha v. OpenAI is big.',
      'Music.AI/Moises raised $50.2M.',
      'Made in the U.S. today.',
    ]);
  });
  it('keeps a closing quote with its sentence', () => {
    expect(splitEvidence("It says 'not our creator.' Brazil's bill follows.")).toEqual([
      "It says 'not our creator.'",
      "Brazil's bill follows.",
    ]);
  });
  it('never yields a fragment that starts lower-case or with a digit for any claim', () => {
    for (const c of strategicClaims) {
      for (const s of splitEvidence(c.evidence)) expect(s).toMatch(/^['"‘“]?[A-Z]/);
    }
  });
});
