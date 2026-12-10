<script lang="ts">
  // ============================================================
  // Version B: the eleven strategic claims as a numbered editorial
  // list instead of eleven cards. The claim and its confidence are on
  // display; the product implication, evidence, sources and "what would
  // change this" open beneath it. All text verbatim from
  // strategicClaims.json. Native <details> for keyboard + AT.
  // ============================================================
  import type { StrategicClaim } from '../../types/latam-ai';
  import { resolveSources } from '../../lib/latam-ai/resolve';
  import { splitEvidence } from '../../lib/latam-ai/splitEvidence';

  // featured claims first; the rest under one disclosure (featuredClaims.ts)
  let { claims = [], featuredIds = [], moreLabel = '' }: { claims: StrategicClaim[]; featuredIds?: string[]; moreLabel?: string } = $props();
  const featured = $derived(featuredIds.length ? claims.filter((c) => featuredIds.includes(c.id)) : claims);
  const rest = $derived(featuredIds.length ? claims.filter((c) => !featuredIds.includes(c.id)) : []);

  function confidenceLabel(level: string): string {
    switch (level) {
      case 'high': return 'High confidence';
      case 'medium': return 'Medium confidence';
      default: return 'Emerging / open';
    }
  }

  // evidenceStatus is optional in the data; the A cards read it the same way
  function stillOpen(c: StrategicClaim): string | null {
    const st = (c as StrategicClaim & { evidenceStatus?: string }).evidenceStatus;
    if (st === 'open-question') return 'an open question';
    if (st === 'emerging-hypothesis') return 'an emerging hypothesis';
    return null;
  }
</script>

{#snippet rows(list: StrategicClaim[], start: number)}
<ol class="cl" start={start + 1}>
  {#each list as c, j (c.id)}
    {@const i = start + j}
    {@const open = stillOpen(c)}
    <li class="cl-item conf-{c.confidenceLevel}" id="claim-{String(i + 1).padStart(2, '0')}">
      <details>
        <summary>
          <span class="cl-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
          <span class="cl-main">
            <span class="cl-conf"><i aria-hidden="true"></i>{confidenceLabel(c.confidenceLevel)}</span>
            <span class="cl-claim">{c.claim}</span>
          </span>
          <span class="cl-chev" aria-hidden="true"></span>
        </summary>
        <div class="cl-body">
          <p class="cl-impl">{c.productImplication}</p>
          <div class="cl-cols">
            <div>
              <p class="cl-label">Evidence base</p>
              <ul class="cl-ev">
                {#each splitEvidence(c.evidence) as point}<li>{point}</li>{/each}
              </ul>
              {#if c.sourceIds && c.sourceIds.length > 0}
                {@const resolved = resolveSources(c.sourceIds)}
                {#if resolved.length > 0}
                  <p class="cl-label">Sources</p>
                  <ul class="cl-src">
                    {#each resolved as s}
                      <li><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title} — {s.publisher}, {s.datePublished}</a></li>
                    {/each}
                  </ul>
                {/if}
              {/if}
            </div>
            <div>
              <p class="cl-label">What would change this</p>
              <p class="cl-text">{c.whatWouldChangeThis}</p>
              {#if open}
                <p class="cl-label">Still open</p>
                <p class="cl-text">This claim is classified as {open} and may evolve as new evidence surfaces.</p>
              {/if}
            </div>
          </div>
        </div>
      </details>
    </li>
  {/each}
</ol>
{/snippet}

{@render rows(featured, 0)}
{#if rest.length}
  <details class="cl-more">
    <summary data-proposed="ui-label-more-claims">{moreLabel}</summary>
    {@render rows(rest, featured.length)}
  </details>
{/if}

<style>
  /* one alignment grid for the whole section: a number column, then everything else
     (confidence, claim, open details, the disclosure) on the same left edge */
  .cl, .cl-more { --cl-num: 64px; --cl-gap: 32px; --cl-in: calc(var(--cl-num) + var(--cl-gap)); }
  /* the list lives in the page's text column; its numbers hang into the left margin,
     so claim text, confidence and open details share the page's one text edge */
  .cl { list-style: none; margin: 0 0 0 calc(-1 * var(--cl-in)); padding: 0; border-top: 1px solid rgba(15, 10, 40, .14); }
  .cl-more { margin: 0 0 0 calc(-1 * var(--cl-in)); }
  .cl-more > summary { list-style: none; cursor: pointer; display: inline-flex; align-items: center; gap: 10px; min-height: 44px; margin: 22px 0 0 var(--cl-in);
    font-size: 16px; color: var(--cs-purple); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 4px; text-decoration-color: rgba(80, 30, 200, .35); }
  .cl-more > summary::-webkit-details-marker { display: none; }
  .cl-more > summary::after { content: ''; width: 7px; height: 7px; border-right: 1.5px solid currentColor; border-bottom: 1.5px solid currentColor; transform: translateY(-2px) rotate(45deg); }
  .cl-more[open] > summary::after { transform: translateY(2px) rotate(-135deg); }
  .cl-more > summary:focus-visible { outline: 2px solid var(--cs-purple); outline-offset: 4px; border-radius: 4px; }
  .cl-more[open] > summary { margin-bottom: 18px; }
  .cl-item { border-bottom: 1px solid rgba(15, 10, 40, .11); scroll-margin-top: 24px; }
  .cl-item summary {
    list-style: none; cursor: pointer;
    display: grid; grid-template-columns: var(--cl-num) minmax(0, 1fr) 20px; gap: 0 var(--cl-gap); align-items: start;
    padding: 28px 0;
  }
  .cl-item summary::-webkit-details-marker { display: none; }
  .cl-item summary:focus-visible { outline: 2px solid var(--cs-purple); outline-offset: 4px; border-radius: 4px; }
  .cl .cl-n { font-family: 'Space Mono', ui-monospace, monospace !important; font-size: 28px; line-height: 1; color: #5f5380; padding-top: 4px; }
  .cl-main { display: flex; flex-direction: column; gap: 8px; }
  .cl-conf { display: inline-flex; align-items: center; gap: 8px; font-variant-caps: all-small-caps; font-size: 15px; font-weight: 600; letter-spacing: .1em; color: #5f5380; }
  .cl-conf i { width: 7px; height: 7px; border-radius: 50%; background: #8a7fa6; }
  .conf-high .cl-conf { color: var(--cs-purple); }
  .conf-high .cl-conf i { background: var(--cs-purple); }
  .conf-medium .cl-conf { color: #a8106f; }
  .conf-medium .cl-conf i { background: transparent; box-shadow: inset 0 0 0 1.5px var(--cs-pink); }
  .cl-claim { font-size: clamp(19px, 1.7vw, 23px); line-height: 1.35; font-weight: 350; letter-spacing: -.008em; color: var(--cs-text); }
  .cl-item summary:hover .cl-claim { color: var(--cs-purple); }
  .cl-chev { width: 9px; height: 9px; margin-top: 14px; justify-self: end; border-right: 1.5px solid #5f5380; border-bottom: 1.5px solid #5f5380; transform: rotate(45deg); transition: transform .5s cubic-bezier(.16, 1, .3, 1); }
  details[open] .cl-chev { transform: rotate(-135deg); }
  .cl-body { padding: 0 52px 32px var(--cl-in); }
  .cl-impl { margin: 0 0 24px; font-size: 17px; line-height: 1.65; font-style: italic; color: var(--cs-text); max-width: 68ch; }
  .cl-cols { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); gap: 40px; }
  .cl-label { margin: 0 0 8px; font-variant-caps: all-small-caps; font-size: 15px; font-weight: 600; letter-spacing: .1em; color: #5f5380; }
  .cl-label:not(:first-child) { margin-top: 20px; }
  .cl-ev, .cl-src { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  .cl-ev li { position: relative; padding-left: 18px; font-size: 15px; line-height: 1.6; }
  .cl-ev li::before { content: '—'; position: absolute; left: 0; color: #a8106f; }
  .cl-src li { font-size: 13.5px; line-height: 1.5; }
  .cl-src a { color: var(--cs-purple); }
  .cl-text { margin: 0; font-size: 15px; line-height: 1.6; }
  @media (max-width: 1099px) {
    /* no margin to hang into: the number sits on the confidence line, still on the one edge */
    .cl, .cl-more { --cl-in: 0px; }
    .cl-item summary { grid-template-columns: auto minmax(0, 1fr) 16px; gap: 0 12px; padding: 22px 0; }
    .cl-item summary .cl-main { display: contents; }
    .cl-item summary { grid-template-areas: 'n conf chev' 'claim claim claim'; row-gap: 8px; }
    .cl-n { grid-area: n; } .cl-conf { grid-area: conf; } .cl-claim { grid-area: claim; } .cl-chev { grid-area: chev; }
    .cl .cl-n { font-size: 15px; padding-top: 0; line-height: 1.4; }
    .cl-chev { margin-top: 4px; }
  }
  @media (max-width: 760px) {
    .cl-claim { font-size: 18px; }
    .cl-body { padding: 0 0 26px 0; }
    .cl-cols { grid-template-columns: minmax(0, 1fr); gap: 0; }
    .cl-cols > div + div { margin-top: 20px; }
  }
  @media (prefers-reduced-motion: reduce) { .cl-chev { transition: none; } }
</style>
