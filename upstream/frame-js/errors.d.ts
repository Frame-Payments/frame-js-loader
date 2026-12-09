/**
 * Base class for all errors thrown by frame-js. Catch this to handle any
 * SDK-originated failure in a single block.
 *
 * @example
 * ```ts
 * import Frame, { FrameError } from '@framepayments/frame-js';
 *
 * try {
 *   const frame = await Frame.init('pk_sandbox_...');
 * } catch (err) {
 *   if (err instanceof FrameError) {
 *     // SDK error — distinct from network or app errors
 *   }
 * }
 * ```
 */
export declare class FrameError extends Error {
}
/**
 * Thrown when the SDK cannot start up — typically because it loaded outside a
 * browser environment, the browser is missing `window.fetch`, or a required
 * subsystem (Evervault, Fingerprint, Sift) failed to load.
 */
export declare class InitializationError extends FrameError {
}
/**
 * Thrown when an SDK form-level operation is misused — for example, passing
 * an unsupported element type to `frame.createElement` or an unknown
 * card-theme preset to `frame.cardTheme`.
 */
export declare class FormError extends FrameError {
}
/**
 * Thrown when the SDK cannot reach Frame's API or the API rejects a request
 * for integration reasons (invalid publishable key, missing initialization).
 * Distinct from card-level decline errors, which surface on the returned
 * payment completion.
 */
export declare class IntegrationError extends FrameError {
}
/**
 * Thrown when Apple Pay wallet setup or interaction fails — for example,
 * when the customer's device does not support Apple Pay or the merchant's
 * Apple Pay configuration is invalid.
 */
export declare class ApplePayWalletError extends FrameError {
}
/**
 * Thrown when Google Pay wallet setup or interaction fails — for example,
 * when the Google Pay API is unavailable or returns a payment-method error.
 */
export declare class GooglePayWalletError extends FrameError {
}
/**
 * Thrown when the Terms of Service component cannot be initialized, mounted,
 * or accepted.
 */
export declare class TermsOfServiceError extends FrameError {
}
/**
 * Thrown when a payment request flow fails to construct or update an order —
 * for example, when shipping options cannot be applied or the underlying
 * wallet rejects the order shape.
 */
export declare class PaymentRequestOrderError extends FrameError {
    constructor(message?: string);
}
