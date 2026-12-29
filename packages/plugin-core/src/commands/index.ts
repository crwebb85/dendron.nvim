import { AddAndCommit } from "./AddAndCommit.js";
import { ApplyTemplateCommand } from "./ApplyTemplateCommand.js";
import { ArchiveHierarchyCommand } from "./ArchiveHierarchy.js";
import type { CodeCommandConstructor } from "./base.js";
import { BrowseNoteCommand } from "./BrowseNoteCommand.js";
import { ChangeWorkspaceCommand } from "./ChangeWorkspace.js";
import { ConfigureCommand } from "./ConfigureCommand.js";
import { ConfigureLocalOverride } from "./ConfigureLocalOverride.js";
import { ConfigureGraphStylesCommand } from "./ConfigureGraphStyles.js";
import { ConfigureNoteTraitsCommand } from "./ConfigureNoteTraitsCommand.js";
import { ConfigurePodCommand } from "./ConfigurePodCommand.js";
import { ContributeCommand } from "./Contribute.js";
import { ConvertCandidateLinkCommand } from "./ConvertCandidateLink.js";
import { ConvertLinkCommand } from "./ConvertLink.js";
import { CopyNoteLinkCommand } from "./CopyNoteLink.js";
import { CopyNoteRefCommand } from "./CopyNoteRef.js";
import { CopyNoteURLCommand } from "./CopyNoteURL.js";
import { CopyToClipboardCommand } from "./CopyToClipboardCommand.js";
import { CreateDailyJournalCommand } from "./CreateDailyJournal.js";
import { CreateHookCommand } from "./CreateHookCommand.js";
import { CreateJournalNoteCommand } from "./CreateJournalNoteCommand.js";
import { CreateMeetingNoteCommand } from "./CreateMeetingNoteCommand.js";
import { CreateNoteWithUserDefinedTrait } from "./CreateNoteWithUserDefinedTrait.js";
import { CreateSchemaFromHierarchyCommand } from "./CreateSchemaFromHierarchyCommand.js";
import { CreateScratchNoteCommand } from "./CreateScratchNoteCommand.js";
import { CreateTaskCommand } from "./CreateTask.js";
import { DeleteHookCommand } from "./DeleteHookCommand.js";
import { DeleteCommand } from "./DeleteCommand.js";
import { DevTriggerCommand } from "./DevTriggerCommand.js";
import { DiagnosticsReportCommand } from "./DiagnosticsReport.js";
import { DoctorCommand } from "./Doctor.js";
import { ExportPodCommand } from "./ExportPod.js";
import { GoDownCommand } from "./GoDownCommand.js";
import { GotoCommand } from "./Goto.js";
import { GotoNoteCommand } from "./GotoNote.js";
import { GoUpCommand } from "./GoUpCommand.js";
import { ImportPodCommand } from "./ImportPod.js";
import { InsertNoteIndexCommand } from "./InsertNoteIndexCommand.js";
import { InsertNoteLinkCommand } from "./InsertNoteLink.js";
import { InstrumentedWrapperCommand } from "./InstrumentedWrapperCommand.js";
import { LaunchTutorialWorkspaceCommand } from "./LaunchTutorialWorkspaceCommand.js";
import { MigrateSelfContainedVaultCommand } from "./MigrateSelfContainedVault.js";
import { MoveHeaderCommand } from "./MoveHeader.js";
import { MoveNoteCommand } from "./MoveNoteCommand.js";
import { NoteLookupAutoCompleteCommand } from "./node/NoteLookupAutoCompleteCommand.js";
import { NoteLookupCommand } from "./NoteLookupCommand.js";
import { OpenBackupCommand } from "./OpenBackupCommand.js";
import { OpenLinkCommand } from "./OpenLink.js";
import { OpenLogsCommand } from "./OpenLogs.js";
import { PasteFileCommand } from "./PasteFile.js";
import { PasteLinkCommand } from "./PasteLink.js";
import { ConfigureExportPodV2 } from "./pods/ConfigureExportPodV2.js";
import { ConfigureServiceConnection } from "./pods/ConfigureServiceConnection.js";
import { ExportPodV2Command } from "./pods/ExportPodV2Command.js";
import { ImportObsidianCommand } from "./pods/ImportObsidianCommand.js";
import { PublishDevCommand } from "./PublishDevCommand.js";
import { PublishExportCommand } from "./PublishExportCommand.js";
import { PublishPodCommand } from "./PublishPod.js";
import { RandomNoteCommand } from "./RandomNote.js";
import { RefactorHierarchyCommandV2 } from "./RefactorHierarchyV2.js";
import { RegisterNoteTraitCommand } from "./RegisterNoteTraitCommand.js";
import { RenameHeaderCommand } from "./RenameHeader.js";
import { ResetConfigCommand } from "./ResetConfig.js";
import { RestoreVaultCommand } from "./RestoreVault.js";
import { RunMigrationCommand } from "./RunMigrationCommand.js";
import { SchemaLookupCommand } from "./SchemaLookupCommand.js";
import { SetupWorkspaceCommand } from "./SetupWorkspace.js";
import { ShowHelpCommand } from "./ShowHelp.js";
import { ShowLegacyPreviewCommand } from "./ShowLegacyPreview.js";
import { ShowWelcomePageCommand } from "./ShowWelcomePageCommand.js";
import { SignInCommand } from "./SignIn.js";
import { SignUpCommand } from "./SignUp.js";
import { SnapshotVaultCommand } from "./SnapshotVault.js";
import { SyncCommand } from "./Sync.js";
import { TaskCompleteCommand } from "./TaskComplete.js";
import { TaskStatusCommand } from "./TaskStatus.js";
import { UpgradeSettingsCommand } from "./UpgradeSettings.js";
import { ValidateEngineCommand } from "./ValidateEngineCommand.js";
import { VaultAddCommand } from "./VaultAddCommand.js";
import { ConvertVaultCommand } from "./ConvertVaultCommand.js";
import { RenameNoteCommand } from "./RenameNoteCommand.js";
import { CreateNoteCommand } from "./CreateNoteCommand.js";
import { MergeNoteCommand } from "./MergeNoteCommand.js";
import { CopyCodespaceURL } from "./CopyCodespaceURL.js";
import { MoveSelectionToCommand } from "./MoveSelectionToCommand.js";
import { CopyAsCommand } from "./CopyAsCommand.js";
import { RemoveVaultCommand } from "./RemoveVaultCommand.js";
import { CreateNewVaultCommand } from "./CreateNewVaultCommand.js";
import { AddExistingVaultCommand } from "./AddExistingVaultCommand.js";

/**
 * Note: this does not contain commands that have parametered constructors, as
 * those cannot be cast to the CodeCommandConstructor interface.
 */
const ALL_COMMANDS = [
  AddAndCommit,
  ArchiveHierarchyCommand,
  BrowseNoteCommand,
  ChangeWorkspaceCommand,
  ConfigureCommand,
  ConfigureLocalOverride,
  ConfigurePodCommand,
  ConfigureServiceConnection,
  ConfigureExportPodV2,
  ConfigureGraphStylesCommand,
  ContributeCommand,
  CopyNoteLinkCommand,
  CopyNoteRefCommand,
  CopyNoteURLCommand,
  CopyToClipboardCommand,
  CreateDailyJournalCommand,
  CreateHookCommand,
  MigrateSelfContainedVaultCommand,
  CreateSchemaFromHierarchyCommand,
  DeleteHookCommand,
  DeleteCommand,
  DiagnosticsReportCommand,
  DevTriggerCommand,
  DoctorCommand,
  ExportPodCommand,
  ExportPodV2Command,
  GoDownCommand,
  GoUpCommand,
  GotoCommand,
  GotoNoteCommand,
  ImportPodCommand,
  ImportObsidianCommand,
  InsertNoteLinkCommand,
  InsertNoteIndexCommand,
  NoteLookupCommand,
  NoteLookupAutoCompleteCommand,
  CreateJournalNoteCommand,
  CreateScratchNoteCommand,
  CreateMeetingNoteCommand,
  SchemaLookupCommand,
  OpenLinkCommand,
  OpenLogsCommand,
  PasteFileCommand,
  PasteLinkCommand,
  PublishPodCommand,
  MoveNoteCommand,
  MoveSelectionToCommand,
  RenameNoteCommand,
  RenameHeaderCommand,
  MoveHeaderCommand,
  RefactorHierarchyCommandV2,
  RandomNoteCommand,
  ResetConfigCommand,
  RestoreVaultCommand,
  SetupWorkspaceCommand,
  ShowHelpCommand,
  ShowLegacyPreviewCommand,
  SignInCommand,
  SignUpCommand,
  PublishExportCommand,
  PublishDevCommand,
  SnapshotVaultCommand,
  SyncCommand,
  ApplyTemplateCommand,
  UpgradeSettingsCommand,
  VaultAddCommand,
  CreateNewVaultCommand,
  AddExistingVaultCommand,
  RemoveVaultCommand,
  ConvertVaultCommand,
  ShowWelcomePageCommand,
  LaunchTutorialWorkspaceCommand,
  ConvertLinkCommand,
  ConvertCandidateLinkCommand,
  RunMigrationCommand,
  CreateTaskCommand,
  TaskStatusCommand,
  TaskCompleteCommand,
  RegisterNoteTraitCommand,
  ConfigureNoteTraitsCommand,
  CreateNoteWithUserDefinedTrait,
  OpenBackupCommand,
  InstrumentedWrapperCommand,
  ValidateEngineCommand,
  MergeNoteCommand,
  CreateNoteCommand,
  CopyCodespaceURL,
  CopyAsCommand,
] as CodeCommandConstructor[];

export { ALL_COMMANDS };
