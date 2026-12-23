import { NoteUtils, VaultUtils } from "@dendronhq/common-all";
import { resolvePath } from "@dendronhq/common-server";
import { DendronEngineV3 } from "@dendronhq/engine-server";
import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import {
  CompletionItemKind,
  createConnection,
  Location,
  ProposedFeatures,
  Range,
  TextDocuments,
  TextDocumentSyncKind,
} from "vscode-languageserver/node";
import { TextDocument } from "vscode-languageserver-textdocument";
import type {
  CompletionParams,
  DefinitionParams,
  HoverParams,
  InitializeParams,
  ReferenceParams,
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
  let target = rawTarget.split("|", 1)[0].split("#", 1)[0].trim();
  let vaultName: string | undefined;
  const dendronUri = /^dendron:\/\/([^/]+)\/(.+)$/i.exec(target);
  if (dendronUri) {
    vaultName = decodeURIComponent(dendronUri[1]);
    target = decodeURIComponent(dendronUri[2]);
  }
  return { fname: target, vaultName };
}

function samePath(first: string, second: string) {
  const left = path.resolve(first);
  const right = path.resolve(second);
  return process.platform === "win32"
    ? left.toLowerCase() === right.toLowerCase()
    : left === right;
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
    const initResult = await engine.init();
    if (initResult.error) throw initResult.error;
    notes = (
      await Promise.all(
        engine.vaults.map((vault) => engine.findNotesMeta({ vault })),
      )
    ).flat();

    return {
      capabilities: {
        textDocumentSync: TextDocumentSyncKind.Incremental,
        definitionProvider: true,
        referencesProvider: true,
        hoverProvider: true,
        completionProvider: {
          triggerCharacters: ["["],
        },
      },
    };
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
    const match = /\[\[([^\[\]|#]*)$/.exec(prefixText);
    if (!match) return [];
    const prefix = match[1].toLowerCase();
    const start = {
      line: params.position.line,
      character: params.position.character - match[1].length,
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

  documents.listen(connection);
  connection.listen();
}
