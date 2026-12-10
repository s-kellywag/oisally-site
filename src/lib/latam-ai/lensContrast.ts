// ============================================================
// Version B: "U.S. lens vs Brazil" contrast, one pair per theme.
// Every fragment is a VERBATIM substring of the named assumption's
// usAssumption / brazilComplication (enforced by lensContrast.test.ts),
// so the visual adds no wording of its own.
// ============================================================
import assumptions from '../../data/latam-ai/assumptions.json';

export interface LensPair {
  assumptionId: string;
  theme: string;
  us: string;
  brazil: string;
}

export const LENS_PAIRS: LensPair[] = [
  {
    assumptionId: 'pix-monetization-assumption',
    theme: 'monetization',
    us: 'credit-card-based direct sales',
    brazil: 'Pix has created a zero-fee, instant, universally accessible direct payment rail',
  },
  {
    assumptionId: '04-creator-tool-discovery-search-assumption',
    theme: 'distribution',
    us: 'Google search, ProductHunt, Twitter/X, YouTube tutorials, and newsletter recommendations',
    brazil: 'WhatsApp groups, Instagram Reels, and YouTube tutorial videos in Portuguese',
  },
  {
    assumptionId: 'short-video-duopoly-assumption',
    theme: 'platform-power',
    us: 'a TikTok + Instagram Reels duopoly',
    brazil: 'a four-platform short-video reality: TikTok, Instagram Reels, YouTube Shorts, and Kwai',
  },
  {
    assumptionId: 'creator-professionalization-assumption',
    theme: 'creative-labor',
    us: 'LLCs, business bank accounts, Stripe accounts, W-9 forms, and basic accounting',
    brazil: 'without a CNPJ (business registration), carteira assinada (formal employment), or consistent access to business banking',
  },
  {
    assumptionId: 'music-rights-management-assumption',
    theme: 'rights',
    us: 'one PRO (ASCAP, BMI, or SESAC)',
    brazil: 'ECAD — a mandatory single collecting society with no opt-out',
  },
  {
    assumptionId: 'ai-music-genre-neutrality-assumption',
    theme: 'localization',
    us: 'genre-flexible and culturally neutral',
    brazil: 'cannot produce genre-correct baile funk, sertanejo, or forró',
  },
];

type A = { id: string; theme: string; usAssumption: string; brazilComplication: string };
export function lensSource(id: string): A | undefined {
  return (assumptions as A[]).find((a) => a.id === id);
}
