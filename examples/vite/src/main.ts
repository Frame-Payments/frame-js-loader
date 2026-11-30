import { loadFrame } from "@framepayments/frame-js";

async function mountCard(): Promise<void> {
  const Frame = await loadFrame();
  if (!Frame) {
    throw new Error("Frame.js is not available in this environment");
  }

  const publishableKey = import.meta.env.VITE_FRAME_PUBLIC_KEY ?? "pk_sandbox_replace_me";
  const frame = await Frame.init(publishableKey);

  const card = await frame.createElement("card", { billing: true });
  card.on("complete", (payload) => {
    console.log("Card complete:", payload.isComplete);
  });
  await card.mount("#card-element");
}

void mountCard();
