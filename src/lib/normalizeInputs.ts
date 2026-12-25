export function normalizeGtmId(input: string | undefined): string | undefined {
    const id = input?.trim();
    return id && /^GTM-[A-Z0-9]+$/.test(id) ? id : undefined;
}

export function normalizePrivacyPolicyUrl(input: string | undefined): string | undefined {
    const url = input?.trim();
    if (!url || /[\s\\]/u.test(url)) return undefined;
    if (url.startsWith("/") && !url.startsWith("//")) return url;
    if (!url.startsWith("https://")) return undefined;

    try {
        const parsed = new URL(url);
        return parsed.username || parsed.password ? undefined : url;
    } catch {
        return undefined;
    }
}
