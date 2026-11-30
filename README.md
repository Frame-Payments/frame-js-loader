# Frame.js loading wrapper

This package allows [Frame.js](https://docs.framepayments.com) to be imported as an ES module or CommonJS module, and ships TypeScript definitions for the public Frame.js API.

**Note:** For a supported integration, Frame.js must load directly from `https://js.framepayments.com`. Do not bundle or self-host the Frame.js runtime. This package injects the Frame.js CDN script and resolves to the global `Frame` constructor.

Calling `loadFrame` always loads the current `/v1/` build of Frame.js from Frame's CDN. Updates to `@framepayments/frame-js` affect the `loadFrame` helper and TypeScript type definitions — they do not ship a new Frame.js runtime.

[![npm version](https://img.shields.io/npm/v/@framepayments/frame-js.svg?style=flat-square)](https://www.npmjs.com/package/@framepayments/frame-js)

## Minimum requirements

- Node.js: v18+
- TypeScript: v5.0+ (if using TypeScript)

## Installation

```sh
npm install @framepayments/frame-js
```

## Usage

### `loadFrame`

Returns a `Promise` that resolves with the `Frame` constructor once Frame.js has loaded, or `null` in non-browser (SSR) environments. Then call `Frame.init` with your publishable key.

```ts
import { loadFrame } from "@framepayments/frame-js";

const Frame = await loadFrame();
if (!Frame) {
  throw new Error("Frame.js is not available in this environment");
}

const frame = await Frame.init("pk_sandbox_...");
const card = await frame.createElement("card", { billing: true });
await card.mount("#card-element");
```

Importing `@framepayments/frame-js` schedules injection of `<script src="https://js.framepayments.com/v1/index.js">` after a microtask, so Frame.js can load site-wide when imported in your app shell.

### Loading without side effects (`/pure`)

If you want to defer loading the Frame.js script until `loadFrame()` is explicitly called, import from `@framepayments/frame-js/pure`:

```ts
import { loadFrame } from "@framepayments/frame-js/pure";

// Frame.js is not requested until loadFrame() is called
const Frame = await loadFrame();
const frame = await Frame?.init("pk_sandbox_...");
```

On the `/pure` entry only, you can optionally configure load parameters before the first `loadFrame()` call:

```ts
loadFrame.setLoadParameters({ majorVersion: "v1" });
```

### Existing `<script>` tag

You can also include the Frame.js script tag manually in your HTML `<head>`. If a matching `https://js.framepayments.com/v1/index.js` script tag is already present, `loadFrame` reuses it instead of inserting a duplicate:

```html
<script src="https://js.framepayments.com/v1/index.js" async></script>
```

## Documentation

- [Frame.js Documentation](https://docs.framepayments.com)

## Contributing

This project is maintained by Frame and does not accept external pull requests.
If you find a bug in the loading wrapper or TypeScript definitions, please [open an issue](https://github.com/Frame-Payments/frame-js-loader/issues/new/choose).
