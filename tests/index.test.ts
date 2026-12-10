import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { describe, expect, it, vi } from "vite-plus/test";
import type { VitePluginSvgReactOptions } from "../src/types";

// import plugin
import svgReact from "../src/index.mjs";
import {
  DomToReact,
  htmlToReact,
  quoteText,
  styleToObject,
  reactAttr,
} from "../src/htmlToReact.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));

type Load = (id: string, ops?: { ssr: boolean }) => Promise<{ code: string; map: null } | null>;

vi.mock("vite", async () => {
  const actual = await vi.importActual("vite");
  return {
    ...actual,
    // Mock any Vite exports if necessary
    transformWithOxc: vi.fn().mockImplementation((code) =>
      Promise.resolve({
        code, // return the same code that was passed
        map: { version: 3, sources: [], names: [], mappings: "" },
      }),
    ),
  };
});

describe("vite-react-svg", () => {
  it("should be a function", () => {
    expect(typeof svgReact).toBe("function");
  });

  it("should return a vite plugin object", () => {
    const plugin = svgReact();
    expect(plugin).toHaveProperty("name", "react-svg");
    expect(plugin).toHaveProperty("enforce", "pre");
    expect(typeof plugin.load).toBe("function");
  });

  it("should transform svg files with ?react query", async () => {
    const plugin = svgReact();

    const svgPath = resolve(__dirname, "./fixtures/react.svg");
    const result = await (plugin.load as Load)(svgPath + "?react");

    expect(result).toBeDefined();
    expect(typeof result?.code).toBe("string");

    // Check if the transformed code includes React imports
    expect(result?.code).toContain("import { createElement } from");

    // Check if the transformed code creates a component
    expect(result?.code).toContain("export default function SVGComponent");

    // Check if the component handles props
    expect(result?.code).toContain("props = {}");

    // Check if SVG content is included
    expect(result?.code).toContain("viewBox");

    // Check if SVG map is included
    expect(result?.map).toBeDefined();
  });

  it("should not have any default props", async () => {
    const plugin = svgReact();

    const svgPath = resolve(__dirname, "./fixtures/react-no-props.svg");
    const result = await (plugin.load as Load)(svgPath + "?react");

    if (!result) return;

    expect(result).toBeDefined();
    expect(typeof result.code).toBe("string");

    // Check if the transformed code includes React imports
    expect(result.code).toContain("import { createElement } from");
  });

  it("should not transform non-svg files", async () => {
    const plugin = svgReact();
    const result = await (plugin.load as Load)("test.js?react");
    expect(result).toBeNull();
  });

  it("should not transform svg files without ?react query", async () => {
    const plugin = svgReact();
    const result = await (plugin.load as Load)("test.svg");
    expect(result).toBeNull();
  });

  it("should resolve root absolute ids against the public directory", async () => {
    const plugin = svgReact();
    // @ts-expect-error - `configResolved` is a vite hook
    plugin.configResolved?.({ publicDir: resolve(__dirname, "./fixtures") });
    const result = await (plugin.load as Load)?.("/react.svg?react");
    expect(result?.code).toContain("viewBox");
  });

  it("should throw when the svg file cannot be found", async () => {
    const plugin = svgReact();
    await expect((plugin.load as Load)?.("/missing.svg?react")).rejects.toThrow(/ENOENT/);
    await expect((plugin.load as Load)?.("missing.svg?react")).rejects.toThrow(/ENOENT/);
  });

  it("should work with React special attributes", () => {
    // a set of tests to add full coverage
    // while the plugin is designed strictly for SVG
    // we still need to handle React attribute namespace
    const html = `
  <fieldset>
    "This is a text node"
    <svg xmlns:xlink="sample-text" xlink:actuate="sample-text" xlink:arcrole="sample" xlink:arcrole="test" xlink:role="bam" xlink:show="yes" xlink:title="Sample" xlink:type="svg"></svg>
    <button class="btn" aria-disabled="true" data-disabled="true" disabled>click me</button>
    <label for="text-input">Sample label</label>
    <input type="text" id="text-input" name="text-input" value="Sample value" />
  </fieldset>
    `.trim();

    const code = htmlToReact(html);
    expect(code.attributes).toEqual({});
  });

  it("should handle invalid markup", () => {
    expect(htmlToReact()).toEqual({ code: "", attributes: {} });

    for (const input of [{}, 0, false]) {
      try {
        // @ts-expect-error - we need to test these cases
        htmlToReact(input);
        expect.unreachable("should throw");
      } catch (er: unknown) {
        expect(er).toBeInstanceOf(TypeError);
        expect((er as TypeError).message).toEqual("input must be a string");
      }
    }
  });

  it("should decode entities in attributes and text", () => {
    const { code, attributes } = htmlToReact(
      '<svg data-a="a&amp;b"><text>x &#8212; y</text></svg>',
    );
    expect(attributes?.["data-a"]).toBe("a&b");
    expect(code).toContain("x — y");
  });

  it("should escape text and attribute values so generated code stays valid", () => {
    const { code } = htmlToReact(
      "<svg aria-label='say \"hi\"'><text>`tick` ${evil} a\\b</text></svg>",
    );
    expect(code).toContain('\\"hi\\"');
    expect(code).toContain('"`tick` ${evil} a\\\\b"');
    // oxlint-disable-next-line no-implied-eval
    expect(() => new Function("createElement", "props", `return ${code}`)).not.toThrow();
  });

  it("should render CDATA sections as literal text", () => {
    const { code } = htmlToReact("<svg><text><![CDATA[a < b & c]]></text></svg>");
    expect(code).toContain('"a < b & c"');
    expect(code).not.toContain("undefined");
  });

  it("should skip comments and processing instructions", () => {
    const { code } = htmlToReact('<?xml version="1.0"?><svg><!-- note --><path d="M0 0"/></svg>');
    expect(code).toContain('createElement("path"');
    expect(code).not.toContain("undefined");
    expect(code).not.toContain("?xml");
  });

  it("should keep siblings after a nested processing instruction", () => {
    const { code } = htmlToReact('<svg><?php echo 1 ?><path d="M0 0"/></svg>');
    expect(code).toContain('createElement("path"');
  });

  it("should handle node inputs without attributes or text value", () => {
    expect(DomToReact({ tagName: "g", nodeName: "G", children: [] } as never)).toBe(
      'createElement("g", {...props})',
    );
    expect(DomToReact({ nodeName: "#text", nodeValue: "" } as never)).toBe("");
    expect(DomToReact({ nodeName: "#cdata", nodeValue: "x" } as never)).toBe('"x"');
    expect(DomToReact({ nodeName: "#comment", nodeValue: "<!-- c -->" } as never)).toBe("");
  });

  it("should re-export the converter helpers from the package entry", async () => {
    const entry = await import("../src/index.mjs");
    expect(typeof entry.htmlToReact).toBe("function");
    expect(typeof entry.htmlToDOM).toBe("function");
    expect(typeof entry.DomToReact).toBe("function");
    expect(typeof entry.quoteText).toBe("function");
    expect(typeof entry.styleToObject).toBe("function");
    expect(typeof entry.parseSvg).toBe("function");
    expect(entry.htmlToReact).toBe(htmlToReact);
  });

  it("should accept plugin options", () => {
    const options: Partial<VitePluginSvgReactOptions> = {
      include: "**/*.svg",
    };
    const plugin = svgReact(options);
    expect(plugin).toBeDefined();
  });

  // ——— React 19 / style & edge-case regressions ———

  it("should convert style string to React object (root)", () => {
    const { code } = htmlToReact('<svg style="color: red; background-color: blue"></svg>');
    expect(code).toContain('style: {color: "red", backgroundColor: "blue"}');
    expect(code).not.toContain('style: "color: red');
    // syntax valid
    // oxlint-disable-next-line no-implied-eval
    expect(() => new Function("createElement", "props", `return ${code}`)).not.toThrow();
  });

  it("should convert style string on children and preserve props spread", () => {
    const { code } = htmlToReact(
      '<svg viewBox="0 0 24 24" style="color: red;"><rect style="fill: red; stroke-width: 2" /></svg>',
    );
    expect(code).toContain('style: {color: "red"}');
    expect(code).toContain('style: {fill: "red", strokeWidth: "2"}');
    expect(code).toContain("...props");
    // child must not get ...props
    const childSpreadCount = (code.match(/\.\.\.props/g) || []).length;
    expect(childSpreadCount).toBe(1);
  });

  it("should handle CSS variables and empty/malformed style", () => {
    expect(styleToObject("--my-var: 10px; color: red")).toBe('{"--my-var": "10px", color: "red"}');
    expect(styleToObject("")).toBe("{}");
    expect(styleToObject("  ")).toBe("{}");
    expect(styleToObject("color; ; background: blue")).toBe('{background: "blue"}');
    expect(styleToObject("color:; :red")).toBe("{}");
    // value containing colon (url)
    expect(
      htmlToReact('<svg style="background: url(https://example.com/a:b)"></svg>').code,
    ).toContain('background: "url(https://example.com/a:b)"');
  });

  it("should handle empty SVG without leading comma", () => {
    const { code } = htmlToReact("<svg></svg>");
    expect(code).toBe('createElement("svg", {...props})');
    expect(code).not.toContain("{,");
    // oxlint-disable-next-line no-implied-eval
    expect(() => new Function("createElement", "props", `return ${code}`)).not.toThrow();
  });

  it("should handle minimal SVG with viewBox and no leading comma", () => {
    const { code } = htmlToReact('<svg viewBox="0 0 24 24"></svg>');
    expect(code).toBe('createElement("svg", {viewBox: "0 0 24 24", ...props})');
  });

  it("should not quote single-char attributes and allow $", () => {
    expect(quoteText("r")).toBe("r");
    expect(quoteText("d")).toBe("d");
    expect(quoteText("x")).toBe("x");
    expect(quoteText("rx")).toBe("rx");
    expect(quoteText("$value")).toBe("$value");
    expect(quoteText("viewBox")).toBe("viewBox");
    expect(quoteText("data-value")).toBe('"data-value"');
    expect(quoteText("aria-hidden")).toBe('"aria-hidden"');

    // check via htmlToReact that single-char appears unquoted
    const { code } = htmlToReact('<svg><circle r="2" cx="0" d="M0 0" /></svg>');
    expect(code).toContain('r: "2"');
    expect(code).not.toContain('"r": "2"');
    expect(code).toContain('d: "M0 0"');
  });

  it("should preserve data-*/aria-* via reactAttr and handle hyphenated", () => {
    expect(reactAttr("data-value")).toBe("data-value");
    expect(reactAttr("aria-hidden")).toBe("aria-hidden");
    expect(reactAttr("stroke-width")).toBe("strokeWidth");
    expect(reactAttr("clip-path")).toBe("clipPath");
    expect(reactAttr("class")).toBe("className");
    expect(reactAttr("for")).toBe("htmlFor");
  });

  it("should render style objects with React 19 SSR without throwing", async () => {
    const React = (await import("react")).default;
    const { renderToString } = await import("react-dom/server");
    const { code } = htmlToReact(
      '<svg style="color: red; background-color: blue"><rect style="fill: red" /></svg>',
    );
    // oxlint-disable-next-line no-implied-eval
    const el = new Function("createElement", "props", `return ${code}`)(React.createElement, {});
    expect(el.props.style).toEqual({ color: "red", backgroundColor: "blue" });
    const html = renderToString(el);
    expect(html).toContain('style="color:red;background-color:blue"');
  });

  it("should render empty SVG with props spread via plugin load", async () => {
    const { htmlToReact: h2r } = await import("../src/htmlToReact.mjs");
    const vite = await import("vite");
    const code = h2r("<svg></svg>").code;
    const comp = `import { createElement } from "react"; export default function SVGComponent(props = {}) { return ${code}; }`;
    const res = await vite.transformWithOxc(comp, "empty.svg?react", {
      lang: "jsx",
      sourcemap: true,
    });
    expect(res.code).toBeDefined();
    expect(res.code).toContain("createElement");
  });
});
