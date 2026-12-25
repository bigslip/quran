import React from 'react';

import * as RadixDialog from '@radix-ui/react-dialog';
import * as RadixPopover from '@radix-ui/react-popover';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';

import styles from './ReciterSwitcher.module.scss';

export interface ReciterSurfaceShellProps {
  isMobile: boolean;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  shouldStayOpen: boolean;
  isEmbedded: boolean;
  direction: string;
  trigger: React.ReactNode;
  children: React.ReactNode;
  searchInputRef: React.RefObject<HTMLInputElement>;
}

const ReciterSurfaceShell: React.FC<ReciterSurfaceShellProps> = ({
  isMobile,
  isOpen,
  onOpenChange,
  shouldStayOpen,
  isEmbedded,
  direction,
  trigger,
  children,
  searchInputRef,
}) => {
  const { t } = useTranslation('common');

  const preventCloseIfLocked = (event: Event): void => {
    if (shouldStayOpen) event.preventDefault();
  };

  const zIndexClassNames = {
    [styles.modalZIndex]: isEmbedded,
    [styles.onboardingZIndex]: shouldStayOpen,
  };

  if (isMobile) {
    return (
      <RadixDialog.Root open={isOpen} onOpenChange={onOpenChange} modal={!shouldStayOpen}>
        <RadixDialog.Trigger asChild>{trigger}</RadixDialog.Trigger>
        <RadixDialog.Portal>
          <RadixDialog.Overlay className={classNames(styles.sheetOverlay, zIndexClassNames)} />
          <RadixDialog.Content
            dir={direction}
            className={classNames(styles.sheetContent, zIndexClassNames)}
            onPointerDownOutside={preventCloseIfLocked}
            onEscapeKeyDown={preventCloseIfLocked}
          >
            <VisuallyHidden>
              <RadixDialog.Title>
                {t('audio.player.switch-reciter', undefined, { default: 'Switch Reciter' })}
              </RadixDialog.Title>
              <RadixDialog.Description>
                {t('audio.player.search-reciter', undefined, {
                  default: 'Search reciter or style...',
                })}
              </RadixDialog.Description>
            </VisuallyHidden>
            <div className={styles.sheetHandle} aria-hidden="true" />
            {children}
          </RadixDialog.Content>
        </RadixDialog.Portal>
      </RadixDialog.Root>
    );
  }

  return (
    <RadixPopover.Root open={isOpen} onOpenChange={onOpenChange} modal={!shouldStayOpen}>
      <RadixPopover.Trigger asChild>{trigger}</RadixPopover.Trigger>
      <RadixPopover.Portal>
        <RadixPopover.Content
          dir={direction}
          side="top"
          align="start"
          sideOffset={12}
          collisionPadding={12}
          avoidCollisions
          className={classNames(styles.popoverContent, zIndexClassNames)}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            searchInputRef.current?.focus();
          }}
          onInteractOutside={preventCloseIfLocked}
          onEscapeKeyDown={preventCloseIfLocked}
        >
          {children}
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );
};

export default ReciterSurfaceShell;
