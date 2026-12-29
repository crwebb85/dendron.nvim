import { CONSTANTS } from "@dendronhq/common-all";
import { afterEach, beforeEach, describe } from "mocha";
import path from "path";
import sinon from "sinon";
import vscode from "vscode";
import { RegisterNoteTraitCommand } from "../../../../commands/RegisterNoteTraitCommand.js";
import { ExtensionProvider } from "../../../../ExtensionProvider.js";
import { VSCodeUtils } from "../../../../vsCodeUtils.js";
import { expect } from "../../../testUtilsv2.js";
import { describeSingleWS } from "../../../testUtilsV3.js";

suite("RegisterNoteTraitCommand tests", () => {
  describeSingleWS("GIVEN a new Note Trait", {}, () => {
    describe(`WHEN registering a new note trait`, () => {
      beforeEach(async () => {
        await VSCodeUtils.closeAllEditors();
      });

      afterEach(async () => {
        await VSCodeUtils.closeAllEditors();
      });

      const traitId = "new-test-trait";

      test(`THEN expect the note trait editor to be visible`, async () => {
        const registerCommand = sinon.stub(vscode.commands, "registerCommand");
        const { wsRoot } = ExtensionProvider.getDWorkspace();
        const cmd = new RegisterNoteTraitCommand();

        await cmd.execute({
          traitId,
        });

        expect(registerCommand.calledOnce).toBeTruthy();
        expect(registerCommand.args[0][0]).toEqual(
          "dendron.customCommand.new-test-trait"
        );
        expect(VSCodeUtils.getActiveTextEditor()?.document.uri.fsPath).toEqual(
          path.join(
            wsRoot,
            CONSTANTS.DENDRON_USER_NOTE_TRAITS_BASE,
            `${traitId}.js`
          )
        );
        registerCommand.restore();
      });
    });
  });
});
