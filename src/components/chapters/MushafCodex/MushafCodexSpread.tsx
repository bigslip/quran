import React from 'react';

import JuzJumpStrip from './JuzJumpStrip';
import ManuscriptFrame from './ManuscriptFrame';
import MushafCodexCard from './MushafCodexCard';
import MushafCodexRow from './MushafCodexRow';
import styles from './MushafCodexSpread.module.scss';
import { CodexLayoutMode } from './types';

import Chapter from 'types/Chapter';

export interface MushafCodexSpreadProps {
  chapters: Chapter[];
  layoutMode?: CodexLayoutMode;
  // eslint-disable-next-line react/boolean-prop-naming
  showJuzJump?: boolean;
  mostVisitedChapters?: Record<number, boolean>;
  getOrderNumber?: (chapter: Chapter) => number;
  onChapterClick?: (chapterId: string | number) => void;
}

const DEFAULT_MOST_VISITED: Record<number, boolean> = {};

const getChapterRange = (
  chapters: Chapter[],
  getOrderNumber?: (chapter: Chapter) => number,
): { firstNumber: number; lastNumber: number } => {
  if (chapters.length === 0) {
    return { firstNumber: 0, lastNumber: 0 };
  }
  const firstChapter = chapters[0];
  const lastChapter = chapters[chapters.length - 1];
  const firstNumber = getOrderNumber ? getOrderNumber(firstChapter) : Number(firstChapter.id);
  const lastNumber = getOrderNumber ? getOrderNumber(lastChapter) : Number(lastChapter.id);
  return { firstNumber, lastNumber };
};

const MushafCodexSpread: React.FC<MushafCodexSpreadProps> = ({
  chapters,
  layoutMode = CodexLayoutMode.Ledger,
  showJuzJump = false,
  mostVisitedChapters = DEFAULT_MOST_VISITED,
  getOrderNumber,
  onChapterClick,
}): JSX.Element => {
  const { firstNumber, lastNumber } = getChapterRange(chapters, getOrderNumber);

  if (layoutMode === CodexLayoutMode.Grid) {
    return (
      <div className={styles.spread} data-testid="mushaf-codex-spread" data-layout={layoutMode}>
        <JuzJumpStrip
          totalCount={chapters.length}
          firstNumber={firstNumber}
          lastNumber={lastNumber}
          showJuzJump={showJuzJump}
          className={styles.gridJumpStrip}
        />
        <div className={styles.cardGrid}>
          {chapters.map((chapter) => (
            <MushafCodexCard
              key={chapter.id}
              chapter={chapter}
              orderNumber={getOrderNumber ? getOrderNumber(chapter) : undefined}
              isPreload={mostVisitedChapters[Number(chapter.id)] === true}
              onChapterClick={onChapterClick}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.spread} data-testid="mushaf-codex-spread" data-layout={layoutMode}>
      <ManuscriptFrame className={styles.codexFrame} innerClassName={styles.codexFrameInner}>
        <JuzJumpStrip
          totalCount={chapters.length}
          firstNumber={firstNumber}
          lastNumber={lastNumber}
          showJuzJump={showJuzJump}
        />
        <div className={styles.ledgerGrid}>
          {chapters.map((chapter) => (
            <MushafCodexRow
              key={chapter.id}
              chapter={chapter}
              orderNumber={getOrderNumber ? getOrderNumber(chapter) : undefined}
              isPreload={mostVisitedChapters[Number(chapter.id)] === true}
              onChapterClick={onChapterClick}
            />
          ))}
        </div>
      </ManuscriptFrame>
    </div>
  );
};

export default React.memo(MushafCodexSpread);
