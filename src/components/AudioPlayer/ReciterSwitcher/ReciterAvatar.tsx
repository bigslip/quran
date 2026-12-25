import React, { useState } from 'react';

import classNames from 'classnames';

import styles from './ReciterSwitcher.module.scss';

import { getReciterDisplayName, getReciterInitials, getReciterPortraitUrl } from '@/utils/reciter';
import Reciter from 'types/Reciter';

export interface ReciterAvatarProps {
  reciter?: Reciter | null;
  fallbackName?: string;
  alt?: string;
  size?: 'sm' | 'md';
  className?: string;
}

const ReciterAvatar: React.FC<ReciterAvatarProps> = ({
  reciter,
  fallbackName = '',
  alt = '',
  size = 'md',
  className,
}) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const portraitUrl = getReciterPortraitUrl(reciter);
  const displayName = getReciterDisplayName(reciter) || fallbackName;
  const shouldShowImage = Boolean(portraitUrl) && failedSrc !== portraitUrl;

  return (
    <span
      className={classNames(
        styles.avatar,
        {
          [styles.avatarSm]: size === 'sm',
          [styles.avatarMonogram]: !shouldShowImage,
        },
        className,
      )}
    >
      {shouldShowImage && portraitUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={portraitUrl}
          alt={alt}
          className={styles.avatarImage}
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(portraitUrl)}
        />
      ) : (
        <span className={styles.avatarInitials} aria-hidden="true">
          {getReciterInitials(displayName)}
        </span>
      )}
    </span>
  );
};

export default ReciterAvatar;
