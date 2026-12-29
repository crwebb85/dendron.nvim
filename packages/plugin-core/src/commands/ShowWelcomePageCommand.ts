import { DENDRON_COMMANDS } from "../constants.js";
import { VSCodeUtils } from "../vsCodeUtils.js";
import { showWelcome } from "../WelcomeUtils.js";
import { DendronExtension } from "../workspace.js";
import { BasicCommand } from "./base.js";

type CommandOpts = {};

type CommandInput = {};

type CommandOutput = void;

/**
 * This command is a bit of a misnomer - it actually launches the welcome
 * webview page
 */
export class ShowWelcomePageCommand extends BasicCommand<
  CommandOpts,
  CommandOutput
> {
  key = DENDRON_COMMANDS.SHOW_WELCOME_PAGE.key;

  async gatherInputs(): Promise<CommandInput | undefined> {
    return {};
  }

  async execute(_opts: CommandOpts): Promise<CommandOutput> {
    const assetUri = VSCodeUtils.getAssetUri(DendronExtension.context());
    await showWelcome(assetUri);
  }
}
