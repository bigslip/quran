import { useCallback, useContext } from 'react';

import { useSelector } from '@xstate/react';
import { useRouter } from 'next/router';

import usePersistPreferenceGroup from '@/hooks/auth/usePersistPreferenceGroup';
import { AudioPlayerMachineContext } from 'src/xstate/AudioPlayerMachineContext';
import PreferenceGroup from 'types/auth/PreferenceGroup';
import QueryParam from 'types/QueryParam';

export interface UseReciterChangeReturn {
  selectedReciterId: number;
  isLoading: boolean;
  changeReciter: (reciterId: number, onSuccess?: () => void) => void;
}

const isReciterAlreadySynced = (
  reciterId: number,
  loadedReciterId: number | undefined,
  targetReciterId: number,
): boolean =>
  reciterId === targetReciterId &&
  (loadedReciterId === undefined || loadedReciterId === targetReciterId);

/**
 * Centralizes reciter switching across the Settings Drawer, Audio Player menus,
 * and quick reciter switcher:
 * 1. Updates XState first so selectors and query-param comparison stay in sync.
 * 2. Syncs the `?reciter=` query param via shallow `router.replace` ONLY when
 *    `?reciter=` is already present in the URL (preventing history pollution and
 *    `QueryParamMessage` flicker).
 * 3. Persists preference via `usePersistPreferenceGroup` with an undo guard that
 *    avoids duplicate `CHANGE_RECITER` dispatches if audio fetch already rolled back.
 *
 * @returns {UseReciterChangeReturn}
 */
const useReciterChange = (): UseReciterChangeReturn => {
  const router = useRouter();
  const audioService = useContext(AudioPlayerMachineContext);
  const selectedReciterId = useSelector(audioService, (state) => state.context.reciterId);
  const {
    isLoading,
    actions: { onXstateSettingsChange },
  } = usePersistPreferenceGroup();

  const syncReciterQueryParam = useCallback(
    (nextReciterId: number): void => {
      if (router.query[QueryParam.RECITER] === undefined) {
        return;
      }

      router.replace(
        {
          pathname: router.pathname,
          query: {
            ...router.query,
            [QueryParam.RECITER]: String(nextReciterId),
          },
        },
        undefined,
        { shallow: true },
      );
    },
    [router],
  );

  const changeReciter = useCallback(
    (reciterId: number, onSuccess?: () => void): void => {
      if (!Number.isFinite(reciterId)) return;

      const { reciterId: previousReciterId, audioData } = audioService.getSnapshot().context;
      if (isReciterAlreadySynced(previousReciterId, audioData?.reciterId, reciterId)) {
        syncReciterQueryParam(reciterId);
        return;
      }

      const applyReciterChange = (): void => {
        audioService.send({ type: 'CHANGE_RECITER', reciterId });
        syncReciterQueryParam(reciterId);
      };

      const undoReciterChange = (): void => {
        const { reciterId: currId, audioData: currAudio } = audioService.getSnapshot().context;
        if (!isReciterAlreadySynced(currId, currAudio?.reciterId, previousReciterId)) {
          audioService.send({ type: 'CHANGE_RECITER', reciterId: previousReciterId });
        }
        syncReciterQueryParam(previousReciterId);
      };

      onXstateSettingsChange(
        'reciter',
        reciterId,
        applyReciterChange,
        undoReciterChange,
        PreferenceGroup.AUDIO,
        onSuccess,
      );
    },
    [audioService, onXstateSettingsChange, syncReciterQueryParam],
  );

  return {
    selectedReciterId,
    isLoading,
    changeReciter,
  };
};

export default useReciterChange;
