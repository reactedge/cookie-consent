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
          maxAgeDays={180}
        />
      </body>
    </html>
  );
}
```

### Remembering choices

The banner stores JSON with a `choice` (accepted or rejected) and `at` (Unix
milliseconds) under `storageKey`, defaulting to `analytics-consent`. Both
choices expire after 180 days by default. This is a configurable product
default. Set a positive `maxAgeDays` appropriate to your site. Opening settings
does not extend the period. Expiry is checked on load, while the page is open
and when returning to the tab. Undated legacy choices, malformed records and
future timestamps require a fresh choice. Plan for a new prompt on upgrade.

Use independent keys for sites sharing an origin. Change the key when
purposes materially change (for example `shop:analytics:v2`). The banner
never copies consent across keys. When storage is unavailable, the current
document can remember a choice in memory only.

### Withdrawal and host responsibilities

Cookie settings reopens the notice without changing the saved choice.
Withdrawal stops rendering the loader. Since removing a script component
cannot stop code that has already run, the default behaviour with a valid
GTM ID is to reload the page on withdrawal or loss of active consent.
This can discard unsaved input. A reload does not delete vendor cookies.

To avoid reloading, supply `onConsentChange` from a client component.
This replaces the reload. Your callback must synchronously stop active
tracking and remove the analytics cookies and storage your site controls.
Handle pending script loads as well. The callback reports the effective
permission on mount and on changes, including changes in other tabs.
Missing or expired consent maps to `rejected` for this callback. Do not
interpret it as evidence that the visitor clicked Reject. Make cleanup
idempotent and leave unrelated storage and the consent record intact.

Check each site's actual tags, network traffic and cookie domains and paths.
Test first visit, rejection, acceptance, withdrawal, reload and expiry.
Verify the privacy link and make sure settings remain accessible on mobile.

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

The fixture exercises host cleanup with a simulated tag and checks the
reload fallback separately. These tests cannot verify a deployed site's
GTM configuration, privacy notice or legal compliance.

## Troubleshooting

### Run Playwright on Ubuntu 20.04

If Playwright cannot install or launch its bundled Chromium, use an installed
Google Chrome or Chromium browser. From the repository root, run `npm ci` if
needed, then find the browser executable.

```sh
which google-chrome google-chrome-stable chromium chromium-browser
```

Use the path printed for your browser. The following setting applies to the
current terminal session. Run the full suite first to build the package.

```sh
export PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/google-chrome
npm test
```

The fixture imports the built package from `dist/`. Run `npm run build` after
editing widget source and before running Playwright directly.

### Inspect a capability

Use UI mode to select a test by its capability title, replay actions and
inspect DOM snapshots and network requests.

```sh
npx playwright test --ui
```

Use the Inspector to step through actions in a visible browser.

```sh
npx playwright test --debug
```

To debug only withdrawal, filter by part of the test title.

```sh
npx playwright test --debug -g "Stop further feature-managed"
```

To watch all browser tests without pausing, use `npx playwright test --headed`.
To run them without a visible browser, use `npx playwright test`.
