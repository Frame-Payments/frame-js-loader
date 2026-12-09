/**
 * Optional settings for `Frame.init`.
 */
export interface FrameInitOptions {
  /**
   * Account to associate this checkout session with. When set, the Sonar
   * risk session created at init is linked to this account, so any Charge
   * Intents or Transfers you later create for it automatically pick up the
   * session's device and IP signal for fraud scoring.
   */
  accountId?: string;
}

/**
 * Built-in card iframe theme presets. Pass one to `frame.cardTheme(preset)`
 * to get a theme object suitable for the `cardTheme` card option.
 */
export type CardThemePreset = "clean" | "minimal" | "material";

/** @deprecated Use {@link CardThemePreset}. */
export type FrameThemes = CardThemePreset;

/**
 * Element types accepted by `frame.createElement`.
 */
export type FrameElements = "card" | "paymentRequestButton" | "termsOfService" | "onboarding";

/**
 * Resolved environment for the active publishable key. `sandbox` for
 * `pk_sandbox_...` keys, `production` for `pk_production_...`.
 */
export type FrameEnvironment = "sandbox" | "production";

/**
 * A target for `mount()` calls — either a CSS selector string or an existing
 * `HTMLElement`.
 */
export type SelectorType = string | HTMLElement;

/**
 * Event map for the card element. Subscribe via `card.on(event, handler)`.
 */
export interface CardEvents {
  /** Fired once the card iframe has loaded and is ready to accept input. */
  ready: () => void;
  /** Fired when validation fails on a card field. */
  error: () => void;
  /** Fired on every tracked-field change. Payload is the merged card + billing + identity snapshot. */
  change: (payload: CardPayload) => void;
  /**
   * Fired once per incomplete-to-complete transition, when all required
   * sections (card + billing + identity, as configured) have become valid.
   */
  complete: (payload: CardPayload) => void;
}

/**
 * Captured card expiry. Both fields are populated together once the customer
 * has entered a complete date.
 */
export interface CardExpiry {
  /** Expiry month. `null` until a complete date is entered. */
  month: string | null;
  /** Expiry year as entered. `null` until a complete date is entered. */
  year: string | null;
}

/**
 * Configuration for the `card` element. Passed to
 * `frame.createElement('card', options)`.
 */
export interface CardOptions {
  /**
   * Renders a billing address form below the card iframe. `true` collects the
   * full address. Pass `{ fields: 'postal_code' }` to collect only country and
   * postal code.
   *
   * @example
   * ```ts
   * const card = await frame.createElement('card', {
   *   billing: { fields: 'postal_code' },
   * });
   * ```
   */
  billing?: boolean | BillingOptions;
  /** When set, renders an identity-fields section above the card iframe. */
  identityFields?: IdentityFieldsOptions;

  /**
   * Opaque theme object for the card iframe. Use `frame.cardTheme(preset)`
   * to construct one. Styles only the card iframe — does not affect billing
   * address or identity fields.
   */
  cardTheme?: unknown;

  /**
   * Account ID whose saved payment methods and identity belong to this card.
   * Pass `clientSecret` to load saved payment methods and prefill name and
   * email via a checkout session. Selecting a saved method hides the card
   * input and billing form (they reappear when the customer chooses
   * "Add new payment method").
   */
  accountId?: string;

  /**
   * Checkout client secret (`chk_sess_…`) minted by your backend with the secret
   * key (`POST /v1/checkout_sessions`). When set with `accountId`, the card
   * element loads that account's name, email, and saved payment methods. The
   * token is short-lived; provide `refreshClientSecret` to mint a replacement
   * when it expires.
   */
  clientSecret?: string;

  /**
   * Unix timestamp (seconds) when `clientSecret` expires. When it is now or
   * earlier, the element does not send the token. It calls `refreshClientSecret`
   * once instead, then reads with the replacement.
   */
  clientSecretExpiresAt?: number;

  /**
   * Mints a replacement checkout client secret on your backend. Called once when
   * `clientSecret` is expired, and once when a read returns 401. Return the new
   * `chk_sess_…` token, or `{ clientSecret, expiresAt }`.
   */
  refreshClientSecret?: () => Promise<
    | string
    | {
        /** Replacement checkout client secret (`chk_sess_…`). */
        clientSecret: string;
        /** Unix timestamp (seconds) when the replacement secret expires. */
        expiresAt?: number;
      }
  >;

  /**
   * Controls which saved payment method types are shown when `accountId` is
   * set. Defaults to `'card'`. Pass `'card_and_ach'` to also surface saved
   * ACH bank accounts alongside cards.
   */
  savedPaymentMethodTypes?: SavedPaymentMethodTypes;

  /**
   * When `true`, the card input is always visible below the saved methods list
   * even when a saved method is selected. The customer's selection still
   * satisfies the completion requirement — they do not need to fill in the
   * card input as well. Defaults to `false`.
   */
  alwaysShowCardInput?: boolean;

  /**
   * Renders a "save this payment method" toggle (checkbox) directly beneath the
   * card input, letting the customer decide whether the card they're entering
   * should be saved to the account. Only takes effect when `accountId` is set.
   *
   * Defaults to a shown-but-unchecked toggle whenever `accountId` is set. Pass
   * `false` to suppress it, or an object to set the default checked state and/or
   * a custom label.
   */
  savePaymentMethod?: boolean | SavePaymentMethodOptions;

  /**
   * Any remaining keys are forwarded to the underlying card iframe
   * (`autoFocus`, `fields`, `translations`, etc.).
   */
  [key: string]: unknown;
}

/**
 * Which billing address fields the card element collects.
 *
 * - `'full'`: street address, city, state or province, country and postal
 *   code, with address search.
 * - `'postal_code'`: country and postal code only.
 */
export type BillingFields = "full" | "postal_code";

/**
 * Object form of the {@link CardOptions.billing} card option.
 */
export interface BillingOptions {
  /** Which billing address fields to collect. Defaults to `'full'`. */
  fields?: BillingFields;
}

/**
 * Object form of the {@link CardOptions.savePaymentMethod} card option, used to
 * configure the "save this payment method" toggle's initial state and label.
 */
export interface SavePaymentMethodOptions {
  /**
   * Whether the toggle starts checked. `true` pre-checks it so
   * `savePaymentMethod` rides the payload as `true` until the customer unchecks
   * it; defaults to `false` (shown unchecked).
   */
  default?: boolean;
  /**
   * Custom label shown next to the checkbox. Defaults to
   * `"Save this payment method"`.
   */
  label?: string;
}

/**
 * Payload delivered to `change` and `complete` listeners on the card
 * element. Merges card, billing-address, and identity state into a single
 * snapshot.
 */
export interface CardPayload {
  /** Tokenized card details. `null` fields indicate the customer hasn't entered that part yet. */
  card: {
    /** Cardholder name as entered. */
    name: string | null;
    /** Detected card network (e.g. `'visa'`, `'mastercard'`, `'amex'`); `null` until enough digits are entered to detect it. */
    brand: string | null;
    /** Co-badged local network brands when the card carries more than one scheme (e.g. Cartes Bancaires); `null` when none apply. */
    localBrands: string[] | null;
    /** Card number entered by the customer, or `null` until one has been entered. */
    number: string | null;
    /** Last four digits of the card. */
    lastFour: string | null;
    /** Bank Identification Number — the leading digits that identify the issuing bank. */
    bin: string | null;
    /** Captured expiry month and year. */
    expiry: CardExpiry;
    /** Card security code (CVC), or `null` until one has been entered. */
    cvc: string | null;
  };
  /** `true` when the card section passes validation. */
  isValid: boolean;
  /** `true` when the card section is fully filled out. */
  isComplete: boolean;
  /** Field-level error messages keyed by card field, or `null` when none. */
  errors: null | Partial<{
    /** Validation message for the card-number field, if any. */
    number?: string;
    /** Validation message for the CVC field, if any. */
    cvc?: string;
    /** Validation message for the expiry field, if any. */
    expiry?: string;
  }>;
  /**
   * Captured billing address — present when the card element has `billing`
   * set. With `billing: { fields: 'postal_code' }` it holds only `country` and
   * `postal_code`.
   */
  billingAddress?: Partial<BillingAddress>;
  /** `true` when every billing field the element collects is filled out. */
  isBillingComplete?: boolean;
  /** Captured identity values — present when `identityFields` is set. */
  individual?: Individual;
  /**
   * ID of the currently selected saved payment method, or `null` when the
   * customer has chosen "Add new payment method" and the card input is active.
   * Only present on the payload when `accountId` was set on the card element.
   */
  selectedPaymentMethodId?: string | null;
  /**
   * The customer's choice from the "save payment method" toggle. Present only
   * when the `savePaymentMethod` card option is active (which requires
   * `accountId`).
   */
  savePaymentMethod?: boolean;
}

/**
 * Options for `frame.confirmCardPayment`.
 */
export interface ConfirmCardOptions {
  /**
   * Use a saved payment method instead of the mounted card element. Pass
   * the payment method ID returned from a prior tokenization.
   */
  payment_method?: string;
  /** Optional shipping address to attach to the confirmed charge. */
  shipping?: ConfirmCardShippingAddress;
}

/**
 * Shipping address shape accepted by {@link ConfirmCardOptions}.
 */
export interface ConfirmCardShippingAddress {
  /** City or locality. */
  city?: string;
  /** ISO 3166-1 alpha-2 country code (e.g. `'US'`). */
  country?: string;
  /** Street address — house number and street name. */
  line1?: string;
  /** Second address line — apartment, suite, or unit. */
  line2?: string;
  /** Postal or ZIP code. */
  postal_code?: string;
  /** State, province, or region. */
  state?: string;
}

/**
 * Apple Pay recurring-payment configuration. Surface this when the payment
 * is for a subscription or installment plan.
 */
export interface ApplePayRecurringOptions {
  /** Recurring-payment terms surfaced in the Apple Pay sheet. */
  recurringPaymentRequest?: {
    /** Description of the recurring charge shown to the customer (e.g. `'Monthly subscription'`). */
    paymentDescription: string;
    /** URL where the customer can view or cancel the subscription. Apple requires this for recurring payments. */
    managementURL: string;
    /** The recurring charge applied each billing cycle. */
    regularBilling: {
      /** Amount charged each cycle, in the smallest currency unit (cents for USD). */
      amount: number;
      /** Label for the recurring line item shown in the sheet. */
      label: string;
      /** When the recurring charges begin. Omit to start immediately. */
      recurringPaymentStartDate?: Date;
      /** Billing cadence (e.g. `'month'`, `'year'`). */
      recurringPaymentIntervalUnit?: string;
    };
    /** Free-text billing agreement shown to the customer before they authorize. */
    billingAgreement?: string;
  };
}

/** Google Pay button size mode. */
export type GooglePayButtonSizeMode = "static" | "fill";

/**
 * Google Pay configuration overrides for a payment request.
 */
export interface GooglePayOptions {
  /** Identifies your business to Google Pay. */
  merchantInfo?: {
    /** Your Google Pay merchant ID. Required in production; ignored in the test environment. */
    merchantId?: string;
    /** Merchant display name shown in the Google Pay sheet. */
    merchantName?: string;
  };
  /** How the button sizes itself: `'static'` for a fixed width or `'fill'` to span its container. */
  buttonSizeMode?: GooglePayButtonSizeMode;
}

/**
 * A shipping option offered to the customer in the wallet sheet. The
 * customer picks one; the chosen option is delivered to the
 * `shippingoptionchange` handler.
 */
export interface PaymentRequestShippingOption {
  /** Stable identifier for this option; echoed back in the `shippingoptionchange` event when chosen. */
  id?: string;
  /** Customer-facing option name (e.g. `'Standard shipping'`). */
  label?: string;
  /** Secondary line beneath the label (e.g. `'Arrives in 5–7 business days'`). */
  detail?: string;
  /** Shipping cost in the smallest currency unit (cents for USD). */
  amount?: number;
}

/**
 * Options for `frame.paymentRequest`.
 */
export interface PaymentRequestOptions {
  /** ISO 3166-1 alpha-2 country code (e.g. `'US'`). */
  country: string;
  /** ISO 4217 currency code, lowercase (e.g. `'usd'`). */
  currency: string;
  /** The total the customer will be charged. */
  total: PaymentRequestItem;
  /** Optional line-item breakdown shown above the total in the wallet sheet. */
  displayItems?: Omit<PaymentRequestItem, "pending">[];
  /** Request the customer's name from the wallet. */
  requestPayerName?: boolean;
  /** Request the customer's email from the wallet. */
  requestPayerEmail?: boolean;
  /** Request the customer's phone number from the wallet. */
  requestPayerPhone?: boolean;
  /** Request a shipping address; enables `shippingaddresschange` events. */
  requestShipping?: boolean;
  /** Initial shipping options to surface in the wallet sheet. */
  shippingOptions?: PaymentRequestShippingOption[];
  /** Apple Pay-specific options layered on top of the shared config. */
  applePay?: ApplePayRecurringOptions;
  /** Google Pay-specific options layered on top of the shared config. */
  googlePay?: GooglePayOptions;
}

/**
 * A line item or total displayed in the wallet sheet. Amount is in the
 * smallest currency unit — for USD that's cents.
 */
export interface PaymentRequestItem {
  /** Amount in the smallest currency unit (cents for USD). */
  amount: number;
  /** Customer-facing line-item name shown in the wallet sheet. */
  label: string;
  /** When `true`, the wallet sheet renders the amount as pending. */
  pending?: boolean;
}

/**
 * Card-specific detail on a saved payment method. Present when
 * `SavedPaymentMethod.type` is `'card'`.
 */
export interface SavedPaymentMethodCard {
  /** Card network brand — e.g. `'visa'`, `'mastercard'`, `'amex'`, `'discover'`. */
  brand: string;
  /** Last four digits of the card number. */
  last_four: string;
  /** Two-digit expiry month as a string (e.g. `'12'`), or `null` when unknown (e.g. wallet tokens). */
  exp_month: string | null;
  /** Four-digit expiry year as a string (e.g. `'2027'`), or `null` when unknown. */
  exp_year: string | null;
}

/**
 * ACH/bank-account detail on a saved payment method. Present when
 * `SavedPaymentMethod.type` is `'ach'`.
 */
export interface SavedPaymentMethodAch {
  /** Whether the account is a `'checking'` or `'savings'` account. */
  account_type: "checking" | "savings";
  /** Last four digits of the bank account number. */
  last_four: string;
}

/**
 * A saved payment method associated with an account. Returned as part of
 * the list rendered by the card element when `accountId` is set.
 */
export interface SavedPaymentMethod {
  /** Unique identifier for the payment method. */
  id: string;
  /** Whether this is a card or an ACH bank account. */
  type: "card" | "ach";
  /** Only `'active'` methods are shown in the list; `'blocked'` ones are filtered out. */
  status: "active" | "blocked";
  /** Card detail. Present when `type` is `'card'`. */
  card?: SavedPaymentMethodCard;
  /** ACH detail. Present when `type` is `'ach'`. */
  ach?: SavedPaymentMethodAch;
  /** Unix timestamp (seconds) when the payment method was created. */
  created: number;
  /** `true` when this payment method was created in live mode. */
  livemode: boolean;
}

/**
 * Controls which saved payment method types the card element surfaces when
 * `accountId` is set. Defaults to `'card'`.
 *
 * - `'card'` — show saved cards only.
 * - `'card_and_ach'` — show saved cards and ACH bank accounts.
 */
export type SavedPaymentMethodTypes = "card" | "card_and_ach";

/**
 * The tokenized payment method returned to a `paymentmethod` event handler.
 * Pass `id` to your backend to confirm the charge intent.
 */
export interface PaymentMethod {
  id: string;
  type: string;
  object: string;
  created: number;
  updated: number;
  livemode: boolean;
  status: string;
}

/**
 * Payload delivered to the `paymentmethod` event on a payment request. The
 * handler **must** call `complete(...)` to dismiss the wallet sheet.
 */
export interface WalletPaymentResponse {
  /** Email returned by the wallet when `requestPayerEmail: true`; `null` otherwise. */
  payerEmail: string | null;
  /** Phone number returned by the wallet when `requestPayerPhone: true`; `null` otherwise. */
  payerPhone: string | null;
  /** Name returned by the wallet when `requestPayerName: true`; `null` otherwise. */
  payerName: string | null;
  /** Display name of the wallet that authorized the payment. */
  walletName: string;
  /** Underlying wallet method (`apple_pay` or `google_pay`). */
  methodName: string;
  /** Tokenized payment method to confirm with your backend. */
  paymentMethod: PaymentMethod | null;
  /** Shipping address the customer chose, when `requestShipping: true`. */
  shippingAddress: PaymentAddress | null;
  /** Shipping option the customer chose. */
  shippingOption: PaymentRequestShippingOption | null;
  /** Dismisses the wallet sheet. Call after confirming the charge with your backend. */
  complete: (result?: PaymentComplete) => Promise<void>;
}

/**
 * Update payload passed to `event.updateWith(...)` in a
 * `shippingaddresschange` handler.
 */
export interface ShippingAddressChangeEventUpdateDetails {
  /** Outcome for the new address: `'success'` to accept it, `'fail'` for a generic error, or `'invalid_shipping_address'` when you don't ship there. */
  status: "success" | "fail" | "invalid_shipping_address";
  /** Recalculated order total reflecting the new address (e.g. updated tax or shipping). */
  total?: PaymentRequestItem;
  /** Recalculated line-item breakdown shown above the total. */
  displayItems?: Omit<PaymentRequestItem, "pending">[];
  /** Shipping options available for the new address. */
  shippingOptions?: PaymentRequestShippingOption[];
}

/**
 * Update payload passed to `event.updateWith(...)` in a
 * `shippingoptionchange` handler.
 */
export interface ShippingOptionChangeEventUpdateDetails {
  /** Always `'success'` — selecting an already-offered option cannot fail. */
  status: "success";
  /** Recalculated order total reflecting the chosen shipping option's cost. */
  total?: PaymentRequestItem;
  /** Recalculated line-item breakdown shown above the total. */
  displayItems?: Omit<PaymentRequestItem, "pending">[];
  /** Updated set of shipping options, if the available choices changed. */
  shippingOptions?: PaymentRequestShippingOption[];
}

/**
 * Payload delivered to the `shippingoptionchange` event.
 */
export interface ShippingOptionChangeEvent {
  /** The shipping option the customer selected, or `null` if none is selected. */
  shippingOption: PaymentRequestShippingOption | null;
  /** Call to push updated totals or shipping options into the wallet sheet. */
  updateWith: (updateDetails: ShippingOptionChangeEventUpdateDetails) => void;
}

/**
 * Event map for {@link PaymentRequest}. Subscribe via
 * `paymentRequest.on(event, handler)`.
 */
export interface PaymentRequestEvents {
  /** Fired when the customer authorizes payment. The handler **must** call `event.complete(...)` to dismiss the wallet sheet. */
  paymentmethod: (event: WalletPaymentResponse) => void;
  /** Fired when the customer selects a new shipping address. Call `event.updateWith(...)` to recalculate totals. */
  shippingaddresschange: (event: unknown) => void;
  /** Fired when the customer selects a different shipping option. Call `event.updateWith(...)` to recalculate totals. */
  shippingoptionchange: (event: ShippingOptionChangeEvent) => void;
  /** Fired when the customer dismisses the wallet sheet without paying. */
  cancel: () => void;
}

/**
 * Apple Pay button label. Defaults to `'buy'`.
 */
export type ApplePayButtonType =
  | "plain"
  | "buy"
  | "set-up"
  | "donate"
  | "check-out"
  | "book"
  | "subscribe"
  | "reload"
  | "add-money"
  | "top-up"
  | "order"
  | "rent"
  | "support"
  | "contribute"
  | "tip"
  | "continue"
  | "pay";

/** Apple Pay button color and style. */
export type ApplePayButtonTheme = "white" | "white-outline" | "black";

/**
 * Google Pay button label. Defaults to `'buy'`.
 */
export type GooglePayButtonType = "book" | "buy" | "checkout" | "donate" | "order" | "pay" | "plain" | "subscribe";

/** Google Pay button color. */
export type GooglePayButtonColor = "black" | "white";

/**
 * Per-wallet button label override. Set on `PaymentRequestButtonOptions.buttonType`.
 */
export interface ButtonType {
  /** Label for the Apple Pay button. Defaults to `'buy'`. */
  applePay?: ApplePayButtonType;
  /** Label for the Google Pay button. Defaults to `'buy'`. */
  googlePay?: GooglePayButtonType;
}

/**
 * Per-wallet button color override. Set on `PaymentRequestButtonOptions.buttonTheme`.
 */
export interface ButtonTheme {
  /** Color/style of the Apple Pay button (`'white'`, `'white-outline'`, or `'black'`). */
  applePay?: ApplePayButtonTheme;
  /** Color of the Google Pay button (`'black'` or `'white'`). */
  googlePay?: GooglePayButtonColor;
}

/**
 * Configuration for the `paymentRequestButton` element. Pass this to
 * `frame.createElement('paymentRequestButton', options)`.
 */
export interface PaymentRequestButtonOptions {
  /**
   * The payment request driving this button. Create one via
   * `frame.paymentRequest(...)` and attach event listeners (at minimum
   * `paymentmethod`) before mounting.
   */
  paymentRequest?: PaymentRequest;
  /** Per-wallet button label (e.g. `'buy'`, `'checkout'`, `'donate'`). */
  buttonType?: ButtonType;
  /** Per-wallet button color and style. */
  buttonTheme?: ButtonTheme;
  /** Button height in pixels. Defaults to 40. */
  buttonHeight?: number;
}

/**
 * Visual configuration for the Terms of Service component.
 */
export interface TermsOfServiceOptions {
  /** Font family for the component text. */
  fontFamily?: string;
  /** Font weight for the component text (CSS value or numeric weight). */
  fontWeight?: string | number;
  /** Color of the body text. */
  textColor?: string;
  /** Color of the embedded Terms of Service links. */
  linkColor?: string;
  /** Background color of the component. */
  backgroundColor?: string;
  /** Font size for the component text (CSS length, e.g. `'14px'`). */
  fontSize?: string;
  /** Color of the accept button. */
  buttonColor?: string;
  /** Custom label for the accept button (e.g. `'continue'`, `'agree'`). */
  customActionCopy?: string;
  /**
   * Hide the built-in accept button and rely on your own submit control,
   * which should call `tos.accept()` programmatically.
   */
  hideButton?: boolean;
}

/**
 * Event map for the Terms of Service component. Subscribe via
 * `tos.on(event, handler)`.
 */
export interface TermsOfServiceEvents {
  /** Fired once the component has mounted and a fresh token is available. */
  ready: () => void;
  /** Fired when the component fails to load or render, or when token creation or acceptance fails. */
  error: (error: Error) => void;
  /** Fired when the customer accepts the terms. Payload includes the acceptance token to submit to your backend. */
  accepted: (payload: { token: string }) => void;
}

/**
 * Visibility and required-ness of an individual identity field.
 */
export interface IdentityFieldConfig {
  /** Render the field. Default `false` (omit). */
  show?: boolean;
  /** Block the `complete` event until the field is filled in. */
  required?: boolean;
}

/**
 * Identity-field configuration for the card element. Set on
 * {@link CardOptions.identityFields}.
 */
export interface IdentityFieldsOptions {
  /** Email address field. */
  email?: IdentityFieldConfig;
  /** Given-name field. */
  firstName?: IdentityFieldConfig;
  /** Family-name field. */
  lastName?: IdentityFieldConfig;
  /** Phone number field (the national number, paired with `phoneCountryCode`). */
  phoneNumber?: IdentityFieldConfig;
  /** Phone country dialing-code field (e.g. `'+1'`), rendered alongside `phoneNumber`. */
  phoneCountryCode?: IdentityFieldConfig;
}

/**
 * Captured identity values, delivered on {@link CardPayload.individual} when
 * identity fields are configured.
 */
export interface Individual {
  /** Email address the customer entered, when the email identity field is shown. */
  email?: string;
  /** Customer's name, when the name identity fields are shown. */
  name?: {
    /** Given name. */
    first_name?: string;
    /** Family name. */
    last_name?: string;
  };
  /** Customer's phone, when the phone identity fields are shown. */
  phone?: {
    /** National phone number, without the country code. */
    number?: string;
    /** Phone country dialing code (e.g. `'+1'`). */
    country_code?: string;
  };
}

/**
 * Captured billing address, delivered on {@link CardPayload.billingAddress}
 * when `billing` is set.
 */
export interface BillingAddress {
  /** Postal or ZIP code. */
  postal_code: string;
  /** Street address — house number and street name. */
  line_1: string;
  /** Second address line — apartment, suite, or unit. `null` when not provided. */
  line_2: string | null;
  /** City or locality. */
  city: string;
  /**
   * State or province. Required for countries whose address format uses one
   * (US, CA, AU, IN, JP, ES, and others) and whenever `country` is unset;
   * optional only for the countries Frame marks as not requiring it.
   */
  state_or_province: string;
  /** ISO 3166-1 alpha-2 country code (e.g. `'US'`). */
  country: string;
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
 * A single onboarding step (e.g. phone verification, personal info, payouts).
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

/**
 * Callback shape for the onboarding lifecycle. Set these as properties on
 * the `<frame-onboarding>` element — or subscribe to the equivalent `frame:*`
 * DOM events.
 */
export interface OnboardingCallbacks {
  /** Fired when the customer completes the final step; receives the finished account. */
  onSuccess?: (account: AccountResponse) => void;
  /** Fired when a step fails; receives the failing step key and the error. */
  onError?: (detail: { step: string; error: Error }) => void;
  /** Fired after each step is accepted; receives the completed step key and the updated account. */
  onStepComplete?: (step: string, account: AccountResponse) => void;
  /** Fired when the customer dismisses the onboarding flow before finishing. */
  onClose?: () => void;
}

/**
 * The card-collection element created via `frame.createElement('card', options)`.
 */
export interface CardElement {
  /** Renders the card element into the DOM. */
  mount(selector: SelectorType): Promise<void>;
  /** Tears down the card iframe and any billing or identity sections. */
  unmount(): void;
  /** Updates the mounted card iframe's options. */
  update(options?: Partial<CardOptions>): void;
  /** Triggers the card iframe's built-in validation. */
  validate(): void;
  /** Subscribes to a card event. Returns an unsubscribe function. */
  on<T extends keyof CardEvents>(event: T, callback: CardEvents[T]): () => void;
  /**
   * Surfaces a server-side validation error on a card field, shown inline
   * beneath the card input. Pass `null` to clear a field's error manually.
   */
  setFieldError(field: "number" | "cvc" | "expiry", message: string | null): void;
}

/**
 * Drives the Apple Pay / Google Pay sheet for a single checkout. Create one
 * via `frame.paymentRequest(...)`.
 */
export interface PaymentRequest {
  /**
   * Probes wallet availability on the customer's device. Must be called after
   * `frame.createElement('paymentRequestButton')` and before `button.mount()`.
   */
  canMakePayment(): Promise<{
    /** `true` when Apple Pay is available on the current device/browser and enabled for this merchant. */
    applePay: boolean;
    /** `true` when Google Pay is available on the current device/browser and enabled for this merchant. */
    googlePay: boolean;
  }>;
  /** Opens the wallet sheet for the customer to authenticate the payment. */
  show(walletType?: "applePay" | "googlePay"): Promise<void>;
  /** Subscribes to a payment-request event. Returns an unsubscribe function. */
  on<T extends keyof PaymentRequestEvents>(event: T, callback: PaymentRequestEvents[T]): () => void;
}

/** Alias for {@link PaymentRequest}. */
export type PaymentRequestObject = PaymentRequest;

/**
 * The Apple Pay / Google Pay button element created via
 * `frame.createElement('paymentRequestButton', { paymentRequest })`.
 */
export interface PaymentRequestButtonElement {
  /** Renders the wallet buttons for whichever wallets are available on the customer's device. */
  mount(selector: SelectorType): Promise<void>;
  /** Removes the wallet buttons this element rendered and cancels any in-flight `mount()`. */
  unmount(): void;
}

/**
 * Renders Frame's Terms of Service component. Create via
 * `frame.createElement('termsOfService')` or `Frame.createTermsOfService()`.
 */
export interface TermsOfServiceElement {
  /** Renders the Terms of Service component into the DOM and requests a fresh acceptance token. */
  mount(selector: SelectorType): Promise<void>;
  /** Removes the Terms of Service component from the DOM and discards any pending token. */
  unmount(): void;
  /** Subscribes to a Terms of Service event. Returns an unsubscribe function. */
  on<T extends keyof TermsOfServiceEvents>(event: T, callback: TermsOfServiceEvents[T]): () => void;
  /** Programmatically accepts the terms — equivalent to a click on the rendered accept button. */
  accept(): void;
}

/**
 * Custom element (`<frame-onboarding>`) that hosts Frame's merchant
 * onboarding flow, inline or as a modal.
 */
export interface FrameOnboardingElement extends HTMLElement {
  /** Fires once the merchant has finished every required step. */
  onSuccess: ((account: AccountResponse) => void) | null;
  /** Fires when a step fails. Includes the step key and the error. */
  onError: ((detail: { step: string; error: Error }) => void) | null;
  /** Fires after each individual step completes. */
  onStepComplete: ((step: string, account: AccountResponse) => void) | null;
  /** Fires when the flow closes. */
  onClose: (() => void) | null;
  /** Renders the onboarding flow with a session client secret minted by your backend. */
  open(input: { clientSecret: string }): Promise<void>;
  /** Closes the onboarding flow and clears the rendered DOM. */
  close(): void;
}
