// eslint-disable-next-line import/no-extraneous-dependencies
import * as matchers from '@testing-library/jest-dom/matchers';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import ReciterInfo from './ReciterInfo';

import Reciter from 'types/Reciter';

expect.extend(matchers);

vi.mock('src/xstate/AudioPlayerMachineContext', () => ({
  AudioPlayerMachineContext: {},
}));

vi.mock('@xstate/react', () => ({
  useSelector: vi.fn(() => false),
}));

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({ t: (key: string) => key, lang: 'en' }),
}));

vi.mock('next/router', () => ({
  useRouter: () => ({
    locale: 'en',
  }),
}));

vi.mock('@/icons/play-arrow.svg', () => ({
  default: () => <svg data-testid="play-icon" />,
}));

describe('ReciterInfo', () => {
  it('renders reciter info and spreads HTML attributes', () => {
    const mockReciter = {
      id: 1,
      translatedName: { name: 'Mishary Rashid' },
      bio: 'A famous reciter',
      profilePicture: 'mishary.jpg',
    } as Partial<Reciter> as Reciter;

    render(
      <ReciterInfo
        selectedReciter={mockReciter}
        data-testid="reciter-info"
        aria-label="Reciter Info"
      />,
    );

    const root = screen.getByTestId('reciter-info');
    expect(root).toBeInTheDocument();
    expect(root).toHaveAttribute('aria-label', 'Reciter Info');
    expect(screen.getByText('Mishary Rashid')).toBeInTheDocument();
  });

  it('sanitizes XSS payloads in reciter bio', () => {
    const mockReciter = {
      id: 2,
      translatedName: { name: 'Reciter' },
      bio: 'Bio <b>text</b><script>alert(1)</script><img src=x onerror=alert(1)>',
      profilePicture: 'pic.jpg',
    } as Partial<Reciter> as Reciter;

    const { container } = render(<ReciterInfo selectedReciter={mockReciter} />);
    expect(container.querySelector('b')?.textContent).toBe('text');
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img[onerror]')).toBeNull();
  });
});
