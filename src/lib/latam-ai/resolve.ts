// ============================================================
// LATAM AI Case Study — Cross-reference Resolution
// Pure functions to resolve ID references into full objects
// Updated: v4 schema migration (2026-04-29)
// ============================================================

import type {
  Source,
  Definition,
  Assumption,
  EcosystemNode,
  PrimerCard,
  StrategicClaim,
} from '../../types/latam-ai';

import {
  sources,
  definitions,
  assumptions,
  ecosystemNodes,
} from './data';

// -- Lookup maps (built once at module load) ------------------

const sourceMap = new Map<string, Source>(sources.map((s) => [s.id, s]));
const definitionMap = new Map<string, Definition>(definitions.map((d) => [d.id, d]));
const assumptionMap = new Map<string, Assumption>(assumptions.map((a) => [a.id, a]));
const nodeMap = new Map<string, EcosystemNode>(ecosystemNodes.map((n) => [n.id, n]));

// -- Resolution helpers ---------------------------------------

/** Given an array of source IDs, return the full Source objects. Unknown IDs are silently skipped. */
export function resolveSources(sourceIds: string[]): Source[] {
  return sourceIds
    .map((id) => sourceMap.get(id))
    .filter((s): s is Source => s !== undefined);
}

/** Given an array of definition IDs, return the full Definition objects. Unknown IDs are silently skipped. */
export function resolveDefinitions(definitionIds: string[]): Definition[] {
  return definitionIds
    .map((id) => definitionMap.get(id))
    .filter((d): d is Definition => d !== undefined);
}

/** Given an array of assumption IDs, return the full Assumption objects. Unknown IDs are silently skipped. */
export function resolveAssumptions(assumptionIds: string[]): Assumption[] {
  return assumptionIds
    .map((id) => assumptionMap.get(id))
    .filter((a): a is Assumption => a !== undefined);
}

/** Given an array of ecosystem node IDs, return the full EcosystemNode objects. Unknown IDs are silently skipped. */
export function resolveNodes(nodeIds: string[]): EcosystemNode[] {
  return nodeIds
    .map((id) => nodeMap.get(id))
    .filter((n): n is EcosystemNode => n !== undefined);
}

// -- Composite resolvers --------------------------------------

export interface ResolvedPrimerCard {
  card: PrimerCard;
  definitions: Definition[];
  sources: Source[];
}

/** Given a primer card, resolve all its linked definitions and sources. */
export function resolvePrimerCard(card: PrimerCard): ResolvedPrimerCard {
  return {
    card,
    definitions: resolveDefinitions(card.definitionIds),
    sources: resolveSources(card.sourceIds),
  };
}

export interface ResolvedStrategicClaim {
  claim: StrategicClaim;
  assumptions: Assumption[];
  nodes: EcosystemNode[];
  sources: Source[];
}

/** Given a strategic claim, resolve its linked assumptions, nodes, and sources. */
export function resolveStrategicClaim(claim: StrategicClaim): ResolvedStrategicClaim {
  return {
    claim,
    assumptions: resolveAssumptions(claim.relatedAssumptions),
    nodes: resolveNodes(claim.relatedNodes),
    sources: resolveSources(claim.sourceIds),
  };
}
