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
