<script lang="ts">
  const NEEDLE = 3;
  const ROW_COUNT = 5;

  type RowStatus = '' | 'clean' | 'bad' | 'flagged';
  type Row = {
    id: string;
    bad: boolean;
    checked: boolean;
    status: RowStatus;
    dim: boolean;
    stat: string;
  };

  const HINT_OFF =
    'Five agent outputs, near-identical — one hides a discrepancy. With flagging <b>off</b>, you have to open each to check. Go find it.';
  const HINT_ON =
    'Flagging <b>on</b> — the agent surfaces its own discrepancy. You see it without opening a thing.';

  function freshQueue(): Row[] {
    const rows: Row[] = [];
    for (let i = 0; i < ROW_COUNT; i++) {
      rows.push({
        id: 'OUT-0' + (i + 1),
        bad: i === NEEDLE,
        checked: false,
        status: '',
        dim: false,
        stat: '',
      });
    }
    return rows;
  }

  let flagOn: boolean = $state(false);
  let opened: number = $state(0);
  let rows: Row[] = $state(freshQueue());
  let phint: string = $state(HINT_OFF);
  let pverdict: string = $state('&nbsp;');

  function checkRow(i: number) {
    if (flagOn) return;
    const row = rows[i];
    if (row.checked || row.status === 'bad') return;
    if (row.bad) {
      row.status = 'bad';
      row.stat = '⚑ discrepancy — figure 3';
      pverdict =
        'Found it — after opening ' +
        (opened + 1) +
        ' of 5. That hunt is the review tax on look-alike output.';
    } else {
      opened++;
      row.checked = true;
      row.status = 'clean';
      row.stat = '✓ clean';
      pverdict = 'Opened ' + opened + ' — still clean, still hunting…';
    }
  }

  function setFlagging(on: boolean) {
    flagOn = on;
    opened = 0;
    rows = freshQueue();
    if (on) {
      rows.forEach((r, i) => {
        if (i === NEEDLE) {
          r.status = 'flagged';
          r.stat = '⚑ figure 3 may be misread';
        } else {
          r.dim = true;
        }
      });
    }
    phint = on ? HINT_ON : HINT_OFF;
    pverdict = on
      ? 'Surfaced instantly — 0 opened. Review becomes a glance, not a hunt.'
      : '&nbsp;';
  }
</script>

<div class="posture">
  <div class="ptitle">Review queue — find the discrepancy</div>
  <div class="seg small" role="radiogroup" aria-label="Self-flagging" style="margin:8px 0 8px">
    <button
      role="radio"
      aria-checked={!flagOn}
      onclick={() => setFlagging(false)}
    >Self-flagging: off</button>
    <button
      role="radio"
      aria-checked={flagOn}
      onclick={() => setFlagging(true)}
    >Self-flagging: on</button>
  </div>
  <p class="phint">{@html phint}</p>
  <div class="queue">
    {#each rows as row, i (row.id)}
      <button
        type="button"
        class="qrow"
        class:checked={row.checked}
        class:clean={row.status === 'clean'}
        class:bad={row.status === 'bad'}
        class:flagged={row.status === 'flagged'}
        class:dim={row.dim}
        onclick={() => checkRow(i)}
        aria-label="Open agent output {row.id} to check for a discrepancy"
        style="width:100%;text-align:left;color:inherit;appearance:none;-webkit-appearance:none;line-height:inherit"
      >
        <span class="qid">{row.id}</span>
        <span class="qbars"><i style="width:58%"></i><i style="width:30%"></i></span>
        <span class="qstat">{row.stat}</span>
      </button>
    {/each}
  </div>
  <p class="pverdict" aria-live="polite">{@html pverdict}</p>
  <div class="pq-inline">It's hard to find the needles in the haystack.</div>
  <p style="font-size:13px;color:var(--ink2);margin:0">
    Self-flagging turns a hunt into a glance — it makes staying in the loop <b>bearable</b>. It
    does not, by itself, let me step out of the loop.
  </p>
</div>
