import React from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';

import styles from './FooterColophon.module.scss';

import AlQuranCalligraphy from '@/components/HomePage/HeroCalligraphyHeader/AlQuranCalligraphy';
import OrnamentalDivider from '@/components/HomePage/HeroCalligraphyHeader/OrnamentalDivider';

export interface FooterColophonProps {
  className?: string;
}

const FooterColophon = ({ className }: FooterColophonProps): React.ReactElement => {
  const { t } = useTranslation('common');

  return (
    <div className={classNames(styles.colophon, className)}>
      <div className={styles.calligraphyWrap}>
        <AlQuranCalligraphy className={styles.calligraphy} />
      </div>
      <p className={styles.brandLockup} translate="no">
        {
          // Brand name should remain untranslated across locales
          // eslint-disable-next-line i18next/no-literal-string
          'Quran.ir'
        }
      </p>
      <p className={styles.eyebrow}>
        {t('footer.sanctuary-eyebrow', null, {
          default: 'A Quiet Sanctuary for the Holy Quran',
        })}
      </p>
      <p className={styles.statement}>
        {t('footer.sanctuary-statement', null, {
          default:
            'Read, listen, and reflect upon the timeless guidance of the Quran—crafted with clarity, reverence, and care for every reader.',
        })}
      </p>
      <OrnamentalDivider className={styles.divider} />
    </div>
  );
};

export default FooterColophon;
