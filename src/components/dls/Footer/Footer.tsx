import React from 'react';

import classNames from 'classnames';
import { useRouter } from 'next/router';

import styles from './Footer.module.scss';
import FooterColophon from './FooterColophon';
import FooterLanguageSelector from './FooterLanguageSelector';
import FooterLegalBar from './FooterLegalBar';
import FooterThemeSwitcher from './FooterThemeSwitcher';

import ShamsaRosette from '@/components/HomePage/IlluminatedBackdrop/ShamsaRosette';

export interface FooterProps {
  className?: string;
}

const Footer = ({ className }: FooterProps): React.ReactElement | null => {
  const router = useRouter();

  // Don't render the footer on login pages
  if (router.pathname.includes('/login')) {
    return null;
  }

  return (
    <footer className={classNames(styles.footer, className)}>
      <div className={styles.backdropLayer} aria-hidden="true">
        <div className={styles.topRule} />
        <div className={styles.shamsaFrame}>
          <ShamsaRosette className={styles.shamsaRosette} />
        </div>
      </div>

      <div className={styles.inner}>
        <FooterColophon />

        <div className={styles.controlsDock}>
          <div className={styles.controlSlot} data-testid="theme-switcher">
            <FooterThemeSwitcher />
          </div>
          <div className={styles.controlSlot} data-testid="language-selector">
            <FooterLanguageSelector />
          </div>
        </div>

        <div className={styles.legalDivider} aria-hidden="true" />
        <FooterLegalBar />
      </div>

      <div className={styles.emptySpacePlaceholder} aria-hidden="true" />
    </footer>
  );
};

export default Footer;
