/**
 * Lifecycle status of a charge intent as returned by Frame's payment APIs.
 *
 * - `succeeded` — captured and complete.
 * - `requires_capture` — authorized; awaiting capture (merchant-driven flow).
 * - `requires_3d_secure` — 3D Secure challenge required before confirmation can complete.
 * - `failed` — terminal failure; inspect `latest_charge` for the reason.
 */
export type ChargeIntentStatus = "failed" | "succeeded" | "requires_3d_secure" | "requires_capture";

/**
 * Detail on the most recent charge attempt for an intent. Present on
 * intents whose latest attempt has failed.
 */
export interface LatestCharge {
  /** Machine-readable failure code (e.g. `card_declined`, `insufficient_funds`). */
  failure_code: string;
  /** Human-readable failure reason, safe to surface to the customer. */
  failure_message: string;
}

/**
 * The Frame API's charge-intent resource. Returned wrapped inside
 * {@link PaymentCompletion} from `frame.confirmCardPayment`.
 */
export interface ChargeIntent {
  /** Charge intent ID (`ci_...`). */
  id: string;
  /** Current lifecycle status — see {@link ChargeIntentStatus}. */
  status: ChargeIntentStatus;
  /** Failure detail when the latest charge attempt failed. */
  latest_charge?: LatestCharge;
  /** `true` when the intent was created against a live key. */
  livemode: boolean;
  /**
   * Action the SDK must take before the intent can settle. Currently only
   * `use_frame_sdk` (3D Secure inline) is emitted; the SDK handles this
   * automatically and merchants do not need to read it.
   */
  next_action: {
    type: "use_frame_sdk";
    use_frame_sdk: {
      source: string;
      directory_server_name: string;
      server_transaction_id: string;
    };
  };
}

/**
 * The result of `frame.confirmCardPayment`. Inspect `hasError` to branch
 * between success and failure; on success, read terminal state from
 * `chargeIntent.status`.
 */
export interface PaymentCompletion {
  /**
   * The terminal charge intent. `null` only when polling exhausted before a
   * terminal status was reached — treat as a transient failure and retry.
   */
  chargeIntent: ChargeIntent | null;
  /**
   * `true` when the charge attempt failed terminally (intent status
   * `failed`, an unrecoverable 3DS error, or a polling timeout).
   */
  hasError: boolean;
  /**
   * Failure detail. Present for most failures, but may be absent when the
   * charge failed without a machine-readable reason (e.g. a terminal `failed`
   * intent with no `latest_charge`). Always check `hasError` first.
   */
  error?: {
    /** Machine-readable failure code, mirrored from the charge's `failure_code` (e.g. `card_declined`). */
    code: string;
    /** Human-readable failure reason, safe to surface to the customer. */
    message: string;
  };
}

/**
 * Nested payment status on a V2 transfer. Terminal values drive
 * {@link TransferCompletion}; `requires_3d_secure` / `requires_action` trigger
 * the 3DS challenge path.
 */
export type TransferPaymentStatus =
  | "failed"
  | "succeeded"
  | "requires_3d_secure"
  | "requires_action"
  | "requires_capture"
  | "canceled";

/** Coarse lifecycle status on the V2 transfer resource itself. */
export type TransferStatus = "pending" | "completed" | "failed" | "canceled" | "reversed";

/**
 * Nested payment detail on a payment-type V2 transfer. Failure fields mirror
 * the API's `failure_code` / `failure_reason`.
 */
export interface TransferPayment {
  /** Payment status. `requires_3d_secure` and `requires_action` start the 3DS challenge. */
  status?: TransferPaymentStatus | string;
  /** Machine-readable failure code when the payment failed. */
  failure_code?: string | null;
  /** Human-readable failure reason, safe to surface to the customer. */
  failure_reason?: string | null;
}

/** @deprecated Prefer {@link TransferPayment}. */
export type TransferV2Payment = TransferPayment;

/**
 * The Frame API's V2 transfer resource. Returned wrapped inside
 * {@link TransferCompletion} from `frame.confirmTransfer`.
 */
export interface Transfer {
  /** Transfer id returned by `POST /v2/transfers`. */
  id: string;
  /** Coarse lifecycle status on the transfer resource. */
  status?: TransferStatus | string;
  /** Nested payment detail — prefer this over top-level `status` for payment flows. */
  payment?: TransferPayment;
  /** `true` when the transfer was created against a live key. */
  livemode?: boolean;
  /**
   * Action the SDK must take before the payment can settle. The challenge UI
   * receives `use_frame_sdk.source`, the 3DS challenge session id.
   */
  next_action?: {
    type?: "use_frame_sdk" | "redirect" | string;
    redirect_url?: string;
    use_frame_sdk?: {
      source: string;
      directory_server_name?: string;
      challenge_url?: string;
      server_transaction_id?: string;
    };
  };
}

/** @deprecated Prefer {@link Transfer}. */
export type TransferV2 = Transfer;

/**
 * The result of `frame.confirmTransfer`. Inspect `hasError` to branch between
 * success and failure; on success, read terminal state from
 * `transfer.payment?.status` (or `transfer.status`).
 */
export interface TransferCompletion {
  /**
   * The terminal transfer. `null` only when polling exhausted before a
   * terminal status was reached — treat as a transient failure and retry.
   */
  transfer: Transfer | null;
  /**
   * `true` when the payment failed terminally (payment status `failed` /
   * `canceled`, an unrecoverable 3DS error, or a polling timeout).
   */
  hasError: boolean;
  /**
   * Failure detail. Present for most failures, but may be absent when the
   * payment failed without a machine-readable reason. Always check `hasError`
   * first.
   */
  error?: {
    /** Machine-readable failure code (e.g. `card_declined`, `confirmation_timeout`). */
    code: string;
    /** Human-readable failure reason, safe to surface to the customer. */
    message: string;
  };
}

/**
 * Body for `POST /v2/transfers` when the caller holds a checkout session.
 * The session bearer supplies the account, the locked amount, and the
 * authorization mode. `confirm` stays false so a 3DS challenge can run
 * before the payment is settled.
 */
export interface CreateTransferRequest {
  /** Amount to charge. Must match the amount locked on the checkout session. */
  amount?: {
    /** Amount in the currency's minor unit. */
    value: number;
    /** Three-letter ISO currency code, lowercase. */
    currency: string;
  };
  /** Payment method to charge. It must belong to the checkout session's account. */
  source: {
    /** Payment method id (`pm_…`). */
    payment_method_id: string;
  };
  /**
   * When to capture. `automatic` captures on confirm. `manual` authorizes
   * and leaves capture to your backend. Defaults to `automatic`.
   */
  authorization_mode?: "automatic" | "manual";
  /** Description stored on the transfer. */
  description?: string;
}
