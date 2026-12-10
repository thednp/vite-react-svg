import { defineConfig } from "vite-plus";

// Root config holds testing tooling only. The demo app lives in demo/ and is
// served via demo/vite.config.ts (`vp dev demo` / `pnpm dev`).
export default defineConfig({
  staged: { "*": "vp check --fix" },
  test: {
    include: ["tests/**.test.ts"],
    coverage: {
      provider: "istanbul",
      reporter: ["html", "text", "lcov"],
      enabled: true,
      include: ["src/index.mjs", "src/htmlToReact.mjs", "src/svgParser.mjs"],
    },
  },
});
