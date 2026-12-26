local config_path = debug.getinfo(1, "S").source:sub(2)
local plugin_root = vim.fn.fnamemodify(config_path, ":p:h:h")
local cli_path = vim.fs.joinpath(
  plugin_root,
  "packages",
  "dendron-cli",
  "lib",
  "bin",
  "dendron-cli.js"
)

local commands = require("dendron.lsp_commands")

vim.api.nvim_create_user_command("DendronNoteGet", commands.note_get, {
  nargs = 1,
  desc = "Get a Dendron note by ID",
  force = true,
})
vim.api.nvim_create_user_command("DendronNoteFind", commands.note_find, {
  nargs = "*",
  desc = "Find Dendron notes by filename and optional vault",
  force = true,
})
vim.api.nvim_create_user_command("DendronWorkspaceInfo", commands.workspace_info, {
  nargs = 0,
  desc = "Show Dendron workspace engine information",
  force = true,
})
vim.api.nvim_create_user_command("DendronLookupNote", commands.note_lookup, {
  nargs = "?",
  desc = "Find and open a Dendron note",
  force = true,
})
vim.api.nvim_create_user_command(
  "DendronCreateNote",
  commands.create_note_command("note"),
  {
    nargs = "*",
    complete = commands.note_name_complete,
    desc = "Create and open a Dendron note",
    force = true,
  }
)
vim.api.nvim_create_user_command(
  "DendronCreateDailyJournalNote",
  commands.create_note_command("journal"),
  {
    nargs = "*",
    complete = commands.note_name_complete,
    desc = "Create and open today's Dendron journal note",
    force = true,
  }
)
vim.api.nvim_create_user_command(
  "DendronCreateScratchNote",
  commands.create_note_command("scratch"),
  {
    nargs = "*",
    complete = commands.note_name_complete,
    desc = "Create and open a Dendron scratch note",
    force = true,
  }
)
vim.api.nvim_create_user_command(
  "DendronCreateMeetingNote",
  commands.create_note_command("meeting"),
  {
    nargs = "*",
    complete = commands.note_name_complete,
    desc = "Create and open a Dendron meeting note",
    force = true,
  }
)
vim.api.nvim_create_user_command(
  "DendronCreateTaskNote",
  commands.create_note_command("task"),
  {
    nargs = "*",
    complete = commands.note_name_complete,
    desc = "Create and open a Dendron task note",
    force = true,
  }
)

return {
  cmd = { "node", cli_path, "lsp" },
  filetypes = { "markdown" },
  root_markers = { "dendron.yml" },
}
