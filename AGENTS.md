# AGENTS.md

Guidance for AI coding agents working in this repo. Keep changes small, typed, and covered by tests.

## Project summary

`vite-react-svg` is a Vite plugin (ESM only) that transforms `*.svg?react` imports into React 19 components. Fast SVG parsing via `@thednp/domparser`, codegen to `createElement()` calls, then run through Vite's `transformWithOxc` as plain JS (`lang: "js"`, Vite 8+, rolldown).

**React 19 only.** Generated components import `createElement` from `react`; inline `style` attributes are converted to style objects (`styleToObject`) because React 19 rejects string `style` props. Consumers must be on `react ^19` and `vite ^8`.

## Repo layout

- `src/index.mjs` — plugin entry (`name: "react-svg"`, `enforce: "pre"`, `load` hook). Reads the SVG file, calls `htmlToReact`, wraps in `SVGComponent`, runs `transformWithOxc`. `createFilter` comes from `vite` (runtime dependency, catalog version). Keep `include` default `["**/*.svg?react"]`.
- `src/svgParser.mjs` — `parseSvg()`, a thin adapter over `@thednp/domparser` (runtime dependency): `Parser({ decodeEntities: true })` plus iterative tree normalization (CDATA comment nodes recovered as `#cdata` text, processing instructions flattened to leaves, `?`-names filtered out of `tags`/`components`). Known upstream limitations: SVG shape elements are treated as self-closing (their children become siblings) and whitespace around `=` splits attributes.
- `src/htmlToReact.mjs` — `htmlToDOM` / `DomToReact` / `htmlToReact` / `quoteText` / `styleToObject` / `reactAttr` / `reactValue`. Root element emits `{...attrs, ...props}`; children emit plain `{...attrs}`. Text nodes are JSON string literals; comments and processing instructions are skipped. `style="a: b; --v: x"` becomes `style: {a: "b", "--v": "x"}`. Do not break this — React 19 throws on string `style`.
- `src/types.d.ts` — public types (`VitePluginSvgReactOptions`, `VitePluginReactSVG`, `htmlToReact`, `DomToReact`, …). `import "./global.d.ts"` at the top (no triple-slash reference). `src/global.d.ts` — `*.svg?react` module declaration; `width`/`height` accept `null` via `Omit<SVGProps<SVGElement>, "width" | "height"> & {… | null}`.
- `tests/index.test.ts`, `tests/fixtures/` — vitest suite (imports from `vite-plus/test`). `vite` is mocked (`transformWithOxc` only; `transformWithEsbuild` mock removed with Vite ≤7 support).
- `demo/` — its own workspace package (`demo/package.json`, react + react-dom + `@vitejs/plugin-react`), served by `demo/vite.config.ts` (`vp dev demo` / `pnpm dev`, port 4000). `demo/benchmark.ts` compares against `vite-plugin-svgr` (`pnpm bench`); `--readme` regenerates only the `<!-- BENCH:START/END -->` block in `README.md` (`pnpm bench:readme`).
- `vite.config.ts` (root) — testing tooling only: `test.coverage` (istanbul, `src/*.mjs`). No `vitest.config.ts` anymore.
- `tsconfig.json` — root project (tests + `src/types.d.ts`). `demo/tsconfig.json` — demo app, type-checked via `tsc --noEmit -p demo/tsconfig.json`.

## Commands

Vite+ (`vp`) owns formatting, lint, types, tests and builds. pnpm remains the package manager.

```sh
vp install          # after pulling changes
vp check            # fmt + lint + typecheck (use --fix to apply)
vp test             # run the suite once
vp test watch       # watch mode
vp dev demo         # serve demo/ on port 4000 (demo/vite.config.ts)
vpx demo/benchmark.ts           # benchmark vs vite-plugin-svgr (print only)
vpx demo/benchmark.ts --readme  # benchmark + update the BENCH block in README.md
```

Via package.json scripts: `pnpm dev`, `pnpm bench`, `pnpm bench:readme`, `pnpm test`, `pnpm test:watch`, `pnpm format`, `pnpm lint`, `pnpm lint:types`, `pnpm lint:code`, `pnpm fix:ts`, and `pnpm prepublishOnly`.

Run `vp check` and `vp test` before considering work done.

## Code conventions

- ESM only (`"type": "module"`). Source is `.mjs` with JSDoc type annotations referencing `./types`; real types live in `src/*.d.ts`. When changing `.mjs` behavior, update `src/types.d.ts` to match.
- Format with `vp fmt` (Oxfmt). Lint with `vp lint` (Oxlint, type-aware). No Deno tooling — don't reintroduce `deno fmt`/`deno lint`.
- Only `oxcOptions` is forwarded to `transformWithOxc` (Vite 8+); the Vite ≤7 `transformWithEsbuild` fallback and `esbuildOptions` option were removed in 0.2.0.
- Coverage uses istanbul with `/* istanbul ignore next */` on Vite-runtime-only branches (`configResolved`, parts of `load`). Don't remove those comments; don't add untestable runtime branches without them.
- Keep `package.json#files` in sync if you add/remove shipped files under `src/`.
- Root `vite.config.ts` must stay test-only; demo config lives in `demo/vite.config.ts`. Don't pass `demo` positionally in a way that overrides config resolution — `vp dev demo` picks up `demo/vite.config.ts`.

## Tests

- Add/extend cases in `tests/index.test.ts` for any `htmlToReact` / `DomToReact` / plugin `load` change. Fixture SVGs live in `tests/fixtures/`; plugin contexts in `tests/fixtures/mock.ts`.
- Assert on generated code strings (`SVGComponent`, `createElement`, `style: {…}`, `viewBox`, `props = {}`) — see existing tests.
- Keep 100% coverage of `src/` (check `vp test` coverage output).

## Docs

- Update `README.md` when options or usage change.
- Update `CHANGELOG.md` (Keep a Changelog) under `[Unreleased]`.
- `llms.txt` is the LLM-consumable summary — update it if the public API changes.
- `CLAUDE.md` just points at this file (`@AGENTS.md`).

## Git

- Don't commit unless asked. Don't change git config, skip hooks, or force-push.
- Small, focused diffs; never commit secrets or `node_modules/` / `coverage/` / `dist/` output.

<!--VITE PLUS START-->

# Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at https://viteplus.dev/guide/.

## Built-in Commands vs Scripts

`vp <name>` runs a built-in command. `vp run <name>` runs a `package.json` script or a `vite.config.ts` task. Scripts cannot overwrite built-ins, so `vp dev` and `vp run dev` may do different things. Check `package.json` and `vite.config.ts` first, and run `vp run <name>` when the project defines a script or task with that name.

## Running Scripts

Run TypeScript and JavaScript files with `vpx <file>`, for example `vpx ./scripts/seed.ts --dry-run`. It handles enums, decorators, JSX, and tsconfig `paths`, so do not add `tsx` or `ts-node` to run scripts. `vpx --watch <file>` reruns the file when a file it uses changes, in place of `tsx watch`. `vp node <file>` runs plain Node.js.

## Tool Versions

Run `vp toolchain` to show versions and relationships in the active Vite+
release. Add a tool name to select part of the graph. For example, run
`vp toolchain vite`. Use `--global` to ignore the local `vite-plus` package. Use
`vp why <package>` to show the package-manager dependency graph.

## Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp check` and `vp test` to format, lint, type check and test changes.
- [ ] Check if there are `vite.config.ts` tasks or `package.json` scripts necessary for validation, run via `vp run <script>`.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.

<!--VITE PLUS END-->
