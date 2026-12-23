# Quran.ir Design System — _The Illuminated Opening_

> **Direction:** Direction A — _Shamsa & Tazhib_ (Sacred Manuscript Sanctuary) **Scope:**
> Authoritative visual grammar, semantic tokens, typography, spacing, ornamentation, motion, RTL,
> and accessibility contract for Quran.ir surfaces. **Source of Truth in Code:**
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

| Pairing                                      |  Light  |  Dark   |  Sepia  |
| :------------------------------------------- | :-----: | :-----: | :-----: |
| `--hero-ink-primary` on `--hero-canvas-bg`   | 16.22:1 | 16.22:1 | 13.97:1 |
| `--hero-ink-primary` on `--hero-card-bg`     | 17.20:1 | 15.02:1 | 15.35:1 |
| `--hero-ink-secondary` on `--hero-canvas-bg` | 6.82:1  | 7.76:1  | 5.35:1  |
| `--hero-ink-secondary` on `--hero-strip-bg`  | 6.25:1  | 7.27:1  | 4.99:1  |
| `--hero-primary-fg` on `--hero-primary-bg`   | 8.84:1  | 6.41:1  | 9.02:1  |
| `--hero-accent-gold` on `--hero-card-bg`     | 5.36:1  | 7.66:1  | 5.74:1  |
| `--hero-accent-gold` on `--hero-canvas-bg`   | 5.05:1  | 8.28:1  | 5.22:1  |
| `--hero-accent-gold` on `--hero-strip-bg`    | 4.63:1  | 7.75:1  | 4.87:1  |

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
