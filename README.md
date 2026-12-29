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

The Cookie settings button and reopened notice show “✓ Analytics accepted”
or “✕ Analytics denied” while the saved choice is valid. Opening settings
leaves the choice unchanged.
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

### Privacy link in the site contract

Supply `privacyPolicyUrl` in the site's configuration and pass it to the
widget. The exported `CookieConsentProps` type describes the public contract.

```json
{
  "privacyPolicyUrl": "/legal/privacy#cookies"
}
```

```tsx
<CookieConsent gtmId={gtmId} privacyPolicyUrl={site.privacyPolicyUrl} />
```

The example path is site-specific. A root-relative path or an absolute HTTPS
URL can point directly to the cookies section. The widget has no default route.
The prop remains optional for existing integrations. Missing or unsafe values
hide the link, so check that the link appears and reaches a readable policy
before deploying each site. Visitors must be able to read it without accepting.

The banner explains how to withdraw and covers optional analytics only.
Check what the container actually runs. Review consent separately before
adding another optional purpose such as advertising.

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

## UK GDPR and PECR evidence map

This widget uses opt-in for optional analytics. PECR regulation 6 covers storing or accessing information on a visitor's device, including local storage. Check each technology separately. A limited statistical purposes exception exists. Do not assume a Google Tag Manager (GTM) container qualifies. UK GDPR applies to personal data processing. Document the lawful basis for each purpose.

Numbers refer to the current order of [capability use cases](capability.json). Match by [test title](tests/cookie-consent.spec.ts) when updating this table. The browser fixture simulates GTM. Passing it provides evidence about the widget only.

| Requirement or supporting control | Tests | Evidence from the fixture | Remaining site check |
| --- | --- | --- | --- |
| Prior choice under PECR reg 6 and affirmative action under UK GDPR Art 4(11) | 1, 2, 6, 7, 12 | No widget GTM load before acceptance, after rejection or when storage cannot be read. | Inspect requests and storage on first load, navigation and rejection. Include embedded content and independent scripts. |
| Clear information under PECR reg 6 and Arts 4(11), 7(3), 12–13 | 3 | Explains analytics and withdrawal before the choice. Opens the configured policy without recording a decision. | Verify the destination names the controller, purposes, recipients, storage lifetimes, rights and other applicable disclosures. |
| Freely given choice under Arts 4(11), 7(4) | 4, 5 | Compares choice presentation and checks site interaction after rejection. | Check key journeys stay available without pressure to accept. |
| Configuration safeguard | 8 | Invalid GTM IDs fail closed. | Check the actual container and tags. ID validation is an engineering check. |
| Demonstrating consent under Arts 5(2), 7(1) | 9 | Reload preserves the decision. The implementation stores a choice and timestamp. | **Evidence gap:** retain proportionate evidence of when and how permission was given, what the visitor saw, and any withdrawal. A mutable local value alone cannot reconstruct that history. |
| Specific purposes under Art 4(11) | 10, 11 | Keys isolate choices. | Verify key separation across sites. A single analytics choice cannot cover unrelated purposes such as advertising. |
| Withdrawal under Art 7(3) | 13, 14, 15 | Settings reopen, choices synchronise and a simulated host stops events and removes test storage. The fallback reloads the document. | Check withdrawal is as easy as acceptance. Test real requests, cookies, other tabs and vendor notifications. Address erasure obligations. A reload alone leaves cookies behind. |
| Continuing validity and changed purposes under Arts 4(11), 7 and ICO guidance | 16 | Expiry and a changed key prompt again. | Justify the interval and change keys when purposes change. The 180-day default is a product choice, not a statutory deadline. |
| Accessible information and controls supporting Arts 7(3), 12(1) | 17, 18, 19 | Tests cover keyboard focus, two viewport sizes and the current choice in the settings button’s accessible name. | Check screen readers, zoom, touch targets and overlap in the actual site. |

### Release evidence for each site

Record the site, build, container and notice versions, date, reviewer and outcomes. Use a clean browser profile. Capture redacted network and storage observations before choice, after rejection, after acceptance and after withdrawal. Repeat after reload. Track unresolved findings separately from the widget test result.

### ICO guidance

- [PECR rules](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/what-are-the-pecr-rules/) and [exceptions](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/what-are-the-exceptions/)
- [Valid consent](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/lawful-basis/consent/what-is-valid-consent/) and [keeping evidence](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/lawful-basis/consent/how-should-we-obtain-record-and-manage-consent/)
- [Managing consent for storage and access technologies](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/how-do-we-manage-consent-in-practice/)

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
