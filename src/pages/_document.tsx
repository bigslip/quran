import Document, { Html, Head, Main, NextScript, DocumentContext } from 'next/document';

import { getDir } from '@/utils/locale';
import THEME_BOOTSTRAP_SCRIPT from 'src/styles/themeBootstrapScript';

const DEFAULT_LOCALE = 'en';

class MyDocument extends Document {
  static async getInitialProps(ctx: DocumentContext) {
    const initialProps = await Document.getInitialProps(ctx);
    return { ...initialProps, locale: ctx?.locale || DEFAULT_LOCALE };
  }

  render = () => (
    <Html dir={getDir(this.props.locale)} lang={this.props.locale}>
      <Head />
      <body>
        <script
          // eslint-disable-next-line react/no-danger -- Static trusted pre-paint theme bootstrap script with no user input
          dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }}
        />
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}

export default MyDocument;
