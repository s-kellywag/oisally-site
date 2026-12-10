<script lang="ts">
  // ============================================================
  // Version B: the eighteen U.S. assumptions as an editorial list,
  // grouped by theme, instead of eighteen cards. Each row shows the
  // assumption's first sentence; opening it shows the rest of the
  // assumption, the Brazil complication and the product implication,
  // all verbatim from assumptions.json. Native <details>: keyboard and
  // screen-reader behaviour come from the platform.
  // ============================================================
  import type { Assumption } from '../../types/latam-ai';

  let { assumptions = [] }: { assumptions: Assumption[] } = $props();

  // A sentence ends at . ! or ? followed by a space (or the end), but not after
  // a single letter, so "U.S." and "e.g." don't cut a sentence short.
  function splitFirst(text: string): [string, string] {
    const end = /[.!?]+["”’)]?(?=\s|$)/g;
    let m: RegExpExecArray | null;
    while ((m = end.exec(text))) {
      if (/(^|[\s.(])[A-Za-z]$/.test(text.slice(0, m.index))) continue;
      const cut = m.index + m[0].length;
      return [text.slice(0, cut).trim(), text.slice(cut).trim()];
    }
    return [text.trim(), ''];
  }

  function confidenceLabel(level: string): string {
    switch (level) {
      case 'high': return 'High confidence';
      case 'medium': return 'Medium confidence';
      case 'low': return 'Emerging / open';
      default: return level;
    }
  }

  // themes in order of first appearance; numbering runs through the whole list
  const groups = $derived.by(() => {
    const order: string[] = [];
    const byTheme = new Map<string, Assumption[]>();
    for (const a of assumptions) {
      if (!byTheme.has(a.theme)) { byTheme.set(a.theme, []); order.push(a.theme); }
      byTheme.get(a.theme)!.push(a);
    }
    let n = 0;
    return order.map((theme) => ({
      theme,
      items: byTheme.get(theme)!.map((a) => ({ a, n: ++n, parts: splitFirst(a.usAssumption) })),
    }));
  });
</script>

<div class="al">
  {#each groups as g (g.theme)}
    <section class="al-group" aria-label={g.theme.replace(/-/g, ' ')}>
      <h3 class="al-theme">{g.theme.replace(/-/g, ' ')}</h3>
      <ol class="al-list">
        {#each g.items as { a, n, parts } (a.id)}
          <li class="al-item">
            <details>
              <summary>
                <span class="al-n" aria-hidden="true">{String(n).padStart(2, '0')}</span>
                <span class="al-lead">{parts[0]}</span>
                <span class="al-chev" aria-hidden="true"></span>
              </summary>
              <div class="al-body">
                {#if parts[1]}<p class="al-rest">{parts[1]}</p>{/if}
                <p class="al-conf">{confidenceLabel(a.confidenceLevel)}</p>
                <dl>
                  <dt>Brazil complicates this</dt>
                  <dd>{a.brazilComplication}</dd>
                  <dt>Product implication</dt>
                  <dd>{a.productImplication}</dd>
                </dl>
              </div>
            </details>
          </li>
        {/each}
      </ol>
    </section>
  {/each}
</div>

<style>
  .al { display: flex; flex-direction: column; gap: clamp(36px, 5vw, 56px); max-width: 1040px; margin: 0 auto; }
  .al-group { display: grid; grid-template-columns: 200px minmax(0, 1fr); gap: 0 48px; align-items: start; }
  .al .al-theme {
    position: sticky; top: 24px;
    margin: 0; padding-top: 20px;
    font-variant-caps: all-small-caps; text-transform: none;
    font-size: 17px !important; font-weight: 600 !important; letter-spacing: .1em !important;
    color: #5f5380;
  }
  .al-list { list-style: none; margin: 0; padding: 0; border-top: 1px solid rgba(15, 10, 40, .14); }
  .al-item { border-bottom: 1px solid rgba(15, 10, 40, .11); }
  summary {
    list-style: none; cursor: pointer;
    display: grid; grid-template-columns: 34px minmax(0, 1fr) 20px; gap: 14px; align-items: baseline;
    padding: 20px 0;
  }
  summary::-webkit-details-marker { display: none; }
  summary:focus-visible { outline: 2px solid var(--cs-purple); outline-offset: 4px; border-radius: 4px; }
  .al .al-n { font-family: 'Space Mono', ui-monospace, monospace !important; font-size: 12px; color: #5f5380; }
  .al-lead { font-size: 19px; line-height: 1.45; font-weight: 350; color: var(--cs-text); }
  summary:hover .al-lead { color: var(--cs-purple); }
  .al-chev { width: 9px; height: 9px; justify-self: end; align-self: center; border-right: 1.5px solid #5f5380; border-bottom: 1.5px solid #5f5380; transform: rotate(45deg); transition: transform .5s cubic-bezier(.16, 1, .3, 1); }
  details[open] .al-chev { transform: rotate(-135deg); }
  .al-body { padding: 0 34px 26px 48px; max-width: 68ch; }
  .al-rest { margin: -6px 0 16px; font-size: 16px; line-height: 1.65; color: var(--cs-text); }
  .al-conf { margin: 0 0 14px; font-variant-caps: all-small-caps; font-size: 15px; font-weight: 600; letter-spacing: .1em; color: #5f5380; }
  dl { margin: 0; }
  dt { font-variant-caps: all-small-caps; font-size: 15px; font-weight: 600; letter-spacing: .1em; color: #a8470f; margin: 0 0 4px; }
  dt + dd + dt { color: #a8106f; margin-top: 16px; }
  dd { margin: 0; font-size: 16px; line-height: 1.65; color: var(--cs-text); }
  @media (max-width: 760px) {
    .al-group { grid-template-columns: minmax(0, 1fr); }
    .al-theme { position: static; padding: 0 0 8px; }
    summary { grid-template-columns: 28px minmax(0, 1fr) 16px; gap: 10px; padding: 18px 0; }
    .al-lead { font-size: 17px; }
    .al-body { padding: 0 0 22px 38px; }
  }
  @media (prefers-reduced-motion: reduce) { .al-chev { transition: none; } }
</style>
