import {expect, test, type Page} from "@playwright/test";

const defaultKey = "analytics-consent";
const localOrigin = "http://127.0.0.1:4173";
const fakeGtm = `
    window.fixtureGtmLoaded = true;
    window.fixtureAnalyticsEvents = 0;
    localStorage.setItem("fixture:analytics", "yes");
    document.cookie = "fixture_analytics=1; Path=/";
    window.addEventListener("fixture:track", () => {
        if (!window.fixtureAnalyticsDisabled) window.fixtureAnalyticsEvents++;
    });
`;

const notice = (page: Page) => page.getByRole("complementary", {name: "Your privacy matters"});
const accept = (page: Page) => page.getByRole("button", {name: "Accept analytics", exact: true});
const reject = (page: Page) => page.getByRole("button", {name: "Reject analytics", exact: true});
const settings = (page: Page) => page.getByTestId("consent-instance").getByRole("button", {
    name: /(cookie|analytics|privacy|consent).*(settings|preferences)|manage.*(cookie|analytics|privacy|consent)/i,
});
const gtmScripts = (page: Page) => page.locator('script[src*="googletagmanager.com/gtm.js"]');

async function hydrated(page: Page) {
    await expect(page.getByTestId("host")).toHaveAttribute("data-ready", "true");
}

async function open(page: Page, params: Record<string, string> = {}) {
    await page.goto("/?" + new URLSearchParams(params));
    await hydrated(page);
}

async function reload(page: Page) {
    await page.reload();
    await hydrated(page);
}

async function noAnalytics(page: Page) {
    // Let React commit and Next process its afterInteractive scripts before
    // checking that no analytics script appeared or was requested.
    await page.evaluate(() => new Promise<void>(resolve => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    }));
    await expect(gtmScripts(page)).toHaveCount(0);
    expect(await page.evaluate(() => Reflect.get(window, "fixtureGtmLoaded"))).toBeUndefined();
    expect(await page.evaluate(() => performance.getEntriesByType("resource")
        .some(entry => entry.name.includes("googletagmanager.com/gtm.js")))).toBe(false);
}

async function analyticsLoaded(page: Page) {
    await expect.poll(() => page.evaluate(() => Reflect.get(window, "fixtureGtmLoaded"))).toBe(true);
    await expect(gtmScripts(page).first()).toHaveAttribute("src", /id=GTM-FIXTURE/);
}

async function recorded(page: Page, key: string) {
    return page.evaluate(key => localStorage.getItem(key), key);
}

test.beforeEach(async ({context}) => {
    await context.route("**/*", async route => {
        const url = new URL(route.request().url());
        if (url.origin === localOrigin) {
            await route.continue();
        } else if (url.hostname === "www.googletagmanager.com" && url.pathname === "/gtm.js") {
            await route.fulfill({contentType: "application/javascript", body: fakeGtm});
        } else {
            // No third-party analytics, fonts or external services in these tests.
            await route.abort();
        }
    });
});

test("Keep optional analytics disabled during server rendering and until the visitor has explicitly accepted analytics.", async ({page, request}) => {
    const response = await request.get("/");
    expect(response.ok()).toBe(true);
    const html = await response.text();
    expect(html).not.toMatch(/<script[^>]+src=["'][^"']*googletagmanager\.com/i);
    expect(html).not.toMatch(/<script[^>]+id=["']_next-gtm-init/i);

    await open(page);
    await expect(notice(page)).toBeVisible();
    await noAnalytics(page);
    await page.getByRole("button", {name: "Use website"}).click();
    await expect(page.getByRole("status")).toHaveText("Actions: 1");
    await noAnalytics(page);
});

test("Display the consent notice when the visitor has no valid recorded analytics choice.", async ({page}) => {
    await open(page);
    await expect(notice(page)).toBeVisible();
    await page.evaluate(key => localStorage.setItem(key, "unknown-choice"), defaultKey);
    await reload(page);
    await expect(notice(page)).toBeVisible();
    await noAnalytics(page);
});

test("Explain optional analytics and how to withdraw consent before a choice, with a link to the site's privacy policy when configured.", async ({page}) => {
    await test.step("Display the configured link before consent", async () => {
        await open(page);
        await expect(notice(page)).toContainText(/optional analytics cookies/i);
        await expect(notice(page)).toContainText(/improve/i);
        await expect(notice(page)).toContainText(/withdraw consent at any time in Cookie settings/i);
        const link = notice(page).getByRole("link", {name: /privacy|cookie/i});
        await expect(link).toBeVisible();
        await expect(link).toHaveAttribute("href", "/privacy");
        expect(await recorded(page, defaultKey)).toBeNull();
        await noAnalytics(page);
        await link.click();
        await expect(page.getByRole("heading", {name: "Analytics privacy information"})).toBeVisible();
        expect(await recorded(page, defaultKey)).toBeNull();
        await noAnalytics(page);
    });

    await test.step("Allow a configured external HTTPS policy", async () => {
        await open(page, {privacy: "https://example.org/legal/privacy-notice#cookies"});
        await expect(notice(page).getByRole("link", {name: /privacy|cookie/i}))
            .toHaveAttribute("href", "https://example.org/legal/privacy-notice#cookies");
    });

    await test.step("Keep old consumers compatible and reject unsafe links", async () => {
        for (const privacy of ["missing", "  ", "javascript:alert(1)", "//example.org/privacy", "/\t/example.org/privacy"]) {
            await open(page, {privacy});
            await expect(notice(page)).toBeVisible();
            await expect(notice(page).getByRole("link", {name: /privacy|cookie/i})).toHaveCount(0);
        }
    });
});

test("Present equally accessible and comparably prominent options to accept or reject optional analytics without preselecting acceptance.", async ({page}) => {
    await open(page);
    await expect(accept(page)).toBeVisible();
    await expect(reject(page)).toBeVisible();
    await expect(accept(page)).toBeEnabled();
    await expect(reject(page)).toBeEnabled();
    const [yesBox, noBox] = await Promise.all([accept(page).boundingBox(), reject(page).boundingBox()]);
    expect(yesBox).not.toBeNull();
    expect(noBox).not.toBeNull();
    const yesArea = yesBox!.width * yesBox!.height;
    const noArea = noBox!.width * noBox!.height;
    expect(Math.min(yesArea, noArea) / Math.max(yesArea, noArea)).toBeGreaterThanOrEqual(0.8);
    await expect(accept(page)).toHaveCSS("font-size", await reject(page).evaluate(el => getComputedStyle(el).fontSize));
    await expect(accept(page)).not.toHaveAttribute("aria-pressed", "true");
    expect(await recorded(page, defaultKey)).toBeNull();
    await noAnalytics(page);
});

test("Allow visitors to continue using the website after rejecting optional analytics.", async ({page}) => {
    await open(page);
    await reject(page).click();
    await expect(notice(page)).toHaveCount(0);
    await page.getByRole("button", {name: "Use website"}).click();
    await expect(page.getByRole("status")).toHaveText("Actions: 1");
    await noAnalytics(page);
});

test("Keep Google Tag Manager unloaded when the visitor rejects optional analytics.", async ({page}) => {
    await open(page);
    await reject(page).click();
    await expect(notice(page)).toHaveCount(0);
    expect(await recorded(page, defaultKey)).not.toBeNull();
    await noAnalytics(page);
    await reload(page);
    await expect(notice(page)).toHaveCount(0);
    await noAnalytics(page);
});

test("Load Google Tag Manager only when valid analytics consent exists and the site provides a nonblank Google Tag Manager identifier.", async ({page}) => {
    await open(page, {gtm: "  GTM-FIXTURE  "});
    await noAnalytics(page);
    await accept(page).click();
    await analyticsLoaded(page);
    await expect(notice(page)).toHaveCount(0);
});

test("Keep Google Tag Manager unloaded when the site does not provide a valid identifier, even when analytics consent exists.", async ({page}) => {
    for (const [index, gtm] of ["missing", "  ", "invalid", "GTM-", "G-EXAMPLE"].entries()) {
        await test.step("Missing or invalid identifier " + index, async () => {
            await open(page, {key: "identifier:" + index, gtm});
            await accept(page).click();
            await expect(notice(page)).toHaveCount(0);
            await noAnalytics(page);
        });
    }
});

test("Remember the visitor's valid acceptance or rejection across page reloads when browser storage is available.", async ({page}) => {
    await test.step("Remember acceptance", async () => {
        await open(page, {key: "remember:yes"});
        await accept(page).click();
        await analyticsLoaded(page);
        expect(await recorded(page, "remember:yes")).not.toBeNull();
        await reload(page);
        await expect(notice(page)).toHaveCount(0);
        await analyticsLoaded(page);
    });
    await test.step("Remember rejection", async () => {
        await open(page, {key: "remember:no"});
        await reject(page).click();
        expect(await recorded(page, "remember:no")).not.toBeNull();
        await reload(page);
        await expect(notice(page)).toHaveCount(0);
        await noAnalytics(page);
    });
});

test("Allow integrators to configure an independent consent storage key and use the default key when none is provided.", async ({page}) => {
    await open(page, {key: "configured:consent"});
    await reject(page).click();
    expect(await recorded(page, "configured:consent")).not.toBeNull();
    expect(await recorded(page, defaultKey)).toBeNull();

    await open(page);
    await reject(page).click();
    expect(await recorded(page, defaultKey)).not.toBeNull();
    await open(page, {key: "  "});
    await expect(notice(page)).toHaveCount(0);
    await noAnalytics(page);
});

test("Keep consent choices independent across different storage keys without copying a previous decision to a new key.", async ({page}) => {
    await open(page, {key: "directory:a"});
    await accept(page).click();
    await analyticsLoaded(page);
    await open(page, {key: "directory:b"});
    await expect(notice(page)).toBeVisible();
    expect(await recorded(page, "directory:b")).toBeNull();
    await noAnalytics(page);
    await reject(page).click();
    await open(page, {key: "directory:a"});
    await analyticsLoaded(page);
    await open(page, {key: "directory:b"});
    await expect(notice(page)).toHaveCount(0);
    await noAnalytics(page);
});

test("Keep optional analytics disabled when the browser prevents consent storage from being read and no explicit current choice is available.", async ({page}) => {
    await page.addInitScript(key => {
        const original = Storage.prototype.getItem;
        Storage.prototype.getItem = function (name) {
            if (name === key) throw new DOMException("Storage unavailable", "SecurityError");
            return original.call(this, name);
        };
    }, defaultKey);
    await open(page);
    await noAnalytics(page);
    await page.getByRole("button", {name: "Use website"}).click();
    await expect(page.getByRole("status")).toHaveText("Actions: 1");
    await noAnalytics(page);
});

test("Synchronise consent changes across mounted instances and browser tabs sharing the same origin and consent storage key.", async ({page, context}) => {
    await open(page, {key: "shared", multiple: "yes"});
    const other = await context.newPage();
    try {
        await open(other, {key: "shared"});
        await expect(notice(page)).toHaveCount(2);
        await expect(notice(other)).toBeVisible();
        await reject(page).last().click();
        await expect(notice(page)).toHaveCount(0);
        await expect(notice(other)).toHaveCount(0);
        await noAnalytics(other);
    } finally {
        await other.close();
    }
});

test("Allow visitors to reopen their analytics preferences and withdraw or change their choice as easily as they initially made it.", async ({page}) => {
    await open(page);
    await reject(page).click();
    await expect(settings(page)).toBeVisible();
    const rejected = await recorded(page, defaultKey);
    await settings(page).click();
    await expect(accept(page)).toBeVisible();
    await expect(reject(page)).toBeVisible();
    expect(await recorded(page, defaultKey)).toBe(rejected);
    await noAnalytics(page);

    await accept(page).click();
    await analyticsLoaded(page);
    const accepted = await recorded(page, defaultKey);
    await settings(page).click();
    await expect(reject(page)).toBeVisible();
    expect(await recorded(page, defaultKey)).toBe(accepted);
    await expect(gtmScripts(page)).toHaveCount(1);

    await reject(page).click();
    expect(await recorded(page, defaultKey)).not.toBe(accepted);
    await reload(page);
    await noAnalytics(page);
    await expect(settings(page)).toBeVisible();
});

test("Stop further feature-managed optional analytics following withdrawal and allow the host to disable associated tags and remove optional analytics storage under its control.", async ({page, context}) => {
    await open(page);
    await accept(page).click();
    await analyticsLoaded(page);
    await page.getByRole("button", {name: "Record test analytics event"}).click();
    expect(await page.evaluate(() => Reflect.get(window, "fixtureAnalyticsEvents"))).toBe(1);
    expect(await recorded(page, "fixture:analytics")).toBe("yes");
    expect((await context.cookies()).some(cookie => cookie.name === "fixture_analytics")).toBe(true);

    await expect(settings(page)).toBeVisible();
    await settings(page).click();
    await reject(page).click();
    await expect.poll(() => page.evaluate(() => Reflect.get(window, "fixtureAnalyticsDisabled"))).toBe(true);
    expect(await recorded(page, "fixture:analytics")).toBeNull();
    expect((await context.cookies()).some(cookie => cookie.name === "fixture_analytics")).toBe(false);
    await page.getByRole("button", {name: "Record test analytics event"}).click();
    expect(await page.evaluate(() => Reflect.get(window, "fixtureAnalyticsEvents"))).toBe(1);
    await test.step("Withdraw from another tab", async () => {
        await settings(page).click();
        await accept(page).click();
        const other = await context.newPage();
        try {
            await open(other);
            await analyticsLoaded(other);
            await settings(other).click();
            await reject(other).click();
            await expect.poll(() => page.evaluate(() => Reflect.get(window, "fixtureAnalyticsDisabled"))).toBe(true);
        } finally {
            await other.close();
        }
    });
    await test.step("Without a host hook, stop the running document", async () => {
        await open(page, {key: "standalone", standalone: "yes"});
        await accept(page).click();
        await analyticsLoaded(page);
        await settings(page).click();
        await Promise.all([page.waitForEvent("framenavigated", frame => frame === page.mainFrame()), reject(page).click()]);
        await hydrated(page);
        await noAnalytics(page);
    });
    await reload(page);
    await noAnalytics(page);
});

test("Request a fresh choice before enabling optional analytics when recorded consent has expired or the purposes covered by it have materially changed.", async ({page}) => {
    await test.step("Undated legacy acceptance requires a new choice", async () => {
        await open(page, {key: "legacy"});
        await page.evaluate(() => localStorage.setItem("legacy", "accepted"));
        await reload(page);
        await expect(notice(page)).toBeVisible();
        await noAnalytics(page);
    });
    await test.step("Expire in an open tab", async () => {
        await open(page, {key: "open", maxAgeDays: "0.00003"});
        await accept(page).click();
        await analyticsLoaded(page);
        await expect(notice(page)).toBeVisible();
        await expect.poll(() => recorded(page, "fixture:analytics")).toBeNull();
        expect(await page.evaluate(() => Reflect.get(window, "fixtureAnalyticsDisabled"))).toBe(true);
    });
    await test.step("Expired consent", async () => {
        await page.clock.setFixedTime(new Date("2026-01-01T12:00:00Z"));
        await open(page, {key: "expiry", maxAgeDays: "1"});
        await accept(page).click();
        await analyticsLoaded(page);
        await page.clock.setFixedTime(new Date("2026-01-03T12:00:00Z"));
        await reload(page);
        await expect.soft(notice(page)).toBeVisible();
        await expect.soft(gtmScripts(page)).toHaveCount(0);
    });
    await test.step("Material change of purpose uses a versioned key", async () => {
        await open(page, {key: "purposes:v1"});
        await accept(page).click();
        await analyticsLoaded(page);
        await open(page, {key: "purposes:v2"});
        await expect(notice(page)).toBeVisible();
        await noAnalytics(page);
    });
});

test("Make the consent choices and preference controls operable with a keyboard and understandable to assistive technology.", async ({page}) => {
    await open(page);
    await expect(notice(page)).toBeVisible();
    await reject(page).focus();
    await expect(reject(page)).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(accept(page)).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(reject(page)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(notice(page)).toHaveCount(0);
    await expect(settings(page)).toBeVisible();
    await expect(settings(page)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(notice(page)).toBeVisible();
    await expect(reject(page)).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(accept(page)).toBeFocused();
});

test("Keep consent choices readable and usable on narrow and wide screens without preventing access to the website.", async ({page}) => {
    await open(page);
    for (const width of [320, 375, 1280]) {
        await test.step("Viewport " + width, async () => {
            await page.setViewportSize({width, height: width === 320 ? 568 : 800});
            await expect(notice(page)).toBeInViewport({ratio: 1});
            await expect(notice(page).getByRole("link", {name: "Privacy policy"})).toBeInViewport({ratio: 1});
            await expect(accept(page)).toBeInViewport();
            await expect(reject(page)).toBeInViewport();
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
            await page.getByRole("button", {name: "Use website"}).click();
        });
    }
    await expect(page.getByRole("status")).toHaveText("Actions: 3");
    await noAnalytics(page);
});

test("Show the current analytics preference on the Cookie settings button and in the reopened notice, with a tick for acceptance and a cross for rejection.", async ({page}) => {
    await open(page);
    await expect(notice(page)).not.toContainText(/Analytics (accepted|denied)/);

    for (const [button, symbol, label] of [
        [reject(page), "✕", "Analytics denied"],
        [accept(page), "✓", "Analytics accepted"],
    ] as const) {
        await button.click();
        await expect(settings(page)).toContainText(`${symbol} ${label}`);
        await reload(page);
        await expect(settings(page)).toHaveAccessibleName(`Cookie settings ${label}`);
        await settings(page).click();
        await expect(notice(page)).toContainText(`${symbol} ${label}`);
    }
});
