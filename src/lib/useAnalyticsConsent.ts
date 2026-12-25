import { useLayoutEffect, useRef } from "react";
import type { ConsentChoice } from "./decision.js";

export function useAnalyticsConsent(
    consent: ConsentChoice | null | undefined,
    gtmId: string | undefined,
    onConsentChange?: (choice: ConsentChoice) => void,
) {
    const previousChoice = useRef<ConsentChoice | null | undefined>(undefined);

    useLayoutEffect(() => {
        if (consent === undefined || previousChoice.current === consent) return;
        const withdrawing = previousChoice.current === "accepted" && consent !== "accepted";
        previousChoice.current = consent;
        // A running container survives React unmount. Hosts can stop their tags
        // synchronously. Otherwise discard the document after revocation.
        if (onConsentChange) {
            onConsentChange(consent ?? "rejected");
        } else if (withdrawing && gtmId) {
            window.location.reload();
        }
    }, [consent, onConsentChange, gtmId]);
}
