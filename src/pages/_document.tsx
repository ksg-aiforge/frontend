import Document, { Html, Head, Main, NextScript } from 'next/document';

// Favicon set of Dealmate (apps/dealmate/pages/_document.tsx); the web manifest is not ported.
class AiForgeDocument extends Document {
  render() {
    return (
      <Html lang="ru">
        <Head>
          <link rel="icon" href="/favicon.ico" sizes="any" />
          <link rel="icon" href="/favicon-32x32.png" type="image/png" sizes="32x32" />
          <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        </Head>
        <body>
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}

export default AiForgeDocument;
