import React from 'react';

import useTranslation from 'next-translate/useTranslation';

import AnnouncementPill from './AnnouncementPill';
import styles from './ReadingSection.module.scss';
import SpiritualHabitWidget from './SpiritualHabitWidget';

import useGetStreakWithMetadata from '@/hooks/auth/useGetStreakWithMetadata';

const ReadingSection: React.FC = (): JSX.Element | null => {
  const { t } = useTranslation('home');
  const { goal, streak, currentActivityDay } = useGetStreakWithMetadata({
    showDayName: true,
  });

  const hasStreak = typeof streak === 'number' && streak > 0;
  const hasGoal = Boolean(goal);

  if (!hasStreak && !hasGoal) {
    return null;
  }

  return (
    <section
      className={styles.ribbonWrapper}
      aria-label={t('reading-ribbon', null, { default: 'Reading ribbon' })}
      data-testid="reading-ribbon-section"
    >
      <div className={styles.sanctuaryRibbon}>
        <SpiritualHabitWidget streak={streak} goal={goal} currentActivityDay={currentActivityDay} />
        <div className={styles.actionsGroup}>
          <AnnouncementPill />
        </div>
      </div>
    </section>
  );
};

export default React.memo(ReadingSection);
