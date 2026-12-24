# Homepage Body Overhaul Plan — Concept C (_The Mushaf Codex Spread_)

> **Status:** Complete · All 5 Phases Shipped & Verified **Approved North-Star Comp:** >
> [`.impeccable/mocks/body-concept-c-mushaf-codex.jpg`](../.impeccable/mocks/body-concept-c-mushaf-codex.jpg) >
> **Scope:** Full redesign of the homepage body between the redesigned Hero (_The Illuminated
> Opening_) and Footer (_The Illuminated Colophon_), adopting **Minimalist Mushaf Focus** with full
> **Light / Dark / Sepia** 3-theme parity and **LTR / RTL** support.

---

## 1. Confirmed Design Brief

### Job, Audience & Visitor Mode

- **Audience:** Daily readers, listeners, and learners arriving below the Hero's Living Ayah Card
  and Prayer Horizon Strip to locate a Surah, Juz, or Revelation Order chapter—or open one of five
  curated introductory guides.
- **Mode:** **Operate + Read** (fast, calm, scannable sacred index; manuscript beauty expressed
  through hairline geometry, authentic Arabic calligraphy, and quiet proportions rather than heavy
  decorative chrome).

### Selected Direction — _The Mushaf Codex Spread_

1. **Seamless Manuscript Continuity:** Continuous warm vellum / midnight lapis / heirloom parchment
   canvas (`--body-canvas-bg`) flowing directly from the Hero's Prayer Horizon Strip into the Body
   (zero top border-radius, minimal top padding to preserve the `1440×900` above-the-fold
   `tabsBox.y < 900` contract) and closing at the Colophon Footer's tapered gold top rule.
2. **Unified Index Toolbar:**
   - Leading hairline-underlined Radix tabs (**Surahs · Juz · Revelation Order**) placed at the top
     row so `TABS_CONTAINER` stays above the `900px` desktop fold, preserving
     `data-testid="tabs-container"`, `data-selectedtab={view}`, and `id="juz-tab"` (Onboarding
     contract) without mutating shared `src/components/dls/Tabs/Tabs.module.scss`.
   - Trailing calm controls: inline Surah filter input, hairline **All (114) · Makki (86) · Madani
     (28)** filter pills, semantic `<button>` **Ascending / Descending** toggle, and a quiet
     segmented **Ledger | Grid** view switch (shown on Surah & Revelation Order views on `>= 768px`
     tablet/desktop; hidden below `768px` to keep mobile toolbar uncluttered, with SSR-safe
     `localStorage` persistence hydrated inside `useEffect`).
3. **Centerpiece — Illuminated Two-Column Mushaf Codex (Default Ledger Mode):**
   - Framed inside a self-contained, double-bordered `#FFFDF8` / `#101B2E` / `#FBF7EE`
     **ManuscriptFrame** with delicate notched SVG corners echoing `LivingAyahCard` (explicitly
     mirrored in `[dir='rtl']`, `aria-hidden="true"`).
   - Top folio header strip displaying dynamic range/count (`Surahs 1 – 114` or active match count)
     paired with a quiet **Juz Jump** bar (`1 · 5 · 10 · 15 · 20 · 25 · 30` → Surah anchors
     `1, 4, 8, 17, 27, 41, 78`).
   - `JuzJumpStrip` renders **only** in standard ascending Surah view with
     `revelationFilter === All` and an empty search query; anchored rows set
     `scroll-margin-block-start: calc(var(--navbar-container-height, var(--navbar-height)) + 16px)`
     and respect `prefers-reduced-motion`.
   - **Row-major 2-column CSS Grid** on desktop (`>= 1024px`: `1 | 2`, `3 | 4`, …, `113 | 114`) with
     a centered hairline burnished-gold vertical spine (single-column ledger below `1024px`),
     rendering **all 114 Surahs immediately** with
     `content-visibility: auto; contain-intrinsic-size: auto 68px`. Row-major flow avoids scrolling
     back to the top for Surah 58, mirrors cleanly in RTL, and satisfies chronological vertical
     ordering tests.
   - Each ledger row displays:
     - 8-point geometric **Rub el Hizb** hairline gold numeral marker (`01`–`114`, localized digits,
       full opacity for WCAG AA)
     - Transliterated name + translated meaning (`Al-Fatihah — The Opener`)
     - Subtle metadata (`Makki · 7 Ayahs`)
     - Trailing calligraphic Arabic Surah ligature rendered directly with
       `font-family: 'surahnames' !important; color: var(--body-calligraphy-color);` +
       `aria-hidden="true" translate="no"` (preventing `global.scss` `:lang(fa|ar|ur)` font
       overrides and screen-reader digit announcements)
     - Calm warm parchment/lapis hover wash (`--body-row-hover-bg`) with a crisp `3px` inline-start
       primary accent edge (zero layout shift, zero neon).
4. **Alternate Grid Mode (Switchable via Toolbar Toggle on Tablet/Desktop):**
   - 3-column desktop / 2-column tablet hairline **Manuscript Folio Cards** sharing the exact same
     Rub el Hizb numeral medallion, translated meaning, metadata, and calligraphic Arabic Surah
     ligature.
5. **Unified Juz & Revelation Order Views:**
   - **Revelation Order** reuses `MushafCodexSpread` (displaying chronological revelation numbers
     `1`–`114`, respecting `viewMode`, and preserving `onChapterClick` Redux/preference persistence)
     plus a calm hairline scholarly disclaimer notice.
   - **Juz View** renders all 30 Juz as cohesive hairline **Manuscript Juz Folios** with dedicated
     compact `MushafJuzSurahRow` rows (leaving shared `SurahPreviewRow` untouched for other routes),
     preserving `data-testid="juz-${juzId}-container"` and exact link counts (Juz 1 = 3 links, Juz
     30 = 38 links), and guarding `getAllJuzMappings()` with unmount cleanup and `.catch()` error
     fallback.
6. **Minimalist Lower Sanctuary:**
   - Keep `ReadingSection` (compact active streak/goal ribbon, shown only when active;
     `.homepageRibbon:empty { display: none; }` preserved).
   - Keep dismissible `HomepageFundraisingBanner` restyled via a homepage-scoped manuscript notice
     modifier class when visible (leaving QuranReader `.floating` and reader `.inline` styles safely
     intact).
   - Separate the Codex from the lower section with the shared tapered burnished-gold
     `@/components/HomePage/HeroCalligraphyHeader/OrnamentalDivider`.
   - Redesign `ExploreTopicsSection` as a compact **Curated Reading Guides** row
     (`CURATED READING GUIDES` eyebrow + 5 balanced hairline manuscript tiles with 8-point star
     icons, RTL-safe arrows, horizontal scroll on mobile `< 768px` preserving
     `explore-topics-scroll.spec.ts` and crisp 5-column grid on desktop `>= 768px`). Fix broken
     slugs: `'ayat-ul-kursi'` → `'ayatul-kursi'`, and replace the 404 `'jesus-in-quran'` slug with a
     verified live route (`/calendar` — Quranic Calendar) before switching internal routes to
     same-tab navigation.
   - **Retire from Homepage (`src/pages/index.tsx`):** `LearningPlansSection`, `QuranInYearSection`
     (duplicated Hero's `LivingAyahCard`), `QuranGrowthJourneySection`, and `MobileHomepageSections`
     (unified responsive DOM flow; shared sub-components used by other routes remain untouched;
     **`chaptersData` stays in `getStaticProps`** because `_app.tsx` populates `DataContext` from
     `pageProps.chaptersData`).
   - **Legacy Surah Board Cleanup:** Leave `IslamicSanctuaryBoard/` and `PetalSurahCard/` untouched
     in place (zero risk to unrelated imports/stories), while `ChapterAndJuzList` and
     `RevelationOrderView` switch cleanly to `MushafCodexSpread`.

---

## 2. Semantic Token Contract (`--body-*`) & Verified WCAG Matrix

All tokens live in `src/styles/themes/_light.scss`, `_dark.scss`, and `_sepia.scss` (zero hardcoded
hex colors in component SCSS):

| Token                         | Light (_Daylight Vellum_)   | Dark (_Tahajjud Midnight_) | Sepia (_Heirloom Parchment_) | Role                                                                  |
| :---------------------------- | :-------------------------- | :------------------------- | :--------------------------- | :-------------------------------------------------------------------- |
| `--body-canvas-bg`            | `#faf6ee`                   | `#0b1320`                  | `#f5ecd8`                    | Continuous body ground                                                |
| `--body-folio-bg`             | `#fffdf8`                   | `#101b2e`                  | `#fbf7ee`                    | Codex folio, Juz card & guide tile surface                            |
| `--body-folio-border-outer`   | `#d4b475`                   | `rgba(217, 164, 65, 0.36)` | `#c8a96e`                    | Outer double-frame hairline                                           |
| `--body-folio-border-inner`   | `rgba(212, 180, 117, 0.42)` | `rgba(217, 164, 65, 0.16)` | `rgba(200, 169, 110, 0.42)`  | Inner inset hairline & center spine                                   |
| `--body-row-divider`          | `rgba(176, 125, 43, 0.16)`  | `rgba(217, 164, 65, 0.12)` | `rgba(154, 99, 26, 0.16)`    | Hairline ledger row separator                                         |
| `--body-row-hover-bg`         | `#f3ecdc`                   | `#16243d`                  | `#efe4ce`                    | Calm parchment/lapis row hover wash                                   |
| `--body-row-accent`           | `#0b4f3f`                   | `#2fa8a0`                  | `#1b4d3e`                    | Active pill fill, inline-start hover bar & active tab rule            |
| `--body-accent-fg`            | `#faf6ee`                   | `#0b1320`                  | `#fbf7ee`                    | Foreground text/icons on `--body-row-accent` (`8.84 / 6.41 / 9.02:1`) |
| `--body-control-bg`           | `#fffdf8`                   | `#121e33`                  | `#fbf7ee`                    | Search input, inactive pills, sort & view toggle                      |
| `--body-control-border`       | `#ddd3be`                   | `#243452`                  | `#cdbb99`                    | Control hairline border                                               |
| `--body-control-border-hover` | `#b07d2b`                   | `rgba(217, 164, 65, 0.48)` | `#9a631a`                    | Control hover hairline                                                |
| `--body-ink-primary`          | `#1c1917`                   | `#f3efe6`                  | `#261e16`                    | Surah names, titles, active controls (`13.0–17.2:1` AAA)              |
| `--body-ink-secondary`        | `#5c554b`                   | `#9fa8b7`                  | `#6b5e4f`                    | Translations, ayah counts, inactive tabs (`4.99–7.76:1` AA)           |
| `--body-accent-gold`          | `#8f6019`                   | `#d9a441`                  | `#8a5614`                    | Numerals, eyebrows, Juz jump links (`4.63–8.28:1` AA — full opacity)  |
| `--body-calligraphy-color`    | `#0b4f3f`                   | `#f3efe6`                  | `#1b4d3e`                    | Arabic Surah calligraphic ligatures (`7.65–15.02:1` AAA)              |

---

## 3. Repository Guardrails (Enforced Across Every Phase)

- **i18n Fallback API:** Always use `next-translate`'s 3rd-argument fallback
  `t('key', queryOrNull, { default: '...' })` (never 2nd-arg `{ defaultValue }`).
- **Component Size & Modularity:** Keep every React component ≤ 150 lines; extract search/filter
  logic into `chapterFilterUtils.ts`.
- **RTL & Logical Properties:** Exclusively use CSS logical properties (`inline-size`, `block-size`,
  `margin-inline`, `padding-block`, `inset-inline`, `border-inline-start`,
  `scroll-margin-block-start`); reset `letter-spacing: normal` under `[dir='rtl']`.
- **Accessibility & Touch Targets:** Minimum `44×44px` mobile / `40×40px` desktop touch targets on
  all buttons, links, tabs, pills, and Juz jump controls; visible `2px` `:focus-visible` outlines;
  `prefers-reduced-motion` disables animations/smooth-scroll.

---

## 4. Phased Execution Plan & Quality Gates (Dependency-Ordered)

Each phase is executed by a dedicated implementation sub-agent, followed by an explicit **Quality
Gate** before starting the next phase.

### Phase 1 — Body Semantic Tokens, i18n Keys & Shared Manuscript Primitives

- **Scope:**
  - Add `--body-*` tokens (including `--body-accent-fg`) to `src/styles/themes/_light.scss`,
    `_dark.scss`, and `_sepia.scss`.
  - Add `home:codex.*` and `home:guides.*` English keys to `locales/en/home.json`.
  - Create reusable primitives under `src/components/chapters/MushafCodex/`:
    - `ManuscriptFrame.tsx` + `ManuscriptFrame.module.scss` (self-contained notched double-hairline
      folio container with explicit `[dir='rtl']` corner mirroring)
    - `RubElHizbMarker.tsx` + `RubElHizbMarker.module.scss` (8-point geometric star SVG numeral
      medallion)
    - `SurahCalligraphy.tsx` + `SurahCalligraphy.module.scss` (3-digit padded `surahnames` glyph
      with `!important` font override, `--body-calligraphy-color`, `aria-hidden="true"`,
      `translate="no"`)
    - Unit tests: `ManuscriptFrame.test.tsx`, `RubElHizbMarker.test.tsx`.
- **Quality Gate 1:** `yarn lint`, `yarn lint:scss`, `npx tsc --noEmit`, Vitest green on new
  primitive tests.

### Phase 2 — Mushaf Codex Spread Components, Filter Utilities & Index Toolbar (Standalone)

- **Scope:**
  - Create `src/components/chapters/MushafCodex/chapterFilterUtils.ts` +
    `chapterFilterUtils.test.ts` (normalized search indexing, filtering, sorting, and Makki/Madani
    counts extracted from `ChapterAndJuzList`).
  - Create `MushafIndexToolbar.tsx` + `MushafIndexToolbar.module.scss`:
    - Composes Radix `Tabs`/`TabsList`/`TabsTrigger` from `@/dls/Tabs/Tabs` with hairline underline
      styling while preserving `data-testid={TestId.TABS_CONTAINER}`, `data-selectedtab={view}`, and
      `id="juz-tab"` (without editing `Tabs.module.scss`).
    - Inline search input + clear button, hairline `All / Makki / Madani` pills using
      `--body-row-accent`/`--body-accent-fg`, semantic `<button>` sort toggle, and tablet/desktop
      `Ledger | Grid` segmented toggle.
  - Create `JuzJumpStrip.tsx`, `MushafCodexRow.tsx`, `MushafCodexCard.tsx`, `MushafCodexSpread.tsx`,
    and `MushafCodexSpread.module.scss`:
    - Row-major 2-column desktop Ledger inside `ManuscriptFrame` with vertical gold spine,
      `JuzJumpStrip` (`1, 5, 10, 15, 20, 25, 30` → Surah IDs `1, 4, 8, 17, 27, 41, 78`),
      `scroll-margin-block-start`, and `content-visibility: auto`.
    - 3-col desktop / 2-col tablet Folio Grid mode.
    - Unit tests: `MushafCodexSpread.test.tsx`, `MushafIndexToolbar.test.tsx`.
- **Quality Gate 2:** `yarn lint`, `yarn lint:scss`, `npx tsc --noEmit`, all new `MushafCodex` unit
  tests passing.

### Phase 3 — Integrate `ChapterAndJuzList`, `RevelationOrderView` & `JuzView` Atomically

- **Scope:**
  - Refactor `src/components/chapters/ChapterAndJuzList.tsx` + `.module.scss` (≤ 150 lines) to wire
    `MushafIndexToolbar`, `MushafCodexSpread`, SSR-safe `useEffect` `localStorage` view-mode
    persistence, calm manuscript zero-result empty state, hairline Revelation Order disclaimer, and
    proper 3-arg `next-translate` `{ default }` fallbacks.
  - Update `src/components/chapters/RevelationOrderView.tsx` to render via `MushafCodexSpread`
    (passing chronological `getOrderNumber`, `viewMode`, and preserving `onChapterClick`
    Redux/preference persistence).
  - Redesign `src/components/chapters/JuzView.tsx` + `JuzView.module.scss` with dedicated compact
    `MushafJuzSurahRow` inside hairline Manuscript Juz Folios (leaving shared `SurahPreviewRow`
    untouched), preserving `juz-${juzId}-container` & exact link counts, and adding unmount guard +
    `.catch()` error handling to `getAllJuzMappings()`.
  - Update `tests/test-ids.ts` (add `MUSHAF_CODEX_SPREAD` & `getSurahCodexItemTestId` alongside
    legacy IDs if needed), `ChapterAndJuzList.test.tsx`, `RevelationOrderView.test.tsx`, and add
    `JuzView.test.tsx`.
- **Quality Gate 3:** `yarn lint`, `yarn lint:scss`, `npx tsc --noEmit`, all chapter unit tests
  passing.

### Phase 4 — Minimalist Body Shell, Demo Banner Harmony & Curated Reading Guides

- **Scope:**
  - Simplify `src/pages/index.tsx` and `src/pages/index.module.scss` into one unified responsive
    manuscript flow on `--body-canvas-bg` (keeping `chaptersData: allChaptersData` in
    `getStaticProps` for `_app.tsx`'s `DataContext`!):
    1. `ReadingSection` (active-only ribbon; `.homepageRibbon:empty { display: none; }`)
    2. `HomepageFundraisingBanner` (when visible, styled with homepage manuscript hairline modifier
       class leaving QuranReader floating/inline banners intact)
    3. `ChapterAndJuzList` (Mushaf Codex Spread)
    4. Shared `@/components/HomePage/HeroCalligraphyHeader/OrnamentalDivider`
    5. `ExploreTopicsSection` redesigned as **Curated Reading Guides**
  - Retire `LearningPlansSection`, `QuranInYearSection`, `QuranGrowthJourneySection`, and
    `MobileHomepageSections` imports from `src/pages/index.tsx` (keeping shared sub-components used
    by other pages untouched).
  - Redesign `src/components/HomePage/ExploreTopicsSection/index.tsx` + `.module.scss`:
    - `CURATED READING GUIDES` eyebrow + 5 balanced hairline manuscript tiles with 8-point star
      motif and RTL-safe arrows.
    - Horizontal scroll (`overflow-x: auto; flex-wrap: nowrap`) on mobile `< 768px` (preserving
      `explore-topics-scroll.spec.ts`), transitioning to a 5-column manuscript grid on `>= 768px`.
    - Fix broken slugs (`'ayat-ul-kursi'` → `'ayatul-kursi'`, replace 404 `'jesus-in-quran'` with
      verified `/calendar` Quranic Calendar route) and navigate internal routes in the same tab.
    - Add unit tests: `ExploreTopicsSection.test.tsx`.
- **Quality Gate 4:** `yarn lint`, `yarn lint:scss`, `npx tsc --noEmit`, Vitest green across
  homepage & chapters.

### Phase 5 — Integration Tests, Impeccable Detector, Live Visual QA & Documentation

- **Scope:**
  - Update `tests/integration/homepage/main-content.spec.ts` to verify all 114 Surahs in the Mushaf
    Codex, Ledger ↔ Grid toggle, Juz Jump, Juz tab (30 Juz & link counts), Revelation Order
    chronological order, Curated Reading Guides row, `1440×900` Hero + Prayer Strip + Tabs
    above-the-fold contract, and clean absence of retired sections.
  - Run Impeccable mechanical design detector (`detect.mjs --json`) over all modified UI files.
  - Run full verification suite:
    - `yarn lint && yarn lint:scss && npx tsc --noEmit`
    - `yarn test`
    - `yarn build`
    - Playwright integration checks: `main-content.spec.ts`, `explore-topics-scroll.spec.ts`,
      `prayer-times.spec.ts`, and `f07-theme-leak-contrast.spec.ts` (when runner is available).
  - Perform bounded live browser visual QA across **Light / Dark / Sepia**, **Desktop (1440×900) /
    Mobile (390×844)**, and **LTR (`/en`) / RTL (`/fa`)**, fixing any defects in one clean batch.
  - Update `DESIGN.md` and `.impeccable/surfaces/src-pages-index-tsx.md` with the finalized Body
    Codex contract.
- **Quality Gate 5 (Final Sign-Off):** Zero lint, stylelint, TypeScript, unit test, build,
  mechanical detector, or visual contrast regressions.
