# Meowdieval Tactics, marketing website

A static marketing site for **Meowdieval Tactics**, built from artwork and copy in the pitch deck `Meowdieval Tactics - Unity Fellowship Pitch Deck.pdf`.

Only general game information is published here. Deck slides that cover the fellowship application itself (funding ask, use of funds, roadmap commitments, etc.) are deliberately left out.

## Running the site

There is no build step and no runtime dependency on any third party. Everything (fonts, images, CSS, JS) is local.

- Quickest look: double-click `index.html`.
- Recommended local preview (so relative paths and font loading behave like a real server):

  ```powershell
  cd C:\Users\ekkii\Projects\TacticsWebsite
  python -m http.server 8000
  # open http://127.0.0.1:8000/
  ```

- Deploying: upload the whole folder as-is to any static host (Netlify, Cloudflare Pages, GitHub Pages, S3, nginx, etc.). No redirects or server configuration are required.

## Project layout

```
TacticsWebsite/
├─ index.html              Main page content and screenshot lightbox markup
├─ impressum.html          Separate Impressum page (German legal requirement)
├─ css/styles.css          Design tokens, layout, paper border-image, responsive rules, motion
├─ js/main.js              Nav state, mobile menu, scroll spy, reveals, lightbox, no-JS fallback
├─ assets/
│  ├─ fonts/               Pirata One + Nunito Sans (woff2) and their OFL licences
│  └─ images/              WebP/PNG/JPG assets extracted from the deck (see table below)
└─ README.md
```

## Page sections (index.html)

1. **Hero**: full-bleed splash art (no overlay text; screen-reader-only `h1`).
2. **Hook**: “You plan the battle. Then it’s paws off!” with Discord and email CTAs.
3. **Core gameplay loop** (paper sheet), the four step panels cropped exactly to their rounded borders from deck slide 4.
4. **Gameplay** (paper sheet), **trailer video** (placeholder), trailer caption, genre/platform/launch/team facts.
5. **Look & feel** (paper sheet), battle + placement screenshot collage (deck slide 5) and the orange ragdoll panel with the falling-cat swarm.
6. **What makes it special** (paw pattern), the plan / the rivalry / the chaos / the couch. *Point-by-point reveal animation.*
7. **Story** (paper sheet), Bruna artwork, the red star, the three effects, citizen callout.
8. **Factions** (paw pattern), Common Folk, Crown Guard, Arcane Academy, planned factions, “nine peasants” quote, painted cat cutouts. *Staggered one-by-one strip animation.*
9. **Modes & platforms** (paper sheet), map/camp screenshots, four modes, controls, “First on Steam, later on Mobile.”
10. **Team** (paper sheet), eight-person roster and studio friends.
11. **Community** (paw pattern), scroll banner, Discord CTA, cat pile decoration, contact panel with email/social links.
12. **Footer**: wordmark, links, copyright, link to Impressum.
13. **Screenshot lightbox**: dialog with three screenshots, prev/next, keyboard + focus handling.
14. **Flying ragdoll cats**: single-cat sprites thrown through the fixed backdrop on scroll-driven flight paths, one large cat dropping straight down, and two cats travelling down the paper edges in front of the content (see Motion below).

## Separate page

- **impressum.html**: German Impressum (§5 TMG) with placeholder company data, linked from footer.

## Asset provenance

Most images are the original raw assets, extracted from the pitch deck PDFs/PPTX, the supplied UI-assets and ragdoll-cat archives, trimmed to their alpha bounds and converted to WebP (except the favicons and Open Graph image). Unused source exports were removed after conversion.

| Website asset | Source in deck | Used for |
| --- | --- | --- |
| `hero-splash.webp` | Slide 1 splash artwork | Hero background |
| `favicon.png`, `apple-touch-icon.png` | Logo crop from slide 1 | Favicons |
| `og-image.jpg` | 1200×630 centre crop of slide 1 | Social share image |
| `paper-sheet.webp` | Original UI asset `GeneralPaperBackground.png` (alpha-trimmed) | CSS `border-image` sheet used for the paper sections |
| `screenshot-battle-v3.jpg` | Frame grab from the team-supplied v0.3.0 ranked screen recording (December 2026), downsized to 1280×800 | Look & feel main shot, trailer poster, lightbox |
| `videos/formation-placement-loop.mp4`, `videos/narrative-walk-loop.mp4`, `videos/story-duel-loop.mp4` (+ matching `*-poster.jpg` stills) | Short muted clips cut and downsized (854px / 640px wide) from the team-supplied v0.3.0 screen recordings (December 2026) | Looping clips in Features, Story and Narrative gameplay; play only while visible |
| `screenshot-map.webp` | PPTX slide 8 Adventure screenshot (`image30.jpg`) | Modes section and lightbox |
| `screenshot-camp.webp` | PPTX slide 2 camp screenshot (`image10.jpg`) | Modes section and lightbox |
| `loop-step-1…4.webp` | Raw images from `Meowdieval Tactics - Unity Fellowship Pitch Deck v2.pptx` (slide 4 media: shopkeeper cat, placement, battle, route map) | Core gameplay loop flowchart boxes (screenshot + numbered HTML text below, arrows between) |
| `team-cat-*.webp` | PPTX slide 17 member cats (alpha-trimmed); Fred uses the elder-wizard sprite from the ragdoll zip | Team roster, cat beside each name |
| `fishbackgroundpaper.webp` | Original UI asset `fishbackgroundpaper.png` (alpha-trimmed) | Story citizen note and community contact panel backgrounds |
| `bruna.webp`, `frame-portrait.webp` | Slide 4 Bruna artwork + portrait frame | Story section |
| `paper-strip.webp` | Slide 5 torn paper strips | Faction rows |
| `cat-wizard.webp` | Slide 5 character cutout | Faction section illustration |
| `frame-map.webp` | Slide 6/7 painted screenshot frame | Modes map overlay (lightbox trigger) |
| `hexagon.webp` | Original UI asset `shopframeback.png` | Controls and platforms block (behind glyphs) |
| `icon-keyboard.webp`, `icon-controller.webp`, `icon-mobile.webp` | Slide 6/7 platform icons | Controls and platforms block |
| `platform-note-strip.webp` | Slide 6/7 blue note strip | “First on Steam, later on Mobile.” |
| `frame-camp.webp` | Slide 14 painted screenshot frame | Modes camp overlay (lightbox trigger) |
| `paw-tile.webp` | Seamless 760×660 crop derived from the slide 14 paw-print background | Page background pattern |
| `scroll-banner.webp` | Original UI asset `fishscrolltop.png` (alpha-trimmed) | Community title banner |
| `ragdoll/*.webp` (8 singles) | Supplied `Meowdieval_Ragdoll_Cats.zip`, `Single/` sprites (alpha-trimmed, resized) | Flying backdrop cats on scroll-driven paths |
| `ragdoll/swarm.webp`, `ragdoll/pile-escape.webp`, `ragdoll/heap-sleep.webp` | Supplied zip, `Combined/` groups and `Single/` sprites | Foreground decoration: look & feel corner, factions pile, community heap |

Not used: the square paper card from the deck (it had no natural place in the web layout) and the intermediate PNG exports.

## Design notes

- **Palette** is sampled from the deck: navy background `#253267`, deep navy `#1b2347` / `#121937`, title navy `#24387a`, accent blue `#2e4a9a`, muted ink `#4a5273`, gold `#f5c84e`, parchment `#f8edc8`, cream `#fff6df`. Tokens live at the top of `css/styles.css`.
- **Materials** come from the deck itself: the torn parchment sheet (scaled with a 9-slice `border-image`), torn strips, the scroll banner, the hexagon platform icons, and the paw-print pattern.
- **Type**: Pirata One for display headings and the wordmark, Nunito Sans for body text (both self-hosted WOFF2).
- **Editorial layouts** are used instead of repeated card grids: features and modes are typographic columns separated by hairlines, the team is a hairline roster, and screenshots keep their painted frame overlays.
- **Motion**: scroll-triggered animations (pure CSS + IntersectionObserver, GSAP-like feel):
  - Paper sheets slide up into view (gameplay, story, modes, team).
  - Faction strips stagger in one-by-one with scale + X offset.
  - Feature points reveal sequentially (lead title → three feature cards).
  - Community scroll banner slides down; pitch + contact panel slide up.
  - Cat cutouts float in with rotation; loop panels lift on hover with an alpha-shaped drop shadow.
  - **Flying ragdoll cats**: single-cat sprites are thrown through the fixed backdrop as you scroll. Each cat loops across the viewport over its own scroll cycle (`data-cycle`), arcing up (`data-amp`), drifting vertically with alternating direction per pass (`data-drift`, so paths cross), hopping (`data-bounce`) and tumbling (`data-spin`); overlapping cats push each other apart so crossings read as bounces. A 60% duty cycle keeps only ~3–4 backdrop cats on screen at once. One large cat (`data-mode="drop"`) falls straight down at a fixed x position exactly once over the full page scroll (its progress is the fraction of total scrollable distance, so it never repeats; it drops behind the paper sheets and shows in the gaps between sections). Two further cats (`data-mode="edge"`, front layer above the content but below the header) travel down the left/right paper edges, overlaying sheet edges and images rather than body text. All layers are hidden without JavaScript and under `prefers-reduced-motion`.
  - Hover/focus micro-interactions on buttons, nav links, screenshots.
  - All animations honour `prefers-reduced-motion` (instant, no motion).

## Behaviour and accessibility

- Skip link, landmark elements, one `h1`, ordered heading levels and alt text / labelled controls for images and buttons.
- Mobile navigation is a full-screen menu with animated toggle, `aria-expanded`, Escape to close, click-outside-link to close, and a focus trap. It closes automatically when resizing to desktop.
- Scroll spy highlights the current nav item with `aria-current="location"` and an underline; the highlight clears in the community/footer area.
- Screenshot lightbox: opens from any framed screenshot, previous/next buttons and arrow keys, Escape or backdrop click closes, focus is trapped while open and returned to the trigger on close, background regions are made `inert`.
- **No JavaScript**: content is fully visible (reveal styles only apply once `main.js` runs), and under 1040px the header becomes static with the navigation links wrapping in flow instead of being hidden behind the unusable toggle.
- **Reduced motion**: animations, smooth scrolling and reveal transforms are disabled.
- **Contrast**: body and heading colour pairs were checked against the sampled backgrounds; the transparent header gets a faint sky-coloured haze at the top of the hero so dark nav links stay readable over the artwork.

## Editing checklist

Common updates are concentrated in a few places:

- **Discord, email, Instagram, TikTok**: search `index.html` for `discord.gg/Bfsx9sTDfh`, `katzenbande.games@gmail.com`, `katzenbande.games`. (There is no central config object; that is intentional for a static page.)
- **Release line** (“Steam Early Access · Q3 2027”, “Early Access, Q3 2027”), appears in the gameplay facts and community meta.
- **Screenshots**: replace the WebP files, update their `width`/`height` and alt text in `index.html`, and mirror the same details in the `shots` object in `js/main.js` (used by the lightbox).
- **Build caption**: “Gameplay, build v0.3.0 (December 2026)” in `index.html` and in the lightbox `shots.battle.caption`.
- **Colours and type**: CSS custom properties at the top of `css/styles.css`.

## Known follow-ups (not invented on purpose)

- **Steam page / wishlist URL**: no public Steam page exists yet (planned for Q1 2027), so the site has no Steam links or wishlist buttons. Add the real URL to the nav, hero and community CTAs when it is live.
- **Production domain**: the site does not set `og:url` or a canonical link. Once the domain is known, make `og:image` absolute (for example `https://your-domain/assets/images/og-image.jpg`) and add `<link rel="canonical">` plus `og:url`.
- **Build framing**: the community copy says the game is playable today, and the controls say “In the build today”, matching the deck. There is no public download, so no download buttons are shown, only Discord and email. Adjust the wording if public playtests open.
- **Mobile build**: listed as “Planned, follows the Steam launch”.
- **Screenshots appear a little soft**: for the best quality, replace `screenshot-*.webp` with captures at 2560×1440 or higher once a newer build exists.

## Fonts and licences

License audit of everything shipped in this folder (checked 2026-12-17). Nothing proprietary is used at runtime:

- **Fonts (self-hosted, SIL Open Font License 1.1)**: Pirata One (© 2012 Rodrigo Fuenzalida et al., `assets/fonts/OFL-PirataOne.txt`) and Nunito Sans (© 2016 The Nunito Sans Project Authors, `assets/fonts/OFL-NunitoSans.txt`). The OFL allows free use, embedding and redistribution with the licence text included, which ships alongside the subsets in `assets/fonts/`.
- **Icons (CC0 1.0)**: the Discord, Instagram and TikTok glyphs are path data from [Simple Icons](https://simpleicons.org/), dedicated to the public domain under CC0 1.0 Universal. They are inlined as an SVG sprite in `index.html`/`impressum.html` (`#i-discord`, `#i-instagram`, `#i-tiktok`). The mail envelope glyph (`#i-mail`) is a simple in-house drawing. No icon font files are shipped.
- **Code**: vanilla HTML/CSS/JS written for this site. No JavaScript or CSS libraries are loaded or bundled (no GSAP, jQuery, frameworks, analytics or trackers), and the only external request at runtime is the trailer video the team supplied. Both pages ship a strict Content-Security-Policy meta tag (`default-src 'self'`, external trailer origin allowed for media only; the Impressum's one-line `js`-class script is allowed by exact SHA-256 hash). All `target="_blank"` links carry `rel="noopener"`, and there are no inline event handlers, `eval`, storage or cookies.
- **Artwork and screenshots**: © Katzenbande. All images come from team-supplied sources (the pitch decks, the UI-assets archive, the ragdoll-cats archive and the December 2026 screen recordings) and are used here with the team's permission for this game's website.
- **itch.io snippet** (`itchio-description.html`): system fonts only (Verdana/Georgia fallbacks), no embedded assets.

## Browser support

Targets current evergreen browsers (Chrome, Edge, Firefox, Safari). It relies on CSS container query units for the scroll banners, `border-image` 9-slicing, `aspect-ratio`, `:focus-visible`, and the `inert` attribute for the lightbox background; older browsers degrade to a readable, usable page.
