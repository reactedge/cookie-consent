import { useEffect, useMemo, useSyncExternalStore } from "react";
import { getConsentStorage } from "./browserStorage.js";
import { ConsentDecision, type ConsentChoice } from "./decision.js";

const MAX_TIMEOUT_MS = 2_147_483_647;

function watchExpiry(expiresAt: number, refresh: () => void) {
    let timer: number;
    function schedule() {
        const remaining = expiresAt - Date.now();
        if (remaining <= 0) return refresh();
        // Browser timers cannot handle an entire multi-month consent period.
        timer = window.setTimeout(schedule, Math.min(remaining, MAX_TIMEOUT_MS));
    }
    schedule();
    return () => window.clearTimeout(timer);
}

export function useDecision(storageKey?: string, maxAgeDays?: number) {
    const browserStorage = getConsentStorage(storageKey?.trim() || "analytics-consent");
    const readDecision = useMemo(() => {
        // React needs the same snapshot object until the record changes or expires.
        let previousValue: string | null = null;
        let decision: ConsentDecision | null = null;
        return () => {
            const value = browserStorage.read();
            if (value !== previousValue) {
                decision = ConsentDecision.fromStorage(value, maxAgeDays);
                previousValue = value;
            }
            return decision?.expired ? null : decision;
        };
    }, [browserStorage, maxAgeDays]);

    const decision = useSyncExternalStore(browserStorage.subscribe, readDecision, () => undefined);
    useEffect(() => {
        if (decision) return watchExpiry(decision.expiresAt, browserStorage.refresh);
    }, [decision, browserStorage]);

    function saveChoice(choice: ConsentChoice) {
        browserStorage.write(ConsentDecision.serialize(choice));
    }

    return {consent: decision ? decision.choice : decision, saveChoice};
}
