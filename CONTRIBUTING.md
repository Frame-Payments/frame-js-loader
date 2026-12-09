# Contributing to `@framepayments/frame-js`

This project is maintained by Frame and **does not accept external pull requests**.
We welcome bug reports and feature requests as GitHub issues.

## Issues

This repository is a thin loading wrapper and TypeScript type package around Frame.js (`https://js.framepayments.com/v1/index.js`). Please only file issues here for bugs in the loader or the published TypeScript definitions.

For help with your Frame integration, payments, or the Frame API, please contact Frame support at <https://docs.framepayments.com>.

## Developing

```sh
npm ci
npm test
```

`npm test` runs Biome lint/format checks, `tsc --noEmit`, Vitest unit tests, the ESM/CJS bundle build, TypeScript API type tests, and `@arethetypeswrong/cli` package export verification.

## Keeping `types/` in step with Frame.js

`upstream/frame-js/` is a snapshot of Frame.js's public type declarations. Frame.js's production deploy refreshes it through a PR on the `sync/frame-js-types` branch. `npm run test:upstream` (part of `npm test`) compares it with `types/` and names each type that differs.

- **Green sync PR:** merge it. A `chore:` merge cuts no release.
- **Red sync PR:** update `types/` and `tests/types/` on that branch, retitle the PR `feat:` or `fix:`, and merge.

A type the loader shapes differently on purpose goes in `INTENTIONAL_DIFFERENCES` in `scripts/check-upstream-types.mjs`; a Frame.js export merchants never receive goes in `NOT_MERCHANT_FACING`.

## Releasing

PR titles are Conventional Commits. release-please keeps a release PR open on `main`; merging it tags the release and publishes to npm (`publish.yml`, called from `release-please.yml`). `feat:` bumps the minor version, `fix:` the patch, and `chore:`/`docs:` cut no release.
