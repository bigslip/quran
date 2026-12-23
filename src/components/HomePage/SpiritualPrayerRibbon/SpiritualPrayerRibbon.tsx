import React, { useCallback, useId, useMemo, useState } from 'react';

import useTranslation from 'next-translate/useTranslation';

import PrayerHorizonBar from './PrayerHorizonBar';
import PrayerLocationModal from './PrayerLocationModal';
import { buildPrayerArchItems, buildSecondaryMilestones } from './prayerRibbonHelpers';
import PrayerSanctuaryPanel from './PrayerSanctuaryPanel';
import styles from './SpiritualPrayerRibbon.module.scss';
import SpiritualPrayerRibbonSkeleton from './SpiritualPrayerRibbonSkeleton';

import { useSharedPrayerTimes } from '@/contexts/PrayerTimesContext';

const SpiritualPrayerRibbon: React.FC = (): JSX.Element => {
  const { t, lang } = useTranslation('home');
  const panelId = useId();
  const prayerTimes = useSharedPrayerTimes();
  const [isExpanded, setIsExpanded] = useState(false);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);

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

  const handleOpenModal = useCallback(() => setIsLocationModalOpen(true), []);
  const handleCloseModal = useCallback(() => setIsLocationModalOpen(false), []);
  const handleToggleExpanded = useCallback(() => setIsExpanded((prev) => !prev), []);

  if (!isReady || !schedule) {
    return <SpiritualPrayerRibbonSkeleton />;
  }

  const focusPrayerKey = schedule.currentPrayerKey ?? schedule.nextPrayerKey;

  return (
    <section
      className={styles.ribbonContainer}
      aria-label={t('daily-spiritual-sanctuary')}
      data-testid="spiritual-prayer-ribbon"
    >
      <PrayerHorizonBar
        locationDisplayName={prayerTimes.locationDisplayName}
        resolvedMethod={prayerTimes.resolvedMethod}
        prayers={prayers}
        nextPrayerKey={schedule.nextPrayerKey}
        nextPrayerRemainingMs={schedule.nextPrayerRemainingMs}
        isExpanded={isExpanded}
        panelId={panelId}
        onOpenLocationModal={handleOpenModal}
        onToggleExpanded={handleToggleExpanded}
      />

      {isExpanded && (
        <PrayerSanctuaryPanel
          panelId={panelId}
          hijriDate={prayerTimes.hijriDate}
          secondaryDate={prayerTimes.secondaryDate}
          prayers={prayers}
          secondaryMilestones={secondaryMilestones}
          focusPrayerKey={focusPrayerKey}
        />
      )}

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
