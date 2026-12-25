/* eslint-disable max-lines */
/* eslint-disable react/no-multi-comp */
import React, { useContext, useEffect, useRef } from 'react';

import { useSelector } from '@xstate/react';
import classNames from 'classnames';
import dynamic from 'next/dynamic';
import useTranslation from 'next-translate/useTranslation';
import { useSelector as useReduxSelector } from 'react-redux';

import styles from './AudioPlayer.module.scss';

import { useOnboarding } from '@/components/Onboarding/OnboardingProvider';
import Spinner from '@/dls/Spinner/Spinner';
import { selectStudyModeIsOpen } from '@/redux/slices/QuranReader/studyMode';
import { milliSecondsToSeconds } from '@/utils/datetime';
import { AudioPlayerMachineContext } from 'src/xstate/AudioPlayerMachineContext';

const AudioPlayerBody = dynamic(() => import('./AudioPlayerBody'), {
  ssr: false,
  loading: () => (
    <div className={styles.spinner}>
      <Spinner />
    </div>
  ),
});

/**
 * Buffering when 2s away from download progress
 * and put the audio in `almostEnded` state when 2s away from ending
 */
const AUDIO_DURATION_TOLERANCE = 2; // 2s ,

const FETCHING_AUDIO_STATES = [
  'VISIBLE.LOADING_RECITER_DATA',
  'VISIBLE.LOADING_RECITER_DATA_AND_PAUSE',
  'VISIBLE.LOADING_CUSTOM_RECITER_DATA',
  'VISIBLE.LOADING_REPEAT_DATA',
] as const;

const isFetchingAudioData = (snapshot: { matches: (stateValue: string) => boolean }): boolean =>
  FETCHING_AUDIO_STATES.some((stateValue) => snapshot.matches(stateValue));

const getAudioPlayerDownloadProgress = (audioPlayer: HTMLAudioElement) => {
  // TODO: Technically this is not accurate, but it's close enough for now.
  /**
   * There can be actually multiple time ranges. For example
   * ------------------------------------------------------
   * |=============|                    |===========|     |
   * ------------------------------------------------------
   * 0             5                    15          19    21
   *
   * But here, we're only taking the latest timestamp
   *
   * Reference: https://developer.mozilla.org/en-US/docs/Web/Guide/Audio_and_video_delivery/buffering_seeking_time_ranges
   */
  if (audioPlayer.buffered && audioPlayer.buffered.length) {
    const lastIndex = audioPlayer.buffered.length - 1;
    const timestamp = audioPlayer.buffered.end(lastIndex);
    return timestamp;
  }
  return 0;
};

const AudioPlayer = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => {
  const { t } = useTranslation('common');
  const audioPlayerRef = useRef<HTMLAudioElement>();
  const audioService = useContext(AudioPlayerMachineContext);
  const isVisible = useSelector(audioService, (state) => state.matches('VISIBLE'));
  const isStudyModeOpen = useReduxSelector(selectStudyModeIsOpen);
  const { isActive } = useOnboarding();

  useEffect(() => {
    window.audioPlayerEl = audioPlayerRef.current;
    audioService.send({ type: 'SET_AUDIO_REF', audioPlayerRef: audioPlayerRef.current });
    return () => {
      window.audioPlayerEl = undefined;
      audioService.send({ type: 'SET_AUDIO_REF', audioPlayerRef: null });
    };
  }, [audioService]);

  const onLoadedMetadata = () => {
    const snapshot = audioService.getSnapshot();
    if (isFetchingAudioData(snapshot)) return;
    audioService.send({ type: 'METADATA_LOADED' });
  };

  const onCanPlay = () => {
    const snapshot = audioService.getSnapshot();
    if (isFetchingAudioData(snapshot)) return;
    audioService.send({ type: 'CAN_PLAY' });
  };

  const onTimeUpdate = (e: React.SyntheticEvent<HTMLAudioElement>) => {
    const snapshot = audioService.getSnapshot();
    if (isFetchingAudioData(snapshot)) return;

    const isLoading = audioService.state.hasTag('loading');

    const audioPlayer = e.currentTarget;
    const currentTimestamp = audioPlayer.currentTime;
    const downloadProgress = getAudioPlayerDownloadProgress(audioPlayer);
    const isWaiting = currentTimestamp > downloadProgress - AUDIO_DURATION_TOLERANCE;

    const isAudioPlaying = snapshot.matches('VISIBLE.AUDIO_PLAYER_INITIATED.PLAYING');
    const audioDataDuration = snapshot.context?.audioData?.duration;
    if (audioDataDuration && isAudioPlaying) {
      const isAlmostEnded =
        currentTimestamp > milliSecondsToSeconds(audioDataDuration) - AUDIO_DURATION_TOLERANCE;

      /**
       * simulate onWaiting event on safari.
       * If the audio is not in loading state already. And `currentTime` is nearby last timestamp of `buffered`
       * trigger WAITING event.
       */

      if (!isLoading && isWaiting && !isAlmostEnded) {
        audioService.send({ type: 'WAITING' });
      } else if (isLoading && !isWaiting) {
        audioService.send({ type: 'CAN_PLAY' });
      }
    }

    audioService.send({ type: 'UPDATE_TIMING' });
  };

  const onError = () => {
    audioService.send({
      type: 'FAIL',
    });
  };

  const onEnded = () => {
    const snapshot = audioService.getSnapshot();
    if (isFetchingAudioData(snapshot)) return;
    audioService.send({
      type: 'END',
    });
  };

  const onSeeking = () => {
    audioService.send({
      type: 'SEEKING',
    });
  };

  const onSeeked = () => {
    audioService.send({
      type: 'SEEKED',
    });
  };

  const onPlay = (e: React.SyntheticEvent<HTMLAudioElement>) => {
    const isAudioPlaying = audioService
      .getSnapshot()
      .matches('VISIBLE.AUDIO_PLAYER_INITIATED.PLAYING');
    if (!isAudioPlaying) {
      e.currentTarget.pause();
      return;
    }

    audioService.send({ type: 'PLAY' });
  };

  const onPause = (e: React.SyntheticEvent<HTMLAudioElement>) => {
    const snapshot = audioService.getSnapshot();
    if (isFetchingAudioData(snapshot)) return;

    const isPlayingLoading = snapshot.matches('VISIBLE.AUDIO_PLAYER_INITIATED.PLAYING.LOADING');
    const audioPlayer = e.currentTarget;
    const hasPendingSeek = snapshot.context?.pendingSeekTime != null;
    if (isPlayingLoading && (audioPlayer.readyState < 1 || hasPendingSeek)) {
      return;
    }

    audioService.send({ type: 'PAUSE' });
  };

  const onProgress = (e: React.SyntheticEvent<HTMLAudioElement>) => {
    const snapshot = audioService.getSnapshot();
    if (isFetchingAudioData(snapshot)) return;
    audioService.send({
      type: 'PROGRESS',
      timestamp: getAudioPlayerDownloadProgress(e.currentTarget),
    });
  };

  return (
    <>
      <div
        role="region"
        aria-label={t('audio.player.aria-label', undefined, { default: 'Audio player' })}
        className={classNames(className, styles.container, {
          [styles.containerHidden]: !isVisible || isStudyModeOpen,
          [styles.containerOnboarding]: isActive,
        })}
        data-testid="audio-player-body"
        {...props}
      >
        {/* We have to create an inline audio player and hide it due to limitations of how safari requires a play action to trigger: https://stackoverflow.com/questions/31776548/why-cant-javascript-play-audio-files-on-iphone-safari */}
        <audio
          style={{ display: 'none' }}
          id="audio-player"
          ref={audioPlayerRef}
          preload="auto"
          onLoadedMetadata={onLoadedMetadata}
          onCanPlay={onCanPlay}
          onTimeUpdate={onTimeUpdate}
          onEnded={onEnded}
          onSeeking={onSeeking}
          onSeeked={onSeeked}
          onError={onError}
          onPlay={onPlay}
          onPause={onPause}
          onProgress={onProgress}
        />
        {isVisible && !isStudyModeOpen && <AudioPlayerBody />}
      </div>
    </>
  );
};

export default AudioPlayer;
