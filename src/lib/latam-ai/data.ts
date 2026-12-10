// ============================================================
// LATAM AI Case Study — Data Layer
// Typed re-exports of all 11 JSON datasets
// Updated: v4 schema migration (2026-04-29)
// ============================================================

import type {
  Source,
  Definition,
  FiltersData,
  Assumption,
  PrimerCard,
  EcosystemNode,
  CreativeSector,
  Platform,
  PolicyIssue,
  StrategicClaim,
  FieldNote,
} from '../../types/latam-ai';

import sourcesData from '../../data/latam-ai/sources.json';
import definitionsData from '../../data/latam-ai/definitions.json';
import filtersData from '../../data/latam-ai/filters.json';
import assumptionsData from '../../data/latam-ai/assumptions.json';
import primerCardsData from '../../data/latam-ai/primerCards.json';
import ecosystemNodesData from '../../data/latam-ai/ecosystemNodes.json';
import creativeSectorsData from '../../data/latam-ai/creativeSectors.json';
import platformsData from '../../data/latam-ai/platforms.json';
import policyIssuesData from '../../data/latam-ai/policyIssues.json';
import strategicClaimsData from '../../data/latam-ai/strategicClaims.json';
import fieldNotesData from '../../data/latam-ai/fieldNotes.json';

export const sources: Source[] = sourcesData as Source[];
export const definitions: Definition[] = definitionsData as Definition[];
export const filters: FiltersData = filtersData as FiltersData;
export const assumptions: Assumption[] = assumptionsData as Assumption[];
export const primerCards: PrimerCard[] = primerCardsData as PrimerCard[];
export const ecosystemNodes: EcosystemNode[] = ecosystemNodesData as EcosystemNode[];
export const creativeSectors: CreativeSector[] = creativeSectorsData as CreativeSector[];
export const platforms: Platform[] = platformsData as Platform[];
export const policyIssues: PolicyIssue[] = policyIssuesData as PolicyIssue[];
export const strategicClaims: StrategicClaim[] = strategicClaimsData as StrategicClaim[];
export const fieldNotes: FieldNote[] = fieldNotesData as FieldNote[];
