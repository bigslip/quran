import React from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';

import styles from './PrayerLocationModal.module.scss';
import { formatMethodAngleSummary, METHOD_TRANSLATION_KEY } from './prayerRibbonHelpers';

import { PrayerCalculationMethodPreference } from '@/redux/slices/prayerTimes';
import { CALCULATION_METHODS } from '@/utils/prayer/calculationMethods';
import { CalculationMethodId } from '@/utils/prayer/types';

interface PrayerMethodListProps {
  selectedMethod: PrayerCalculationMethodPreference;
  resolvedMethod: CalculationMethodId;
  onSelectMethod: (method: PrayerCalculationMethodPreference) => void;
}

const METHOD_LIST = Object.values(CALCULATION_METHODS);

const PrayerMethodList: React.FC<PrayerMethodListProps> = ({
  selectedMethod,
  resolvedMethod,
  onSelectMethod,
}) => {
  const { t, lang } = useTranslation('home');
  const isAutoSelected = selectedMethod === 'AUTO';

  return (
    <div
      className={styles.methodList}
      role="radiogroup"
      aria-label={t('prayer-calculation-method')}
    >
      <button
        type="button"
        role="radio"
        aria-checked={isAutoSelected}
        className={classNames(styles.methodItem, { [styles.methodItemSelected]: isAutoSelected })}
        onClick={() => onSelectMethod('AUTO')}
        data-testid="prayer-method-option-AUTO"
      >
        <span className={styles.methodTitle}>{t('prayer-method-auto')}</span>
        <span className={styles.methodMeta}>{t(METHOD_TRANSLATION_KEY[resolvedMethod])}</span>
      </button>
      {METHOD_LIST.map((method) => {
        const isChecked = selectedMethod === method.id;
        return (
          <button
            key={method.id}
            type="button"
            role="radio"
            aria-checked={isChecked}
            className={classNames(styles.methodItem, { [styles.methodItemSelected]: isChecked })}
            onClick={() => onSelectMethod(method.id)}
            data-testid={`prayer-method-option-${method.id}`}
          >
            <span className={styles.methodTitle}>{t(METHOD_TRANSLATION_KEY[method.id])}</span>
            <span className={styles.methodMeta}>{formatMethodAngleSummary(method, lang, t)}</span>
          </button>
        );
      })}
    </div>
  );
};

export default React.memo(PrayerMethodList);
