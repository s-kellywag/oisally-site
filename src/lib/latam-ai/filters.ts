// ============================================================
// LATAM AI Case Study — Filtering Logic
// Pure functions for the ecosystem explorer filter system
// Updated: v4 schema migration (2026-04-29)
// ============================================================

import type {
  EcosystemNode,
  ConfidenceLevel,
  EvidenceStatus,
} from '../../types/latam-ai';

export interface ActiveFilters {
  nodeType?: string[];
  workflowStage?: string[];
  userServed?: string[];
  creativeSector?: string[];
  aiCapability?: string[];
  confidenceLevel?: string[];
  evidenceStatus?: string[];
  country?: string[];
}

/**
 * Return the values of a given filter dimension from a single node.
 * Scalar fields are returned as single-element arrays for uniform handling.
 */
function getNodeValues(node: EcosystemNode, dimension: keyof ActiveFilters): string[] {
  switch (dimension) {
    case 'nodeType':
      return [node.nodeType];
    case 'workflowStage':
      return node.workflowStage as string[];
    case 'userServed':
      return node.userServed as string[];
    case 'creativeSector':
      return node.creativeSector as string[];
    case 'aiCapability':
      return node.aiCapability as string[];
    case 'confidenceLevel':
      return [node.confidenceLevel];
    case 'evidenceStatus':
      return node.evidenceStatus ? [node.evidenceStatus] : [];
    case 'country':
      return [node.country];
    default:
      return [];
  }
}

/**
 * Check whether a node matches a single filter dimension.
 * A node matches if ANY of its values for that dimension appear in the selected filter values (OR logic within a group).
 */
function nodeMatchesDimension(
  node: EcosystemNode,
  dimension: keyof ActiveFilters,
  selectedValues: string[],
): boolean {
  if (selectedValues.length === 0) return true;
  const nodeValues = getNodeValues(node, dimension);
  return nodeValues.some((v) => selectedValues.includes(v));
}

/**
 * Return nodes matching ALL active filters (AND logic across groups, OR within a group).
 * Dimensions with empty or missing arrays are treated as "no filter" (match all).
 */
export function filterNodes(nodes: EcosystemNode[], filters: ActiveFilters): EcosystemNode[] {
  const activeDimensions = (Object.keys(filters) as (keyof ActiveFilters)[]).filter(
    (key) => {
      const values = filters[key];
      return values !== undefined && values.length > 0;
    },
  );

  if (activeDimensions.length === 0) return nodes;

  return nodes.filter((node) =>
    activeDimensions.every((dimension) =>
      nodeMatchesDimension(node, dimension, filters[dimension]!),
    ),
  );
}

/**
 * Get all unique values for a given filter dimension from the dataset.
 * Returns a sorted array of unique string values.
 */
export function getFilterValues(
  nodes: EcosystemNode[],
  dimension: keyof ActiveFilters,
): string[] {
  const valueSet = new Set<string>();
  for (const node of nodes) {
    for (const value of getNodeValues(node, dimension)) {
      valueSet.add(value);
    }
  }
  return [...valueSet].sort();
}

/**
 * Get counts per filter value (e.g. "music" => 5 nodes).
 * A node is counted once per value it contains in the given dimension.
 */
export function getFilterCounts(
  nodes: EcosystemNode[],
  dimension: keyof ActiveFilters,
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const node of nodes) {
    for (const value of getNodeValues(node, dimension)) {
      counts[value] = (counts[value] ?? 0) + 1;
    }
  }
  return counts;
}
