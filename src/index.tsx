"use client";

import { useSyncExternalStore } from "react";
import { GoogleTagManager } from "@next/third-parties/google";
import { createBrowserStorage } from "./lib/browserStorage.js";

const consentStorage = createBrowserStorage("analytics-consent", "rejected");

export function CookieConsent({ gtmId }: { gtmId?: string }) {
    const consent = useSyncExternalStore(
        consentStorage.subscribe,
        consentStorage.read,
        () => undefined,
    );
    if (consent === undefined) return null;

    if (consent === "accepted") {
        const id = gtmId?.trim();
        return id ? <GoogleTagManager gtmId={id} /> : null;
    }

    if (consent === "rejected") return null;

    return (
        <aside
            className="cookie-consent"
            aria-labelledby="cookie-consent-title"
        >
            <h2 id="cookie-consent-title">
                Your privacy matters
            </h2>

            <p>
                We use optional analytics cookies to understand
                how visitors use our website and improve your
                experience.
            </p>

            <div className="cookie-consent-actions">
                <button
                    type="button"
                    className="cookie-consent-reject"
                    onClick={() => consentStorage.write("rejected")}
                >
                    Reject analytics
                </button>

                <button
                    type="button"
                    className="cookie-consent-accept"
                    onClick={() => consentStorage.write("accepted")}
                >
                    Accept analytics
                </button>
            </div>
        </aside>
    );
}

export default CookieConsent;
