
export interface Dial {
  id: 'scale' | 'cplx' | 'exp' | 'rep';
  /** display label (Title Case) */
  label: string;
  /** low-end (left) descriptor */
  lo: string;
  /** high-end (right) descriptor */
  hi: string;
}

export const dials: Dial[] = [
  { id: 'scale', label: 'Scale', lo: 'one conversation', hi: 'a standing operation' },
  { id: 'cplx', label: 'Complexity', lo: 'single step', hi: 'many interlocking parts' },
  { id: 'exp', label: 'Expertise gap', lo: 'squarely my domain', hi: 'well outside it' },
  { id: 'rep', label: 'Repetitiveness', lo: 'one-off', hi: 'same grind, again' },
];

/**
 * Locked thresholds (Sally, 2 Jun). Used by the readout logic:
 *   tipped  = max >= single || sum >= tip
 *   nearing = !tipped && sum >= near
 * with four dials each 0–10 (sum range 0–40).
 */
export const thresholds = {
  /** sum at/above which the verdict tips to "Agent-team zone" */
  tip: 22,
  /** any single dial at/above this value tips on its own (also marks a dial "hot") */
  single: 8,
  /** sum at/above which (when not tipped) the verdict reads "Nearing the line" */
  near: 15,
} as const;
