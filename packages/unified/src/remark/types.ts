import type { Node } from "unist";

export type Eat = (
  value: string,
) => (node: { type: string; [key: string]: unknown }) => Node;
