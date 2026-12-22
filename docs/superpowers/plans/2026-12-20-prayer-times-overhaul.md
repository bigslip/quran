# Prayer Times Overhaul — Phased Implementation Plan (Web + Mobile)

**Date:** 2026-12-20  
**Status:** Ready for execution  
**Platforms:** Web (`src/`, Next.js Pages Router) + Mobile (`mobile/`, Expo / React Native)  
**Design Decisions Locked:**

1. **Platforms:** Both Web and Mobile — unified zero-dependency astronomical engine + Web overhaul +
   Mobile bug fixes.
2. **Engine & Coverage:** Extend our in-house zero-dependency Jean Meeus 2-pass solar engine
   (originally in `mobile/src/services/prayer/tehranPrayerEngine.ts`) to support global calculation
   methods (Tehran Geophysics default for Iran + Jafari/Qom, MWL, ISNA, Umm al-Qura, Egyptian,
   Karachi, Diyanet), Asr juristic schools, dynamic IANA timezone offsets (DST-aware),
   elevation-aware sunrise/sunset dip, high-latitude adjustment rules, and a curated catalog of all
   31 Iranian provincial capitals + ~60–70 major global cities.
3. **Web Homepage UI:** Keep and refine the **5-Arch Islamic Sanctuary** design
   (`SpiritualPrayerRibbon` + `PrayerArchCard`) on the homepage — add explicit clickable City &
   Method indicator/modal, integrate Sunrise + expandable all-9-milestones view, fix SVG stretching,
   add height-matched CLS skeleton, improve mobile horizontal scroll UX, fix
   a11y/touch-targets/theme tokens, and fix i18n/calendars/virtue citation.
4. **Location Detection:** Auto-infer initial city from browser timezone
   (`Intl.DateTimeFormat().resolvedOptions().timeZone`, zero permission prompt) + searchable city
   picker + optional one-click **"Detect my location"** GPS button.

---

## Architectural Guardrails (Read Before Starting Any Phase)

- **Repo isolation boundary (CRITICAL):**
  - `.vercelignore` excludes `mobile/`. Web deploys MUST NOT import from `mobile/`.
  - `mobile/` is a standalone Expo project with its own `package.json`, `node_modules/`,
    `yarn.lock`, `tsconfig.json` (TypeScript 6 + `allowImportingTsExtensions: true`), and
    `metro.config.js` (no cross-root `watchFolders`). Mobile MUST NOT import from `../src/` at
    runtime.
  - **Sharing strategy:** Canonical pure zero-dependency math & city modules live in
    `src/utils/prayer/` (Web) and are mirrored cleanly into `mobile/src/services/prayer/` (Mobile)
    with a deterministic parity test verifying identical output across reference dates and cities.
- **Coding standards:** Read `.agents/quran/standards/core-standards.md` and
  `docs/COMMON_MISTAKES.md` before coding.
  - No `any`; explicit return types on exported functions; interfaces for object shapes; enums for
    repeated constants.
  - Logical CSS properties (`inline-size`, `margin-inline`, `padding-block`, etc.) for RTL
    compatibility.
  - Design tokens (`var(--color-*)`) across Light, Dark, and Sepia themes — no hardcoded hex/rgba
    where tokens exist.
  - Minimum `40x40px` touch targets (`44px` preferred on mobile) and readable typography (`≥12px`).
  - All user-facing strings via `next-translate` (`locales/en/home.json`, plus `fa` and `ar` where
    noted; remember `locales/en/` is canonical for Lokalise).
  - Never mention "Claude" or "Claude Code" in commits/PRs.

---

## Progress Tracker

| Phase       | Title                                                                                   | Status     | Key Deliverables                                                                                                       |
| ----------- | --------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------- |
| **Phase 1** | Universal Astronomical Prayer Engine & City Catalog                                     | `[x] Done` | `src/utils/prayer/*` + unit tests                                                                                      |
| **Phase 2** | Web Redux Persistence, `usePrayerTimes` Hook & `spiritualTime` Refactor                 | `[x] Done` | Redux slice (v50 migration), hook, real `spiritualTime.ts`, unit tests                                                 |
| **Phase 3** | Web UI Overhaul (5-Arch Sanctuary, City/Method Modal, Sunrise, CLS Skeleton, A11y/i18n) | `[x] Done` | Updated `SpiritualPrayerRibbon`, `PrayerArchCard`, `PrayerLocationModal`, Skeleton, locales, tests                     |
| **Phase 4** | Mobile Prayer Engine Upgrade, Bug Fixes & Parity Test                                   | `[x] Done` | Upgraded `mobile/src/services/prayer/*`, timezone/rollover/memo fixes in `prayers.tsx` & `widgetSyncService.ts`, tests |
| **Phase 5** | E2E Playwright Verification, Theme/RTL Audit & Final Quality Gates                      | `[x] Done` | `tests/integration/homepage/prayer-times.spec.ts`, full lint/test/build/mobile verification                            |

---

## Phase 1: Universal Astronomical Prayer Engine & City Catalog (Web Core)

### Goal

Build a rock-solid, zero-dependency, globally accurate astronomical prayer calculation engine and
city/timezone catalog in `src/utils/prayer/`, verified against official University of Tehran
Geophysics ephemerides and global benchmark cities.

### Context Needed (Read These Files First)

- `mobile/src/services/prayer/tehranPrayerEngine.ts` (existing 2-pass Jean Meeus engine to port &
  generalize)
- `mobile/src/services/prayer/tehranPrayerEngine.test.mjs` (official Tehran Geophysics
  solstice/equinox benchmark assertions — MUST match)
- `mobile/src/services/prayer/iranianCities.ts` (all 31 Iranian provincial capitals with exact IDs,
  Persian/English names, lat/lng/elevation)
- `mobile/src/services/prayer/prayerScreenContracts.ts` (Kuwaiti algorithmic `gregorianToHijri`
  fallback)
- `vitest.config.ts` & `tsconfig.json` (path aliases `@/*` → `./src/*`)

### Files to Create

1. **`src/utils/prayer/types.ts`**

   - Enums & interfaces:
     - `CalculationMethodId` enum:
       `'TEHRAN' | 'JAFARI' | 'MWL' | 'ISNA' | 'UMM_AL_QURA' | 'EGYPT' | 'KARACHI' | 'TURKEY'`
     - `AsrJuristicSchool` enum: `'STANDARD' | 'HANAFI'` (shadow factor `1` vs `2`)
     - `HighLatitudeRule` enum: `'NONE' | 'MIDDLE_OF_NIGHT' | 'ONE_SEVENTH' | 'ANGLE_BASED'`
     - `MidnightMode` enum: `'JAFARI' | 'STANDARD'` (`JAFARI` = midpoint Sunset→Next Fajr;
       `STANDARD` = midpoint Sunset→Sunrise)
     - `PrayerMilestoneKey` union:
       `'imsak' | 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'sunset' | 'maghrib' | 'isha' | 'midnight'`
     - `ObligatoryPrayerKey` union: `'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'`
     - `PrayerMilestoneStatus`: `'passed' | 'current' | 'next' | 'upcoming'`
     - `CityLocation`:
       `{ id: string; nameEn: string; nameFa?: string; nameAr?: string; nameNative?: string; countryCode: string; countryNameEn: string; latitude: number; longitude: number; elevation: number; timeZone: string; defaultMethod: CalculationMethodId; isIranianCapital?: boolean }`
     - `PrayerCalculationOptions`:
       `{ latitude: number; longitude: number; elevation?: number; timeZone: string; method?: CalculationMethodId; asrSchool?: AsrJuristicSchool; highLatitudeRule?: HighLatitudeRule }`
     - `ComputedPrayerMilestone`:
       `{ key: PrayerMilestoneKey; time24: string; timestampMs: number; decimalHour: number; status: PrayerMilestoneStatus }`
     - `DayPrayerComputation`:
       `{ dateIso: string; timeZone: string; tzOffsetHours: number; method: CalculationMethodId; asrSchool: AsrJuristicSchool; milestones: ComputedPrayerMilestone[]; currentPrayerKey: ObligatoryPrayerKey | null; nextPrayerKey: ObligatoryPrayerKey; nextMilestoneKey: PrayerMilestoneKey; nextPrayerTimestampMs: number; nextPrayerRemainingMs: number; currentWindowProgress: number }`

2. **`src/utils/prayer/calculationMethods.ts`**

   - `CalculationMethodParams` interface & `CALCULATION_METHODS` registry:
     - `TEHRAN`: Fajr `17.7°`, Maghrib `4.5°`, Isha `14.0°`, Midnight `JAFARI`, labelKey
       `prayer.method.tehran`
     - `JAFARI`: Fajr `16.0°`, Maghrib `4.0°`, Isha `14.0°`, Midnight `JAFARI`, labelKey
       `prayer.method.jafari`
     - `MWL`: Fajr `18.0°`, Maghrib `0°` (sunset), Isha `17.0°`, Midnight `STANDARD`, labelKey
       `prayer.method.mwl`
     - `ISNA`: Fajr `15.0°`, Maghrib `0°`, Isha `15.0°`, Midnight `STANDARD`, labelKey
       `prayer.method.isna`
     - `UMM_AL_QURA`: Fajr `18.5°`, Maghrib `0°`, Isha `90 min` after Maghrib, Midnight `STANDARD`,
       labelKey `prayer.method.umm-al-qura`
     - `EGYPT`: Fajr `19.5°`, Maghrib `0°`, Isha `17.5°`, Midnight `STANDARD`, labelKey
       `prayer.method.egypt`
     - `KARACHI`: Fajr `18.0°`, Maghrib `0°`, Isha `18.0°`, Midnight `STANDARD`, labelKey
       `prayer.method.karachi`
     - `TURKEY`: Fajr `18.0°`, Maghrib `0°`, Isha `17.0°`, Midnight `STANDARD`, labelKey
       `prayer.method.turkey`
   - Helper `getDefaultMethodForCountry(countryCode?: string): CalculationMethodId` (e.g., `IR` →
     `TEHRAN`, `IQ`/`LB`/`BH` → `JAFARI`, `US`/`CA` → `ISNA`, `SA` → `UMM_AL_QURA`, `EG` → `EGYPT`,
     `PK`/`IN`/`BD`/`AF` → `KARACHI`, `TR` → `TURKEY`, default → `MWL`).

3. **`src/utils/prayer/prayerEngine.ts`**

   - Port the 2-pass Jean Meeus solar math (`julianDay`, `getSolarPosition`, `timeForAngle`,
     `computeAsr`) with these fixes:
     - **Dynamic IANA timezone offset helper**
       `getTimezoneOffsetHours(date: Date, timeZone: string): number` using
       `Intl.DateTimeFormat('en-US', { timeZone, year/month/day/hour/minute/second, hourCycle: 'h23' })`
       (handles half-hour offsets like `+3.5` Tehran / `+5.5` India and DST transitions cleanly
       without external libs; safe fallback to device offset if invalid IANA string).
     - **Target calendar date in target timezone**: Extract `(year, month, day)` in
       `options.timeZone` rather than host local time so viewing Tokyo or Tehran from Berlin
       calculates the right day in that city!
     - **Elevation dip correction**: For Sunrise/Sunset, apply
       `-0.8333 - 0.0347 * Math.sqrt(Math.max(0, elevation))` when `elevation > 0` (Note: keep a
       `useElevationDip` option or verify Tehran benchmarks at `elevation = 0` vs `1200`—check
       whether University of Tehran Geophysics publishes sea-level `-0.8333°`! Important: in
       `tehranPrayerEngine.test.mjs`, Tehran `2024-03-20` Sunrise is `06:08` and Sunset is `18:16`
       at `-0.8333°`. Verify before enabling dip by default on `TEHRAN` so we do NOT regress
       official Tehran Geophysics accuracy! Only apply elevation dip when explicitly opted in or
       document why Tehran Geophysics uses standard `-0.8333°`).
     - **Asr shadow factor**: `shadowFactor = asrSchool === HANAFI ? 2.0 : 1.0`.
     - **High-latitude rule** (`ANGLE_BASED` default when `Math.abs(lat) > 48` and `cosH` is out of
       `[-1, 1]`): Instead of silent clamping to `±1`, compute night duration
       (`sunrise_next - sunset`) and apply `angle / 60 * night` (Angle-based), `night / 2` (Middle
       of Night), or `night / 7` (One-Seventh) so summer Fajr/Isha in London/Stockholm/Toronto are
       valid.
     - **Maghrib handling**: If `maghribAngle > 0`, compute
       `timeForAngle(-maghribAngle, dhuhr + 6.5, true)`; if `maghribAngle === 0` (Sunni methods),
       `maghrib = sunset + (maghribOffsetMinutes ?? 0) / 60`.
     - **Isha handling**: Support angle-based (`timeForAngle(-ishaAngle, ...)`) AND interval-based
       (`maghrib + ishaIntervalMinutes / 60` for Umm al-Qura).
     - **Post-midnight & rollover correctness**:
       - Compute `today`, `tomorrow` (for real tomorrow Fajr & Imsak), and when `now` is early
         morning before Fajr, also inspect `yesterday`'s `isha`/`midnight` so:
         - `currentPrayerKey` is `'isha'` between `00:00` and `fajr` (or `null` after Sharia
           midnight / Fajr end as appropriate — define clearly: between Fajr and Sunrise = `fajr`,
           between Sunrise and Dhuhr = `null` (Duha/post-sunrise), between Dhuhr and Asr = `dhuhr`,
           between Asr and Maghrib = `asr`, between Maghrib and Isha = `maghrib`, between Isha and
           Fajr = `isha`).
         - `nextPrayerKey` after today's `isha` points to **tomorrow's real computed `fajr`** (not
           `today.fajr + 24h`).
         - `nextMilestoneKey` accurately tracks across midnight including yesterday's post-midnight
           `midnight` if `nowMs < yesterdayMidnightMs`.
     - **Calendar helpers**:
       - `gregorianToJalali(gy, gm, gd)` and `formatJalaliDate(date, locale, timeZone)`
       - `gregorianToHijri(date)` (Kuwaiti algorithmic fallback so we never hardcode `'1448 AH'`)

4. **`src/utils/prayer/cities.ts`**

   - Export `IRANIAN_CITIES: CityLocation[]` (all 31 provincial capitals from
     `mobile/src/services/prayer/iranianCities.ts`, preserving exact IDs like `'tehran'`,
     `'mashhad'`, `'isfahan'`, `'shahr-e-kord'`, etc., with `timeZone: 'Asia/Tehran'`,
     `countryCode: 'IR'`, `defaultMethod: CalculationMethodId.TEHRAN`).
   - Export `GLOBAL_CITIES: CityLocation[]` (~60–70 major global cities across Middle East, Europe,
     Americas, Asia, Africa, Oceania — Makkah, Madinah, Riyadh, Jeddah, Dubai, Abu Dhabi, Doha,
     Kuwait City, Muscat, Baghdad, Najaf, Karbala, Damascus, Beirut, Amman, Jerusalem, Cairo,
     Alexandria, Casablanca, Tunis, Algiers, Istanbul, Ankara, London, Manchester, Paris, Berlin,
     Munich, Frankfurt, Amsterdam, Brussels, Madrid, Rome, Vienna, Zurich, Stockholm, Oslo,
     Copenhagen, Moscow, Toronto, Montreal, Vancouver, New York, Washington DC, Chicago, Detroit,
     Houston, Los Angeles, San Francisco, Sydney, Melbourne, Auckland, Kuala Lumpur, Jakarta,
     Singapore, Bangkok, Karachi, Lahore, Islamabad, Dhaka, Delhi, Mumbai, Hyderabad, Kabul,
     Tashkent, Baku, Tokyo, Beijing, Johannesburg, Lagos, Nairobi).
   - Export `ALL_CITIES: CityLocation[]` (`[...IRANIAN_CITIES, ...GLOBAL_CITIES]`), `DEFAULT_CITY`
     (`tehran`).
   - Export helpers:
     - `getCityById(id: string): CityLocation | undefined`
     - `inferCityFromTimezone(timeZone?: string): CityLocation` (exact timezone match → regional
       alias map e.g. `Asia/Tehran` → Tehran, `Europe/Berlin` → Berlin, `America/New_York` → New
       York, fallback → Tehran)
     - `findNearestCity(latitude: number, longitude: number): { city: CityLocation; distanceKm: number }`
       (Haversine formula)
     - `searchCities(query: string, preferredLocale?: string): CityLocation[]` (normalizes
       Arabic/Persian `ي`/`ی`, `ك`/`ک`, ZWNJ/spaces, matches `nameEn`, `nameFa`, `nameAr`,
       `nameNative`, `countryNameEn`; prioritizes Iranian cities first when
       `preferredLocale === 'fa'`)

5. **Unit Tests:**
   - `src/utils/prayer/prayerEngine.test.ts`
   - `src/utils/prayer/cities.test.ts`

### Verification & Acceptance Criteria

- Run:
  ```bash
  yarn test src/utils/prayer/
  yarn lint
  ```
- **Must pass:**
  - Exact match with all 5 Tehran Geophysics reference test dates from
    `mobile/src/services/prayer/tehranPrayerEngine.test.mjs` (`2024-03-20`, `2024-06-21`,
    `2024-09-22`, `2024-12-21`, `2026-10-04`).
  - Verified reasonable times for Makkah (`UMM_AL_QURA`), London (`MWL`, summer & winter), New York
    (`ISNA`, across DST change), Stockholm summer (`ANGLE_BASED` high-latitude — no `NaN`, Fajr <
    Sunrise < Dhuhr < Asr < Maghrib < Isha).
  - Verified `currentPrayerKey`, `nextPrayerKey`, `passed`/`current`/`next`/`upcoming` status
    transitions including post-Isha and `00:10` post-midnight rollover.
  - Verified `inferCityFromTimezone`, `findNearestCity`, and Persian/Arabic/English `searchCities`.
  - Zero ESLint/TypeScript errors.

### Prompt to Start Phase 1 (After Clearing Context)

> Read `docs/superpowers/plans/2026-12-20-prayer-times-overhaul.md` and implement **Phase 1:
> Universal Astronomical Prayer Engine & City Catalog** only. Follow all architectural guardrails,
> run the Phase 1 verification commands, update the Progress Tracker in the plan file when done, and
> report results.

---

## Phase 2: Web Redux Persistence, `usePrayerTimes` Hook & `spiritualTime` Refactor

### Goal

Wire the new astronomical prayer engine into Web's persisted state, timezone/GPS location
resolution, minute-aligned live timer, and localized formatting utilities—completely eliminating
hardcoded fake prayer times from `src/utils/spiritualTime.ts`.

### Context Needed (Read These Files First)

- `src/utils/prayer/*` (created in Phase 1)
- `src/utils/spiritualTime.ts` & `src/utils/spiritualTime.test.ts`
- `src/components/HomePage/HomePageHero.tsx` & `src/components/HomePage/HomePageHero.test.tsx`
  (consumers of `isFriday`, `isNightTime`, `getTimeOfDayPeriod`)
- `src/redux/types/SliceName.ts`
- `src/redux/store.ts` (currently `persistConfig.version: 49`)
- `src/redux/migrations.ts` (latest migration is `49`)
- `src/utils/locale.ts` (`toLocalizedNumber`, `isRTLLocale`)

### Files to Create / Modify

1. **`src/redux/types/SliceName.ts`**

   - Add `PRAYER_TIMES = 'prayerTimes'` to `SliceName` enum.

2. **`src/redux/slices/prayerTimes.ts`** (NEW)

   - State interface `PrayerTimesState`:
     - `locationMode: 'auto' | 'city' | 'gps'` (default `'auto'`)
     - `selectedCityId: string | null` (default `null` — resolved via timezone when `'auto'`)
     - `customLocation: { latitude: number; longitude: number; label: string; timeZone: string; countryCode?: string } | null`
       (default `null`)
     - `calculationMethod: CalculationMethodId | 'AUTO'` (default `'AUTO'`)
     - `asrSchool: AsrJuristicSchool` (default `AsrJuristicSchool.STANDARD`)
     - `timeFormat: 'auto' | '12h' | '24h'` (default `'auto'`)
     - `hijriOffsetDays: number` (default `0`, clamped `[-2, 2]`)
   - Actions:
     - `setPrayerCity(cityId: string)` (sets `locationMode = 'city'`, clears `customLocation`)
     - `setPrayerCustomLocation(payload)` (sets `locationMode = 'gps'`)
     - `resetPrayerLocationToAuto()` (sets `locationMode = 'auto'`, clears `selectedCityId` &
       `customLocation`)
     - `setCalculationMethod(method: CalculationMethodId | 'AUTO')`
     - `setAsrSchool(school: AsrJuristicSchool)`
     - `setTimeFormat(format: 'auto' | '12h' | '24h')`
     - `setHijriOffsetDays(offset: number)`
   - Selectors: `selectPrayerTimesState`, `selectSelectedCityId`, etc.
   - Co-located unit tests: `src/redux/slices/prayerTimes.test.ts`.

3. **`src/redux/store.ts` & `src/redux/migrations.ts`**

   - Register `prayerTimes` in `rootReducer` and `persistConfig.whitelist`.
   - Bump `persistConfig.version` from `49` → `50`.
   - Add migration `50` in `src/redux/migrations.ts` preserving existing state cleanly (initializing
     `prayerTimes` safely if absent).

4. **`src/utils/spiritualTime.ts`** (REFACTOR)

   - **Keep backwards-compatible exports** used by `HomePageHero.tsx`: `isFriday`, `isNightTime`,
     `getTimeOfDayPeriod`, `getFormattedHijriDate`, `getDailySpiritualData`, `TimeOfDayPeriod`,
     `PrayerTimeMilestone`, `SpiritualTimeData`.
   - **Remove all hardcoded prayer times** (`05:12`, `12:48`, etc.) and remove hardcoded `'1448 AH'`
     fallback (use `gregorianToHijri` fallback from `src/utils/prayer/prayerEngine.ts`, plus support
     optional `hijriOffsetDays`).
   - Update `getDailySpiritualData(date, locale, options?)` to delegate to
     `computeDayPrayerSchedule` from `src/utils/prayer/prayerEngine.ts` (defaulting to
     `DEFAULT_CITY` if no options passed).
   - Add clean formatting utilities:
     - `formatLocalizedPrayerTime(time24: string, locale: string, timeFormat: 'auto' | '12h' | '24h'): string`
       — uses `Intl.DateTimeFormat` or `toLocalizedNumber` so `fa`/`ar` get native digits and `en`
       respects 12h/24h cleanly.
     - `formatLocalizedCountdownParts(remainingMs: number): { hours: number; minutes: number; isLessThanMinute: boolean }`
       — returns structured numbers so UI formats via `next-translate` keys instead of hardcoded
       English `h`/`m`!
     - `getFormattedSecondaryDate(date: Date, locale: string, timeZone?: string): string` — returns
       Solar Hijri (Jalali/Shamsi) for `fa` (using `fa-IR-u-ca-persian` with `formatJalaliDate`
       fallback) and Gregorian for other locales.

5. **`src/hooks/usePrayerTimes.ts`** (NEW)

   - Combines `useSelector(selectPrayerTimesState)`, `useHasMounted()`, browser timezone detection
     (`Intl.DateTimeFormat().resolvedOptions().timeZone`), and `computeDayPrayerSchedule`.
   - **Performance**: Computes the astronomical day schedule memoized by
     `(dateKeyInTargetTz, latitude, longitude, elevation, timeZone, resolvedMethod, asrSchool)` —
     NOT recomputed on every tick!
   - **Minute-aligned timer**: Schedules a `setTimeout` for
     `(60 - now.getSeconds()) * 1000 - now.getMilliseconds() + 50` ms, updating `now` cleanly at
     every minute rollover (with proper cleanup in `useEffect`).
   - **GPS detection**: Exposes `detectLocation(): Promise<void>`, `isDetectingLocation: boolean`,
     `locationError: 'unsupported' | 'denied' | 'unavailable' | 'timeout' | null`. When
     `navigator.geolocation.getCurrentPosition` succeeds:
     - Uses `findNearestCity(lat, lng)`: if within 35 km, snaps label to that city's localized name
       while keeping exact coordinates; otherwise uses coordinate label or nearest city name
       (`Near <city>`).
     - Uses browser IANA timezone (`Intl.DateTimeFormat().resolvedOptions().timeZone`) and
       dispatches `setPrayerCustomLocation`.
   - Returns:
     - `isReady: boolean`
     - `resolvedCity: CityLocation | null`
     - `locationDisplayName: string` (locale-aware: `nameFa` for `fa`, `nameAr` for `ar`, `nameEn`
       otherwise)
     - `isAutoDetected: boolean`
     - `resolvedMethod: CalculationMethodId`
     - `asrSchool: AsrJuristicSchool`
     - `timeFormat: 'auto' | '12h' | '24h'`
     - `schedule: DayPrayerComputation | null`
     - `hijriDate: string`, `secondaryDate: string`
     - `detectLocation`, `isDetectingLocation`, `locationError`, `clearLocationError`
   - Unit tests: `src/hooks/usePrayerTimes.test.tsx`.

6. **Update `src/utils/spiritualTime.test.ts`**
   - Keep all existing tests for `isFriday`, `isNightTime`, `getTimeOfDayPeriod`.
   - Add tests for `getDailySpiritualData` (different cities/dates produce different accurate
     times), `getFormattedHijriDate` (no hardcoded `1448 AH`), `getFormattedSecondaryDate` (Jalali
     for `fa`, Gregorian for `en`), `formatLocalizedPrayerTime`, and
     `formatLocalizedCountdownParts`.

### Verification & Acceptance Criteria

- Run:
  ```bash
  yarn test src/utils/spiritualTime.test.ts src/redux/slices/prayerTimes.test.ts src/hooks/usePrayerTimes.test.tsx src/components/HomePage/HomePageHero.test.tsx src/components/HomePage/SpiritualPrayerRibbon/SpiritualPrayerRibbon.test.tsx
  yarn lint
  ```
- **Must pass:** All tests green, zero hydration regressions, Redux persist migration tests (if any)
  pass, zero ESLint/TS issues.

### Prompt to Start Phase 2 (After Clearing Context)

> Read `docs/superpowers/plans/2026-12-20-prayer-times-overhaul.md` and implement **Phase 2: Web
> Redux Persistence, `usePrayerTimes` Hook & `spiritualTime` Refactor** only. Inspect Phase 1
> outputs in `src/utils/prayer/`, run all Phase 2 verification commands, update the Progress Tracker
> in the plan file, and report results.

---

## Phase 3: Web UI Overhaul — 5-Arch Sanctuary, City/Method Picker, Sunrise, CLS Skeleton & A11y/i18n

### Goal

Transform the homepage `SpiritualPrayerRibbon` into an accurate, trustworthy, accessible, zero-CLS,
multi-locale experience while preserving and elevating the 5-Arch Islamic Sanctuary visual identity.

### Context Needed (Read These Files First)

- `src/components/HomePage/SpiritualPrayerRibbon/SpiritualPrayerRibbon.tsx`
- `src/components/HomePage/SpiritualPrayerRibbon/PrayerArchCard.tsx`
- `src/components/HomePage/SpiritualPrayerRibbon/SpiritualPrayerRibbon.module.scss`
- `src/components/HomePage/SpiritualPrayerRibbon/SpiritualPrayerRibbon.test.tsx`
- `src/pages/index.tsx`
- `src/components/dls/Modal/Modal.tsx` & `src/components/dls/Skeleton/Skeleton.tsx`
- `src/hooks/usePrayerTimes.ts` (from Phase 2)
- `locales/en/home.json`, `locales/fa/home.json`, `locales/ar/home.json`
- `src/styles/themes/_light.scss`, `_dark.scss`, `_sepia.scss`

### Files to Create / Modify

1. **Translations (`locales/en/home.json`, `locales/fa/home.json`, `locales/ar/home.json`)**

   - **Fix factual citation bug** in `en`, `fa`, `ar`:
     - `prayer-virtue-source-asr`: `"Quran 2:238"` (`"قرآن کریم، سوره بقره، آیه ۲۳۸"` in `fa`,
       `"القرآن الكريم، البقرة: ٢٣٨"` in `ar`) — currently wrongly says `Al-Kafi (Kitab al-Salat)`.
   - **Add localized keys** (English canonical + Persian & Arabic for Quran.ir's primary languages):
     - Countdown formatting: `prayer-countdown-hm` (`"{{hours}}h {{minutes}}m"` /
       `"{{hours}} ساعت و {{minutes}} دقیقه"` / `"{{hours}} س و {{minutes}} د"`),
       `prayer-countdown-h`, `prayer-countdown-m`, `prayer-countdown-less-than-min` (`"< 1m"` /
       `"کمتر از ۱ دقیقه"` / `"أقل من دقيقة"`).
     - Status badges: `prayer-status-now` (`"Now"` / `"اکنون"` / `"الآن"`), `prayer-status-passed`
       (`"Passed"`), `prayer-ends-at` (`"Ends {{time}}"` / `"پایان {{time}}"`).
     - Additional milestones: `prayer-imsak`, `prayer-sunset`, `prayer-midnight`.
     - Location & Settings UI: `prayer-change-location`, `prayer-location-modal-title`,
       `prayer-search-city-placeholder`, `prayer-detect-location`, `prayer-detecting-location`,
       `prayer-location-auto-badge`, `prayer-reset-auto`, `prayer-no-cities-found`,
       `prayer-iran-cities`, `prayer-global-cities`, `prayer-calculation-method`,
       `prayer-asr-school`, `prayer-asr-standard`, `prayer-asr-hanafi`, `prayer-time-format`,
       `prayer-time-format-auto`, `prayer-time-format-12h`, `prayer-time-format-24h`,
       `prayer-more-times` (`"All times"` / `"همه اوقات"`), `prayer-location-error-denied`,
       `prayer-location-error-unavailable`.
     - Calculation method names: `prayer-method-tehran`, `prayer-method-jafari`,
       `prayer-method-mwl`, `prayer-method-isna`, `prayer-method-umm-al-qura`,
       `prayer-method-egypt`, `prayer-method-karachi`, `prayer-method-turkey`.

2. **`src/components/HomePage/SpiritualPrayerRibbon/PrayerLocationModal.tsx` & `.module.scss`**
   (NEW)

   - Built on `@/dls/Modal/Modal` (Radix Dialog, bottom sheet on mobile, full keyboard + focus
     trap + Escape handling).
   - **Location section:**
     - One-click **"Detect my location"** button (with spinner while locating, inline error feedback
       if denied/unavailable) + **"Reset to automatic"** button when a manual city/GPS is active.
     - Search input filtering `searchCities(query, lang)` with clear button.
     - Grouped scrollable city list (Iranian Cities / Global Cities, ordered by relevance to
       locale), showing native/localized name + country + check mark on selected city.
   - **Calculation Settings section** (collapsible or clean segmented tabs inside modal: `City` |
     `Calculation`):
     - Calculation method radio/list (showing short angle summary e.g. `17.7° / 4.5° / 14°`).
     - Asr juristic school segmented control (`Standard / Jafari` vs `Hanafi`).
     - Time format selector (`Auto`, `12h`, `24h`).
   - Strictly uses CSS logical properties and theme CSS variables across Light/Dark/Sepia.

3. **`src/components/HomePage/SpiritualPrayerRibbon/SpiritualPrayerRibbonSkeleton.tsx`** (NEW)

   - Height-matched skeleton mirroring `.headerPlaque` + 5 `.archCardWrapper` placeholders (matching
     exact height & responsive layout) using DLS `Skeleton` so mounting `SpiritualPrayerRibbon`
     causes **zero CLS**.
   - Wire into `src/pages/index.tsx`:
     ```tsx
     const SpiritualPrayerRibbon = dynamic(
       () => import('@/components/HomePage/SpiritualPrayerRibbon/SpiritualPrayerRibbon'),
       { ssr: false, loading: () => <SpiritualPrayerRibbonSkeleton /> },
     );
     ```

4. **`src/components/HomePage/SpiritualPrayerRibbon/SpiritualPrayerRibbon.tsx`** (UPGRADE)

   - Replace `getDailySpiritualData` + manual `setInterval` with `usePrayerTimes()`.
   - Render `SpiritualPrayerRibbonSkeleton` while `!isReady || !schedule` instead of `return null`.
   - **Header Plaque:**
     - Date block: Lunar Hijri + Secondary date (Jalali/Shamsi for `fa`, Gregorian for other
       locales).
     - Center block: Title + **explicit clickable Location & Method button**
       (`📍 Tehran · Univ. of Tehran ▾`), visible on **both desktop and mobile** (do NOT hide
       location on mobile!). Opens `PrayerLocationModal`.
     - Right block: Next prayer countdown with fully localized digits & translated time units
       (`in 2h 15m` / `تا ۲ ساعت و ۱۵ دقیقه دیگر`).
   - **Secondary Astronomical Strip (compact pill bar directly under header or toggleable):**
     - Surfaces **Sunrise (Shuruq)** prominently (alongside a toggleable **"All times"** pill
       revealing **Imsak**, **Sunrise**, **Sunset**, and **Islamic Midnight** cleanly in a compact
       frosted strip — keeping the 5 obligatory arches symmetric while giving full 9-milestone
       accuracy).
   - **Mobile Carousel UX (`<1024px`):**
     - Ref on `.archGrid` + `useEffect` on initial ready to smoothly center the active/next prayer
       arch (`scrollIntoView({ inline: 'center', block: 'nearest' })` guarded for JSDOM).
     - Add subtle indicator dots / quick prayer jump pills on mobile so users clearly see all 5
       prayers and can tap to jump.

5. **`src/components/HomePage/SpiritualPrayerRibbon/PrayerArchCard.tsx` &
   `SpiritualPrayerRibbon.module.scss`** (UPGRADE)

   - **Four visual states:** `passed` (subtly muted opacity ~0.72), `current` (subtle
     emerald/primary active border + `"NOW"` pill), `next` (prominent gold highlight + `"NEXT"`
     pill), `upcoming` (clean default).
   - **Sunrise on Fajr card:** Show subtle `"Sunrise 06:01"` sub-line inside Fajr's footer/meta so
     Fajr's end time is unmistakable even without expanding "All times".
   - **Eliminate duplicate countdown** inside the card footer (countdown lives cleanly in the header
     plaque; card shows its own time, status badge, and description/virtue).
   - **Fix SVG arch distortion:** Replace single stretched `preserveAspectRatio="none"` SVG with
     either a fixed-height/aspect-locked arch frame OR a 3-part CSS/SVG layout (top multi-foil arch
     cap SVG with `preserveAspectRatio="xMidYMin meet"`, solid/bordered middle body, bottom arch cap
     SVG) so opening a virtue quote never stretches or distorts the Islamic curves!
   - **Top emblem polish:** Replace 5x repeated raw `ﷲ` text glyph with clean prayer-specific
     minimal inline SVG icons (dawn crescent, zenith sun, afternoon sun, sunset horizon, starry
     night) — consistent across all OSes/fonts.
   - **Theme tokens & A11y:**
     - Replace hardcoded `rgba(...)`, `#ffffff`, `#070a13`, cyan glows in
       `SpiritualPrayerRibbon.module.scss` with existing tokens from
       `src/styles/themes/_light.scss`, `_dark.scss`, `_sepia.scss`.
     - Raise tiny fonts (`9px–10.5px`) to readable sizes (`≥11.5px–12px`).
     - Ensure `.virtueTrigger` and location selector button meet `min-block-size: 40px` (`44px` on
       mobile).
     - Fix `aria-label` on virtue toggle button so when `showVirtue === true`, `aria-label` matches
       `"Close"` (or simply let the visible button text be the accessible name with
       `aria-expanded={showVirtue}`).
   - Keep components under ~150 lines each (split sub-components cleanly if needed).

6. **Update `src/components/HomePage/SpiritualPrayerRibbon/SpiritualPrayerRibbon.test.tsx`**
   - Wrap tests with Redux Provider (or mock `usePrayerTimes` for focused unit tests + add an
     integration-style test with real Redux store).
   - Assert:
     - City name and calculation method are visibly rendered in the header.
     - Opening the location modal, searching a city (e.g., `London` or `مشهد`), and selecting it
       updates displayed prayer times and city label.
     - Sunrise and expandable "All times" (Imsak/Sunrise/Sunset/Midnight) render properly.
     - `passed`, `current`, and `next` states render correctly.
     - Virtue toggle button has matching accessible name & `aria-expanded` transitions.
     - Loading skeleton renders before mount (no `null` return).

### Verification & Acceptance Criteria

- Run:
  ```bash
  yarn test src/components/HomePage/SpiritualPrayerRibbon/
  yarn lint
  yarn lint:scss
  ```
- **Must pass:** All unit tests green, zero ESLint/Stylelint errors (all logical CSS properties
  valid), zero hardcoded English strings in components.

### Prompt to Start Phase 3 (After Clearing Context)

> Read `docs/superpowers/plans/2026-12-20-prayer-times-overhaul.md` and implement **Phase 3: Web UI
> Overhaul — 5-Arch Sanctuary, City/Method Picker, Sunrise, CLS Skeleton & A11y/i18n** only. Inspect
> `src/hooks/usePrayerTimes.ts` and `src/redux/slices/prayerTimes.ts` from Phase 2, run all Phase 3
> verification commands, update the Progress Tracker in the plan file, and report results.

---

## Phase 4: Mobile Prayer Engine Upgrade, Bug Fixes & Web/Mobile Parity

### Goal

Upgrade `mobile/` to use the same globally accurate Jean Meeus engine and city catalog, fix all 6
mobile prayer bugs (hardcoded `tzOffset = 3.5`, post-midnight rollover, 30s astronomy recomputation,
unused elevation, high-latitude clamping, duplicated storage key), and guarantee mathematical parity
between Web and Mobile.

### Context Needed (Read These Files First)

- `src/utils/prayer/prayerEngine.ts`, `calculationMethods.ts`, `cities.ts`, `types.ts` (canonical
  Web versions from Phase 1)
- `mobile/src/services/prayer/tehranPrayerEngine.ts` & `tehranPrayerEngine.test.mjs`
- `mobile/src/services/prayer/iranianCities.ts`
- `mobile/src/services/prayer/prayerScreenContracts.ts`
- `mobile/src/app/prayers.tsx` & `mobile/src/app/prayers.test.mjs`
- `mobile/src/services/widgets/widgetSyncService.ts` & `widgetSyncService.test.mjs`
- `mobile/src/services/widgets/widgetContracts.ts`
- `mobile/src/components/settings/WidgetSettingsSection.tsx` & `widgetSettings.test.mjs`

### Files to Create / Modify

1. **Mirror/upgrade core engine & cities in `mobile/src/services/prayer/`**

   - Create `mobile/src/services/prayer/prayerEngine.ts`, `calculationMethods.ts`, `cities.ts`
     (matching `src/utils/prayer/` with Node `--test`-compatible `.ts` relative imports per
     `mobile/tsconfig.json`).
   - Refactor `mobile/src/services/prayer/tehranPrayerEngine.ts` to delegate to `prayerEngine.ts`
     while preserving ALL existing exported function signatures (`calculateTehranPrayers`,
     `computeDayPrayerSchedule`, `computeWeeklyPrayerSchedule`, `toPersianDigits`,
     `gregorianToJalali`, `formatPersianDate`, `formatTime`, `PRAYER_NAMES_FA`) for full backwards
     compatibility with widgets and tests.
   - Keep `mobile/src/services/prayer/iranianCities.ts` re-exporting the 31
     `IRANIAN_PROVINCIAL_CAPITALS`, `DEFAULT_CITY`, `getCityById` (while `cities.ts` provides
     `ALL_CITIES`, `GLOBAL_CITIES`, `searchCities`, `findNearestCity`, `inferCityFromTimezone`).

2. **Fix `mobile/src/services/prayer/prayerScreenContracts.ts`**

   - **Post-midnight rollover bug:** Update `getNextPrayerMilestone` to accept optional
     `tomorrowSchedule` and `yesterdaySchedule` (or compute next day / previous day schedule when
     `now` is after last milestone or before yesterday's post-midnight Sharia midnight), eliminating
     the inaccurate `+24h` shift of today's Imsak and properly surfacing yesterday's upcoming Sharia
     midnight between `00:00` and ~`00:30`.
   - Support resolving both Iranian and global cities in `resolveCityOrDefault(cityId)`.
   - Export calculation method metadata in Persian (`CALCULATION_METHOD_LABELS_FA`) and storage key
     `PRAYER_STORAGE_METHOD_KEY`.

3. **Fix `mobile/src/app/prayers.tsx`**

   - Remove duplicate `export const PRAYER_STORAGE_CITY_KEY` — import from
     `@/services/prayer/prayerScreenContracts` (re-export if `prayers.test.mjs` imports it from
     `prayers.tsx`, check first!).
   - Replace hardcoded `3.5` timezone offset with dynamic
     `getTimezoneOffsetHours(currentTime, selectedCity.timeZone)` (and pass `selectedCity.timeZone`
     & selected calculation method to the engine).
   - **Performance fix:** Compute
     `dateKey = getDateIsoInTimezone(currentTime, selectedCity.timeZone)` and memoize
     `todaySchedule`, `tomorrowSchedule`, `yesterdaySchedule` on `dateKey` + city + method instead
     of `currentTime` (stops recomputing astronomy every 30s).
   - Upgrade City Picker modal to support both Iranian provincial capitals (top/default section) and
     Global cities (searchable in Persian & English), plus a calculation method selector pill/row in
     the header or modal so users outside Iran can switch methods cleanly.
   - Update section subtitle dynamically to reflect both the selected city AND the active
     calculation method (e.g., `مبنا: افق شرعی ${cityName} (${methodNameFa})`).

4. **Fix `mobile/src/services/widgets/widgetSyncService.ts` & `WidgetSettingsSection.tsx`**

   - Replace hardcoded `3.5` in `widgetSyncService.ts#L173` with dynamic timezone resolution for the
     resolved city / device timezone (`Intl.DateTimeFormat().resolvedOptions().timeZone` when using
     custom GPS coords outside Iran).
   - Preserve `calculationMethod` in `WidgetSharedData` (`widgetContracts.ts`) cleanly (keep
     `'tehran_geophysics'` default when method is `TEHRAN` so existing iOS/Android native widget
     bridges & tests remain 100% compatible).
   - Support global cities cleanly in `WidgetSettingsSection.tsx`.

5. **Add Parity & Regression Tests**
   - Update/add tests in `mobile/src/services/prayer/tehranPrayerEngine.test.mjs`,
     `mobile/src/app/prayers.test.mjs`, `mobile/src/services/widgets/widgetSyncService.test.mjs`.
   - Add a Vitest parity test `src/utils/prayer/mobileParity.test.ts` that asserts identical prayer
     calculations across multiple dates, cities (Tehran, Mashhad, London, New York), and methods
     between Web's `src/utils/prayer/prayerEngine.ts` and Mobile's
     `mobile/src/services/prayer/prayerEngine.ts`.

### Verification & Acceptance Criteria

- Run:
  ```bash
  cd mobile && yarn test && yarn typecheck
  cd .. && yarn test src/utils/prayer/mobileParity.test.ts
  ```
- **Must pass:** All mobile unit tests (`tehranPrayerEngine`, `prayers`, `widgetSyncService`,
  `widgetSettings`, `withIosWidgets`, `withAndroidWidgets`), mobile TypeScript strict typecheck, and
  Web↔Mobile parity test.

### Prompt to Start Phase 4 (After Clearing Context)

> Read `docs/superpowers/plans/2026-12-20-prayer-times-overhaul.md` and implement **Phase 4: Mobile
> Prayer Engine Upgrade, Bug Fixes & Web/Mobile Parity** only. Inspect `src/utils/prayer/` and all
> files in `mobile/src/services/prayer/`, run all Phase 4 verification commands, update the Progress
> Tracker in the plan file, and report results.

---

## Phase 5: E2E Playwright Verification, Visual/Theme/RTL Audit & Final Quality Gates

### Goal

Verify the complete Prayer Times feature end-to-end in a real browser across themes (Light, Dark,
Sepia), locales/directions (`en` LTR, `fa` RTL, `ar` RTL), viewports (mobile + desktop), and run
every repository quality gate.

### Context Needed (Read These Files First)

- `tests/test-ids.ts`, `tests/POM/home-page.ts` (or existing homepage POM),
  `docs/playwright-test.md`
- `src/components/HomePage/SpiritualPrayerRibbon/SpiritualPrayerRibbon.tsx` &
  `PrayerLocationModal.tsx`
- `tests/e2e-audit/tier2/web-p0/f07-theme-leak-contrast.spec.ts`
- `tests/e2e-audit/tier1/mobile-platform/f16-native-widgets.audit.mjs`

### Tasks

1. **Add stable test IDs** to `tests/test-ids.ts` (if needed) for the location button, location
   modal, city search input, city item, and calculation method selector.
2. **Create Playwright integration test `tests/integration/homepage/prayer-times.spec.ts`**:
   - Loads `/` and asserts the prayer ribbon displays a non-empty city name and calculation method
     (never anonymous times) + all 5 prayer arch cards + Sunrise.
   - Opens the city picker, searches for a city (e.g., `London` or `Mashhad`), selects it, and
     asserts:
     - The displayed city label updates.
     - Prayer times recalculate and differ from the previous city.
     - Selection persists after `page.reload()`.
   - Toggles "All times" (verifies Imsak, Sunrise, Sunset, Midnight) and toggles a card's Virtue
     quote (verifies Quran 2:238 citation on Asr and `aria-expanded`).
   - Checks `/fa` (RTL Persian): asserts Persian digits, Solar Hijri date, localized countdown (no
     English `h`/`m`), and no horizontal page overflow.
   - Asserts zero uncaught console errors or React hydration warnings.
3. **Run full verification suite:**
   - Web unit tests: `yarn test`
   - Web lint + SCSS lint: `yarn lint && yarn lint:scss`
   - Web production build: `yarn build`
   - Mobile tests + typecheck: `cd mobile && yarn test && yarn typecheck`
   - Playwright prayer times test:
     `yarn test:integration tests/integration/homepage/prayer-times.spec.ts`
   - Mobile widget audit (if applicable):
     `node tests/e2e-audit/tier1/mobile-platform/f16-native-widgets.audit.mjs`
4. **Fix any issues discovered during E2E, lint, or build verification.**
5. **Mark all phases `[x] Done`** in the Progress Tracker of this plan file.

### Prompt to Start Phase 5 (After Clearing Context)

> Read `docs/superpowers/plans/2026-12-20-prayer-times-overhaul.md` and implement **Phase 5: E2E
> Playwright Verification, Visual/Theme/RTL Audit & Final Quality Gates** only. Run all verification
> commands, fix any issues found, mark the plan complete, and provide a final summary report.
