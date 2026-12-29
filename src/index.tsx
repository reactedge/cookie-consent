"use client";

import { useEffect, useRef, useState } from "react";
import { GoogleTagManager } from "@next/third-parties/google";
import { ConsentNotice, ConsentStatus } from "./ConsentNotice.js";
import type { ConsentChoice } from "./lib/decision.js";
import { normalizeGtmId } from "./lib/normalizeInputs.js";
import { useAnalyticsConsent } from "./lib/useAnalyticsConsent.js";
import { useDecision } from "./lib/useDecision.js";

export type CookieConsentProps = {
    gtmId?: string;
    storageKey?: string;
    maxAgeDays?: number;
    onConsentChange?: (choice: ConsentChoice) => void;
    /** Site-specific root-relative path or HTTPS URL, optionally with a cookie section fragment. */
    privacyPolicyUrl?: string;
};

export function CookieConsent({ gtmId, storageKey, privacyPolicyUrl, maxAgeDays, onConsentChange }: CookieConsentProps) {
    const {consent, saveChoice} = useDecision(storageKey, maxAgeDays);
    const containerId = normalizeGtmId(gtmId);
    useAnalyticsConsent(consent, containerId, onConsentChange);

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
        saveChoice(choice);
        setPreferencesOpen(false);
    }

    if (consent === undefined) return null;
    const showNotice = preferencesOpen || consent === null;

    return (
        <>
            {consent === "accepted" && containerId && <GoogleTagManager gtmId={containerId} />}
            {showNotice ? (
                <ConsentNotice
                    consent={consent}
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
                    <ConsentStatus choice={consent} />
                </button>
            )}
        </>
    );
}

export default CookieConsent;
