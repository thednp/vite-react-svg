/**
 * comparing vite-react-svg with vite-plugin-svgr
 *
 * With Vite+
 * ```bash
 * vpx demo/benchmark.ts            # print results only
 * vpx demo/benchmark.ts --readme   # also update the BENCH block in README.md
 * ```
 * (package.json: `pnpm bench`, `pnpm bench:readme`)
 */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { performance } from "node:perf_hooks";
import svgPlugin from "../src/index.mjs";
import svgRPlugin from "vite-plugin-svgr";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const updateReadme = process.argv.includes("--readme");

const svg = svgPlugin();
const svgr = svgRPlugin();
const filePath = path.resolve(rootDir, "tests", "fixtures", "react.svg");
const ctx = {
  meta: {
    viteVersion: "8.0.0",
    // Mock rolldownVersion if needed for Vite 8+
    rolldownVersion: "0.100.0",
  },
};

// @ ts-expect-error - we only specify the vite version
// svg.buildStart.call(ctx);

// Warm-up phase to eliminate JIT compilation impact
console.log("Warming up...");
for (let i = 0; i < 10; i++) {
  // @ts-expect-error
  await svg.load(filePath);
  // @ts-expect-error
  await svgr.load?.call?.(ctx, filePath);
}

const samples = 5;
const iterations = 100;
const results = {
  "vite-react-svg": [] as number[],
  "vite-plugin-svgr": [] as number[],
};

// Run multiple samples for statistical significance
console.log("Benchmarking...");
for (let sample = 0; sample < samples; sample++) {
  // Test vite-react-svg
  const start1 = performance.now();
  for (let i = 0; i < iterations; i++) {
    // @ts-expect-error
    await svg.load(filePath + "?react");
  }
  const end1 = performance.now();
  results["vite-react-svg"].push(end1 - start1);

  // Test vite-plugin-svgr
  const start2 = performance.now();
  for (let i = 0; i < iterations; i++) {
    // @ts-expect-error
    await svgr.load?.call(ctx, filePath + "?react");
  }
  const end2 = performance.now();
  results["vite-plugin-svgr"].push(end2 - start2);
}

// Calculate statistics
const avg1 = results["vite-react-svg"].reduce((a, b) => a + b, 0) / samples;
const avg2 = results["vite-plugin-svgr"].reduce((a, b) => a + b, 0) / samples;

// Calculate standard deviation to show variation
const std1 = Math.sqrt(
  results["vite-react-svg"].reduce((acc, val) => acc + Math.pow(val - avg1, 2), 0) / samples,
);
const std2 = Math.sqrt(
  results["vite-plugin-svgr"].reduce((acc, val) => acc + Math.pow(val - avg2, 2), 0) / samples,
);

console.log("\nResults:");
console.log("vite-react-svg:", avg1.toFixed(2), "±", std1.toFixed(2), "ms");
console.log("vite-plugin-svgr:", avg2.toFixed(2), "±", std2.toFixed(2), "ms");
console.log(
  `Relative speed: vite-react-svg is ${(avg2 / avg1).toFixed(2)}x faster than vite-plugin-svgr`,
);

// Also compare first outputs to ensure they're equivalent
// @ts-expect-error
const comp1 = await svg.load(filePath + "?react");
// @ts-expect-error
const comp2 = await svgr.load?.call(ctx, filePath + "?react");

// Compare output sizes
console.log("\nOutput size comparison:");
console.log("vite-react-svg output size:", comp1 ? comp1.code.length : 0, "bytes");
console.log("vite-plugin-svgr output size:", comp2 ? comp2.code.length : 0, "bytes");

// Optionally regenerate the <!-- BENCH:START --> ... <!-- BENCH:END --> block in README.md
if (updateReadme) {
  const size1 = comp1 ? comp1.code.length : 0;
  const size2 = comp2 ? comp2.code.length : 0;
  const ratio = Math.round(avg2 / avg1);

  const bar1 = "█".repeat(Math.max(1, Math.min(20, Math.round((20 * avg1) / avg2))));
  const bar2 = "█".repeat(20);

  const timeW = Math.max("Time (ms)".length, avg1.toFixed(2).length, avg2.toFixed(2).length);
  const sizeW = Math.max("Output Size (bytes)".length, String(size1).length, String(size2).length);
  const row = (name: string, time: string, size: string) =>
    `| ${name.padEnd(16)} | ${time.padStart(timeW)} | ${size.padStart(sizeW)} |`;

  // Only the benchmark table + relative speed are generated; the **Notes** and
  // ## Key Advantages sections below the BENCH:END marker are maintained by hand.
  const fence = "```";
  const block = `Performance Benchmark (${iterations} iterations x ${samples} samples, \`pnpm bench\`):

| Plugin           | ${"Time (ms)".padStart(timeW)} | ${"Output Size (bytes)".padStart(sizeW)} |
| ---------------- | ${"-".repeat(timeW - 1)}: | ${"-".repeat(sizeW - 1)}: |
${row("vite-react-svg", `**${avg1.toFixed(2)}**`, `**${size1}**`)}
${row("vite-plugin-svgr", avg2.toFixed(2), String(size2))}

Relative Performance: **vite-react-svg** is ~${ratio}x faster on this machine!

Visual Performance Comparison:

${fence}
Processing Time (ms) - Lower is better
vite-react-svg  │${bar1} ${Math.round(avg1)}ms
vite-plugin-svgr│${bar2} ${Math.round(avg2)}ms
${fence}

**vite-react-svg** is ${ratio}x faster than **vite-plugin-svgr**. Last Bench: ${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}.
`;

  const readmePath = path.resolve(rootDir, "README.md");
  const readme = await fs.readFile(readmePath, "utf8");
  const next = readme.replace(
    /(<!-- BENCH:START -->)\n[\s\S]*?\n(<!-- BENCH:END -->)/,
    `$1\n\n${block}\n$2`,
  );
  if (next === readme) {
    throw new Error("BENCH:START/BENCH:END markers not found in README.md");
  }
  await fs.writeFile(readmePath, next);
  console.log("\nREADME.md BENCH block updated");
}
