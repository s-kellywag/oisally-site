import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import resolveConfig from 'tailwindcss/resolveConfig.js';

// ─────────────────────────────────────────────────────────────────────────────
// tokens-sync.test.ts — asserts representative design tokens are present and
// consistent between reference/design-tokens.json (the canonical source)
// and the resolved Tailwind theme derived from it. Complements the exhaustive
// drift guard in scripts/verify-tokens.mjs.
// ─────────────────────────────────────────────────────────────────────────────

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..', '..', '..'); // src/lib/design-tokens/__tests__ -> repo root

const tokens = JSON.parse(
  readFileSync(join(root, 'reference', 'design-tokens.json'), 'utf8'),
);

async function loadTheme() {
  const { default: userConfig } = await import(
    pathToFileURL(join(root, 'tailwind.config.mjs')).href
  );
  // resolveConfig may be exported as a callable default or wrapped in a
  // { default } namespace object depending on the interop; normalise at runtime.
  const resolve = (
    typeof resolveConfig === 'function'
      ? resolveConfig
      : (resolveConfig as { default: typeof resolveConfig }).default
  ) as typeof resolveConfig;
  return resolve(userConfig).theme;
}

describe('design tokens ↔ tailwind config sync', () => {
  it('purple-500 anchor is #7C3AED in both tokens and config', async () => {
    const theme = await loadTheme();
    expect(tokens.color.purple['500']).toBe('#7C3AED');
    expect(theme.colors.purple['500']).toBe('#7C3AED');
    expect(theme.colors.purple['500']).toBe(tokens.color.purple['500']);
  });

  it('display font is Space Grotesk and body never reintroduces Inter/Space Grotesk', async () => {
    const theme = await loadTheme();
    expect(tokens.typography.fontFamily.display).toEqual(theme.fontFamily.display);
    expect(theme.fontFamily.display[0]).toBe('"Space Grotesk"');
    expect(theme.fontFamily.body[0]).toBe('"Plus Jakarta Sans"');
    // Font-drift decision guard.
    expect(JSON.stringify(theme.fontFamily.body)).not.toContain('Inter');
    expect(JSON.stringify(theme.fontFamily.body)).not.toContain('Space Grotesk');
  });

  it('card radius is 16px in both tokens and config', async () => {
    const theme = await loadTheme();
    expect(tokens.borderRadius.card).toBe('16px');
    expect(theme.borderRadius.card).toBe(tokens.borderRadius.card);
  });

  it('signature gradient is the canonical 135deg purple→pink→coral→yellow stack', () => {
    expect(tokens.gradient.signature).toBe(
      'linear-gradient(135deg, #7C3AED, #EC4899, #F97316, #FBBF24)',
    );
  });

  it('purple-tinted card shadows match between tokens and config', async () => {
    const theme = await loadTheme();
    expect(theme.boxShadow.card).toBe(tokens.boxShadow.card);
    expect(theme.boxShadow['card-hover']).toBe(tokens.boxShadow['card-hover']);
  });

  it('registers a named accent set per case study with a display font', () => {
    for (const study of ['coffee', 'running-ai', 'latam-ai']) {
      expect(tokens.accents[study]).toBeDefined();
      expect(tokens.accents[study].displayFont).toBeTruthy();
      expect(tokens.accents[study].colors).toBeTruthy();
    }
    expect(tokens.accents.coffee.colors.accent).toBe('#2F8F4E');
  });
});
