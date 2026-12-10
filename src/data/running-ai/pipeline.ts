
export interface PipelineStep {
  /** short kicker, e.g. "Stage 0", "CP 1", "Publish" */
  k: string;
  /** node name, e.g. "Outline", "Spine" */
  n: string;
  /** node type — drives styling (stage = solid, cp = checkpoint/dashed) */
  t: 'stage' | 'cp';
  /** detail description shown when the node is tapped */
  d: string;
  /** only CP 1 — surfaces the "9 → 6 sections" chip */
  cut?: true;
}

export const steps: PipelineStep[] = [
  { k: 'Stage 0', n: 'Outline', t: 'stage', d: 'Orchestrator + Narrative Lead → STAGE-0-OUTLINE.md (the spine & section map).' },
  { k: 'CP 1', n: 'Spine', t: 'cp', d: 'I approved the spine — and asked to cut the length.', cut: true },
  { k: 'Stage 1', n: 'Copy', t: 'stage', d: 'Narrative Lead + Voice Guardian + Editor + Privacy → STAGE-1-COPY.md.' },
  { k: 'CP 2', n: 'Copy', t: 'cp', d: 'I reviewed, edited, and approved the copy & voice — with my own line edits.' },
  { k: 'Stage 2', n: 'Design', t: 'stage', d: 'UX + Visual + Front-End → the design spec and a working prototype.' },
  { k: 'CP 3', n: 'Design', t: 'cp', d: 'Design & interactions approved.' },
  { k: 'Stage 3', n: 'Build', t: 'stage', d: 'Front-End builds the page + Svelte islands.' },
  { k: 'Stage 4', n: 'QA', t: 'stage', d: 'Privacy/fact + dual-audience + accessibility QA.' },
  { k: 'CP 4', n: 'Final', t: 'cp', d: 'Final sign-off before publish.' },
  { k: 'Publish', n: 'Live', t: 'stage', d: 'It ships — owned, not disowned.' },
];
