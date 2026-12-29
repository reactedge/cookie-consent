import { useId, type Ref } from "react";
import type { ConsentChoice } from "./lib/decision.js";
import { normalizePrivacyPolicyUrl } from "./lib/normalizeInputs.js";

export function ConsentStatus({choice}: {choice: ConsentChoice}) {
    const accepted = choice === "accepted";
    return (
        <span className="cookie-consent-status">
            <span aria-hidden="true">{accepted ? "✓" : "✕"}</span>{" "}
            {accepted ? "Analytics accepted" : "Analytics denied"}
        </span>
    );
}

type ConsentNoticeProps = {
    consent: ConsentChoice | null;
    privacyPolicyUrl?: string;
    onChoice: (choice: ConsentChoice) => void;
    rejectRef: Ref<HTMLButtonElement>;
};

export function ConsentNotice({ consent, privacyPolicyUrl, onChoice, rejectRef }: ConsentNoticeProps) {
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
                We use optional analytics cookies to see how people use this site and improve it.
                You can withdraw consent at any time in Cookie settings.
                {policyUrl && <>{" "}<a href={policyUrl}>Privacy policy</a>.</>}
            </p>

            {consent && <ConsentStatus choice={consent} />}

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
