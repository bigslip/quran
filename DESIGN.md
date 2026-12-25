# Quran.ir Design System — _The Illuminated Opening_

> **Direction:** Direction A — _Shamsa & Tazhib_ (Sacred Manuscript Sanctuary) **Scope:**
> Authoritative visual grammar, semantic tokens, typography, spacing, ornamentation, motion, RTL,
> and accessibility contract for Quran.ir surfaces. **Source of Truth in Code:** >
> `src/styles/theme.scss`, `src/styles/themes/_light.scss`, `src/styles/themes/_dark.scss`,
> `src/styles/themes/_sepia.scss`, `src/styles/_breakpoints.scss`, `src/styles/fonts.scss`.

---

## 1. Visual Philosophy & Core Principles

1. **Sacred Text Primacy:** Quranic calligraphy (`القرآن الكريم`) and authentic Uthmanic Hafs verse
   script are the focal centerpiece; navigation chrome, search, and prayer metadata recede calmly
   around them.
2. **Manuscript Restraint:** Replace high-glare neon glows, diagonal streak patterns, and dot-matrix
   grids with warm vellum/lapis grounds, crisp hairline borders, subtle radial warmth, and a
   delicate 12-point Persian _Shamsa_ geometric rosette watermark.
3. **Calm Symmetry & Above-the-Fold Rhythm:** Centered vertical cadence brings Header → Living Ayah
   Card → Unified Search → Single-Row Calligraphic Quick Rail → Compact Prayer Horizon Strip cleanly
   above a `1440×900` fold, revealing the Surah/Juz navigation tabs immediately at the base.
4. **3-Theme Parity & Bi-Directional Craft:** Every surface must be authored solely with semantic
   CSS custom properties and CSS logical properties (`inline-size`, `block-size`, `margin-inline`,
   `padding-block`, `inset-inline`, `text-align: start`)—zero hardcoded colors or physical
   `left`/`right`.

### Retired Anti-Patterns (Do Not Reintroduce)

- Electric cyan (`#00f2fe`), neon mint (`#05ffa1`), or heavy neon drop-shadow halos in dark mode.
- Skewed diagonal light streaks and `20px` dot-matrix grid backdrops (`ElegantDarkPattern`).
- Pulsing server-status dots in greetings or multi-row pill stacks.
- Duplicate "Continue Reading" CTAs competing across adjacent sections.

---

## 2. Unified 3-Theme Color System

Themes switch via `[data-theme='light' | 'dark' | 'sepia' | 'auto']` on `<html>` / `<body>` (managed
by `src/styles/ThemeProvider.tsx` and pre-paint bootstrap `src/styles/themeBootstrapScript.ts`).

### Hero & Sanctuary Semantic Tokens

| Semantic Token             | Light (_Daylight Vellum_)   | Dark (_Tahajjud Midnight_) | Sepia (_Heirloom Parchment_) | Role                                            |
| :------------------------- | :-------------------------- | :------------------------- | :--------------------------- | :---------------------------------------------- |
| `--hero-canvas-bg`         | `#faf6ee`                   | `#0b1320`                  | `#f5ecd8`                    | Hero stage ground                               |
| `--hero-canvas-glow`       | `rgba(176, 125, 43, 0.08)`  | `rgba(217, 164, 65, 0.09)` | `rgba(154, 99, 26, 0.08)`    | Soft top ambient radial wash                    |
| `--hero-shamsa-stroke`     | `rgba(176, 125, 43, 0.16)`  | `rgba(217, 164, 65, 0.14)` | `rgba(154, 99, 26, 0.17)`    | Hairline 12-point Shamsa rosette                |
| `--hero-calligraphy-color` | `#0b4f3f`                   | `#f3efe6`                  | `#1b4d3e`                    | `القرآن الكريم` calligraphy & Surah glyphs      |
| `--hero-card-bg`           | `#fffdf8`                   | `#101b2e`                  | `#fbf7ee`                    | Illuminated Ayah card & chip surface            |
| `--hero-card-border-outer` | `#d4b475`                   | `rgba(217, 164, 65, 0.36)` | `#c8a96e`                    | Outer hairline manuscript border & hover accent |
| `--hero-card-border-inner` | `rgba(212, 180, 117, 0.45)` | `rgba(217, 164, 65, 0.18)` | `rgba(200, 169, 110, 0.45)`  | Inner double-rule frame & subtle dividers       |
| `--hero-primary-bg`        | `#0b4f3f`                   | `#2fa8a0`                  | `#1b4d3e`                    | Primary pills (Listen, Continue, Next Prayer)   |
| `--hero-primary-hover`     | `#083d30`                   | `#3bc0b7`                  | `#143d31`                    | Primary pill hover state                        |
| `--hero-primary-fg`        | `#faf6ee`                   | `#0b1320`                  | `#fbf7ee`                    | Foreground text/icons on primary pills          |
| `--hero-accent-gold`       | `#8f6019`                   | `#d9a441`                  | `#8a5614`                    | Eyebrow labels, links, dividers, icons          |
| `--hero-search-bg`         | `#ffffff`                   | `#121e33`                  | `#fbf7ee`                    | Unified search bar surface                      |
| `--hero-search-border`     | `#ddd3be`                   | `#243452`                  | `#cdbb99`                    | Search bar & outline chip hairline border       |
| `--hero-strip-bg`          | `#f3ecdc`                   | `#0f1a2c`                  | `#efe4ce`                    | Prayer Horizon Strip & milestone chip ground    |
| `--hero-strip-border`      | `#dfcfa9`                   | `rgba(217, 164, 65, 0.24)` | `#d4c19c`                    | Prayer Horizon Strip & secondary hairline       |
| `--hero-ink-primary`       | `#1c1917`                   | `#f3efe6`                  | `#261e16`                    | Arabic verse, prayer times, primary copy        |
| `--hero-ink-secondary`     | `#5c554b`                   | `#9fa8b7`                  | `#6b5e4f`                    | Translations, dates, placeholders, metadata     |

### Mushaf Codex Body Semantic Tokens (`--body-*`)

| Semantic Token                | Light (_Daylight Vellum_)   | Dark (_Tahajjud Midnight_) | Sepia (_Heirloom Parchment_) | Role                                                   |
| :---------------------------- | :-------------------------- | :------------------------- | :--------------------------- | :----------------------------------------------------- |
| `--body-canvas-bg`            | `#faf6ee`                   | `#0b1320`                  | `#f5ecd8`                    | Continuous homepage body ground                        |
| `--body-folio-bg`             | `#fffdf8`                   | `#101b2e`                  | `#fbf7ee`                    | Codex folio spread, Juz folios & guide tile surface    |
| `--body-folio-border-outer`   | `#d4b475`                   | `rgba(217, 164, 65, 0.36)` | `#c8a96e`                    | Outer double-frame manuscript hairline                 |
| `--body-folio-border-inner`   | `rgba(212, 180, 117, 0.42)` | `rgba(217, 164, 65, 0.16)` | `rgba(200, 169, 110, 0.42)`  | Inner inset hairline & centered Ledger spine           |
| `--body-row-divider`          | `rgba(176, 125, 43, 0.16)`  | `rgba(217, 164, 65, 0.12)` | `rgba(154, 99, 26, 0.16)`    | Hairline Surah ledger row separator                    |
| `--body-row-hover-bg`         | `#f3ecdc`                   | `#16243d`                  | `#efe4ce`                    | Calm parchment/lapis row & tile hover wash             |
| `--body-row-accent`           | `#0b4f3f`                   | `#2fa8a0`                  | `#1b4d3e`                    | Active filter pills, inline-start hover bar & tab rule |
| `--body-accent-fg`            | `#faf6ee`                   | `#0b1320`                  | `#fbf7ee`                    | Foreground text/icons on `--body-row-accent`           |
| `--body-control-bg`           | `#fffdf8`                   | `#121e33`                  | `#fbf7ee`                    | Search input, inactive pills, sort & view toggle       |
| `--body-control-border`       | `#ddd3be`                   | `#243452`                  | `#cdbb99`                    | Index toolbar control hairline border                  |
| `--body-control-border-hover` | `#b07d2b`                   | `rgba(217, 164, 65, 0.48)` | `#9a631a`                    | Control hover hairline accent                          |
| `--body-ink-primary`          | `#1c1917`                   | `#f3efe6`                  | `#261e16`                    | Surah names, titles, active tab & toolbar text         |
| `--body-ink-secondary`        | `#5c554b`                   | `#9fa8b7`                  | `#6b5e4f`                    | Translations, ayah counts, inactive tabs & metadata    |
| `--body-accent-gold`          | `#8f6019`                   | `#d9a441`                  | `#8a5614`                    | Rub el Hizb numerals, eyebrows & Juz jump links        |
| `--body-calligraphy-color`    | `#0b4f3f`                   | `#f3efe6`                  | `#1b4d3e`                    | Calligraphic Arabic Surah ligatures (`surahnames`)     |

### Global Surface & Interactive Tokens

| Token                         | Light                                                                 | Dark                                                                | Sepia                                                                 |
| :---------------------------- | :-------------------------------------------------------------------- | :------------------------------------------------------------------ | :-------------------------------------------------------------------- |
| `--color-primary`             | `#0b4f3f`                                                             | `#2fa8a0`                                                           | `#1b4d3e`                                                             |
| `--color-on-primary`          | `#faf6ee`                                                             | `#0b1320`                                                           | `#fbf7ee`                                                             |
| `--color-accent-gold`         | `#8f6019`                                                             | `#d9a441`                                                           | `#8a5614`                                                             |
| `--color-background-default`  | `#faf6ee`                                                             | `#0b1320`                                                           | `#f5ecd8`                                                             |
| `--color-background-elevated` | `#fffdf8`                                                             | `#0f1a2c`                                                           | `#fbf7ee`                                                             |
| `--color-focus-ring`          | `#0b4f3f`                                                             | `#3bc0b7`                                                           | `#1b4d3e`                                                             |
| `--shadow-card`               | `0 6px 24px rgba(28, 25, 23, 0.06), 0 0 1px rgba(176, 125, 43, 0.22)` | `0 8px 32px rgba(4, 9, 18, 0.48), 0 0 1px rgba(217, 164, 65, 0.24)` | `0 6px 24px rgba(100, 80, 50, 0.08), 0 0 1px rgba(154, 99, 26, 0.22)` |

### Verified WCAG Contrast Matrix

All foreground/background pairings meet WCAG 2.1 AA (≥ 4.5:1 for normal text), with primary reading
ink exceeding AAA (≥ 7:1):

| Pairing                                         |  Light  |  Dark   |  Sepia  |
| :---------------------------------------------- | :-----: | :-----: | :-----: |
| `--hero-ink-primary` on `--hero-canvas-bg`      | 16.22:1 | 16.22:1 | 13.97:1 |
| `--hero-ink-primary` on `--hero-card-bg`        | 17.20:1 | 15.02:1 | 15.35:1 |
| `--hero-ink-secondary` on `--hero-canvas-bg`    | 6.82:1  | 7.76:1  | 5.35:1  |
| `--hero-ink-secondary` on `--hero-strip-bg`     | 6.25:1  | 7.27:1  | 4.99:1  |
| `--hero-primary-fg` on `--hero-primary-bg`      | 8.84:1  | 6.41:1  | 9.02:1  |
| `--hero-accent-gold` on `--hero-card-bg`        | 5.36:1  | 7.66:1  | 5.74:1  |
| `--hero-accent-gold` on `--hero-canvas-bg`      | 5.05:1  | 8.28:1  | 5.22:1  |
| `--hero-accent-gold` on `--hero-strip-bg`       | 4.63:1  | 7.75:1  | 4.87:1  |
| `--body-ink-primary` on `--body-folio-bg`       | 17.20:1 | 15.02:1 | 15.35:1 |
| `--body-ink-primary` on `--body-row-hover-bg`   | 14.86:1 | 13.52:1 | 13.02:1 |
| `--body-ink-secondary` on `--body-folio-bg`     | 7.23:1  | 7.19:1  | 5.88:1  |
| `--body-ink-secondary` on `--body-row-hover-bg` | 6.25:1  | 6.47:1  | 4.99:1  |
| `--body-accent-gold` on `--body-folio-bg`       | 5.36:1  | 7.66:1  | 5.74:1  |
| `--body-accent-gold` on `--body-row-hover-bg`   | 4.63:1  | 6.90:1  | 4.87:1  |
| `--body-accent-fg` on `--body-row-accent`       | 8.84:1  | 6.41:1  | 9.02:1  |
| `--body-calligraphy-color` on `--body-folio-bg` | 9.37:1  | 15.02:1 | 9.02:1  |

---

## 3. Typography Ramp & Script Integrity

| Role                         | Font Family                                                 | Size                                           | Weight        | Line Height        | Notes                                                                |
| :--------------------------- | :---------------------------------------------------------- | :--------------------------------------------- | :------------ | :----------------- | :------------------------------------------------------------------- |
| **Sacred Calligraphy**       | Vector SVG (`AlQuranCalligraphy`)                           | `164px` → `192px` (tablet) → `204px` (desktop) | —             | aspect `513 / 294` | Uses `currentColor`, paired with `.srOnly` `<h1>`                    |
| **Quranic Verse (Ayah)**     | `'UthmanicHafs', 'Kitab', serif`                            | `clamp(1.5rem, 3.2vw, 2.05rem)`                | `400`         | `2.3`              | Always `dir="rtl" lang="ar" translate="no"` to protect diacritics    |
| **Surah Calligraphic Chips** | `'surahnames'` (`sura_names.woff2`)                         | `1.25rem`                                      | `400`         | `1`                | Decorative ligature code (`036`, `067`, `018`), `aria-hidden="true"` |
| **Display Accents (LTR)**    | `var(--font-family-display)` (`Cinzel`, `Playfair Display`) | `0.875rem` – `0.95rem`                         | `600` – `700` | `1.15`             | Inherited locale font & `letter-spacing: normal` in RTL              |
| **UI Body (Latin)**          | `'Figtree'` / `var(--font-family-sans)`                     | `0.875rem` (`--font-size-small`) – `1rem`      | `400` – `600` | `1.4` – `1.6`      | `tabular-nums` on all prayer clocks & countdowns                     |
| **UI Body (Persian `/fa`)**  | `'Vazirmatn'` (variable `100 900`)                          | Same scale                                     | `400` – `600` | `1.5`              | `letter-spacing: normal`; Persian digits & Solar Hijri               |
| **UI Body (Arabic `/ar`)**   | `'Kitab', 'NotoNaskhArabic'`                                | Same scale                                     | `400` – `600` | `1.5`              | `letter-spacing: normal`; Arabic-Indic numerals                      |
| **Eyebrow Label**            | Inherit UI sans                                             | `0.72rem`                                      | `600`         | `1.4`              | `letter-spacing: 0.14em; text-transform: uppercase` (reset in RTL)   |
| **Metadata / Prayer Strip**  | Inherit UI sans                                             | `0.68rem` – `0.84rem`                          | `500` – `600` | `1.2` – `1.25`     | Single-line `white-space: nowrap`, `tabular-nums`                    |

---

## 4. Layout Grid, Breakpoints & Spacing Rhythm

### Breakpoints (`src/styles/_breakpoints.scss`)

- **Mobile S / M / L:** `320px` / `375px` / `425px`
- **Tablet:** `768px` (`@include breakpoints.tablet`)
- **Desktop:** `1024px` (`@include breakpoints.desktop`)
- **Desktop L:** `1280px` (`@include breakpoints.desktopL`)

### Hero Vertical Cadence & Container Widths

- **Hero Inner Container (`HomePageHero`):** `max-inline-size: 960px`, centered,
  `padding-inline: 15px`, `padding-block: 14px 12px` (`16px 12px` tablet+), `gap: 12px` (`14px`
  tablet+).
- **Illuminated Ayah Card (`LivingAyahCard`):** `max-inline-size: 680px`, `min-block-size: 208px`
  (`220px` tablet+), `padding: 18px` (`20px 36px` tablet+), `gap: 10px`.
- **Unified Search Bar (`SanctuaryCommandBar`):** `max-inline-size: 620px`, `min-block-size: 48px`,
  `padding: 10px 18px`.
- **Calligraphic Quick Rail (`HeroQuickRail`):** `max-inline-size: 760px`, centered flex-wrap row,
  `gap: 8px` (`10px` tablet+).
- **Prayer Horizon Strip (`SpiritualPrayerRibbon`):** `max-inline-size: 1040px`,
  `min-block-size: 56px` on desktop single row (2-row grid below `1024px`: location + toggle on top,
  5 prayers separated by hairline below).

### Mushaf Codex Body Layout & Hierarchy (`src/components/chapters/MushafCodex/`)

- **Continuous Manuscript Ground:** Homepage body flows seamlessly on `--body-canvas-bg` directly
  from the Hero's Prayer Horizon Strip down to the Colophon Footer's tapered gold top rule.
- **Unified Index Toolbar (`MushafIndexToolbar`):** Leading hairline-underlined Radix tabs (**Surah
  · Juz · Revelation Order**) paired with inline search filter, **All / Makki / Madani** filter
  pills, semantic sort toggle, and tablet/desktop (`>= 768px`) **Ledger | Grid** layout switch
  (SSR-safe `localStorage` persistence).
- **Row-Major Two-Column Ledger (`MushafCodexSpread`, default):** All 114 Surahs rendered inside
  `ManuscriptFrame` in a row-major 2-column CSS Grid on desktop (`>= 1024px`: `1 | 2`, `3 | 4`, …,
  `113 | 114`, single column below `1024px`) with a centered hairline gold vertical spine and
  `content-visibility: auto`. Top `JuzJumpStrip` (`1 · 5 · 10 · 15 · 20 · 25 · 30`) renders only in
  unfiltered ascending Surah view.
- **Alternate Folio Grid (`data-layout="grid"`):** 3-column desktop / 2-column tablet hairline
  `MushafCodexCard` tiles sharing the same Rub el Hizb numeral medallion, translated meaning,
  metadata, and calligraphic Arabic ligature.
- **Manuscript Juz Folios (`JuzView`):** All 30 Juz displayed as hairline folio cards with compact
  `MushafJuzSurahRow` links (`juz-${juzId}-container`).
- **Curated Reading Guides (`ExploreTopicsSection`):** `CURATED READING GUIDES` eyebrow + 5 same-tab
  hairline manuscript tiles with 8-point star icons and RTL-safe arrows (horizontal scroll below
  `768px`, 5-column grid on `>= 768px`), separated from the Codex by `OrnamentalDivider`.

---

## 5. Borders, Radii & Tazhib Ornamentation

| Element                        | Border / Stroke                                                                                               | Radius                      | Ornamental Craft                                                                                                  |
| :----------------------------- | :------------------------------------------------------------------------------------------------------------ | :-------------------------- | :---------------------------------------------------------------------------------------------------------------- |
| **12-Point Shamsa Rosette**    | `0.6` – `1.15px` `currentColor` (`--hero-shamsa-stroke`)                                                      | —                           | Radial alpha mask fading at `84%`; `360px` mobile / `520px` tablet / `580px` desktop; `aria-hidden="true"`        |
| **Ornamental Divider**         | `1px` tapered gold rule + central diamond (`OrnamentalDivider`)                                               | —                           | `180px` mobile / `220px` tablet × `14px`, colored `--hero-accent-gold`                                            |
| **Living Ayah Card**           | Outer `1px solid var(--hero-card-border-outer)` + inner `1px solid var(--hero-card-border-inner)` inset `6px` | Outer `14px` / Inner `9px`  | Four `16×16px` notched SVG manuscript corners (`ManuscriptCorners`), mirrored explicitly for `[dir='rtl']`        |
| **Unified Search Bar**         | `1px solid var(--hero-search-border)`, gold hover & focus outline                                             | `12px`                      | `⌘K` / `Ctrl+K` badge hidden on mobile (`< 768px`) and `@media (pointer: coarse)`                                 |
| **Action Pills & Surah Chips** | `1px` solid (`transparent` primary, `--hero-search-border` chips)                                             | `var(--border-radius-pill)` | Contextual markers: subtle Friday gold star on Al-Kahf, night crescent on Al-Mulk                                 |
| **Prayer Horizon Strip**       | `1px solid var(--hero-strip-border)`                                                                          | `14px`                      | Current prayer outlined in `--hero-card-border-outer`; next prayer filled `--hero-primary-bg` with live countdown |
| **Manuscript Frame**           | Outer `1px solid var(--body-folio-border-outer)` + inner `1px solid var(--body-folio-border-inner)`           | Outer `14px` / Inner `9px`  | Self-contained notched SVG corners (`ManuscriptFrame`), mirrored explicitly for `[dir='rtl']`, `aria-hidden`      |
| **Rub el Hizb Marker**         | `1px` geometric 8-point star stroke (`--body-accent-gold`)                                                    | —                           | `RubElHizbMarker` numeral medallion (`01`–`114`, localized digits at full opacity for WCAG AA)                    |
| **Surah Calligraphy**          | `font-family: 'surahnames' !important; color: var(--body-calligraphy-color)`                                  | —                           | `SurahCalligraphy` 3-digit padded glyph (`aria-hidden="true" translate="no"`), immune to locale font overrides    |
| **Codex Row / Guide Tile**     | Hairline `--body-row-divider` / `--body-folio-border-outer`                                                   | `10px` (cards/tiles)        | Warm hover wash (`--body-row-hover-bg`) + `3px` inline-start `--body-row-accent` edge; zero layout shift          |

---

## 6. Motion Grammar & Reduced Motion

- **Timing Tokens (`src/styles/theme.scss`):**
  - `--transition-fast: 0.16s` — Hover/focus colors, pill press (`translateY(1px)`), arrow nudge
    (`translateX(2px)`), chevron rotation (`180deg`).
  - `--transition-moderate: 0.2s` — Expandable sanctuary panel fade-in (`fadeIn`, `-4px` → `0`),
    arch card hover lift (`-4px`).
  - `--transition-regular: 0.4s` — Cross-theme surface & calligraphy color transitions.
- **Audio Waveform:** 7 hairline bars (`1.75px` wide) animate smoothly with staggered
  `waveformPulse` (`1.1s ease-in-out infinite`) only while the displayed verse is actively playing
  in XState (`AudioPlayerMachineContext`).
- **Skeleton Shimmer:** Subtle `1.6s` horizontal sheen using `--hero-card-border-inner` and
  `--hero-canvas-glow` on fixed-height placeholders to prevent layout shift.
- **Reduced Motion Contract:** Every animated component includes
  `@include breakpoints.reducedMotion` (`@media (prefers-reduced-motion: reduce)`), setting
  `transition: none` and `animation: none`.

---

## 7. Accessibility, RTL & Hydration Contract

- **Touch Targets:** Minimum `44×44px` on mobile and `40×40px` on tablet/desktop across every
  interactive button, link, chip, and prayer strip control.
- **Keyboard Focus & Order:** Logical DOM tab order (`Navbar` → `Play/Pause Ayah` → `Read in Surah`
  → `Search` → `Continue/Start Reading` → `Yaseen` → `Al-Mulk` → `Al-Kahf` → `114 Surahs` →
  `Prayer Location` → `All times` expand toggle) with high-contrast `2px` `:focus-visible` outlines
  (`outline-offset: 2px`).
- **ARIA Semantics:** `aria-pressed` & `aria-busy` on the audio Listen pill; `aria-expanded` &
  `aria-controls` on the Prayer Horizon Strip expand toggle; `role="region"` on the expanded
  sanctuary panel; `aria-hidden="true"` on all decorative SVGs (`ShamsaRosette`,
  `OrnamentalDivider`, `ManuscriptCorners`, `AudioWaveform`, `surahnames` glyphs).
- **RTL Rules:**
  - All spacing/sizing/positioning uses CSS logical properties.
  - Directional icons (`.readArrow`) and asymmetric corner ornaments (`ManuscriptCorners`)
    explicitly mirror under `[dir='rtl']`.
  - Uppercase `letter-spacing` is reset to `normal` under `[dir='rtl']` to preserve connected
    Arabic/Persian cursive glyphs.
  - Quranic Arabic verse blocks always carry `dir="rtl" lang="ar" translate="no"`.
- **Safe Hydration & Resilience:**
  - Client-only greetings, Hijri/Solar dates, Friday/Night markers, and persisted reading resume
    state are gated behind `useHasMounted()` (with `suppressHydrationWarning` on dynamic text
    spans).
  - `useLivingAyah` falls back gracefully to Surah Ash-Sharh `94:6` (_إِنَّ مَعَ الْعُسْرِ يُسْرًا_)
    when offline or when verse fetching fails.
  - All `next-translate` calls supply 3rd-argument `{ default: '...' }` fallbacks so unlocalized
    locales never expose raw translation keys.

---

## 8. Surah Reader & Audio Player — _The Manuscript Dock & Illuminated Surah Page_

> **Direction:** Concept A — _The Manuscript Dock & Illuminated Surah Page_ > **Surfaces:**
> `src/components/AudioPlayer/`, `src/components/QuranReader/ContextMenu/`,
> `src/components/chapters/ChapterHeader/`, `src/components/QuranReader/TranslationView/`,
> `src/components/QuranReader/ReadingView/`, `src/components/dls/ManuscriptCorners/`.

### Manuscript Dock Audio Player Tokens (`--player-*`)

| Semantic Token                | Light (_Daylight Vellum_)   | Dark (_Tahajjud Midnight_) | Sepia (_Heirloom Parchment_) | Role                                              |
| :---------------------------- | :-------------------------- | :------------------------- | :--------------------------- | :------------------------------------------------ |
| `--player-dock-bg`            | `rgba(255, 253, 248, 0.96)` | `rgba(16, 27, 46, 0.96)`   | `rgba(251, 247, 238, 0.96)`  | Floating Manuscript Dock & mobile sheet ground    |
| `--player-dock-border-outer`  | `#d4b475`                   | `rgba(217, 164, 65, 0.36)` | `#c8a96e`                    | Outer hairline gold dock border & focus hover     |
| `--player-dock-border-inner`  | `rgba(212, 180, 117, 0.42)` | `rgba(217, 164, 65, 0.16)` | `rgba(200, 169, 110, 0.42)`  | Inner `1px` inset rule & utility rail divider     |
| `--player-pill-bg`            | `#f3ecdc`                   | `#16243d`                  | `#efe4ce`                    | Reciter pill, Speed (`1.0×`), Hifz/Repeat surface |
| `--player-pill-bg-hover`      | `#ebe1cb`                   | `#1d2f4f`                  | `#e6d7ba`                    | Pill & icon button hover wash                     |
| `--player-pill-border`        | `#ddd3be`                   | `#243452`                  | `#cdbb99`                    | Rest hairline border on dock pills                |
| `--player-pill-border-hover`  | `#b07d2b`                   | `rgba(217, 164, 65, 0.48)` | `#9a631a`                    | Hover hairline accent on dock controls            |
| `--player-primary-bg`         | `#0b4f3f`                   | `#2fa8a0`                  | `#1b4d3e`                    | Play/Pause medallion, scrubber & volume fill      |
| `--player-primary-hover`      | `#083d30`                   | `#3bc0b7`                  | `#143d31`                    | Primary medallion hover state                     |
| `--player-primary-fg`         | `#faf6ee`                   | `#0b1320`                  | `#fbf7ee`                    | Icon foreground on Play/Pause medallion & badges  |
| `--player-accent-gold`        | `#8f6019`                   | `#d9a441`                  | `#8a5614`                    | Active Repeat/Hifz count badge & accent ink       |
| `--player-accent-gold-bg`     | `rgba(176, 125, 43, 0.14)`  | `rgba(217, 164, 65, 0.16)` | `rgba(154, 99, 26, 0.14)`    | Active Repeat/Hifz pill wash                      |
| `--player-accent-gold-border` | `rgba(176, 125, 43, 0.48)`  | `rgba(217, 164, 65, 0.45)` | `rgba(154, 99, 26, 0.48)`    | Active Repeat/Hifz & loading border               |
| `--player-ink-primary`        | `#1c1917`                   | `#f3efe6`                  | `#261e16`                    | Reciter name, popover headings, active icons      |
| `--player-ink-secondary`      | `#5c554b`                   | `#9fa8b7`                  | `#6b5e4f`                    | Timestamps, Ayah progress subtitle, idle icons    |
| `--player-track-bg`           | `#ede4d0`                   | `#1b2a44`                  | `#e6d8be`                    | Top progress scrubber & volume rail track         |
| `--player-track-buffered`     | `rgba(176, 125, 43, 0.3)`   | `rgba(217, 164, 65, 0.26)` | `rgba(154, 99, 26, 0.3)`     | Non-interactive buffered audio range fill         |
| `--player-thumb-bg`           | `#b07d2b`                   | `#d9a441`                  | `#9a631a`                    | Burnished-gold progress & volume thumb            |
| `--player-popover-bg`         | `#fffdf8`                   | `#101b2e`                  | `#fbf7ee`                    | Reciter, Speed, Experience & Volume popovers      |
| `--player-popover-border`     | `#d4b475`                   | `rgba(217, 164, 65, 0.36)` | `#c8a96e`                    | Popover outer hairline gold border                |

### Illuminated Surah Reader Tokens (`--reader-*`)

| Semantic Token                      | Light (_Daylight Vellum_)   | Dark (_Tahajjud Midnight_) | Sepia (_Heirloom Parchment_) | Role                                                 |
| :---------------------------------- | :-------------------------- | :------------------------- | :--------------------------- | :--------------------------------------------------- |
| `--reader-canvas-bg`                | `#faf6ee`                   | `#0b1320`                  | `#f5ecd8`                    | Surah reading page ground                            |
| `--reader-header-bg`                | `rgba(250, 246, 238, 0.92)` | `rgba(11, 19, 32, 0.92)`   | `rgba(245, 236, 216, 0.92)`  | Frosted Illuminated Reader Header (`ContextMenu`)    |
| `--reader-header-border`            | `rgba(176, 125, 43, 0.24)`  | `rgba(217, 164, 65, 0.22)` | `rgba(154, 99, 26, 0.26)`    | Hairline gold header bottom rule                     |
| `--reader-pill-bg`                  | `#f3ecdc`                   | `#16243d`                  | `#efe4ce`                    | Header metadata, segmented toggle & quick pills      |
| `--reader-pill-border`              | `#ddd3be`                   | `#243452`                  | `#cdbb99`                    | Hairline border on reader header pills               |
| `--reader-pill-active-bg`           | `#0b4f3f`                   | `#2fa8a0`                  | `#1b4d3e`                    | Active Reading/Translation segment fill              |
| `--reader-pill-active-fg`           | `#faf6ee`                   | `#0b1320`                  | `#fbf7ee`                    | Active Reading/Translation segment foreground        |
| `--reader-cartouche-fill`           | `#0b4f3f`                   | `#143a47`                  | `#1b4d3e`                    | Tazhib arabesque cartouche wing primary enamel       |
| `--reader-cartouche-stroke`         | `#083d30`                   | `#2fa8a0`                  | `#143d31`                    | Tazhib wing inner outline & contour                  |
| `--reader-cartouche-gold`           | `#b07d2b`                   | `#d9a441`                  | `#9a631a`                    | Tazhib arabesque filigree, dots & Shamsa watermark   |
| `--reader-cartouche-bg`             | `#fffdf8`                   | `#101b2e`                  | `#fbf7ee`                    | Central Surah calligraphy plaque ground              |
| `--reader-ayah-active-bg`           | `#fffdf8`                   | `#101b2e`                  | `#fbf7ee`                    | Illuminated active reciting Ayah card ground         |
| `--reader-ayah-active-border-outer` | `#d4b475`                   | `rgba(217, 164, 65, 0.36)` | `#c8a96e`                    | Active Ayah outer hairline gold rule (`14px` radius) |
| `--reader-ayah-active-border-inner` | `rgba(212, 180, 117, 0.42)` | `rgba(217, 164, 65, 0.16)` | `rgba(200, 169, 110, 0.42)`  | Active Ayah `6px` inset inner hairline rule          |
| `--reader-word-highlight-bg`        | `rgba(11, 79, 63, 0.12)`    | `rgba(47, 168, 160, 0.22)` | `rgba(27, 77, 62, 0.13)`     | Snug active reciting word backdrop pill              |
| `--reader-word-highlight-fg`        | `#0b4f3f`                   | `#5ad4cc`                  | `#143d31`                    | Active reciting word ink tint                        |
| `--reader-verse-divider`            | `rgba(176, 125, 43, 0.18)`  | `rgba(217, 164, 65, 0.14)` | `rgba(154, 99, 26, 0.2)`     | Hairline gold separator between idle verses          |

### Surface Architecture & Layout Grammar

- **Floating Manuscript Dock (`AudioPlayer` + `AudioPlayerBody`):**
  - **Desktop / Tablet (`>= 768px`):** Centered floating dock (`max-inline-size: min(94%, 64rem)`,
    `inset-block-end: 18px`, `border-radius: 18px`, `min-block-size: 4.25rem`,
    `box-sizing: border-box`) with double hairline gold border (`--player-dock-border-outer` + inset
    `--player-dock-border-inner`), an integrated top-edge hairline progress scrubber (`4px`
    expanding to `6px` on hover/focus with a non-interactive buffered fill and burnished-gold
    thumb), and a 3-zone logical CSS Grid (`minmax(0, 1fr) auto minmax(auto, 1fr)`):
    1. **Inline-Start (`ReciterPill`):** `36×36px` circular portrait (`ReciterAvatar`, backed by
       static `RECITER_PORTRAIT_MAP` with zero-404 monogram fallback), reciter name (`dir="auto"`),
       and localized `Surah · Ayah X / Y` subtitle. 1-click opens `QuickReciterPopover`
       (`side="top"`, `align="start"`, Fuse.js instant search, dynamic style filter chips,
       `#audio-player-reciter-list`).
    2. **Center (`PlaybackControls`):**
       `[Elapsed] [Prev Ayah] [44×44px Play/Pause Medallion] [Next Ayah] [Duration]` with localized
       `tabular-nums` timers.
    3. **Inline-End (`DockUtilityControls`):** Direct 1-tap `1.0×` Speed popover
       (`PlaybackSpeedControl`), `Hifz` Repeat modal trigger with live burnished-gold
       remaining-count badge (`RepeatControlButton`), Experience popover (`ExperiencePopoverButton`,
       Auto-Scroll & Word Tooltip toggles), inline desktop Volume slider / tablet popover
       (`VolumeControl`), direct `DownloadAudioButton`, and `CloseButton`. All desktop interactive
       pills & buttons meet `>= 40×40px` touch targets.
  - **Mobile (`< 768px`):** Full-width bottom sheet dock (`border-start-start-radius: 18px`,
    `border-start-end-radius: 18px`, `min-block-size: 6.75rem`,
    `padding-block-end: env(safe-area-inset-bottom)`), split into **Tier 1** (`ReciterPill` +
    `Prev / Play / Next`) and **Tier 2** (hairline-separated utility rail with `>= 44×44px` tap
    targets). Tapping the Reciter Pill opens a Radix `Dialog` bottom sheet
    (`max-block-size: 65dvh`).
  - **Embedded Study Mode (`isEmbedded`) & Radio Mode (`RadioPlaybackControl`):** Flush top-bordered
    dock inside `StudyModeModal` with `shouldUseModalZIndex` (`--z-index-ultra`) on every portalled
    popover so popovers stack cleanly above the modal; Radio Mode renders a matching station pill +
    Play/Pause & Close controls.
- **Illuminated Reader Header (`ContextMenu`):**
  - Three-zone frosted manuscript bar (`--reader-header-bg` + `--reader-header-border`): **Start
    Zone** (`Surahs / Surah Name · N` breadcrumb + `PageInfo` metadata pill), **Center Zone**
    (hairline segmented `Verse by Verse | Reading` pill toggle), and **End Zone** (quick `A+ / A-`
    font stepper & Translation selector pill at `>= 1280px` when no sidebar is open,
    Light/Dark/Sepia `QuickThemeToggle`, and `SettingsButton`), topped off by a hairline reading
    `ProgressBar`.
- **Tazhib Surah Cartouche Banner (`ChapterHeader` + `TazhibSurahCartouche`):**
  - Symmetric inline SVG arabesque wings (`TazhibCartoucheWing`) colored solely with
    `--reader-cartouche-*` tokens flanking a central manuscript plaque backed by a faint
    `12-point ShamsaRosette` watermark (`opacity: 0.14`). Displays calligraphic Surah ligature
    (`font-family: 'surahnames' !important`), deduplicated `<h1>` title
    (`Surah Al-Mulk · The Sovereignty` in non-Arabic; `سورة الملك · ٦٧` in Arabic to prevent 3× name
    repetition), localized `Meccan · 30 Ayahs · Juz 29` metadata, calm action strip, and
    `BismillahSection`.
- **Active Ayah Illumination (`TranslationViewCell` & `ReadingView`):**
  - Idle verses rest on `--reader-canvas-bg` separated by `--reader-verse-divider` rules.
  - The actively reciting verse elevates into `.highlightedContainer` (`--reader-ayah-active-bg`,
    `14px` outer gold rule, `6px` inset inner rule, `content-visibility: visible`, conditionally
    mounted shared `ManuscriptCorners`), with active word highlighting painted via a snug `::before`
    backdrop pill (`--reader-word-highlight-bg` / `--reader-word-highlight-fg`).

### Bi-Directional (LTR & RTL) & Audio Sync Contract

- **RTL Fidelity:** Every spacing, sizing, border, and grid rule uses CSS logical properties.
  `ReciterPill` and `QuickReciterPopover` (`align="start"`) anchor right in RTL; `Slider` receives
  explicit `direction={direction}` so scrubber and volume fill right→left; `SeekButton` flips
  `Prev`/`Next` (`shouldFlipOnRTL`) while `PlayPauseButton` stays unflipped
  (`shouldFlipOnRTL={false}`); keyboard `ArrowLeft` / `ArrowRight` follow logical reading direction
  (`useDirection()`); `ManuscriptCorners` and `TazhibCartoucheWing` mirror under `[dir='rtl']`;
  uppercase `letter-spacing` resets to `normal`; and reciter names carry `dir="auto"` to prevent
  front-truncation of Latin names in RTL UI.
- **Race-Free Audio State Machine (`audioPlayerMachine` + `useReciterChange`):** `<audio>` omits
  `autoPlay`, calls `.load()` on source switch, guards stale DOM events during `LOADING_*` states
  and `.load()`'s synchronous `pause`, defers timestamp seeking until `METADATA_LOADED`
  (`pendingSeekTime`), rolls back `reciterId` on fetch errors when valid `audioData` exists, and
  syncs `?reciter=` via shallow `router.replace` only when already present in the URL.
