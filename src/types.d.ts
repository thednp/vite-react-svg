import "./global.d.ts";

import type { ChildLike, DOMNode, NodeLike, ParseResult, RootNode } from "@thednp/domparser";

import type { OxcOptions, Plugin, ResolvedConfig, FilterPattern } from "vite";

export type VitePluginSvgReactOptions = {
  oxcOptions?: OxcOptions;
  exclude?: FilterPattern;
  include?: FilterPattern;
};

export declare const VitePluginReactSVG: (
  config?: VitePluginSvgReactOptions,
) => Plugin<VitePluginSvgReactOptions>;
export default VitePluginReactSVG;

export type ReactCode = {
  code: string;
  attributes?: Record<string, string | Record<string, string>>;
};

type ChildEl = ChildLike &
  Omit<NodeLike, "attributes"> & {
    attributes: Record<string, string>;
  } & {
    children: ChildLike[];
  };

/**
 * Converts a `ChildLike` to a React code string
 * @param input
 * @param depth
 */
export const DomToReact: (input: ChildEl, depth?: number) => string;

/**
 * Converts HTML to React code.
 */
export const htmlToReact: (input?: string) => ReactCode;

/** Converts HTML to DOMLike */
export const htmlToDOM: (input?: string) => ParseResult["root"];

/** Parses an SVG document into a DOM like tree (entities decoded). */
export const parseSvg: (input: string) => ParseResult;

/**
 * Returns a quoted string if the key is a valid identifier,
 * otherwise returns it JSON escaped.
 */
export const quoteText: (key: string) => string;

/**
 * Converts an inline style string to a React style object literal string.
 */
export const styleToObject: (style: string) => string;
