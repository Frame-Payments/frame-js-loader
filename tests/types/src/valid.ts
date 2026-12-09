import {
  type Frame,
  type FrameConstructor,
  loadFrame,
  type PaymentCompletion,
  type TransferCompletion,
} from "../../../dist/index.mjs";
import { loadFrame as loadFramePure } from "../../../dist/pure.mjs";

async function validUsage(): Promise<void> {
  loadFramePure.setLoadParameters({ majorVersion: "v1" });
  const PureCtor: FrameConstructor | null = await loadFramePure();
  void PureCtor;

  const FrameCtor: FrameConstructor | null = await loadFrame();
  if (!FrameCtor) {
    return;
  }

  const version: string = FrameCtor.version;
  void version;

  const frame: Frame = await FrameCtor.init("pk_sandbox_test", {
    accountId: "acc_123",
  });

  const theme = frame.cardTheme("minimal");
  const card = await frame.createElement("card", { billing: true, cardTheme: theme });
  card.on("complete", (payload) => {
    void payload.isComplete;
  });
  await card.mount("#card");

  const postalCard = await frame.createElement("card", { billing: { fields: "postal_code" } });
  postalCard.on("change", (payload) => {
    void payload.billingAddress?.postal_code;
    void payload.isBillingComplete;
  });

  const payment: PaymentCompletion = await frame.confirmCardPayment("ci_secret");
  if (payment.hasError) {
    console.error(payment.error?.message);
  }

  const transfer = await frame.createTransfer(
    {
      amount: { value: 2000, currency: "usd" },
      source: { payment_method_id: "pm_123" },
    },
    "chk_sess_test",
  );

  const confirmed: TransferCompletion = await frame.confirmTransfer(transfer.id, "chk_sess_test");
  void confirmed;

  await frame.recordSonarEvent();

  const paymentRequest = frame.paymentRequest({
    country: "US",
    currency: "usd",
    total: { label: "Demo", amount: 2000 },
  });
  const prButton = await frame.createElement("paymentRequestButton", { paymentRequest });
  await prButton.mount("#wallet");

  const tos = await FrameCtor.createTermsOfService("pk_sandbox_test");
  await tos.mount("#tos");

  const onboarding = await FrameCtor.createOnboarding("pk_sandbox_test", {
    layout: "modal",
  });
  void onboarding;
}

void validUsage;
