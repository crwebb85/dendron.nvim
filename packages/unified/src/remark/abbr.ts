import type { Paragraph, Root, Text } from "mdast";
import type { Parent } from "unist";
import visit from "unist-util-visit";

type Abbreviation = {
  abbr: string;
  reference: string;
};

const definition = /^\*\[([^\]]+)\]:\s*(.+)$/;

export function abbrPlugin() {
  return function transformer(tree: Root) {
    const abbreviations = new Map<string, Abbreviation>();

    visit(tree, "paragraph", (node: Paragraph, index, parent) => {
      if (!parent || index === undefined) return;
      const value = node.children
        .map((child) => {
          if (child.type === "linkReference") {
            return `[${child.label || child.identifier}]`;
          }
          return child.type === "text" ? child.value : "";
        })
        .join("");
      const newline = value.indexOf("\n");
      const match = definition.exec(
        (newline === -1 ? value : value.slice(0, newline)).trim(),
      );
      if (!match) return;
      abbreviations.set(match[1], { abbr: match[1], reference: match[2] });
      const remainder = newline === -1 ? "" : value.slice(newline + 1).trim();
      if (remainder) {
        node.children = [{ type: "text", value: remainder }];
      } else {
        parent.children.splice(index, 1);
      }
    });

    if (abbreviations.size === 0) return;

    visit(tree, "text", (node: Text, index, parent: Parent | undefined) => {
      if (!parent || index === undefined || !node.value) return;
      const names = [...abbreviations.keys()].map(escapeRegExp).join("|");
      const matcher = new RegExp(`(^|\\W)(${names})(?=\\W|$)`, "g");
      const parts: Array<Text | AbbreviationNode> = [];
      let last = 0;
      let match;
      while ((match = matcher.exec(node.value))) {
        if (match.index > last) {
          parts.push({ type: "text", value: node.value.slice(last, match.index) });
        }
        if (match[1]) parts.push({ type: "text", value: match[1] });
        const item = abbreviations.get(match[2]);
        if (!item) continue;
        parts.push({
          type: "abbr",
          abbr: item.abbr,
          reference: item.reference,
          children: [{ type: "text", value: item.abbr }],
          data: {
            hName: "abbr",
            hProperties: { title: item.reference },
          },
        });
        last = matcher.lastIndex;
      }
      if (parts.length === 0) return;
      if (last < node.value.length) {
        parts.push({ type: "text", value: node.value.slice(last) });
      }
      parent.children.splice(index, 1, ...parts);
    });
  };
}

type AbbreviationNode = {
  type: "abbr";
  abbr: string;
  reference: string;
  children: [Text];
  data: {
    hName: "abbr";
    hProperties: { title: string };
  };
};

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
