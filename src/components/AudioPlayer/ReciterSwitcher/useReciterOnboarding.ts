import { useCallback, useEffect } from 'react';

import OnboardingEvent from '@/components/Onboarding/OnboardingChecklist/hooks/OnboardingEvent';
import { useOnboarding } from '@/components/Onboarding/OnboardingProvider';
import OnboardingGroup from '@/types/OnboardingGroup';

interface UseReciterOnboardingParams {
  onForceOpen: () => void;
  onForceClose: () => void;
}

interface UseReciterOnboardingReturn {
  isOnboardingReciterListStep: boolean;
  notifyTriggerOpened: () => void;
}

const RECITER_TRIGGER_STEP_INDEX = 2;
const RECITER_LIST_STEP_INDEX = 3;

const useReciterOnboarding = ({
  onForceOpen,
  onForceClose,
}: UseReciterOnboardingParams): UseReciterOnboardingReturn => {
  const onboarding = useOnboarding();
  const isActive = onboarding?.isActive ?? false;
  const activeStepGroup = onboarding?.activeStepGroup;
  const activeStepIndex = onboarding?.activeStepIndex;
  const nextStep = onboarding?.nextStep;
  const prevStep = onboarding?.prevStep;

  const isReadingExperience = isActive && activeStepGroup === OnboardingGroup.READING_EXPERIENCE;
  const isOnboardingReciterListStep =
    isReadingExperience && activeStepIndex === RECITER_LIST_STEP_INDEX;

  useEffect(() => {
    if (!nextStep || !prevStep) return undefined;

    const listeners: Array<[OnboardingEvent, () => void]> = [
      [
        OnboardingEvent.STEP_AFTER_AUDIO_PLAYER_TRIGGER,
        () => {
          onForceOpen();
          nextStep();
        },
      ],
      [
        OnboardingEvent.STEP_BEFORE_CHOOSING_RECITER_FROM_LIST,
        () => {
          onForceClose();
          prevStep();
        },
      ],
      [
        OnboardingEvent.STEP_AFTER_CHOOSING_RECITER_FROM_LIST,
        () => {
          onForceClose();
          nextStep();
        },
      ],
    ];

    listeners.forEach(([event, handler]) => window.addEventListener(event, handler));
    return () => {
      listeners.forEach(([event, handler]) => window.removeEventListener(event, handler));
    };
  }, [nextStep, onForceClose, onForceOpen, prevStep]);

  const notifyTriggerOpened = useCallback((): void => {
    if (isReadingExperience && activeStepIndex === RECITER_TRIGGER_STEP_INDEX) {
      nextStep?.();
    }
  }, [activeStepIndex, isReadingExperience, nextStep]);

  return {
    isOnboardingReciterListStep,
    notifyTriggerOpened,
  };
};

export default useReciterOnboarding;
