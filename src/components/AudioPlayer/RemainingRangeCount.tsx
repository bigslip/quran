import { useSelector } from '@xstate/react';
import useTranslation from 'next-translate/useTranslation';

import { toLocalizedNumber } from '@/utils/locale';

interface RangeActorState {
  context?: {
    totalRangeCycle?: number;
    currentRangeCycle?: number;
  };
}

interface RemainingRangeCountProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  // Reason: XState v4 ActorRefFrom<typeof repeatRangeMachine> has incompatible variance with useSelector's generic parameter
  rangeActor?: any;
}

const RemainingRangeCount = ({ rangeActor }: RemainingRangeCountProps): JSX.Element | null => {
  const { lang } = useTranslation('common');
  const remainingCount = useSelector(rangeActor, (state: RangeActorState | undefined) => {
    if (!state) return null;
    const { totalRangeCycle, currentRangeCycle } = state.context ?? {};
    if (totalRangeCycle === undefined || currentRangeCycle === undefined) return null;
    return totalRangeCycle - currentRangeCycle + 1; // +1 to include the current cycle
  });

  if (remainingCount === null || remainingCount === undefined) {
    return null;
  }

  const localizedRemainingCount = toLocalizedNumber(remainingCount, lang);

  return <span>{localizedRemainingCount}</span>;
};

export default RemainingRangeCount;
