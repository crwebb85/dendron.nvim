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

return {
  cmd = { "node", cli_path, "lsp" },
  filetypes = { "markdown" },
  root_markers = { "dendron.yml" },
}
