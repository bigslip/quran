import React, { useContext } from 'react';

import { useSelector as useXstateSelector } from '@xstate/react';
import useTranslation from 'next-translate/useTranslation';
import { useDispatch, useSelector } from 'react-redux';

import styles from './DownloadAudioButton.module.scss';

import Button, { ButtonShape, ButtonVariant } from '@/dls/Button/Button';
import Spinner, { SpinnerSize } from '@/dls/Spinner/Spinner';
import DownloadIcon from '@/icons/download.svg';
import { selectIsDownloadingAudio, setIsDownloadingAudio } from '@/redux/slices/AudioPlayer/state';
import { TestId } from '@/tests/test-ids';
import { withStopPropagation } from '@/utils/event';
import { logButtonClick } from '@/utils/eventLogger';
import { AudioPlayerMachineContext } from 'src/xstate/AudioPlayerMachineContext';

export const download = (url: string, onDone: () => void): void => {
  const splits = url.substring(url.lastIndexOf('/') + 1).split('?');
  const [filename] = splits;
  const xhr = new XMLHttpRequest();
  xhr.responseType = 'blob';
  xhr.onload = () => {
    const objectUrl = window.URL.createObjectURL(xhr.response);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(objectUrl);
    onDone();
  };
  xhr.onerror = () => {
    onDone();
  };
  xhr.open('GET', url);
  xhr.send();
};

const DownloadAudioButton: React.FC = () => {
  const { t } = useTranslation('common');
  const audioService = useContext(AudioPlayerMachineContext);
  const audioDataUrl = useXstateSelector(
    audioService,
    (state) => state.context.audioData?.audioUrl,
  );
  const loading = useSelector(selectIsDownloadingAudio);
  const dispatch = useDispatch();

  const onClick = withStopPropagation(() => {
    if (!audioDataUrl) return;
    logButtonClick('audio_player_download');
    dispatch(setIsDownloadingAudio(true));
    download(audioDataUrl, () => {
      dispatch(setIsDownloadingAudio(false));
    });
  });

  return (
    <Button
      tooltip={t('audio.player.download')}
      ariaLabel={t('audio.player.download')}
      shape={ButtonShape.Circle}
      variant={ButtonVariant.Ghost}
      className={styles.downloadButton}
      onClick={onClick}
      isDisabled={!audioDataUrl || loading}
      shouldFlipOnRTL={false}
      data-testid={TestId.AUDIO_DOWNLOAD_BUTTON}
    >
      {loading ? <Spinner size={SpinnerSize.Small} isCentered={false} /> : <DownloadIcon />}
    </Button>
  );
};

export default DownloadAudioButton;
