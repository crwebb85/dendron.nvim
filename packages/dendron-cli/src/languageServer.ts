import {
  cleanName,
  ConfigUtils,
  DNodeUtils,
  getSlugger,
  NoteAddBehaviorEnum,
  NoteLookupUtils,
  SchemaUtils,
  NoteUtils,
  TaskNoteUtils,
  Time,
  type DNoteRefLink,
  type SchemaModuleProps,
  type SchemaProps,
  VaultUtils,
} from "@dendronhq/common-all";
import {
  DConfig,
  resolvePath,
  TemplateUtils,
  vault2Path,
} from "@dendronhq/common-server";
import { DendronEngineV3, refLink2Stringv2 } from "@dendronhq/engine-server";
import clipboard from "clipboardy";
import matter from "gray-matter";
import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import {
  CodeAction,
  CodeActionKind,
  CompletionItemKind,
  CreateFile,
  createConnection,
  Diagnostic,
  DiagnosticSeverity,
  Location,
  ProposedFeatures,
  RenameFile,
  Range,
  TextDocumentEdit,
  TextDocuments,
  TextEdit,
  TextDocumentSyncKind,
  Position,
} from "vscode-languageserver/node.js";
import { TextDocument } from "vscode-languageserver-textdocument";
import type {
  CodeActionParams,
  CompletionParams,
  DefinitionParams,
  HoverParams,
  InitializeParams,
  PrepareRenameParams,
  ReferenceParams,
  RenameParams,
  WorkspaceEdit,
} from "vscode-languageserver";
import type { NotePropsMeta } from "@dendronhq/common-all";

const BAD_FRONTMATTER_CODE = "bad frontmatter";
const NOT_A_STUB_CODE = "not a stub";
const COPY_HEADER_REFERENCE_COMMAND = "dendron.copyHeaderReference";
const NOTE_GET_COMMAND = "dendron.note.get";
const NOTE_FIND_COMMAND = "dendron.note.find";
const NOTE_LOOKUP_COMMAND = "dendron.note.lookup";
const NOTE_COMPLETION_COMMAND = "dendron.note.complete";
const NOTE_CREATE_PREVIEW_COMMAND = "dendron.note.createPreview";
const NOTE_CREATE_COMMAND = "dendron.note.create";
const WORKSPACE_INFO_COMMAND = "dendron.workspace.info";

type NoteCreationKind = "note" | "journal" | "scratch" | "meeting" | "task";

function isNoteCreationKind(kind: unknown): kind is NoteCreationKind {
  return (
    kind === "note" ||
    kind === "journal" ||
    kind === "scratch" ||
    kind === "meeting" ||
    kind === "task"
  );
}

function fuzzyMatchScore(value: string, query: string): number | undefined {
  const candidate = value.toLowerCase();
  const search = query.toLowerCase();
  if (!search) return 0;
  if (candidate === search) return 0;
  if (candidate.startsWith(search)) return 1 + candidate.length - search.length;

  let cursor = 0;
  let gaps = 0;
  let lastMatch = -1;
  for (const char of search) {
    const match = candidate.indexOf(char, cursor);
    if (match < 0) {
      cursor = -1;
      break;
    }
    if (lastMatch >= 0) gaps += match - lastMatch - 1;
    lastMatch = match;
    cursor = match + 1;
  }
  if (cursor >= 0) return 100 + gaps;

  let previous = Array.from({ length: candidate.length + 1 }, (_, index) => index);
  for (let row = 1; row <= search.length; row += 1) {
    const current = [row];
    for (let column = 1; column <= candidate.length; column += 1) {
      current[column] = Math.min(
        current[column - 1] + 1,
        previous[column] + 1,
        previous[column - 1] +
          (search[row - 1] === candidate[column - 1] ? 0 : 1),
      );
    }
    previous = current;
  }
  const distance = previous[candidate.length];
  return distance <= Math.max(1, Math.floor(search.length / 3))
    ? 200 + distance
    : undefined;
}

function getSimpleSchemaName(schema: SchemaProps): string | undefined {
  const pattern = SchemaUtils.getPattern(schema);
  return /^[A-Za-z0-9_-]+$/.test(pattern) ? pattern : undefined;
}

type WikiLink = {
  start: number;
  end: number;
  rawTarget: string;
};

type LinkTarget = {
  fname: string;
  vaultName?: string;
};

type MarkdownHeading = {
  text: string;
  range: Range;
};

function getMarkdownHeadingAtPosition(
  document: TextDocument,
  position: { line: number; character: number },
): MarkdownHeading | undefined {
  const lineRange = Range.create(position.line, 0, position.line, 1000000);
  const line = document.getText(lineRange);
  const match = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
  if (!match) return undefined;
  const textStart = line.indexOf(match[2], match[1].length);
  return {
    text: match[2],
    range: Range.create(
      position.line,
      textStart,
      position.line,
      textStart + match[2].length,
    ),
  };
}

export function getWikiLinkAtOffset(
  text: string,
  offset: number,
): WikiLink | undefined {
  const wikiLinkPattern = /\[\[([^\[\]]+)\]\]/g;
  let match: RegExpExecArray | null;
  while ((match = wikiLinkPattern.exec(text)) !== null) {
    const targetStart = match.index + 2;
    const targetEnd = targetStart + match[1].length;
    if (offset >= targetStart && offset <= targetEnd) {
      return {
        start: targetStart,
        end: targetEnd,
        rawTarget: match[1],
      };
    }
  }
  return undefined;
}

export function parseLinkTarget(rawTarget: string): LinkTarget {
  const separator = rawTarget.indexOf("|");
  let target = (separator < 0
    ? rawTarget
    : rawTarget.slice(separator + 1)
  )
    .split("#", 1)[0]
    .trim();
  let vaultName: string | undefined;
  const dendronUri = /^dendron:\/\/([^/]+)\/(.+)$/i.exec(target);
  if (dendronUri) {
    vaultName = decodeURIComponent(dendronUri[1]);
    target = decodeURIComponent(dendronUri[2]);
  }
  return vaultName ? { fname: target, vaultName } : { fname: target };
}

function samePath(first: string, second: string) {
  const left = path.resolve(first);
  const right = path.resolve(second);
  return process.platform === "win32"
    ? left.toLowerCase() === right.toLowerCase()
    : left === right;
}

function getLinkNameRange(document: TextDocument, link: WikiLink) {
  const separator = link.rawTarget.indexOf("|");
  const referenceOffset = separator < 0 ? 0 : separator + 1;
  const reference = link.rawTarget.slice(referenceOffset);
  const withoutAnchor = reference.split("#", 1)[0];
  const trimmedTarget = withoutAnchor.trim();
  const leadingWhitespace = withoutAnchor.indexOf(trimmedTarget);
  const uriPrefix = /^dendron:\/\/[^/]+\//i.exec(trimmedTarget)?.[0].length ?? 0;
  const start =
    link.start + referenceOffset + leadingWhitespace + uriPrefix;
  const end =
    link.start + referenceOffset + leadingWhitespace + trimmedTarget.length;
  return start < end
    ? Range.create(document.positionAt(start), document.positionAt(end))
    : undefined;
}

function getLinkAliasRange(document: TextDocument, link: WikiLink) {
  const separator = link.rawTarget.indexOf("|");
  if (separator <= 0) return undefined;
  return Range.create(
    document.positionAt(link.start),
    document.positionAt(link.start + separator),
  );
}

function getDefaultTitleEdit(
  document: TextDocument,
  note: NotePropsMeta,
  newName: string,
) {
  if (!NoteUtils.isDefaultTitle(note)) return undefined;
  const text = document.getText();
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---(?=\r?\n|$)/.exec(text);
  if (!frontmatter || matter(text).data.title !== note.title) return undefined;

  const content = frontmatter[1];
  const contentOffset = frontmatter.index + frontmatter[0].indexOf(content);
  let lineOffset = 0;
  for (const line of content.match(/.*(?:\r\n|\n|$)/g) ?? []) {
    const titleEntry = /^(title\s*:\s*)(.*?)(\s+#.*)?$/.exec(
      line.replace(/\r?\n$/, ""),
    );
    if (titleEntry) {
      const currentValue = titleEntry[2].trim();
      if (currentValue.startsWith("|") || currentValue.startsWith(">")) {
        return undefined;
      }
      const start = contentOffset + lineOffset + titleEntry[1].length;
      const end = start + titleEntry[2].length;
      return TextEdit.replace(
        Range.create(document.positionAt(start), document.positionAt(end)),
        JSON.stringify(NoteUtils.genTitle(newName)),
      );
    }
    lineOffset += line.length;
  }
  return undefined;
}

export async function startLanguageServer(cliWorkspaceRoot?: string) {
  const connection = createConnection(
    ProposedFeatures.all,
    process.stdin,
    process.stdout,
  );
  const documents = new TextDocuments(TextDocument);
  let workspaceRoot: string;
  let engine: DendronEngineV3;
  let notes: NotePropsMeta[] = [];
  let supportsCreateFile = false;

  function getNotePath(note: NotePropsMeta) {
    return NoteUtils.getFullPath({ note, wsRoot: workspaceRoot });
  }

  function findNotesForTarget(target: LinkTarget) {
    return notes.filter(
      (note) =>
        note.fname.toLowerCase() === target.fname.toLowerCase() &&
        (!target.vaultName ||
          VaultUtils.getName(note.vault) === target.vaultName),
    );
  }

  function getCurrentTarget(params: {
    textDocument: { uri: string };
    position: { line: number; character: number };
  }) {
    const document = documents.get(params.textDocument.uri);
    if (!document) return undefined;
    const link = getWikiLinkAtOffset(
      document.getText(),
      document.offsetAt(params.position),
    );
    return link
      ? { document, link, target: parseLinkTarget(link.rawTarget) }
      : undefined;
  }

  function getSourceNote(document: TextDocument) {
    try {
      const filePath = fileURLToPath(document.uri);
      return notes.find((note) => samePath(getNotePath(note), filePath));
    } catch {
      return undefined;
    }
  }

  function getDocumentNoteInfo(document: TextDocument) {
    const sourceNote = getSourceNote(document);
    if (sourceNote) return sourceNote;
    let filePath: string;
    try {
      filePath = fileURLToPath(document.uri);
    } catch (error) {
      if (error instanceof TypeError) return undefined;
      throw error;
    }
    if (path.extname(filePath).toLowerCase() !== ".md") return undefined;
    const vault = engine.vaults.find((candidate) => {
      const vaultPath = path.resolve(
        vault2Path({ vault: candidate, wsRoot: workspaceRoot }),
      );
      const relativePath = path.relative(vaultPath, filePath);
      return (
        relativePath === "" ||
        (!path.isAbsolute(relativePath) &&
          relativePath !== ".." &&
          !relativePath.startsWith(`..${path.sep}`))
      );
    });
    if (!vault) return undefined;
    const relativePath = path.relative(
      vault2Path({ vault, wsRoot: workspaceRoot }),
      filePath,
    );
    return {
      fname: relativePath.replace(/\.md$/i, "").split(path.sep).join("."),
      vault,
    };
  }

  function isValidNoteName(fname: string) {
    const validation = NoteUtils.validateFname(fname);
    return (
      validation.isValid &&
      path.basename(fname) === fname &&
      !fname.includes("/") &&
      !fname.includes("\\") &&
      !/\.md$/i.test(fname)
    );
  }

  async function getAvailableNoteName(
    requestedName: string,
    vault: NotePropsMeta["vault"],
  ) {
    const baseName = cleanName(requestedName).replace(/\.+$/g, "");
    if (!baseName || !isValidNoteName(baseName)) return undefined;
    let candidate = baseName;
    let suffix = 2;
    const exists = async (fname: string) => {
      if (
        notes.some(
          (note) =>
            note.fname.toLowerCase() === fname.toLowerCase() &&
            VaultUtils.isEqualV2(note.vault, vault),
        )
      ) {
        return true;
      }
      try {
        await fs.promises.access(
          NoteUtils.getFullPath({
            note: { fname, vault } as NotePropsMeta,
            wsRoot: workspaceRoot,
          }),
        );
        return true;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
        throw error;
      }
    };
    while (await exists(candidate)) {
      candidate = `${baseName}-${suffix}`;
      suffix += 1;
    }
    return candidate;
  }

  async function createNoteWorkspaceEdit(opts: {
    document: TextDocument;
    fname: string;
    vault: NotePropsMeta["vault"];
    body: string;
    selectionRange?: Range;
  }): Promise<WorkspaceEdit> {
    const { document, fname, vault, body, selectionRange } = opts;
    const note = await NoteUtils.createWithSchema({
      noteOpts: { fname, vault, body },
      engine,
    });
    const newUri = pathToFileURL(
      NoteUtils.getFullPath({ note, wsRoot: workspaceRoot }),
    ).href;
    const documentChanges: NonNullable<WorkspaceEdit["documentChanges"]> = [
      CreateFile.create(newUri, { overwrite: false, ignoreIfExists: false }),
      TextDocumentEdit.create(
        { uri: newUri, version: null },
        [TextEdit.insert(Position.create(0, 0), NoteUtils.serialize(note))],
      ),
    ];
    if (selectionRange) {
      documentChanges.push(
        TextDocumentEdit.create(
          { uri: document.uri, version: document.version },
          [TextEdit.replace(selectionRange, `[[${fname}]]`)],
        ),
      );
    }
    return { documentChanges };
  }

  function getNoteCreationContext(uri: unknown) {
    if (typeof uri !== "string") {
      throw new Error("Dendron note creation requires a document URI.");
    }
    const document = documents.get(uri);
    if (!document) {
      throw new Error("Dendron note creation requires an open Markdown document.");
    }
    const sourceNote = getDocumentNoteInfo(document);
    if (!sourceNote) {
      throw new Error("Dendron note creation must be run from a Markdown file in a vault.");
    }
    return sourceNote;
  }

  function getNoteNamePrefix(
    fname: string,
    addBehavior: NoteAddBehaviorEnum,
  ) {
    switch (addBehavior) {
      case NoteAddBehaviorEnum.childOfDomain:
        return DNodeUtils.domainName(fname);
      case NoteAddBehaviorEnum.childOfDomainNamespace:
        return NoteUtils.getPathUpTo(fname, 2);
      case NoteAddBehaviorEnum.childOfCurrent:
        return fname;
      case NoteAddBehaviorEnum.asOwnDomain:
        return "";
    }
  }

  function getDefaultNoteName(
    kind: NoteCreationKind,
    currentFname: string,
  ): string {
    const config = DConfig.readConfigSync(workspaceRoot);
    let name: string;
    let dateFormat: string;
    let addBehavior: NoteAddBehaviorEnum;
    let currentDomain = currentFname;

    switch (kind) {
      case "journal": {
        const journal = ConfigUtils.getJournal(config);
        name = journal.name;
        dateFormat = journal.dateFormat;
        addBehavior = journal.addBehavior;
        currentDomain = journal.dailyDomain;
        break;
      }
      case "scratch": {
        const scratch = ConfigUtils.getScratch(config);
        name = scratch.name;
        dateFormat = scratch.dateFormat;
        addBehavior = scratch.addBehavior;
        break;
      }
      case "task": {
        const task = ConfigUtils.getTask(config);
        name = task.name;
        dateFormat = task.dateFormat;
        addBehavior = task.addBehavior;
        break;
      }
      case "meeting":
        return `meet.${Time.now().toFormat("y.MM.dd")}`;
      case "note":
        throw new Error("A note name must be provided.");
    }

    const prefix = getNoteNamePrefix(currentDomain, addBehavior);
    return [prefix, name, Time.now().toFormat(dateFormat)]
      .filter(Boolean)
      .join(".");
  }

  async function getNoteNameCompletionCandidates(
    requestedPrefix: string,
  ): Promise<string[]> {
    const normalized = requestedPrefix.replace(/\//g, ".");
    const segments = normalized.split(".");
    const trailingDot = normalized.endsWith(".");
    const leafQuery = trailingDot ? "" : (segments.pop() ?? "");
    const parentSegments = trailingDot ? segments.slice(0, -1) : segments;
    if (parentSegments.some((segment) => !segment)) return [];
    const schemaResponse = await engine.querySchema("*");
    if (schemaResponse.error) throw schemaResponse.error;
    const schemaModules = schemaResponse.data ?? [];
    const candidates = new Map<string, number>();
    const addCandidate = (candidate: string | undefined) => {
      if (!candidate || candidate.toLowerCase() === "root") return;
      const score = fuzzyMatchScore(candidate, leafQuery);
      if (score !== undefined) {
        const fullName = [...parentSegments, candidate].join(".");
        const previousScore = candidates.get(fullName);
        if (previousScore === undefined || score < previousScore) {
          candidates.set(fullName, score);
        }
      }
    };
    const addSchemaChildren = (
      schemaModule: SchemaModuleProps,
      schema: SchemaProps,
    ) => {
      for (const childId of schema.children) {
        const child = schemaModule.schemas[childId];
        if (child) addCandidate(getSimpleSchemaName(child));
      }
    };
    const findSchemaAtPath = (
      schemaModule: SchemaModuleProps,
      pathSegments: string[],
    ) => {
      let candidates = [schemaModule.root];
      let matchNamespace = true;
      let match: ReturnType<typeof SchemaUtils.matchNotePathWithSchemaAtLevel>;
      for (let index = 0; index < pathSegments.length; index += 1) {
        match = SchemaUtils.matchNotePathWithSchemaAtLevel({
          notePath: pathSegments.slice(0, index + 1).join("."),
          schemas: candidates,
          schemaModule,
          matchNamespace,
        });
        if (!match) return undefined;
        const nextMatchNamespace: boolean = !(
          match.schema.data?.namespace && matchNamespace
        );
        candidates = nextMatchNamespace
          ? match.schema.children
              .map((childId) => schemaModule.schemas[childId])
              .filter((child): child is SchemaProps => Boolean(child))
          : [match.schema];
        matchNamespace = nextMatchNamespace;
      }
      return match;
    };

    if (parentSegments.length === 0) {
      const rootModule = schemaModules.find(
        (schemaModule) => schemaModule.root.id === "root",
      );
      if (rootModule) addSchemaChildren(rootModule, rootModule.root);
      for (const schemaModule of schemaModules) {
        if (schemaModule.root.id !== "root") {
          addCandidate(getSimpleSchemaName(schemaModule.root));
        }
      }
    } else {
      const rootModule = schemaModules.find(
        (schemaModule) => schemaModule.root.id === "root",
      );
      const domainModule = schemaModules.find(
        (schemaModule) => schemaModule.root.id === parentSegments[0],
      );
      const schemaModule = domainModule ?? rootModule;
      if (schemaModule) {
        const match = findSchemaAtPath(schemaModule, parentSegments);
        if (match) {
          if (match.namespace) {
            addCandidate(getSimpleSchemaName(match.schema));
          } else {
            addSchemaChildren(schemaModule, match.schema);
          }
        }
      }
    }

    for (const note of notes) {
      const noteSegments = note.fname.split(".");
      if (
        parentSegments.every(
          (segment, index) => noteSegments[index] === segment,
        )
      ) {
        addCandidate(noteSegments[parentSegments.length]);
      }
    }

    return [...candidates.entries()]
      .sort(([firstName, firstScore], [secondName, secondScore]) =>
        firstScore === secondScore
          ? firstName.localeCompare(secondName)
          : firstScore - secondScore,
      )
      .map(([name]) => name);
  }

  function getVaultNameCompletionCandidates(prefix: string): string[] {
    return engine.vaults
      .map((vault) => VaultUtils.getName(vault))
      .map((name) => ({ name, score: fuzzyMatchScore(name, prefix) }))
      .filter(
        (candidate): candidate is { name: string; score: number } =>
          candidate.score !== undefined,
      )
      .sort((first, second) =>
        first.score === second.score
          ? first.name.localeCompare(second.name)
          : first.score - second.score,
      )
      .map((candidate) => candidate.name);
  }

  async function createNote(
    kind: NoteCreationKind,
    uri: unknown,
    requestedName: unknown,
    requestedVault: unknown,
  ) {
    const sourceNote = getNoteCreationContext(uri);
    if (
      kind !== "note" &&
      kind !== "journal" &&
      kind !== "scratch" &&
      kind !== "meeting" &&
      kind !== "task"
    ) {
      throw new Error("Unsupported Dendron note creation type.");
    }
    if (typeof requestedName !== "string" || !requestedName.trim()) {
      throw new Error("Dendron note creation requires a note name.");
    }
    const fname = cleanName(requestedName).replace(/\.+$/g, "");
    if (!fname || !isValidNoteName(fname)) {
      throw new Error(`Invalid Dendron note name: ${requestedName}`);
    }

    if (requestedVault !== undefined && typeof requestedVault !== "string") {
      throw new Error("Dendron note vault must be a string.");
    }
    const config = DConfig.readConfigSync(workspaceRoot);
    let vault = sourceNote.vault;
    if (requestedVault) {
      vault = VaultUtils.getVaultByNameOrThrow({
        vaults: engine.vaults,
        vname: requestedVault,
      });
    } else if (kind === "journal") {
      const dailyVault = ConfigUtils.getJournal(config).dailyVault;
      if (dailyVault) {
        vault = VaultUtils.getVaultByNameOrThrow({
          vaults: engine.vaults,
          vname: dailyVault,
        });
      }
    }

    const existingNote = notes.find(
      (note) =>
        note.fname.toLowerCase() === fname.toLowerCase() &&
        VaultUtils.isEqualV2(note.vault, vault),
    );
    if (existingNote) {
      return {
        fname: existingNote.fname,
        title: existingNote.title,
        uri: pathToFileURL(getNotePath(existingNote)).href,
      };
    }
    const notePath = NoteUtils.getFullPath({
      note: { fname, vault } as NotePropsMeta,
      wsRoot: workspaceRoot,
    });
    let noteExists = false;
    try {
      await fs.promises.access(notePath);
      noteExists = true;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
    if (noteExists) {
      return { fname, uri: pathToFileURL(notePath).href };
    }

    let title: string | undefined;
    let traits: string[] | undefined;
    if (kind === "journal") {
      title = NoteUtils.genJournalNoteTitle({
        fname,
        journalName: ConfigUtils.getJournal(config).name,
      });
      traits = ["journalNote"];
    } else if (kind === "meeting") {
      traits = ["meetingNote"];
    }
    const note = await NoteUtils.createWithSchema({
      noteOpts: {
        fname,
        vault,
        ...(title ? { title } : {}),
        ...(traits ? { traits } : {}),
      },
      engine,
    });
    const templateResponse = await TemplateUtils.findAndApplyTemplate({
      note,
      engine,
      pickNote: async (choices) => ({
        data:
          choices.find((choice) =>
            VaultUtils.isEqualV2(choice.vault, vault),
          ) ?? choices[0],
      }),
    });
    if (templateResponse.error) throw templateResponse.error;
    if (kind === "task") {
      note.custom = TaskNoteUtils.genDefaultTaskNoteProps(
        note,
        ConfigUtils.getTask(config),
      ).custom;
    }
    const response = await engine.writeNote(note);
    if (response.error) throw response.error;
    notes.push(note);
    return {
      fname: note.fname,
      title: note.title,
      uri: pathToFileURL(NoteUtils.getFullPath({ note, wsRoot: workspaceRoot }))
        .href,
    };
  }

  function getFrontmatterDiagnostics(document: TextDocument): Diagnostic[] {
    if (document.languageId !== "markdown") return [];
    const text = document.getText();
    const delimiter = /^---\r?\n([\s\S]*?)\r?\n---(?=\r?\n|$)/.exec(text);
    if (!delimiter) {
      return [
        Diagnostic.create(
          Range.create(0, 0, 0, 0),
          "The frontmatter is missing.",
          DiagnosticSeverity.Error,
          BAD_FRONTMATTER_CODE,
          "Dendron",
        ),
      ];
    }
    try {
      const data = matter(text).data;
      if (typeof data.id !== "string") {
        return [
          Diagnostic.create(
            Range.create(0, 0, 0, delimiter[0].length),
            "Note id is missing.",
            DiagnosticSeverity.Error,
            BAD_FRONTMATTER_CODE,
            "Dendron",
          ),
        ];
      }
      if (/^[-_]|[-_]$/.test(data.id)) {
        return [
          Diagnostic.create(
            Range.create(0, 0, 0, delimiter[0].length),
            "Note id is invalid for GitHub publishing.",
            DiagnosticSeverity.Warning,
            BAD_FRONTMATTER_CODE,
            "Dendron",
          ),
        ];
      }
      if (data.stub && /\S/.test(matter(text).content)) {
        return [
          Diagnostic.create(
            Range.create(0, 0, 0, delimiter[0].length),
            "This note has content but is marked as a stub.",
            DiagnosticSeverity.Warning,
            NOT_A_STUB_CODE,
            "Dendron",
          ),
        ];
      }
      return [];
    } catch {
      return [
        Diagnostic.create(
          Range.create(0, 0, 0, delimiter[0].length),
          "The frontmatter is broken.",
          DiagnosticSeverity.Error,
          BAD_FRONTMATTER_CODE,
          "Dendron",
        ),
      ];
    }
  }

  function fixFrontmatter(document: TextDocument) {
    const text = document.getText();
    const noteInfo = getDocumentNoteInfo(document);
    if (!noteInfo) return undefined;
    const delimiters = /^---\r?\n([\s\S]*?)\r?\n---(?=\r?\n|$)/.exec(text);
    const noteFname = noteInfo.fname;
    if (!delimiters) {
      const note = NoteUtils.create({
        fname: noteFname,
        vault: noteInfo.vault,
        body: text,
      });
      return NoteUtils.serialize(note);
    }
    const body = text.slice(delimiters[0].length).replace(/^\r?\n/, "");
    let data: Record<string, unknown>;
    try {
      data = matter(text).data as Record<string, unknown>;
    } catch {
      const note = NoteUtils.create({
        fname: noteFname,
        vault: noteInfo.vault,
        body,
      });
      return NoteUtils.serialize(note);
    }
    const id = data.id;
    if (
      typeof id !== "string" ||
      /^[-_]|[-_]$/.test(id) ||
      (data.stub && /\S/.test(body))
    ) {
      const defaults = NoteUtils.create({
        fname: noteFname,
        vault: noteInfo.vault,
      });
      if (typeof id !== "string" || /^[-_]|[-_]$/.test(id)) {
        data.id = defaults.id;
      }
      if (data.stub && /\S/.test(body)) data.stub = false;
      return matter.stringify(body, data);
    }
    return undefined;
  }

  function getRenameContext(params: {
    textDocument: { uri: string };
    position: { line: number; character: number };
  }) {
    const current = getCurrentTarget(params);
    if (!current) return undefined;
    const range = getLinkNameRange(current.document, current.link);
    if (!range) return undefined;
    const sourceNote = getSourceNote(current.document);
    const candidates = findNotesForTarget(current.target).filter(
      (note) =>
        current.target.vaultName !== undefined ||
        (sourceNote && VaultUtils.isEqualV2(note.vault, sourceNote.vault)),
    );
    if (candidates.length !== 1) return undefined;
    return { ...current, note: candidates[0], range };
  }

  function getHeaderRenameContext(params: {
    textDocument: { uri: string };
    position: { line: number; character: number };
  }) {
    const document = documents.get(params.textDocument.uri);
    if (!document || !getSourceNote(document)) return undefined;
    const heading = getMarkdownHeadingAtPosition(document, params.position);
    return heading ? { document, heading, note: getSourceNote(document)! } : undefined;
  }

  async function getHeaderRenameWorkspaceEdit(
    context: NonNullable<ReturnType<typeof getHeaderRenameContext>>,
    newName: string,
  ): Promise<WorkspaceEdit> {
    const oldSlug = getSlugger().slug(context.heading.text);
    const newSlug = getSlugger().slug(newName);
    const sourceDocuments = new Map<string, TextDocument>();
    for (const note of notes) {
      const filePath = getNotePath(note);
      const openDocument = documents.all().find((candidate) => {
        try {
          return samePath(fileURLToPath(candidate.uri), filePath);
        } catch {
          return false;
        }
      });
      if (openDocument) {
        sourceDocuments.set(path.resolve(filePath), openDocument);
        continue;
      }
      try {
        sourceDocuments.set(
          path.resolve(filePath),
          TextDocument.create(
            pathToFileURL(filePath).href,
            "markdown",
            0,
            await fs.promises.readFile(filePath, "utf8"),
          ),
        );
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") continue;
        throw error;
      }
    }
    const documentChanges: NonNullable<WorkspaceEdit["documentChanges"]> = [];
    for (const [filePath, document] of sourceDocuments) {
      const edits: TextEdit[] = [];
      if (samePath(filePath, fileURLToPath(context.document.uri))) {
        edits.push(TextEdit.replace(context.heading.range, newName));
      }
      const sourceNote = getSourceNote(document);
      const linkPattern = /\[\[([^\[\]]+)\]\]/g;
      let match: RegExpExecArray | null;
      while ((match = linkPattern.exec(document.getText())) !== null) {
        const target = parseLinkTarget(match[1]);
        const targetsHeader =
          target.fname.toLowerCase() === context.note.fname.toLowerCase() &&
          (target.vaultName
            ? target.vaultName === VaultUtils.getName(context.note.vault)
            : sourceNote &&
              VaultUtils.isEqualV2(sourceNote.vault, context.note.vault));
        if (!targetsHeader) continue;
        const hash = match[1].lastIndexOf("#");
        if (hash < 0) continue;
        const anchor = match[1].slice(hash + 1);
        if (anchor !== oldSlug && anchor !== context.heading.text) continue;
        const anchorStart = match.index + 2 + hash + 1;
        edits.push(
          TextEdit.replace(
            Range.create(
              document.positionAt(anchorStart),
              document.positionAt(anchorStart + anchor.length),
            ),
            newSlug,
          ),
        );
      }
      if (edits.length > 0) {
        documentChanges.push(
          TextDocumentEdit.create(
            {
              uri: document.uri,
              version: documents.get(document.uri)?.version ?? null,
            },
            edits,
          ),
        );
      }
    }
    return { documentChanges };
  }

  function linkTargetsNote(
    sourceNote: NotePropsMeta,
    link: NotePropsMeta["links"][number],
    targetNote: NotePropsMeta,
  ) {
    if (link.to?.fname?.toLowerCase() !== targetNote.fname.toLowerCase()) {
      return false;
    }
    return link.to.vaultName
      ? link.to.vaultName === VaultUtils.getName(targetNote.vault)
      : VaultUtils.isEqualV2(sourceNote.vault, targetNote.vault);
  }

  async function refreshNotes() {
    const initResult = await engine.init();
    if (initResult.error) throw initResult.error;
    notes = (
      await Promise.all(
        engine.vaults.map((vault) => engine.findNotesMeta({ vault })),
      )
    ).flat();
  }

  connection.onInitialize(async (params: InitializeParams) => {
    const rootUri =
      params.rootUri ?? params.workspaceFolders?.[0]?.uri ?? undefined;
    const rootPath = rootUri ? fileURLToPath(rootUri) : undefined;
    const requestedRoot =
      rootPath ?? cliWorkspaceRoot ?? process.env["DENDRON_WS_ROOT"];
    if (!requestedRoot) {
      throw new Error(
        "Dendron language server requires a workspace folder or DENDRON_WS_ROOT.",
      );
    }
    workspaceRoot = resolvePath(requestedRoot, process.cwd());
    engine = DendronEngineV3.create({ wsRoot: workspaceRoot });
    await refreshNotes();
    const workspaceEditCapabilities =
      params.capabilities.workspace?.workspaceEdit;
    supportsCreateFile =
      workspaceEditCapabilities?.documentChanges === true &&
      workspaceEditCapabilities.resourceOperations?.includes("create") ===
        true;
    const supportsRename =
      workspaceEditCapabilities?.documentChanges === true &&
      workspaceEditCapabilities.resourceOperations?.includes("rename") ===
        true;

    return {
      capabilities: {
        textDocumentSync: TextDocumentSyncKind.Incremental,
        definitionProvider: true,
        referencesProvider: true,
        hoverProvider: true,
        completionProvider: {
          triggerCharacters: ["["],
        },
        codeActionProvider: {
          codeActionKinds: [
            CodeActionKind.QuickFix,
            CodeActionKind.RefactorExtract,
            CodeActionKind.RefactorInline,
          ],
        },
        executeCommandProvider: {
          commands: [
            COPY_HEADER_REFERENCE_COMMAND,
            NOTE_GET_COMMAND,
            NOTE_FIND_COMMAND,
            NOTE_LOOKUP_COMMAND,
            NOTE_COMPLETION_COMMAND,
            NOTE_CREATE_PREVIEW_COMMAND,
            NOTE_CREATE_COMMAND,
            WORKSPACE_INFO_COMMAND,
          ],
        },
        ...(supportsRename
          ? { renameProvider: { prepareProvider: true } }
          : {}),
        ...(params.capabilities.workspace?.fileOperations?.didRename
          ? {
              workspace: {
                fileOperations: {
                  didRename: {
                    filters: [
                      {
                        scheme: "file",
                        pattern: { glob: "**/*.md" },
                      },
                    ],
                  },
                },
              },
            }
          : {}),
      },
    };
  });

  connection.workspace.onDidRenameFiles(refreshNotes);

  documents.onDidOpen(({ document }) => {
    connection.sendDiagnostics({
      uri: document.uri,
      version: document.version,
      diagnostics: getFrontmatterDiagnostics(document),
    });
  });
  documents.onDidChangeContent(({ document }) => {
    connection.sendDiagnostics({
      uri: document.uri,
      version: document.version,
      diagnostics: getFrontmatterDiagnostics(document),
    });
  });
  documents.onDidClose(({ document }) => {
    connection.sendDiagnostics({ uri: document.uri, diagnostics: [] });
  });

  connection.onCodeAction(async (params: CodeActionParams) => {
    const document = documents.get(params.textDocument.uri);
    if (!document) return [];
    const actions: CodeAction[] = [];
    const sourceNote = getDocumentNoteInfo(document);
    const selectedText = document.getText(params.range);
    const requestedKinds = params.context.only;
    const allowsKind = (kind: string) =>
      !requestedKinds ||
      requestedKinds.some((requested) => kind.startsWith(requested));

    if (
      params.context.diagnostics.some(
        (diagnostic) =>
          diagnostic.code === BAD_FRONTMATTER_CODE ||
          diagnostic.code === NOT_A_STUB_CODE,
      ) &&
      allowsKind(CodeActionKind.QuickFix)
    ) {
      const fixedText = fixFrontmatter(document);
      if (fixedText !== undefined) {
        actions.push(
          CodeAction.create(
            "Fix the frontmatter",
            {
              documentChanges: [
                TextDocumentEdit.create(
                  { uri: document.uri, version: document.version },
                  [
                    TextEdit.replace(
                      Range.create(
                        document.positionAt(0),
                        document.positionAt(document.getText().length),
                      ),
                      fixedText,
                    ),
                  ],
                ),
              ],
            },
            CodeActionKind.QuickFix,
          ),
        );
      }
    }

    if (allowsKind(CodeActionKind.RefactorInline)) {
      const heading = getMarkdownHeadingAtPosition(
        document,
        params.range.start,
      );
      if (heading && getSourceNote(document)) {
        actions.push(
          CodeAction.create(
            "Copy Header Reference",
            {
              command: COPY_HEADER_REFERENCE_COMMAND,
              title: "Copy Header Reference",
              arguments: [document.uri, heading.text],
            },
            CodeActionKind.RefactorInline,
          ),
        );
      }
      const url = selectedText.trim();
      if (/^https?:\/\/\S+$/i.test(url)) {
        const label = url.replace(/[\\[\]]/g, "\\$&");
        const destination = url.replace(/[\\()]/g, "\\$&");
        actions.push(
          CodeAction.create(
            "Wrap as Markdown Link",
            {
              documentChanges: [
                TextDocumentEdit.create(
                  { uri: document.uri, version: document.version },
                  [
                    TextEdit.replace(
                      params.range,
                      `[${label}](${destination})`,
                    ),
                  ],
                ),
              ],
            },
            CodeActionKind.RefactorInline,
          ),
        );
      }
    }

    if (supportsCreateFile && sourceNote) {
      if (selectedText.trim() && allowsKind(CodeActionKind.RefactorExtract)) {
        const firstLine = selectedText
          .trim()
          .split(/\r?\n/, 1)[0]
          .replace(/^#{1,6}\s+/, "");
        const fname = await getAvailableNoteName(firstLine, sourceNote.vault);
        if (fname) {
          actions.push(
            CodeAction.create(
              "Extract text to new note",
              await createNoteWorkspaceEdit({
                document,
                fname,
                vault: sourceNote.vault,
                body: selectedText,
                selectionRange: params.range,
              }),
              CodeActionKind.RefactorExtract,
            ),
          );
        }
      }

      const current = getCurrentTarget({
        textDocument: params.textDocument,
        position: params.range.start,
      });
      if (
        current &&
        findNotesForTarget(current.target).length === 0 &&
        allowsKind(CodeActionKind.RefactorExtract)
      ) {
        const vault = current.target.vaultName
          ? engine.vaults.find(
              (candidate) =>
                VaultUtils.getName(candidate) === current.target.vaultName,
            )
          : sourceNote.vault;
        if (vault && isValidNoteName(current.target.fname)) {
          const fname = await getAvailableNoteName(
            current.target.fname,
            vault,
          );
          if (fname) {
            actions.push(
              CodeAction.create(
                "Add missing note for wikilink declaration",
                await createNoteWorkspaceEdit({
                  document,
                  fname,
                  vault,
                  body: "",
                }),
                CodeActionKind.RefactorExtract,
              ),
            );
          }
        }
      }
    }
    return actions;
  });

  connection.onExecuteCommand(async ({ command, arguments: args }) => {
    if (command === NOTE_COMPLETION_COMMAND) {
      const options = args?.[0];
      if (
        options === null ||
        typeof options !== "object" ||
        Array.isArray(options) ||
        (options.kind !== "name" && options.kind !== "vault") ||
        typeof options.prefix !== "string"
      ) {
        throw new Error("Dendron completion expects a type and prefix.");
      }
      return options.kind === "name"
        ? getNoteNameCompletionCandidates(options.prefix)
        : getVaultNameCompletionCandidates(options.prefix);
    }

    if (command === NOTE_LOOKUP_COMMAND) {
      const query = args?.[0];
      if (typeof query !== "string") {
        throw new Error("Dendron note lookup requires a query string.");
      }
      const results = await NoteLookupUtils.lookup({
        qsRaw: query,
        engine,
      });
      return results.map((note) => ({
        fname: note.fname,
        title: note.title,
        vault: VaultUtils.getName(note.vault),
        uri: pathToFileURL(getNotePath(note)).href,
      }));
    }

    if (command === NOTE_CREATE_PREVIEW_COMMAND) {
      const options = args?.[0];
      if (
        options === null ||
        typeof options !== "object" ||
        Array.isArray(options) ||
        !isNoteCreationKind(options.kind)
      ) {
        throw new Error("Dendron note create preview expects a note type and document URI.");
      }
      const sourceNote = getNoteCreationContext(options.uri);
      return {
        fname:
          options.kind === "note"
            ? ""
            : getDefaultNoteName(options.kind, sourceNote.fname),
      };
    }

    if (command === NOTE_CREATE_COMMAND) {
      const options = args?.[0];
      if (
        options === null ||
        typeof options !== "object" ||
        Array.isArray(options) ||
        !isNoteCreationKind(options.kind)
      ) {
        throw new Error("Dendron note create expects a note type, name, and document URI.");
      }
      return createNote(
        options.kind,
        options.uri,
        options.fname,
        options.vault,
      );
    }

    if (command === NOTE_GET_COMMAND) {
      const noteId = args?.[0];
      if (typeof noteId !== "string" || !noteId.trim()) {
        throw new Error("Dendron note get requires a note id.");
      }
      const response = await engine.getNote(noteId);
      if (response.error) throw response.error;
      if (!response.data) {
        throw new Error(`Dendron note not found: ${noteId}`);
      }
      return response.data;
    }

    if (command === NOTE_FIND_COMMAND) {
      const options = args?.[0];
      if (
        options !== undefined &&
        (options === null || typeof options !== "object" || Array.isArray(options))
      ) {
        throw new Error("Dendron note find expects an options object.");
      }
      const fname = options?.fname;
      const vaultName = options?.vault;
      if (fname !== undefined && typeof fname !== "string") {
        throw new Error("Dendron note find fname must be a string.");
      }
      if (vaultName !== undefined && typeof vaultName !== "string") {
        throw new Error("Dendron note find vault must be a string.");
      }
      const vault = vaultName
        ? VaultUtils.getVaultByNameOrThrow({
            vaults: engine.vaults,
            vname: vaultName,
          })
        : undefined;
      return engine.findNotes({
        ...(fname ? { fname } : {}),
        ...(vault ? { vault } : {}),
      });
    }

    if (command === WORKSPACE_INFO_COMMAND) {
      const response = await engine.info();
      if (response.error) throw response.error;
      return response.data;
    }

    if (command !== COPY_HEADER_REFERENCE_COMMAND) return;
    const [uri, headingText] = args ?? [];
    if (typeof uri !== "string" || typeof headingText !== "string") {
      throw new Error("Copy Header Reference requires a document and heading.");
    }
    const document = documents.get(uri);
    const note = document && getSourceNote(document);
    if (!document || !note) {
      throw new Error("The header is not in an indexed Dendron note.");
    }
    const link: DNoteRefLink = {
      data: {
        type: "file",
        anchorStart: getSlugger().slug(headingText),
      },
      type: "ref",
      from: {
        fname: note.fname,
        vaultName: VaultUtils.getName(note.vault),
      },
    };
    const useVaultPrefix = notes.some(
      (candidate) =>
        candidate.fname.toLowerCase() === note.fname.toLowerCase() &&
        !VaultUtils.isEqualV2(candidate.vault, note.vault),
    );
    const reference = refLink2Stringv2({
      link,
      rawAnchors: true,
      useVaultPrefix,
    });
    await clipboard.write(reference);
    await connection.window.showInformationMessage(`${reference} copied`);
    return reference;
  });

  connection.onDefinition((params: DefinitionParams) => {
    const current = getCurrentTarget(params);
    if (!current) return null;
    return findNotesForTarget(current.target).map((note) =>
      Location.create(
        pathToFileURL(getNotePath(note)).href,
        Range.create(0, 0, 0, 0),
      ),
    );
  });

  connection.onReferences(async (params: ReferenceParams) => {
    const current = getCurrentTarget(params);
    if (!current) return [];
    const targets = findNotesForTarget(current.target);
    if (targets.length === 0) return [];
    const targetNames = new Set(targets.map((note) => note.fname.toLowerCase()));
    const candidateNotes = notes.filter((note) =>
      note.links.some((link) =>
        targetNames.has(link.to?.fname?.toLowerCase() ?? ""),
      ),
    );
    const sourceDocuments = new Map<string, TextDocument>();
    for (const document of documents.all()) {
      try {
        const filePath = fileURLToPath(document.uri);
        if (
          path.extname(filePath).toLowerCase() === ".md" &&
          notes.some((note) => samePath(getNotePath(note), filePath))
        ) {
          sourceDocuments.set(path.resolve(filePath), document);
        }
      } catch {
        // Non-file documents are not Dendron notes.
      }
    }

    for (const note of candidateNotes) {
      const filePath = getNotePath(note);
      const resolvedPath = path.resolve(filePath);
      if (!sourceDocuments.has(resolvedPath)) {
        try {
          const text = await fs.promises.readFile(filePath, "utf8");
          sourceDocuments.set(
            resolvedPath,
            TextDocument.create(
              pathToFileURL(filePath).href,
              "markdown",
              0,
              text,
            ),
          );
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code === "ENOENT") continue;
          throw error;
        }
      }
    }
    const locations: Location[] = [];
    for (const document of sourceDocuments.values()) {
      const linkPattern = /\[\[([^\[\]]+)\]\]/g;
      let match: RegExpExecArray | null;
      while ((match = linkPattern.exec(document.getText())) !== null) {
        const target = parseLinkTarget(match[1]);
        if (
          targetNames.has(target.fname.toLowerCase()) &&
          (!target.vaultName ||
            targets.some(
              (targetNote) =>
                targetNote.fname.toLowerCase() === target.fname.toLowerCase() &&
                VaultUtils.getName(targetNote.vault) === target.vaultName,
            ))
        ) {
          const start = document.positionAt(match.index + 2);
          const end = document.positionAt(match.index + 2 + match[1].length);
          locations.push(Location.create(document.uri, Range.create(start, end)));
        }
      }
    }
    return locations;
  });

  connection.onHover((params: HoverParams) => {
    const current = getCurrentTarget(params);
    if (!current) return null;
    const targetNotes = findNotesForTarget(current.target);
    if (targetNotes.length === 0) return null;
    return {
      contents: {
        kind: "markdown",
        value: targetNotes
          .map(
            (note) =>
              `**${note.title}**\n\n\`${note.fname}.md\`${
                note.vault ? ` · ${VaultUtils.getName(note.vault)}` : ""
              }`,
          )
          .join("\n\n---\n\n"),
      },
    };
  });

  connection.onCompletion((params: CompletionParams) => {
    const document = documents.get(params.textDocument.uri);
    if (!document) return [];
    const lineStart = document.offsetAt({
      line: params.position.line,
      character: 0,
    });
    const cursorOffset = document.offsetAt(params.position);
    const prefixText = document.getText().slice(lineStart, cursorOffset);
    const match = /\[\[([^\[\]]*)$/.exec(prefixText);
    if (!match) return [];
    const reference = match[1].slice(match[1].lastIndexOf("|") + 1);
    if (reference.includes("#")) return [];
    const prefix = reference.toLowerCase();
    const start = {
      line: params.position.line,
      character: params.position.character - reference.length,
    };
    return notes
      .filter((note) => note.fname.toLowerCase().startsWith(prefix))
      .slice(0, 1000)
      .map((note) => ({
        label: note.fname,
        kind: CompletionItemKind.Reference,
        detail: note.title,
        textEdit: {
          range: Range.create(start, params.position),
          newText: note.fname,
        },
      }));
  });

  connection.onPrepareRename((params: PrepareRenameParams) => {
    const context = getRenameContext(params);
    if (context) {
      return {
        range: context.range,
        placeholder: context.note.fname,
      };
    }
    const headerContext = getHeaderRenameContext(params);
    return headerContext
      ? {
          range: headerContext.heading.range,
          placeholder: headerContext.heading.text,
        }
      : null;
  });

  connection.onRenameRequest(async (params: RenameParams) => {
    const context = getRenameContext(params);
    if (!context) {
      const headerContext = getHeaderRenameContext(params);
      if (!headerContext) return null;
      const newName = params.newName.trim();
      if (!newName || /[\r\n]/.test(newName)) {
        throw new Error(
          "A heading name must not be empty or span multiple lines.",
        );
      }
      return getHeaderRenameWorkspaceEdit(headerContext, newName);
    }
    const { note: targetNote } = context;
    const newName = params.newName;
    const validation = NoteUtils.validateFname(newName);
    if (
      !validation.isValid ||
      path.basename(newName) !== newName ||
      newName.includes("/") ||
      newName.includes("\\") ||
      /\.md$/i.test(newName)
    ) {
      throw new Error(`Invalid Dendron note name: ${newName}`);
    }
    if (newName === targetNote.fname) {
      return { documentChanges: [] };
    }

    const oldPath = getNotePath(targetNote);
    const newPath = NoteUtils.getFullPath({
      note: { ...targetNote, fname: newName },
      wsRoot: workspaceRoot,
    });
    if (!samePath(oldPath, newPath)) {
      try {
        await fs.promises.access(newPath);
        throw new Error(`A note already exists at ${newPath}`);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      }
    }

    const sourceNotesByPath = new Map<
      string,
      { note: NotePropsMeta; document?: TextDocument }
    >();
    for (const note of notes) {
      if (note.links.some((link) => linkTargetsNote(note, link, targetNote))) {
        sourceNotesByPath.set(path.resolve(getNotePath(note)), { note });
      }
    }
    sourceNotesByPath.set(path.resolve(oldPath), { note: targetNote });
    for (const document of documents.all()) {
      const sourceNote = getSourceNote(document);
      if (sourceNote) {
        sourceNotesByPath.set(path.resolve(getNotePath(sourceNote)), {
          note: sourceNote,
          document,
        });
      }
    }

    const documentChanges: NonNullable<WorkspaceEdit["documentChanges"]> = [];
    for (const [filePath, source] of sourceNotesByPath) {
      let document = source.document;
      const version: number | null = document?.version ?? null;
      if (!document) {
        try {
          const text = await fs.promises.readFile(filePath, "utf8");
          document = TextDocument.create(
            pathToFileURL(filePath).href,
            "markdown",
            0,
            text,
          );
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code === "ENOENT") continue;
          throw error;
        }
      }

      const edits = [];
      const linkPattern = /\[\[([^\[\]]+)\]\]/g;
      let match: RegExpExecArray | null;
      while ((match = linkPattern.exec(document.getText())) !== null) {
        const target = parseLinkTarget(match[1]);
        const resolvesToTarget =
          target.fname.toLowerCase() === targetNote.fname.toLowerCase() &&
          (target.vaultName
            ? target.vaultName === VaultUtils.getName(targetNote.vault)
            : VaultUtils.isEqualV2(source.note.vault, targetNote.vault));
        if (!resolvesToTarget) continue;
        const link = {
          start: match.index + 2,
          end: match.index + 2 + match[1].length,
          rawTarget: match[1],
        };
        const range = getLinkNameRange(document, link);
        if (range) edits.push(TextEdit.replace(range, newName));
        if (
          NoteUtils.isDefaultTitle(targetNote) &&
          match[1].includes("|") &&
          match[1]
            .slice(0, match[1].indexOf("|"))
            .toLocaleLowerCase() === targetNote.title.toLocaleLowerCase()
        ) {
          const aliasRange = getLinkAliasRange(document, link);
          if (aliasRange) {
            edits.push(
              TextEdit.replace(aliasRange, NoteUtils.genTitle(newName)),
            );
          }
        }
      }
      if (source.note.id === targetNote.id) {
        const titleEdit = getDefaultTitleEdit(document, targetNote, newName);
        if (titleEdit) edits.push(titleEdit);
      }
      if (edits.length > 0) {
        documentChanges.push(
          TextDocumentEdit.create(
            { uri: document.uri, version },
            edits,
          ),
        );
      }
    }
    documentChanges.push(
      RenameFile.create(
        pathToFileURL(oldPath).href,
        pathToFileURL(newPath).href,
        { overwrite: false, ignoreIfExists: false },
      ),
    );
    return { documentChanges };
  });

  documents.listen(connection);
  connection.listen();
}
