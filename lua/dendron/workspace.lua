---@class DendronUserCommandArgs
---@field args string

local M = {}

---@param command_opts DendronUserCommandArgs
---@return nil
function M.initialize(command_opts)
  local workspace_root = command_opts.args
  if workspace_root == "" then
    workspace_root = vim.fn.getcwd()
  else
    workspace_root = vim.fn.fnamemodify(workspace_root, ":p")
  end

  local cli_path = require("dendron").ensure_cli()
  local result = vim
    .system({
      "node",
      cli_path,
      "workspace",
      "create",
      "--wsRoot",
      workspace_root,
    }, { cwd = vim.fn.getcwd(), text = true })
    :wait()

  if result.code ~= 0 then
    local output = table.concat({ result.stdout or "", result.stderr or "" }, "\n")
    vim.notify(
      ("Failed to initialize the Dendron workspace (exit %d).\n%s"):format(
        result.code,
        output
      ),
      vim.log.levels.ERROR
    )
    return
  end
  vim.notify("Initialized Dendron workspace at " .. workspace_root, vim.log.levels.INFO)
end

return M
