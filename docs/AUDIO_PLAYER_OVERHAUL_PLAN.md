# Surah Reader & Audio Player Overhaul Plan — Concept A (_The Manuscript Dock & Illuminated Surah Page_)

> **Status:** Complete (All Phases 1–7 Verified & Documented) **Approved North-Star Comp:**
> [`.impeccable/mocks/player-concept-a-manuscript-dock.jpg`](../.impeccable/mocks/player-concept-a-manuscript-dock.jpg) >
> **Approval Sidecar:**
> [`.impeccable/mocks/player-concept-a-manuscript-dock.json`](../.impeccable/mocks/player-concept-a-manuscript-dock.json) >
> **Surface Brief:**
> [`.impeccable/surfaces/src-components-AudioPlayer-AudioPlayer-tsx.md`](../.impeccable/surfaces/src-components-AudioPlayer-AudioPlayer-tsx.md) >
> **Design System Reference:** [`DESIGN.md`](../DESIGN.md) > **Scope:** Full-page redesign of the
> Quran.ir Surah reading experience and Audio Player — covering the **reciter-sync engine fix**,
> **Floating Manuscript Dock Player**, **1-Click Searchable Reciter Switcher**, **Illuminated Reader
> Header**, **Tazhib Surah Cartouche Banner**, and **Active Ayah Illumination** — with strict **LTR
> & RTL** bi-directional fidelity and **Light / Dark / Sepia** 3-theme parity.

---

## How to Run This Plan Across Clean-Started Sessions

Each phase below is **completely self-contained**, leaves the repository building, lint-clean, and
test-passing at the end of the session, and ends with an explicit **Clean-Start Handoff Checklist**.

To start any phase in a fresh session, paste its **Clean-Start Prompt** verbatim (or simply say:
_"Read `docs/AUDIO_PLAYER_OVERHAUL_PLAN.md` and implement Phase N."_).

### Phase Overview

|    Phase    | Focus Area                                                |  Status  | Ships Standalone? | Key Deliverable                                                                                                                            |
| :---------: | :-------------------------------------------------------- | :------: | :---------------: | :----------------------------------------------------------------------------------------------------------------------------------------- |
| **Phase 1** | Audio State Machine & Reciter-Sync Bug Fix                | Complete |        Yes        | Race-free, Ayah-synced reciter switching + `?reciter=` sync + unit tests                                                                   |
| **Phase 2** | Shared `--player-*` / `--reader-*` Tokens & Dock Shell    | Complete |        Yes        | 3-theme tokens, neon-cyan retirement, floating Manuscript Dock + RTL-safe top scrubber                                                     |
| **Phase 3** | 1-Click Reciter Pill & Searchable Reciter Popover         | Complete |        Yes        | Always-visible Reciter/Ayah Pill + Fuse.js searchable & style-filterable Popover/Sheet                                                     |
| **Phase 4** | Direct Surface Player Controls & Bi-Directional Transport | Complete |        Yes        | Zero-overflow 1-tap Speed, Repeat/Hifz, Experience, Volume, Download, Close + mobile & embedded dock                                       |
| **Phase 5** | Illuminated Reader Header (`ContextMenu`) Redesign        | Complete |        Yes        | Manuscript breadcrumb, metadata/PageInfo pill, centered Reading/Translation pill, quick font & translation pills                           |
| **Phase 6** | Tazhib Surah Cartouche Banner & Active Ayah Illumination  | Complete |        Yes        | Emerald/Gold `ChapterHeader` cartouche + Shamsa watermark + double-bordered active reciting Ayah card                                      |
| **Phase 7** | Full Verification, LTR/RTL & 3-Theme Visual Audit, & Docs | Complete |        Yes        | Full unit + Playwright integration & visual audit matrix (EN/FA/AR × Light/Dark/Sepia × Desktop/Mobile), detector pass, `DESIGN.md` update |

---

## Global Non-Negotiable Contracts (Apply to Every Phase)

1. **Strict Bi-Directional (LTR & RTL) Correctness:**
   - Use CSS logical properties everywhere (`inline-size`, `block-size`, `inset-inline`,
     `margin-inline`, `padding-inline`, `border-inline-start`, `text-align: start`). Zero physical
     `left`/`right` positioning or `margin-left`/`padding-right`.
   - Remove legacy `direction: ltr` overrides on layout containers (e.g.,
     `TranslationViewCell.module.scss` `.actionContainer`).
   - Mirror directional navigation icons (`Prev Ayah`, `Next Ayah`, breadcrumbs, chevrons) under
     `[dir='rtl']`; keep the **Play triangle unflipped (`shouldFlipOnRTL={false}`)**.
   - Pass explicit `direction={direction as Direction}` to every DLS `Slider` (which forwards `dir`
     to Radix Slider for progress scrubber & volume) and use Radix Popover `align="start"`
     (automatically flips from left in LTR to right in RTL) + `shouldUseModalZIndex={isEmbedded}`
     when rendered inside modals.
   - Reset uppercase `letter-spacing` to `normal` under `[dir='rtl']` to protect connected
     Arabic/Persian/Urdu scripts.
   - Localize all numbers (`toLocalizedNumber`) and keep `font-variant-numeric: tabular-nums` on
     timers, counters, and badges.
   - Keep Quranic Arabic script strictly `dir="rtl" lang="ar" translate="no"`.
2. **3-Theme Parity:**
   - Zero hardcoded hex colors in component SCSS modules; every color must consume semantic CSS
     custom properties defined across `_light.scss` (_Daylight Vellum_), `_dark.scss` (_Tahajjud
     Midnight_), and `_sepia.scss` (_Heirloom Parchment_).
   - Retire all electric-cyan (`#00f2fe`), neon-mint (`#05ffa1`), and sky-blue (`#0284c7`) player
     overrides.
3. **Code Standards (`AGENTS.md` & `docs/COMMON_MISTAKES.md`):**
   - No `any` without justification; explicit return types on exported functions; components `< 150`
     lines (split cleanly by responsibility).
   - Use `useSWRImmutable` / `useSWR` directly (never copy SWR data into `useState`).
   - All user-facing strings via `next-translate` (only modify `locales/en/*.json`; always pass
     `{ default: '...' }` as the **3rd argument** `options` — e.g.
     `t('audio.player.switch-reciter', undefined, { default: 'Switch Reciter' })` or
     `t('audio.player.syncs-to-ayah', { ayah }, { default: 'Syncs to Ayah {{ayah}}' })`, never in
     the 2nd `query` argument — so unlocalized locales never expose raw keys).
   - Semantic `<button>`/`<a>` elements, `>= 44×44px` mobile / `40×40px` desktop touch targets,
     visible `:focus-visible` rings, `prefers-reduced-motion` guards.
4. **Before Editing UI in Phases 2–6:**
   - Remember to read `/Users/reza/.gemini/skills/impeccable/reference/craft-floor.md` at the start
     of any UI implementation phase.

---

## Phase 1 — Audio State Machine & Reciter-Sync Bug Fix (Foundation)

### Objective

Permanently fix the reciter-change out-of-sync bug where the previous reciter continues playing or
audio jumps out of sync with the selected reciter / active Ayah. Zero visual UI changes in this
phase so audio reliability is isolated and thoroughly unit-tested first.

### Diagnosed Root Causes to Resolve

1. **Raw `<audio autoPlay>` conflict (`src/components/AudioPlayer/AudioPlayer.tsx`):**
   - `<audio id="audio-player" autoPlay ... />` causes the browser to auto-play when `src` changes
     even during `LOADING_RECITER_DATA_AND_PAUSE`, racing with `pauseAudio` and XState's `playAudio`
     service.
   - Stale DOM events (`onPause`, `onTimeUpdate`, `onCanPlay`, `onProgress`, `onEnded`) from the
     previous `src` still fire into the machine while `LOADING_RECITER_DATA` /
     `LOADING_RECITER_DATA_AND_PAUSE` is in flight — **and** calling `.load()` inside `onDone` (as
     the machine enters `PLAYING.LOADING`) synchronously emits `pause` / `emptied`, which hits
     `PLAYING.LOADING.on.PAUSE` and unexpectedly drops playback into `PAUSED.ACTIVE`.
2. **Missing `.load()` & premature synchronous `currentTime` seek
   (`src/xstate/actors/audioPlayer/audioPlayerMachine.ts`):**
   - `setAudioPlayerSource` sets `context.audioPlayer.src = audioUrl` without calling
     `context.audioPlayer.load()`.
   - `setAudioPlayerCurrentTime` immediately assigns `audioPlayer.currentTime = timestampFrom`
     synchronously before the browser has loaded metadata for the new file (browsers reset
     `currentTime` to `0` once metadata loads, jumping back to Ayah 1; also throws `TypeError` when
     `verseTimings` is empty).
   - `PLAYING.on.CHANGE_RECITER` (lines 313–320) lacks the `isRadioActive` guard that
     `VISIBLE.on.CHANGE_RECITER` has.
   - `CHANGE_RECITER` while already in `LOADING_RECITER_DATA` / `LOADING_RECITER_DATA_AND_PAUSE`
     should cancel the previous fetch and re-enter loading cleanly.
   - `fetchReciter.onError` transitions to `FAILED` (which hides the entire player after 500ms with
     no user feedback) while leaving `context.reciterId` mutated to the failed reciter instead of
     rolling back to the last working `audioData.reciterId` and keeping the player open.
3. **Missing reciter guards on `PLAY_AYAH` / `PLAY_SURAH`:**
   - `isSameAyah` and `PLAYING.on.PLAY_AYAH` fallthrough do not check
     `reciterId === context.audioData?.reciterId`, so clicking Play on an Ayah in the same Surah can
     continue playing the old reciter without fetching the new one.
   - `VISIBLE.on.PLAY_AYAH`, `VISIBLE.on.PLAY_SURAH`, `ENDED.on.PLAY_AYAH`, and
     `ENDED.on.PLAY_SURAH` have no transition branch for **same Surah + different reciter** (e.g.,
     changing reciter while `HIDDEN` or via `?reciter=`), causing the event to be silently dropped;
     and `LOADING_CUSTOM_RECITER_DATA` never updates `context.reciterId` from `event.reciterId`.
4. **URL `?reciter=` query param desync:**
   - `ReciterSelectionBody.tsx` writes `?reciter=<id>` via `router.push` (polluting history),
     whereas `SelectReciterMenu.tsx` does not update it at all.
     `useGetQueryParamOrXstateValue(QueryParam.RECITER)` then treats the old URL param as
     authoritative and feeds the previous reciter back into `PLAY_AYAH` / `PLAY_SURAH` (or flashes
     `QueryParamMessage`).

### Concrete Tasks

1. **Update XState types & machine (`src/xstate/actors/audioPlayer/`):**
   - Add optional `pendingSeekTime?: number | null` and `previousReciterId?: number` to
     `AudioPlayerContext.ts`.
   - Add `{ type: 'METADATA_LOADED' }` to `AudioPlayerEventType.ts` and update
     `audioPlayerMachine.typegen.ts`.
   - In `audioPlayerMachine.ts`:
     - Save `previousReciterId` before updating `reciterId` on `CHANGE_RECITER`; reset
       `downloadProgress` to `0` and pause immediately.
     - Add `cond: 'isRadioActive'` first in `PLAYING.on.CHANGE_RECITER` (consistent with
       `VISIBLE.on.CHANGE_RECITER`).
     - Handle `CHANGE_RECITER` while in `LOADING_RECITER_DATA` (stay in `LOADING_RECITER_DATA`,
       re-invoking `fetchReciter` which auto-cancels the stale promise) and in
       `LOADING_RECITER_DATA_AND_PAUSE` (re-enter `LOADING_RECITER_DATA_AND_PAUSE`).
     - In `setAudioPlayerSource`: assign `context.audioPlayer.src = audioUrl` and call
       `context.audioPlayer.load?.()`.
     - In `setAudioPlayerCurrentTime`: preserve the `shouldPlayFromRandomTimeStamp` branch for Radio
       Mode, and guard `verseTimings?.[ayahNumber - 1]?.timestampFrom` safely (fallback `0`, zero
       crash on empty timings). If `audioPlayer.readyState >= 1`, seek immediately, set `elapsed`,
       and clear `pendingSeekTime`; otherwise store `pendingSeekTime` and apply it (updating both
       `audioPlayer.currentTime` and `context.elapsed`) on `METADATA_LOADED` (handled at
       `AUDIO_PLAYER_INITIATED` level so it works for both `PLAYING.*` and `PAUSED.*`, with
       `CAN_PLAY` fallback) so Ayah position is preserved across reciter switches without flashing
       `0:00`.
     - Update `isSameAyah` to require
       `(event.reciterId || context.reciterId) === context.audioData?.reciterId`. Add explicit
       same-Surah + different-reciter branches in `VISIBLE.on.PLAY_AYAH`, `VISIBLE.on.PLAY_SURAH`,
       `PLAYING.on.PLAY_AYAH`, `ENDED.on.PLAY_AYAH`, and `ENDED.on.PLAY_SURAH`, and sync
       `context.reciterId` when entering `LOADING_CUSTOM_RECITER_DATA`.
     - On `fetchReciter` error when valid `audioData` already exists (`cond: 'hasAudioData'`):
       restore `reciterId` to `previousReciterId ?? audioData.reciterId`, clear `pendingSeekTime`,
       and transition back to `AUDIO_PLAYER_INITIATED.PAUSED.ACTIVE` (instead of `FAILED`
       auto-hiding the player) while surfacing error feedback; ensure `usePersistPreferenceGroup`'s
       `undoAction` does not trigger a duplicate `CHANGE_RECITER` loop.
2. **Harden `<audio>` element handlers (`src/components/AudioPlayer/AudioPlayer.tsx`):**
   - Remove `autoPlay` attribute from `<audio id="audio-player" />`.
   - Add `onLoadedMetadata={() => audioService.send({ type: 'METADATA_LOADED' })}`.
   - Guard `onPause`, `onTimeUpdate`, `onCanPlay`, `onProgress`, and `onEnded` against firing stale
     events while the snapshot is in `VISIBLE.LOADING_RECITER_DATA`,
     `VISIBLE.LOADING_RECITER_DATA_AND_PAUSE`, `VISIBLE.LOADING_CUSTOM_RECITER_DATA`, or
     `VISIBLE.LOADING_REPEAT_DATA` — **and** guard `onPause` when `audioPlayer.readyState < 1` or
     `pendingSeekTime != null` during `PLAYING.LOADING` so `.load()`'s synchronous `pause` event
     never cancels playback resume.
3. **Create shared `useReciterChange` hook (`src/hooks/useReciterChange.ts`):**
   - Centralize reciter selection (persistence via
     `usePersistPreferenceGroup.onXstateSettingsChange` + updating XState first, then syncing
     `?reciter=` URL query param via `router.replace(..., undefined, { shallow: true })` **only when
     `?reciter=` is already present**, avoiding history pollution and `QueryParamMessage` flicker)
     and wire both `ReciterSelectionBody.tsx` and `SelectReciterMenu.tsx` to it.
4. **Add comprehensive unit tests
   (`src/xstate/actors/audioPlayer/audioPlayerMachine.reciterSync.test.ts`):**
   - Switching reciter while playing: pauses old audio, sets new `src`, calls `.load()`, ignores
     `.load()`'s `PAUSE` while `readyState < 1` / `pendingSeekTime != null`, preserves `ayahNumber`,
     seeks to new reciter's Ayah timestamp & updates `elapsed` on `METADATA_LOADED`, resumes
     playback.
   - Switching reciter while paused: loads new `src`, stays paused, seeks to active Ayah on
     `METADATA_LOADED`.
   - Rapid double reciter switch: ignores first fetch, settles on second reciter cleanly.
   - Fetch error with existing valid `audioData`: rolls back `reciterId` and stays visible in
     `PAUSED.ACTIVE` instead of hiding.
   - Empty `verseTimings` & Radio Mode (`shouldPlayFromRandomTimeStamp`): falls back cleanly without
     throwing and preserves random timestamp seek.
   - `PLAY_AYAH` / `PLAY_SURAH` after reciter change in same Surah (including from `HIDDEN` or
     `ENDED`): triggers `LOADING_RECITER_DATA` instead of reusing old reciter or dropping the event.
   - Existing tests (`AudioPlayer.test.tsx`, `audioPlayerMachine.reset.test.ts`) updated & passing.

### Exit Criteria

- `yarn test src/xstate/actors/audioPlayer src/components/AudioPlayer` passes 100%.
- `yarn lint` passes with zero errors.

### Clean-Start Prompt for Phase 1

> Read `docs/AUDIO_PLAYER_OVERHAUL_PLAN.md` (Global Contracts + Phase 1) and
> `docs/COMMON_MISTAKES.md`. Implement Phase 1 (Audio State Machine & Reciter-Sync Bug Fix)
> completely, run unit tests and lint, and update Phase 1's status in
> `docs/AUDIO_PLAYER_OVERHAUL_PLAN.md` before finishing. Do not start Phase 2.

---

## Phase 2 — Semantic Tokens (`--player-*` & `--reader-*`) & Manuscript Dock Shell

### Objective

Add the full 3-theme semantic token contract for both the redesigned Audio Player and Surah Reader
page, retire all legacy neon-cyan player styles, and build the Concept A **Floating Manuscript Dock
Shell** with its **integrated, direction-aware top-edge progress scrubber** (covering Floating,
Mobile, Radio, and Embedded Study Mode).

### Concrete Tasks

1. **Load Impeccable craft floor:** Read
   `/Users/reza/.gemini/skills/impeccable/reference/craft-floor.md`.
2. **Add Semantic Theme Tokens (`src/styles/themes/_light.scss`, `_dark.scss`, `_sepia.scss`):**
   - Add `--player-*` tokens matching `.impeccable/mocks/player-concept-a-manuscript-dock.json`:
     - `--player-dock-bg`, `--player-dock-border-outer`, `--player-dock-border-inner`,
       `--player-dock-shadow`
     - `--player-pill-bg`, `--player-pill-bg-hover`, `--player-pill-border`,
       `--player-pill-border-hover`
     - `--player-primary-bg`, `--player-primary-hover`, `--player-primary-fg`
     - `--player-accent-gold`, `--player-accent-gold-bg`, `--player-accent-gold-border`
     - `--player-ink-primary`, `--player-ink-secondary`
     - `--player-track-bg`, `--player-track-buffered`, `--player-thumb-bg`
     - `--player-popover-bg`, `--player-popover-border`, `--player-popover-shadow`
   - Add `--reader-*` tokens for Phases 5–6 in the same pass so theme files are updated once
     cleanly:
     - `--reader-canvas-bg`, `--reader-header-bg`, `--reader-header-border`, `--reader-pill-bg`,
       `--reader-pill-border`, `--reader-pill-active-bg`, `--reader-pill-active-fg`
     - `--reader-cartouche-fill`, `--reader-cartouche-stroke`, `--reader-cartouche-gold`,
       `--reader-cartouche-bg`
     - `--reader-ayah-active-bg`, `--reader-ayah-active-border-outer`,
       `--reader-ayah-active-border-inner`, `--reader-ayah-active-shadow`,
       `--reader-word-highlight-bg`, `--reader-word-highlight-fg`, `--reader-verse-divider`
3. **Update Player Height Constants (`src/styles/_constants.scss` & clearance rules):**
   - Align `$audio-player-default-desktop-height` (`4.25rem` / `68px`) and
     `$audio-player-default-height` (`6.75rem` / `108px` baseline for mobile 2-tier dock, using
     `min-block-size` + `env(safe-area-inset-bottom)` rather than fixed `block-size` so iOS safe
     areas never clip Tier 2).
   - Account for the desktop `18px` floating bottom offset (`68px + 18px = 86px`) in
     `QuranReader.module.scss` (`.floatingDonationBannerWithAudio`),
     `PageNavigationButtons.module.scss`, and `Footer.module.scss` so floating banners and the last
     verse maintain accurate clearance.
4. **Rebuild Dock Container & Integrated Scrubber:**
   - Refactor `src/components/AudioPlayer/AudioPlayer.module.scss`:
     - Floating `18px` rounded Manuscript Dock on tablet/desktop
       (`max-inline-size: min(94%, 60rem)`, `inset-block-end: 18px`, `overflow: visible` so the
       scrubber thumb is never clipped), double hairline gold border
       (`border: 1px solid var(--player-dock-border-outer)` +
       `box-shadow: inset 0 0 0 1px var(--player-dock-border-inner), var(--player-dock-shadow)`),
       zero `#00f2fe` / `#0284c7`.
     - Mobile (`< 768px`): full-width bottom sheet dock
       (`border-start-start-radius: 18px; border-start-end-radius: 18px; min-block-size: constants.$audio-player-default-height; padding-block-end: env(safe-area-inset-bottom)`).
     - Add `role="region"` and localized `aria-label` on the dock wrapper.
     - Retire remaining legacy cyan overrides in `PlayPauseButton.module.scss` and duplicate
       `SeekButton.module.scss` files (`src/components/AudioPlayer/SeekButton.module.scss` &
       `Buttons/SeekButton.module.scss`).
   - Refactor `src/components/AudioPlayer/AudioPlayerBody/index.tsx` & `.module.scss`:
     - Move `AudioPlayerSlider` directly inside the dock's top edge (removing the fragile
       `position: fixed` detached positioning from `AudioPlayerSlider.module.scss`!).
     - Ensure `isEmbedded` (Study Mode) uses clean flush borders and fits naturally inside
       `StudyModeModal`.
   - Refactor `src/components/AudioPlayer/AudioPlayerSlider.tsx` & `.module.scss`:
     - Thin hairline track (`4px` expanding softly on hover/focus) integrated along the top of the
       dock: replace the second interactive `<Slider>` for `downloadProgress` with a non-interactive
       `aria-hidden="true"` buffered track fill (`--player-track-buffered`), active fill
       (`--player-primary-bg`), and burnished-gold scrubber thumb (`--player-thumb-bg`).
     - Pass explicit `direction={direction as Direction}` to DLS `Slider` so progress fills
       left→right in LTR and right→left in RTL.
     - Keep `data-testid="audio-elapsed"` and clean standalone timestamp rendering for Phase 2
       (before Phase 4 relocates timestamps into the center transport).
   - Restyle `src/components/AudioPlayer/RadioPlaybackControl.tsx` & `.module.scss` in the exact
     same Manuscript Dock vocabulary.

### Exit Criteria

- Zero `#00f2fe`, `#0284c7`, or hardcoded hex colors in `src/components/AudioPlayer/`.
- `yarn test src/components/AudioPlayer`, `yarn lint`, `yarn lint:scss` pass.

### Clean-Start Prompt for Phase 2

> Read `docs/AUDIO_PLAYER_OVERHAUL_PLAN.md` (Global Contracts + Phase 2),
> `.impeccable/mocks/player-concept-a-manuscript-dock.json`, and
> `/Users/reza/.gemini/skills/impeccable/reference/craft-floor.md`. Implement Phase 2 (Semantic
> Tokens & Manuscript Dock Shell + Integrated Top Scrubber), verify with tests and SCSS/ESLint lint,
> and update Phase 2's status in `docs/AUDIO_PLAYER_OVERHAUL_PLAN.md`. Do not start Phase 3.

---

## Phase 3 — 1-Click Reciter Pill & Searchable Reciter Switcher Popover

### Objective

Build the flagship Concept A interaction: an always-visible inline-start **Reciter Pill** displaying
the active reciter portrait, localized name, and active `Surah · Ayah X / Y`, opening a 1-click
searchable, style-filterable **Switch Reciter** popover directly above it (bottom sheet on mobile).

### Concrete Tasks

1. **Load craft floor:** Read `/Users/reza/.gemini/skills/impeccable/reference/craft-floor.md`.
2. **Create `src/hooks/useAvailableReciters.ts`:**
   - Fetch reciters via `useSWRImmutable(makeAvailableRecitersUrl(lang), fetcher)` (reusing the
     exact same SWR key & `fetcher` as `ReciterSelectionBody.tsx` for cache deduplication; no
     SWR-to-useState mirroring).
   - Return `{ reciters, activeReciter, stylesList, isLoading, error }` plus a static lookup map
     `RECITER_PORTRAIT_MAP: Record<number, string>` for the 11 local files in
     `public/images/reciters/` (`1.jpg`, `2.jpeg`, `3.jpeg`, `4.jpg`, `5.jpg`, `6.jpg`, `7.jpg`,
     `9.jpg`, `10.jpg`, `12.jpg`, `161.jpg`), falling back to non-empty `reciter.profilePicture` or
     `null` so missing portraits render the monogram immediately with **zero** 404 console errors.
3. **Build `src/components/AudioPlayer/ReciterSwitcher/` components (each `< 150` lines):**
   - `ReciterAvatar.tsx`: Circular `36×36px` portrait (`<img>` with `onError` fallback to a styled
     emerald/gold monogram of the reciter's localized initials, `alt=""` when paired with visible
     name).
   - `ReciterPill.tsx`:
     - Semantic `<button id="audio-player-reciter-trigger" data-testid="audio-reciter-trigger">`
       styled as Concept A's rounded pill (`--player-pill-bg`, `--player-pill-border`, hover
       `--player-dock-border-outer`).
     - Displays `ReciterAvatar`, localized reciter name + chevron (rotates cleanly when open), and
       subtitle `SurahName · Ayah X / Y` (using `DataContext` + `toLocalizedNumber`).
     - Shows subtle spinner/shimmer indicator when `selectIsLoading` is true during reciter
       switching.
     - Strictly logical CSS (`text-align: start`, `padding-inline`, `gap`), `min-block-size: 44px`.
   - `QuickReciterPopover.tsx`:
     - On desktop (`>= 768px`): uses Radix Popover (`side="top"`, `align="start"`,
       `sideOffset={12}`, `collisionPadding={12}`, plus `shouldUseModalZIndex={isEmbedded}` when
       rendered inside `StudyModeModal`) — automatically aligns left in LTR and right in RTL!
     - On mobile (`< 768px`): renders via Radix `Dialog` (or existing DLS bottom-sheet modal) rather
       than CSS-overriding Popper's `Popover.Content` transform, anchored cleanly at the bottom
       (`max-block-size: 65dvh`, full-width with safe bottom padding).
     - Supports controlled `open` / `shouldStayOpen` (non-modal when onboarding is active) for Phase
       4 onboarding integration.
     - Contents matching Concept A comp:
       - Header: `Switch Reciter` + subtle status (`Syncs to Ayah X` when a Surah is active).
       - Instant search input (`Fuse.js`, reusing `filterReciters` extracted to a shared utility
         `src/utils/reciter.ts`) with clear button and keyboard focus management.
       - Style filter chips (`All`, `Murattal`, `Mujawwad`, `Muallim` — derived dynamically from the
         dataset, localized).
       - Scrollable list (`id="audio-player-reciter-list"` preserved for onboarding & Playwright
         scrollability tests!) showing `ReciterAvatar`, localized reciter name, style tag pill, and
         Mosque Emerald / Glazed Firoozeh checkmark on the active reciter.
       - Empty search state + loading skeleton + error fallback.
     - Clicking any reciter triggers `useReciterChange()` (from Phase 1) and closes the popover.
   - `ReciterSwitcher.module.scss`: 100% `--player-*` tokens + CSS logical properties +
     `[dir='rtl']` `letter-spacing: normal` reset + `@include breakpoints.reducedMotion`.
4. **Add English i18n keys (`locales/en/common.json`):**
   - Add concise keys under `audio.player.*` (e.g., `switch-reciter`, `search-reciter`,
     `syncs-to-ayah`, `all-styles`, `no-reciters-found`, `ayah-progress`) — always paired with
     3rd-argument `{ default: '...' }` fallbacks in TSX
     (`t('audio.player.switch-reciter', undefined, { default: 'Switch Reciter' })`).
5. **Unit tests (`src/components/AudioPlayer/ReciterSwitcher/QuickReciterPopover.test.tsx`):**
   - Renders active reciter + Surah/Ayah context, opens popover on 1 click, filters by search query
     and style chip, dispatches `CHANGE_RECITER` on click, handles empty/error/loading states.

### Exit Criteria

- `QuickReciterPopover` renders cleanly in LTR and RTL without viewport clipping.
- `yarn test src/components/AudioPlayer` and `yarn lint` / `yarn lint:scss` pass.

### Clean-Start Prompt for Phase 3

> Read `docs/AUDIO_PLAYER_OVERHAUL_PLAN.md` (Global Contracts + Phase 3),
> `.impeccable/mocks/player-concept-a-manuscript-dock.jpg`, and
> `/Users/reza/.gemini/skills/impeccable/reference/craft-floor.md`. Implement Phase 3 (1-Click
> Reciter Pill & Searchable Reciter Switcher Popover), write unit tests, run tests and lint, and
> update Phase 3's status in `docs/AUDIO_PLAYER_OVERHAUL_PLAN.md`. Do not start Phase 4.

---

## Phase 4 — Direct Surface Controls, Bi-Directional Transport, & Mobile Ergonomics

### Objective

Complete the Concept A 3-zone Manuscript Dock layout on desktop
(`[Reciter Pill] — [Elapsed · Prev · Play/Pause · Next · Duration] — [1.0× · Hifz · Experience · Volume · Download · Close]`)
and the 2-tier one-thumb mobile dock, retiring the old 3-level nested overflow menu cleanly.

### Concrete Tasks

1. **Load craft floor:** Read `/Users/reza/.gemini/skills/impeccable/reference/craft-floor.md`.
2. **Rebuild Center Transport (`PlaybackControls.tsx`, `PlayPauseButton.tsx`, `SeekButton.tsx`,
   `AudioKeyboardListeners.tsx`):**
   - **3-Zone CSS Grid (`grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr)`)** on
     desktop/tablet (`>= 768px`) using strictly logical properties so LTR and RTL mirror seamlessly.
   - **Center Transport:**
     - `[Elapsed] [Prev Ayah] [Play/Pause Medallion] [Next Ayah] [Duration]` — localized digits
       (`secondsFormatter(elapsed, locale)` with `data-testid="audio-elapsed"`).
     - `PlayPauseButton`: `44×44px` Mosque Emerald / Glazed Firoozeh / Botanical Emerald circular
       medallion (`--player-primary-bg`, `--player-primary-fg`), calm hover elevation (no pulsing
       neon cyan), **`shouldFlipOnRTL={false}`** on Play triangle, preserving
       `data-testid="audio-play-toggle"`, `audio-pause-toggle`, `audio-loading-button`.
     - `SeekButton`: Set **`shouldFlipOnRTL`** on `BackwardIcon` / `ForwardIcon` so Prev/Next arrows
       accurately reflect reading direction in RTL (`fa`, `ar`, `ur`) and LTR (`en`, etc.); preserve
       `audio-prev-ayah` / `audio-next-ayah`.
     - `AudioKeyboardListeners`: Read `useDirection()` so `ArrowRight` / `ArrowLeft` follow logical
       reading progression (`ArrowLeft` → `NEXT_AYAH` in RTL, `PREV_AYAH` in LTR; `ArrowRight` →
       `PREV_AYAH` in RTL, `NEXT_AYAH` in LTR).
3. **Build Inline-End Direct Surface Controls (`src/components/AudioPlayer/Controls/`):**
   - Pass `shouldUseModalZIndex={isEmbedded}` to every Radix Popover (`QuickReciterPopover`,
     `PlaybackSpeedControl`, `ExperiencePopoverButton`, `VolumeControl`) so popovers portalled to
     `document.body` render above `StudyModeModal`.
   - `PlaybackSpeedControl.tsx`: Rounded pill button displaying live localized speed (`1.0×` /
     `۱٫۰×`), `data-testid={TestId.PLAYBACK_RATE_MENU}`, 1-click opens a sleek Radix Popover
     (`side="top" align="end"`) with `[0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]` options using
     `usePersistPreferenceGroup`.
   - `RepeatControlButton.tsx`: Rounded `Hifz` / Repeat pill button (hidden when `isEmbedded`),
     1-click opens existing `RepeatAudioModal`. When `repeatActor` is active, switches to
     burnished-gold active styling (`--player-accent-gold-bg`, `--player-accent-gold-border`) with
     live `RemainingRangeCount` pill badge (e.g., `3×`).
   - `ExperiencePopoverButton.tsx`: Direct 1-click icon button (with subtle active dot when
     Auto-Scroll is enabled, hidden when `isEmbedded`) opening a lightweight Radix Popover with
     **Auto-Scroll** and **Word Tooltip** toggles (reusing Redux selectors +
     `usePersistPreferenceGroup` cleanly).
   - `VolumeControl/index.tsx`: On desktop (`>= 1024px` fine pointer and not `isEmbedded`), render a
     sleek inline mute button + `64px` horizontal DLS `Slider`
     (`direction={direction as Direction}`, `--player-primary-bg` fill) right on the bar; on tablet
     or `isEmbedded` render compact mute/popover; hide on touch-only mobile
     (`@media (pointer: coarse)` / `< 768px`).
   - `DownloadAudioButton.tsx` & `CloseButton.tsx`: Refactor `DownloadAudioButton` into a direct
     `Button` (instead of `PopoverMenu.Item`) with download spinner; polish `CloseButton` in
     `--player-*` tokens.
4. **Responsive 2-Tier Mobile Dock (`< 768px`) & Compact Embedded Study Mode (`isEmbedded`):**
   - Mobile Tier 1 (Main Row): Compact `ReciterPill` (`flex: 1; min-inline-size: 0`) + `Prev` ·
     `Play/Pause` · `Next`.
   - Mobile Tier 2 (Hairline Utility Rail): `1.0×` Speed · `Hifz` Repeat · `Auto-Scroll/Experience`
     · `Download` · `Close`, evenly distributed with `>= 44×44px` tap targets inside a
     `min-block-size` flex container (never clipped by iOS safe area).
   - Embedded Study Mode (`isEmbedded` inside `StudyModeModal`, ~`614px` at tablet): render a
     compact single-row or responsive layout (compact `ReciterPill`, transport without extra wide
     padding, Speed pill, compact Volume popover, Download, Close) so controls never crowd or
     overflow.
5. **Onboarding & Test Harness Updates:**
   - Update **all** Reading Experience onboarding touchpoints together so the tour never freezes:
     - `src/components/Onboarding/steps.ts`: target `#audio-player-reciter-trigger` and
       `#audio-player-reciter-list` directly (removing the obsolete
       `#audio-player-overflow-menu-reciter` step).
     - `src/components/Onboarding/OnboardingChecklist/hooks/useHandleOnboardingEvents.ts` &
       `OnboardingEvent.ts`: re-index step indices (`beforePrev` / `beforeNext`) and wire the
       remaining onboarding window events + `shouldStayOpen` (non-modal) state into `ReciterPill` /
       `QuickReciterPopover`.
   - Update Playwright POM & affected E2E specs:
     - `tests/POM/audio-utilities.ts` (`setAudioSpeed`, `openRepeatModal`).
     - `tests/integration/content-display-and-reading/quran-listening/reciter-selection.spec.ts`
       (click `#audio-player-reciter-trigger` directly, verify `#audio-player-reciter-list`
       scrollability at `1280×400` and item selection).
     - `tests/integration/content-display-and-reading/quran-listening/quran-listening.spec.ts`
       (update playback rate test for direct 1-tap `PLAYBACK_RATE_MENU` pill).
   - Update unit tests (`PlaybackControls.test.tsx`, `SeekButton.test.tsx`,
     `PlayPauseButton.test.tsx`, `AudioKeyboardListeners.test.tsx`) to reflect direct 1-tap controls
     and RTL arrow keys.
   - Remove obsolete dead overflow-menu files and duplicate `SeekButton.module.scss` once zero
     imports remain.

### Exit Criteria

- All AudioPlayer unit tests pass (`yarn test src/components/AudioPlayer`).
- Zero unused overflow-menu files or broken references (`yarn lint`, `yarn lint:scss`, `yarn build`
  typecheck).
- Updated Playwright audio specs (`tests/integration/content-display-and-reading/quran-listening/`)
  verified cleanly against the direct controls.

### Clean-Start Prompt for Phase 4

> Read `docs/AUDIO_PLAYER_OVERHAUL_PLAN.md` (Global Contracts + Phase 4),
> `.impeccable/mocks/player-concept-a-manuscript-dock.jpg`, and
> `/Users/reza/.gemini/skills/impeccable/reference/craft-floor.md`. Implement Phase 4 (Direct
> Surface Player Controls, Bi-Directional Transport, Mobile 2-Tier Dock, and Onboarding/Test
> updates), verify with tests and lint, and update Phase 4's status in
> `docs/AUDIO_PLAYER_OVERHAUL_PLAN.md`. Do not start Phase 5.

---

## Phase 5 — Illuminated Reader Header (`ContextMenu`) Redesign

### Objective

Transform the Surah Reader top bar (`src/components/QuranReader/ContextMenu/`) to match Concept A's
calm manuscript header — warm Daylight Vellum / Tahajjud Midnight / Heirloom Parchment frosted
surface with hairline gold bottom divider, clean Surah breadcrumb + metadata/`PageInfo` pill,
centered **Verse-by-Verse / Reading (Arabic & Translation)** pill toggle, quick font-size stepper
(`A+ / A-`), translation pill, theme quick toggle, and settings trigger — strictly direction-aware
in LTR and RTL.

### Concrete Tasks

1. **Load craft floor:** Read `/Users/reza/.gemini/skills/impeccable/reference/craft-floor.md`.
2. **Audit & Preserve Existing Contracts:**
   - Keep `data-testid={TestId.HEADER}`, `data-isvisible`, `TestId.CHAPTER_NAVIGATION`,
     `TestId.TRANSLATION_BUTTON`, `TestId.READING_BUTTON`, `#reading-preference-switcher`
     (onboarding), scroll-aware `showNavbar` transition, `PageInfo` (`Juz · Hizb · Page`),
     `ProgressBar`, `PinnedVersesBar`, `TajweedColors` bar, `MobileReadingTabs`, and sidebar
     navigation toggle intact.
   - Verify `Navbar.tsx` + `ContextMenu` interaction on Surah pages (including `.withVisibleSideBar`
     when the `26rem` Notes sidebar or `24rem` SidebarNavigation is open) so there is no duplicate
     clutter, horizontal collision, or jarring double-header height jump.
3. **Redesign `ContextMenu` (`src/components/QuranReader/ContextMenu/`):**
   - **Start Zone (`inline-start`):**
     - Clean Surah breadcrumb (`Surahs / Surah Al-Mulk · 67`, preserving
       `TestId.CHAPTER_NAVIGATION`) triggering the sidebar chapter switcher (`ChapterNavigation`),
       using logical separator & RTL-mirrored chevron.
     - Compact metadata + `PageInfo` pill (Surah verses/revelation or live `Juz · Hizb · Page`
       context, localized digits) styled with `--reader-pill-bg` and `--reader-pill-border`,
       ensuring Mushaf readers retain Juz/Page visibility on desktop and mobile scrolled views.
   - **Center Zone:**
     - Restyle `ReadingModeToggle` into Concept A's hairline pill segmented control preserving the
       existing `ReadingPreference` model (**Verse-by-Verse** `Translation` · **Reading** `Reading`
       / `ReadingTranslation`) with `--reader-pill-active-bg` (`#0B4F3F` / `#2FA8A0` / `#1B4D3E`)
       and `--reader-pill-active-fg` (do not invent an incompatible page-level "Study Mode"
       `ReadingPreference`).
   - **End Zone (`inline-end`):**
     - Quick `A+ / A-` font-size stepper (scales `quranTextFontScale` in Reading mode and both
       `quranTextFontScale` + `translationFontScale` in lockstep in Translation mode with min/max
       guards, ARIA labels, and persistence via `usePersistPreferenceGroup`) shown at `>= 1280px`
       and hidden when a sidebar is open.
     - Compact Translation selector pill (`EN (Sahih International) ▾`, opens Settings Drawer
       directly to `SettingsView.Translation`), shown at `>= 1280px` and hidden when a sidebar is
       open.
     - Compact Theme quick-cycle button (Light / Dark / Sepia, persisted via
       `usePersistPreferenceGroup`) + Settings gear button (`SettingsButton`).
   - **Top-to-Bottom Hairline Reading Progress Bar:** Restyle `ProgressBar` in `--player-primary-bg`
     / `--player-accent-gold` hairline.
   - **Mobile (`< 768px`):** Preserve compact single-row Surah navigation + Settings trigger +
     mobile scrolled `PageInfo` + `MobileReadingTabs` restyled in the exact `--reader-*` palette
     with `>= 44×44px` tap targets.
4. **Tests:**
   - Update/add Vitest tests for `ContextMenu` & new quick font-size / translation pill controls,
     verifying LTR & RTL rendering and Redux dispatches.

### Exit Criteria

- Reader header matches Concept A's calm manuscript proportion across desktop & mobile, Light / Dark
  / Sepia, LTR & RTL.
- `yarn test`, `yarn lint`, `yarn lint:scss` pass.

### Clean-Start Prompt for Phase 5

> Read `docs/AUDIO_PLAYER_OVERHAUL_PLAN.md` (Global Contracts + Phase 5),
> `.impeccable/mocks/player-concept-a-manuscript-dock.jpg`, and
> `/Users/reza/.gemini/skills/impeccable/reference/craft-floor.md`. Implement Phase 5 (Illuminated
> Reader Header / ContextMenu Redesign), verify with unit tests and lint, and update Phase 5's
> status in `docs/AUDIO_PLAYER_OVERHAUL_PLAN.md`. Do not start Phase 6.

---

## Phase 6 — Tazhib Surah Cartouche Banner (`ChapterHeader`) & Active Ayah Illumination

### Objective

Bring Concept A's sacred manuscript soul to the Surah content canvas itself:

1. Replace the generic `ChapterHeader` card with the **Illuminated Tazhib Surah Cartouche Banner**
   (`سُورَةُ الْمُلْكِ` framed by Mosque Emerald & Burnished Gold arabesque cartouche + subtle
   12-point `ShamsaRosette` watermark).
2. Elevate the reading canvas & **Active Reciting Ayah** (`TranslationViewCell` + `ReadingView`)
   into Concept A's **double-hairline Burnished Gold manuscript card** with RTL-mirrored
   `ManuscriptCorners`, soft emerald/firoozeh reciting word highlight, and fixed bi-directional
   verse action layout.

### Concrete Tasks

1. **Load craft floor:** Read `/Users/reza/.gemini/skills/impeccable/reference/craft-floor.md`.
2. **Build `TazhibSurahCartouche`
   (`src/components/chapters/ChapterHeader/components/TazhibSurahCartouche.tsx`):**
   - Authored inline SVG decorative flanking cartouche panels (`aria-hidden="true"`) colored
     exclusively via semantic CSS custom properties (`--reader-cartouche-fill`,
     `--reader-cartouche-gold`, `--reader-cartouche-bg`) so it renders majestically in **Daylight
     Vellum (Emerald + Gold)**, **Tahajjud Midnight (Lapis/Firoozeh + Candlelight Gold)**, and
     **Heirloom Parchment (Botanical Emerald + Antique Ochre)**.
   - Symmetric geometry works identically in LTR and RTL.
   - Inside the central manuscript medallion:
     - Calligraphic Arabic Surah name (`surahnames` glyph / `UthmanicHafs` `سُورَةُ ...`,
       `dir="rtl" lang="ar" translate="no"`)
     - Transliterated + translated title (`Surah Al-Mulk · The Sovereignty`) — preserving `<h1>` SEO
       semantics, `data-testid="chapter-title"`, `ChapterEvent` (`showEvent`) banner, and `seoIntro`
       without repeating the Arabic Surah name three times when `lang === Language.AR`.
     - Metadata line (`Meccan · 30 Ayahs · Juz 29`, localized via `toLocalizedNumber`).
   - Subtle faint `ShamsaRosette` watermark centered behind the cartouche (`opacity: 0.14`,
     `aria-hidden="true"`).
   - Calm manuscript action strip directly beneath (`PlayChapterAudioButton`, `SurahInfoButton`,
     `TranslationSettingsButton` / `ReadingModeActions`), preserving
     `data-testid="chapter-header-card"` and `data-testid="chapter-header-top-controls"` +
     `BismillahSection`.
3. **Elevate Ayah Presentation & Active Recitation Illumination (`TranslationViewCell` &
   `ReadingView`):**
   - **Fix RTL bugs in `TranslationViewCell.module.scss`:** Remove hardcoded `direction: ltr` on
     `.actionContainer` so verse metadata and action icons flow naturally in both LTR and RTL, and
     audit `.tabsContainerRTL` / `.tabItemRTL` so bottom actions do not double-reverse in RTL.
   - **Calm Idle Verse Layout:** Generous vertical breathing room on `--reader-canvas-bg`, hairline
     gold verse separators (`--reader-verse-divider`), legible Arabic (`line-height: 2.3–2.4`) and
     translation typography.
   - **Illuminated Active Reciting Ayah (`.highlightedContainer` — keep `highlighted` in class name
     for Playwright `[class*="highlighted"]` assertions):**
     - Elevated `#FFFDF8` / `#101B2E` / `#FBF7EE` card (`--reader-ayah-active-bg`), outer
       `1px solid var(--reader-ayah-active-border-outer)` + inner `6px` inset
       `1px solid var(--reader-ayah-active-border-inner)`, `border-radius: 14px`, calm warm shadow
       (`--reader-ayah-active-shadow`), and `content-visibility: visible` on `.highlightedContainer`
       so `cellContainer`'s `content-visibility: auto` does not clip the outer shadow.
     - Extract `ManuscriptCorners` (from
       `src/components/HomePage/LivingAyahCard/ManuscriptCorners.tsx`) into shared
       `src/components/dls/ManuscriptCorners/` with explicit `[dir='rtl']` mirroring
       (`aria-hidden="true"`), update `LivingAyahCard` to consume it, and **mount it conditionally
       only when `isHighlighted` is `true`** (avoiding 1,100+ extra SVG nodes on long Surahs like
       Al-Baqarah).
     - Soft reciting word highlight (`--reader-word-highlight-bg` + `--reader-word-highlight-fg` on
       active `QuranWord` in `src/components/dls/QuranWord/QuranWord.module.scss` — preserving the
       `.highlighted` class name so word highlight matches the emerald/firoozeh tint cleanly in all
       3 themes).
     - Quiet top-inline-end hairline action icons (`Play`, `Bookmark`, `Copy`, `Share`, `More`) in
       muted burnished gold / ink.
   - **Reading View (`ReadingView/`):** Ensure the active verse/word highlight and page ground
     harmonize seamlessly with the same `--reader-*` tokens.
4. **Tests:**
   - Update/add unit tests for `ChapterHeader` and `TranslationViewCell` (verifying `isHighlighted`
     renders the illuminated active frame, RTL direction attributes, and preserved test IDs).

### Exit Criteria

- Surah banner and active verse match Concept A comp across Light, Dark, and Sepia themes in both
  LTR and RTL.
- `yarn test`, `yarn lint`, `yarn lint:scss` pass.

### Clean-Start Prompt for Phase 6

> Read `docs/AUDIO_PLAYER_OVERHAUL_PLAN.md` (Global Contracts + Phase 6),
> `.impeccable/mocks/player-concept-a-manuscript-dock.jpg`, and
> `/Users/reza/.gemini/skills/impeccable/reference/craft-floor.md`. Implement Phase 6 (Tazhib Surah
> Cartouche Banner & Active Ayah Illumination), verify with unit tests and lint, and update Phase
> 6's status in `docs/AUDIO_PLAYER_OVERHAUL_PLAN.md`. Do not start Phase 7.

---

## Phase 7 — Verification, Bi-Directional & 3-Theme Visual Audit, & Documentation

### Objective

Execute full automated testing, mechanical design detection, live browser visual verification across
**LTR & RTL × 3 Themes × Desktop & Mobile**, end-to-end reciter-sync verification, and update
`DESIGN.md` so the built system is permanently documented.

### Concrete Tasks

1. **Automated Quality Gates:**
   - `yarn test` (full unit test suite)
   - `yarn test:integration tests/integration/content-display-and-reading/quran-listening/`
     (Playwright audio & reciter integration suite)
   - `yarn lint` & `yarn lint:scss`
   - `yarn build` (clean production build, zero TS errors)
   - Impeccable mechanical detector:
     `node /Users/reza/.gemini/skills/impeccable/scripts/detect.mjs --json src/components/AudioPlayer src/components/QuranReader/ContextMenu src/components/chapters/ChapterHeader src/components/QuranReader/TranslationView`
   - Fix any mechanical or visual findings in one bounded batch.
2. **Live Browser Verification Matrix (Playwright screenshots against local dev/prod server, zero
   console errors / zero 404 portrait requests):** Capture and visually inspect side-by-side against
   `.impeccable/mocks/player-concept-a-manuscript-dock.jpg`:
   - **LTR Desktop (`1440×900`):** `/en/67` (Surah Al-Mulk) in **Light (Daylight Vellum)**, **Dark
     (Tahajjud Midnight)**, and **Sepia (Heirloom Parchment)** — with Audio Player active, Active
     Ayah illuminated, and Switch Reciter popover open.
   - **RTL Desktop (`1440×900`):** `/fa/67` (Persian) and `/ar/67` (Arabic) — verify mirrored
     Header, Tazhib Cartouche (no 3× Arabic name duplication), Active Ayah corners & actions,
     Reciter Pill on right (`inline-start`), Reciter Popover aligned right, Prev/Next icons
     mirrored, Play icon unflipped, scrubber & volume filling right→left, localized Persian/Arabic
     digits, zero glyph breakage (`letter-spacing: normal`).
   - **Mobile (`390×844`):** `/en/67` and `/fa/67` — verify 2-tier one-thumb dock (no safe-area
     clipping), Reciter Dialog bottom sheet, header compactness, `>= 44px` tap targets, zero
     horizontal overflow.
   - **Special Modes:** Radio Mode (`RadioPlaybackControl`), Active Repeat/Hifz badge state, Study
     Mode (`isEmbedded` player + popover z-index inside `StudyModeModal`), and open Notes /
     Navigation sidebars (`ContextMenu` narrow state).
3. **Live Functional Reciter-Sync Verification:**
   - Start playback on `/en/67` → advance to Ayah 2 → open 1-click Reciter Popover → switch reciter
     → assert previous audio stopped, `#audio-player` `src` updated to new reciter, playback resumed
     at Ayah 2 (not Ayah 1), and active reciter name updated in pill.
4. **Update Documentation:**
   - Add **Surah Reader & Audio Player (_The Manuscript Dock_)** section (tokens, layout, Tazhib
     Cartouche, RTL contract) to `DESIGN.md`.
   - Mark `docs/AUDIO_PLAYER_OVERHAUL_PLAN.md` status as **Complete**.

### Clean-Start Prompt for Phase 7

> Read `docs/AUDIO_PLAYER_OVERHAUL_PLAN.md` (Phase 7) and
> `.impeccable/mocks/player-concept-a-manuscript-dock.jpg`. Execute Phase 7 (automated tests, lint,
> production build, Impeccable detector, live Playwright LTR/RTL + 3-theme + Desktop/Mobile +
> reciter-sync verification, and `DESIGN.md` documentation update).
