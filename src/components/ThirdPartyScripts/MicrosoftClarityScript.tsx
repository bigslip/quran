import React from 'react';

import Script from 'next/script';

const CLARITY_TRACKING_CODE = process.env.NEXT_PUBLIC_CLARITY_TRACKING_CODE;
const ENABLE_MICROSOFT_CLARITY = process.env.NEXT_PUBLIC_ENABLE_MICROSOFT_CLARITY === 'true';
const VALID_CLARITY_CODE_REGEX = /^[a-zA-Z0-9]{6,20}$/;

const MicrosoftClarityScript = () => {
  if (
    !ENABLE_MICROSOFT_CLARITY ||
    !CLARITY_TRACKING_CODE ||
    !VALID_CLARITY_CODE_REGEX.test(CLARITY_TRACKING_CODE)
  ) {
    return <></>;
  }
  return (
    <Script id="microsoft-clarity-script-code">
      {`(function(c,l,a,r,i,t,y){
        c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
        t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
        y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
    })(window, document, "clarity", "script", ${JSON.stringify(CLARITY_TRACKING_CODE)});`}
    </Script>
  );
};

export default MicrosoftClarityScript;
