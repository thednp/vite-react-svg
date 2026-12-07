# vite-react-svg

[![Coverage Status](https://coveralls.io/repos/github/thednp/vite-react-svg/badge.svg)](https://coveralls.io/github/thednp/vite-react-svg)
[![ci](https://github.com/thednp/vite-react-svg/actions/workflows/ci.yml/badge.svg)](https://github.com/thednp/vite-react-svg/actions/workflows/ci.yml)
[![NPM Version](https://img.shields.io/npm/v/vite-react-svg.svg)](https://www.npmjs.com/package/vite-react-svg)

A Vite plugin that transforms SVG files into **React 19** components using the [DOMParser](https://github.com/thednp/domparser).
Why this one? It's up to 3–8x faster than SVGR-powered plugins. Check the [SolidJS](https://github.com/thednp/vite-solid-svg) version for more info.

## Performance

This plugin significantly outperforms alternatives in terms of speed and consistency. You can boost the render speed of your SVG components by up to 3 times.

<!-- BENCH:START -->

Performance Benchmark (100 iterations x 5 samples, `pnpm bench`):

| Plugin           | Time (ms) | Output Size (bytes) |
| ---------------- | --------: | ------------------: |
| vite-react-svg   | **16.32** |             **777** |
| vite-plugin-svgr |    158.31 |                 958 |

Relative Performance: **vite-react-svg** is ~10x faster on this machine!

Visual Performance Comparison:

```
Processing Time (ms) - Lower is better
vite-react-svg  │██ 16ms
vite-plugin-svgr│████████████████████ 158ms
```

**vite-react-svg** is 10x faster than **vite-plugin-svgr**. Last Bench: Dec 7, 2026.

<!-- BENCH:END -->

**Notes**

- find [demo/benchmark.ts](https://github.com/thednp/vite-react-svg/blob/master/demo/benchmark.ts) and run these tests yourself with `pnpm bench` (or `pnpm bench:readme` to update the table above).
- other tools like [unplugin-icons](https://github.com/unplugin/unplugin-icons/blob/main/README.md#L459-L629) require SVGR and fall into the same performance category.

## Key Advantages

- 🚀 **Superior Speed**: Processes SVGs several times faster than alternatives;
- 🎯 **Consistent Performance**: Much lower variance in processing time;
- 🔄 **Ecosystem Compatible**: Uses the Vite oxc transformer for seamless integration with other Vite plugins.

**Note** - the results are coming from a desktop PC with NodeJS v26.x and Vite+ (vite 8.4). Your results may vary.

## Features

- 🚀 Fast transformation using [DOMParser](https://github.com/thednp/domparser)
- 🎯 TypeScript support
- 🔧 Configurable transformation options
- 🔥 Hot Module Replacement (HMR) support
- ⚡ Vitest powered tests (100% coverage)
- 🧩 React 19 compatible — inline `style` attributes are compiled to style objects

## Requirements

- `react` `^19.0.0` and `vite` `^8.0.0`

## Installation

```bash
npm install -D vite-react-svg
```

```bash
pnpm add -D vite-react-svg
```

```bash
bun add -D vite-react-svg
```

```bash
vp add -D vite-react-svg
```

## Usage

### Configuration

```ts
// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import reactSVG from "vite-react-svg";

export default defineConfig({
  plugins: [
    // other plugins
    react(),
    reactSVG({
      // optional
    }),
  ],
});
```

### Options

While the default options work just fine, for your convenience the plugin allows you to set them all:

```ts
interface VitePluginSvgReactOptions {
  oxcOptions?: OxcOptions;
  include?: string | RegExp | (string | RegExp)[];
  exclude?: string | RegExp | (string | RegExp)[];
}
```

- `oxcOptions`: additional oxc transformation options for `rolldown`, passed to `transformWithOxc`;
- `include`: filter option to **include** one or more RegExp for file IDs; the default value is `["**/*.svg?react"]`;
- `exclude`: filter option to **exclude** one or more RegExp for file IDs.

**Note** - If you modify or add more include filters and you're using Typescript, you should also define new global modules.

### Typescript

To add typescript support, edit your `src/vite-env.d.ts` (or any global types you have set in your app) as follows:

```ts
/// <reference types="vite/client" />
/// <reference types="vite-react-svg" />
```

### In Your Code

```tsx
import Icon from "./icon.svg?react";

const app = () => {
  return (
    <div>
      <Icon className="my-icon" width={24} height={24} style={{ fill: "currentColor" }} />
    </div>
  );
};
```

**Notes**:

- All properties present in the markup of your SVG files will be used as default values;
- The `viewBox` and `xmlns` properties are somewhat required in order for the SVG to be rendered properly;
- The plugin will also resolve SVG files from the `/public` folder or any valid `viteConfig.publicDir` option;
- Inline `style="..."` attributes in the SVG source are compiled to React style objects (React 19 requires `style` to be an object).

## Development

This repo uses [Vite+](https://viteplus.dev) (`vp`) for formatting, linting, type checks, tests and the demo:

```bash
vp install          # install dependencies (pnpm workspace: root + demo/)
vp check            # fmt + lint + typecheck
vp test             # run the test suite (100% coverage of src/)
vp dev demo         # serve the demo app on port 4000
pnpm bench          # benchmark vs vite-plugin-svgr (print only)
pnpm bench:readme   # benchmark + update the BENCH block in this README
```

## Acknowledgments

- [vite-plugin-svgr](https://github.com/pd4d10/vite-plugin-svgr) - For inspiration on the plugin architecture.
- [vite-solid-svg](https://github.com/thednp/vite-solid-svg) - For a SolidJS version.
- [tinymce-solid](https://github.com/thednp/tinymce-solid) - For the Vite+ toolchain setup.

## License

**vite-react-svg** is released under [MIT License](LICENSE).
