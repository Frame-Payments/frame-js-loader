import { beforeEach, describe, expect, it, vi } from "vitest";
import { _resetFramePromiseForTests } from "./shared.js";

describe("loadFrame (default entry)", () => {
  beforeEach(() => {
    _resetFramePromiseForTests();
    document.head.innerHTML = "";
    delete window.Frame;
    vi.resetModules();
  });

  it("begins script injection as a side effect after a microtask", async () => {
    const { loadFrame } = await import("./index.js");

    // Allow the microtask scheduled on import to run.
    await Promise.resolve();

    const script = document.querySelector<HTMLScriptElement>(
      'script[src^="https://js.framepayments.com"]',
    );
    expect(script?.src).toBe("https://js.framepayments.com/v1/index.js");

    const Frame = { init: vi.fn(), version: "1.20.0" };
    // @ts-expect-error test stub
    window.Frame = Frame;
    script?.dispatchEvent(new Event("load"));

    await expect(loadFrame()).resolves.toBe(Frame);
  });

  it("reuses a script tag already present in the document when imported", async () => {
    const manual = document.createElement("script");
    manual.src = "https://js.framepayments.com/v1/index.js";
    document.head.appendChild(manual);

    const { loadFrame } = await import("./index.js");

    await Promise.resolve();

    expect(document.querySelectorAll('script[src^="https://js.framepayments.com"]')).toHaveLength(
      1,
    );

    const Frame = { init: vi.fn() };
    // @ts-expect-error test stub
    window.Frame = Frame;
    manual.dispatchEvent(new Event("load"));

    await expect(loadFrame()).resolves.toBe(Frame);
  });
});
