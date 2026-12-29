import { DNodeUtils, NoteUtils } from "@dendronhq/common-all";
import _ from "lodash";
import path from "path";
import { Uri, window } from "vscode";
import { PickerUtilsV2 } from "../components/lookup/utils.js";
import { DENDRON_COMMANDS } from "../constants.js";
import type { IDendronExtension } from "../dendronExtensionInterface.js";
import { VSCodeUtils } from "../vsCodeUtils.js";
import { BasicCommand } from "./base.js";

type CommandOpts = {};

type CommandOutput = void;

export class GoUpCommand extends BasicCommand<CommandOpts, CommandOutput> {
  constructor(private _ext: IDendronExtension) {
    super();
  }

  key = DENDRON_COMMANDS.GO_UP_HIERARCHY.key;
  async gatherInputs(): Promise<any> {
    return {};
  }
  async execute() {
    const maybeTextEditor = VSCodeUtils.getActiveTextEditor();
    if (_.isUndefined(maybeTextEditor)) {
      window.showErrorMessage("no active document found");
      return;
    }
    const engine = this._ext.getEngine();
    const nparent = await DNodeUtils.findClosestParentWithEngine(
      path.basename(maybeTextEditor.document.uri.fsPath, ".md"),
      engine,
      {
        excludeStub: true,
        vault: PickerUtilsV2.getVaultForOpenEditor(),
      },
    );
    const nppath = NoteUtils.getFullPath({
      note: nparent,
      wsRoot: this._ext.getDWorkspace().wsRoot,
    });
    await VSCodeUtils.openFileInEditor(Uri.file(nppath));
    return;
  }
}
