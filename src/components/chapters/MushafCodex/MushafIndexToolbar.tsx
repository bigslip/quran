import React from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';

import styles from './MushafIndexToolbar.module.scss';
import ToolbarFilterControls, { ToolbarFilterControlsProps } from './ToolbarFilterControls';
import { CodexLayoutMode, CodexSortOrder, CodexTabView } from './types';

import { Tabs, TabsList, TabsTrigger } from '@/dls/Tabs/Tabs';
import CaretDownIcon from '@/icons/caret-down.svg';
import { TestId } from '@/tests/test-ids';

export interface MushafIndexToolbarProps extends ToolbarFilterControlsProps {
  view: CodexTabView;
  onViewChange: (view: CodexTabView) => void;
  sortOrder: CodexSortOrder;
  onSortToggle: () => void;
  layoutMode: CodexLayoutMode;
  onLayoutModeChange: (mode: CodexLayoutMode) => void;
  className?: string;
}

const CODEX_TABS = [
  { value: CodexTabView.Surah, labelKey: 'common:surah', defaultLabel: 'Surah' },
  { value: CodexTabView.Juz, id: 'juz-tab', labelKey: 'common:juz', defaultLabel: 'Juz' },
  {
    value: CodexTabView.RevelationOrder,
    labelKey: 'common:revelation_order',
    defaultLabel: 'Revelation Order',
  },
] as const;

const LAYOUT_OPTIONS = [
  {
    mode: CodexLayoutMode.Ledger,
    testId: 'codex-view-ledger',
    labelKey: 'home:codex.ledger-view',
    defaultLabel: 'Ledger',
    path: 'M2 3.5h5M2 8h5M2 12.5h5M9 3.5h5M9 8h5M9 12.5h5',
  },
  {
    mode: CodexLayoutMode.Grid,
    testId: 'codex-view-grid',
    labelKey: 'home:codex.grid-view',
    defaultLabel: 'Grid',
    path: 'M2 2h4.75v4.75H2zM9.25 2H14v4.75H9.25zM2 9.25h4.75V14H2zM9.25 9.25H14V14H9.25z',
  },
] as const;

const MushafIndexToolbar: React.FC<MushafIndexToolbarProps> = ({
  view,
  onViewChange,
  sortOrder,
  onSortToggle,
  layoutMode,
  onLayoutModeChange,
  className,
  ...filterControlProps
}): JSX.Element => {
  const { t } = useTranslation();
  const showFilters = view === CodexTabView.Surah || view === CodexTabView.RevelationOrder;

  const sortLabel = t(`common:sort.${sortOrder}`, null, {
    default: sortOrder === CodexSortOrder.ASC ? 'Ascending' : 'Descending',
  });
  const sortAriaLabel = `${t('common:sort.by', null, { default: 'Sort by' })}: ${sortLabel}`;

  return (
    <div className={classNames(styles.toolbar, className)}>
      <div className={styles.toolbarRow}>
        <Tabs
          value={view}
          onValueChange={(nextView) => onViewChange(nextView as CodexTabView)}
          className={styles.tabsRoot}
          data-testid={TestId.TABS_CONTAINER}
          data-selectedtab={view}
        >
          <TabsList className={styles.tabsList}>
            {CODEX_TABS.map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                id={'id' in tab ? tab.id : undefined}
                className={styles.tabTrigger}
              >
                {t(tab.labelKey, null, { default: tab.defaultLabel })}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className={styles.controlsCluster}>
          {showFilters && <ToolbarFilterControls {...filterControlProps} />}

          <button
            type="button"
            className={styles.sortButton}
            onClick={onSortToggle}
            aria-label={sortAriaLabel}
            data-testid="codex-sort-button"
          >
            <span>{sortLabel}</span>
            <span
              className={classNames(styles.sortIcon, {
                [styles.sortIconAsc]: sortOrder === CodexSortOrder.ASC,
              })}
              aria-hidden="true"
            >
              <CaretDownIcon />
            </span>
          </button>

          {showFilters && (
            <div
              className={styles.layoutGroup}
              role="group"
              aria-label={t('home:codex.view-mode-aria', null, { default: 'Surah layout view' })}
            >
              {LAYOUT_OPTIONS.map((option) => {
                const label = t(option.labelKey, null, { default: option.defaultLabel });
                return (
                  <button
                    key={option.mode}
                    type="button"
                    className={classNames(styles.layoutButton, {
                      [styles.activeLayoutButton]: layoutMode === option.mode,
                    })}
                    onClick={() => onLayoutModeChange(option.mode)}
                    aria-pressed={layoutMode === option.mode}
                    aria-label={label}
                    title={label}
                    data-testid={option.testId}
                  >
                    <svg
                      className={styles.iconSvg}
                      viewBox="0 0 16 16"
                      fill="none"
                      aria-hidden="true"
                      focusable="false"
                    >
                      <path
                        d={option.path}
                        stroke="currentColor"
                        strokeWidth="1.45"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default React.memo(MushafIndexToolbar);
