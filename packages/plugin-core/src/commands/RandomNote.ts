import {
  ConfigUtils,
  type NotePropsMeta,
  NoteUtils,
} from "@dendronhq/common-all";
import _ from "lodash";
import { Uri, window } from "vscode";
import { DENDRON_COMMANDS } from "../constants.js";
import type { IDendronExtension } from "../dendronExtensionInterface.js";
import { VSCodeUtils } from "../vsCodeUtils.js";
import { BasicCommand } from "./base.js";

type CommandOpts = {};

type CommandInput = {};

type CommandOutput = NotePropsMeta | undefined;

export class RandomNoteCommand extends BasicCommand<
  CommandOpts,
  CommandOutput
> {
  key = DENDRON_COMMANDS.RANDOM_NOTE.key;
  constructor(private _ext: IDendronExtension) {
    super();
  }

  async gatherInputs(): Promise<CommandInput | undefined> {
    return {};
  }

  async execute(_opts: CommandOpts): Promise<CommandOutput> {
    const { engine, config } = this._ext.getDWorkspace();

    // If no pattern is specified for include, then include all notes for the search set.
    const randomNoteConfig = ConfigUtils.getCommands(config).randomNote;
    const includeSet: string[] = randomNoteConfig.include ?? [""];

    const searchPredicate = function (note: NotePropsMeta) {
      if (note.stub === true) {
        return false;
      }

      let isMatch = false;

      for (const pattern of includeSet) {
        if (note.fname.toLowerCase().startsWith(pattern.toLowerCase())) {
          isMatch = true;
          break;
        }
      }

      // Remove Exclude Paths, if specified:
      if (randomNoteConfig.exclude) {
        for (const pattern of randomNoteConfig.exclude) {
          if (note.fname.toLowerCase().startsWith(pattern.toLowerCase())) {
            isMatch = false;
            break;
          }
        }
      }

      return isMatch;
    };
    // TODO: Potentially expensive call. Consider deferring to engine
    const notesToPick = await engine.findNotesMeta({ excludeStub: true });
    const noteSet = _.filter(notesToPick, (ent) => searchPredicate(ent));

    const noteCount = noteSet.length;
    if (noteCount === 0) {
      window.showInformationMessage(
        "No notes match the search pattern. Adjust the patterns with the Dendron:Configure (yaml) command",
      );
      return;
    }

    const index = Math.floor(Math.random() * noteCount);
    const note = noteSet[index];

    const npath = NoteUtils.getFullPath({
      note,
      wsRoot: engine.wsRoot,
    });

    const uri = Uri.file(npath);
    await VSCodeUtils.openFileInEditor(uri);

    return note;
  }
}
