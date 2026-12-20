/* eslint-disable i18next/no-literal-string */
import Script from 'next/script';

const ANALYTICS_ID = process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS_ID;
const ENABLE_ANALYTICS = process.env.NEXT_PUBLIC_VERCEL_ENV === 'production';
const VALID_GA_ID_REGEX = /^(?:(?:G|GT)-[A-Z0-9]{4,16}|AW-\d{6,14}|UA-\d{4,10}-\d{1,4})$/;

const GoogleAnalyticsScript = () => {
  if (!ENABLE_ANALYTICS || !ANALYTICS_ID || !VALID_GA_ID_REGEX.test(ANALYTICS_ID)) {
    return <></>;
  }

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ANALYTICS_ID)}`}
        strategy="lazyOnload"
        id="google-analytics-script-url"
      />
      <Script id="google-analytics-script-code">
        {`window.dataLayer = window.dataLayer || [];
         function gtag(){dataLayer.push(arguments);}
         gtag('js', new Date());
         gtag('config', ${JSON.stringify(ANALYTICS_ID)}, {
            page_path: window.location.pathname,
         });`}
      </Script>
    </>
  );
};

export default GoogleAnalyticsScript;
