/** @internal */
export interface OnboardingSession {
    id: string;
    object: "onboarding_session";
    account_id: string;
    client_secret: string;
    steps: string[];
    return_url: string | null;
    expires_at: number;
    livemode: boolean;
}
/**
 * Lifecycle status of an individual onboarding step.
 *
 * - `pending` — not yet started.
 * - `in_progress` — started but not yet submitted.
 * - `completed` — submitted and accepted by the API.
 * - `failed` — submitted but rejected; the step is open for retry.
 */
export type StepStatus = "pending" | "in_progress" | "completed" | "failed";
/**
 * Canonical {@link StepStatus} values. Use this map rather than hardcoding
 * literals when branching on step state.
 */
export declare const STEP_STATUS: Record<string, StepStatus>;
/**
 * A single onboarding step (e.g. phone verification, personal info, payouts).
 * frame-js builds these from the bootstrap response's ordered step keys.
 */
export interface AccountStep {
    /** Stable step key (e.g. `phone_verification`, `personal_info`, `payouts`). */
    key: string;
    /** Step lifecycle status. */
    status: StepStatus;
    /** Human-readable step name, safe to surface to the merchant. */
    label: string;
    /** Field IDs collected by this step. */
    fields: string[];
    /** Field IDs currently required. Empty means every field in `fields` is required. */
    currently_due: string[];
}
/**
 * The Frame account resource returned at each successful step completion and
 * at flow completion. Passed to `onSuccess` and `onStepComplete`.
 *
 * Field-level details (status enums, capability shapes, profile schema) live
 * with the OpenAPI reference for `GET /accounts/{id}`.
 */
export interface AccountResponse {
    id: string;
    object: "account";
    type: "individual" | "business";
    status: string;
    external_id: string | null;
    metadata: Record<string, unknown> | null;
    payout_payment_method_id: string | null;
    terms_of_service: {
        token: string;
        accepted: boolean;
        accepted_at: string | null;
    } | null;
    profile: {
        individual?: Record<string, unknown>;
        business?: Record<string, unknown>;
    } | null;
    capabilities: unknown[];
    /**
     * Always `undefined`. Frame no longer returns onboarding steps on the account.
     *
     * @deprecated Use the step key passed to `onStepComplete` /
     * `frame:step-complete` instead.
     */
    steps?: AccountStep[];
    created: number;
    updated: number;
    livemode: boolean;
}
/** @internal */
export interface PhoneVerificationResponse {
    id: string;
    status: string;
    /** Who sends the code: `twilio` or `sandbox` (SMS OTP), or `prove` (Prove SDK). */
    provider?: string;
    /** Present when `provider` is `prove`; starts the Prove SDK. */
    prove_auth_token?: string;
    /** Sandbox only: the codes that confirm successfully. */
    sandbox?: {
        expected_codes?: string[];
    };
    /** Present on confirm. `prefilled` is the only status that includes `profile`. */
    prefill_status?: string;
    /** One-time individual profile. A replay of confirm omits it. */
    profile?: {
        individual?: Record<string, unknown>;
    };
}
/**
 * Callback shape for the onboarding lifecycle. Set these as properties on
 * the `<frame-onboarding>` element (e.g. `onboarding.onSuccess = (account) =>
 * ...`) — or subscribe to the equivalent `frame:*` DOM events.
 */
export interface OnboardingCallbacks {
    /** Fired when the customer completes the final step; receives the finished account. */
    onSuccess?: (account: AccountResponse) => void;
    /** Fired when a step fails; receives the failing step key and the error. */
    onError?: (detail: {
        step: string;
        error: Error;
    }) => void;
    /** Fired after each step is accepted; receives the completed step key and the updated account. */
    onStepComplete?: (step: string, account: AccountResponse) => void;
    /** Fired when the customer dismisses the onboarding flow before finishing. */
    onClose?: () => void;
}
