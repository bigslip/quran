import React, { useCallback } from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';

import styles from './MushafCodexSpread.module.scss';
import { JUZ_JUMP_TARGETS } from './types';

import { toLocalizedNumber } from '@/utils/locale';

export interface JuzJumpStripProps {
  totalCount: number;
  firstNumber?: number;
  lastNumber?: number;
  // eslint-disable-next-line react/boolean-prop-naming
  showJuzJump?: boolean;
  onJumpToChapter?: (chapterId: number) => void;
  className?: string;
}

const scrollToCodexChapter = (chapterId: number): void => {
  const el =
    typeof document !== 'undefined' ? document.getElementById(`surah-codex-${chapterId}`) : null;
  if (!el || typeof el.scrollIntoView !== 'function') {
    return;
  }
  const isReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: isReducedMotion ? 'auto' : 'smooth', block: 'start' });
  if (typeof el.focus === 'function') {
    el.focus({ preventScroll: true });
  }
};

const JuzJumpStrip: React.FC<JuzJumpStripProps> = ({
  totalCount,
  firstNumber = 1,
  lastNumber,
  showJuzJump = false,
  onJumpToChapter,
  className,
}): JSX.Element => {
  const { t, lang } = useTranslation('home');
  const resolvedLast = lastNumber ?? totalCount;
  const localizedFirst = toLocalizedNumber(firstNumber, lang);
  const localizedLast = toLocalizedNumber(resolvedLast, lang);
  const localizedCount = toLocalizedNumber(totalCount, lang);
  const summaryText = showJuzJump
    ? t(
        'home:codex.surah-range',
        { start: localizedFirst, end: localizedLast },
        { default: `Surahs ${localizedFirst} – ${localizedLast}` },
      )
    : t(
        'home:codex.results-count',
        { count: localizedCount },
        { default: `${localizedCount} Surahs` },
      );
  const juzJumpLabel = t('home:codex.juz-jump-label', null, { default: 'Juz Jump' });
  const handleJump = useCallback(
    (chapterId: number) => (onJumpToChapter ?? scrollToCodexChapter)(chapterId),
    [onJumpToChapter],
  );

  return (
    <div className={classNames(styles.folioHeader, className)} data-testid="juz-jump-strip">
      <span className={styles.summaryLabel}>{summaryText}</span>
      {showJuzJump && (
        <div className={styles.juzJumpGroup} role="group" aria-label={juzJumpLabel}>
          <span className={styles.juzJumpLabel} aria-hidden="true">
            {juzJumpLabel}
          </span>
          <div className={styles.juzJumpButtons}>
            {JUZ_JUMP_TARGETS.map((target) => {
              const localizedJuz = toLocalizedNumber(target.juzNumber, lang);
              return (
                <button
                  key={target.juzNumber}
                  type="button"
                  className={styles.juzJumpButton}
                  data-testid={`juz-jump-${target.juzNumber}`}
                  aria-label={t(
                    'home:codex.juz-jump-aria',
                    { juz: localizedJuz },
                    { default: `Jump to Juz ${localizedJuz}` },
                  )}
                  onClick={() => handleJump(target.chapterId)}
                >
                  {localizedJuz}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default React.memo(JuzJumpStrip);
