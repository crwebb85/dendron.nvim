import { DENDRON_COMMANDS } from "../constants.js";
import { Logger } from "../logger.js";
import { InputArgCommand } from "./base.js";
import {
  type CommandOutput as NoteLookupOutput,
  type CommandRunOpts as NoteLookupRunOpts,
  NoteLookupCommand,
} from "./NoteLookupCommand.js";
import _ from "lodash";
import { window } from "vscode";
import { ExtensionProvider } from "../ExtensionProvider.js";

type CommandOpts = string & {};

type CommandOutput = {
  lookup: Promise<NoteLookupOutput | undefined>;
};
export class CreateNoteCommand extends InputArgCommand<
  CommandOpts,
  CommandOutput
> {
  key = DENDRON_COMMANDS.CREATE_NOTE.key;

  async execute(opts: CommandOpts) {
    const ctx = "CreateNoteCommand";

    Logger.info({ ctx, msg: "enter", opts });
    const args: NoteLookupRunOpts = {};
    /**
     * If the command is ran from Tree View, update the initial value in lookup to
     * selected tree item's fname. The opts passed is the id of note
     */
    const engine = ExtensionProvider.getEngine();
    if (_.isString(opts)) {
      const resp = await engine.getNoteMeta(opts);
      args.initialValue = resp.data?.fname || "";
    }
    window.showInformationMessage(
      "💡 Tip: Enter `Ctrl+L` / `Cmd+L` to open the lookup bar!",
    );
    return {
      lookup: new NoteLookupCommand().run(args),
    };
  }
}
