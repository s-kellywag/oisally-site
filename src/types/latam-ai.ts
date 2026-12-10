// ============================================================
// LATAM AI Case Study — TypeScript Interfaces
// Generated from: src/data/latam-ai/
// Updated: v4 schema migration (2026-04-29)
// ============================================================

// ── Shared Enums ─────────────────────────────────────────────

export type ConfidenceLevel = "high" | "medium" | "low" | "unknown";

export type EvidenceStatus =
  | "validated-claim"
  | "emerging-hypothesis"
  | "open-question"
  | "contradictory-signal"
  | "product-opportunity"
  | "risk-constraint";

export type SourceType =
  | "government"
  | "academic"
  | "industry"
  | "news"
  | "investor"
  | "interview"
  | "dataset"
  | "legal"
  | "ngo";

export type NodeType =
  | "platform"
  | "tool"
  | "policy"
  | "creative-sector"
  | "workflow"
  | "company"
  | "institution"
  | "monetization-rail"
  | "opportunity";

export type UserServed =
  | "consumer"
  | "creator"
  | "agency"
  | "creative-professional"
  | "institution"
  | "brand"
  | "platform";

export type WorkflowStage =
  | "ideation"
  | "production"
  | "editing"
  | "localization"
  | "publishing"
  | "distribution"
  | "monetization"
  | "rights-management"
  | "analytics"
  | "operations";

export type AiCapability =
  | "generation"
  | "editing"
  | "analytics"
  | "recommendation"
  | "automation"
  | "localization"
  | "rights-management"
  | "attribution";

export type CreativeSectorId =
  | "music"
  | "audiovisual"
  | "games"
  | "advertising"
  | "design"
  | "fashion"
  | "publishing"
  | "education"
  | "social-commerce";

export type PlatformType =
  | "social"
  | "messaging"
  | "video"
  | "music"
  | "commerce"
  | "payments"
  | "productivity"
  | "ai-tool"
  | "marketplace";

export type AiExposure = "high" | "medium" | "low";

export type CreatorProfessionalization = "formal" | "mixed" | "informal";

export type FieldNoteType =
  | "observation"
  | "hypothesis-shift"
  | "gap-identified"
  | "methodology-note"
  | "surprise"
  | "correction";

export type FilterPriority = "P0" | "P1" | "P2";

// ── sources.json ─────────────────────────────────────────────

export interface Source {
  id: string;
  title: string;
  publisher: string;
  /** ISO date string: full date, "YYYY-MM", "YYYY", or "n.d." */
  datePublished: string;
  /** ISO date string (YYYY-MM-DD) */
  dateAccessed: string;
  url: string;
  sourceType: SourceType;
  geography: string[];
  reliability: ConfidenceLevel;
  limitations: string;
  reuseNotes?: string;
}

// ── definitions.json ─────────────────────────────────────────

export interface Definition {
  id: string;
  term: string;
  definition: string;
  brazilContext?: string;
  usComparison?: string;
  sourceIds: string[];
}

// ── filters.json ─────────────────────────────────────────────

export interface FilterValue {
  id: string;
  label: string;
  description?: string;
}

export interface FilterGroup {
  id: string;
  label: string;
  priority: FilterPriority;
  values: FilterValue[];
}

export interface FiltersData {
  filterGroups: FilterGroup[];
}

// ── assumptions.json ─────────────────────────────────────────

export interface Assumption {
  id: string;
  /** Must match a theme filter value ID from filters.json */
  theme: string;
  usAssumption: string;
  brazilComplication: string;
  globalComparison: string[];
  productImplication: string;
  /** Primer card IDs from primerCards.json */
  relatedCards: string[];
  confidenceLevel: ConfidenceLevel;
  evidenceStatus?: EvidenceStatus;
  lastReviewed?: string;
  sourceIds: string[];
}

// ── primerCards.json ─────────────────────────────────────────

export interface PrimerCard {
  id: string;
  title: string;
  usLens: string;
  brazilLens: string;
  globalContext: string;
  whyItMatters: string;
  /** Definition IDs from definitions.json */
  definitionIds: string[];
  openQuestions: string[];
  confidenceLevel: ConfidenceLevel;
  evidenceStatus?: EvidenceStatus;
  lastReviewed?: string;
  sourceIds: string[];
}

// ── ecosystemNodes.json ───────────────────────────────────────

export interface EcosystemNode {
  id: string;
  name: string;
  nodeType: NodeType;
  country: string;
  region?: string;
  userServed: UserServed[];
  workflowStage: WorkflowStage[];
  aiCapability: AiCapability[];
  creativeSector: CreativeSectorId[];
  brazilSpecificRelevance: string;
  usComparison?: string;
  productImplication: string;
  confidenceLevel: ConfidenceLevel;
  evidenceStatus?: EvidenceStatus;
  lastReviewed?: string;
  sourceIds: string[];
}

// ── creativeSectors.json ──────────────────────────────────────

export interface CreativeSector {
  id: CreativeSectorId;
  name: string;
  description: string;
  economicSignificance?: string;
  aiExposure: AiExposure;
  creatorProfessionalization: CreatorProfessionalization;
  sourceIds: string[];
}

// ── platforms.json ───────────────────────────────────────────

export interface Platform {
  id: string;
  name: string;
  platformType: PlatformType;
  brazilPenetration?: string;
  creatorRelevance: string;
  aiIntegration?: string;
  sourceIds: string[];
}

// ── policyIssues.json ────────────────────────────────────────

export interface PolicyIssue {
  id: string;
  title: string;
  description: string;
  brazilStatus: string;
  usComparison: string;
  productImplication: string;
  legalCaveat?: string;
  /** Definition IDs from definitions.json */
  definitionIds: string[];
  confidenceLevel: ConfidenceLevel;
  evidenceStatus?: EvidenceStatus;
  lastReviewed?: string;
  sourceIds: string[];
}

// ── strategicClaims.json ─────────────────────────────────────

export interface StrategicClaim {
  id: string;
  claim: string;
  evidence: string;
  productImplication: string;
  whatWouldChangeThis: string;
  confidenceLevel: ConfidenceLevel;
  evidenceStatus?: EvidenceStatus;
  lastReviewed?: string;
  /** Assumption IDs from assumptions.json */
  relatedAssumptions: string[];
  /** Ecosystem node IDs from ecosystemNodes.json */
  relatedNodes: string[];
  sourceIds: string[];
}

// ── fieldNotes.json ──────────────────────────────────────────

export interface FieldNote {
  id: string;
  /** ISO date string (YYYY-MM-DD) */
  date: string;
  type: FieldNoteType;
  title: string;
  content: string;
  /** Strategic claim IDs from strategicClaims.json */
  relatedClaims?: string[];
  sourceIds?: string[];
}

// ── Loader return types (for Astro data fetching) ────────────

export type SourcesData = Source[];
export type DefinitionsData = Definition[];
export type AssumptionsData = Assumption[];
export type PrimerCardsData = PrimerCard[];
export type EcosystemNodesData = EcosystemNode[];
export type CreativeSectorsData = CreativeSector[];
export type PlatformsData = Platform[];
export type PolicyIssuesData = PolicyIssue[];
export type StrategicClaimsData = StrategicClaim[];
export type FieldNotesData = FieldNote[];
