/** @type {import('tailwindcss').Config} */

// ─────────────────────────────────────────────────────────────────────────────
// DERIVED CONFIG — do not hand-edit token values here.
// This config is built from reference/design-tokens.json (the canonical,
// machine-readable token source). To change a color / font / size / spacing /
// radius / shadow / motion value, edit design-tokens.json; this file follows.
// scripts/verify-tokens.mjs asserts zero drift between the two.
//
// We read the JSON via node:fs (readFileSync + JSON.parse) rather than an import
// assertion so it loads identically under every tool that consumes this config
// (Astro/Vite, the Tailwind CLI, and the plain-node verify script), regardless
// of the `with { type: 'json' }` assertion support in the active loader.
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const tokens = JSON.parse(
  readFileSync(join(__dirname, 'reference', 'design-tokens.json'), 'utf8'),
);

// Strip helper `_meta` / `_notes` / `_intent` keys (documentation only — never
// emitted into the Tailwind theme) from a token subtree.
const clean = (obj) => {
  if (Array.isArray(obj) || obj === null || typeof obj !== 'object') return obj;
  return Object.fromEntries(
    Object.entries(obj)
      .filter(([k]) => !k.startsWith('_'))
      .map(([k, v]) => [k, clean(v)]),
  );
};

const color = clean(tokens.color);

export default {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  theme: {
    extend: {
      colors: {
        purple: color.purple,
        coral: color.coral,
        teal: color.teal,
        pink: color.pink,
        yellow: color.yellow,
        surface: color.surface,
        peach: color.peach,
        blush: color.blush,
        text: color.text,
      },
      fontFamily: {
        display: tokens.typography.fontFamily.display,
        body: tokens.typography.fontFamily.body,
      },
      fontSize: tokens.typography.fontSize,
      spacing: {
        'section-y': tokens.spacing['section-y'],
      },
      maxWidth: {
        container: tokens.maxWidth.container,
      },
      borderRadius: {
        card: tokens.borderRadius.card,
      },
      boxShadow: {
        card: tokens.boxShadow.card,
        'card-hover': tokens.boxShadow['card-hover'],
      },
      transitionDuration: {
        hover: tokens.transitionDuration.hover,
      },
      keyframes: tokens.motion.keyframes,
      animation: tokens.motion.animation,
    },
  },
  plugins: [],
};
