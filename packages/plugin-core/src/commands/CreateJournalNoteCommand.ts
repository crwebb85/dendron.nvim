import { Logger } from "../logger.js";
import { DENDRON_COMMANDS } from "../constants.js";
import { BasicCommand } from "./base.js";
import type { LookupControllerV3CreateOpts } from "../components/lookup/LookupControllerV3.js";
import type { ILookupControllerV3 } from "../components/lookup/LookupControllerV3Interface.js";
import {
  CopyNoteLinkBtn,
  HorizontalSplitBtn,
  JournalBtn,
} from "../components/lookup/buttons.js";
import {
  type CommandRunOpts as NoteLookupRunOpts,
  NoteLookupCommand,
} from "./NoteLookupCommand.js";
import type { IDendronExtension } from "../dendronExtensionInterface.js";
import { ConfigUtils } from "@dendronhq/common-all";
import { VaultSelectionModeConfigUtils } from "../components/lookup/vaultSelectionModeConfigUtils.js";

type CommandOpts = NoteLookupRunOpts;
type CommandOutput = void;

export type { CommandOpts as CreateJournalNoteOpts };

export class CreateJournalNoteCommand extends BasicCommand<
  CommandOpts,
  CommandOutput
> {
  key = DENDRON_COMMANDS.CREATE_JOURNAL.key;
  private extension: IDendronExtension;

  constructor(ext: IDendronExtension) {
    super();
    this.extension = ext;
  }

  createLookupController(): ILookupControllerV3 {
    const commandConfig = ConfigUtils.getCommands(
      this.extension.getDWorkspace().config,
    );
    const confirmVaultOnCreate = commandConfig.lookup.note.confirmVaultOnCreate;
    const vaultButtonPressed =
      VaultSelectionModeConfigUtils.shouldAlwaysPromptVaultSelection();
    const opts: LookupControllerV3CreateOpts = {
      nodeType: "note",
      disableVaultSelection: !confirmVaultOnCreate,
      vaultButtonPressed,
      extraButtons: [
        JournalBtn.create({ pressed: true, canToggle: false }),
        CopyNoteLinkBtn.create(false),
        HorizontalSplitBtn.create(false),
      ],
      title: "Create Journal Note",
    };
    const controller = this.extension.lookupControllerFactory.create(opts);
    return controller;
  }

  async execute(opts: CommandOpts) {
    const ctx = "CreateJournalNote";
    Logger.info({ ctx, msg: "enter" });
    const lookupCmd = new NoteLookupCommand();
    lookupCmd.controller = this.createLookupController();
    await lookupCmd.run(opts);
  }
}
