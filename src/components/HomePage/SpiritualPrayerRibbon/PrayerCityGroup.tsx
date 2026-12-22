import React from 'react';

import classNames from 'classnames';

import styles from './PrayerLocationModal.module.scss';

import { getLocalizedCityName } from '@/utils/prayer/locationResolver';
import { CityLocation } from '@/utils/prayer/types';

interface PrayerCityGroupProps {
  title: string;
  cities: CityLocation[];
  selectedCityId: string | null;
  lang: string;
  onSelectCity: (cityId: string) => void;
}

const PrayerCityGroup: React.FC<PrayerCityGroupProps> = ({
  title,
  cities,
  selectedCityId,
  lang,
  onSelectCity,
}) => {
  if (cities.length === 0) {
    return null;
  }
  return (
    <div className={styles.cityGroup}>
      <h4 className={styles.groupHeading}>{title}</h4>
      <div className={styles.cityItems}>
        {cities.map((city) => {
          const isSelected = city.id === selectedCityId;
          return (
            <button
              key={city.id}
              type="button"
              className={classNames(styles.cityItem, { [styles.cityItemSelected]: isSelected })}
              onClick={() => onSelectCity(city.id)}
              aria-pressed={isSelected}
              data-testid={`prayer-city-option-${city.id}`}
            >
              <span className={styles.cityMeta}>
                <span className={styles.cityName}>{getLocalizedCityName(city, lang)}</span>
                <span className={styles.cityCountry}>{city.countryNameEn}</span>
              </span>
              {isSelected && (
                <svg
                  className={styles.checkIcon}
                  viewBox="0 0 20 20"
                  width="18"
                  height="18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  aria-hidden="true"
                >
                  <path d="M4.5 10.5l3.5 3.5 7.5-8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default React.memo(PrayerCityGroup);
