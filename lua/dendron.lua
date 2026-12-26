---@class DendronSetupOpts
---@field ensure_cli? boolean Build the CLI if its output is missing. Defaults to true.
---@field enable_lsp? boolean Enable the Dendron LSP. Defaults to true.

local M = {}

---@return string
local function get_plugin_root()
  local module_path = vim.api.nvim_get_runtime_file("lua/dendron.lua", false)[1]
  if not module_path then
    error("Unable to find the dendron.nvim plugin directory")
  end
  return vim.fn.fnamemodify(module_path, ":p:h:h")
end

---@param plugin_root string
---@return string cli_path
local function ensure_cli(plugin_root)
  local cli_path = vim.fs.joinpath(
    plugin_root,
    "packages",
    "dendron-cli",
    "lib",
    "bin",
    "dendron-cli.js"
  )
  if vim.fn.filereadable(cli_path) == 1 then
    return cli_path
  end

  vim.notify("Dendron CLI is not built; building it now.", vim.log.levels.INFO)
  local result = vim
    .system({
      "npm",
      "run",
      "build",
      "--workspace",
      "@dendronhq/dendron-cli",
    }, { cwd = plugin_root, text = true })
    :wait()

  if result.code ~= 0 then
    local output = table.concat({ result.stdout or "", result.stderr or "" }, "\n")
    error(
      ("Failed to build the Dendron CLI (exit %d). Install the repository dependencies and retry.\n%s"):format(
        result.code,
        output
      ),
      0
    )
  end
  if vim.fn.filereadable(cli_path) ~= 1 then
    error("Dendron CLI build completed but did not create " .. cli_path, 0)
  end
  return cli_path
end

---@param value integer
---@return boolean
local function is_supported_nvim_version(value)
  return value == 1
end

---@param opts? DendronSetupOpts
---@return nil
function M.setup(opts)
  if opts == nil then
    opts = {}
  end
  vim.validate("opts", opts, "table")
  vim.validate("opts.ensure_cli", opts.ensure_cli, "boolean", true)
  vim.validate("opts.enable_lsp", opts.enable_lsp, "boolean", true)
  vim.validate(
    "Neovim version",
    vim.fn.has("nvim-0.12"),
    is_supported_nvim_version,
    false,
    "requires Neovim 0.12 or newer"
  )

  if opts.ensure_cli ~= false then
    ensure_cli(get_plugin_root())
  end
  if opts.enable_lsp ~= false then
    vim.lsp.enable("dendron")
  end
end

---@return string cli_path
function M.ensure_cli()
  return ensure_cli(get_plugin_root())
end

return M
