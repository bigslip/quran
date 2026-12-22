import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import useTranslation from 'next-translate/useTranslation';

import PrayerArchCard from './PrayerArchCard';
import PrayerHeaderPlaque from './PrayerHeaderPlaque';
import PrayerLocationModal from './PrayerLocationModal';
import PrayerMobileNav from './PrayerMobileNav';
import { buildPrayerArchItems, buildSecondaryMilestones } from './prayerRibbonHelpers';
import PrayerSecondaryStrip from './PrayerSecondaryStrip';
import styles from './SpiritualPrayerRibbon.module.scss';
import SpiritualPrayerRibbonSkeleton from './SpiritualPrayerRibbonSkeleton';

import usePrayerTimes from '@/hooks/usePrayerTimes';
import { ObligatoryPrayerKey } from '@/utils/prayer/types';

const scrollCardIntoCenter = (
  container: HTMLDivElement | null,
  element: HTMLDivElement | null,
): void => {
  if (!container || !element || container.scrollWidth <= container.clientWidth) {
    return;
  }
  const containerRect = container.getBoundingClientRect();
  const elementRect = element.getBoundingClientRect();
  const delta =
    elementRect.left - containerRect.left - (containerRect.width - elementRect.width) / 2;
  if (typeof container.scrollBy === 'function') {
    container.scrollBy({ left: delta, behavior: 'smooth' });
  }
};

const SpiritualPrayerRibbon: React.FC = () => {
  const { t, lang } = useTranslation('home');
  const prayerTimes = usePrayerTimes();
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const archGridRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Partial<Record<ObligatoryPrayerKey, HTMLDivElement | null>>>({});
  const hasAutoCenteredRef = useRef(false);
  const {
    isReady,
    schedule,
    timeFormat,
    detectLocation: handleDetectLocation,
    clearLocationError: handleClearLocationError,
  } = prayerTimes;

  const prayers = useMemo(
    () => (schedule ? buildPrayerArchItems(schedule, lang, timeFormat) : []),
    [schedule, lang, timeFormat],
  );
  const secondaryMilestones = useMemo(
    () => (schedule ? buildSecondaryMilestones(schedule, lang, timeFormat) : []),
    [schedule, lang, timeFormat],
  );

  useEffect(() => {
    if (!isReady || !schedule || hasAutoCenteredRef.current) {
      return;
    }
    hasAutoCenteredRef.current = true;
    const focusKey = schedule.currentPrayerKey ?? schedule.nextPrayerKey;
    scrollCardIntoCenter(archGridRef.current, cardRefs.current[focusKey] ?? null);
  }, [isReady, schedule]);

  const handleOpenModal = useCallback(() => setIsLocationModalOpen(true), []);
  const handleCloseModal = useCallback(() => setIsLocationModalOpen(false), []);
  const handleSelectPrayer = useCallback(
    (prayerId: ObligatoryPrayerKey) =>
      scrollCardIntoCenter(archGridRef.current, cardRefs.current[prayerId] ?? null),
    [],
  );

  if (!isReady || !schedule) {
    return <SpiritualPrayerRibbonSkeleton />;
  }

  return (
    <section
      className={styles.ribbonContainer}
      aria-label={t('daily-spiritual-sanctuary')}
      data-testid="spiritual-prayer-ribbon"
    >
      <PrayerHeaderPlaque
        hijriDate={prayerTimes.hijriDate}
        secondaryDate={prayerTimes.secondaryDate}
        locationDisplayName={prayerTimes.locationDisplayName}
        resolvedMethod={prayerTimes.resolvedMethod}
        nextPrayerKey={schedule.nextPrayerKey}
        nextPrayerRemainingMs={schedule.nextPrayerRemainingMs}
        onOpenLocationModal={handleOpenModal}
      />
      <PrayerSecondaryStrip milestones={secondaryMilestones} />
      <div ref={archGridRef} className={styles.archGrid} role="list">
        {prayers.map((prayer, index) => (
          <PrayerArchCard
            key={prayer.id}
            prayer={prayer}
            isStaggered={index % 2 === 1}
            cardRef={(el) => {
              cardRefs.current[prayer.id] = el;
            }}
          />
        ))}
      </div>
      <PrayerMobileNav prayers={prayers} onSelectPrayer={handleSelectPrayer} />
      <PrayerLocationModal
        isOpen={isLocationModalOpen}
        onClose={handleCloseModal}
        selectedCityId={prayerTimes.resolvedCity?.id ?? null}
        isAutoDetected={prayerTimes.isAutoDetected}
        resolvedMethod={prayerTimes.resolvedMethod}
        asrSchool={prayerTimes.asrSchool}
        timeFormat={prayerTimes.timeFormat}
        isDetectingLocation={prayerTimes.isDetectingLocation}
        locationError={prayerTimes.locationError}
        onDetectLocation={handleDetectLocation}
        onClearLocationError={handleClearLocationError}
      />
    </section>
  );
};

export default React.memo(SpiritualPrayerRibbon);
