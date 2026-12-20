/* eslint-disable react-func/max-lines-per-function */
import { FC } from 'react';

import classNames from 'classnames';
import { useRouter } from 'next/router';

import VerificationCodeBase from './VerificationCodeBase';

import AuthHeader from '@/components/Login/AuthHeader';
import styles from '@/components/Login/login.module.scss';
import useAuthRedirect from '@/hooks/auth/useAuthRedirect';
import SignUpRequest from '@/types/auth/SignUpRequest';
import QueryParam from '@/types/QueryParam';
import { signUp } from '@/utils/auth/authRequests';
import { logFormSubmission } from '@/utils/eventLogger';
import { normalizeQueryParam, resolveSafeRedirect } from '@/utils/url';

interface Props extends React.HTMLAttributes<HTMLDivElement> {
  email: string;
  onBack: () => void;
  onResendCode: () => Promise<void>;
  signUpData: SignUpRequest;
  onSuccess?: () => void;
  handleSubmit?: (code: string) => Promise<void>;
}

const VerificationCodeForm: FC<Props> = ({
  email,
  onBack,
  onResendCode,
  signUpData,
  onSuccess,
  handleSubmit,
  className,
  ...props
}) => {
  const router = useRouter();

  const { redirectWithToken } = useAuthRedirect();
  const handleSubmitCode = async (code: string): Promise<void> => {
    logFormSubmission('verification_code_submit');

    const { data: response, errors } = await signUp({
      ...signUpData,
      verificationCode: code,
    });

    if (!response.success) {
      // Throw error to be caught by the VerificationCodeBase component
      throw new Error(errors?.verificationCode || 'Invalid verification code');
    }

    // If successful, call onSuccess callback or redirect
    if (onSuccess) {
      onSuccess();
    } else {
      // Default behavior: redirect back or to home
      const rawRedirect =
        normalizeQueryParam(router.query.redirect) ||
        normalizeQueryParam(router.query[QueryParam.REDIRECT_TO]);
      redirectWithToken(resolveSafeRedirect(rawRedirect), response?.token);
    }
  };

  return (
    <div {...props} className={classNames(styles.authContainer, className)}>
      <AuthHeader />
      <VerificationCodeBase
        email={email}
        onBack={onBack}
        onResendCode={onResendCode}
        onSubmitCode={handleSubmit || handleSubmitCode}
      />
    </div>
  );
};

export default VerificationCodeForm;
