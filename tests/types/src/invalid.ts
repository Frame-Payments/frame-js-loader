import { type CardOptions, loadFrame } from "../../../dist/index.mjs";
import { loadFrame as loadFramePure } from "../../../dist/pure.mjs";

async function invalidUsage(): Promise<void> {
  // @ts-expect-error default loadFrame does not expose setLoadParameters
  loadFrame.setLoadParameters({ majorVersion: "v1" });

  // @ts-expect-error loadFrame takes no arguments
  await loadFrame("pk_sandbox_test");

  // @ts-expect-error majorVersion must be a string
  loadFramePure.setLoadParameters({ majorVersion: 1 });

  const FrameCtor = await loadFrame();
  if (!FrameCtor) {
    return;
  }

  // @ts-expect-error publishable key must be a string
  await FrameCtor.init(123);

  const frame = await FrameCtor.init("pk_sandbox_test");

  // @ts-expect-error unknown element type
  await frame.createElement("notAnElement");

  // @ts-expect-error unknown billing fields variant
  const badBilling: CardOptions = { billing: { fields: "zip" } };
  void badBilling;

  // @ts-expect-error unknown card theme preset
  frame.cardTheme("invalidTheme");

  // @ts-expect-error checkout client secret is required
  await frame.confirmTransfer("tr_123");
}

void invalidUsage;
