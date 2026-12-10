# Assets

The MIT License in this repository covers code only.

- **Photos, portrait, illustrations and painted scenes** in `src/assets/` and `public/images/`
  (except the placeholders below): © Sally Kellaway, all rights reserved. The robot and capybara
  illustrations were made for this site.
- **Third-party images are not in this repository.** The live site at oisally.com still shows them;
  this public copy leaves them out:
  - Deleted: all three files in `public/images/siri-ai/` (the Engadget press photo on the Siri AI page and
    two work-wall images from TudoCelular and Apple Newsroom) and 14 of the 15 work-wall images in
    `public/showcase/` (product screenshots and marketing images
    of Apple, Microsoft, Logitech, Firelight/FMOD, VRCC and Zero Latency products). The work wall
    falls back to its built-in colored cards.
  - Replaced with neutral placeholder cards of the same size, made by
    `scripts/make-image-placeholders.py`: 23 home-page images in `src/assets/home/` (the product
    screenshots, a game credits screen, a magazine page, a product photo, and event photos that
    show other people). The script lists each file name.
  - Kept: `public/showcase/ossic-developer-program.webp` and `src/assets/home/ossic-developer-program.jpg`,
    credited on the live site to Sally Kellaway (soundsbysal.com, archived).
- **Map data:** `src/assets/latam-ai/globe.json` is Natural Earth geometry via `world-atlas@2.0.2`
  (public domain).
- **Screenshots** in `docs/screenshots/` were taken by the export agent on 9 Dec 2026 at 1166px:
  `*-build.jpg` from this repository's build, `*-live.jpg` from oisally.com. The live screenshots of
  the work and Siri AI pages were removed because they show third-party images; the build screenshots
  of those pages and of `/ai` and `/cv` were retaken on 9 Dec 2026 after the images were taken out.
