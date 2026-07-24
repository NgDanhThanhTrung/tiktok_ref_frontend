import { Html, Head, Main, NextScript } from 'next/document';

export default function Document() {
  return (
    <Html lang="vi">
      <Head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>CrossLink - Hệ thống chéo link tương tác</title>
        <meta name="description" content="Hệ thống chéo link tương tác mạng xã hội" />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
