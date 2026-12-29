// @ts-nocheck
import type { DNoteLoc } from "@dendronhq/common-all";
import Unified, { type Transformer } from "unified";
import type { Node } from "unist";
import visit from "unist-util-visit";
import type { VFile } from "vfile";
import {
  DendronASTTypes,
  type NoteRefNoteV4,
  type WikiLinkNoteV4,
} from "../types.js";

type PluginOpts = {
  from: DNoteLoc;
  to: DNoteLoc;
};

/**
 * Used from renaming wikilinks
 */
function plugin(this: Unified.Processor, opts: PluginOpts): Transformer {
  // @ts-ignore
  const proc = this;
  function transformer(tree: Node, _file: VFile) {
    visit(tree, (node, _idx, _parent) => {
      if (node.type === DendronASTTypes.WIKI_LINK) {
        const cnode = node as WikiLinkNoteV4;
        if (cnode.value.toLowerCase() === opts.from.fname.toLowerCase()) {
          cnode.value = opts.to.fname;
          // if alias the same, change that to
          if (
            cnode.data.alias.toLowerCase() === opts.from.fname.toLowerCase()
          ) {
            cnode.data.alias = opts.to.fname;
          }
        }
      }
      if (node.type === DendronASTTypes.REF_LINK_V2) {
        const cnode = node as NoteRefNoteV4;
        if (
          cnode.data.link.from.fname.toLowerCase() ===
          opts.from.fname.toLowerCase()
        ) {
          cnode.data.link.from.fname = opts.to.fname;
        }
      }
    });
    return tree;
  }
  return transformer;
}

export { plugin as transformLinks };
export type { PluginOpts as TransformLinkOpts };
