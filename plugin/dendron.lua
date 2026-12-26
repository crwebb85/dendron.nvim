vim.api.nvim_create_user_command(
  "DendronInitializeWorkspace",
  require("dendron.workspace").initialize,
  {
    nargs = "?",
    complete = "dir",
    desc = "Initialize a Dendron workspace in a directory",
    force = true,
  }
)
