"use client";

import { useSyncExternalStore } from "react";
import { GoogleTagManager } from "@next/third-parties/google";

const storageKey = "analytics-consent";
const changeEvent = "reactedge:analytics-consent";

function subscribe(onChange: () => void) {
    window.addEventListener(changeEvent, onChange);
    return () => window.removeEventListener(changeEvent, onChange);
}

function updateConsent(value: "accepted" | "rejected") {
    localStorage.setItem(storageKey, value);
    window.dispatchEvent(new Event(changeEvent));
}

export function CookieConsent({ gtmId }: { gtmId?: string }) {
    const consent = useSyncExternalStore(
        subscribe,
        () => localStorage.getItem(storageKey),
        () => undefined,
    );

    // Keep the banner hidden during server rendering and hydration.
    if (consent === undefined || consent === "rejected") return null;

    if (consent === "accepted") {
        const id = gtmId?.trim();
        return id ? <GoogleTagManager gtmId={id} /> : null;
    }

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
                    onClick={() => updateConsent("rejected")}
                >
                    Reject analytics
                </button>

                <button
                    type="button"
                    className="cookie-consent-accept"
                    onClick={() => updateConsent("accepted")}
                >
                    Accept analytics
                </button>
            </div>
        </aside>
    );
}
