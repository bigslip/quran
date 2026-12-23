import React, { useCallback, useEffect, useMemo, useRef } from 'react';

import useTranslation from 'next-translate/useTranslation';

import PrayerArchCard from './PrayerArchCard';
import PrayerMobileNav from './PrayerMobileNav';
import { PrayerArchData, SecondaryMilestoneItem } from './prayerRibbonHelpers';
import styles from './SpiritualPrayerRibbon.module.scss';

import { ObligatoryPrayerKey } from '@/utils/prayer/types';

export interface PrayerSanctuaryPanelProps {
  panelId: string;
  hijriDate: string;
  secondaryDate: string;
  prayers: PrayerArchData[];
  secondaryMilestones: SecondaryMilestoneItem[];
  focusPrayerKey: ObligatoryPrayerKey;
}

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
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    container.scrollBy({ left: delta, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }
};

const PrayerSanctuaryPanel: React.FC<PrayerSanctuaryPanelProps> = ({
  panelId,
  hijriDate,
  secondaryDate,
  prayers,
  secondaryMilestones,
  focusPrayerKey,
}): JSX.Element => {
  const { t } = useTranslation('home');
  const archGridRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Partial<Record<ObligatoryPrayerKey, HTMLDivElement | null>>>({});
  const sunriseItem = secondaryMilestones.find((item) => item.key === 'sunrise');

  useEffect(() => {
    scrollCardIntoCenter(archGridRef.current, cardRefs.current[focusPrayerKey] ?? null);
  }, [focusPrayerKey]);

  const cardRefSetters = useMemo(() => {
    const setters: Partial<Record<ObligatoryPrayerKey, (el: HTMLDivElement | null) => void>> = {};
    prayers.forEach((prayer) => {
      setters[prayer.id] = (el: HTMLDivElement | null) => {
        cardRefs.current[prayer.id] = el;
      };
    });
    return setters;
  }, [prayers]);

  const handleSelectPrayer = useCallback(
    (prayerId: ObligatoryPrayerKey) =>
      scrollCardIntoCenter(archGridRef.current, cardRefs.current[prayerId] ?? null),
    [],
  );

  return (
    <div
      id={panelId}
      className={styles.sanctuaryPanel}
      role="region"
      aria-label={t('prayer-more-times')}
      data-testid="prayer-all-times-panel"
    >
      <div className={styles.panelMetaRow}>
        <div className={styles.dateBlock}>
          <span className={styles.crescentIcon} aria-hidden="true">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor">
              <path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10Z" />
            </svg>
          </span>
          <div className={styles.dateDetails}>
            <span className={styles.hijriDate} data-testid="prayer-hijri-date">
              {hijriDate}
            </span>
            <span className={styles.gregorianDate} data-testid="prayer-secondary-date">
              {secondaryDate}
            </span>
          </div>
        </div>

        {sunriseItem && (
          <div className={styles.sunriseSummary} data-testid="prayer-sunrise-pill">
            <span className={styles.sunriseSummaryLabel}>{t('prayer-sunrise')}</span>
            <span className={styles.sunriseSummaryTime}>{sunriseItem.time}</span>
          </div>
        )}
      </div>

      <div className={styles.milestonesGrid}>
        {secondaryMilestones.map((item) => (
          <div
            key={item.key}
            className={styles.secondaryTimeChip}
            data-testid={`milestone-${item.key}`}
          >
            <span className={styles.secondaryTimeLabel}>{t(item.translationKey)}</span>
            <span className={styles.secondaryTimeValue}>{item.time}</span>
          </div>
        ))}
      </div>

      <div ref={archGridRef} className={styles.archGrid} role="list">
        {prayers.map((prayer, index) => (
          <PrayerArchCard
            key={prayer.id}
            prayer={prayer}
            isStaggered={index % 2 === 1}
            cardRef={cardRefSetters[prayer.id]}
          />
        ))}
      </div>

      <PrayerMobileNav prayers={prayers} onSelectPrayer={handleSelectPrayer} />
    </div>
  );
};

export default React.memo(PrayerSanctuaryPanel);
