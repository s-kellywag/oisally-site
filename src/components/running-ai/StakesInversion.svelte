<script lang="ts">
  let openGate: string | null = $state(null);

  function gate(id: string) {
    openGate = openGate === id ? null : id;
  }
</script>

<div class="pipes">
  <div class="pipe">
    <div class="ph"><span class="pt">Work report — re-presenting trusted data</span><span class="badge work">2 human gates</span></div>
    <div class="steplane">
      <button class="gbtn human" onclick={() => gate('w1')} aria-expanded={openGate === 'w1'} aria-controls="g-w1"><span class="dot"></span>Gate 1 · data owners</button>
      <span class="laneconn" aria-hidden="true">→</span>
      <span class="stepchip">re-present</span><span class="stepchip">flag</span><span class="stepchip">source-check</span>
      <span class="laneconn" aria-hidden="true">→</span>
      <button class="gbtn human" onclick={() => gate('w2')} aria-expanded={openGate === 'w2'} aria-controls="g-w2"><span class="dot"></span>Gate 2 · my review</button>
      <span class="laneconn" aria-hidden="true">→</span>
      <span class="stepchip out">exec</span>
    </div>
    <div class="detail" class:on={openGate === 'w1'} id="g-w1"><h3>Gate 1 — trusted data in (human)</h3><p>Reliability metrics come from the engineering data owners, human-verified at source — not whatever the model can scrape or guess. The agent only ever re-presents data someone else already owns, which is exactly why this side stays lighter-touch.</p></div>
    <div class="detail" class:on={openGate === 'w2'} id="g-w2"><h3>Gate 2 — my comprehending review (human)</h3><p>In the verified middle the agent re-presents the data into an exec-digestible format, flags its own discrepancies (a metric that moved unexpectedly), and source-checks every figure against the telemetry — in a voice I've coached it on. I read, correct, and sign off. Coach-then-trust: as review gets easy and the stakes allow, I step back; the platform ceiling caps how far.</p>
      <div class="mock"><div class="bar"></div><div class="head"><i></i><i></i><i></i><span>Executive brief · reliability</span></div><div class="body"><div class="skel" style="width:70%"></div><div class="skel" style="width:88%"></div><div style="height:34px;border-radius:6px;background:repeating-linear-gradient(90deg,rgba(196,181,253,.16),rgba(196,181,253,.16) 12px,rgba(196,181,253,.05) 12px,rgba(196,181,253,.05) 24px);margin:8px 0;border:1px solid var(--bdr)"></div><div class="chiprow"><span class="tag verified">✓ Source-checked</span><span class="tag coached">Voice-coached</span><span class="tag flag">⚑ 1 flagged</span></div></div></div>
    </div>
  </div>
  <div class="pipe">
    <div class="ph"><span class="pt">Job-search materials <span style="font-family:var(--body);font-weight:500;color:var(--ink2);font-size:13px">(personal — my real pipeline)</span></span><span class="badge personal">4 human gates</span></div>
    <div class="steplane">
      <span class="stepchip">research</span>
      <button class="gbtn human" onclick={() => gate('p1')} aria-expanded={openGate === 'p1'} aria-controls="g-p1"><span class="dot"></span>1 · proceed</button>
      <span class="stepchip">tailor CV</span>
      <button class="gbtn human" onclick={() => gate('p2')} aria-expanded={openGate === 'p2'} aria-controls="g-p2"><span class="dot"></span>2 · accuracy</button>
      <span class="stepchip">draft letter</span>
      <button class="gbtn human" onclick={() => gate('p3')} aria-expanded={openGate === 'p3'} aria-controls="g-p3"><span class="dot"></span>3 · voice</button>
      <button class="gbtn human" onclick={() => gate('p4')} aria-expanded={openGate === 'p4'} aria-controls="g-p4"><span class="dot"></span>4 · control</button>
      <span class="stepchip out">submit</span>
    </div>
    <div class="detail" class:on={openGate === 'p1'} id="g-p1"><h3>Gate 1 — proceed after research (strategic)</h3><p>The agent fetches the role + company, structures it into a research profile, and auto-flags things like Portuguese-first requirements or contractor-vs-CLT. Then it stops. I decide whether the role is worth pursuing — only I know my pipeline priorities.<span class="artel">artefact · company research profile + summary</span></p></div>
    <div class="detail" class:on={openGate === 'p2'} id="g-p2"><h3>Gate 2 — CV review (accuracy)</h3><p>It reframes my master CV to the role and exports a tailored doc. I verify every metric and ownership claim before it goes further — it auto-flags anything it couldn't source and any EPM-vs-PM distinction risk.<span class="artel">artefact · tailored CV (.docx + .pdf)</span></p></div>
    <div class="detail" class:on={openGate === 'p3'} id="g-p3"><h3>Gate 3 — cover-letter review (voice)</h3><p>It drafts from the tailored CV + my tone profile — never inventing experience. I read it for voice and authenticity, because that can't be delegated: it has to sound like a writer who was stoked on representing me.<span class="artel">artefact · cover letter (.docx)</span></p></div>
    <div class="detail" class:on={openGate === 'p4'} id="g-p4"><h3>Gate 4 — submission (control)</h3><p>The agent does <i>not</i> submit. The irreversible action — and the final accuracy, strategy, and timing call — is mine alone.<span class="artel">artefact · none — I press send</span></p></div>
  </div>
  <p style="font-size:14px;color:var(--ink2);margin:0"><b>The thing that represents me has more human gates — not fewer.</b></p>
</div>
