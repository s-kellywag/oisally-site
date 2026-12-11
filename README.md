# oisally.com: a portfolio site built and kept up to date by Claude agents

> **About this repo:** a curated public copy of a real, named portfolio site. Private notes, client details, drafts and third-party images are removed, and the starter kit on the "How it was built" page is the generally adoptable part for anyone making their own.

This is the code behind [oisally.com](https://oisally.com), the portfolio of Sally Kellaway, a fractional
product lead for AI products. It holds the home page, four interactive case studies, a page about the
Siri AI launch, a consulting page, a contact page, a short "How I work with AI" page, a CV page, and a "How it was
built" page with a starter kit for anyone who wants to make their own. Sally is not a front-end engineer. She wrote the briefs and made the
decisions; Claude Code agents designed, built and checked every page.

This repository is a curated public copy of the site as it is live today: one commit made from the main
branch of the private working repository, with internal notes, drafts and unreleased pages left out.

![Home page at 1166px](docs/screenshots/home-build.jpg)

![The Coffee Experiment case study at 1166px](docs/screenshots/the-coffee-experiment-build.jpg)

## Quick start

You need Node.js 20 or later.

```bash
git clone <this repository>
cd oisally-site
cp .env.example .env        # optional: the site builds with placeholder values
npm ci
npm run dev                 # http://localhost:4321
```

Other commands:

| Command | What it does |
|---|---|
| `npm run build` | Builds the static site into `dist/` (15 pages plus a 404 page; 13 are in the sitemap) |
| `npm run preview` | Serves the built site locally |
| `npm test` | Runs the Vitest suite (8 files, 106 tests) |
| `node scripts/verify-tokens.mjs` | Fails if the Tailwind theme has drifted from the design tokens |
| `npm run lint` | ESLint over the Astro files |

No demo data is needed: the content is the site's own public copy.

## Architecture

```mermaid
flowchart LR
  subgraph content["Content"]
    D["src/data/*.json, *.ts<br/>case-study data, shipped-work wall"]
    T["reference/design-tokens.json<br/>colors, type, spacing"]
  end
  subgraph build["Astro 5 static build"]
    P["src/pages/*.astro<br/>one file per route"]
    L["src/layouts<br/>BaseLayout, MastheadLayout"]
    I["Svelte islands<br/>src/components/*"]
    S["src/lib<br/>pure logic: demand model, filters"]
    TW["tailwind.config.mjs"]
  end
  D --> P
  D --> I
  S --> I
  T --> TW --> P
  L --> P
  I --> P
  P --> OUT["dist/<br/>static HTML, CSS, JS, WebP"]
  OUT --> V["Vercel static hosting"]
  T -. "verify-tokens.mjs<br/>and tokens-sync test" .- TW
```

- **Astro islands.** Every page is static HTML. Interactive parts (the LATAM market explorer, the
  coffee pricing model, the AI Exec Assistant room, the workforce story) are Svelte components that
  hydrate on their own, so a page ships only the JavaScript it uses.
- **Content lives in `src/data`.** Case-study research records, claims, sources and the shipped-work
  wall are JSON or TypeScript data files. Components render them; copy is not scattered through
  markup where it can be avoided.
- **Logic is tested apart from the UI.** `src/lib` holds plain TypeScript (the coffee demand model and
  its statistics, the LATAM filters and evidence resolver). The tests in `__tests__` folders run
  against it, plus one jsdom test for a Svelte component.
- **Design tokens have one source.** `reference/design-tokens.json` defines the palette and type scale.
  `tailwind.config.mjs` builds its theme from that file. `scripts/verify-tokens.mjs` fails if the
  two drift (run it before committing; it is not part of `npm run build`), and the `tokens-sync`
  test guards the key invariants (anchor color, fonts, radius, gradient, shadows).
- **Images go through Astro's image pipeline.** Source photos in `src/assets` are resized to
  responsive WebP at build time.
- **Hosting.** The live site deploys to Vercel as static files (`@astrojs/vercel`, with Vercel's
  cookieless Web Analytics turned on in `astro.config.mjs`).

## How Claude built it

The longer, first-person version is the site's own
[How this site was built](https://oisally.com/how-it-was-built) page and its
[starter kit](https://oisally.com/how-it-was-built/starter-kit).

- **Claude Code did the building.** The site was built from April 2026 onward in Claude Code
  sessions, roughly one working session per page or change. The private working repository has
  about 440 commits on its main branch.
- **Agents worked from written briefs.** Sally wrote a positioning brief and an agent team guide:
  two management agents (a project lead and a "proxy" that held the career facts and what may be
  said publicly) and six execution agents (architect, design system, copywriter, builder,
  integrator and QA) working in four waves, with a quality gate between waves. Later pages followed the same
  pattern: a design pass proposed layouts and options (the Coffee Experiment's look started as a
  Claude Design exploration), a builder implemented the chosen one, and a
  separate QA pass checked the result against the brief at desktop widths and on phones (390px)
  before anything merged. Commit messages in the working repository record those QA rounds.
- **Checks are code, not memory.** The token drift check, the unit tests for the pricing model and
  the research data, and the agent rules file (the public version is `CONTRIBUTING.md`) are how a new session knows
  what "done" means without being told again.
- **What a human decided.** Sally chose the positioning, wrote the career narrative, picked between
  design options, approved every line of copy before it went live, and said "go" on each release.
  Agents did not publish copy she had not seen.
- **How this copy was made.** A Claude Code agent exported this repository from the private one
  with an allowlist script: only the files the live pages need, no history, no branches. It ran a
  private-terms scan and a secrets scan, rebuilt the site from a clean clone, and took the screenshot
  pairs in `docs/screenshots/` to compare each page with the live site (pages that show third-party
  images have a build screenshot only).

## Use this as a starting point

This is not a template, but the parts are easy to reuse:

- **Design tokens:** edit `reference/design-tokens.json`, then run `node scripts/verify-tokens.mjs`.
  Page-level styles live in `src/styles/`.
- **Content:** the home page copy is in `src/pages/index.astro`; the shipped-work wall reads
  `src/data/showcase.json`; each case study reads its own folder in `src/data/`.
- **Case-study pattern:** a case study is one route in `src/pages/projects/<slug>/` with an opening
  island in `src/components/<slug>/`, a stylesheet in `src/styles/`, and its data in `src/data/<slug>/`.
  A companion page ("how it was made") sits beside it as a sub-route.
- **Accounts:** set `PUBLIC_BOOKING_URL` and `PUBLIC_CONTACT_FORM_KEY` in `.env` (see `.env.example`).
  The contact forms post to Web3Forms; without a key they render but will not deliver.
- **Your own agents:** `CONTRIBUTING.md` is the short rules file the agents follow. Replace the
  site-specific parts with yours.

## Limits and known issues

- This copy differs from the live site in a few places on purpose: the GitHub profile link and the
  CV PDFs are removed (`/cv` links to the CV on oisally.com instead), the booking link and form key are placeholders, links to the vendor's
  own news pages on the Siri AI and work pages are shown as plain text, and the city is written as
  "Rio". The full-name school reference is removed.
- Product screenshots, press and event photos that belong to other people are not in this copy.
  The work wall shows its built-in colored cards instead, the home page shows neutral placeholder
  cards of the same size (`scripts/make-image-placeholders.py`), and the Siri AI page drops its press
  photo. See `ASSETS.md`.
- The live site also serves pages that are not in its sitemap. `/ai` and `/cv` are included and kept
  out of the sitemap as they are live; the lab and draft pages are not included. The `/ai` page names
  "The Studio", a lab page that is not in this copy, so that name is plain text here.
- `npm run lint` reports warnings (no errors), and Svelte prints accessibility warnings for two
  elements in the LATAM explorer during tests.
- `npm ci` prints a notice that install scripts for `sharp` and `esbuild` were not run. The build
  works without them because prebuilt binaries are used.

## License

The **code** in this repository is under the MIT License (see `LICENSE`).

The **written content and images** (page copy, case-study text and research write-ups, photos,
illustrations and the portrait) are not covered by the MIT License. They remain © Sally Kellaway,
all rights reserved, except third-party images, which belong to their owners (see `ASSETS.md`).
