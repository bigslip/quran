import React from 'react';

import Trans from 'next-translate/Trans';
import useTranslation from 'next-translate/useTranslation';
import { useSelector } from 'react-redux';

import styles from './PlayerControls.module.scss';

import { selectIsTooltipContentEnabled } from '@/redux/slices/QuranReader/readingPreferences';
import { WordByWordType } from '@/types/QuranReader';

interface ExperienceHelpTextProps {
  showTooltipFor?: WordByWordType[];
}

const ExperienceHelpText: React.FC<ExperienceHelpTextProps> = ({ showTooltipFor }) => {
  const { t } = useTranslation('common');
  const isTooltipContentEnabled = useSelector(selectIsTooltipContentEnabled);

  return (
    <div className={styles.experienceTip}>
      {isTooltipContentEnabled && showTooltipFor && showTooltipFor.length > 0 && (
        <p className={styles.tooltipTypes}>
          {`${t('audio.displaying')}: `}
          {showTooltipFor.map((tooltipTextType, index) => (
            <span key={tooltipTextType}>
              {t(tooltipTextType)}
              {index === 0 && showTooltipFor.length > 1 ? ' • ' : ''}
            </span>
          ))}
        </p>
      )}
      <div>
        <Trans
          i18nKey={
            isTooltipContentEnabled ? 'common:audio.exp-tip' : 'common:audio.exp-tip-no-select'
          }
          components={{
            span: <span key={0} />,
            br: <br key={1} />,
            boldSpan: <span key={2} className={styles.experienceBold} />,
          }}
        />
      </div>
    </div>
  );
};

export default ExperienceHelpText;
