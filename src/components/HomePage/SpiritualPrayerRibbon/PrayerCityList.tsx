import React, { useMemo, useState } from 'react';

import useTranslation from 'next-translate/useTranslation';

import PrayerCityGroup from './PrayerCityGroup';
import styles from './PrayerLocationModal.module.scss';

import { PrayerLocationError } from '@/hooks/usePrayerLocationDetection';
import { searchCities } from '@/utils/prayer/cities';

interface PrayerCityListProps {
  selectedCityId: string | null;
  isAutoDetected: boolean;
  isDetectingLocation: boolean;
  locationError: PrayerLocationError | null;
  onSelectCity: (cityId: string) => void;
  onDetectLocation: () => Promise<void>;
  onResetAuto: () => void;
}

const PrayerCityList: React.FC<PrayerCityListProps> = ({
  selectedCityId,
  isAutoDetected,
  isDetectingLocation,
  locationError,
  onSelectCity,
  onDetectLocation,
  onResetAuto,
}) => {
  const { t, lang } = useTranslation('home');
  const [query, setQuery] = useState('');
  const groups = useMemo(() => {
    const matches = searchCities(query, lang);
    const iranian = matches.filter((city) => city.isIranianCapital);
    const global = matches.filter((city) => !city.isIranianCapital);
    return lang.startsWith('fa')
      ? [
          { key: 'iran', title: t('prayer-iran-cities'), cities: iranian },
          { key: 'global', title: t('prayer-global-cities'), cities: global },
        ]
      : [
          { key: 'global', title: t('prayer-global-cities'), cities: global },
          { key: 'iran', title: t('prayer-iran-cities'), cities: iranian },
        ];
  }, [query, lang, t]);
  const hasMatches = groups.some((group) => group.cities.length > 0);
  const errorKey =
    locationError === 'denied'
      ? 'prayer-location-error-denied'
      : 'prayer-location-error-unavailable';

  return (
    <div className={styles.cityPanel}>
      <div className={styles.locationActions}>
        <button
          type="button"
          className={styles.detectButton}
          onClick={onDetectLocation}
          disabled={isDetectingLocation}
          data-testid="prayer-detect-location-btn"
        >
          {isDetectingLocation ? t('prayer-detecting-location') : t('prayer-detect-location')}
        </button>
        {!isAutoDetected && (
          <button
            type="button"
            className={styles.resetButton}
            onClick={onResetAuto}
            data-testid="prayer-reset-auto-btn"
          >
            {t('prayer-reset-auto')}
          </button>
        )}
      </div>
      {locationError && (
        <p className={styles.errorAlert} role="alert" data-testid="prayer-location-error">
          {t(errorKey)}
        </p>
      )}
      <div className={styles.searchWrapper}>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('prayer-search-city-placeholder')}
          aria-label={t('prayer-search-city-placeholder')}
          className={styles.searchInput}
          data-testid="prayer-city-search"
        />
        {query && (
          <button
            type="button"
            className={styles.clearSearchButton}
            onClick={() => setQuery('')}
            aria-label={t('prayer-clear-search')}
          >
            ×
          </button>
        )}
      </div>
      <div className={styles.cityScrollArea}>
        {hasMatches ? (
          groups.map((group) => (
            <PrayerCityGroup
              key={group.key}
              title={group.title}
              cities={group.cities}
              selectedCityId={selectedCityId}
              lang={lang}
              onSelectCity={onSelectCity}
            />
          ))
        ) : (
          <p className={styles.emptyState}>{t('prayer-no-cities-found')}</p>
        )}
      </div>
    </div>
  );
};

export default React.memo(PrayerCityList);
