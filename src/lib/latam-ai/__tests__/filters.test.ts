import { describe, it, expect } from 'vitest';
import { filterNodes, getFilterValues, getFilterCounts } from '../filters';
import { ecosystemNodes } from '../data';

describe('filterNodes', () => {
  it('returns all nodes when filters are empty', () => {
    const result = filterNodes(ecosystemNodes, {});
    expect(result).toHaveLength(ecosystemNodes.length);
  });

  it('filters by a single dimension (nodeType)', () => {
    const result = filterNodes(ecosystemNodes, { nodeType: ['platform'] });
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((n) => n.nodeType === 'platform')).toBe(true);
  });

  it('filters by a single dimension (country)', () => {
    const result = filterNodes(ecosystemNodes, { country: ['Global'] });
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((n) => n.country === 'Global')).toBe(true);
  });

  it('OR logic within a dimension — nodeType platform OR tool', () => {
    const result = filterNodes(ecosystemNodes, { nodeType: ['platform', 'tool'] });
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((n) => n.nodeType === 'platform' || n.nodeType === 'tool')).toBe(true);
  });

  it('AND logic across dimensions narrows results', () => {
    const byType = filterNodes(ecosystemNodes, { nodeType: ['platform'] });
    const byTypeAndSector = filterNodes(ecosystemNodes, {
      nodeType: ['platform'],
      creativeSector: ['music'],
    });
    expect(byTypeAndSector.length).toBeLessThanOrEqual(byType.length);
    expect(
      byTypeAndSector.every(
        (n) => n.nodeType === 'platform' && n.creativeSector.includes('music'),
      ),
    ).toBe(true);
  });

  it('filters by array field (creativeSector) using OR within group', () => {
    const result = filterNodes(ecosystemNodes, { creativeSector: ['music'] });
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((n) => n.creativeSector.includes('music'))).toBe(true);
  });

  it('returns empty array when no nodes match', () => {
    const result = filterNodes(ecosystemNodes, { country: ['Antarctica'] });
    expect(result).toEqual([]);
  });

  it('ignores dimensions with empty arrays', () => {
    const result = filterNodes(ecosystemNodes, { nodeType: [], country: [] });
    expect(result).toHaveLength(ecosystemNodes.length);
  });
});

describe('getFilterValues', () => {
  it('returns unique nodeType values', () => {
    const values = getFilterValues(ecosystemNodes, 'nodeType');
    expect(values.length).toBeGreaterThan(0);
    // Check uniqueness
    expect(new Set(values).size).toBe(values.length);
  });

  it('returns sorted values', () => {
    const values = getFilterValues(ecosystemNodes, 'nodeType');
    const sorted = [...values].sort();
    expect(values).toEqual(sorted);
  });

  it('returns unique creativeSector values across all nodes', () => {
    const values = getFilterValues(ecosystemNodes, 'creativeSector');
    expect(values).toContain('music');
    expect(new Set(values).size).toBe(values.length);
  });

  it('returns unique country values', () => {
    const values = getFilterValues(ecosystemNodes, 'country');
    expect(values).toContain('Brazil');
  });
});

describe('getFilterCounts', () => {
  it('returns correct counts for nodeType', () => {
    const counts = getFilterCounts(ecosystemNodes, 'nodeType');
    // Sum of all counts should equal total node count (each node has exactly one nodeType)
    const total = Object.values(counts).reduce((sum, c) => sum + c, 0);
    expect(total).toBe(ecosystemNodes.length);
  });

  it('returns counts for creativeSector where nodes can appear in multiple sectors', () => {
    const counts = getFilterCounts(ecosystemNodes, 'creativeSector');
    expect(counts['music']).toBeGreaterThan(0);
    // Sum can exceed node count because nodes can belong to multiple sectors
    const total = Object.values(counts).reduce((sum, c) => sum + c, 0);
    expect(total).toBeGreaterThanOrEqual(ecosystemNodes.length);
  });

  it('returns counts for confidenceLevel', () => {
    const counts = getFilterCounts(ecosystemNodes, 'confidenceLevel');
    const total = Object.values(counts).reduce((sum, c) => sum + c, 0);
    expect(total).toBe(ecosystemNodes.length);
  });
});
