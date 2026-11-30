import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  _resetFramePromiseForTests,
  findScript,
  frameJsUrl,
  isFrameJsUrl,
  loadScript,
  validateLoadParams,
} from "./shared.js";

describe("frameJsUrl", () => {
  it("builds the CDN URL from majorVersion", () => {
    expect(frameJsUrl({ majorVersion: "v1" })).toBe("https://js.framepayments.com/v1/index.js");
  });
});

describe("isFrameJsUrl", () => {
  it("matches v1 CDN URLs with or without index.js and query params", () => {
    expect(isFrameJsUrl("https://js.framepayments.com/v1/index.js")).toBe(true);
    expect(isFrameJsUrl("https://js.framepayments.com/v1/index.js?foo=bar")).toBe(true);
    expect(isFrameJsUrl("https://js.framepayments.com/v1/")).toBe(true);
    expect(isFrameJsUrl("https://js.framepayments.com/v2/index.js")).toBe(true);
  });

  it("rejects unrelated origins and paths", () => {
    expect(isFrameJsUrl("https://example.com/v1/index.js")).toBe(false);
    expect(isFrameJsUrl("https://js.framepayments.com/other.js")).toBe(false);
    expect(isFrameJsUrl("not-a-url")).toBe(false);
  });
});

describe("validateLoadParams", () => {
  it("accepts a valid majorVersion string", () => {
    expect(validateLoadParams({ majorVersion: "v1" })).toEqual({ majorVersion: "v1" });
    expect(validateLoadParams({ majorVersion: "v2" })).toEqual({ majorVersion: "v2" });
  });

  it("rejects invalid shapes", () => {
    expect(() => validateLoadParams(null)).toThrow(/invalid load parameters/);
    expect(() => validateLoadParams({})).toThrow(/invalid load parameters/);
    expect(() => validateLoadParams({ majorVersion: "1" })).toThrow(/invalid load parameters/);
    expect(() => validateLoadParams({ majorVersion: "v1", extra: true })).toThrow(
      /invalid load parameters/,
    );
  });
});

describe("loadScript", () => {
  beforeEach(() => {
    _resetFramePromiseForTests();
    document.head.innerHTML = "";
    document.body.innerHTML = "";
    delete window.Frame;
  });

  afterEach(() => {
    _resetFramePromiseForTests();
    delete window.Frame;
  });

  it("resolves null when document is undefined (SSR)", async () => {
    const originalDocument = globalThis.document;
    // @ts-expect-error simulate SSR
    delete globalThis.document;
    _resetFramePromiseForTests();

    await expect(loadScript(null)).resolves.toBeNull();

    globalThis.document = originalDocument;
  });

  it("returns an existing window.Frame without injecting a script", async () => {
    const Frame = { init: vi.fn(), version: "1.20.0" };
    // @ts-expect-error test stub
    window.Frame = Frame;

    await expect(loadScript(null)).resolves.toBe(Frame);
    expect(findScript()).toBeNull();
  });

  it("injects the v1 CDN script and resolves window.Frame on load", async () => {
    const Frame = { init: vi.fn(), version: "1.20.0" };
    const promise = loadScript(null);

    const script = findScript();
    expect(script).not.toBeNull();
    expect(script?.src).toBe("https://js.framepayments.com/v1/index.js");

    // @ts-expect-error test stub
    window.Frame = Frame;
    script?.dispatchEvent(new Event("load"));

    await expect(promise).resolves.toBe(Frame);
  });

  it("shares a single in-flight promise across concurrent callers", async () => {
    const Frame = { init: vi.fn(), version: "1.20.0" };
    const first = loadScript(null);
    const second = loadScript(null);

    expect(document.querySelectorAll('script[src*="framepayments.com"]')).toHaveLength(1);

    // @ts-expect-error test stub
    window.Frame = Frame;
    findScript()?.dispatchEvent(new Event("load"));

    await expect(Promise.all([first, second])).resolves.toEqual([Frame, Frame]);
  });

  it("reuses an existing matching script tag", async () => {
    const existing = document.createElement("script");
    existing.src = "https://js.framepayments.com/v1/index.js";
    document.head.appendChild(existing);

    const Frame = { init: vi.fn() };
    const promise = loadScript(null);

    expect(document.querySelectorAll('script[src*="framepayments.com"]')).toHaveLength(1);

    // @ts-expect-error test stub
    window.Frame = Frame;
    existing.dispatchEvent(new Event("load"));

    await expect(promise).resolves.toBe(Frame);
  });

  it("retries once on script error and rejects if retry also fails", async () => {
    const promise = loadScript(null);
    findScript()?.dispatchEvent(new Event("error"));

    // Wait a tick for the retry to inject the replacement script tag.
    await Promise.resolve();
    findScript()?.dispatchEvent(new Event("error"));

    await expect(promise).rejects.toThrow(/Failed to load Frame.js/);
  });

  it("rejects if script loads without defining window.Frame", async () => {
    const promise = loadScript(null);
    findScript()?.dispatchEvent(new Event("load"));

    await Promise.resolve();
    findScript()?.dispatchEvent(new Event("load"));

    await expect(promise).rejects.toThrow(/Frame.js not available/);
  });
});
