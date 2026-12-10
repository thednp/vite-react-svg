# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.2.1] - 2026-12-10

### Added

- `parseSvg` (from `src/svgParser.mjs`) is now exported from the package root alongside the converter helpers (`htmlToReact`, `htmlToDOM`, `DomToReact`, `quoteText`, `styleToObject`), matching the shipped types.

### Changed

- Parsing now goes through `src/svgParser.mjs`, a thin adapter over `@thednp/domparser` (^0.3.2) with `decodeEntities: true`: XML entities are decoded in attribute values and text, CDATA sections are recovered as literal text, and processing instructions are flattened to leaf nodes. Known upstream limitation: SVG shape elements are treated as self-closing, so children of a shape element become siblings.
- Updated dependencies: `@thednp/domparser` `^0.2.1` → `^0.3.2`.

### Fixed

- Fixed invalid JavaScript generated for text nodes containing backticks, `${` or backslashes (text was interpolated into a template literal raw; it is now a JSON string literal) and for attribute values or keys containing quotes (`reactValue` and `quoteText` now JSON escape).
- Fixed comments and processing instructions generating `createElement("undefined", …)`; they are now skipped, and a nested processing instruction no longer swallows its following siblings.
- Fixed the component root when an XML declaration or leading text precedes the root element.
- Fixed a falsy non-string input (e.g. `0`, `false`) returning an empty result instead of throwing a `TypeError`.
- Fixed root-absolute ids pointing outside the working directory being resolved against `publicDir` (this broke the demo build on fixture imports); files are now read from disk first, with `publicDir` only as a fallback.
- The converter helpers declared in `src/types.d.ts` are now re-exported from the package entry point, matching the shipped types.

## [0.2.0] - 2026-12-07

### Added

- `pnpm bench:readme` (`vpx demo/benchmark.ts --readme`) — regenerates only the `<!-- BENCH:START/END -->` block in `README.md` (benchmark table + relative speed) from fresh results; `**Notes**` / `## Key Advantages` below it remain manual.
- Migrated the toolchain to Vite+ (`vp`): `vp fmt` (Oxfmt), `vp lint` (Oxlint, type-aware), `vp check`, `vp test`, `vp dev`. All Deno tooling removed (`deno fmt`/`deno lint` scripts gone, `vitest.config.ts` merged into root `vite.config.ts`).
- `demo/` is now its own workspace package (`demo/package.json` with `react`, `react-dom`, `@vitejs/plugin-react`, `vite-plugin-svgr`, catalog `vite`/`vite-plus`; `vite-react-svg: workspace:*`), wired via `pnpm-workspace.yaml` `packages: [".", "demo"]` + Vite+ catalog (`vite`, `vitest`, `vite-plus`, `@vitest/*`).
- Config split: root `vite.config.ts` holds testing tooling only (`test.coverage`, istanbul, `src/*.mjs`); the demo app moved to `demo/vite.config.ts` (`vp dev demo` / `pnpm dev`, port 4000).
- GitHub workflows moved to Vite+ (`voidzero-dev/setup-vp@v1.21.2`, `vp check` / `vp test` / `vp pm publish --provenance`); Deno setup steps removed. `ci.yml`/`codeql.yml` paths updated to `src/**`, `tests/**`, `demo/**`.
- `pnpm-workspace.yaml` gained `minimumReleaseAgeExclude`, `allowBuilds: esbuild`, catalog `overrides` and `peerDependencyRules` (matching `vite-solid-svg` / `tinymce-solid`).
- `CLAUDE.md` (`@AGENTS.md`) added to shipped files.

### Changed

- **Vite 8+ only (breaking)**: `vite` moved from `peerDependencies` to `dependencies` (catalog version) since the plugin imports `createFilter` from `vite` at runtime; peer range narrowed to `^8.0.0`. `react` stays a peer (`^19.0.0`) with root devDependencies for tests.
- `createFilter` now comes from `vite` instead of `@rollup/pluginutils` (dependency dropped).
- `transformWithOxc` is now called with `lang: "js"` instead of `lang: "jsx"`. `htmlToReact` emits plain `createElement()` JS, so there is no JSX to parse; output is byte-identical across fixtures and slightly cheaper (no JSX parser pass).
- `load` now destructures `{ map, code }` from `transformWithOxc` and returns them directly (the esbuild-only string→object `map` normalization was removed along with the Vite ≤7 path).
- `package.json` scripts now delegate to `vp`/`vpr`/`vpx`: `dev` (`vp dev demo`), `bench` (`vpx demo/benchmark.ts`), `test` (`vp test`), `test:watch` (`vp test watch`), `format` (`vp fmt`), `lint` (`vpr lint:types && vpr lint:code`), `lint:types` (`tsc --noEmit && tsc --noEmit -p demo/tsconfig.json`), `prepublishOnly` (`vp up --latest && vp check --fix && vpr test`), `prepare` (`vp config`).
- Updated dependencies: `@thednp/domparser` `^0.2.0` → `^0.2.1`, `react`/`react-dom` `^19.3.0` → `^19.3.1`.
- Docs rewritten: `README.md` (React 19/Vite 8 requirements, `vp add`, `pnpm bench`, fresh benchmark numbers), `AGENTS.md` (Vite+ workflow, repo layout, conventions), `llms.txt` (LLM summary), `CHANGELOG.md`.
- Root `tsconfig.json` no longer sets `rootDir`; `demo/tsconfig.json` covers only `demo/**`.

### Fixed

- Type check errors under Vite+ type-aware lint / TS 7: `src/types.d.ts` now uses `import "./global.d.ts"` instead of a triple-slash reference; `src/global.d.ts` uses `Omit<SVGProps<SVGElement>, "width" | "height"> & { width?, height? }` (intersection) so `width={null}` / `height={null}` type-check (fixes TS2430 and TS2322 in `demo/App.tsx`).
- `vp lint` warnings: `no-implied-eval` in `tests/index.test.ts` silenced with targeted `oxlint-disable-next-line` comments.
- `vp check --fix` formatting applied across `package.json`, `src/`, `tests/`, `demo/` (Oxfmt).

### Removed

- **Removed `esbuildOptions` (breaking)**: the option is gone from `VitePluginSvgReactOptions` and is no longer forwarded to the transformer. Only `oxcOptions` remains, passed to `transformWithOxc`; the Vite ≤7 `transformWithEsbuild` path was removed entirely.
- Dropped the `@rollup/pluginutils` dependency, `@vitest/browser` devDependency, and removed `vitest.config.ts` (its responsibilities live in root `vite.config.ts`).
- Removed Deno-based scripts and the `.npmignore` file (npm uses `package.json#files`).

### Migration for consumers

Upgrade to `vite ^8` + `react ^19`, then drop `esbuildOptions` if you passed it:

```diff
reactSVG({
-  esbuildOptions: { target: "es2018" },
   oxcOptions: { target: "esnext" },
});
```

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

[Unreleased]: https://github.com/thednp/vite-react-svg/compare/0.2.1...HEAD
[0.2.1]: https://github.com/thednp/vite-react-svg/compare/0.2.0...0.2.1
[0.2.0]: https://github.com/thednp/vite-react-svg/compare/0.1.0...0.2.0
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
