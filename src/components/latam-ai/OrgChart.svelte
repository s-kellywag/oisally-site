<script lang="ts">
  type Agent = {
    id: string;
    name: string;
    wave: string;
    waveColor: string;
    role: string;
    deliverables: string[];
    qualityBar: string;
  };

  const agents: Agent[] = [
    { id: 'project-lead', name: 'Project Lead', wave: 'Always Active', waveColor: 'var(--cs-pink)', role: 'Orchestrated the full team. Owned the task list, assigned work, reviewed every deliverable, made judgement calls when agents faced ambiguity. Ran quality gates between waves — nothing moved to the next wave without passing review.', deliverables: ['Task assignments for all agents', 'Quality gate reviews (4 gates)', 'Conflict resolution between agents', 'Escalation decisions to Sally'], qualityBar: 'Does the site, as a complete artefact, make a hiring manager want to meet Sally?' },
    { id: 'sally-proxy', name: 'Sally Proxy', wave: 'Always Active', waveColor: 'var(--cs-pink)', role: 'Single source of truth about Sally — career facts, key numbers, tone preferences, what can and cannot be shared publicly. Other agents asked the proxy instead of guessing. Prevented misrepresentation.', deliverables: ['Career fact verification for all agents', 'Tone and voice guidance', 'Confidentiality checks (Apple/Microsoft)', 'Context answers for 20+ agent questions'], qualityBar: 'Would Sally recognise herself in every word on this site?' },
    { id: 'architect', name: 'Architect', wave: 'Wave 1', waveColor: 'var(--cs-purple)', role: 'Scaffolded the Astro 5 project from scratch. Set up directory structure, TypeScript config, Vercel deployment, content collection schemas, i18n routing, form handling, ESLint/Prettier. Defined the file architecture that every other agent built into.', deliverables: ['Astro 5 project scaffold', 'Directory structure (pages, components, layouts, content, data)', 'Vercel deployment config', 'Content collection schemas with Zod validation', 'showcase.json data structure', 'README.md for GitHub'], qualityBar: 'Does npm run dev start cleanly? Can every agent find where their work goes?' },
    { id: 'design-system', name: 'Design System', wave: 'Wave 1', waveColor: 'var(--cs-purple)', role: 'Built the visual foundation. Extended Tailwind config with full token system — colours, typography, spacing, shadows. Created 8 reusable component primitives. Defined the signature gradient that ties the site together.', deliverables: ['Tailwind config with full colour scale (purple 50-950, coral, teal, pink, yellow)', '8 Astro components (Container, Section, Card, Button, Tag, Heading, ColorBar, GradientText)', 'Typography system with clamp() responsive sizes', 'Signature gradient: linear-gradient(135deg, #7C3AED, #EC4899, #F97316, #FBBF24)', 'WCAG AA contrast verification'], qualityBar: 'Bold and colourful, not chaotic. Does it feel tasteful to someone who was a Design Lead?' },
    { id: 'copywriter', name: 'Copywriter', wave: 'Wave 2', waveColor: 'var(--cs-pink)', role: 'Wrote every word a human reads on the site. Hero tagline (3 options presented), career narrative in 3 chapters, shipped work descriptions, section headers, contact copy, meta/SEO copy. All in Sally\'s voice — warm, direct, playful, confident.', deliverables: ['Hero tagline (3 options → Sally chose)', 'Career narrative: 3 chapters, ~500 words', 'Section headers with personality', '17 shipped work descriptions', 'Contact section copy', 'Meta descriptions and OG tags'], qualityBar: 'Read it aloud. Does it sound like a real person? Zero clichés. No "passionate" or "leveraged."' },
    { id: 'builder', name: 'Builder', wave: 'Wave 2', waveColor: 'var(--cs-pink)', role: 'Assembled the site from design system components and content. Built every page section, navigation, scroll animations, responsive layout, contact form with AJAX submission. Made it work beautifully on a phone.', deliverables: ['7-section single-page layout', 'Sticky nav with scroll state + mobile hamburger', 'Scroll-triggered reveal animations', 'Shipped work grid with category filtering', 'Contact form with Web3Forms AJAX', 'Responsive at 375px, 768px, 1024px, 1280px'], qualityBar: 'Looks intentional at 375px on an iPhone SE. No horizontal scroll. Lighthouse > 95.' },
    { id: 'integrator', name: 'Integrator', wave: 'Wave 3', waveColor: 'var(--cs-orange)', role: 'Merged the approved copy into the built pages. Ensured content rendered correctly in components. Verified all showcase items displayed from JSON data. Connected all the pieces into a coherent whole.', deliverables: ['Copy integrated into all page sections', 'Showcase data rendering verified (17 items)', 'Content collection files populated', 'All links and CTAs working'], qualityBar: 'Does every section tell a coherent story from hero to contact?' },
    { id: 'qa', name: 'QA', wave: 'Wave 4', waveColor: 'oklch(60% 0.2 150)', role: 'Final quality pass across everything. Content review for accuracy and tone. Technical audit for accessibility, performance, and SEO. Competitive review against 3-5 peer portfolios. The last line of defence before this represents Sally to the world.', deliverables: ['Content accuracy check (all claims vs CV)', 'Accessibility audit (WCAG AA)', 'Performance audit (Lighthouse)', 'Keyboard navigation test', 'Screen reader test on hero + contact', 'Mobile screenshot review at 4 breakpoints', '3 independent adversarial testers'], qualityBar: 'The hiring manager test: Series B AI startup in São Paulo. 30 seconds on phone. Want to schedule a call?' },
  ];

  let expandedId: string | null = $state(null);

  function toggle(id: string) {
    expandedId = expandedId === id ? null : id;
  }
</script>

<div class="org-chart">
  <!-- Sally -->
  <div class="org-sally">
    <p class="org-wave-label" style="color:var(--cs-purple);">Product Owner &amp; CEO</p>
    <p class="org-agent-name" style="font-size:18px;">Sally Kellaway</p>
    <p class="org-agent-desc">Brief, team design, quality gates, all decisions, final approval</p>
  </div>

  <div class="org-connector"></div>

  <!-- Management layer -->
  <div class="org-row">
    {#each agents.filter(a => a.wave === 'Always Active') as agent}
      {@const isExpanded = expandedId === agent.id}
      <div class="org-agent-wrapper">
        <div
          class="org-agent-card"
          class:is-active={isExpanded}
          style="border-top-color: {agent.waveColor};"
          onclick={() => toggle(agent.id)}
          onkeydown={(e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(agent.id); }}}
          role="button"
          tabindex="0"
        >
          <p class="org-wave-label" style="color:{agent.waveColor};">{agent.wave}</p>
          <p class="org-agent-name">{agent.name}</p>
          <span class="org-expand-hint">{isExpanded ? '−' : '+'}</span>
        </div>
        <div class="org-detail" class:expanded={isExpanded}>
          <div class="org-detail-inner">
            <p class="detail-role">{agent.role}</p>
            <div class="detail-section">
              <p class="detail-label">Deliverables</p>
              <ul class="detail-list">
                {#each agent.deliverables as item}
                  <li>{item}</li>
                {/each}
              </ul>
            </div>
            <div class="detail-quality">
              <p class="detail-label">Quality bar</p>
              <p class="quality-text">{agent.qualityBar}</p>
            </div>
          </div>
        </div>
      </div>
    {/each}
  </div>

  <div class="org-connector"></div>

  <!-- Execution agents -->
  <div class="org-grid">
    {#each agents.filter(a => a.wave !== 'Always Active') as agent}
      {@const isExpanded = expandedId === agent.id}
      <div class="org-agent-wrapper">
        <div
          class="org-agent-card"
          class:is-active={isExpanded}
          style="border-top-color: {agent.waveColor};"
          onclick={() => toggle(agent.id)}
          onkeydown={(e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(agent.id); }}}
          role="button"
          tabindex="0"
        >
          <p class="org-wave-label" style="color:{agent.waveColor};">{agent.wave}</p>
          <p class="org-agent-name">{agent.name}</p>
          <span class="org-expand-hint">{isExpanded ? '−' : '+'}</span>
        </div>
        <div class="org-detail" class:expanded={isExpanded}>
          <div class="org-detail-inner">
            <p class="detail-role">{agent.role}</p>
            <div class="detail-section">
              <p class="detail-label">Deliverables</p>
              <ul class="detail-list">
                {#each agent.deliverables as item}
                  <li>{item}</li>
                {/each}
              </ul>
            </div>
            <div class="detail-quality">
              <p class="detail-label">Quality bar</p>
              <p class="quality-text">{agent.qualityBar}</p>
            </div>
          </div>
        </div>
      </div>
    {/each}
  </div>
</div>

<style>
  .org-chart {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0;
    max-width: 700px;
    margin: 0 auto;
  }

  .org-sally {
    background: var(--cs-purple-dim);
    border: 1px solid var(--cs-border);
    border-left: 4px solid var(--cs-purple);
    border-radius: var(--cs-radius);
    padding: 16px 24px;
    text-align: center;
    width: 280px;
  }

  .org-connector {
    width: 2px;
    height: 20px;
    background: linear-gradient(180deg, var(--cs-purple), var(--cs-pink));
  }

  .org-row {
    display: flex;
    gap: 12px;
    justify-content: center;
    width: 100%;
  }

  .org-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;
    width: 100%;
  }

  .org-agent-wrapper {
    display: flex;
    flex-direction: column;
  }

  .org-agent-card {
    background: var(--cs-surface);
    border: 1px solid var(--cs-border);
    border-top: 3px solid var(--cs-purple);
    border-radius: var(--cs-radius);
    padding: 12px 14px;
    text-align: center;
    cursor: pointer;
    transition: transform 0.15s, box-shadow 0.15s, border-color 0.15s;
    position: relative;
  }

  .org-agent-card:hover,
  .org-agent-card.is-active {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(124, 58, 237, 0.12);
    border-color: var(--cs-purple);
  }

  .org-expand-hint {
    position: absolute;
    top: 8px;
    right: 10px;
    font-size: 14px;
    color: var(--cs-muted);
    font-weight: 300;
  }

  .org-wave-label {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    margin-bottom: 2px;
  }

  .org-agent-name {
    font-size: 14px;
    font-weight: 600;
    font-family: 'Syne', sans-serif;
  }

  .org-agent-desc {
    font-size: 12px;
    color: var(--cs-muted);
    margin-top: 4px;
  }

  /* Inline expandable detail */
  .org-detail {
    max-height: 0;
    overflow: hidden;
    transition: max-height 0.4s ease, opacity 0.3s ease;
    opacity: 0;
  }

  .org-detail.expanded {
    max-height: 600px;
    opacity: 1;
  }

  .org-detail-inner {
    padding: 16px 14px;
    background: var(--cs-surface);
    border: 1px solid var(--cs-border);
    border-top: none;
    border-radius: 0 0 var(--cs-radius) var(--cs-radius);
    margin-top: -1px;
  }

  .detail-role {
    font-size: 13px;
    line-height: 1.6;
    color: var(--cs-muted);
    margin-bottom: 12px;
  }

  .detail-section {
    margin-bottom: 12px;
  }

  .detail-label {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--cs-muted);
    margin-bottom: 6px;
  }

  .detail-list {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .detail-list li {
    font-size: 12px;
    color: var(--cs-text);
    padding-left: 14px;
    position: relative;
    line-height: 1.5;
  }

  .detail-list li::before {
    content: '—';
    position: absolute;
    left: 0;
    color: var(--cs-pink);
    font-size: 10px;
  }

  .detail-quality {
    padding: 10px 12px;
    background: var(--cs-purple-dim);
    border-radius: var(--cs-radius-sm);
    border-left: 2px solid var(--cs-purple);
  }

  .quality-text {
    font-size: 12px;
    line-height: 1.5;
    color: var(--cs-text);
    font-style: italic;
  }

  @media (max-width: 768px) {
    .org-grid {
      grid-template-columns: repeat(2, 1fr);
    }

    .org-row {
      flex-direction: column;
      align-items: stretch;
    }
  }
</style>
