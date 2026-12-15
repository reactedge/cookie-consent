# @reactedge/cookie-consent

Install in a Next.js app using React 19.

```sh
npm install @reactedge/cookie-consent @next/third-parties@^16.4.6
```

The package includes compiled JavaScript and TypeScript declarations.
Import the component and stylesheet in the root layout and render it once
inside the body.

```tsx
import { CookieConsent } from "@reactedge/cookie-consent";
import "@reactedge/cookie-consent/styles.css";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <CookieConsent gtmId={process.env.NEXT_PUBLIC_GTM_ID} />
      </body>
    </html>
  );
}
```

The banner saves `accepted` or `rejected` in localStorage under
`analytics-consent`. It loads Google Tag Manager only after acceptance and
only when the site supplies a nonblank ID. Remove any separate unconditional
GTM loader. The stylesheet uses the site's `--brand-blue` and
`--brand-blue-light` variables when available.
