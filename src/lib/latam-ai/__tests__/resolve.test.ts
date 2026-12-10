import { describe, it, expect } from 'vitest';
import {
  resolveSources,
  resolveDefinitions,
  resolveAssumptions,
  resolveNodes,
  resolvePrimerCard,
  resolveStrategicClaim,
} from '../resolve';
import { sources, primerCards, strategicClaims } from '../data';

describe('resolveSources', () => {
  it('resolves a known source ID to the correct source object', () => {
    const result = resolveSources(['bcb-pix-report-2024']);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('bcb-pix-report-2024');
    expect(result[0].publisher).toBe('Banco Central do Brasil');
  });

  it('returns empty array for non-existent IDs', () => {
    const result = resolveSources(['does-not-exist', 'also-fake']);
    expect(result).toEqual([]);
  });

  it('skips non-existent IDs while returning valid ones', () => {
    const result = resolveSources(['bcb-pix-report-2024', 'nonexistent']);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('bcb-pix-report-2024');
  });

  it('returns empty array for empty input', () => {
    expect(resolveSources([])).toEqual([]);
  });
});

describe('resolveDefinitions', () => {
  it('resolves a known definition ID', () => {
    const result = resolveDefinitions(['pix']);
    expect(result).toHaveLength(1);
    expect(result[0].term).toBe('Pix');
  });

  it('returns empty array for non-existent IDs', () => {
    expect(resolveDefinitions(['nonexistent'])).toEqual([]);
  });
});

describe('resolveAssumptions', () => {
  it('resolves a known assumption ID', () => {
    const result = resolveAssumptions(['pix-monetization-assumption']);
    expect(result).toHaveLength(1);
    expect(result[0].theme).toBe('monetization');
  });

  it('returns empty array for non-existent IDs', () => {
    expect(resolveAssumptions(['nonexistent'])).toEqual([]);
  });
});

describe('resolveNodes', () => {
  it('resolves a known node ID', () => {
    const result = resolveNodes(['pix-payment-system']);
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Pix');
  });

  it('returns empty array for non-existent IDs', () => {
    expect(resolveNodes(['nonexistent'])).toEqual([]);
  });
});

describe('resolvePrimerCard', () => {
  it('resolves linked definitions and sources for a primer card', () => {
    const card = primerCards.find((c) => c.id === 'pix-creator-monetization')!;
    expect(card).toBeDefined();

    const resolved = resolvePrimerCard(card);

    expect(resolved.card).toBe(card);
    expect(resolved.definitions.length).toBeGreaterThan(0);
    expect(resolved.definitions[0].id).toBe('pix');
    expect(resolved.sources.length).toBeGreaterThan(0);
    expect(resolved.sources.every((s) => typeof s.id === 'string')).toBe(true);
  });

  it('handles a card with empty definitionIds gracefully', () => {
    const card = primerCards.find((c) => c.definitionIds.length === 0)!;
    expect(card).toBeDefined();

    const resolved = resolvePrimerCard(card);
    expect(resolved.definitions).toEqual([]);
    expect(resolved.sources.length).toBeGreaterThan(0);
  });
});

describe('resolveStrategicClaim', () => {
  it('resolves linked assumptions, nodes, and sources for a strategic claim', () => {
    const claim = strategicClaims.find((c) => c.id === 'pix-bypasses-platform-economics')!;
    expect(claim).toBeDefined();

    const resolved = resolveStrategicClaim(claim);

    expect(resolved.claim).toBe(claim);
    expect(resolved.assumptions.length).toBeGreaterThan(0);
    expect(resolved.assumptions[0].id).toBe('pix-monetization-assumption');
    expect(resolved.nodes.length).toBeGreaterThan(0);
    expect(resolved.nodes.some((n) => n.id === 'pix-payment-system')).toBe(true);
    expect(resolved.sources.length).toBeGreaterThan(0);
  });
});
