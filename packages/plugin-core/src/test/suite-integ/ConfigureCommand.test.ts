import path from "path";
import { ConfigureCommand } from "../../commands/ConfigureCommand.js";
import { ExtensionProvider } from "../../ExtensionProvider.js";
import { VSCodeUtils } from "../../vsCodeUtils.js";
import { expect } from "../testUtilsv2.js";
import { describeMultiWS, describeSingleWS } from "../testUtilsV3.js";
import { before } from "mocha";

suite("ConfigureCommand", function () {
  describeSingleWS("WHEN run", {}, () => {
    before(async () => {
      const ext = ExtensionProvider.getExtension();
      await new ConfigureCommand(ext).run();
    });

    test("THEN opens the configuration file", () => {
      const { wsRoot } = ExtensionProvider.getDWorkspace();
      expect(
        VSCodeUtils.getActiveTextEditor()?.document.uri.fsPath.toLowerCase()
      ).toEqual(path.join(wsRoot, "dendron.yml").toLowerCase());
    });
  });

  describeMultiWS(
    "WHEN there are multiple config files inside the workspace",
    {
      // Self contained workspace with multiple vaults will have a config file in each vault
      selfContained: true,
    },
    () => {
      before(async () => {
        const ext = ExtensionProvider.getExtension();
        await new ConfigureCommand(ext).run();
      });

      test("THEN opens the configuration file", () => {
        const { wsRoot } = ExtensionProvider.getDWorkspace();
        expect(
          VSCodeUtils.getActiveTextEditor()?.document.uri.fsPath.toLowerCase()
        ).toEqual(path.join(wsRoot, "dendron.yml").toLowerCase());
      });
    }
  );
});
