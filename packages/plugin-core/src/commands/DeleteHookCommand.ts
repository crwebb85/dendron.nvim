import { DHookType, type IDendronError } from "@dendronhq/common-all";
import { DConfig } from "@dendronhq/common-server";
import { HookUtils } from "@dendronhq/engine-server";
import fs from "fs-extra";
import { window } from "vscode";
import { DENDRON_COMMANDS } from "../constants.js";
import { ExtensionProvider } from "../ExtensionProvider.js";
import { VSCodeUtils } from "../vsCodeUtils.js";
import { BasicCommand } from "./base.js";
import { ReloadIndexCommand } from "./ReloadIndex.js";

type CommandOpts = { hookName: string; shouldDeleteScript: boolean };

type CommandOutput = { error: IDendronError } | void;

export class DeleteHookCommand extends BasicCommand<
  CommandOpts,
  CommandOutput
> {
  key = DENDRON_COMMANDS.DELETE_HOOK.key;

  async gatherInputs() {
    const hookName = await VSCodeUtils.showInputBox({
      placeHolder: "name of hook",
    });
    if (!hookName) {
      return undefined;
    }
    const shouldDeleteScript = await VSCodeUtils.showQuickPick(["yes", "no"], {
      placeHolder: "delete the script",
    });
    if (!shouldDeleteScript) {
      return undefined;
    }
    return { hookName, shouldDeleteScript: shouldDeleteScript === "yes" };
  }

  async execute({ hookName, shouldDeleteScript }: CommandOpts) {
    const wsRoot = ExtensionProvider.getDWorkspace().wsRoot;
    const scriptPath = HookUtils.getHookScriptPath({
      wsRoot,
      basename: hookName + ".js",
    });
    if (shouldDeleteScript) {
      fs.removeSync(scriptPath);
    }

    const config = HookUtils.removeFromConfig({
      config: DConfig.readConfigSync(wsRoot),
      hookId: hookName,
      hookType: DHookType.onCreate,
    });
    await DConfig.writeConfig({ wsRoot, config });
    window.showInformationMessage(`hook ${hookName} removed`);
    await new ReloadIndexCommand().run();
    return;
  }
}
