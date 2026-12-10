# How agents work on this repo

The site is built and maintained by Claude Code sessions working from written briefs. These are the
rules every session follows. A person reviews and approves before anything goes live.

## Before you change anything

- Read this file and the README.
- One task per session and per branch. Say which page or component you are changing.

## Rules

1. **Copy needs the owner's approval.** Agents draft copy and present it; they do not ship words the
   owner has not seen. Never use lorem ipsum or placeholder copy in a page.
2. **Public facts only.** Describe employers' products only as they have been publicly announced.
3. **Check at the owner's screen size and on a phone.** Review every page at 1166px wide and at
   390px before calling it done. Automated checks passing is not sign-off.
4. **No generic portfolio patterns.** No skill bars, no timelines, no "I'm passionate about".
5. **Tokens have one source.** Change colors and type in `reference/design-tokens.json`, then run
   `node scripts/verify-tokens.mjs`. Do not hard-code a new palette in a component.
6. **Keep logic testable.** Put calculations and data shaping in `src/lib/` with a test beside it;
   keep Svelte components to rendering and interaction.
7. **Respect reduced motion.** Every animation needs a still, finished state for
   `prefers-reduced-motion` and for no-JS.

## The loop

1. **Design:** propose the layout (two or three options when the direction is open).
2. **Build:** implement the option the owner chose.
3. **QA:** a separate session checks the build against the brief at 1166px and on a phone, lists
   fixes, and re-checks after they land.
4. **Ship:** the owner says go; the change merges to `main` and deploys.

## Done means

`npm ci && npm run build && npm test` pass, `node scripts/verify-tokens.mjs` passes, and the QA
session's fix list is empty.
