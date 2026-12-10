<script lang="ts">
  type TimelineItem = {
    id: string;
    phase: string;
    phaseColor: string;
    wave?: string;
    title: string;
    type: 'milestone' | 'decision' | 'gate';
    summary: string;
    details: string[];
    statusHighlight?: string;
  };

  const timeline: TimelineItem[] = [
    { id: 'start', phase: 'P0', phaseColor: 'var(--cs-muted)', title: 'Initial Artefacts', type: 'milestone', summary: 'Started with: CV, career narrative, 3 reference sites, anti-pattern list, positioning statement.',
      details: ['Sally\'s CV (games-focused — needed repositioning for AI/PM)', 'Career narrative draft (Sally-authored)', 'Visual references: Farm Rio energy, warm + colourful', 'Anti-patterns: no skill bars, no timelines, no "passionate about"', 'Target: AI/ML companies in Brazil/LATAM'], statusHighlight: 'Day 1: "The file structure IS the architecture. Get it right."' },
    { id: 'scaffold', phase: 'P1', phaseColor: 'var(--cs-purple)', wave: 'Wave 1', title: 'Project Scaffold', type: 'milestone', summary: 'Astro 5 project created. Directory structure, TypeScript, Vercel deployment, content schemas.',
      details: ['Astro 5 with Tailwind CSS + Svelte integration', 'File structure matching the brief exactly', 'Content collection schemas (Zod validation)', 'Vercel adapter configured', 'ESLint + Prettier + .gitignore'], statusHighlight: 'Build passed first time. Zero config issues.' },
    { id: 'design-system', phase: 'P1', phaseColor: 'var(--cs-purple)', wave: 'Wave 1', title: 'Design System', type: 'milestone', summary: '8 component primitives, full colour palette, signature gradient, responsive typography.',
      details: ['Container, Section, Card, Button, Tag, Heading, ColorBar, GradientText', 'Purple 50-950 scale + coral, teal, pink, yellow', 'Signature gradient: linear-gradient(135deg, #7C3AED, #EC4899, #F97316, #FBBF24)', 'clamp() responsive type (hero: 2.5rem→4.5rem)', 'Purple-tinted shadows, 16px radius, generous whitespace'] },
    { id: 'gate-1', phase: 'P1', phaseColor: 'var(--cs-purple)', title: 'Quality Gate 1', type: 'gate', summary: 'Does it build? Is the design system cohesive? Can agents find where their work goes?',
      details: ['npm run dev starts cleanly — no errors', 'All routes defined and returning layouts', 'Tailwind tokens match brief spec', 'Components flexible enough for builder to compose', 'Design feels "Farm Rio not McKinsey" — verified'], statusHighlight: 'Passed. Wave 2 greenlit.' },
    { id: 'copy', phase: 'P1', phaseColor: 'var(--cs-pink)', wave: 'Wave 2', title: 'Copy Written', type: 'milestone', summary: 'All site copy drafted: hero tagline (3 options), career narrative (3 chapters), descriptions, contact, SEO.',
      details: ['3 hero tagline options → Sally chose option C', 'Career narrative: Creative Foundation → Big-Tech Upgrade → Intentional Move', '17 shipped work descriptions', 'Section headers with personality (not "About Me")', 'Meta descriptions + OG tags'] },
    { id: 'decision-voice', phase: 'P2', phaseColor: 'var(--cs-pink)', title: 'Decision: Voice Pivot', type: 'decision', summary: 'Third person → first person. The entire site was rewritten.',
      details: ['Original brief specified third person ("Sally built...")', 'After Phase 1 review, first person felt more direct and human', 'Every section rewritten — not a find-replace', 'This was the single biggest framing decision in the project'], statusHighlight: '"It felt more direct and human. More me."' },
    { id: 'decision-skills', phase: 'P2', phaseColor: 'var(--cs-pink)', title: 'Decision: Skills Cut', type: 'decision', summary: '22 skills → 10. AI-assisted brand review said: "listing everything makes a reader trust none of it."',
      details: ['AI agent playing brand consultant role reviewed the full site', 'Recommendation: cut to 10 focused on AI product leadership', 'Removed: generic PM skills, soft skills, tools', 'Kept: Applied AI PM, GenAI Delivery, Cross-Functional, People Management'] },
    { id: 'decision-cards', phase: 'P2', phaseColor: 'var(--cs-pink)', title: 'Decision: Card Curation', type: 'decision', summary: '20 shipped work cards → 16. Merged 4 Zero Latency into 1. Removed weak entries.',
      details: ['Each card must have: verifiable link OR clear impact metric', '4 Zero Latency VR entries → 1 consolidated card', 'Removed cards without public evidence', 'Added: expandable details, ownership badges, year, role'] },
    { id: 'gate-2', phase: 'P2', phaseColor: 'var(--cs-pink)', title: 'Quality Gate 2', type: 'gate', summary: 'Does it sound like Sally? Zero clichés? Mobile-first? Gradient used consistently?',
      details: ['Read all copy aloud — sounds like a real person', 'Search for banned words (passionate, driven, leveraged) — zero found', 'Mobile review at 375px — looks intentional', 'Signature gradient: hero, cards, contact button — consistent not excessive', 'Hiring manager test: want to schedule a call? — YES'], statusHighlight: '"Read it aloud. It sounds like someone you\'d want to work with."' },
    { id: 'adversarial', phase: 'P2', phaseColor: 'var(--cs-pink)', wave: 'Wave 4 (QA)', title: 'Adversarial QA', type: 'milestone', summary: '3 independent AI testers. Content, UX, hiring manager perspective. Found 9 issues.',
      details: ['Content tester: found missing university name', 'UX tester: found empty group headers on filter, broken contact gradient', 'Hiring manager tester: confirmed positioning works, flagged form error state', '9 total issues found → all fixed before launch', 'No placeholder content anywhere'] },
    { id: 'decision-copy-gate', phase: 'P1-P2', phaseColor: 'var(--cs-orange)', title: 'Decision: Mandatory Copy Review', type: 'decision', summary: 'Every word requires Sally approval. 2 revision rounds. Opening line rewritten 3 times.',
      details: ['Copywriter produces draft → Project Lead compiles for review', 'Sally reviews, marks changes → Copywriter revises', 'Round 2: Sally approves or requests further changes', 'Opening line: "Sally did not start in a boardroom" (rejected) → "Sally\'s first product was a sound effect" (rejected) → final version approved', 'This gate was non-negotiable throughout the project'] },
    { id: 'phase3', phase: 'P3', phaseColor: 'var(--cs-orange)', title: 'Featured Project Begins', type: 'milestone', summary: 'The Market Beneath the Model — second agent team, 6 researchers, designer collaboration.',
      details: ['New team: 8 agents (data architect, 6 researchers, editor)', 'Schema designed: 11 entity types, TypeScript interfaces', '381 structured records produced', '4 Svelte interactive components built', '19 PM decisions made and applied'], statusHighlight: 'All 6 research agents delivered. Central thesis validated across 5 independent streams.' },
    { id: 'deploy', phase: 'All', phaseColor: 'oklch(60% 0.2 150)', title: 'Deployment Pipeline', type: 'milestone', summary: 'GitHub → Vercel auto-deploy. Static build, zero config, preview branches.',
      details: ['Push to main → Vercel auto-deploys in ~30s', 'Static output: no server, no database, no backend', 'Build time: ~1.5s for 8 pages', 'Preview deployments on feature branches', 'Svelte islands hydrate on client — static-first', 'HTTPS auto-provisioned by Vercel'] },
  ];

  let expandedId: string | null = $state(null);

  function toggle(id: string) {
    expandedId = expandedId === id ? null : id;
  }

  function typeIcon(type: string): string {
    switch (type) {
      case 'milestone': return '◆';
      case 'decision': return '★';
      case 'gate': return '◇';
      default: return '•';
    }
  }

  function typeLabel(type: string): string {
    switch (type) {
      case 'milestone': return 'Milestone';
      case 'decision': return 'Decision';
      case 'gate': return 'Quality Gate';
      default: return '';
    }
  }
</script>

<div class="timeline">
  {#each timeline as item}
    {@const isExpanded = expandedId === item.id}
    <div class="timeline-item" class:is-expanded={isExpanded}>
      <!-- Left rail -->
      <div class="timeline-rail">
        <div class="timeline-dot" style="background:{item.phaseColor};">
          <span class="dot-icon">{typeIcon(item.type)}</span>
        </div>
        <div class="timeline-line"></div>
      </div>

      <!-- Content -->
      <div
        class="timeline-content"
        onclick={() => toggle(item.id)}
        onkeydown={(e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(item.id); }}}
        role="button"
        tabindex="0"
      >
        <div class="timeline-header">
          <div class="timeline-meta">
            <span class="timeline-phase" style="color:{item.phaseColor};">{item.phase}</span>
            {#if item.wave}
              <span class="timeline-wave">{item.wave}</span>
            {/if}
            <span class="timeline-type" class:type-decision={item.type === 'decision'} class:type-gate={item.type === 'gate'}>{typeLabel(item.type)}</span>
          </div>
          <h3 class="timeline-title">{item.title}</h3>
          <p class="timeline-summary">{item.summary}</p>
        </div>

        <!-- Expandable details -->
        <div class="timeline-details" class:expanded={isExpanded}>
          <div class="details-inner">
            <ul class="details-list">
              {#each item.details as detail}
                <li>{detail}</li>
              {/each}
            </ul>
            {#if item.statusHighlight}
              <div class="status-highlight">
                <p class="highlight-label">From the build log</p>
                <p class="highlight-text">{item.statusHighlight}</p>
              </div>
            {/if}
          </div>
        </div>

        <div class="expand-hint">
          <span class="expand-text">{isExpanded ? 'Less' : 'Details'}</span>
          <span class="expand-arrow" class:rotated={isExpanded}>↓</span>
        </div>
      </div>
    </div>
  {/each}
</div>

<style>
  .timeline {
    display: flex;
    flex-direction: column;
    gap: 0;
  }

  .timeline-item {
    display: grid;
    grid-template-columns: 40px 1fr;
    gap: 16px;
  }

  .timeline-rail {
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .timeline-dot {
    width: 28px;
    height: 28px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .dot-icon {
    color: white;
    font-size: 12px;
  }

  .timeline-line {
    width: 2px;
    flex: 1;
    background: linear-gradient(180deg, rgba(124,58,237,0.2), rgba(124,58,237,0.05));
    margin-top: 4px;
  }

  .timeline-content {
    background: var(--cs-surface);
    border: 1px solid var(--cs-border);
    border-radius: var(--cs-radius);
    padding: 20px 24px;
    margin-bottom: 12px;
    cursor: pointer;
    transition: border-color 0.2s, box-shadow 0.2s;
  }

  .timeline-content:hover {
    border-color: var(--cs-purple);
    box-shadow: 0 2px 8px rgba(124,58,237,0.06);
  }

  .timeline-item.is-expanded .timeline-content {
    border-color: var(--cs-purple);
  }

  .timeline-meta {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
  }

  .timeline-phase {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }

  .timeline-wave {
    font-size: 10px;
    color: var(--cs-muted);
    letter-spacing: 0.06em;
  }

  .timeline-type {
    font-size: 10px;
    font-weight: 600;
    padding: 2px 7px;
    border-radius: var(--cs-radius-tag);
    background: var(--cs-purple-dim);
    color: var(--cs-purple);
  }

  .timeline-type.type-decision {
    background: var(--cs-pink-dim);
    color: var(--cs-pink);
  }

  .timeline-type.type-gate {
    background: var(--cs-orange-dim);
    color: var(--cs-orange);
  }

  .timeline-title {
    font-family: 'Syne', sans-serif;
    font-size: 16px;
    font-weight: 600;
    margin-bottom: 6px;
  }

  .timeline-summary {
    font-size: 14px;
    line-height: 1.6;
    color: var(--cs-muted);
  }

  .timeline-details {
    max-height: 0;
    overflow: hidden;
    transition: max-height 0.4s ease, opacity 0.3s ease;
    opacity: 0;
  }

  .timeline-details.expanded {
    max-height: 600px;
    opacity: 1;
  }

  .details-inner {
    padding-top: 16px;
    margin-top: 12px;
    border-top: 1px dashed var(--cs-border);
  }

  .details-list {
    list-style: none;
    padding: 0;
    margin: 0 0 12px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .details-list li {
    font-size: 13px;
    line-height: 1.55;
    color: var(--cs-text);
    padding-left: 16px;
    position: relative;
  }

  .details-list li::before {
    content: '•';
    position: absolute;
    left: 0;
    color: var(--cs-purple);
  }

  .status-highlight {
    margin-top: 12px;
    padding: 12px 16px;
    background: var(--cs-purple-dim);
    border-radius: var(--cs-radius-sm);
    border-left: 2px solid var(--cs-purple);
  }

  .highlight-label {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--cs-purple);
    margin-bottom: 4px;
  }

  .highlight-text {
    font-size: 13px;
    font-style: italic;
    color: var(--cs-text);
    line-height: 1.5;
  }

  .expand-hint {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-top: 10px;
    font-size: 12px;
    color: var(--cs-muted);
  }

  .expand-arrow {
    display: inline-block;
    transition: transform 0.2s;
  }

  .expand-arrow.rotated {
    transform: rotate(180deg);
  }

  @media (max-width: 768px) {
    .timeline-item {
      grid-template-columns: 28px 1fr;
      gap: 12px;
    }

    .timeline-dot {
      width: 24px;
      height: 24px;
    }

    .timeline-content {
      padding: 16px 18px;
    }
  }
</style>
