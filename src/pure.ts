import type { FrameConstructor } from "../types/frame.js";
import { type LoadParams, loadScript, validateLoadParams } from "./shared.js";

export type PureLoadFrame = (() => Promise<FrameConstructor | null>) & {
  setLoadParameters: (params: LoadParams) => void;
};

let loadParams: LoadParams | null = null;
let loadCalled = false;
let framePromise: Promise<FrameConstructor | null> | null = null;

/**
 * Loads Frame.js from the CDN only when first called (no import side effect).
 *
 * Prefer `@framepayments/frame-js/pure` when you want explicit control over
 * when the script tag is inserted.
 */
export const loadFrame: PureLoadFrame = () => {
  loadCalled = true;
  if (framePromise) {
    return framePromise;
  }

  framePromise = loadScript(loadParams).catch((error) => {
    framePromise = null;
    return Promise.reject(error);
  });
  return framePromise;
};

loadFrame.setLoadParameters = (params: LoadParams): void => {
  if (loadCalled) {
    throw new Error("You cannot call loadFrame.setLoadParameters after calling loadFrame.");
  }
  loadParams = validateLoadParams(params);
};

export type * from "../types/index.js";
export type { LoadParams } from "./shared.js";
export type { PureLoadFrame as LoadFrame };
