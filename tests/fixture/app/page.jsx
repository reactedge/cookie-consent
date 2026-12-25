import ConsentFixture from "./consent-fixture.jsx";

export default async function Page({searchParams}) {
    const params = await searchParams;
    return <ConsentFixture
        storageKey={params.key}
        gtmId={params.gtm === "missing" ? undefined : params.gtm ?? "GTM-FIXTURE"}
        privacyPolicyUrl={params.privacy === "missing" ? undefined : params.privacy ?? "/privacy"}
        standalone={params.standalone === "yes"}
        multiple={params.multiple === "yes"}
        maxAgeDays={params.maxAgeDays ? Number(params.maxAgeDays) : undefined}
    />;
}
