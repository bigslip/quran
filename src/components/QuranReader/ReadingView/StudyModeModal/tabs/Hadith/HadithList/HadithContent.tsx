import { useCallback, useMemo, useState } from 'react';

import useTranslation from 'next-translate/useTranslation';

import { replaceBreaksWithSpans } from '../utility';

import styles from './HadithContent.module.scss';

import Language from '@/types/Language';
import { SafeHtml } from '@/utils/sanitizeHtml';

type HadithContentProps = {
  enBody?: string;
  arBody?: string;
};

const HadithContent: React.FC<HadithContentProps> = ({ enBody, arBody }) => {
  const { lang, t } = useTranslation('common');
  const [showArabic, setShowArabic] = useState(false);

  const isArabicLanguage = lang === Language.AR;
  const shouldShowToggle = !isArabicLanguage && arBody;

  const handleToggle = useCallback(() => setShowArabic((prev) => !prev), []);

  const arTextContent = useMemo(
    () => (arBody ? replaceBreaksWithSpans(arBody.toString()) : undefined),
    [arBody],
  );
  const enTextContent = useMemo(
    () => (enBody ? replaceBreaksWithSpans(enBody.toString()) : undefined),
    [enBody],
  );

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        {Language.AR !== lang && enBody && (
          <SafeHtml
            lang="en"
            className={styles.hadithBody}
            profile="strictInline"
            html={enTextContent}
          />
        )}

        {arTextContent && (isArabicLanguage || showArabic) && (
          <SafeHtml
            data-lang="ar"
            lang="ar"
            dir="rtl"
            className={styles.hadithBody}
            profile="strictInline"
            html={arTextContent}
          />
        )}
      </div>

      {shouldShowToggle && (
        <button
          type="button"
          onClick={handleToggle}
          className={styles.toggleButton}
          aria-expanded={showArabic}
        >
          {showArabic ? t('hide-arabic') : t('show-arabic')}
        </button>
      )}
    </div>
  );
};

export default HadithContent;
