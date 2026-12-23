# Homepage Hero Overhaul Plan — Direction A (_The Illuminated Opening_)

> **Status:** Complete · All 5 Phases Shipped & Verified **Approved North-Star Comp:**
> [`.impeccable/mocks/hero-direction-a-light.jpg`](../.impeccable/mocks/hero-direction-a-light.jpg) >
> **Approval Sidecar:**
> [`.impeccable/mocks/hero-direction-a-light.json`](../.impeccable/mocks/hero-direction-a-light.json) >
> **Scope:** Full redesign of the homepage hero stage (`HomePageHero`, backdrop,
> `SanctuaryCommandBar`, `SpiritualPrayerRibbon`, and `ReadingSection` deduplication) with full
> **Light / Dark / Sepia** theme parity and **LTR / RTL** support.

---

## 1. Design Vision & Architectural Contract

### What We Are Replacing (Anti-References)

- Electric cyan (`#00f2fe`), neon mint (`#05ffa1`), and heavy neon box-shadow glows in dark mode.
- The `21st.dev` skewed diagonal light streaks and `20px` dot-matrix grid in
  `src/components/ui/elegant-dark-pattern.tsx`.
- The Latin `Cinzel` `"Quran.ir"` wordmark (`public/icons/logo_main.svg`) acting as the hero
  centerpiece while zero Quranic text appears in the hero.
- The pulsing server-status dot in the greeting pill and the 9+ stacked pill elements.
- Duplicate "Continue Reading" CTAs across `HomePageHero` and `ReadingSection`.
- The always-expanded 400px-tall 5-arch `SpiritualPrayerRibbon` pushing the 114 Surahs well below
  the fold.

### What We Are Building (Direction A — _Shamsa & Tazhib_)

A centered, symmetrical, manuscript-inspired opening that restores **Sacred Text Primacy**:

1. **Illuminated Backdrop:** Warm atmospheric ground with a crisp hairline SVG **12-point Persian
   Shamsa geometric rosette** watermark fading gently behind the top center.
2. **Quiet Contextual Greeting Line:** Thin crescent glyph + localized greeting + Hijri date +
   active city (no pulsing dot).
3. **Sacred Calligraphic Centerpiece:** Authentic vector calligraphy `القرآن الكريم`
   (`currentColor`) with a delicate burnished-gold horizontal ornamental divider.
4. **Illuminated “Ayah to Contemplate” Card:** Double hairline gold-bordered manuscript card
   displaying today's verse (`getCurrentDayAyah()` + `useVerseAndTranslation`, with instant CLS-safe
   skeleton & offline fallback `94:6`), localized 1-line translation, Surah reference, an inline
   **Listen** pill wired directly into `AudioPlayerMachineContext` (`PLAY_AYAH` / `TOGGLE`) with
   animated hairline waveform, and a **Read in Surah →** link.
5. **Unified Calm Search Bar:** Grounded, manuscript-styled search trigger opening the existing
   search modal/drawer (no mobile `⌘K` noise).
6. **Single-Row Calligraphic Quick Rail:** Smart **Continue · Surah X:Y** primary pill + 3–4
   calligraphic Surah chips rendered with the repo's real `surahnames` font (`يس`, `الملك`, `الكهف`
   with subtle Friday/Night markers) + a quiet `114 Surahs` trigger.
7. **Integrated Prayer Horizon Strip:** Sleek single horizontal prayer bar seated cleanly at the
   bottom of the hero stage (`Location`, all 5 prayer times, active/next prayer highlighted with
   live countdown, and an `All times ⌄` expand toggle that reveals secondary milestones & the full
   prayer sanctuary/virtues on demand).

---

## 2. Unified 3-Theme Color System

All new hero/sanctuary tokens must live in `src/styles/themes/_light.scss`, `_dark.scss`, and
`_sepia.scss` using semantic CSS custom properties (never hardcoded hex colors in component SCSS).

| Semantic Token             | Light (_Daylight Vellum_)   | Dark (_Tahajjud Midnight_) | Sepia (_Heirloom Parchment_) | Role                                              |
| :------------------------- | :-------------------------- | :------------------------- | :--------------------------- | :------------------------------------------------ |
| `--hero-canvas-bg`         | `#faf6ee`                   | `#0b1320`                  | `#f5ecd8`                    | Hero stage ground                                 |
| `--hero-canvas-glow`       | `rgba(176, 125, 43, 0.08)`  | `rgba(217, 164, 65, 0.09)` | `rgba(154, 99, 26, 0.08)`    | Soft top ambient light wash                       |
| `--hero-shamsa-stroke`     | `rgba(176, 125, 43, 0.16)`  | `rgba(217, 164, 65, 0.14)` | `rgba(154, 99, 26, 0.17)`    | Hairline 12-point Shamsa rosette                  |
| `--hero-calligraphy-color` | `#0b4f3f`                   | `#f3efe6`                  | `#1b4d3e`                    | `القرآن الكريم` calligraphy                       |
| `--hero-card-bg`           | `#fffdf8`                   | `#101b2e`                  | `#fbf7ee`                    | Illuminated Ayah card surface                     |
| `--hero-card-border-outer` | `#d4b475`                   | `rgba(217, 164, 65, 0.36)` | `#c8a96e`                    | Outer hairline manuscript border                  |
| `--hero-card-border-inner` | `rgba(212, 180, 117, 0.45)` | `rgba(217, 164, 65, 0.18)` | `rgba(200, 169, 110, 0.45)`  | Inner double-rule border                          |
| `--hero-primary-bg`        | `#0b4f3f`                   | `#2fa8a0`                  | `#1b4d3e`                    | Listen / Continue primary pills                   |
| `--hero-primary-hover`     | `#083d30`                   | `#3bc0b7`                  | `#143d31`                    | Primary pill hover                                |
| `--hero-primary-fg`        | `#faf6ee`                   | `#0b1320`                  | `#fbf7ee`                    | Text/icon on primary pill (WCAG AAA)              |
| `--hero-accent-gold`       | `#8f6019`                   | `#d9a441`                  | `#8a5614`                    | Labels, dividers, links (WCAG AA on all surfaces) |
| `--hero-search-bg`         | `#ffffff`                   | `#121e33`                  | `#fbf7ee`                    | Search bar surface                                |
| `--hero-search-border`     | `#ddd3be`                   | `#243452`                  | `#cdbb99`                    | Search bar border                                 |
| `--hero-strip-bg`          | `#f3ecdc`                   | `#0f1a2c`                  | `#efe4ce`                    | Prayer Horizon Strip surface                      |
| `--hero-strip-border`      | `#dfcfa9`                   | `rgba(217, 164, 65, 0.24)` | `#d4c19c`                    | Prayer Horizon Strip hairline                     |
| `--hero-ink-primary`       | `#1c1917`                   | `#f3efe6`                  | `#261e16`                    | Arabic verse & primary text                       |
| `--hero-ink-secondary`     | `#5c554b`                   | `#9fa8b7`                  | `#6b5e4f`                    | Translations, dates, muted metadata               |

> **Global Token Alignment Note:** In Phase 1, retire `#00f2fe` / `#05ffa1` from `--color-primary`,
> `--color-accent-emerald`, `--color-border-iridescent`, and `--color-glow-celestial` in
> `_dark.scss` (replacing with glazed Firoozeh `#2fa8a0`, warm gold `#d9a441`, and soft lapis
> elevation) so the entire homepage flows seamlessly out of the hero without jarring color jumps.

---

## 3. Repository Standards & Non-Negotiable Constraints

Every phase must adhere to
[`.agents/quran/standards/core-standards.md`](../.agents/quran/standards/core-standards.md) and
[`docs/COMMON_MISTAKES.md`](./COMMON_MISTAKES.md):

- **Single-responsibility components:** Keep every component ≤ 150 lines; separate data hooks,
  presentation, and `.module.scss`.
- **TypeScript strictness:** No `any`; explicit `interface` for Props and explicit return types on
  exported functions.
- **RTL first:** Use CSS logical properties exclusively (`inline-size`, `block-size`,
  `margin-inline`, `padding-block`, `inset-inline`, `text-align: start`). Zero physical
  `left`/`right`.
- **i18n discipline:** All user-facing strings via `next-translate`; only edit `locales/en/*.json`
  (other locales sync via Lokalise), always keeping clear `defaultValue` fallbacks where
  appropriate.
- **Accessibility:** Semantic `<button>` / `<Link>`, visible `:focus-visible` rings, `40×40px`
  minimum touch targets (`44×44px` on mobile), `aria-expanded` / `aria-label` on audio & expandable
  controls, `prefers-reduced-motion` support.
- **Zero CLS & Safe Hydration:** Use `useHasMounted()` for client-only time/date values; provide
  explicit height-matched skeletons for async verse and prayer data.

---

## 4. Phased Execution Plan (1 Phase = 1 Session = 1 Clean PR)

### Phase 1 — Quran-Harmonic Theme Tokens & Illuminated Shamsa Backdrop

**Goal:** Establish the 3-theme _Illuminated Opening_ token system, retire electric cyan/mint, and
build the new `<IlluminatedBackdrop />` component so the stage is ready before swapping hero
content.

**Files to Create / Modify:**

- `src/styles/themes/_light.scss` — Add `--hero-*` Daylight Vellum tokens; harmonize
  `--color-primary` / `--color-accent-gold` / `--color-surface-*` with Mosque Emerald (`#0B4F3F`) &
  Warm Vellum (`#FAF6EE`).
- `src/styles/themes/_dark.scss` — Retire `#00f2fe` and `#05ffa1`; add `--hero-*` Tahajjud Midnight
  tokens (Lapis `#0B1320`, Glazed Firoozeh `#2FA8A0`, Candlelight Gold `#D9A441`).
- `src/styles/themes/_sepia.scss` — Add `--hero-*` Heirloom Parchment tokens (`#F5ECD8`, Botanical
  Emerald `#1B4D3E`, Antique Ochre `#9A631A`).
- `src/components/HomePage/IlluminatedBackdrop/IlluminatedBackdrop.tsx` _(new)_ — Clean semantic
  backdrop wrapper rendering an authored hairline SVG 12-point _Shamsa_ rosette
  (`aria-hidden="true"`) + soft top radial wash.
- `src/components/HomePage/IlluminatedBackdrop/IlluminatedBackdrop.module.scss` _(new)_ — Pure
  token-driven styling, RTL-neutral, responsive scaling, zero layout shift.
- `src/components/HomePage/IlluminatedBackdrop/IlluminatedBackdrop.test.tsx` _(new)_ — Renders
  children, marks SVG decorative `aria-hidden="true"`, respects custom `className`.
- `src/pages/index.tsx` & `src/pages/index.module.scss` — Swap `<ElegantDarkPattern>` on the
  homepage hero stage for `<IlluminatedBackdrop>` (keep `ElegantDarkPattern` file intact if
  referenced elsewhere, or verify via `rg` before removing).
- `PRODUCT.md` — Update Brand Commitments Visual Palette to reflect the retired neon cyan/mint and
  new Illuminated Sanctuary palette.

**Phase 1 Quality Gate (Must Pass Before Moving to Phase 2):**

- [x] `yarn lint` and `yarn lint:scss` pass with 0 errors.
- [x] `yarn test` passes (including new `IlluminatedBackdrop.test.tsx` and existing
      `ThemeProvider.test.tsx`).
- [x] `rg -n "#00f2fe|#05ffa1" src/styles/themes/` returns 0 matches.
- [x] Visual check in Light, Dark, and Sepia confirms crisp contrast across the existing homepage
      (no broken white-on-white or unreadable badges caused by token updates).

**Session Starter Prompt for Phase 1:**

> Implement **Phase 1** of `docs/HOMEPAGE_HERO_OVERHAUL_PLAN.md` (Quran-Harmonic Theme Tokens &
> `<IlluminatedBackdrop />`). Follow all repo standards in
> `.agents/quran/standards/core-standards.md` and pass every item in the Phase 1 Quality Gate before
> stopping.

---

### Phase 2 — Sacred Calligraphic Header & Live “Ayah to Contemplate” Card with Audio

**Goal:** Bring authentic Quranic script and 1-click recitation audio to the centerpiece of the hero
while keeping every component modular, CLS-free, and offline-resilient.

**Files to Create / Modify:**

- `src/components/HomePage/HeroCalligraphyHeader/HeroCalligraphyHeader.tsx` _(new)_ — Renders:
  - Quiet greeting line (`crescent` icon + time-of-day greeting + Hijri date + resolved city from
    `usePrayerTimes` with hydration guard; no pulsing status dot).
  - Authentic `القرآن الكريم` vector calligraphy (refactored from
    `public/images/alquranul-karim.svg` into a crisp `currentColor` SVG component with accessible
    title/sr-only heading).
  - Burnished-gold hairline ornamental divider with central diamond motif.
- `src/components/HomePage/HeroCalligraphyHeader/HeroCalligraphyHeader.module.scss` _(new)_
- `src/components/HomePage/LivingAyahCard/useLivingAyah.ts` _(new)_ — Hook combining
  `getCurrentDayAyah()` +
  `useVerseAndTranslation({ chapter, from, to, quranFont: QuranFont.QPCHafs, translationsLimit: 1 })`
  with a safe curated fallback (`94:6` — _إِنَّ مَعَ الْعُسْرِ يُسْرًا_) when API/network is
  unavailable so the hero never shows an ugly error box.
- `src/components/HomePage/LivingAyahCard/LivingAyahCard.tsx` _(new)_ — Manuscript double-bordered
  card with scalloped/notched hairline corners:
  - Uppercase muted-gold eyebrow (`AYAH TO CONTEMPLATE`).
  - Crisp centered `UthmanicHafs` Arabic script (`line-height: 2.2–2.4`, `dir="rtl"`,
    `translate="no"`).
  - Clean 1-line translation + localized Surah & Ayah reference (`Surah Ash-Sharh · 94:6`).
  - Inline **Listen** pill button wired to `AudioPlayerMachineContext`: dispatches `PLAY_AYAH`
    (`surah`, `ayahNumber`), toggles pause (`TOGGLE`) if this exact ayah is playing, shows loading
    spinner via `selectIsVerseLoading`, and animates a gentle CSS hairline waveform bar when active
    (`prefers-reduced-motion` compliant).
  - Clean **Read in Surah →** `<Link>` navigating straight to `/${chapter}?startingVerse=${verse}`
    (or `getChapterWithStartingVerseUrl`).
  - Fixed `min-block-size` skeleton during initial load to prevent CLS.
- `src/components/HomePage/LivingAyahCard/LivingAyahCard.module.scss` _(new)_
- `src/components/HomePage/LivingAyahCard/LivingAyahCard.test.tsx` _(new)_
- `src/components/HomePage/HeroCalligraphyHeader/HeroCalligraphyHeader.test.tsx` _(new)_
- `locales/en/home.json` — Add new hierarchical keys (`hero.ayah-to-contemplate`,
  `hero.listen-ayah`, `hero.pause-ayah`, `hero.read-in-surah`, `hero.al-quran-al-karim`, etc.).

**Phase 2 Quality Gate (Must Pass Before Moving to Phase 3):**

- [x] `yarn lint` and `yarn lint:scss` pass with 0 errors.
- [x] Unit tests cover: loading skeleton, live verse render, offline/error fallback render (`94:6`),
      `PLAY_AYAH` & `TOGGLE` XState dispatches, aria-labels/states, and RTL direction attributes.
- [x] Zero hardcoded English strings in TSX; only `locales/en/home.json` modified.
- [x] Clicking **Listen** plays the displayed verse through the global Quran.ir audio player without
      page reload or console errors.

**Session Starter Prompt for Phase 2:**

> Implement **Phase 2** of `docs/HOMEPAGE_HERO_OVERHAUL_PLAN.md` (`HeroCalligraphyHeader` and
> `LivingAyahCard` with XState audio playback). Reference
> `.impeccable/mocks/hero-direction-a-light.jpg` for visual fidelity and pass every item in the
> Phase 2 Quality Gate.

---

### Phase 3 — Unified Search Bar, Shared Resume Hook & Calligraphic Quick Rail

**Goal:** Wire the complete Direction A `HomePageHero` composition by refining the Search bar,
extracting a single DRY resume-reading hook, and replacing the 5 cluttered pills + 2 redundant CTAs
with the single-row calligraphic Quick Rail.

**Files to Create / Modify:**

- `src/hooks/useResumeReadingTarget.ts` _(new)_ — DRY hook unifying the bookmark/recent-session
  logic currently split between `ReadingSection/index.tsx` and `useGetContinueReadingUrl.ts`.
  Returns `{ href, surahNumber, surahName, verseNumber, pageNumber, isContinueReading }`.
- `src/hooks/useResumeReadingTarget.test.ts` _(new)_
- `src/components/HomePage/SanctuaryCommandBar/SanctuaryCommandBar.tsx` & `.module.scss` — Restyle
  into the grounded Direction A manuscript search bar (`#FFFFFF` / `#121E33` / `#FBF7EE`, crisp
  hairline border, emerald/firoozeh search icon, gold focus outline, hide `⌘K` badge on touch/mobile
  viewports). Preserve `data-testid="sanctuary-command-bar"` and search drawer dispatch.
- `src/components/HomePage/HeroQuickRail/HeroQuickRail.tsx` & `.module.scss` _(new)_ — Single clean
  horizontal row (graceful wrap on small viewports):
  - Primary **Continue · Surah Name X:Y** (or **Start Reading · Al-Fatihah**) pill
    (`data-testid="hero-continue-reading-btn"`).
  - 3 contextual calligraphic Surah chips using the authentic `surahnames` font (`036` Yaseen, `067`
    Al-Mulk with Night crescent indicator, `018` Al-Kahf with Friday gold star dot) + optional Ayah
    Al-Kursi chip.
  - Quiet outline **`114 Surahs`** button (`data-testid="hero-explore-surahs-btn"`) opening
    `SidebarNavigation`.
- `src/components/HomePage/HomePageHero.tsx` & `HomePageHero.module.scss` — Cleanly compose
  `<HeroCalligraphyHeader />`, `<LivingAyahCard />`, `<SanctuaryCommandBar />`, and
  `<HeroQuickRail />` in centered Direction A symmetry (component < 100 lines!).
- `src/components/HomePage/HomePageHero.test.tsx` & `SanctuaryCommandBar.test.tsx` — Update
  assertions for the new composition while verifying analytics events, Friday/Night contextual
  markers, Continue Reading href, and Explore 114 Surahs sidebar dispatch.

**Phase 3 Quality Gate (Must Pass Before Moving to Phase 4):**

- [x] `yarn lint`, `yarn lint:scss`, and `yarn test` pass with 0 failures.
- [x] `HomePageHero.tsx` is ≤ 150 lines; every subcomponent has a single responsibility.
- [x] Every interactive element in the hero has ≥ `40×40px` (`44×44px` mobile) hit targets, keyboard
      focus rings, and zero physical CSS `left`/`right`.
- [x] Visual check confirms Direction A centered rhythm matches
      `.impeccable/mocks/hero-direction-a-light.jpg` across desktop (`1440px`) and mobile (`390px`)
      in Light, Dark, and Sepia.

**Session Starter Prompt for Phase 3:**

> Implement **Phase 3** of `docs/HOMEPAGE_HERO_OVERHAUL_PLAN.md` (`useResumeReadingTarget`, grounded
> `SanctuaryCommandBar`, `HeroQuickRail`, and refactored `HomePageHero`). Reference
> `.impeccable/mocks/hero-direction-a-light.jpg` and pass every item in the Phase 3 Quality Gate.

---

### Phase 4 — Integrated Prayer Horizon Strip & `ReadingSection` Harmonization

**Goal:** Transform the tall 5-arch `SpiritualPrayerRibbon` into Direction A’s sleek single-row
**Prayer Horizon Strip** (with on-demand expansion for secondary milestones & full prayer virtues)
and deduplicate `ReadingSection` so the 114 Surahs surface cleanly right below the hero fold.

**Files to Create / Modify:**

- `src/components/HomePage/SpiritualPrayerRibbon/SpiritualPrayerRibbon.tsx` & `.module.scss` —
  Refactor default view into the compact **Prayer Horizon Strip** seated at the bottom of
  `<IlluminatedBackdrop>`:
  - Start: Location trigger button (`data-testid="prayer-location-trigger"`, `prayer-location-name`,
    subtle `prayer-method-name` tooltip/sub-label) opening existing `PrayerLocationModal`.
  - Center: Single horizontal row of all 5 prayers (`Fajr`, `Dhuhr`, `Asr`, `Maghrib`, `Isha`) with
    tabular numerals, active/next prayer highlighted in the emerald/gold pill carrying live
    countdown (`data-testid="prayer-countdown-timer"`).
  - End: `All times ⌄` expand trigger (`data-testid="prayer-all-times-toggle"`, `aria-expanded`).
  - **Expanded Panel** (`data-testid="prayer-all-times-panel"`): Reveals secondary milestones
    (`Imsak`, `Sunrise`, `Sunset`, `Midnight`), Hijri + Secondary/Solar date details, and the 5
    prayer detail cards with expandable virtues (`Quran 2:238`, etc.) so zero spiritual depth or
    functionality is lost!
- `src/components/HomePage/SpiritualPrayerRibbon/SpiritualPrayerRibbonSkeleton.tsx` — Match exact
  compact strip height (zero CLS).
- `src/components/HomePage/ReadingSection/index.tsx` & `.module.scss` — Consume
  `useResumeReadingTarget` and deduplicate the Continue Reading card:
  - Keep `SpiritualHabitWidget` (reading streak / active goal) and `AnnouncementPill` rendered
    cleanly in a slim compact strip below the hero only when relevant (or preserve
    `TestId.CHAPTER_CARD` / `sanctuary-resume-action` compatibility where tested—check
    `tests/integration/homepage/main-content.spec.ts` line 36!).
  - **Important check from `main-content.spec.ts`:** `main-content.spec.ts` asserts
    `page.getByTestId(TestId.CHAPTER_CARD)` displays the last visited Surah/Ayah and navigates to
    it. Ensure the hero's smart resume pill (or a unified resume element) cleanly satisfies or
    explicitly updates this E2E expectation with full test coverage!
- `src/components/HomePage/SpiritualPrayerRibbon/SpiritualPrayerRibbon.test.tsx` &
  `ReadingSection/index.test.tsx` — Update unit tests for compact default strip + expanded sanctuary
  panel.
- `tests/integration/homepage/prayer-times.spec.ts` &
  `tests/integration/homepage/main-content.spec.ts` — Update E2E specs for the sleek strip +
  expandable panel behavior while keeping strict assertions on Tehran/London/Mashhad switching,
  calculation methods, Persian `/fa` digits & Solar Hijri, Arabic `/ar` digits & `Quran 2:238`,
  Light/Dark/Sepia switching, zero hydration warnings, and zero horizontal overflow.

**Phase 4 Quality Gate (Must Pass Before Moving to Phase 5):**

- [x] `yarn lint`, `yarn lint:scss`, and `yarn test` pass with 0 failures.
- [x] `yarn test:integration tests/integration/homepage/prayer-times.spec.ts` passes (desktop +
      mobile, `en` + `fa` + `ar`).
- [x] `yarn test:integration tests/integration/homepage/main-content.spec.ts` passes.
- [x] Above-the-fold verification on `1440×900`: Hero calligraphy + Living Ayah card + Search +
      Quick Rail + Prayer Horizon Strip all fit cleanly above the fold, with the
      `Surahs · Juz · Revelation Order` tabs peeking immediately at the bottom edge just like
      `.impeccable/mocks/hero-direction-a-light.jpg`.

**Session Starter Prompt for Phase 4:**

> Implement **Phase 4** of `docs/HOMEPAGE_HERO_OVERHAUL_PLAN.md` (Integrated Prayer Horizon Strip
> with expandable sanctuary panel + `ReadingSection` deduplication & E2E updates). Pass every item
> in the Phase 4 Quality Gate including Playwright homepage tests.

---

### Phase 5 — Cross-Theme Polish, Accessibility Audit, Build Check & `DESIGN.md`

**Goal:** Perform a rigorous final craft, accessibility, performance, and cross-theme visual
sign-off across the full viewport/locale/theme matrix and codify the finished design system in
`DESIGN.md`.

**Checklist & Deliverables:**

1. **Visual & Responsive Matrix Verification (Desktop `1440×900`, Tablet `768×1024`, Mobile
   `390×844`):**
   - Light (_Daylight Vellum_) compared side-by-side against
     `.impeccable/mocks/hero-direction-a-light.jpg`.
   - Dark (_Tahajjud Midnight_) verified for calm lapis depth, zero neon artifacts, crisp
     gold/firoozeh accents.
   - Sepia (_Heirloom Parchment_) verified for warm readability and antique gold contrast.
   - RTL verification on `/fa` (Persian `Vazirmatn` + Solar Hijri + Persian digits) and `/ar`
     (Arabic numerals + RTL arrow flips where appropriate, Arabic Quran text unaffected).
2. **Mechanical & Accessibility Audit:**
   - Run
     `node /Users/reza/.gemini/config/plugins/impeccable/.gemini/skills/impeccable/scripts/detect.mjs --json <changed files>`
     and fix any mechanical findings.
   - Verify WCAG AA/AAA text contrast in all 3 themes, full keyboard tab order (`Skip` → Navbar →
     Play Ayah → Read in Surah → Search → Continue → Quick Surahs → 114 Surahs → Prayer Strip →
     Expand), `prefers-reduced-motion` behavior, and zero CLS / zero console/hydration errors.
3. **Production Build & Dead Code Cleanup:**
   - Run `yarn build` and confirm clean compilation and no unexpected bundle bloat.
   - Audit whether `src/components/ui/elegant-dark-pattern.tsx` is still used anywhere else; remove
     only if unused, or leave untouched if shared.
4. **System Documentation:**
   - Write/generate `DESIGN.md` at repo root capturing the built _Illuminated Opening_ visual system
     (tokens, typography ramp, spacing rhythm, borders/ornaments, motion grammar, and 3-theme table)
     so all future Quran.ir surfaces stay harmonious.

**Phase 5 Quality Gate (Final Definition of Done):**

- [x] `yarn build` exits 0 with zero TypeScript/Next.js errors.
- [x] `yarn lint` and `yarn lint:scss` exit 0.
- [x] `yarn test` exits 0.
- [x] Playwright homepage integration suite (`prayer-times.spec.ts`, `main-content.spec.ts`)
      exits 0.
- [x] Impeccable mechanical detector clean on all modified hero files.
- [x] `DESIGN.md` created and aligned with the shipped code.

**Session Starter Prompt for Phase 5:**

> Execute **Phase 5** of `docs/HOMEPAGE_HERO_OVERHAUL_PLAN.md` (Cross-Theme & RTL Visual
> Verification, Accessibility/Performance Audit, Production Build Check, and `DESIGN.md`
> generation). Verify every item in the Phase 5 Quality Gate.

---

## 5. Quick Tracking Checklist

- [x] **Phase 1:** Quran-Harmonic Theme Tokens & `<IlluminatedBackdrop />`
- [x] **Phase 2:** `<HeroCalligraphyHeader />` & `<LivingAyahCard />` with XState Audio
- [x] **Phase 3:** `useResumeReadingTarget`, Grounded Search Bar, `<HeroQuickRail />` & Refactored
      `HomePageHero`
- [x] **Phase 4:** Integrated Prayer Horizon Strip, `ReadingSection` Deduplication & Playwright
      Suite
- [x] **Phase 5:** Full 3-Theme / RTL Audit, `yarn build`, Mechanical Detector & `DESIGN.md`
