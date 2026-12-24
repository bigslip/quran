import React, { useMemo } from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';

import styles from './FooterLegalBar.module.scss';

import Link from '@/dls/Link/Link';
import { toLocalizedDate } from '@/utils/locale';
import { ROUTES } from '@/utils/navigation';

export interface FooterLegalBarProps {
  className?: string;
}

const FooterLegalBar = ({ className }: FooterLegalBarProps): React.ReactElement => {
  const { t, lang } = useTranslation('common');

  const localizedCurrentYear = useMemo(
    () =>
      toLocalizedDate(new Date(), lang, {
        year: 'numeric',
        calendar: 'gregory',
        timeZone: 'UTC',
      }),
    [lang],
  );

  const legalLinks = useMemo(
    () => [
      {
        href: ROUTES.SITEMAP,
        label: t('sitemap', null, { default: 'Sitemap' }),
      },
      {
        href: ROUTES.PRIVACY,
        label: t('privacy', null, { default: 'Privacy' }),
      },
      {
        href: ROUTES.TERMS,
        label: t('terms-and-conditions', null, { default: 'Terms and Conditions' }),
      },
    ],
    [t],
  );

  return (
    <div className={classNames(styles.legalBar, className)}>
      <nav
        className={styles.nav}
        aria-label={t('footer.legal-nav-label', null, { default: 'Legal and site links' })}
      >
        {legalLinks.map((item, index) => (
          <React.Fragment key={item.href}>
            {index > 0 && <span className={styles.diamond} aria-hidden="true" />}
            <Link href={item.href} className={styles.link} shouldPrefetch={false} isNewTab>
              {item.label}
            </Link>
          </React.Fragment>
        ))}
      </nav>
      <p className={styles.copyright}>
        <span translate="no" suppressHydrationWarning>
          {
            // Keep © Year Quran.ir brand attribution untranslated
            // eslint-disable-next-line i18next/no-literal-string
            `© ${localizedCurrentYear} Quran.ir`
          }
        </span>
        <span className={styles.copyrightSeparator} aria-hidden="true">
          {
            // Decorative middot separator
            // eslint-disable-next-line i18next/no-literal-string
            '·'
          }
        </span>
        <span>{t('footer.rights', null, { default: 'All Rights Reserved' })}</span>
      </p>
    </div>
  );
};

export default FooterLegalBar;
