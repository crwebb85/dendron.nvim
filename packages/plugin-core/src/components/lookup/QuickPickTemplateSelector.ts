import {
  ConfigUtils,
  DendronError,
  type DLogger,
  type NoteProps,
} from "@dendronhq/common-all";
import { ExtensionProvider } from "../../ExtensionProvider.js";
import { NoteLookupProviderUtils } from "./NoteLookupProviderUtils.js";
import type { HistoryEvent } from "@dendronhq/engine-server";
import { Logger } from "../../logger.js";
import * as vscode from "vscode";
import { Disposable } from "vscode";
import { VSCodeUtils } from "../../vsCodeUtils.js";
import { DendronContext } from "../../constants.js";
import { AutoCompletableRegistrar } from "../../utils/registers/AutoCompletableRegistrar.js";
import { AutoCompleter } from "../../utils/autoCompleter.js";

export class QuickPickTemplateSelector {
  getTemplate(opts: {
    logger?: DLogger;
    providerId?: string;
  }): Promise<NoteProps | undefined> {
    const logger = opts.logger || Logger;
    const id = opts.providerId || "TemplateSelector";
    const extension = ExtensionProvider.getExtension();
    const controller = extension.lookupControllerFactory.create({
      nodeType: "note",
      buttons: [],
    });
    const provider = extension.noteLookupProviderFactory.create(id, {
      allowNewNote: false,
      forceAsIsPickerValueUsage: true,
    });
    const config = extension.getDWorkspace().config;

    const tempPrefix = ConfigUtils.getCommands(config).templateHierarchy;
    const initialValue = tempPrefix ? `${tempPrefix}.` : undefined;

    let disposable: Disposable;
    return new Promise((resolve) => {
      NoteLookupProviderUtils.subscribe({
        id,
        controller,
        logger,
        onHide: () => {
          resolve(undefined);
          NoteLookupProviderUtils.cleanup({
            id,
            controller,
          });
        },
        onDone: (event: HistoryEvent) => {
          const data = event.data;
          if (data.cancel) {
            resolve(undefined);
          } else {
            const templateNote = event.data.selectedItems[0] as NoteProps;
            resolve(templateNote);
          }
          NoteLookupProviderUtils.cleanup({
            id,
            controller,
          });
          disposable?.dispose();
          VSCodeUtils.setContext(DendronContext.NOTE_LOOK_UP_ACTIVE, false);
        },
        onError: (event: HistoryEvent) => {
          const error = event.data.error as DendronError;
          vscode.window.showErrorMessage(error.message);
          resolve(undefined);
          NoteLookupProviderUtils.cleanup({
            id,
            controller,
          });
          disposable?.dispose();
          VSCodeUtils.setContext(DendronContext.NOTE_LOOK_UP_ACTIVE, false);
        },
      });
      controller.show({
        title: "Select template to apply",
        placeholder: "template",
        provider,
        initialValue,
      });

      VSCodeUtils.setContext(DendronContext.NOTE_LOOK_UP_ACTIVE, true);

      disposable = AutoCompletableRegistrar.OnAutoComplete(() => {
        if (controller.quickPick) {
          controller.quickPick.value = AutoCompleter.getAutoCompletedValue(
            controller.quickPick,
          );

          controller.provider.onUpdatePickerItems({
            picker: controller.quickPick,
          });
        }
      });
    });
  }
}
