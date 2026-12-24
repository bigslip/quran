import React from 'react';

import classNames from 'classnames';
import { NextPage, GetStaticProps } from 'next';
import dynamic from 'next/dynamic';
import useTranslation from 'next-translate/useTranslation';
import { useSelector } from 'react-redux';

import styles from './index.module.scss';

import ChapterAndJuzListWrapper from '@/components/chapters/ChapterAndJuzList';
import ExploreTopicsSection from '@/components/HomePage/ExploreTopicsSection';
import OrnamentalDivider from '@/components/HomePage/HeroCalligraphyHeader/OrnamentalDivider';
import HomePageHero from '@/components/HomePage/HomePageHero';
import IlluminatedBackdrop from '@/components/HomePage/IlluminatedBackdrop/IlluminatedBackdrop';
import SpiritualPrayerRibbonSkeleton from '@/components/HomePage/SpiritualPrayerRibbon/SpiritualPrayerRibbonSkeleton';
import NextSeoWrapper from '@/components/NextSeoWrapper';
import { PrayerTimesProvider } from '@/contexts/PrayerTimesContext';
import { selectIsHomepageBannerVisible } from '@/redux/slices/fundraisingBanner';
import { getAllChaptersData } from '@/utils/chapter';
import { getLanguageAlternates } from '@/utils/locale';
import { getCanonicalUrl } from '@/utils/navigation';
import { ChaptersResponse } from 'types/ApiResponses';
import ChaptersData from 'types/ChaptersData';

const ReadingSection = dynamic(() => import('@/components/HomePage/ReadingSection'), {
  ssr: false,
});

const SpiritualPrayerRibbon = dynamic(
  () => import('@/components/HomePage/SpiritualPrayerRibbon/SpiritualPrayerRibbon'),
  {
    ssr: false,
    loading: () => <SpiritualPrayerRibbonSkeleton />,
  },
);

const HomepageFundraisingBanner = dynamic(
  () => import('@/components/Fundraising/HomepageFundraisingBanner'),
  { ssr: false },
);

type IndexProps = {
  chaptersResponse: ChaptersResponse;
  chaptersData: ChaptersData;
};

const Index: NextPage<IndexProps> = ({ chaptersResponse: { chapters } }): JSX.Element => {
  const { t, lang } = useTranslation('home');
  const isBannerVisible = useSelector(selectIsHomepageBannerVisible);

  return (
    <>
      <NextSeoWrapper
        title={t('home:noble-quran')}
        url={getCanonicalUrl(lang, '')}
        languageAlternates={getLanguageAlternates('')}
      />
      <main className={styles.pageContainer}>
        <div className={styles.flow}>
          <IlluminatedBackdrop className={styles.sanctuaryHeroStage}>
            <PrayerTimesProvider>
              <HomePageHero />
              <SpiritualPrayerRibbon />
            </PrayerTimesProvider>
          </IlluminatedBackdrop>
          <div className={styles.bodyContainer}>
            <div className={classNames(styles.flowItem, styles.homepageRibbon)}>
              <ReadingSection />
            </div>
            {isBannerVisible ? (
              <div className={classNames(styles.flowItem, styles.bannerSlot)}>
                <HomepageFundraisingBanner />
              </div>
            ) : null}
            <div
              id="chapter-and-juz-list"
              className={classNames(styles.flowItem, styles.codexSlot)}
            >
              <ChapterAndJuzListWrapper chapters={chapters} />
            </div>
            <div className={classNames(styles.flowItem, styles.dividerSlot)} aria-hidden="true">
              <span className={styles.dividerRule} />
              <OrnamentalDivider className={styles.guidesDivider} />
              <span className={styles.dividerRule} />
            </div>
            <div className={classNames(styles.flowItem, styles.guidesSlot)}>
              <ExploreTopicsSection />
            </div>
          </div>
        </div>
      </main>
    </>
  );
};

export const getStaticProps: GetStaticProps = async ({ locale }) => {
  const allChaptersData = await getAllChaptersData(locale);

  return {
    props: {
      chaptersData: allChaptersData,
      chaptersResponse: {
        chapters: Object.keys(allChaptersData).map((chapterId) => {
          const chapterData = allChaptersData[chapterId];
          return { ...chapterData, id: Number(chapterId) };
        }),
      },
    },
  };
};

export default Index;
