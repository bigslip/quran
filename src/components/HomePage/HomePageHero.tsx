import React from 'react';

import HeroCalligraphyHeader from './HeroCalligraphyHeader/HeroCalligraphyHeader';
import HeroQuickRail from './HeroQuickRail/HeroQuickRail';
import styles from './HomePageHero.module.scss';
import LivingAyahCard from './LivingAyahCard/LivingAyahCard';
import SanctuaryCommandBar from './SanctuaryCommandBar';

const HomePageHero: React.FC = (): JSX.Element => {
  return (
    <div className={styles.outerContainer} data-testid="homepage-hero">
      <div className={styles.innerContainer}>
        <HeroCalligraphyHeader />
        <LivingAyahCard className={styles.ayahCard} />
        <div className={styles.discoveryDock}>
          <SanctuaryCommandBar />
          <HeroQuickRail />
        </div>
      </div>
    </div>
  );
};

export default React.memo(HomePageHero);
