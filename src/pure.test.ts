import { beforeEach, describe, expect, it, vi } from "vitest";
import { _resetFramePromiseForTests } from "./shared.js";

describe("loadFrame (pure entry)", () => {
  beforeEach(() => {
    _resetFramePromiseForTests();
    document.head.innerHTML = "";
    delete window.Frame;
    vi.resetModules();
  });

  it("does not inject a script until loadFrame is called", async () => {
    await import("./pure.js");
    await Promise.resolve();
    expect(document.querySelectorAll('script[src^="https://js.framepayments.com"]')).toHaveLength(
      0,
    );
  });

  it("setLoadParameters configures the major path before load", async () => {
    const { loadFrame } = await import("./pure.js");
    loadFrame.setLoadParameters({ majorVersion: "v2" });

    const promise = loadFrame();
    const script = document.querySelector<HTMLScriptElement>(
      'script[src^="https://js.framepayments.com"]',
    );
    expect(script?.src).toBe("https://js.framepayments.com/v2/index.js");

    // @ts-expect-error test stub
    window.Frame = { init: vi.fn() };
    script?.dispatchEvent(new Event("load"));
    await expect(promise).resolves.toBe(window.Frame);
  });

  it("throws if setLoadParameters is called after loadFrame", async () => {
    const { loadFrame } = await import("./pure.js");
    const promise = loadFrame();

    expect(() => loadFrame.setLoadParameters({ majorVersion: "v1" })).toThrow(
      /after calling loadFrame/,
    );

    // @ts-expect-error test stub
    window.Frame = { init: vi.fn() };
    document.querySelector("script")?.dispatchEvent(new Event("load"));
    await promise;
  });
});
