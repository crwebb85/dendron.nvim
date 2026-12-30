import {
  assertUnreachable,
  ConfigUtils,
  DendronError,
  type DNoteRefLink,
  type DVault,
  ERROR_STATUS,
  getSlugger,
  type DendronConfig,
  type NoteDicts,
  type NotePropsMeta,
  type OptionalExceptFor,
  ProcFlavor,
} from "@dendronhq/common-all";
import rehypePrism from "rehype-prism-plus";
// @ts-ignore
import mermaid from "@dendronhq/remark-mermaid";
import _ from "lodash";
import link from "rehype-autolink-headings";
import math from "remark-math";
import { toMarkdown } from "mdast-util-to-markdown";
// @ts-ignore
import variables from "remark-variables";
// @ts-ignore
import katex from "rehype-katex";
import raw from "rehype-raw";
import slug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import { unified } from "unified";
import { abbrPlugin } from "./remark/abbr.js";
import remarkGfm from "remark-gfm";
import frontmatterPlugin from "remark-frontmatter";
import remarkParse from "remark-parse";
import remark2rehype from "remark-rehype";
// import rehypeWrap from "rehype-wrap";
import { wrap } from "./rehype/wrap.js";
import {
  initializeLegacyVFile,
  hideModernVFileValue,
  type DendronProcessor,
  type DendronTransformer,
} from "./processor.js";
import { hierarchies } from "./remark/index.js";
import { backlinks } from "./remark/backlinks.js";
import { type BacklinkOpts, backlinksHover } from "./remark/backlinksHover.js";
import { blockAnchors } from "./remark/blockAnchors.js";
import { dendronHoverPreview } from "./remark/dendronPreview.js";
import { dendronPub, type DendronPubOpts } from "./remark/dendronPub.js";
import { extendedImage } from "./remark/extendedImage.js";
import { hashtags } from "./remark/hashtag.js";
import { noteRefsV2 } from "./remark/noteRefsV2.js";
import { userTags } from "./remark/userTags.js";
import { wikiLinks, type WikiLinksOpts } from "./remark/wikiLinks.js";
import { DendronASTDest, DendronASTTypes, type UnistNode } from "./types.js";
import path from "path";
import type { Node, Parent } from "unist";
import visit from "unist-util-visit";
import YAML from "js-yaml";

export { ProcFlavor };

type LegacyMarkdownVisitor = (node: Node) => string;
type LegacyMarkdownExtension = {
  handlers: Record<string, LegacyMarkdownVisitor>;
};

function createMarkdownCompiler(
  processor: DendronProcessor,
): DendronProcessor["Compiler"] {
  function compiler(tree: Node, file: unknown): string {
    hideModernVFileValue(file);
    const options = {
      ...((processor.data("settings") as Record<string, unknown> | null) ?? {}),
      extensions: [
        ...((processor.data("toMarkdownExtensions") as
          | LegacyMarkdownExtension[]
          | null) ?? []),
      ],
    } as NonNullable<Parameters<typeof toMarkdown>[1]>;
    const output = toMarkdown(
      tree as unknown as Parameters<typeof toMarkdown>[0],
      options,
    );
    return (tree as { type?: string }).type === "root"
      ? output
      : output.replace(/\n$/, "");
  }
  return compiler as unknown as DendronProcessor["Compiler"];
}

const initializeLegacyMarkdownVisitors = function (
  this: DendronProcessor,
): void {
  if (typeof this.Compiler !== "function") {
    this.Compiler = createMarkdownCompiler(this);
  }
  if (!Object.prototype.hasOwnProperty.call(this.Compiler.prototype, "visitors")) {
    Object.defineProperty(this.Compiler.prototype, "visitors", {
      configurable: true,
      value: {},
      writable: true,
    });
  }
};

function applyLegacyInlineTokenizers(
  Parser: DendronProcessor,
  tree: Node,
  file: unknown,
): Node {
  visit(tree, "image", (node, index, parent) => {
    if (!parent || index === undefined || index === null) return;
    const next = parent.children[index + 1] as Node & { value?: string } | undefined;
    if (!next || next.type !== "text" || typeof next.value !== "string") return;
    const match = /^\{([^{}]*)\}/.exec(next.value);
    if (!match) return;
    let props: Record<string, unknown>;
    try {
      const loaded = YAML.load(match[0]);
      if (!loaded || typeof loaded !== "object" || Array.isArray(loaded)) return;
      props = loaded as Record<string, unknown>;
    } catch {
      return;
    }
    const extended = {
      ...node,
      type: "extendedImage",
      props,
      value: `${(node as Node & { value?: string }).value ?? ""}${match[0]}`,
    } as Node;
    parent.children[index] = extended;
    if (match[0].length === next.value.length) {
      parent.children.splice(index + 1, 1);
    } else {
      next.value = next.value.slice(match[0].length);
    }
  });

  visit(tree, "text", (node, index, parent) => {
    if (!parent || !("value" in node) || typeof node.value !== "string") {
    return;
    }

    const value = node.value;
    const previous =
      index !== undefined && index !== null && index > 0
        ? parent.children[index - 1]
        : undefined;
    const previousValue =
      typeof (previous as Node & { value?: unknown } | undefined)?.value ===
      "string"
        ? (previous as Node & { value: string }).value
        : undefined;
    const blockedInitialSymbol =
      previousValue !== undefined &&
      previousValue.length > 0 &&
      !/\s$/.test(previousValue) &&
      value[0] !== undefined &&
      /[#@]/.test(value[0]);
    if (blockedInitialSymbol && previous && index !== undefined && index !== null) {
      (previous as Node & { value: string }).value += value;
      parent.children.splice(index, 1);
      return;
    }
    const children: Node[] = [];
    let offset = 0;
    let textStart = 0;
    const position = (node as Node & {
    position?: {
      start: { line: number; column: number; offset?: number };
      end: { line: number; column: number; offset?: number };
    };
    }).position;

    const pointAt = (index: number) => {
    if (!position) return undefined;
    const prefix = value.slice(0, index);
    const lines = prefix.split("\n");
    return {
      line: position.start.line + lines.length - 1,
      column:
        lines.length === 1
          ? position.start.column + index
          : lines[lines.length - 1].length + 1,
      ...(position.start.offset === undefined
        ? {}
        : { offset: position.start.offset + index }),
    };
    };

    const flushText = (end: number) => {
    if (end > textStart) {
      const textNode = {
        type: "text",
        value: value.slice(textStart, end),
      } as Node & { value: string };
      const start = pointAt(textStart);
      const finish = pointAt(end);
      if (start && finish) {
        textNode.position = { start, end: finish };
      }
      children.push(textNode);
    }
    };

    while (offset < value.length) {
    if (offset === 0 && blockedInitialSymbol) {
      offset += 1;
      continue;
    }
    if (offset > 0 && value[offset - 1] === "[" && value[offset] === "[") {
      offset += 1;
      continue;
    }
    let replacement: Node | undefined;
    let consumed = 0;
    const footnote = /^\[\^([^\]\n]+)\]/.exec(value.slice(offset));
    if (footnote) {
      replacement = {
        type: "footnoteReference",
        identifier: footnote[1].toLowerCase(),
        label: footnote[1],
      } as Node;
      consumed = footnote[0].length;
    }
    for (const method of Parser.prototype.inlineMethods) {
      if (replacement) break;
      const tokenizer = Parser.prototype.inlineTokenizers[method] as
        | ((eat: (value: string) => (node: Node) => Node, value: string) => Node | void) & {
            locator?: (value: string, fromIndex: number) => number;
          }
        | undefined;
      if (!tokenizer) {
        continue;
      }
      const input = value.slice(offset);
      if (tokenizer.locator && tokenizer.locator(input, 0) !== 0) {
        continue;
      }
      let eaten = "";
      const eat = (token: string) => (tokenNode: Node) => {
        eaten = token;
        return tokenNode;
      };
      eat.now = () => undefined;
      const parserContext = {
        file,
        tokenizeInline: (text: string) => [
          { type: "text", value: text } as Node & { value: string },
        ],
      };
      const tokenNode = tokenizer.call(parserContext, eat, input);
      if (tokenNode && eaten.length > 0) {
        replacement = tokenNode;
        consumed = eaten.length;
        break;
      }
    }

    if (!replacement) {
      offset += 1;
      continue;
    }

    flushText(offset);
    if (position && !replacement.position) {
      const start = pointAt(offset);
      const end = pointAt(offset + consumed);
      replacement.position = {
        indent: [],
        start: start!,
        end: end!,
      };
    }
    children.push(replacement);
    offset += consumed;
    textStart = offset;
    }

    flushText(value.length);
    if (children.length > 0) {
    parent.children.splice(parent.children.indexOf(node), 1, ...children);
    }
  });
  visit(tree, (node) => {
    if (!("children" in node)) return;
    const children = (node as Parent).children;
    for (let index = 1; index < children.length; index += 1) {
      const current = children[index] as Node & { value?: string };
      const previous = children[index - 1] as Node & { value?: string };
      if (
        (current.type === DendronASTTypes.HASHTAG ||
          current.type === DendronASTTypes.USERTAG) &&
        previous.type === "text" &&
        typeof previous.value === "string" &&
        typeof current.value === "string" &&
        !/\s$/.test(previous.value)
      ) {
        previous.value += current.value;
        children.splice(index, 1);
        index -= 1;
      }
    }
  });
  return tree;
}

export const initializeLegacyMarkdownParser = function (
  this: DendronProcessor,
): DendronTransformer {
  const modernParser = this.Parser ?? this.parser;
  const Parser = modernParser ?? function LegacyParser() {};
  this.Parser = Parser;
  Parser.prototype.inlineTokenizers ??= {};
  Parser.prototype.inlineMethods ??= ["link"];

  if (modernParser && !modernParser.__dendronLegacyWrapped) {
    const wrappedParser = function (doc: unknown, file: unknown) {
      const parsed = applyLegacyInlineTokenizers(
        wrappedParser,
        modernParser(doc, file),
        file,
      );
      return parsed;
    };
    wrappedParser.prototype = modernParser.prototype;
    wrappedParser.__dendronLegacyWrapped = true;
    this.parser = wrappedParser;
    this.Parser = wrappedParser;
  }

  return (tree: Node, file: unknown): Node => {
    return applyLegacyInlineTokenizers(this.Parser, tree, file);
  };
};

const configureLegacyMarkdownVisitors = function (
  this: DendronProcessor,
): void {
  const visitors = this.Compiler.prototype.visitors;
  if (!visitors) {
    return;
  }

  const processor = this;
  const handlers: Record<string, LegacyMarkdownVisitor> = {};
  for (const [type, visitor] of Object.entries(visitors)) {
    handlers[type] = function (this: unknown, node: Node): string {
      const context =
        this && typeof this === "object"
          ? {
              ...(this as Record<string, unknown>),
              file:
                (this as Record<string, unknown>).file ??
                ({ data: processor.data() } as unknown),
            }
          : { file: { data: processor.data() } };
      return (visitor as unknown as (this: unknown, node: Node) => string).call(
        context,
        node,
      );
    };
  }
  const extensions = this.data("toMarkdownExtensions") as
    | LegacyMarkdownExtension[]
    | null;
  if (extensions?.[0]) {
    Object.assign(extensions[0].handlers, handlers);
  }
  const settings = (this.data("settings") as Record<string, unknown> | null) ?? {};
  this.data("settings", {
    ...settings,
    extensions: [
      ...((this.data("toMarkdownExtensions") as
        | LegacyMarkdownExtension[]
        | null) ?? []),
    ],
  });
  this.Compiler = createMarkdownCompiler(this);
};

const rehypeStringifyCompat = function (this: DendronProcessor): void {
  const attachRehypeStringify = rehypeStringify as unknown as (
    this: DendronProcessor,
  ) => void;
  attachRehypeStringify.call(this);
  const modernCompiler = this.compiler;
  if (modernCompiler) {
    this.Compiler = function compiler(tree: Node, file: unknown): unknown {
      hideModernVFileValue(file);
      return modernCompiler(tree, file);
    };
  }
};

/**
 * What mode a processor should run in
 */
export enum ProcMode {
  /**
   * Expect no properties from {@link ProcDataFullV5} when running the processor
   */
  NO_DATA = "NO_DATA",
  /**
   * Expect all properties from {@link ProcDataFullV5} when running the processor
   */
  FULL = "all data",
  /**
   * Running processor in import mode. Notes don't exist. Used for import pods like {@link MarkdownPod}
   * where notes don't exist in the engine prior to import.
   */
  IMPORT = "IMPORT",
}

/**
 * Options for how processor should function
 */
export type ProcOptsV5 = {
  /**
   * Determines what information is passed in to `Proc`
   */
  mode: ProcMode;
  /**
   * Don't attach compiler if `parseOnly`
   */
  parseOnly?: boolean;
  /**
   * Are we using specific variant of processor
   */
  flavor?: ProcFlavor;
};

/**
 * Data to initialize the processor
 */
export type ProcDataFullOptsV5 = {
  vault: DVault;
  fname: string;
  dest: DendronASTDest;
  config: DendronConfig;
  vaults?: DVault[];

  /**
   * Check to see if we are in a note reference.
   */
  insideNoteRef?: boolean;
  /**
   * frontmatter variables exposed for substitution
   */
  fm?: unknown;
  wikiLinksOpts?: WikiLinksOpts;
  publishOpts?: DendronPubOpts;
  backlinkHoverOpts?: BacklinkOpts;
  wsRoot?: string;
  noteToRender: NotePropsMeta;
  noteCacheForRenderDict?: NoteDicts;
};

/**
 * Data from the processor
 */
export type ProcDataFullV5 = {
  // main properties that are configured when processor is created
  vault: DVault;
  fname: string;
  dest: DendronASTDest;
  wsRoot: string;
  vaults: DVault[];

  // derived: unless passed in, these come from engine or are set by
  // other unified plugins
  config: DendronConfig;
  insideNoteRef?: boolean;

  fm?: unknown;
  /**
   * Keep track of current note ref level
   */
  noteRefLvl: number;

  noteToRender: NotePropsMeta;
  noteCacheForRenderDict?: NoteDicts;
};

function checkProps({
  requiredProps,
  data,
}: {
  requiredProps: string[];
  data: Record<string, unknown>;
}): { valid: true } | { valid: false; missing: string[] } {
  const missing = requiredProps.filter((prop) => _.isUndefined(data[prop]));
  if (missing.length > 0) {
    return { valid: false, missing };
  }
  return { valid: true };
}

export type NoteRefId = { id: string; link: DNoteRefLink };
export type SerializedNoteRef = {
  node: UnistNode;
  refId: NoteRefId;
  prettyHAST: Parent;
};

type RefCache = Record<string, SerializedNoteRef>;
let REF_CACHE: RefCache | undefined;

export class MDUtilsV5 {
  static getRefsRoot = (wsRoot: string) => {
    return path.join(wsRoot, "build", "refs");
  };

  /**
   * Write ref
   * @param param1
   */
  static cacheRefId({
    refId,
    mdast,
    prettyHAST,
  }: {
    refId: NoteRefId;
    mdast: Parent;
    prettyHAST: Parent;
  }): void {
    if (REF_CACHE === undefined) {
      REF_CACHE = {};
    }
    const idString = getRefId(refId);
    const payload: SerializedNoteRef = { node: mdast, refId, prettyHAST };

    REF_CACHE[idString] = payload;
  }

  static clearRefCache(): void {
    REF_CACHE = undefined;
  }

  static getRefCache(): RefCache {
    if (!REF_CACHE) {
      return {};
    }
    return REF_CACHE;
  }

  static getProcOpts(proc: DendronProcessor): ProcOptsV5 {
    const _data = proc.data("dendronProcOptsv5") as ProcOptsV5;
    return _data || {};
  }

  static getProcData(proc: DendronProcessor): ProcDataFullV5 {
    const _data = proc.data("dendronProcDatav5") as ProcDataFullV5;
    return _data || {};
  }

  static setNoteRefLvl(proc: DendronProcessor, lvl: number) {
    return this.setProcData(proc, { noteRefLvl: lvl });
  }

  static setProcData(proc: DendronProcessor, opts: Partial<ProcDataFullV5>) {
    const _data = proc.data("dendronProcDatav5") as ProcDataFullV5;
    return proc.data("dendronProcDatav5", { ..._data, ...opts });
  }

  static setProcOpts(proc: DendronProcessor, opts: ProcOptsV5) {
    const _data = proc.data("dendronProcOptsv5") as ProcOptsV5;
    return proc.data("dendronProcOptsv5", { ..._data, ...opts });
  }

  static isV5Active(proc: DendronProcessor) {
    return !_.isUndefined(this.getProcOpts(proc).mode);
  }

  static shouldApplyPublishingRules(proc: DendronProcessor): boolean {
    return (
      this.getProcData(proc).dest === DendronASTDest.HTML &&
      this.getProcOpts(proc).flavor === ProcFlavor.PUBLISHING
    );
  }

  static getFM(opts: { note: NotePropsMeta }) {
    const { note } = opts;
    const custom = note.custom ? note.custom : undefined;
    return {
      ...custom,
      id: note.id,
      title: note.title,
      desc: note.desc,
      created: note.created,
      updated: note.updated,
    };
  }

  /**
   * Used for processing a Dendron markdown note
   */
  static _procRemark(
    opts: ProcOptsV5,
    data: OptionalExceptFor<ProcDataFullOptsV5, "config">,
  ): DendronProcessor {
    const errors: DendronError[] = [];
    opts = _.defaults(opts, { flavor: ProcFlavor.REGULAR });
    let proc = (unified() as unknown as DendronProcessor)
      .use(remarkParse)
      .use(initializeLegacyMarkdownParser)
      .use(initializeLegacyVFile)
      .use(initializeLegacyMarkdownVisitors);
    proc.data("toMarkdownExtensions", [
      { handlers: {} } satisfies LegacyMarkdownExtension,
    ]);
    proc = proc
      .use(frontmatterPlugin, ["yaml"])
      .use(abbrPlugin)
      .use({ settings: { listItemIndent: "one", fences: true, bullet: "-" } })
      .use(noteRefsV2)
      .use(blockAnchors)
      .use(hashtags)
      .use(userTags)
      .use(extendedImage)
      .use(remarkGfm)
      .use(variables)
      .use(backlinksHover, data.backlinkHoverOpts)
      .data("errors", errors);

    //do not convert wikilinks if convertLinks set to false. Used by gdoc export pod. It uses HTMLPublish pod to do the md-->html conversion
    if (
      _.isUndefined(data.wikiLinksOpts?.convertLinks) ||
      data.wikiLinksOpts?.convertLinks
    ) {
      proc = proc.use(wikiLinks, data.wikiLinksOpts);
    }

    // set options and do validation
    proc = this.setProcOpts(proc, opts);

    switch (opts.mode) {
      case ProcMode.FULL:
        {
          if (_.isUndefined(data)) {
            throw DendronError.createFromStatus({
              status: ERROR_STATUS.INVALID_CONFIG,
              message: `data is required when not using raw proc`,
            });
          }
          const requiredProps = ["vault", "fname", "dest"];
          const resp = checkProps({ requiredProps, data });
          if (!resp.valid) {
            throw DendronError.createFromStatus({
              status: ERROR_STATUS.INVALID_CONFIG,
              message: `missing required fields in data. ${resp.missing.join(
                " ,",
              )} missing`,
            });
          }
          const note = data.noteToRender;

          if (!_.isUndefined(note)) {
            proc = proc.data("fm", this.getFM({ note }));
          }

          this.setProcData(proc, data as ProcDataFullV5);

          // NOTE: order matters. this needs to appear before `dendronPub`
          if (data.dest === DendronASTDest.HTML) {
            //do not convert backlinks, children if convertLinks set to false. Used by gdoc export pod. It uses HTMLPublish pod to do the md-->html conversion
            if (
              _.isUndefined(data.wikiLinksOpts?.convertLinks) ||
              data.wikiLinksOpts?.convertLinks
            ) {
              proc = proc.use(hierarchies).use(backlinks);
            }
          }
          // Add flavor specific plugins. These need to come before `dendronPub`
          // to fix extended image URLs before they get converted to HTML
          if (opts.flavor === ProcFlavor.PREVIEW) {
            // No extra plugins needed for the preview right now. We used to
            // need a plugin to rewrite URLs to get the engine to proxy images,
            // but now that's done by the
            // [[PreviewPanel|../packages/plugin-core/src/components/views/PreviewPanel.ts#^preview-rewrites-images]]
          }
          if (
            opts.flavor === ProcFlavor.HOVER_PREVIEW ||
            opts.flavor === ProcFlavor.BACKLINKS_PANEL_HOVER
          ) {
            proc = proc.use(dendronHoverPreview);
          }
          // add additional plugins
          const isNoteRef = !_.isUndefined((data as ProcDataFullV5).noteRefLvl);
          let insertTitle;
          if (isNoteRef || opts.flavor === ProcFlavor.BACKLINKS_PANEL_HOVER) {
            insertTitle = false;
          } else {
            const shouldApplyPublishRules =
              MDUtilsV5.shouldApplyPublishingRules(proc);
            insertTitle = ConfigUtils.getEnableFMTitle(
              data.config,
              shouldApplyPublishRules,
            );
          }
          const config = data.config;
          const publishingConfig = ConfigUtils.getPublishing(config);
          const assetsPrefix = publishingConfig.assetsPrefix;

          proc = proc.use(dendronPub, {
            insertTitle,
            transformNoPublish: opts.flavor === ProcFlavor.PUBLISHING,
            ...data.publishOpts,
          });

          const shouldApplyPublishRules =
            MDUtilsV5.shouldApplyPublishingRules(proc);

          if (ConfigUtils.getEnableKatex(config, shouldApplyPublishRules)) {
            proc = proc.use(math);
          }
          proc = proc.use(mermaid, { simple: true });
          // Add remaining flavor specific plugins
          if (opts.flavor === ProcFlavor.PUBLISHING) {
            const prefix = assetsPrefix ? assetsPrefix + "/notes/" : "/notes/";
            proc = proc.use(dendronPub, {
              wikiLinkOpts: {
                prefix,
              },
            });
          }
        }
        break;
      case ProcMode.IMPORT: {
        const requiredProps = ["vault", "dest"];
        const resp = checkProps({ requiredProps, data });
        if (!resp.valid) {
          throw DendronError.createFromStatus({
            status: ERROR_STATUS.INVALID_CONFIG,
            message: `missing required fields in data. ${resp.missing.join(
              " ,",
            )} missing`,
          });
        }

        // backwards compatibility, default to v4 values
        this.setProcData(proc, data as ProcDataFullV5);

        // add additional plugins
        const config = data.config as DendronConfig;
        const shouldApplyPublishRules =
          MDUtilsV5.shouldApplyPublishingRules(proc);

        if (ConfigUtils.getEnableKatex(config, shouldApplyPublishRules)) {
          proc = proc.use(math);
        }

        proc = proc.use(mermaid, { simple: true });

        break;
      }
      case ProcMode.NO_DATA:
        break;
      default:
        assertUnreachable(opts.mode);
    }
    proc = proc.use(configureLegacyMarkdownVisitors);
    return proc;
  }

  static _procRehype(
    opts: ProcOptsV5,
    data: Omit<ProcDataFullOptsV5, "dest">,
  ): DendronProcessor {
    const pRemarkParse = this.procRemarkParse(opts, {
      ...data,
      dest: DendronASTDest.HTML,
    });

    // add additional plugin for publishing
    let pRehype = pRemarkParse
      .use(remark2rehype, { allowDangerousHtml: true })
      .use(rehypePrism, { ignoreMissing: true })
      .use(wrap, { selector: "table", wrapper: "div.table-responsive" })
      .use(raw)
      .use(slug);

    // apply plugins enabled by config
    const shouldApplyPublishRules =
      MDUtilsV5.shouldApplyPublishingRules(pRehype);

    const { insideNoteRef } = data;
    if (ConfigUtils.getEnableKatex(data.config, shouldApplyPublishRules)) {
      pRehype = pRehype.use(katex);
    }
    // apply publishing specific things, don't use anchor headings in note refs
    if (shouldApplyPublishRules && !insideNoteRef) {
      pRehype = pRehype.use(link, {
        behavior: "append",
        properties: {
          "aria-hidden": "true",
          class: "anchor-heading icon-link",
        },
        content: {
          type: "text",
          // @ts-ignore
          value: "",
        },
      });
    }
    return pRehype;
  }

  static procRemarkFull(
    data: ProcDataFullOptsV5,
    opts?: { mode?: ProcMode; flavor?: ProcFlavor },
  ): DendronProcessor {
    return this._procRemark(
      {
        mode: opts?.mode || ProcMode.FULL,
        flavor: opts?.flavor || ProcFlavor.REGULAR,
      },
      data,
    );
  }

  /**
   * Parse Dendron Markdown Note. No compiler is attached.
   * @param opts
   * @param data
   * @returns
   */
  static procRemarkParse(
    opts: ProcOptsV5,
    data: OptionalExceptFor<ProcDataFullOptsV5, "config">,
  ): DendronProcessor {
    return this._procRemark({ ...opts, parseOnly: true }, data);
  }

  /**
   * Equivalent to running {@link procRemarkParse({mode: ProcMode.NO_DATA})}
   *
   * Warning! When using a no-data parser, any user configuration will not be
   * available. Avoid using it unless you are sure that the user configuration
   * has no effect on what you are doing.
   */
  static procRemarkParseNoData(
    opts: Omit<ProcOptsV5, "mode" | "parseOnly">,
    data: Partial<ProcDataFullOptsV5> & { dest: DendronASTDest },
  ): DendronProcessor {
    // ProcMode.NO_DATA doesn't need config so we generate default to pass compilation
    const withConfig = { ...data, config: ConfigUtils.genDefaultConfig() };
    return this._procRemark(
      { ...opts, parseOnly: true, mode: ProcMode.NO_DATA },
      withConfig,
    );
  }

  /**
   * Equivalent to running {@link procRemarkParse({mode: ProcMode.FULL})}
   */
  static procRemarkParseFull(
    opts: Omit<ProcOptsV5, "mode" | "parseOnly">,
    data: ProcDataFullOptsV5,
  ): DendronProcessor {
    return this._procRemark(
      { ...opts, parseOnly: true, mode: ProcMode.FULL },
      data,
    );
  }

  static procRehypeFull(
    data: Omit<ProcDataFullOptsV5, "dest">,
    opts?: { flavor?: ProcFlavor },
  ): DendronProcessor {
    const proc = this._procRehype(
      { mode: ProcMode.FULL, parseOnly: false, flavor: opts?.flavor },
      data,
    );
    return proc.use(rehypeStringifyCompat);
  }
}

export const getRefId = ({ link, id }: { link: DNoteRefLink; id: string }) => {
  const { anchorStart, anchorEnd, anchorStartOffset } = _.defaults(link.data, {
    anchorStartOffset: 0,
  });
  const slug = getSlugger();
  return slug.slug([id, anchorStart, anchorEnd, anchorStartOffset].join("-"));
};
