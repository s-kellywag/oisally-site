<script lang="ts">

  type Card = {
    id: 's' | 'i' | 'g';
    title: string;
  };

  const cards: Card[] = [
    { id: 's', title: 'Stake' },
    { id: 'i', title: 'Identity' },
    { id: 'g', title: 'Growth' },
  ];

  // Independent per-card open state.
  let open: Record<Card['id'], boolean> = $state({ s: false, i: false, g: false });

  function flip(id: Card['id']) {
    open[id] = !open[id];
  }
</script>

<div class="grid3">
  {#each cards as card (card.id)}
    <div class="fcard {card.id}" class:open={open[card.id]}>
      {#if card.id === 's'}
        <h3>Stake</h3>
        <div class="fstack">
        <div class="rule" aria-hidden={open.s}>Work that has to carry conviction a model can't fake.</div>
        <div class="reveal" id="rev-stake" aria-hidden={!open.s}>
          <p>I've been letting my agents draft my cover letters. The output was accurate but indifferent — factually me, and hollow.</p>
          <div class="pq-inline" style="font-size:18px">What it was missing: a writer who was stoked on representing me.</div>
        </div>
        </div>
      {:else if card.id === 'i'}
        <h3>Identity</h3>
        <div class="fstack">
        <div class="rule" aria-hidden={open.i}>My voice, my photos — the texture of being me.</div>
        <div class="reveal" id="rev-identity" aria-hidden={!open.i}>
          <p>An agent can imitate them, but it can't be me. (Only genuine photos and voice ship — never an AI likeness.)</p>
        </div>
        </div>
      {:else}
        <h3>Growth</h3>
        <div class="fstack">
        <div class="rule" aria-hidden={open.g}>Work where the grind <i>is</i> the point.</div>
        <div class="reveal" id="rev-growth" aria-hidden={!open.g}>
          <p>My Executive MBA assignments are mine to grind through — I'm there to learn, and automating it eats the growth.</p>
        </div>
        </div>
      {/if}
      <button onclick={() => flip(card.id)} aria-expanded={open[card.id]} aria-controls={card.id === 's' ? 'rev-stake' : card.id === 'i' ? 'rev-identity' : 'rev-growth'}>
        {open[card.id] ? 'Less ↑' : 'Why ↓'}
      </button>
    </div>
  {/each}
</div>
