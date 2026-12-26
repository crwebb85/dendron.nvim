# Dendron

This is a fork of the original Dendron. The original [dendron is currently in maintenace only, active development has ceased.](https://github.com/dendronhq/dendron/discussions/3890)

Dendron is an **open-source, local-first, markdown-based, note-taking tool**. It's a personal knowledge management solution (PKM) built specifically for developers and integrates natively with IDEs like [VS Code](https://code.visualstudio.com/) and [VSCodium](https://vscodium.com/).

## Motivation

> "We are overwhelmed with information and we don't have the tools to properly index and filter through it. [The development of these tools, which] will give society access to and command over the inherited knowledge of the ages [should] be the first objective of our scientist" - Vannevar Bush, 1945

## Why

Most PKM tools help you create notes but slam into a wall retrieving them once your knowledge base reaches a certain size threshold. That threshold varies with the tool, but virtually everything stops working past 10k notes unless the user was extremely diligent about organizing their knowledge. Past this threshold, entropy wins and every query becomes a keyword search and scrolling through pages of results.

> Dendron's mission is to help **humans organize, find, and work with any amount of knowledge**.

It not only helps you create notes but also retrieve them - retrieval works as well with ten notes as it does with ten thousand.

## How

Dendron builds on top of the past five decades of programming languages and developer tooling. We apply the key lessons from software to the management of general knowledge.
We make managing general knowledge like managing code and your PKM like an IDE.

## Design Principles

### Developer Centric

Dendron aims to create a world class developer experience for managing knowledge.

Our goal is to provide a tool with the efficiency of Vim, the extensibility of Emacs, and the approachability of VS Code.

What this means:

- dendron features are text centric and composables
- dendron provides the lowest friction interface for working with your knowledge base
- dendron optimizes for efficiency, speed, and keyboard focused ux
- dendron comes with sane defaults and the ability to customize to your liking
- dendron can be extended along any dimension

### Gradual Structure

Dendron extends markdown with structural primitives to make it easier to manage at scale and tooling on top to work with this structure.

Different knowledge bases require different levels of structure - a PKM used for keeping daily journals is different than a company wide knowledge base used by thousands of developers.

Dendron works with any level of structure, meaning you can take free form notes when starting out and gradually layer on more structure as your knowledge base grows more.

### Flexible and Consistent

Dendron is both flexible and consistent. It provides a consistent structure for all your notes and gives you the flexibility to change that structure.

In Dendron, you can refactor notes and Dendron will make sure that your PKM is consistent throughout. This means that you have the best of both worlds: a basic structure for the organization but the flexibility to change it.

## Features

Dendron has hundreds of features. The following is a list of highlights.

### It's just Plaintext

- manage using git
- use git blame to see individual edits
- edit in anything that works on text files (eg. Vim)

### Markdown and More

- create diagrams using mermaid
- write math using katex
- embed notes (and parts of notes) in multiple places using note references

### Lookup

- one unified way to find and create notes
- quickly traverse and create new hierarchies

### Schema

- ensure consistency for your knowledge base
- get autocomplete hints when creating new notes
- automatically apply common templates to notes on creation

### Navigation

- explore relationships using backlinks
- navigate to notes, headers and arbitrary blocks
- visualize your knowledge base using the graph view

### Refactor

- restructure your knowledge base without breaking links
- rename a single note or refactor using arbitrary regex
- rename and move individual sections within notes

### Vaults

- mix and match knowledge using vaults, a git backed folder for your notes
- use vaults to separate concerns, like personal notes and work notes
- publish vaults on git to collaborate and share knowledge with others

### Publish

- export your knowledge base as a static (nextjs) site
- lookup locally and share globally with generated links
- manage what you publish using fine grained permissions on a per vault, per hierarchy and per note basis

## Use Cases

- personal knowledge management (PKM)
- documentation
- meeting notes
- tasks and todos
- blogging
- customer relationship management

## Getting Started

Interested in trying out Dendron? Jump right in with the [Getting Started Guide](https://wiki.dendron.so/notes/678c77d9-ef2c-4537-97b5-64556d6337f1/)!

## Language Server

The CLI can run as a stdio language server for Markdown note navigation. Start it with `dendron lsp` from a Dendron workspace, or pass `--wsRoot <path>`; LSP clients should launch the command with the workspace folder as their root. It provides wiki-link definitions, references, hover information, note completion, note and heading renaming, frontmatter diagnostics and quick fixes, Markdown-link wrapping, header-reference copying, and note extraction or creation from unresolved wiki links. Note creation and extraction are offered when the client supports `CreateFile` workspace edits; extraction derives the new note name from the selected text and uses the source note's vault.

### Neovim

The included Neovim plugin uses Neovim's built-in LSP client and requires Neovim 0.12 or newer. Install this repository with your plugin manager and call:

```lua
require("dendron").setup()
```

By default, `setup()` builds the CLI if needed and enables the LSP. Either step can be skipped:

```lua
require("dendron").setup({
  ensure_cli = false,
  enable_lsp = false,
})
```

For lazy.nvim, configure it like this:

```lua
{
  "crwebb85/dendron.nvim",
  config = function()
    require("dendron").setup()
  end,
}
```

When the bundled CLI has not been built, `setup()` builds it with the repository's npm workspace script. Node.js, npm, and the repository dependencies must be installed; run `npm install` from the plugin directory if needed. The server starts for Markdown files beneath a workspace containing `dendron.yml`.

To create a workspace in Neovim, run `:DendronInitializeWorkspace`; an optional directory argument selects a different location. The equivalent CLI command is `dendron workspace create --wsRoot <path>`. Both create a `dendron.yml`, `dendron.code-workspace`, a default `vault` with its root note and schema, and Dendron snippets. Existing workspace config files are not overwritten.

To customize the LSP configuration, add `after/lsp/dendron.lua` to your Neovim config directory. It is merged over the plugin's defaults:

```lua
return {
  cmd = { "dendron", "lsp" },
  root_markers = { "dendron.yml", ".git" },
}
```

With the Dendron LSP attached to a Markdown buffer, use `:DendronNoteGet <id>` to display a note, `:DendronNoteFind [fname] [vault]` to list matching notes, and `:DendronWorkspaceInfo` to show the engine version. Note find accepts an exact filename and an optional vault name.

The note workflows are also available as `:DendronLookupNote [query]`, `:DendronCreateNote [name] [vault]`, `:DendronCreateDailyJournalNote [name] [vault]`, `:DendronCreateScratchNote [name] [vault]`, `:DendronCreateMeetingNote [name] [vault]`, and `:DendronCreateTaskNote [name] [vault]`. Lookup opens a selectable list of matches; creation commands prompt for names when needed, use workspace configuration for generated names, and open the new note. Note-name completion follows schema and existing-note hierarchies, fuzzy-matching only the current level; vault names are also completable. Note creation uses the running language server's engine and applies matching schema/template defaults.

### Neovim plugin tests

The Neovim plugin tests use [mini.test](https://github.com/echasnovski/mini.nvim), installed at a pinned commit with `vim.pack` in an isolated `dendron-tests` Neovim app. Running them requires Neovim 0.12 or newer and Git. The workspace initialization test runs the bundled CLI; if it is not built, Node.js, npm, and the repository dependencies are also required. Run from the repository root:

```sh
make test-nvim
```

## License

Dendron is distributed under the Apache License, Version 2.0.

See [LICENSE](https://github.com/crwebb85/dendron.nvim/blob/main/LICENSE.md) and [NOTICE](https://github.com/crwebb85/dendron.nvim/dendron/blob/main/NOTICE.md) for more information.
