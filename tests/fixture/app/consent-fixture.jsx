"use client";

import {useEffect, useState} from "react";
import {CookieConsent} from "../../../dist/index.js";

// The host callback exercises withdrawal of host-controlled test analytics.
// The fixture never contacts a real analytics service.
function consentChanged(choice) {
    window.fixtureConsent = choice;
    window.fixtureAnalyticsDisabled = choice !== "accepted";
    if (choice === "rejected") {
        localStorage.removeItem("fixture:analytics");
        document.cookie = "fixture_analytics=; Max-Age=0; Path=/";
    }
}

export default function ConsentFixture({storageKey, gtmId, privacyPolicyUrl, multiple, standalone, maxAgeDays}) {
    const [ready, setReady] = useState(false);
    const [count, setCount] = useState(0);
    useEffect(() => { setReady(true); }, []);
    const props = {
        storageKey,
        gtmId,
        privacyPolicyUrl,
        maxAgeDays,
        onConsentChange: standalone ? undefined : consentChanged,
    };

    return (
        <main data-testid="host" data-ready={ready}>
            <h1>Test website</h1>
            <button type="button" onClick={() => setCount(value => value + 1)}>Use website</button>
            <p role="status">Actions: {count}</p>
            <button type="button" onClick={() => window.dispatchEvent(new Event("fixture:track"))}>
                Record test analytics event
            </button>
            <section data-testid="consent-instance"><CookieConsent {...props} /></section>
            {multiple && <section data-testid="consent-instance"><CookieConsent {...props} /></section>}
        </main>
    );
}
