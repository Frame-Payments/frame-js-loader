import type { CreateTransferRequest, PaymentCompletion, Transfer, TransferCompletion } from "./api.js";
import type {
  CardElement,
  CardOptions,
  CardThemePreset,
  ConfirmCardOptions,
  FrameElements,
  FrameInitOptions,
  FrameOnboardingElement,
  PaymentRequest,
  PaymentRequestButtonElement,
  PaymentRequestButtonOptions,
  PaymentRequestOptions,
  TermsOfServiceElement,
  TermsOfServiceOptions,
} from "./elements.js";

/**
 * Initialized Frame browser SDK instance returned by {@link FrameConstructor.init}.
 */
export interface Frame {
  /**
   * Creates a Frame UI element. Call `mount()` on the returned instance to
   * render it into the DOM.
   */
  createElement(type: "card", options?: CardOptions): Promise<CardElement>;
  createElement(
    type: "paymentRequestButton",
    options?: PaymentRequestButtonOptions,
  ): Promise<PaymentRequestButtonElement>;
  createElement(type: "termsOfService", options?: TermsOfServiceOptions): Promise<TermsOfServiceElement>;
  createElement(type: "onboarding", options?: Record<string, unknown>): Promise<FrameOnboardingElement>;
  createElement(
    type: FrameElements,
    options?: Record<string, unknown>,
  ): Promise<CardElement | PaymentRequestButtonElement | TermsOfServiceElement | FrameOnboardingElement>;

  /**
   * Returns an opaque theme object to pass as `cardTheme` when creating a
   * card element. Styles only the card iframe — billing address and identity
   * fields are not affected by this theme.
   */
  cardTheme(preset: CardThemePreset, options?: Record<string, unknown>): unknown;

  /**
   * Legacy alias for {@link Frame.cardTheme}.
   *
   * @deprecated Use {@link Frame.cardTheme} instead.
   */
  themes(preset: CardThemePreset, options?: Record<string, unknown>): unknown;

  /**
   * Records a fresh Sonar device event when the current identification is
   * stale, then updates the existing browser session with it.
   */
  recordSonarEvent(): Promise<void>;

  /**
   * Confirms a card payment by driving the inline confirmation flow for a
   * charge intent — including the 3D Secure challenge when one is required.
   */
  confirmCardPayment(clientSecret: string, options?: ConfirmCardOptions): Promise<PaymentCompletion>;

  /**
   * Mints a deferred V2 transfer with a checkout session (`Bearer chk_sess_…`).
   */
  createTransfer(
    request: CreateTransferRequest,
    checkoutClientSecret: string,
    idempotencyKey?: string,
  ): Promise<Transfer>;

  /**
   * Confirms a V2 transfer created under a checkout session, including the
   * 3D Secure challenge when one is required.
   */
  confirmTransfer(transferId: string, checkoutClientSecret: string): Promise<TransferCompletion>;

  /**
   * Creates a payment request that drives the Apple Pay or Google Pay sheet
   * via {@link PaymentRequestButtonElement}.
   */
  paymentRequest(options: PaymentRequestOptions): PaymentRequest;
}

/**
 * Static entry point for the Frame browser SDK (`window.Frame`).
 */
export interface FrameConstructor {
  /** The Frame.js SDK version. */
  readonly version: string;

  /**
   * Initializes the SDK and returns a ready-to-use {@link Frame} instance.
   *
   * @param apiKey - Your publishable key (starts with `pk_sandbox_` or `pk_production_`).
   * @param options - Optional initialization settings.
   */
  init(apiKey: string, options?: FrameInitOptions): Promise<Frame>;

  /**
   * Creates a standalone Terms of Service component without booting the full SDK.
   *
   * @param apiKey - Your publishable key.
   * @param options - Visual configuration for the Terms of Service component.
   */
  createTermsOfService(apiKey: string, options?: TermsOfServiceOptions): Promise<TermsOfServiceElement>;

  /**
   * Returns the `<frame-onboarding>` custom element, creating and appending one
   * to `document.body` if it does not already exist.
   *
   * @param apiKey - Your publishable key.
   * @param options - Optional layout settings (`"inline"` or `"modal"`).
   */
  createOnboarding(
    apiKey: string,
    options?: { layout?: "inline" | "modal" },
  ): Promise<FrameOnboardingElement>;
}
