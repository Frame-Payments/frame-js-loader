import type { FrameConstructor } from "./frame.js";

export * from "./api.js";
export * from "./elements.js";
export * from "./errors.js";
export * from "./frame.js";

declare global {
  interface Window {
    Frame?: FrameConstructor;
  }
}
