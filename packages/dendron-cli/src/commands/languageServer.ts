import { CLICommand, type CommandCommonProps } from "./base";
import { startLanguageServer } from "../languageServer";

type LanguageServerOpts = {
  wsRoot?: string;
} & CommandCommonProps;

export class LanguageServerCLICommand extends CLICommand<LanguageServerOpts> {
  constructor() {
    super({ name: "lsp", desc: "start the Dendron language server over stdio" });
    this.wsRootOptional = true;
    this.skipValidation = true;
  }

  async enrichArgs(args: LanguageServerOpts) {
    return { data: args };
  }

  async execute(opts: LanguageServerOpts) {
    await startLanguageServer(opts.wsRoot);
    return {};
  }
}
