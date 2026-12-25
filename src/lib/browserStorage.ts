// Each key has its own in-memory fallback when the browser blocks writes.
export function createBrowserStorage({ key }: { key: string }) {
    const changeEvent = `cookie-consent:change:${key}`;
    let temporary: string | undefined;

    function read() {
        try {
            return temporary ?? localStorage.getItem(key);
        } catch {
            return null;
        }
    }

    function write(value: string) {
        try {
            localStorage.setItem(key, value);
            temporary = undefined;
        } catch {
            temporary = value;
            // Do not leave a previously persisted acceptance behind on quota errors.
            try { localStorage.removeItem(key); } catch { /* Storage is blocked. */ }
        }
        refresh();
    }

    function refresh() {
        // Native storage events only reach other tabs.
        window.dispatchEvent(new Event(changeEvent));
    }

    function subscribe(refresh: () => void) {
        function onStorage(event: StorageEvent) {
            if (event.key !== key && event.key !== null) return;
            temporary = undefined;
            refresh();
        }
        window.addEventListener("pageshow", refresh);
        document.addEventListener("visibilitychange", refresh);
        window.addEventListener(changeEvent, refresh);
        window.addEventListener("storage", onStorage);
        return () => {
            window.removeEventListener("pageshow", refresh);
            document.removeEventListener("visibilitychange", refresh);
            window.removeEventListener(changeEvent, refresh);
            window.removeEventListener("storage", onStorage);
        };
    }

    return { read, write, refresh, subscribe, isTemporary: () => temporary !== undefined };
}
