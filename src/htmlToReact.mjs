import { parseSvg } from "./svgParser.mjs";

/** @typedef {typeof import("./types").DomToReact} DomToReact */
/** @typedef {typeof import("./types").htmlToDOM} htmlToDOM */
/** @typedef {import("@thednp/domparser").NodeLike} NodeLike */
/** @typedef {import("@thednp/domparser").ChildLike} ChildLike */
/** @typedef {import("@thednp/domparser").ParseResult} ParseResult */
/** @typedef {typeof import("./types").htmlToReact} htmlToReact */

/**
 * Returns a quoted string if the key is a valid identifier,
 * otherwise returns it JSON escaped.
 * @type {typeof import('./types').quoteText}
 */
export const quoteText = (key) =>
  /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key) ? key : JSON.stringify(key);

/**
 * Converts an inline style string to a React style object literal string.
 * @param {string} style
 * @returns {string}
 */
export const styleToObject = (style) => {
  if (!style || typeof style !== "string") return "{}";
  const entries = style
    .split(";")
    .map((decl) => decl.trim())
    .filter(Boolean)
    .map((decl) => {
      const colon = decl.indexOf(":");
      if (colon === -1) return null;
      const prop = decl.slice(0, colon).trim();
      const value = decl.slice(colon + 1).trim();
      if (!prop || !value) return null;
      const reactProp = prop.startsWith("--") ? prop : camelCase(prop);
      // JSON.stringify safely quotes and escapes the value
      return `${quoteText(reactProp)}: ${JSON.stringify(value)}`;
    })
    .filter(Boolean);
  return `{${entries.join(", ")}}`;
};

/**
 * Transform a string to camel case.
 * @param {string} input source string
 */
export const camelCase = (input) =>
  input
    ?.trim()
    .replace(/(?:^\w|[A-Z]|\b\w)/g, (word, index) =>
      index === 0 ? word.toLowerCase() : word.toUpperCase(),
    )
    .replace(/\s+|-/g, "");

/**
 * Returns the React equivalent of attribute name.
 * @param {string} att
 */
export const reactAttr = (att) => {
  if (att === "for") return "htmlFor";
  if (att === "class") return "className";
  if (att === "xmlns:xlink") return "xmlnsXlink";
  if (att === "xlink:actuate") return "xlinkActuate";
  if (att === "xlink:arcrole") return "xlinkArcrole";
  if (att === "xlink:role") return "xlinkRole";
  if (att === "xlink:show") return "xlinkShow";
  if (att === "xlink:title") return "xlinkTitle";
  if (att === "xlink:type") return "xlinkType";
  if (att.startsWith("data-") || att.startsWith("aria-")) return att;
  if (att.includes("-")) return camelCase(att);
  return att;
};

/**
 * Returns the React value as a JSON string literal (numbers stay bare).
 * @param {string | number} val
 */
export const reactValue = (val) => {
  return JSON.stringify(val);
};

/**
 * Converts HTML to React code.
 *
 * @type {htmlToDOM}
 */
export const htmlToDOM = (input) => {
  if (input === undefined || input === null) return { nodeName: "#document", children: [] };
  if (typeof input !== "string") throw new TypeError("input must be a string");
  return parseSvg(input).root;
};

/**
 * Finds the root element of a parsed document.
 *
 * Text, comments and processing instructions (e.g. `<?xml ... ?>`) can
 * precede the root element, they are not part of the component.
 *
 * @param {ReturnType<htmlToDOM>} doc
 * @returns {ChildLike | undefined}
 */
const findRoot = (doc) => {
  for (const child of doc.children) {
    if (!child.tagName || child.tagName.startsWith("?")) continue;
    return child;
  }
  return undefined;
};

/**
 * Converts a `DOMNode` to a React code string
 * @type {DomToReact}
 */
export const DomToReact = (input, depth = 0) => {
  const { tagName, nodeName, attributes, children, nodeValue } = input;
  // text nodes are string literals, comments are not rendered
  if (nodeName === "#text" || nodeName === "#cdata") {
    return nodeValue ? JSON.stringify(nodeValue) : "";
  }
  if (!tagName || tagName.startsWith("?")) return "";

  const firstChildIsText = children?.[0]?.nodeName === "#text";
  const attributeEntries = Object.entries(attributes || {});
  const spaces = "  ".repeat(depth);
  let output = spaces + `createElement("${tagName}", `;

  const attrParts = attributeEntries.map(([key, value]) => {
    const name = reactAttr(key);
    if (name === "style") {
      return `${quoteText(name)}: ${styleToObject(String(value))}`;
    }
    return `${quoteText(name)}: ${reactValue(value)}`;
  });
  if (depth === 0) attrParts.push("...props");
  const attributesHTML = attrParts.join(", ");
  output += `{${attributesHTML}}`;

  const childCodes = [];
  if (children?.length) {
    for (const child of children) {
      // @ts-expect-error - this is mjs, ChildLike is not assignable to ChildEl
      const childCode = DomToReact(child, depth + 1);
      if (!childCode) continue;
      const prefix = firstChildIsText
        ? attributeEntries.length
          ? " "
          : ""
        : "\n" + "  ".repeat(depth + 1);
      childCodes.push(prefix + childCode);
    }
  }

  if (childCodes.length) {
    output += "," + childCodes.join(",");
    output += !firstChildIsText ? "\n" + "  ".repeat(depth + 1) + ")" : ")";
  } else {
    output += ")";
  }

  return output;
};

/**
 * Converts HTML markup to React code.
 *
 * @type {htmlToReact}
 */
export const htmlToReact = (input) => {
  const doc = htmlToDOM(input);
  const rootNode = findRoot(doc);
  if (!rootNode) return { code: "", attributes: {} };
  const { tagName, nodeName, attributes, children } = rootNode;
  // @ts-expect-error - this is mjs, the domparser node types are looser than ChildEl
  const code = DomToReact({ tagName, nodeName, attributes, children });

  return { code, attributes };
};
