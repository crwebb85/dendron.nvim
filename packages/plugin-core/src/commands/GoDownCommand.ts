import path from "path";
import { DENDRON_COMMANDS } from "../constants.js";
import { VSCodeUtils } from "../vsCodeUtils.js";
import { BasicCommand } from "./base.js";
import {
  type CommandOutput as NoteLookupCommandOut,
  NoteLookupCommand,
} from "./NoteLookupCommand.js";

type CommandOpts = {
  noConfirm?: boolean;
};

type CommandOutput = NoteLookupCommandOut;

export class GoDownCommand extends BasicCommand<CommandOpts, CommandOutput> {
  key = DENDRON_COMMANDS.GO_DOWN_HIERARCHY.key;

  async gatherInputs(): Promise<any> {
    return {};
  }

  async execute(opts: CommandOpts) {
    const maybeTextEditor = VSCodeUtils.getActiveTextEditor();
    let value = "";
    if (maybeTextEditor) {
      value = path.basename(maybeTextEditor.document.uri.fsPath, ".md") + ".";
      if (value === "root.") {
        value = "";
      }
    }

    const out = await new NoteLookupCommand().run({
      initialValue: value,
      noConfirm: opts.noConfirm,
    });
    return out!;
  }
}
