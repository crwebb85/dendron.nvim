// @ts-nocheck
import type { NoteProps } from "@dendronhq/common-all";
import Unified, { type Transformer } from "unified";
import type { Node } from "unist";
import visit from "unist-util-visit";
import type { VFile } from "vfile";
import { DendronASTDest, type WikiLinkNoteV4, DendronASTTypes } from "../types.js";
import { PublishUtils } from "../utils.js";
import { MDUtilsV5 } from "../utilsv5.js";

type PluginOpts = {
  noteIndex: NoteProps;
};

/**
 * Used when publishing
 * Rewrite index note
 */
function plugin(this: Unified.Processor, opts: PluginOpts): Transformer {
  const proc = this;
  const { dest, config } = MDUtilsV5.getProcData(proc);
  function transformer(tree: Node, _file: VFile) {
    if (dest !== DendronASTDest.HTML) {
      return;
    }
    visit(tree, (node, _idx, _parent) => {
      if (node.type === DendronASTTypes.WIKI_LINK) {
        const cnode = node as WikiLinkNoteV4;
        const value = cnode.value;
        const href = PublishUtils.getSiteUrl(config);
        if (value === opts.noteIndex.fname) {
          node.data!.hProperties = { href };
        }
      }
    });
    return tree;
  }
  return transformer;
}

export { plugin as publishSite };
export type { PluginOpts as PublishSiteOpts };
