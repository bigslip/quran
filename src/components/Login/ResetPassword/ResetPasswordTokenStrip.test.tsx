/* eslint-disable react-func/max-lines-per-function */
import React from 'react';

import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import ResetPasswordForm from './ResetPasswordForm';

import { resetPassword } from '@/utils/auth/authRequests';

vi.mock('/public/icons/show.svg', () => ({ default: () => <svg data-testid="show-icon" /> }));
vi.mock('/public/icons/hide.svg', () => ({ default: () => <svg data-testid="hide-icon" /> }));
vi.mock('/public/icons/checkmark-icon.svg', () => ({
  default: () => <svg data-testid="checkmark-icon" />,
}));
vi.mock('/public/icons/close-icon.svg', () => ({
  default: () => <svg data-testid="close-icon" />,
}));
vi.mock('/public/icons/west.svg', () => ({ default: () => <svg data-testid="west-icon" /> }));

vi.mock('next/router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    query: {},
  }),
}));

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({ t: (key: string) => key }),
}));

vi.mock('@/utils/auth/authRequests', () => ({
  resetPassword: vi.fn(),
}));

vi.mock('@/utils/eventLogger', () => ({
  logFormSubmission: vi.fn(),
  logButtonClick: vi.fn(),
}));

vi.mock('@/dls/Toast/Toast', () => ({
  useToast: () => vi.fn(),
  ToastStatus: { Success: 'success' },
}));

describe('ResetPasswordForm token stripping', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState({ keep: true }, '', '/reset-password?token=secret-tok&lang=en');
  });

  afterEach(() => {
    cleanup();
    window.history.replaceState({}, '', '/');
  });

  it('captures token from URL, strips token from URL via replaceState while preserving state/params, and submits captured token', async () => {
    const replaceSpy = vi.spyOn(window.history, 'replaceState');
    vi.mocked(resetPassword).mockResolvedValue({ data: { success: true }, errors: {} } as any);

    render(<ResetPasswordForm />);

    await waitFor(() => {
      expect(replaceSpy).toHaveBeenCalledWith({ keep: true }, '', '/reset-password?lang=en');
    });
    expect(window.location.search).toBe('?lang=en');

    fireEvent.change(screen.getByPlaceholderText('new-password-placeholder'), {
      target: { value: 'Password123!' },
    });
    fireEvent.change(screen.getByPlaceholderText('confirm-new-password-placeholder'), {
      target: { value: 'Password123!' },
    });

    const confirmButton = screen.getByRole('button', { name: 'confirm' }) as HTMLButtonElement;
    await waitFor(() => expect(confirmButton.disabled).toBe(false));
    fireEvent.click(confirmButton);

    await waitFor(() => {
      expect(resetPassword).toHaveBeenCalledWith('Password123!', 'secret-tok');
    });
  });

  it('strips token from Next.js history.state url and as fields', async () => {
    window.history.replaceState(
      {
        keep: true,
        url: '/reset-password?token=secret-tok&lang=en',
        as: '/reset-password?token=secret-tok&lang=en',
      },
      '',
      '/reset-password?token=secret-tok&lang=en',
    );
    const replaceSpy = vi.spyOn(window.history, 'replaceState');

    render(<ResetPasswordForm />);

    await waitFor(() => {
      expect(replaceSpy).toHaveBeenCalledWith(
        {
          keep: true,
          url: '/reset-password?lang=en',
          as: '/reset-password?lang=en',
        },
        '',
        '/reset-password?lang=en',
      );
    });
  });
});
