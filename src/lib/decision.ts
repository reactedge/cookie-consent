export type ConsentChoice = "accepted" | "rejected";

const DAY_MS = 86_400_000;
const DEFAULT_MAX_AGE_DAYS = 180;

function lifetimeMs(days = DEFAULT_MAX_AGE_DAYS) {
    return (Number.isFinite(days) && days > 0 ? days : DEFAULT_MAX_AGE_DAYS) * DAY_MS;
}

export class ConsentDecision {
    private constructor(
        readonly choice: ConsentChoice,
        readonly expiresAt: number,
    ) {}

    static serialize(choice: ConsentChoice): string {
        return JSON.stringify({choice, at: Date.now()});
    }

    static fromStorage(value: string | null, maxAgeDays?: number) {
        if (!value) return null;
        try {
            const {choice, at} = JSON.parse(value);
            if (choice !== "accepted" && choice !== "rejected") return null;
            if (!Number.isSafeInteger(at) || at < 0 || at > Date.now()) return null;

            return new ConsentDecision(choice, at + lifetimeMs(maxAgeDays));
        } catch {
            return null;
        }
    }

    get expired() {
        return Date.now() >= this.expiresAt;
    }
}
