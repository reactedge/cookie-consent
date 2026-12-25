"use client";

import { useSyncExternalStore } from "react";
import { GoogleTagManager } from "@next/third-parties/google";
import { createBrowserStorage } from "./lib/browserStorage.js";
import { normalizeGtmId, normalizePrivacyPolicyUrl } from "./lib/consentConfig.js";

type CookieConsentProps = {
    gtmId?: string;
    storageKey?: string;
    privacyPolicyUrl?: string;
};

// Share temporary choices across mounts when localStorage blocks writes.
const stores = new Map<string, ReturnType<typeof createBrowserStorage>>();

function getConsentStorage(key: string) {
    const existing = stores.get(key);
    if (existing) return existing;

    const storage = createBrowserStorage({ key }, "rejected");
    if (typeof window !== "undefined") stores.set(key, storage);
    return storage;
}

export function CookieConsent({ gtmId, storageKey, privacyPolicyUrl }: CookieConsentProps) {
    const consentStorage = getConsentStorage(storageKey?.trim() || "analytics-consent");
    const consent = useSyncExternalStore(
        consentStorage.subscribe,
        consentStorage.read,
        () => undefined,
    );
    if (consent === undefined) return null;

    if (consent === "accepted") {
        const id = normalizeGtmId(gtmId);
        return id ? <GoogleTagManager gtmId={id} /> : null;
    }

    if (consent === "rejected") return null;

    const policyUrl = normalizePrivacyPolicyUrl(privacyPolicyUrl);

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
                {policyUrl && <>{" "}<a href={policyUrl}>Privacy policy</a>.</>}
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
