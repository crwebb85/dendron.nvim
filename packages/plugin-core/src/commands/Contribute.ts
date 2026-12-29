import { env, Uri } from "vscode";
import { DENDRON_COMMANDS } from "../constants.js";
import { BasicCommand } from "./base.js";

type CommandOpts = {};

type CommandInput = {};

type CommandOutput = void;

export class ContributeCommand extends BasicCommand<
  CommandOpts,
  CommandOutput
> {
  key = DENDRON_COMMANDS.CONTRIBUTE.key;
  async gatherInputs(): Promise<CommandInput | undefined> {
    return {};
  }
  async execute() {
    env.openExternal(
      Uri.parse("https://accounts.dendron.so/account/subscribe")
    );
  }
}
