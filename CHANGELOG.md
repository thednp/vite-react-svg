# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-09-16

### Added
- `oxcOptions` option for Vite 8+ (rolldown / oxc transformer) — `OxcOptions` passthrough to `transformWithOxc`.
- Re-added `esbuildOptions` (deprecated) for Vite 7 and older compatibility via `transformWithEsbuild`.

### Changed
- Plugin now auto-detects Vite major version in `buildStart` (`this.meta.viteVersion`) and selects `transformWithOxc` (Vite >=8) vs `transformWithEsbuild` (Vite 7 and older) dynamically.
- Updated `src/index.mjs:39-84` to branch on `isOxc` for transformer, `lang`/`loader` prop and options object.
- Updated `src/types.d.ts:21-27` to expose `VitePluginSvgReactOptions` with `oxcOptions`, `esbuildOptions`, `include`, `exclude`.
- Updated `demo/benchmark.ts` to cover both transformers.
- Updated `README.md` with `oxcOptions`/`esbuildOptions` documentation.
- **Vite peer range** `package.json:61` — `vite: "^5.0.0 || ^6.0.0"` → `"^5.0.0 || ^6.0.0 || ^7.0.0 || ^8.0.0"` (project already uses `vite@8.3.0` and handles `isOxc` branching in `src/index.mjs:55-79`).
- **TypeScript** `tsconfig.json:6` — removed deprecated `baseUrl` (TS 7.0 `TS5102`), `pnpm check:ts` now passes.
- **Types** `src/types.d.ts:72` — exported `styleToObject` signature.
- **Docs** `llms.txt` / `AGENTS.md` — updated for new helper.
- **Docs accuracy** `AGENTS.md` / `llms.txt` — corrected after review: accurate `pnpm test` (`vitest --run`) / `pnpm test:watch` commands, `vite ^5 || ^6 || ^7 || ^8` peer range, current `src/htmlToReact.mjs` line refs, and `styleToObject` documented.
- **Tests** `tests/index.test.ts` — expanded 10 → 19 tests at 100% coverage: `style` → object (root, children, CSS vars, malformed/URL values), empty/minimal SVG, single-char `quoteText`, `reactAttr` passthrough, React 19 SSR `renderToString`, and the `transformWithOxc` pipeline for empty SVG.

### Fixed
- Compatibility with Vite 7 and older where `transformWithOxc` is unavailable.
- **React 19 `style` crash** `src/htmlToReact.mjs:23-40` — inline `style="color: red; --my-var: 10px"` was emitted as `style: "color: red; ..."`, causing `The style prop expects a mapping, not a string` (SSR and client) on React 19. Added `styleToObject` (`src/htmlToReact.mjs:23`, `src/types.d.ts:72`) that splits on `;`/`:` , camelCases keys (preserves CSS variables `--*`), escapes with `JSON.stringify`, and emits `style: {color: "red", "--my-var": "10px"}` both on root and children.
- **Empty-attribute syntax error** `src/htmlToReact.mjs:102-108` — `htmlToReact("<svg></svg>").code` produced `createElement("svg", {, ...props})` (leading comma). Refactored `DomToReact` to collect `attrParts` and `push("...props")` then `join(", ")`, now correctly emits `createElement("svg", {...props})` and passes `transformWithOxc`.
- **Single-char attribute quoting** `src/htmlToReact.mjs:15` — `quoteText` regex `/^[a-zA-Z_][a-zA-Z_0-9]+$/` required 2 chars, so `r`, `d`, `x`, `y`, `r` etc. were emitted as `"r": "2"`. Fixed to `/^[a-zA-Z_$][a-zA-Z0-9_$]*$/` (spec-compliant, allows 1-char and `$`). Output size improvement, SSR unchanged.
- **Formatting** `src/htmlToReact.mjs:104` — `deno fmt` compliance (brace block for the `style` branch); `deno fmt --check` now passes on all 8 files.

## [0.0.12] - 2026-03-28

### Added
- Public-dir resolution: SVG imports starting with `/` are resolved against `config.publicDir` (`src/index.mjs:68-71`).
- Sourcemap passthrough — `transformWithOxc`/`transformWithEsbuild` result `map` is normalized (string parsed or object preserved).

### Changed
- Vite 8 / rolldown support refactored: explicit `isOxc` detection, `lang: "jsx"` vs `loader: "jsx"` branching.
- Moved test fixtures from `src/` to `tests/fixtures/` (`react.svg`, `react-no-props.svg`, `mock.ts`).
- Improved `tests/index.test.ts` coverage for both Vite 7 and Vite 8 code paths (mocked `transformWithOxc`/`transformWithEsbuild`).
- Updated `demo/App.tsx` and benchmark harness.
- Bumped `package.json` dependencies.

### Fixed
- Correct handling of `?react` query filtering via `@rollup/pluginutils` `createFilter` with `postfixRE` (`/[?#].*$/s`).

## [0.0.11] - 2026-03-26

### Changed
- Dependency updates via `pnpm update --latest`.
- CI: `codeql.yml` updates.
- Removed legacy badges, added publish workflow (`.github/workflows/`).

## [0.0.10] - 2025-05-28

### Added
- Support for additional React-namespaced SVG attributes (`xmlns:xlink`, `xlink:*`) in `src/htmlToReact.mjs:32-45`.
- `reactAttr` now preserves `data-*` and `aria-*` as-is, camelCases hyphenated attributes, and maps `for` → `htmlFor`, `class` → `className`.

### Fixed
- `style` attribute handling — no longer incorrectly quoted / broken when passed as prop string (`src/htmlToReact.mjs:51-53`).

### Changed
- SVG React prop types updated (`src/types.d.ts`, `src/global.d.ts`).

## [0.0.9] - 2025-05-28

### Changed
- Workflow fixes (`.github/workflows/`).
- Type fixes (`src/types.d.ts:34-69`).

## [0.0.8] - 2025-03-02

### Changed
- Dependency refresh and `README.md` performance table updates.

## [0.0.7] - 2025-02-25

### Changed
- Code formatting and cleanup (`deno fmt`, `deno lint`).

## [0.0.6] - 2025-02-24

### Changed
- Updated performance comparison table in `README.md`.

## [0.0.5] - 2025-02-23

### Fixed
- Do not add parent `props` spread to child elements — only root element receives `...props` (`src/htmlToReact.mjs:86`).
- First-child text node no longer dropped when root has no props.

### Changed
- Faster and more correct attribute/prop serialization (`quoteText`, `reactAttr`, `reactValue` in `src/htmlToReact.mjs:15-53`).
- `DomToReact` depth-aware indentation for readable `createElement` output.

## [0.0.4] - 2025-02-22

### Changed
- Simplified code output — `transformSvgToReact` now emits minimal `createElement` wrapper (`src/index.mjs:22-36`).
- Simplified plugin `load` hook.

## [0.0.3] - 2025-02-22

### Added
- TypeScript global declaration for `*.svg?react` (`src/global.d.ts:1-9`).
- Demo app (`demo/`).

### Fixed
- Types (`src/types.d.ts`).

## [0.0.2] - 2025-02-22

### Added
- Initial Vite plugin implementation (`src/index.mjs`) using `@thednp/domparser` + `vite:transformWithEsbuild`.
- `htmlToReact` pipeline (`src/htmlToReact.mjs`) — `htmlToDOM` → `DomToReact` → `htmlToReact`.

## [0.0.1] - 2025-02-22

### Added
- Initial commit — project scaffold, `package.json`, `README.md`, `LICENSE` (MIT).

[Unreleased]: https://github.com/thednp/vite-react-svg/compare/0.1.0...HEAD
[0.1.0]: https://github.com/thednp/vite-react-svg/compare/0.0.12...0.1.0
[0.0.12]: https://github.com/thednp/vite-react-svg/compare/0.0.11...0.0.12
[0.0.11]: https://github.com/thednp/vite-react-svg/compare/0.0.10...0.0.11
[0.0.10]: https://github.com/thednp/vite-react-svg/releases/tag/0.0.10
[0.0.9]: https://github.com/thednp/vite-react-svg/releases/tag/0.0.9
[0.0.8]: https://github.com/thednp/vite-react-svg/releases/tag/0.0.8
[0.0.7]: https://github.com/thednp/vite-react-svg/releases/tag/0.0.7
[0.0.6]: https://github.com/thednp/vite-react-svg/releases/tag/0.0.6
[0.0.5]: https://github.com/thednp/vite-react-svg/releases/tag/0.0.5
[0.0.4]: https://github.com/thednp/vite-react-svg/releases/tag/0.0.4
[0.0.3]: https://github.com/thednp/vite-react-svg/releases/tag/0.0.3
[0.0.2]: https://github.com/thednp/vite-react-svg/releases/tag/0.0.2
[0.0.1]: https://github.com/thednp/vite-react-svg/releases/tag/0.0.1
