/* eslint-disable max-lines */
/* eslint-disable react-func/max-lines-per-function */
import React from 'react';

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import QuickReciterPopover from './QuickReciterPopover';

import OnboardingEvent from '@/components/Onboarding/OnboardingChecklist/hooks/OnboardingEvent';
import { useOnboarding } from '@/components/Onboarding/OnboardingProvider';
import useAvailableReciters from '@/hooks/useAvailableReciters';
import useDirection from '@/hooks/useDirection';
import useIsMobile from '@/hooks/useIsMobile';
import useReciterChange from '@/hooks/useReciterChange';
import OnboardingGroup from '@/types/OnboardingGroup';
import { Direction } from '@/utils/locale';
import DataContext from 'src/contexts/DataContext';
import { AudioPlayerMachineContext } from 'src/xstate/AudioPlayerMachineContext';
import ChaptersData from 'types/ChaptersData';
import Reciter from 'types/Reciter';

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({
    lang: 'en',
    t: (key: string, query?: Record<string, string | number>, options?: { default?: string }) => {
      let template = options?.default ?? key;
      if (query) {
        Object.entries(query).forEach(([k, v]) => {
          template = template.replace(new RegExp(`{{${k}}}`, 'g'), String(v));
        });
      }
      return template;
    },
  }),
}));

vi.mock('@xstate/react', () => ({
  useSelector: (service: { getSnapshot: () => unknown }, selector: (state: unknown) => unknown) =>
    selector(service.getSnapshot()),
}));

vi.mock('@/icons/chevron-down.svg', () => ({ default: () => <svg data-testid="chevron-icon" /> }));
vi.mock('@/icons/check.svg', () => ({ default: () => <svg data-testid="check-icon" /> }));
vi.mock('@/icons/close.svg', () => ({ default: () => <svg data-testid="close-icon" /> }));
vi.mock('@/icons/search.svg', () => ({ default: () => <svg data-testid="search-icon" /> }));

vi.mock('@/hooks/useAvailableReciters', () => ({
  default: vi.fn(),
}));

vi.mock('@/hooks/useReciterChange', () => ({
  default: vi.fn(),
}));

vi.mock('@/hooks/useIsMobile', () => ({
  default: vi.fn(),
}));

vi.mock('@/hooks/useDirection', () => ({
  default: vi.fn(),
}));

vi.mock('@/components/Onboarding/OnboardingProvider', () => ({
  useOnboarding: vi.fn(),
}));

vi.mock('@/utils/eventLogger', () => ({
  logButtonClick: vi.fn(),
  logValueChange: vi.fn(),
  logItemSelectionChange: vi.fn(),
  logEmptySearchResults: vi.fn(),
}));

const MOCK_RECITERS: Reciter[] = [
  {
    id: 201,
    name: 'Shahriar Parhizgar',
    translatedName: { name: 'Shahriar Parhizgar', languageName: 'english' },
    style: { name: 'Murattal', languageName: 'english' },
  },
  {
    id: 7,
    name: 'Mishari Rashid al-Afasy',
    translatedName: { name: 'Mishari Rashid al-Afasy', languageName: 'english' },
    style: { name: 'Murattal', languageName: 'english' },
  },
  {
    id: 9,
    name: 'Mohamed Siddiq al-Minshawi',
    translatedName: { name: 'Mohamed Siddiq al-Minshawi', languageName: 'english' },
    style: { name: 'Mujawwad', languageName: 'english' },
  },
  {
    id: 12,
    name: 'Mahmoud Khalil al-Husary',
    translatedName: { name: 'Mahmoud Khalil al-Husary', languageName: 'english' },
    style: { name: 'Muallim', languageName: 'english' },
  },
];

const MOCK_CHAPTERS: ChaptersData = {
  '67': {
    id: 67,
    versesCount: 30,
    bismillahPre: true,
    revelationOrder: 77,
    revelationPlace: 'makkah',
    pages: [562, 564],
    nameComplex: 'Al-Mulk',
    nameSimple: 'Al-Mulk',
    transliteratedName: 'Al-Mulk',
    nameArabic: 'الملك',
    translatedName: 'The Sovereignty',
    defaultSlug: 'al-mulk',
  },
};

const createMockAudioService = (overrides: Record<string, unknown> = {}) => ({
  send: vi.fn(),
  getSnapshot: () => ({
    context: {
      reciterId: 7,
      surah: 67,
      ayahNumber: 2,
      surahVersesCount: 30,
      ...overrides,
    },
    hasTag: (tag: string) => Boolean(overrides.isAudioLoading) && tag === 'loading',
  }),
});

describe('QuickReciterPopover', () => {
  const mockChangeReciter = vi.fn();
  const mockMutate = vi.fn();

  const renderPopover = (
    props: React.ComponentProps<typeof QuickReciterPopover> = {},
    serviceOverrides: Record<string, unknown> = {},
  ) => {
    const audioService = createMockAudioService(serviceOverrides);
    return render(
      <DataContext.Provider value={MOCK_CHAPTERS}>
        <AudioPlayerMachineContext.Provider
          value={audioService as unknown as React.ContextType<typeof AudioPlayerMachineContext>}
        >
          <QuickReciterPopover {...props} />
        </AudioPlayerMachineContext.Provider>
      </DataContext.Provider>,
    );
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useIsMobile).mockReturnValue(false);
    vi.mocked(useDirection).mockReturnValue(Direction.LTR);
    vi.mocked(useOnboarding).mockReturnValue(null as never);
    vi.mocked(useReciterChange).mockReturnValue({
      selectedReciterId: 7,
      isLoading: false,
      changeReciter: mockChangeReciter,
    });
    vi.mocked(useAvailableReciters).mockReturnValue({
      reciters: MOCK_RECITERS,
      activeReciter: MOCK_RECITERS[1],
      stylesList: ['Murattal', 'Mujawwad', 'Muallim'],
      isLoading: false,
      error: null,
      mutate: mockMutate,
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('renders active reciter name, portrait, and Surah/Ayah context in the pill trigger', () => {
    renderPopover();

    const trigger = screen.getByTestId('audio-reciter-trigger');
    expect(trigger.id).toBe('audio-player-reciter-trigger');
    expect(within(trigger).getByText('Mishari Rashid al-Afasy')).toBeTruthy();
    expect(within(trigger).getByText('Al-Mulk · Ayah 2 / 30')).toBeTruthy();

    const img = trigger.querySelector('img');
    expect(img?.getAttribute('src')).toBe('/images/reciters/7.jpg');
  });

  it('renders monogram fallback when reciter has no mapped portrait', () => {
    vi.mocked(useAvailableReciters).mockReturnValue({
      reciters: MOCK_RECITERS,
      activeReciter: MOCK_RECITERS[0],
      stylesList: ['Murattal', 'Mujawwad', 'Muallim'],
      isLoading: false,
      error: null,
      mutate: mockMutate,
    });

    renderPopover();
    const trigger = screen.getByTestId('audio-reciter-trigger');
    expect(trigger.querySelector('img')).toBeNull();
    expect(within(trigger).getByText('SP')).toBeTruthy();
  });

  it('opens the popover on 1 click, shows sync status and #audio-player-reciter-list', () => {
    renderPopover();

    fireEvent.click(screen.getByTestId('audio-reciter-trigger'));

    expect(screen.getByText('Switch Reciter')).toBeTruthy();
    expect(screen.getByText('Syncs to Ayah 2')).toBeTruthy();

    const list = document.getElementById('audio-player-reciter-list');
    expect(list).toBeTruthy();
    expect(within(list as HTMLElement).getAllByRole('listitem')).toHaveLength(4);
  });

  it('filters reciters by search query and resets cleanly with the clear button', () => {
    renderPopover();
    fireEvent.click(screen.getByTestId('audio-reciter-trigger'));

    const searchInput = screen.getByPlaceholderText('Search reciter or style...');
    fireEvent.change(searchInput, { target: { value: 'Parhizgar' } });

    const list = document.getElementById('audio-player-reciter-list') as HTMLElement;
    expect(within(list).getAllByRole('listitem')).toHaveLength(1);
    expect(within(list).getByText('Shahriar Parhizgar')).toBeTruthy();

    fireEvent.click(screen.getByLabelText('Clear'));
    expect(within(list).getAllByRole('listitem')).toHaveLength(4);
  });

  it('filters reciters by style chip and returns to all reciters when clicking All', () => {
    renderPopover();
    fireEvent.click(screen.getByTestId('audio-reciter-trigger'));

    fireEvent.click(screen.getByRole('button', { name: 'Muallim' }));

    const list = document.getElementById('audio-player-reciter-list') as HTMLElement;
    expect(within(list).getAllByRole('listitem')).toHaveLength(1);
    expect(within(list).getByText('Mahmoud Khalil al-Husary')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    expect(within(list).getAllByRole('listitem')).toHaveLength(4);
  });

  it('calls changeReciter and closes popover when a reciter row is clicked', () => {
    renderPopover();
    fireEvent.click(screen.getByTestId('audio-reciter-trigger'));

    const list = document.getElementById('audio-player-reciter-list') as HTMLElement;
    fireEvent.click(within(list).getByText('Mohamed Siddiq al-Minshawi'));

    expect(mockChangeReciter).toHaveBeenCalledWith(9);
    expect(document.getElementById('audio-player-reciter-list')).toBeNull();
  });

  it('renders empty search state with reset filters action', () => {
    renderPopover();
    fireEvent.click(screen.getByTestId('audio-reciter-trigger'));

    const searchInput = screen.getByPlaceholderText('Search reciter or style...');
    fireEvent.change(searchInput, { target: { value: 'zzzz-no-match' } });

    expect(screen.getByText('No reciters match your search')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Reset filters' }));

    const list = document.getElementById('audio-player-reciter-list') as HTMLElement;
    expect(within(list).getAllByRole('listitem')).toHaveLength(4);
  });

  it('renders loading skeleton while reciters are fetching', () => {
    vi.mocked(useAvailableReciters).mockReturnValue({
      reciters: [],
      activeReciter: undefined,
      stylesList: [],
      isLoading: true,
      error: null,
      mutate: mockMutate,
    });

    renderPopover();
    fireEvent.click(screen.getByTestId('audio-reciter-trigger'));

    expect(screen.getByRole('status')).toBeTruthy();
  });

  it('renders error fallback with Retry button when fetch fails', () => {
    vi.mocked(useAvailableReciters).mockReturnValue({
      reciters: [],
      activeReciter: undefined,
      stylesList: [],
      isLoading: false,
      error: new Error('Network error'),
      mutate: mockMutate,
    });

    renderPopover();
    fireEvent.click(screen.getByTestId('audio-reciter-trigger'));

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('Unable to load reciters right now')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(mockMutate).toHaveBeenCalledOnce();
  });

  it('renders a Dialog bottom sheet on mobile viewports and supports RTL direction', () => {
    vi.mocked(useIsMobile).mockReturnValue(true);
    vi.mocked(useDirection).mockReturnValue(Direction.RTL);

    renderPopover();
    fireEvent.click(screen.getByTestId('audio-reciter-trigger'));

    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('dir')).toBe('rtl');
    expect(document.getElementById('audio-player-reciter-list')).toBeTruthy();

    fireEvent.click(screen.getByLabelText('Close'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('keeps popover open on selection when shouldStayOpen is true (onboarding mode)', () => {
    renderPopover({ open: true, shouldStayOpen: true });

    const list = document.getElementById('audio-player-reciter-list') as HTMLElement;
    fireEvent.click(within(list).getByText('Mohamed Siddiq al-Minshawi'));

    expect(mockChangeReciter).toHaveBeenCalledWith(9);
    expect(document.getElementById('audio-player-reciter-list')).toBeTruthy();
  });

  it('responds to Reading Experience onboarding events to open, close, and advance steps', () => {
    const nextStep = vi.fn();
    const prevStep = vi.fn();
    vi.mocked(useOnboarding).mockReturnValue({
      isActive: true,
      activeStepGroup: OnboardingGroup.READING_EXPERIENCE,
      activeStepIndex: 2,
      nextStep,
      prevStep,
    } as never);

    renderPopover();

    fireEvent(window, new Event(OnboardingEvent.STEP_AFTER_AUDIO_PLAYER_TRIGGER));
    expect(nextStep).toHaveBeenCalledTimes(1);
    expect(document.getElementById('audio-player-reciter-list')).toBeTruthy();

    fireEvent(window, new Event(OnboardingEvent.STEP_AFTER_CHOOSING_RECITER_FROM_LIST));
    expect(nextStep).toHaveBeenCalledTimes(2);
    expect(document.getElementById('audio-player-reciter-list')).toBeNull();

    fireEvent(window, new Event(OnboardingEvent.STEP_AFTER_AUDIO_PLAYER_TRIGGER));
    fireEvent(window, new Event(OnboardingEvent.STEP_BEFORE_CHOOSING_RECITER_FROM_LIST));
    expect(prevStep).toHaveBeenCalledTimes(1);
    expect(document.getElementById('audio-player-reciter-list')).toBeNull();
  });
});
