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
        <CookieConsent
          gtmId={process.env.NEXT_PUBLIC_GTM_ID}
          storageKey="artist-club:analytics-consent"
          privacyPolicyUrl="/privacy"
        />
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

After a choice, a small Cookie settings button reopens the same notice.
Opening the notice does not change the stored choice; a new explicit choice
is required. The button restores keyboard focus when a choice is made.
Withdrawal currently records the new choice for subsequent page loads;
stopping already-running analytics in the current page is still outstanding
and must be completed before releasing this feature.

It loads Google Tag Manager only after acceptance and
only when the site supplies a GTM container ID in the form `GTM-<alphanumeric>`.
A missing or malformed ID does not load GTM, even if acceptance is stored.
This validates the format, not whether the container exists or what tags it runs.
Remove any separate unconditional
GTM loader. The stylesheet uses the site's `--brand-blue` and
`--brand-blue-light` variables when available.

Pass `privacyPolicyUrl` to provide a visible privacy or cookie policy link in
the notice before the visitor chooses. Set this to the actual policy URL for
each consuming site (a root-relative path or an HTTPS URL). An omitted, blank
or unsafe value displays no link; existing consumers remain compatible but
must configure the link to provide the detailed privacy information.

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

## Capability tests

The behaviour in `capability.json` is the acceptance contract, not a declaration
that every capability is implemented. Each use case has an explicitly titled
Playwright test. The tests exercise the built package in a small Next.js host
and intercept GTM with a deterministic fake script; no live analytics service is
called.

```sh
npm ci
npx playwright install chromium
npm test
```

`npm run test:capabilities` checks the one-to-one mapping between use cases and
test titles. `npm test` also builds the package and runs the browser tests.

The privacy link is implemented as the optional `privacyPolicyUrl` prop.
The fixture proposes two further additions to the public component props for testing
the as-yet unimplemented behaviour: `maxAgeDays` (consent age limit) and
`onConsentChange` (host notification of a
choice, including withdrawal). These are acceptance-test inputs, **not shipped
API options**. A versioned storage key separates consent for materially changed
purposes. The withdrawal test also checks the host can disable its synthetic
analytics and remove host-controlled test storage; it does not claim that
unmounting GTM can unload already-executed third-party code.

Tests for missing behaviour are intentionally not skipped or marked as expected
failures. Until the implementation is extended, a failing suite is expected.
