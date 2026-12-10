import fs from "node:fs";
import path from "node:path";
import { createFilter, transformWithOxc } from "vite";
import { htmlToReact } from "./htmlToReact.mjs";

// The converter helpers declared in `src/types.d.ts` are part of the public
// API of the package root, re-export them so the types match the runtime.
export { DomToReact, htmlToDOM, htmlToReact, quoteText, styleToObject } from "./htmlToReact.mjs";
export { parseSvg } from "./svgParser.mjs";

/** @typedef {typeof import("./types").VitePluginReactSVG} VitePluginReactSVG */
/** @typedef {import("./types").VitePluginSvgReactOptions} VitePluginSvgReactOptions */
/** @typedef {import("vite").ResolvedConfig} ResolvedConfig */
/** @typedef {import("vite").BuildAppHook} BuildAppHook */
/** @typedef {import("vite").OxcOptions} OxcOptions */
/** @typedef {ThisParameterType<BuildAppHook>} PluginContext */

/**
 * Reads an SVG file.
 *
 * Vite resolves root absolute ids (e.g. `/logo.svg?react`) against the
 * public directory, but every other id is a plain file system path, even
 * when it points outside of the current working directory. The public
 * directory is therefore only used as a fallback for ids that cannot be
 * read from disk.
 *
 * @param {string} file
 * @param {string | undefined} publicDir
 * @returns {Promise<string>}
 */
async function readSvg(file, publicDir) {
  try {
    return await fs.promises.readFile(file, "utf8");
  } catch (error) {
    if (!publicDir || !file.startsWith("/")) throw error;
    return await fs.promises.readFile(path.resolve(publicDir, file.slice(1)), "utf8");
  }
}

/**
 * Compiles SVGs to React component code
 * @param {string} svgCode
 * @returns {string} the compiled code
 */
function transformSvgToReact(svgCode) {
  // Convert the SVG string directly to React code
  const reactCode = htmlToReact(svgCode);

  // Wrap the converted code in a component
  const componentCode = `
import { createElement } from "react";

export default function SVGComponent(props = {}) {
	return ${reactCode.code};
};
`.trim();

  return componentCode;
}

/** @type {VitePluginReactSVG} */
export default function vitePluginSvgReact(options = {}) {
  const { oxcOptions, include = ["**/*.svg?react"], exclude } = options;
  const filter = createFilter(include, exclude);
  const postfixRE = /[?#].*$/s;
  /** @type {Partial<ResolvedConfig>} */
  let config;

  return {
    name: "react-svg",
    enforce: "pre",

    // istanbul ignore next - impossible to test outside of vite runtime
    configResolved(cfg) {
      config = cfg;
    },
    async load(id) {
      if (filter(id)) {
        const file = id.replace(postfixRE, "");

        // Read the SVG file
        const svgCode = await readSvg(file, config?.publicDir);

        // Transform SVG to React component
        const componentCode = transformSvgToReact(svgCode);

        // Transform the component code using oxc.
        // `htmlToReact` already emits plain createElement() JS — there is no
        // JSX to parse, so "js" is the correct lang (byte-identical output to
        // "jsx", minus the JSX parser pass).
        // Keep sourcemaps on: Vite's dev server inlines a sourcemap into every
        // JS module regardless, and its high-resolution fallback map is larger
        // than the one oxc generates here. Production is unaffected
        // (build.sourcemap defaults to false).
        const { map, code } = await transformWithOxc(componentCode, id, {
          lang: "js",
          sourcemap: true,
          ...oxcOptions,
        });

        return {
          code,
          map,
        };
      }
      return null;
    },
  };
}
