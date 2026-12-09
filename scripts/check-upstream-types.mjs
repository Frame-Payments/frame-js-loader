import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

// Compares the hand-written types in types/ against the snapshot of frame-js's
// public declarations in upstream/frame-js/, which frame-js's release pipeline
// refreshes through a sync PR. Every type both export must be identical, and
// every type frame-js exports must exist here, unless listed below.

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const upstreamDir = join(root, "upstream/frame-js");
const upstreamFiles = ["types.d.ts", "errors.d.ts", "flows/onboarding/types.d.ts"].map((file) =>
  join(upstreamDir, file),
);
const loaderEntry = join(root, "types/index.d.ts");
const generatedFile = join(root, "upstream/conformance.generated.ts");

// Types the loader declares on purpose with a different shape than frame-js.
const INTENTIONAL_DIFFERENCES = {
  PaymentRequestEvents: "shippingaddresschange receives `unknown` here, `any` in frame-js",
};

// Types frame-js exports that merchants never receive, so the loader omits them.
const NOT_MERCHANT_FACING = new Set([
  "AccountProfile",
  "IdentityValues",
  "OnboardingSession",
  "PhoneVerificationResponse",
  "SavedPaymentMethodsResponse",
  "WalletStatus",
]);

const TYPE_SYMBOLS = ts.SymbolFlags.Interface | ts.SymbolFlags.TypeAlias | ts.SymbolFlags.Class;

function exportedTypeNames(files) {
  const program = ts.createProgram(files, { skipLibCheck: true, strict: true });
  const checker = program.getTypeChecker();
  const names = new Map();
  for (const file of files) {
    const moduleSymbol = checker.getSymbolAtLocation(program.getSourceFile(file));
    for (const exported of checker.getExportsOfModule(moduleSymbol)) {
      const target =
        exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
      if (target.flags & TYPE_SYMBOLS) {
        names.set(exported.name, file);
      }
    }
  }
  return names;
}

function importPath(file) {
  const path = relative(dirname(generatedFile), file).replace(/\.d\.ts$/, ".js");
  return path.startsWith(".") ? path : `./${path}`;
}

const upstreamVersion = readFileSync(join(upstreamDir, "VERSION"), "utf8").trim();
const upstream = exportedTypeNames(upstreamFiles);
const loader = exportedTypeNames([loaderEntry]);

const missing = [...upstream.keys()].filter(
  (name) => !loader.has(name) && !NOT_MERCHANT_FACING.has(name),
);
const compared = [...upstream.keys()].filter(
  (name) => loader.has(name) && !(name in INTENTIONAL_DIFFERENCES),
);

const lines = [
  `import type * as Loader from "${importPath(loaderEntry)}";`,
  ...upstreamFiles.map(
    (file, index) => `import type * as Upstream${index} from "${importPath(file)}";`,
  ),
  "",
  "type Identical<A, B> =",
  "  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;",
  "declare function matchesUpstream<Name extends string, T extends true>(name: Name): T;",
  "",
  ...compared.map((name) => {
    const index = upstreamFiles.indexOf(upstream.get(name));
    return `matchesUpstream<"${name}", Identical<Upstream${index}.${name}, Loader.${name}>>("${name}");`;
  }),
  "",
];
writeFileSync(generatedFile, lines.join("\n"));

const program = ts.createProgram([generatedFile], {
  module: ts.ModuleKind.NodeNext,
  moduleResolution: ts.ModuleResolutionKind.NodeNext,
  target: ts.ScriptTarget.ES2020,
  lib: ["lib.es2022.d.ts", "lib.dom.d.ts"],
  strict: true,
  noEmit: true,
  skipLibCheck: true,
});
const sourceText = readFileSync(generatedFile, "utf8").split("\n");
const drifted = ts
  .getPreEmitDiagnostics(program)
  .filter((diagnostic) => diagnostic.file?.fileName === generatedFile)
  .map((diagnostic) => {
    const { line } = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start);
    return sourceText[line].match(/matchesUpstream<"(\w+)"/)?.[1] ?? sourceText[line];
  });
const otherErrors = ts
  .getPreEmitDiagnostics(program)
  .filter((diagnostic) => diagnostic.file?.fileName !== generatedFile);

if (otherErrors.length > 0) {
  console.error(ts.formatDiagnostics(otherErrors, ts.createCompilerHost({})));
  process.exit(1);
}

if (missing.length === 0 && drifted.length === 0) {
  console.log(`types/ matches frame-js ${upstreamVersion} (${compared.length} types compared).`);
  process.exit(0);
}

console.error(`types/ has drifted from frame-js ${upstreamVersion}.`);
for (const name of [...new Set(drifted)]) {
  console.error(`  changed: ${name} differs from upstream/frame-js; update types/ to match.`);
}
for (const name of missing) {
  console.error(
    `  missing: ${name} is exported by frame-js; add it to types/, or to NOT_MERCHANT_FACING in scripts/check-upstream-types.mjs.`,
  );
}
process.exit(1);
