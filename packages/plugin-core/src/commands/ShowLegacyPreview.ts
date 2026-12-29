import _ from "lodash";
import { DENDRON_COMMANDS } from "../constants.js";
import { VSCodeUtils } from "../vsCodeUtils.js";
import { MarkdownUtils } from "../utils/md.js";
import { BasicCommand } from "./base.js";

type CommandOpts = {};
type CommandOutput = any;

export class ShowLegacyPreviewCommand extends BasicCommand<
  CommandOpts,
  CommandOutput
> {
  key = DENDRON_COMMANDS.SHOW_LEGACY_PREVIEW.key;
  async sanityCheck() {
    if (_.isUndefined(VSCodeUtils.getActiveTextEditor())) {
      return "No document open";
    }
    return;
  }

  async execute(_opts?: CommandOpts) {
    return await MarkdownUtils.showLegacyPreview();
  }
}
