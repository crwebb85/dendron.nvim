import {
  DefaultMap,
  type DEngineClient,
  type DVault,
  type DWorkspaceV2,
  type WorkspaceSettings,
  WorkspaceType,
} from "@dendronhq/common-all";
import {
  type IWorkspaceService,
  WorkspaceService,
} from "@dendronhq/engine-server";
import {
  type CommentController,
  type CommentThread,
  Disposable,
  type ExtensionContext,
  type FileSystemWatcher,
  type WorkspaceConfiguration,
} from "vscode";
import type { ILookupControllerV3Factory } from "../components/lookup/LookupControllerV3Interface.js";
import type {
  INoteLookupProviderFactory,
  ISchemaLookupProviderFactory,
} from "../components/lookup/LookupProviderV3Interface.js";
import type { IDendronExtension } from "../dendronExtensionInterface.js";
import { FileWatcher } from "../fileWatcher.js";
import { EngineAPIService } from "../services/EngineAPIService.js";
import type { IEngineAPIService } from "../services/EngineAPIServiceInterface.js";
import type { NoteTraitService } from "../services/NoteTraitService.js";
import type { ISchemaSyncService } from "../services/SchemaSyncServiceInterface.js";
import { WSUtilsV2 } from "../WSUtilsV2.js";
import type { IWSUtilsV2 } from "../WSUtilsV2Interface.js";

/**
 * Mock version of IDendronExtension for testing purposes. If you require additional
 * functionality for your tests, either add it here, or extend this class for
 * your own testing scenario
 */
export class MockDendronExtension implements IDendronExtension {
  private _engine: DEngineClient | undefined;
  private _context: ExtensionContext | undefined;
  private _wsRoot: string | undefined;
  private _vaults: DVault[] | undefined;
  noteRefCommentController: CommentController;

  constructor({
    engine,
    wsRoot,
    context,
    vaults,
  }: {
    engine?: DEngineClient;
    wsRoot?: string;
    context?: ExtensionContext;
    vaults?: DVault[];
  }) {
    this._engine = engine;
    this._context = context;
    this._wsRoot = wsRoot;
    this._vaults = vaults;
    this.noteRefCommentController = {} as CommentController;
  }
  get podsDir(): string {
    throw new Error("Method not implemented.");
  }
  get traitRegistrar(): NoteTraitService {
    throw new Error("Method not implemented.");
  }
  serverProcess?: undefined;
  setEngine(_svc: EngineAPIService): void {
    throw new Error("Method not implemented.");
  }
  fileWatcher?: FileWatcher | undefined;
  workspaceImpl?: DWorkspaceV2 | undefined;

  port?: number | undefined;
  get context(): ExtensionContext {
    if (!this._context) {
      throw new Error("Context not initialized in MockDendronExtension");
    }
    return this._context;
  }

  serverWatcher?: FileSystemWatcher | undefined;

  get type(): WorkspaceType {
    throw new Error("Method not implemented in MockDendronExtension");
  }

  getCommentThreadsState(): {
    inlineNoteRefs: DefaultMap<string, Map<string, CommentThread>>;
  } {
    throw new Error("Method not implemented in MockDendronExtension.");
  }

  get wsUtils(): IWSUtilsV2 {
    return new WSUtilsV2(this);
  }
  get schemaSyncService(): ISchemaSyncService {
    throw new Error("Method not implemented in MockDendronExtension");
  }
  get workspaceService(): IWorkspaceService | undefined {
    if (!this._wsRoot) {
      throw new Error("WSRoot not initialized in MockDendronExtension");
    }
    return new WorkspaceService({
      wsRoot: this._wsRoot,
    });
  }
  get lookupControllerFactory(): ILookupControllerV3Factory {
    throw new Error("Method not implemented in MockDendronExtension");
  }
  get noteLookupProviderFactory(): INoteLookupProviderFactory {
    throw new Error("Method not implemented in MockDendronExtension");
  }

  get schemaLookupProviderFactory(): ISchemaLookupProviderFactory {
    throw new Error("Method not implemented in MockDendronExtension.");
  }

  async activateWatchers(): Promise<void> {
    return;
  }

  async deactivate(): Promise<void> {
    return;
  }

  /**
   * Note: No-Op
   * @param _cb
   * @returns
   */
  pauseWatchers<T = void>(cb: () => Promise<T>): Promise<T> {
    return cb();
  }

  getClientAPIRootUrl(): Promise<string> {
    throw new Error("Method not implemented in MockDendronExtension.");
  }
  getDWorkspace(): DWorkspaceV2 {
    const ret: any = {
      wsRoot: this._wsRoot,
      vaults: this._vaults,
    };

    return ret;
  }
  getWorkspaceImplOrThrow(): DWorkspaceV2 {
    throw new Error("Method not implemented in MockDendronExtension.");
  }
  getWorkspaceSettings(): Promise<WorkspaceSettings | undefined> {
    throw new Error("Method not implemented in MockDendronExtension.");
  }
  getWorkspaceSettingsSync(): WorkspaceSettings | undefined {
    throw new Error("Method not implemented in MockDendronExtension.");
  }
  getDendronWorkspaceSettingsSync():
    | Partial<{
        "dendron.dailyJournalDomain": string;
        "dendron.defaultJournalName": string;
        "dendron.defaultJournalDateFormat": string;
        "dendron.defaultJournalAddBehavior": string;
        "dendron.defaultScratchName": string;
        "dendron.defaultScratchDateFormat": string;
        "dendron.defaultScratchAddBehavior": string;
        "dendron.copyNoteUrlRoot": string;
        "dendron.linkSelectAutoTitleBehavior": string;
        "dendron.defaultLookupCreateBehavior": string;
        "dendron.defaultTimestampDecorationFormat": string;
        "dendron.rootDir": string;
        "dendron.dendronDir": string;
        "dendron.logLevel": string;
        "dendron.trace.server": string;
        "dendron.serverPort": string;
      }>
    | undefined {
    throw new Error("Method not implemented in MockDendronExtension.");
  }
  getWorkspaceSettingOrDefault() {
    throw new Error("Method not implemented in MockDendronExtension.");
  }
  setupViews(_context: ExtensionContext): Promise<void> {
    throw new Error("Method not implemented in MockDendronExtension.");
  }
  addDisposable(_disposable: Disposable): void {
    this._context?.subscriptions.push(_disposable);
  }

  /**
   * Note: trustedWorkspace is omitted
   * @returns
   */
  getEngine(): IEngineAPIService {
    if (!this._engine) {
      throw new Error("Engine not initialized in MockDendronExtension");
    }
    return this._engine as IEngineAPIService;
  }

  isActive(): boolean {
    return true;
  }

  async isActiveAndIsDendronNote(_fpath: string): Promise<boolean> {
    throw new Error("not implemented");
  }

  getWorkspaceConfig(): WorkspaceConfiguration {
    // TODO: the old implementation of this was wrong - it did not return WorkspaceConfiguration but a WorkspaceSettings object
    // since this doesn't seem to be used, just adding an exception here for future work
    throw Error("not implemented");
  }
}
