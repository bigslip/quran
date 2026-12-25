import React, { useCallback, useContext, useRef, useState } from 'react';

import { useSelector } from '@xstate/react';

import ReciterListContent, { ALL_STYLES_FILTER } from './ReciterListContent';
import ReciterPill from './ReciterPill';
import ReciterSurfaceShell from './ReciterSurfaceShell';
import useReciterOnboarding from './useReciterOnboarding';

import useAvailableReciters from '@/hooks/useAvailableReciters';
import useDirection from '@/hooks/useDirection';
import useIsMobile from '@/hooks/useIsMobile';
import useReciterChange from '@/hooks/useReciterChange';
import { logButtonClick, logItemSelectionChange, logValueChange } from '@/utils/eventLogger';
import { selectIsLoading } from 'src/xstate/actors/audioPlayer/selectors';
import { AudioPlayerMachineContext } from 'src/xstate/AudioPlayerMachineContext';
import Reciter from 'types/Reciter';

export interface QuickReciterPopoverProps {
  isEmbedded?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  shouldStayOpen?: boolean;
  className?: string;
}

const QuickReciterPopover: React.FC<QuickReciterPopoverProps> = ({
  isEmbedded = false,
  open: controlledOpen,
  onOpenChange,
  shouldStayOpen = false,
  className,
}) => {
  const direction = useDirection();
  const isMobile = useIsMobile();
  const audioService = useContext(AudioPlayerMachineContext);

  const surah = useSelector(audioService, (state) => state.context.surah);
  const ayahNumber = useSelector(audioService, (state) => state.context.ayahNumber);
  const surahVersesCount = useSelector(audioService, (state) => state.context.surahVersesCount);
  const isAudioLoading = useSelector(audioService, selectIsLoading);

  const { reciters, activeReciter, stylesList, isLoading, error, mutate } = useAvailableReciters();
  const { selectedReciterId, isLoading: isPersistingReciter, changeReciter } = useReciterChange();

  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStyle, setSelectedStyle] = useState(ALL_STYLES_FILTER);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const forceOpen = useCallback(() => {
    if (controlledOpen === undefined) setUncontrolledOpen(true);
    onOpenChange?.(true);
  }, [controlledOpen, onOpenChange]);

  const forceClose = useCallback(() => {
    if (controlledOpen === undefined) setUncontrolledOpen(false);
    setSearchQuery('');
    setSelectedStyle(ALL_STYLES_FILTER);
    onOpenChange?.(false);
  }, [controlledOpen, onOpenChange]);

  const { isOnboardingReciterListStep, notifyTriggerOpened } = useReciterOnboarding({
    onForceOpen: forceOpen,
    onForceClose: forceClose,
  });

  const effectiveShouldStayOpen = shouldStayOpen || isOnboardingReciterListStep;
  const isOpen = controlledOpen !== undefined ? controlledOpen : uncontrolledOpen;

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen && effectiveShouldStayOpen) return;
      if (controlledOpen === undefined) setUncontrolledOpen(nextOpen);
      if (nextOpen) {
        notifyTriggerOpened();
      } else {
        setSearchQuery('');
        setSelectedStyle(ALL_STYLES_FILTER);
      }
      onOpenChange?.(nextOpen);
    },
    [controlledOpen, effectiveShouldStayOpen, notifyTriggerOpened, onOpenChange],
  );

  const handleSelectReciter = useCallback(
    (reciter: Reciter) => {
      logButtonClick('audio_player_reciter_switcher_item');
      logValueChange('reciter', selectedReciterId, reciter.id);
      logItemSelectionChange('reciter', reciter.id);
      changeReciter(reciter.id);
      if (!effectiveShouldStayOpen) handleOpenChange(false);
    },
    [changeReciter, effectiveShouldStayOpen, handleOpenChange, selectedReciterId],
  );

  return (
    <ReciterSurfaceShell
      isMobile={isMobile}
      isOpen={isOpen}
      onOpenChange={handleOpenChange}
      shouldStayOpen={effectiveShouldStayOpen}
      isEmbedded={isEmbedded}
      direction={direction}
      searchInputRef={searchInputRef}
      trigger={
        <ReciterPill
          activeReciter={activeReciter}
          surah={surah}
          ayahNumber={ayahNumber}
          surahVersesCount={typeof surahVersesCount === 'number' ? surahVersesCount : undefined}
          isOpen={isOpen}
          isLoading={isAudioLoading || isPersistingReciter}
          className={className}
        />
      }
    >
      <ReciterListContent
        reciters={reciters}
        selectedReciterId={selectedReciterId}
        stylesList={stylesList}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        selectedStyle={selectedStyle}
        onSelectedStyleChange={setSelectedStyle}
        onSelectReciter={handleSelectReciter}
        isLoading={isLoading}
        error={error}
        onRetry={() => {
          mutate();
        }}
        surah={surah}
        ayahNumber={ayahNumber}
        searchInputRef={searchInputRef}
        onClose={isMobile ? () => handleOpenChange(false) : undefined}
      />
    </ReciterSurfaceShell>
  );
};

export default QuickReciterPopover;
