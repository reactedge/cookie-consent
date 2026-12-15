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
        <CookieConsent gtmId={process.env.NEXT_PUBLIC_GTM_ID} storageKey="artist-club:analytics-consent" />
      </body>
    </html>
  );
}
```

The banner saves `accepted` or `rejected` in localStorage under the
optional `storageKey`. Omit it or pass a blank value to keep the default
`analytics-consent`. Use distinct keys for sites sharing an origin. Changing
the key prompts visitors again unless they already have a choice under the
new key. The banner never copies consent between keys.

It loads Google Tag Manager only after acceptance and
only when the site supplies a nonblank ID. Remove any separate unconditional
GTM loader. The stylesheet uses the site's `--brand-blue` and
`--brand-blue-light` variables when available.

## Packaging and publishing to npm

### Build and inspect the package

From the repository root, install the locked dependencies and preview the
files npm will include.

```sh
npm ci
npm pack --dry-run
```

Both `npm pack` and `npm publish` run `npm run build` automatically through
the `prepack` script. The build compiles TypeScript into JavaScript and
type declarations in `dist/`, then copies `src/styles.css` to `dist/styles.css`.
The tarball includes `dist/`, `package.json` and this README.

Run `npm pack` without `--dry-run` to create a local
`reactedge-cookie-consent-<version>.tgz` for testing in another app.

### Publish a release

1. Sign in with an npm account that can publish under the `@reactedge` scope.

   ```sh
   npm login
   npm whoami
   ```

2. Check that the version in `package.json` is the intended release and
   hasn't already been published. If you need a new version, commit your
   changes first, then run one of the following commands. By default,
   npm updates `package.json` and `package-lock.json`, creates a Git commit
   and tags it.

   ```sh
   npm version patch  # Bug fixes
   npm version minor  # Backward-compatible features
   npm version major  # Breaking changes
   ```

3. Preview the release and check the package name, version and file list.

   ```sh
   npm publish --dry-run
   ```

4. Publish to npm and verify the latest version. The `publishConfig.access`
   setting in `package.json` makes the package public.

   ```sh
   npm publish
   npm view @reactedge/cookie-consent version
   ```
