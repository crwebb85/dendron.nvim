import { NoteUtils, VaultUtils } from "@dendronhq/common-all";
import { resolvePath } from "@dendronhq/common-server";
import { DendronEngineV3 } from "@dendronhq/engine-server";
import matter from "gray-matter";
import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import {
  CompletionItemKind,
  createConnection,
  Location,
  ProposedFeatures,
  RenameFile,
  Range,
  TextDocumentEdit,
  TextDocuments,
  TextEdit,
  TextDocumentSyncKind,
} from "vscode-languageserver/node";
import { TextDocument } from "vscode-languageserver-textdocument";
import type {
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

type WikiLink = {
  start: number;
  end: number;
  rawTarget: string;
};

type LinkTarget = {
  fname: string;
  vaultName?: string;
};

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
    if (!context) return null;
    return {
      range: context.range,
      placeholder: context.note.fname,
    };
  });

  connection.onRenameRequest(async (params: RenameParams) => {
    const context = getRenameContext(params);
    if (!context) return null;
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
