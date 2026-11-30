import type { FrameConstructor } from "../types/frame.js";
import { type LoadFrame, loadScript } from "./shared.js";

let framePromise: Promise<FrameConstructor | null> | null = null;
let loadCalled = false;

const getFramePromise = (): Promise<FrameConstructor | null> => {
  if (framePromise) {
    return framePromise;
  }

  framePromise = loadScript(null).catch((error) => {
    framePromise = null;
    return Promise.reject(error);
  });
  return framePromise;
};

// Execute script injection after a microtask so callers can inject their own
// Frame.js script tag first.
Promise.resolve()
  .then(() => getFramePromise())
  .catch((error) => {
    if (!loadCalled) {
      console.warn(error);
    }
  });

/**
 * Loads Frame.js from `https://js.framepayments.com/v1/index.js` (if not
 * already loaded) and resolves with the global `Frame` constructor.
 *
 * Call `Frame.init(publishableKey)` on the returned constructor. Resolves to
 * `null` in non-browser (SSR) environments.
 */
export const loadFrame: LoadFrame = () => {
  loadCalled = true;
  return getFramePromise();
};

export type * from "../types/index.js";
export type { LoadFrame } from "./shared.js";
