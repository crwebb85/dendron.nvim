import { ENGINE_HOOKS } from "@dendronhq/engine-test-utils";
import { test } from "mocha";
import sinon from "sinon";
import { ShowLegacyPreviewCommand } from "../../commands/ShowLegacyPreview.js";
import { MarkdownUtils } from "../../utils/md.js";
import { WSUtils } from "../../WSUtils.js";
import { expect } from "../testUtilsv2.js";
import { runLegacyMultiWorkspaceTest, setupBeforeAfter } from "../testUtilsV3.js";
import type { ExtensionContext } from "vscode";

suite("ShowLegacyPreview", function () {
  const ctx: ExtensionContext = setupBeforeAfter(this);

  test("ok: show legacy preview when installed ", (done) => {
    runLegacyMultiWorkspaceTest({
      ctx,
      preSetupHook: ENGINE_HOOKS.setupBasic,
      onInit: async ({ engine }) => {
        const note = (await engine.getNoteMeta("foo")).data!;
        await WSUtils.openNote(note);
        sinon.stub(MarkdownUtils, "hasLegacyPreview").returns(true);
        const showLegacyPreview = sinon.stub(
          MarkdownUtils,
          "showLegacyPreview",
        );
        await new ShowLegacyPreviewCommand().execute();
        expect(showLegacyPreview.called).toBeTruthy();
        done();
      },
    });
  });
});
