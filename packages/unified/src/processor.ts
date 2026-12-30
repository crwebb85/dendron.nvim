import type { Node } from "unist";

type LegacyParser = {
  prototype: {
    inlineTokenizers: Record<string, unknown>;
    inlineMethods: string[];
  };
};

type LegacyCompiler = {
  prototype: {
    visitors: Record<string, (...args: never[]) => unknown>;
  };
};

export type DendronProcessedFile = {
  contents: string | Uint8Array;
  toString(): string;
};

export type DendronTransformer = (
  tree: Node,
  file: unknown,
) => Node | void | Promise<Node | void>;

export type DendronPlugin<Settings extends unknown[] = never[]> = (
  this: DendronProcessor,
  ...settings: Settings
) => void | DendronTransformer;

export type DendronProcessor = {
  (input?: string): DendronProcessor;
  attachers: unknown[];
  Parser: LegacyParser;
  Compiler: LegacyCompiler;
  compiler?: (tree: Node, file?: unknown) => string;
  data(): Record<string, unknown>;
  data(name: string): unknown;
  data(name: string, value: unknown): DendronProcessor;
  use(plugin: unknown, ...settings: unknown[]): DendronProcessor;
  process(input: string): Promise<DendronProcessedFile>;
  processSync(input: string): DendronProcessedFile;
  freeze(): DendronProcessor;
  parse(input: string): Node;
  run(tree: Node, file?: unknown): Promise<Node>;
  runSync(tree: Node, file?: unknown): Node;
  stringify(tree: Node, file?: unknown): string;
};
