import { ENGINE_HOOKS } from "@dendronhq/engine-test-utils";
import { GoUpCommand } from "../../commands/GoUpCommand.js";
import { ExtensionProvider } from "../../ExtensionProvider.js";
import { VSCodeUtils } from "../../vsCodeUtils.js";
import { WSUtils } from "../../WSUtils.js";
import { expect } from "../testUtilsv2.js";
import { runLegacyMultiWorkspaceTest, setupBeforeAfter } from "../testUtilsV3.js";

suite("GoUpCommand", function () {
  const ctx = setupBeforeAfter(this, {});

  test("basic", (done) => {
    runLegacyMultiWorkspaceTest({
      ctx,
      preSetupHook: ENGINE_HOOKS.setupBasic,
      onInit: async ({ engine }) => {
        const note = (await engine.getNoteMeta("foo")).data!;
        await WSUtils.openNote(note);
        await new GoUpCommand(ExtensionProvider.getExtension()).run();
        expect(
          VSCodeUtils.getActiveTextEditor()?.document.uri.fsPath.endsWith(
            "root.md"
          )
        ).toBeTruthy();
        done();
      },
    });
  });

  test("go up with stub", (done) => {
    runLegacyMultiWorkspaceTest({
      ctx,
      preSetupHook: ENGINE_HOOKS.setupBasic,
      onInit: async ({ engine }) => {
        const note = (await engine.getNoteMeta("foo.ch1")).data!;
        await WSUtils.openNote(note);
        await new GoUpCommand(ExtensionProvider.getExtension()).run();
        expect(
          VSCodeUtils.getActiveTextEditor()?.document.uri.fsPath.endsWith(
            "foo.md"
          )
        ).toBeTruthy();
        done();
      },
    });
  });
});
