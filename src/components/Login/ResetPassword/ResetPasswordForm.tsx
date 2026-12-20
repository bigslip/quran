import React, { useEffect, useState } from 'react';

import classNames from 'classnames';
import { useRouter } from 'next/router';
import useTranslation from 'next-translate/useTranslation';

import AuthHeader from '../AuthHeader';
import BackButton from '../BackButton';
import styles from '../login.module.scss';
import getFormErrors, { ErrorType } from '../SignUpForm/errors';
import getPasswordFields from '../SignUpForm/PasswordFields';

import Button, { ButtonShape, ButtonSize, ButtonType } from '@/components/dls/Button/Button';
import FormBuilder from '@/components/FormBuilder/FormBuilder';
import { FormBuilderFormField } from '@/components/FormBuilder/FormBuilderTypes';
import { ToastStatus, useToast } from '@/dls/Toast/Toast';
import QueryParam from '@/types/QueryParam';
import { resetPassword } from '@/utils/auth/authRequests';
import { logButtonClick, logFormSubmission } from '@/utils/eventLogger';
import { getLoginNavigationUrl } from '@/utils/navigation';
import { normalizeQueryParam } from '@/utils/url';

const getInitialToken = (queryToken?: string | string[]): string => {
  const fromQuery = normalizeQueryParam(queryToken);
  if (fromQuery) return fromQuery;
  if (typeof window !== 'undefined') {
    return new URLSearchParams(window.location.search).get(QueryParam.TOKEN) || '';
  }
  return '';
};

const stripTokenFromHistoryUrl = (rawUrl: unknown): unknown => {
  if (typeof rawUrl !== 'string') return rawUrl;
  try {
    const parsed = new URL(rawUrl, 'http://localhost');
    if (!parsed.searchParams.has(QueryParam.TOKEN)) return rawUrl;
    parsed.searchParams.delete(QueryParam.TOKEN);
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return rawUrl;
  }
};

const sanitizeHistoryState = (state: unknown): unknown => {
  if (!state || typeof state !== 'object' || Array.isArray(state)) {
    return state;
  }
  const nextState: Record<string, unknown> = { ...(state as Record<string, unknown>) };
  if ('url' in nextState) {
    nextState.url = stripTokenFromHistoryUrl(nextState.url);
  }
  if ('as' in nextState) {
    nextState.as = stripTokenFromHistoryUrl(nextState.as);
  }
  return nextState;
};

const ResetPasswordForm: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  ...props
}) => {
  const { t } = useTranslation('login');
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [token, setToken] = useState<string>(() =>
    getInitialToken(router.query?.[QueryParam.TOKEN]),
  );
  const toast = useToast();

  useEffect(() => {
    const queryToken = normalizeQueryParam(router.query?.[QueryParam.TOKEN]);
    if (queryToken) {
      setToken(queryToken);
    }
    if (typeof window === 'undefined') return;
    const currentUrl = new URL(window.location.href);
    if (currentUrl.searchParams.has(QueryParam.TOKEN)) {
      const searchToken = currentUrl.searchParams.get(QueryParam.TOKEN) || '';
      if (!queryToken && searchToken) {
        setToken(searchToken);
      }
      currentUrl.searchParams.delete(QueryParam.TOKEN);
      const cleanUrl = `${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`;
      window.history.replaceState(sanitizeHistoryState(window.history.state), '', cleanUrl);
    }
  }, [router.query]);

  const formFields: FormBuilderFormField[] = getPasswordFields(
    t,
    'new-password-placeholder',
    'confirm-new-password-placeholder',
  );

  const handleSubmit = async (values: { password: string; confirmPassword: string }) => {
    logFormSubmission('reset_password');
    setGeneralError(null);
    try {
      if (values.password !== values.confirmPassword) {
        return getFormErrors(t, ErrorType.MISMATCH);
      }

      setIsSubmitting(true);
      const { data: response, errors } = await resetPassword(values.password, token);

      if (!response.success) {
        setIsSubmitting(false);
        if (errors.token) {
          setGeneralError(t('errors.expiredRequest'));
        }
        return getFormErrors(t, ErrorType.API, errors);
      }

      toast(t('reset-password-success'), { status: ToastStatus.Success });
      router.push(getLoginNavigationUrl());
      return undefined;
    } catch (error) {
      setIsSubmitting(false);
      return getFormErrors(t, ErrorType.RESET_PASSWORD);
    }
  };

  const handleBack = () => {
    logButtonClick('reset_password_back');
    router.push(getLoginNavigationUrl());
  };

  const renderAction = (buttonProps) => (
    <Button
      {...buttonProps}
      block
      size={ButtonSize.Small}
      shape={ButtonShape.Pill}
      type={ButtonType.Success}
      className={classNames(styles.submitButton, styles.smallMarginTop)}
    >
      {t('confirm')}
    </Button>
  );

  return (
    <div {...props} className={classNames(styles.outerContainer, className)}>
      <div className={styles.authContainer}>
        <AuthHeader />
        <h1 className={styles.authTitle}>{t('set-new-password')}</h1>
        <div className={styles.formContainer}>
          {generalError && (
            <div className={styles.generalError} aria-live="polite">
              {generalError}
            </div>
          )}

          <FormBuilder
            formFields={formFields}
            onSubmit={handleSubmit}
            renderAction={renderAction}
            isSubmitting={isSubmitting}
          />
          <BackButton onClick={handleBack} />
        </div>
      </div>
    </div>
  );
};

export default ResetPasswordForm;
