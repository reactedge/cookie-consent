// Each key has its own in-memory fallback when the browser blocks writes.
export function createBrowserStorage({ key }: { key: string }, unavailable: string) {
    const changeEvent = `cookie-consent:change:${key}`;
    let temporary: string | undefined;

    function read() {
        try {
            return temporary ?? localStorage.getItem(key);
        } catch {
            return unavailable;
        }
    }

    function write(value: string) {
        try {
            localStorage.setItem(key, value);
            temporary = undefined;
        } catch {
            temporary = value;
        }
        // Native storage events only reach other tabs.
        window.dispatchEvent(new Event(changeEvent));
    }

    function subscribe(refresh: () => void) {
        function onStorage(event: StorageEvent) {
            if (event.key === key || event.key === null) refresh();
        }
        window.addEventListener(changeEvent, refresh);
        window.addEventListener("storage", onStorage);
        return () => {
            window.removeEventListener(changeEvent, refresh);
            window.removeEventListener("storage", onStorage);
        };
    }

    return { read, write, subscribe, isTemporary: () => temporary !== undefined };
}
