import { useEffect, useSyncExternalStore } from "react";
import type { createBrowserStorage } from "./browserStorage.js";

export type ConsentChoice = "accepted" | "rejected";
type Store = ReturnType<typeof createBrowserStorage>;
const day = 86_400_000;

function parse(raw: string | null, days: number) {
    if (!raw) return null;
    try {
        const {choice, at} = JSON.parse(raw);
        if (choice !== "accepted" && choice !== "rejected") return null;
        if (!Number.isSafeInteger(at) || at < 0 || at > Date.now()) return null;
        return {choice: choice as ConsentChoice, expires: at + days * day};
    } catch {
        return null;
    }
}

export function useDecision(store: Store, maxAgeDays = 180) {
    const days = Number.isFinite(maxAgeDays) && maxAgeDays > 0 ? maxAgeDays : 180;
    function snapshot() {
        const raw = store.read();
        const decision = parse(raw, days);
        return decision && decision.expires > Date.now() ? raw : null;
    }

    const raw = useSyncExternalStore(store.subscribe, snapshot, () => undefined);
    const decision = parse(raw ?? null, days);
    const expires = decision?.expires;

    useEffect(() => {
        if (expires === undefined) return;
        // Long timeouts overflow in browsers. Recheck after sleep or tab restoration too.
        let timer: number;
        function schedule(deadline: number) {
            const remaining = deadline - Date.now();
            if (remaining <= 0) return store.refresh();
            timer = window.setTimeout(() => schedule(deadline), Math.min(remaining, 2_147_483_647));
        }
        schedule(expires);
        return () => window.clearTimeout(timer);
    }, [expires, store]);

    return raw === undefined ? undefined : decision?.choice ?? null;
}
