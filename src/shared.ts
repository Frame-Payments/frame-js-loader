import type { FrameConstructor } from "../types/frame.js";

export type LoadFrame = () => Promise<FrameConstructor | null>;

export interface LoadParams {
  /**
   * CDN major path segment. Defaults to `"v1"`.
   * Example: `"v1"` loads `https://js.framepayments.com/v1/index.js`.
   */
  majorVersion: string;
}

declare const __PACKAGE_VERSION__: string;

export const ORIGIN = "https://js.framepayments.com";

const EXISTING_SCRIPT_MESSAGE =
  "loadFrame.setLoadParameters was called but an existing Frame.js script already exists in the document; existing script parameters will be used";

export const DEFAULT_LOAD_PARAMS: LoadParams = {
  majorVersion: "v1",
};

export const frameJsUrl = (params: LoadParams): string =>
  `${ORIGIN}/${params.majorVersion}/index.js`;

export const isFrameJsUrl = (url: string): boolean => {
  try {
    const parsed = new URL(url);
    return parsed.origin === ORIGIN && /^\/v\d+(?:\/(?:index\.js)?)?$/.test(parsed.pathname);
  } catch {
    return false;
  }
};

export const findScript = (): HTMLScriptElement | null => {
  const scripts = document.querySelectorAll<HTMLScriptElement>(`script[src^="${ORIGIN}"]`);

  for (let i = 0; i < scripts.length; i++) {
    const script = scripts.item(i);
    if (script && isFrameJsUrl(script.src)) {
      return script;
    }
  }

  return null;
};

const injectScript = (params: LoadParams): HTMLScriptElement => {
  const script = document.createElement("script");
  script.src = frameJsUrl(params);

  const headOrBody = document.head || document.body;
  if (!headOrBody) {
    throw new Error("Expected document.body not to be null. Frame.js requires a <body> element.");
  }

  headOrBody.appendChild(script);
  return script;
};

let framePromise: Promise<FrameConstructor | null> | null = null;
let onErrorListener: ((cause?: unknown) => void) | null = null;
let onLoadListener: (() => void) | null = null;

const onError = (reject: (reason?: unknown) => void) => (cause?: unknown) => {
  reject(new Error("Failed to load Frame.js", { cause }));
};

const onLoad =
  (
    resolve: (value: FrameConstructor | PromiseLike<FrameConstructor | null> | null) => void,
    reject: (reason?: unknown) => void,
  ) =>
  () => {
    if (window.Frame) {
      resolve(window.Frame);
    } else {
      reject(new Error("Frame.js not available"));
    }
  };

export const loadScript = (params: LoadParams | null): Promise<FrameConstructor | null> => {
  if (framePromise !== null) {
    return framePromise;
  }

  const resolvedParams = params ?? DEFAULT_LOAD_PARAMS;

  const load = () =>
    new Promise<FrameConstructor | null>((resolve, reject) => {
      if (typeof window === "undefined" || typeof document === "undefined") {
        resolve(null);
        return;
      }

      if (window.Frame && params) {
        console.warn(EXISTING_SCRIPT_MESSAGE);
      }

      if (window.Frame) {
        resolve(window.Frame);
        return;
      }

      try {
        let script = findScript();

        if (script && params) {
          console.warn(EXISTING_SCRIPT_MESSAGE);
        } else if (!script) {
          script = injectScript(resolvedParams);
        } else if (onLoadListener !== null && onErrorListener !== null) {
          script.removeEventListener("load", onLoadListener);
          script.removeEventListener("error", onErrorListener);
          script.parentNode?.removeChild(script);
          script = injectScript(resolvedParams);
        }

        onLoadListener = onLoad(resolve, reject);
        onErrorListener = onError(reject);
        script.addEventListener("load", onLoadListener);
        script.addEventListener("error", onErrorListener);
      } catch (error) {
        reject(error);
      }
    });

  framePromise = load()
    .catch(() => load())
    .catch((error) => {
      framePromise = null;
      return Promise.reject(error);
    });

  return framePromise;
};

/** @internal */
export const _resetFramePromiseForTests = (): void => {
  framePromise = null;
  onErrorListener = null;
  onLoadListener = null;
};

export const validateLoadParams = (params: unknown): LoadParams => {
  const errorMessage = `invalid load parameters; expected object of shape

    {majorVersion: string}

but received

    ${JSON.stringify(params)}
`;

  if (params === null || typeof params !== "object") {
    throw new Error(errorMessage);
  }

  const record = params as Record<string, unknown>;
  if (
    Object.keys(record).length === 1 &&
    typeof record.majorVersion === "string" &&
    /^v\d+$/.test(record.majorVersion)
  ) {
    return { majorVersion: record.majorVersion };
  }

  throw new Error(errorMessage);
};

export const packageVersion = (): string =>
  typeof __PACKAGE_VERSION__ !== "undefined" ? __PACKAGE_VERSION__ : "0.0.0";
