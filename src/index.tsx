"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import type { Ref } from "react";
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

type ConsentChoice = "accepted" | "rejected";

function Analytics({ gtmId }: Pick<CookieConsentProps, "gtmId">) {
    const id = normalizeGtmId(gtmId);
    return id ? <GoogleTagManager gtmId={id} /> : null;
}

type ConsentNoticeProps = {
    privacyPolicyUrl?: string;
    onChoice: (choice: ConsentChoice) => void;
    rejectRef: Ref<HTMLButtonElement>;
};

function ConsentNotice({ privacyPolicyUrl, onChoice, rejectRef }: ConsentNoticeProps) {
    const titleId = useId();
    const policyUrl = normalizePrivacyPolicyUrl(privacyPolicyUrl);

    return (
        <aside
            className="cookie-consent"
            aria-labelledby={titleId}
        >
            <h2 id={titleId}>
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
                    ref={rejectRef}
                    onClick={() => onChoice("rejected")}
                >
                    Reject analytics
                </button>

                <button
                    type="button"
                    className="cookie-consent-accept"
                    onClick={() => onChoice("accepted")}
                >
                    Accept analytics
                </button>
            </div>
        </aside>
    );
}

export function CookieConsent({ gtmId, storageKey, privacyPolicyUrl }: CookieConsentProps) {
    const consentStorage = getConsentStorage(storageKey?.trim() || "analytics-consent");
    const consent = useSyncExternalStore(
        consentStorage.subscribe,
        consentStorage.read,
        () => undefined,
    );
    const [preferencesOpen, setPreferencesOpen] = useState(false);
    const settingsRef = useRef<HTMLButtonElement>(null);
    const rejectRef = useRef<HTMLButtonElement>(null);
    const returnFocus = useRef(false);

    useEffect(() => {
        if (preferencesOpen) {
            rejectRef.current?.focus();
        } else if (returnFocus.current) {
            settingsRef.current?.focus();
            returnFocus.current = false;
        }
    }, [preferencesOpen, consent]);

    function choose(choice: ConsentChoice) {
        returnFocus.current = true;
        consentStorage.write(choice);
        setPreferencesOpen(false);
    }

    if (consent === undefined) return null;
    const showNotice = preferencesOpen || (consent !== "accepted" && consent !== "rejected");

    return (
        <>
            {consent === "accepted" && <Analytics gtmId={gtmId} />}
            {showNotice ? (
                <ConsentNotice
                    privacyPolicyUrl={privacyPolicyUrl}
                    onChoice={choose}
                    rejectRef={rejectRef}
                />
            ) : (
                <button
                    type="button"
                    className="cookie-consent-settings"
                    ref={settingsRef}
                    onClick={() => setPreferencesOpen(true)}
                >
                    Cookie settings
                </button>
            )}
        </>
    );
}

export default CookieConsent;
