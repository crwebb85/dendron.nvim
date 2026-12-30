import type { Content, Paragraph, Root, Text } from "mdast";
import type { Parent } from "unist";
import visit from "unist-util-visit";

type Abbreviation = {
  abbr: string;
  reference: string;
};

const definition = /^\*?\[([^\]]+)\]:\s*(.+)$/;

export function abbrPlugin() {
  return function transformer(tree: Root) {
    const abbreviations = new Map<string, Abbreviation>();

    visit(tree, "paragraph", (node: Paragraph, index, parent) => {
      if (!parent || index === undefined) return;
      const lines = node.children
        .map((child) => contentToText(child))
        .join("")
        .split("\n");
      const remainder: string[] = [];
      for (const line of lines) {
        const match = definition.exec(line.trim());
        if (match) {
          abbreviations.set(match[1], {
            abbr: match[1],
            reference: match[2],
          });
        } else if (line.trim()) {
          remainder.push(line);
        }
      }
      if (abbreviations.size === 0) return;
      if (remainder.length > 0) {
        node.children = [{ type: "text", value: remainder.join("\n") }];
      } else {
        parent.children.splice(index, 1);
      }
    });

    if (abbreviations.size === 0) return;

    visit(tree, "text", (node: Text, index, parent: Parent | undefined) => {
      if (!parent || index === undefined || !node.value) return;
      if (parent.type === "abbr") return;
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

function contentToText(node: Content): string {
  if (node.type === "text") return node.value;
  if (node.type === "linkReference") {
    return `[${node.label || node.identifier}]`;
  }
  if ("children" in node) {
    return node.children.map((child) => contentToText(child)).join("");
  }
  return "";
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
