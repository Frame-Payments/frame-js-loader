import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const pureDir = join(root, "pure");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

mkdirSync(dist, { recursive: true });
mkdirSync(pureDir, { recursive: true });

const sharedOptions = {
  bundle: true,
  sourcemap: true,
  target: ["es2020"],
  define: {
    __PACKAGE_VERSION__: JSON.stringify(pkg.version),
  },
};

await Promise.all([
  build({
    ...sharedOptions,
    entryPoints: [join(root, "src/index.ts")],
    format: "esm",
    outfile: join(dist, "index.mjs"),
  }),
  build({
    ...sharedOptions,
    entryPoints: [join(root, "src/index.ts")],
    format: "cjs",
    outfile: join(dist, "index.cjs"),
  }),
  build({
    ...sharedOptions,
    entryPoints: [join(root, "src/pure.ts")],
    format: "esm",
    outfile: join(dist, "pure.mjs"),
  }),
  build({
    ...sharedOptions,
    entryPoints: [join(root, "src/pure.ts")],
    format: "cjs",
    outfile: join(dist, "pure.cjs"),
  }),
]);

const indexTypes = `import type { FrameConstructor } from "../types/frame.js";

export type LoadFrame = () => Promise<FrameConstructor | null>;

/**
 * Loads Frame.js from \`https://js.framepayments.com/v1/index.js\` (if not
 * already loaded) and resolves with the global \`Frame\` constructor.
 *
 * Call \`Frame.init(publishableKey)\` on the returned constructor. Resolves to
 * \`null\` in non-browser (SSR) environments.
 */
export declare const loadFrame: LoadFrame;

export * from "../types/index.js";
`;

const pureTypes = `import type { FrameConstructor } from "../types/frame.js";

export interface LoadParams {
  /**
   * CDN major path segment. Defaults to \`"v1"\`.
   * Example: \`"v1"\` loads \`https://js.framepayments.com/v1/index.js\`.
   */
  majorVersion: string;
}

export type LoadFrame = (() => Promise<FrameConstructor | null>) & {
  setLoadParameters: (params: LoadParams) => void;
};

/**
 * Loads Frame.js from the CDN only when first called (no import side effect).
 *
 * Prefer \`@framepayments/frame-js/pure\` when you want explicit control over
 * when the script tag is inserted.
 */
export declare const loadFrame: LoadFrame;

export * from "../types/index.js";
`;

writeFileSync(join(dist, "index.d.mts"), indexTypes);
writeFileSync(join(dist, "index.d.cts"), indexTypes);
writeFileSync(join(dist, "pure.d.mts"), pureTypes);
writeFileSync(join(dist, "pure.d.cts"), pureTypes);

// Legacy Node10 moduleResolution entrypoint for `@framepayments/frame-js/pure`.
writeFileSync(
  join(pureDir, "package.json"),
  `${JSON.stringify(
    {
      main: "../dist/pure.cjs",
      module: "../dist/pure.mjs",
      types: "../dist/pure.d.cts",
    },
    null,
    2,
  )}\n`,
);

console.log("Built ESM/CJS bundles and type entrypoints into dist/");
