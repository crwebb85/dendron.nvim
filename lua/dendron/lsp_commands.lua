local M = {}

---@class DendronLspCommandOpts
---@field args string
---@field fargs string[]

local COMMANDS = {
  note_get = "dendron.note.get",
  note_find = "dendron.note.find",
  workspace_info = "dendron.workspace.info",
}

---@return table?
local function get_client()
  local clients = vim.lsp.get_clients({
    bufnr = vim.api.nvim_get_current_buf(),
    name = "dendron",
  })
  if #clients == 0 then
    vim.notify(
      "No Dendron language server is attached to the current buffer.",
      vim.log.levels.ERROR
    )
    return nil
  end
  return clients[1]
end

---@param command string
---@param arguments table
---@param on_result fun(result: any)
---@return nil
local function execute(command, arguments, on_result)
  local client = get_client()
  if not client then
    return
  end
  local sent = client:request("workspace/executeCommand", {
    command = command,
    arguments = arguments,
  }, function(err, result)
    if err then
      local message = type(err) == "table" and err.message or err
      vim.notify(
        "Dendron command failed: " .. tostring(message),
        vim.log.levels.ERROR
      )
      return
    end
    on_result(result)
  end, vim.api.nvim_get_current_buf())
  if not sent then
    vim.notify(
      "Unable to send command to the Dendron language server.",
      vim.log.levels.ERROR
    )
  end
end

---@param command_opts DendronLspCommandOpts
---@return nil
local function note_get(command_opts)
  execute(COMMANDS.note_get, { command_opts.args }, function(note)
    local vault = note.vault and (note.vault.name or note.vault.fsPath) or "unknown"
    local output = {
      ("Note: %s"):format(note.fname),
      ("Title: %s"):format(note.title),
      ("ID: %s"):format(note.id),
      ("Vault: %s"):format(vault),
      "",
      note.body or "",
    }
    vim.notify(table.concat(output, "\n"), vim.log.levels.INFO)
  end)
end

---@param command_opts DendronLspCommandOpts
---@return nil
local function note_find(command_opts)
  if #command_opts.fargs > 2 then
    vim.notify("Usage: DendronNoteFind [fname] [vault]", vim.log.levels.ERROR)
    return
  end
  local fname = command_opts.fargs[1]
  local vault = command_opts.fargs[2]
  execute(COMMANDS.note_find, {
    {
      fname = fname ~= "" and fname or nil,
      vault = vault,
    },
  }, function(notes)
    if #notes == 0 then
      vim.notify("No matching Dendron notes.", vim.log.levels.INFO)
      return
    end
    local output = {}
    for _, note in ipairs(notes) do
      local vault_name = note.vault and (note.vault.name or note.vault.fsPath) or "unknown"
      output[#output + 1] = ("%s - %s [%s]"):format(
        note.fname,
        note.title,
        vault_name
      )
    end
    vim.notify(table.concat(output, "\n"), vim.log.levels.INFO)
  end)
end

---@return nil
local function workspace_info()
  execute(COMMANDS.workspace_info, {}, function(info)
    vim.notify("Dendron version: " .. info.version, vim.log.levels.INFO)
  end)
end

---@return nil
function M.register()
  vim.api.nvim_create_user_command("DendronNoteGet", note_get, {
    nargs = 1,
    desc = "Get a Dendron note by ID",
    force = true,
  })
  vim.api.nvim_create_user_command("DendronNoteFind", note_find, {
    nargs = "*",
    desc = "Find Dendron notes by filename and optional vault",
    force = true,
  })
  vim.api.nvim_create_user_command("DendronWorkspaceInfo", workspace_info, {
    nargs = 0,
    desc = "Show Dendron workspace engine information",
    force = true,
  })
end

return M
