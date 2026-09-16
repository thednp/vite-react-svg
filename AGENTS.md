# AGENTS.md

> Guide for AI agents (and humans) working in `vite-react-svg`.

## Project Overview

`vite-react-svg` is a Vite plugin that transforms `*.svg?react` imports into React components using [@thednp/domparser](https://github.com/thednp/domparser). It emits `createElement` code and delegates JSX transpilation to Vite's `transformWithOxc` (Vite >=8 / rolldown) or `transformWithEsbuild` (Vite 7 and older).

- **Language**: ESM JavaScript (`src/*.mjs`) + TypeScript declarations (`src/*.d.ts`)
- **Runtime**: Vite 5/6/7/8, React 19
- **Entry**: `src/index.mjs:39` (`export default function vitePluginSvgReact`)
- **Transform pipeline**: `src/htmlToReact.mjs:143` (`htmlToReact`) → `src/htmlToReact.mjs:94` (`DomToReact`) → `src/index.mjs:22` (`transformSvgToReact`)
- **Identifier**: plugin `name: "react-svg"`, `enforce: "pre"` (`src/index.mjs:52-53`)

## Commands

Use `pnpm` (see `packageManager: pnpm@12.4.2` in `package.json:77`).

```bash
pnpm dev          # vite serve demo --config vite.config.ts (port 4000)
pnpm test         # vitest --run (auto-loads vitest.config.ts)
pnpm test:watch   # vitest (watch mode)
pnpm bench        # node --experimental-transform-types demo/benchmark.ts
pnpm lint         # deno lint src/*.mjs
pnpm fix:ts       # deno lint src/*.mjs --fix
pnpm format       # deno fmt src/*.mjs src/*.ts demo/*.tsx demo/*.ts
pnpm check:ts     # tsc --noEmit
pnpm update --latest && pnpm lint && pnpm format  # prepublishOnly
```

- **Do not** use `npm`/`yarn` to mutate `pnpm-lock.yaml`.
- **Do not** run `pnpm update --latest` in CI unless releasing.

## Project Structure

```
src/
  index.mjs        # Vite plugin — filter, publicDir resolve, transformSvgToReact, vite:transform* call
  htmlToReact.mjs  # Parser helpers: quoteText, styleToObject, camelCase, reactAttr, reactValue, htmlToDOM, DomToReact, htmlToReact
  types.d.ts       # VitePluginSvgReactOptions, ReactCode, DomToReact/htmlToReact signatures
  global.d.ts      # declare module "*.svg?react"
demo/
  App.tsx, index.tsx, index.html, benchmark.ts, vite-env.d.ts
tests/
  index.test.ts
  fixtures/{mock.ts, react.svg, react-no-props.svg}
vite.config.ts     # demo config using plugin
vitest.config.ts
tsconfig.json
```

## Conventions

### Code Style
- **Formatter**: `deno fmt` — 2-space indent, semicolons omitted in source? Follow existing `src/*.mjs` style; run `pnpm format` before commit.
- **Linter**: `deno lint src/*.mjs` — fix with `pnpm fix:ts`.
- **Types**: `tsc --noEmit` with `strict: true`, `allowJs: true`, `checkJs: true` (`tsconfig.json:3-28`). JSDoc `@typedef`/`@type` in `.mjs` files must stay in sync with `src/types.d.ts`.
- **ESM only**: `"type": "module"` (`package.json:24`). Use `import`/`export`, no `require`.

### Plugin Architecture
- `include` defaults to `["**/*.svg?react"]` (`src/index.mjs:43`). Use `createFilter(include, exclude)` from `@rollup/pluginutils` (`src/index.mjs:46`). Strip query/hash with `postfixRE = /[?#].*$/s` (`src/index.mjs:47`).
- Resolve absolute `/path.svg?react` against `config.publicDir` (`src/index.mjs:68-71`). Preserve `cwd`-relative logic.
- Detect transformer in `buildStart()` via `this.meta.viteVersion[0] >= 8` (`src/index.mjs:55-58`). Branch on `isOxc` for `transformWithOxc` vs `transformWithEsbuild`, `lang` vs `loader`, `oxcOptions` vs `esbuildOptions` (`src/index.mjs:79-87`).
- `transformSvgToReact` wraps `htmlToReact` output in `createElement` import + `export default function SVGComponent(props = {})` (`src/index.mjs:22-36`). Root spread is `...props`, children must **not** receive props (`src/htmlToReact.mjs:107`).

### SVG → React Mapping
- `reactAttr` (`src/htmlToReact.mjs:56-69`): `class→className`, `for→htmlFor`, `xmlns:xlink`/`xlink:*` → camelCase, `data-*`/`aria-*` passthrough, otherwise `camelCase`.
- `quoteText` (`src/htmlToReact.mjs:15-16`): quote non-identifier keys (`/^[a-zA-Z_$][a-zA-Z0-9_$]*$/`, single-char allowed).
- `styleToObject` (`src/htmlToReact.mjs:23-40`): `style="a: b; --v: x"` → `{a: "b", "--v": "x"}` (camelCase keys, preserve CSS vars, `JSON.stringify` values); required by React 19 (`style` must be object).
- `reactValue` (`src/htmlToReact.mjs:75-77`): always `"${val}"` quoted (except `style`, which uses `styleToObject`).
- `DomToReact` (`src/htmlToReact.mjs:94-136`): collect `attrParts`, push `...props` at depth `0` only, `join(", ")`; depth-indented `createElement("tag", {attrs}, ...children)`; text nodes emit `` `nodeValue` ``; `firstChildIsText` changes newline handling.

### Testing
- Framework: `vitest` with `@vitest/browser` and `@vitest/coverage-istanbul` (`package.json:63-75`, `vitest.config.ts` coverage `include: src/*.mjs`).
- Mock `vite` (`tests/index.test.ts:19-37`): stub `transformWithOxc`/`transformWithEsbuild` to echo `code`.
- Use fixtures `tests/fixtures/mock.ts` (`mockPlugin7Context`/`mockPlugin8Context`) to simulate `buildStart`.
- Call `plugin.load` as `Load` type (`tests/index.test.ts:14-17`) with `resolve(__dirname, "./fixtures/react.svg") + "?react"`.
- Assert: `code` contains `createElement`, `SVGComponent`, `props = {}`, `viewBox`; `map` is defined.

### Git / Releases
- Conventional commits not enforced, but keep `CHANGELOG.md` (Keep a Changelog) updated.
- Tags: `0.0.11`, `0.0.12` exist; current `package.json:3` version is `0.1.0` (current staging, `CHANGELOG.md:10` dated 2026-09-16). When bumping, update `package.json` and `CHANGELOG.md` links.
- CI: `.github/workflows/` (CodeQL, CI). Do not break `publicDir` or `query` handling — covered by tests.

## Agent Workflow

1. **Read before edit**: `src/index.mjs`, `src/htmlToReact.mjs`, `src/types.d.ts`, `tests/index.test.ts`, `README.md`.
2. **Plan**: For option/behavior changes, update `src/types.d.ts` + `src/index.mjs` + `README.md` + `CHANGELOG.md` + `llms.txt` together.
3. **Edit**: Keep `.mjs` + JSDoc + `.d.ts` in sync. Preserve `esbuildOptions` deprecated alias when touching options.
4. **Verify**:
   ```bash
   pnpm lint && pnpm check:ts && pnpm test
   # optional:
   pnpm format
   pnpm bench
   ```
5. **No new deps** without justification; prefer `@thednp/domparser` + `vite` + `@rollup/pluginutils`.
6. **Do not** commit `coverage/`, `node_modules/`, `dist-ssr/`, `*.local`.

## Pitfalls

- **Do not** add `...props` to child elements — only depth `0` (`src/htmlToReact.mjs:107`).
- **Do not** replace `vite.transformWithOxc`/`transformWithEsbuild` dynamic import (`src/index.mjs:78`) with static import — breaks Vitest mock.
- **Do not** change `include` default without updating `src/global.d.ts` and `README.md` Typescript section.
- **Do not** remove `postfixRE` — `?react` query must be stripped before `readFile`.
- **Do not** use `fs.readFileSync` — `load` is `async` and uses `fs.promises.readFile` (`src/index.mjs:73`).

## Useful References

- Plugin entry: `src/index.mjs:39`
- Transform: `src/htmlToReact.mjs:143`
- Types: `src/types.d.ts:21`
- Tests: `tests/index.test.ts:39` (`describe("vite-react-svg")`)
- Benchmark: `demo/benchmark.ts`
- Vite config: `vite.config.ts:10`
