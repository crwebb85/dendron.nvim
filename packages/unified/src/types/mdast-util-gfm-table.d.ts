declare module "mdast-util-gfm-table" {
  type MarkdownExtension = {
    handlers: Record<string, unknown>;
    unsafe: unknown[];
  };

  export const toMarkdown: (options?: {
    tableCellPadding?: boolean;
    tablePipeAlign?: boolean;
    stringLength?: (value: string) => number;
  }) => MarkdownExtension;

}
