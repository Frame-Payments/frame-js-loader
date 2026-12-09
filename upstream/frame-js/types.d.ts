/**
 * Optional settings for `Frame.init`.
 */
export interface FrameInitOptions {
    /**
     * Account to associate this checkout session with. When set, the Sonar
     * risk session created at init is linked to this account, so any Charge
     * Intents or Transfers you later create for it automatically pick up the
     * session's device and IP signal for fraud scoring (the signal Frame's
     * velocity / geo / VPN checks run on). Omit it and that attribution doesn't
     * happen — risk checks degrade and legitimate
     * payments are likelier to be flagged. Set it to the account the charge is
     * for whenever you have it at init time. (Not a platform/merchant-only
     * feature — it's the standard way to attribute risk signal to charges.)
     *
     * Also attributes diagnostic events (payment failures, onboarding steps,
     * wallet errors) on your Frame dashboard. Events emitted before it is known
     * are buffered until an account id resolves, including from an onboarding session.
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
 * Element types accepted by `frame.createElement`. See the element-specific
 * classes (`Card`, `PaymentRequestButton`, `TermsOfService`,
 * `FrameOnboarding`) for usage.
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
     * Theme object for the Evervault card iframe. Use `frame.cardTheme(preset)`
     * to construct one. Styles only the card iframe — does not affect billing
     * address or identity fields.
     */
    cardTheme?: unknown;
    /**
     * Account ID whose saved payment methods and identity belong to this card.
     * Saved methods load with the publishable key while your account still allows
     * that legacy read (`:legacy_client_credential_pii`). When it is off, the
     * element shows the card form without saved methods. Pass `clientSecret` to
     * load them with the checkout session instead, and to prefill name and email.
     * Selecting a saved method hides the card input and billing form (they
     * reappear when the customer chooses "Add new payment method").
     *
     * @example
     * ```ts
     * const card = await frame.createElement('card', {
     *   accountId: 'acc_abc123',
     * });
     * await card.mount('#card-element');
     * ```
     */
    accountId?: string;
    /**
     * Checkout client secret (`chk_sess_…`) minted by your backend with the secret
     * key (`POST /v1/checkout_sessions`). When set with `accountId`, the card
     * element loads that account's name and email and prefers this token for saved
     * payment methods. Without it, saved methods still load with the publishable
     * key while `:legacy_client_credential_pii` is enabled for your account. When
     * that read is off, the element shows the card form without saved methods.
     * Name and email require this token. The token
     * is short-lived. Frame.js has no secret key and cannot mint a replacement.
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
    refreshClientSecret?: () => Promise<string | {
        /** Replacement checkout client secret (`chk_sess_…`). */
        clientSecret: string;
        /** Unix timestamp (seconds) when the replacement secret expires. */
        expiresAt?: number;
    }>;
    /**
     * Controls which saved payment method types are shown when `accountId` is
     * set. Defaults to `'card'`. Pass `'card_and_ach'` to also surface saved
     * ACH bank accounts alongside cards.
     *
     * @example
     * ```ts
     * const card = await frame.createElement('card', {
     *   accountId: 'acc_abc123',
     *   savedPaymentMethodTypes: 'card_and_ach',
     * });
     * ```
     */
    savedPaymentMethodTypes?: SavedPaymentMethodTypes;
    /**
     * When `true`, the card input is always visible below the saved methods list
     * even when a saved method is selected. The customer's selection still
     * satisfies the completion requirement — they do not need to fill in the
     * card input as well. Defaults to `false`, where selecting a saved method
     * hides the card input and shows an "Add new payment method" row instead.
     *
     * @example
     * ```ts
     * const card = await frame.createElement('card', {
     *   accountId: 'acc_abc123',
     *   alwaysShowCardInput: true,
     * });
     * ```
     */
    alwaysShowCardInput?: boolean;
    /**
     * Renders a "save this payment method" toggle (checkbox) directly beneath the
     * card input, letting the customer decide whether the card they're entering
     * should be saved to the account. Only takes effect when `accountId` is set —
     * the toggle appears alongside the saved payment methods list.
     *
     * The customer's choice rides the `change` / `complete` payload as
     * `savePaymentMethod`. The SDK does not persist anything itself; forward the
     * boolean to your backend, which decides whether to store the tokenized card
     * as a reusable payment method. The toggle is hidden (and reported as `false`)
     * while an already-saved method is selected.
     *
     * Defaults to a shown-but-unchecked toggle whenever `accountId` is set. Pass
     * `false` to suppress it, or an object to set the default checked state and/or
     * a custom label.
     *
     * @example
     * ```ts
     * const card = await frame.createElement('card', {
     *   accountId: 'acc_abc123',
     *   savePaymentMethod: { default: true, label: 'Save my card for next time' },
     * });
     * ```
     */
    savePaymentMethod?: boolean | SavePaymentMethodOptions;
    /**
     * Any remaining keys are forwarded to the Evervault card iframe
     * (`autoFocus`, `fields`, `translations`, etc.). See
     * {@link https://docs.evervault.com/sdks/javascript | Evervault's docs}
     * for the full list.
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
     *
     * Pass this value as `payment_method` to `frame.confirmCardPayment` when
     * confirming with a saved method instead of a newly entered card.
     *
     * @example
     * ```ts
     * card.on('change', (payload) => {
     *   submitButton.disabled = !payload.isComplete;
     * });
     *
     * // On submit:
     * const result = await frame.confirmCardPayment(clientSecret, {
     *   payment_method: payload.selectedPaymentMethodId ?? undefined,
     * });
     * ```
     */
    selectedPaymentMethodId?: string | null;
    /**
     * The customer's choice from the "save payment method" toggle. Present only
     * when the `savePaymentMethod` card option is active (which requires
     * `accountId`). Forward it to your backend to decide whether to persist the
     * tokenized card as a reusable payment method. `false` when the toggle is
     * shown but unchecked, or while an already-saved method is selected.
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
/** @internal */
export interface SavedPaymentMethodsResponse {
    meta: Record<string, unknown>;
    data: SavedPaymentMethod[];
}
/** @internal */
export interface AccountProfile {
    profile?: {
        individual?: {
            email?: string;
            name?: {
                first_name?: string;
                last_name?: string;
            };
            phone?: {
                country_code?: string;
                number?: string;
            };
        };
    };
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
 * Event map for `PaymentRequestObject`. Subscribe via
 * `paymentRequest.on(event, handler)`.
 */
export interface PaymentRequestEvents {
    /** Fired when the customer authorizes payment. The handler **must** call `event.complete(...)` to dismiss the wallet sheet. */
    paymentmethod: (event: WalletPaymentResponse) => void;
    /** Fired when the customer selects a new shipping address. Call `event.updateWith(...)` to recalculate totals. */
    shippingaddresschange: (event: any) => void;
    /** Fired when the customer selects a different shipping option. Call `event.updateWith(...)` to recalculate totals. */
    shippingoptionchange: (event: ShippingOptionChangeEvent) => void;
    /** Fired when the customer dismisses the wallet sheet without paying. */
    cancel: () => void;
}
/** @internal */
export interface WalletStatus {
    apple_pay: boolean;
    google_pay: boolean;
}
/**
 * Apple Pay button label. Defaults to `'buy'`. See
 * {@link https://developer.apple.com/documentation/apple_pay_on_the_web/displaying_apple_pay_buttons_using_css | Apple's docs}
 * for label semantics.
 */
export type ApplePayButtonType = "plain" | "buy" | "set-up" | "donate" | "check-out" | "book" | "subscribe" | "reload" | "add-money" | "top-up" | "order" | "rent" | "support" | "contribute" | "tip" | "continue" | "pay";
/** Apple Pay button color and style. */
export type ApplePayButtonTheme = "white" | "white-outline" | "black";
/**
 * Google Pay button label. Defaults to `'buy'`. See
 * {@link https://developers.google.com/pay/api/web/reference/request-objects#ButtonOptions | Google's docs}
 * for label semantics.
 */
export type GooglePayButtonType = "book" | "buy" | "checkout" | "donate" | "order" | "pay" | "plain" | "subscribe";
/** Google Pay button color. */
export type GooglePayButtonColor = "black" | "white";
/** @internal */
export type GooglePayButtonSizeMode = "static" | "fill";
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
    accepted: (payload: {
        token: string;
    }) => void;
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
/** @internal */
export type IdentityValues = {
    [K in keyof IdentityFieldsOptions]?: string;
};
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
