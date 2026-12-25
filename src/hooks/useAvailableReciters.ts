import { useContext, useMemo } from 'react';

import { useSelector } from '@xstate/react';
import useTranslation from 'next-translate/useTranslation';
import useSWRImmutable from 'swr/immutable';

import { DEFAULT_RECITER } from '@/redux/defaultSettings/defaultSettings';
import { staticDataSWRConfig } from '@/utils/api';
import { makeAvailableRecitersUrl } from '@/utils/apiPaths';
import { getReciterPortraitUrl, getReciterStyleName, RECITER_PORTRAIT_MAP } from '@/utils/reciter';
import { fetcher } from 'src/api';
import { AudioPlayerMachineContext } from 'src/xstate/AudioPlayerMachineContext';
import { RecitersResponse } from 'types/ApiResponses';
import Reciter from 'types/Reciter';

export { RECITER_PORTRAIT_MAP, getReciterPortraitUrl };

export interface UseAvailableRecitersReturn {
  reciters: Reciter[];
  activeReciter: Reciter | undefined;
  stylesList: string[];
  isLoading: boolean;
  error: unknown;
  mutate: () => Promise<RecitersResponse | undefined>;
}

const EMPTY_RECITERS: Reciter[] = [];

/**
 * Fetches and caches the localized available reciters list via `useSWRImmutable`,
 * reusing the exact SWR key and `fetcher` as `ReciterSelectionBody` for cache deduplication.
 *
 * @param {number} [reciterIdOverride]
 * @returns {UseAvailableRecitersReturn}
 */
const useAvailableReciters = (reciterIdOverride?: number): UseAvailableRecitersReturn => {
  const { lang } = useTranslation('common');
  const audioService = useContext(AudioPlayerMachineContext);
  const selectedReciterId = useSelector(audioService, (state) => state.context.reciterId);

  const activeReciterId = reciterIdOverride ?? selectedReciterId;

  const { data, error, isValidating, mutate } = useSWRImmutable<RecitersResponse>(
    makeAvailableRecitersUrl(lang),
    fetcher,
    staticDataSWRConfig,
  );

  const reciters = data?.reciters ?? EMPTY_RECITERS;

  const activeReciter = useMemo<Reciter | undefined>(() => {
    const matched = reciters.find((reciter) => reciter.id === activeReciterId);
    if (matched) {
      return matched;
    }
    if (activeReciterId === DEFAULT_RECITER.id) {
      return DEFAULT_RECITER;
    }
    return undefined;
  }, [reciters, activeReciterId]);

  const stylesList = useMemo<string[]>(() => {
    const seen = new Set<string>();
    const styles: string[] = [];

    reciters.forEach((reciter) => {
      const styleName = getReciterStyleName(reciter);
      if (styleName && !seen.has(styleName)) {
        seen.add(styleName);
        styles.push(styleName);
      }
    });

    return styles;
  }, [reciters]);

  const isLoading = !data && !error && isValidating;

  return {
    reciters,
    activeReciter,
    stylesList,
    isLoading,
    error,
    mutate,
  };
};

export default useAvailableReciters;
