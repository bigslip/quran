import React from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';

import styles from './PrayerLocationModal.module.scss';
import PrayerMethodList from './PrayerMethodList';

import { PrayerCalculationMethodPreference, PrayerTimeFormat } from '@/redux/slices/prayerTimes';
import { AsrJuristicSchool, CalculationMethodId } from '@/utils/prayer/types';

interface PrayerCalculationSettingsProps {
  selectedMethod: PrayerCalculationMethodPreference;
  resolvedMethod: CalculationMethodId;
  asrSchool: AsrJuristicSchool;
  timeFormat: PrayerTimeFormat;
  onSelectMethod: (method: PrayerCalculationMethodPreference) => void;
  onSelectAsrSchool: (school: AsrJuristicSchool) => void;
  onSelectTimeFormat: (format: PrayerTimeFormat) => void;
}

const ASR_OPTIONS = [
  { value: AsrJuristicSchool.STANDARD, labelKey: 'prayer-asr-standard' },
  { value: AsrJuristicSchool.HANAFI, labelKey: 'prayer-asr-hanafi' },
];

const TIME_FORMAT_OPTIONS: Array<{ value: PrayerTimeFormat; labelKey: string }> = [
  { value: 'auto', labelKey: 'prayer-time-format-auto' },
  { value: '12h', labelKey: 'prayer-time-format-12h' },
  { value: '24h', labelKey: 'prayer-time-format-24h' },
];

const PrayerCalculationSettings: React.FC<PrayerCalculationSettingsProps> = ({
  selectedMethod,
  resolvedMethod,
  asrSchool,
  timeFormat,
  onSelectMethod,
  onSelectAsrSchool,
  onSelectTimeFormat,
}) => {
  const { t } = useTranslation('home');

  return (
    <div className={styles.settingsPanel}>
      <div className={styles.settingSection}>
        <h4 className={styles.groupHeading}>{t('prayer-calculation-method')}</h4>
        <PrayerMethodList
          selectedMethod={selectedMethod}
          resolvedMethod={resolvedMethod}
          onSelectMethod={onSelectMethod}
        />
      </div>
      <div className={styles.settingSection}>
        <h4 className={styles.groupHeading}>{t('prayer-asr-school')}</h4>
        <div
          className={styles.segmentedControl}
          role="radiogroup"
          aria-label={t('prayer-asr-school')}
        >
          {ASR_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={asrSchool === option.value}
              className={classNames(styles.segmentButton, {
                [styles.segmentButtonActive]: asrSchool === option.value,
              })}
              onClick={() => onSelectAsrSchool(option.value)}
            >
              {t(option.labelKey)}
            </button>
          ))}
        </div>
      </div>
      <div className={styles.settingSection}>
        <h4 className={styles.groupHeading}>{t('prayer-time-format')}</h4>
        <div
          className={styles.segmentedControl}
          role="radiogroup"
          aria-label={t('prayer-time-format')}
        >
          {TIME_FORMAT_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={timeFormat === option.value}
              className={classNames(styles.segmentButton, {
                [styles.segmentButtonActive]: timeFormat === option.value,
              })}
              onClick={() => onSelectTimeFormat(option.value)}
            >
              {t(option.labelKey)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default React.memo(PrayerCalculationSettings);
