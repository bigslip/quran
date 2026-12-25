import React from 'react';

import { useActor } from '@xstate/react';
import classNames from 'classnames';

import CloseRadioButton from './Buttons/CloseRadioButton';
import PlayPauseButton from './Buttons/PlayPauseButton';
import styles from './RadioPlaybackControl.module.scss';

import { RadioActorRef } from 'src/xstate/actors/radio/types/RadioActorRef';
import RadioContext from 'src/xstate/actors/radio/types/RadioContext';
import useCurrentStationInfo from 'src/xstate/Radio/useCurrentStationInfo';

interface RadioPlaybackControlProps extends React.HTMLAttributes<HTMLDivElement> {
  radioActor: RadioActorRef;
}

const RadioPlaybackControl = ({
  radioActor,
  className,
  ...props
}: RadioPlaybackControlProps): JSX.Element => {
  const [radioService] = useActor(radioActor);
  const radioState = radioService as unknown as { context: RadioContext };
  const stationInfo = useCurrentStationInfo(radioState.context);

  return (
    <div className={classNames(className, styles.container)} {...props}>
      <div className={styles.stationPill}>
        <span className={styles.stationMarker} aria-hidden="true" />
        <div className={styles.infoContainer}>
          <div className={styles.title}>{stationInfo.title}</div>
          <div className={styles.description}>{stationInfo.description}</div>
        </div>
      </div>
      <div className={styles.actions}>
        <PlayPauseButton />
        <CloseRadioButton />
      </div>
    </div>
  );
};

export default RadioPlaybackControl;
