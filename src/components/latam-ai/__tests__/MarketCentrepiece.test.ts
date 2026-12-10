// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount, unmount, flushSync } from 'svelte';
import MarketCentrepiece from '../MarketCentrepiece.svelte';
import { STEPS } from '../../../lib/latam-ai/display';

function stubMatchMedia(reducedMotion: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('prefers-reduced-motion') ? reducedMotion : false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
      onchange: null,
    })),
  );
}

class IOStub {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
  takeRecords = vi.fn(() => []);
  root = null;
  rootMargin = '';
  thresholds = [];
}

beforeEach(() => {
  document.body.innerHTML = '';
  vi.stubGlobal('IntersectionObserver', IOStub);
});

describe('MarketCentrepiece (component)', () => {
  it('renders all 72 dots, the 5 stack bands, and the full key in the reduced-motion poster', () => {
    stubMatchMedia(true);
    const app = mount(MarketCentrepiece, { target: document.body });
    flushSync();

    expect(document.querySelectorAll('.mc-dot')).toHaveLength(72);
    expect(document.querySelectorAll('.mc-band')).toHaveLength(5);
    // Poster = final state: full accumulated key (all 5 entries)
    expect(document.querySelectorAll('.mc-key li')).toHaveLength(5);
    // No scrollytell step cards in poster mode
    expect(document.querySelectorAll('.mc-step')).toHaveLength(0);
    // Band labels present
    const text = document.body.textContent ?? '';
    expect(text).toContain('Content generation');
    expect(text).toContain('Creator operations');
    expect(text).toContain('Rights & licensing');
    expect(text).toContain('How to read this');

    unmount(app);
  });

  it('poster shows every dot coloured and at the stack; ghosts and gaps styled', () => {
    stubMatchMedia(true);
    const app = mount(MarketCentrepiece, { target: document.body });
    flushSync();

    expect(document.querySelectorAll('.mc-dot.is-coloured')).toHaveLength(72);
    expect(document.querySelectorAll('.mc-dot.is-ghost')).toHaveLength(5);
    expect(document.querySelectorAll('.mc-dot.is-gap')).toHaveLength(6);

    unmount(app);
  });

  it('reduced-motion poster still unlocks the Explorer: filters render and a dot click opens its record', () => {
    stubMatchMedia(true);
    const app = mount(MarketCentrepiece, { target: document.body });
    flushSync();

    // Filters unlocked (JS present, final step)
    expect(document.querySelector('.mc-filters')).not.toBeNull();
    // Dots are keyboard-reachable buttons
    const dot = document.querySelector<SVGGElement>('.mc-dot[role="button"]');
    expect(dot).not.toBeNull();
    dot!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    flushSync();
    const record = document.querySelector('.mc-record');
    expect(record).not.toBeNull();
    expect(record!.textContent).toContain('Brazil relevance.');

    unmount(app);
  });

  it('with motion allowed, switches to scrollytell: step 0 + all 13 approved step cards', () => {
    stubMatchMedia(false);
    const app = mount(MarketCentrepiece, { target: document.body });
    flushSync();

    const cards = document.querySelectorAll('.mc-step');
    expect(cards).toHaveLength(STEPS.length);
    const text = document.body.textContent ?? '';
    for (const s of STEPS) expect(text).toContain(s.title);
    // Step 0: no dots visible yet, no key entries yet — nothing before its key entry
    expect(document.querySelectorAll('.mc-dot.is-visible')).toHaveLength(0);
    expect(document.querySelectorAll('.mc-key li')).toHaveLength(0);
    // Explorer locked until the final step
    expect(document.querySelector('.mc-filters')).toBeNull();

    unmount(app);
  });

  it('filter pills dim non-matching dots instead of removing them (dots keep their geography)', () => {
    stubMatchMedia(true);
    const app = mount(MarketCentrepiece, { target: document.body });
    flushSync();

    const gapPill = Array.from(document.querySelectorAll<HTMLButtonElement>('.mc-pill')).find(
      (b) => b.textContent === 'Documented gaps',
    );
    expect(gapPill).toBeDefined();
    gapPill!.click();
    flushSync();

    expect(document.querySelectorAll('.mc-dot')).toHaveLength(72);
    expect(document.querySelectorAll('.mc-dot.is-dim')).toHaveLength(72 - 6);

    unmount(app);
  });
});
