#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// verify-tokens.mjs — drift guard between design-tokens.json and tailwind.config
//
// Resolves the Tailwind theme that tailwind.config.mjs produces and asserts it
// matches reference/design-tokens.json exactly. Exits non-zero on any drift.
//
// Dependency-free apart from `tailwindcss` (already a project dependency) and its
// resolveConfig helper. No new npm installs.
//
// Run:  node scripts/verify-tokens.mjs
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

const tokens = JSON.parse(
  readFileSync(join(root, 'reference', 'design-tokens.json'), 'utf8'),
);

// Load the actual Tailwind config. We compare tokens against the AUTHORED
// `theme.extend` layer — the values this config declares and therefore the only
// values it controls. We deliberately do NOT compare against the fully-resolved
// (merged) theme: Tailwind merges partial color scales (e.g. teal/pink/yellow,
// authored 50–700 here) with its own built-in 800/900/950 shades, so the
// resolved theme legitimately contains extra shades that come from Tailwind, not
// from our tokens. That merge behavior is identical to the pre-derivation config,
// so shipped CSS is unchanged; asserting on `extend` is the precise drift guard.
const { default: userConfig } = await import(
  pathToFileURL(join(root, 'tailwind.config.mjs')).href
);
const extend = userConfig.theme.extend;
// Also resolve the full theme so we can assert the anchor + font-drift invariants
// survive Tailwind's merge (defaults must never clobber our overrides).
const { default: resolveConfig } = await import('tailwindcss/resolveConfig.js');
const theme = resolveConfig(userConfig).theme;

const failures = [];
const eq = (label, actual, expected) => {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) failures.push(`  ✗ ${label}\n      tokens : ${e}\n      config : ${a}`);
};

// Strip documentation-only keys (leading underscore) so we compare only emitted
// values.
const clean = (obj) => {
  if (Array.isArray(obj) || obj === null || typeof obj !== 'object') return obj;
  return Object.fromEntries(
    Object.entries(obj)
      .filter(([k]) => !k.startsWith('_'))
      .map(([k, v]) => [k, clean(v)]),
  );
};

// ── Colors ──
// Compare the authored `theme.extend.colors` layer (what this config controls)
// against the tokens. Purple authors the full 50–950 scale; the vibrant accent
// scales (teal/pink/yellow/coral) author 50–700 and inherit 800+ from Tailwind
// on merge — same as the shipped config.
const colorTokens = clean(tokens.color);
for (const scale of ['purple', 'coral', 'teal', 'pink', 'yellow', 'surface', 'text']) {
  eq(`color.${scale}`, extend.colors[scale], colorTokens[scale]);
}
eq('color.peach', extend.colors.peach, colorTokens.peach);
eq('color.blush', extend.colors.blush, colorTokens.blush);
// Spot-check the anchor purple explicitly, both authored and resolved (defaults
// must never override our purple-500).
eq('color.purple.500 (authored anchor)', extend.colors.purple['500'], '#7C3AED');
eq('color.purple.500 (resolved anchor)', theme.colors.purple['500'], '#7C3AED');

// ── Typography ──
eq('fontFamily.display', extend.fontFamily.display, tokens.typography.fontFamily.display);
eq('fontFamily.body', extend.fontFamily.body, tokens.typography.fontFamily.body);
// Guard the font-drift decision on the RESOLVED theme (survives Tailwind merge).
if (JSON.stringify(theme.fontFamily.body).includes('Inter')) {
  failures.push('  ✗ fontFamily.body reintroduced Inter — violates the recorded font-drift decision');
}
if (JSON.stringify(theme.fontFamily.body).includes('Space Grotesk')) {
  failures.push('  ✗ fontFamily.body uses Space Grotesk — it must be display-only');
}
for (const key of ['hero', 'h1', 'h2', 'h3', 'body', 'small']) {
  eq(`fontSize.${key}`, extend.fontSize[key], tokens.typography.fontSize[key]);
}

// ── Spacing / sizing ──
eq('spacing.section-y', extend.spacing['section-y'], tokens.spacing['section-y']);
eq('maxWidth.container', extend.maxWidth.container, tokens.maxWidth.container);

// ── Radius ──
eq('borderRadius.card', extend.borderRadius.card, tokens.borderRadius.card);

// ── Shadows ──
eq('boxShadow.card', extend.boxShadow.card, tokens.boxShadow.card);
eq('boxShadow.card-hover', extend.boxShadow['card-hover'], tokens.boxShadow['card-hover']);

// ── Motion ──
eq('transitionDuration.hover', extend.transitionDuration.hover, tokens.transitionDuration.hover);
eq('keyframes.fade-in-up', extend.keyframes['fade-in-up'], tokens.motion.keyframes['fade-in-up']);
eq('keyframes.fade-in', extend.keyframes['fade-in'], tokens.motion.keyframes['fade-in']);
eq('animation.fade-in-up', extend.animation['fade-in-up'], tokens.motion.animation['fade-in-up']);
eq('animation.fade-in', extend.animation['fade-in'], tokens.motion.animation['fade-in']);

// ── Gradient (canonical string lives only in tokens; verify shape) ──
if (!tokens.gradient.signature.startsWith('linear-gradient(135deg')) {
  failures.push('  ✗ gradient.signature is not the 135deg signature gradient');
}
if (!tokens.gradient.signature.includes('#7C3AED')) {
  failures.push('  ✗ gradient.signature missing purple anchor #7C3AED');
}

if (failures.length) {
  console.error(`\nTOKEN DRIFT DETECTED (${failures.length} issue(s)):\n`);
  console.error(failures.join('\n'));
  console.error('\nFix by editing reference/design-tokens.json (the source of truth),');
  console.error('then re-run: node scripts/verify-tokens.mjs\n');
  process.exit(1);
}

console.log('✓ tokens in sync — tailwind.config.mjs matches design-tokens.json (no drift)');
process.exit(0);
