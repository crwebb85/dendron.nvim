local M = {}

---@class DendronLspCommandOpts
---@field args string
---@field fargs string[]

local COMMANDS = {
  note_get = "dendron.note.get",
  note_find = "dendron.note.find",
  note_lookup = "dendron.note.lookup",
  note_completion = "dendron.note.complete",
  note_create_preview = "dendron.note.createPreview",
  note_create = "dendron.note.create",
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
    on_result(result, client)
  end, vim.api.nvim_get_current_buf())
  if not sent then
    vim.notify(
      "Unable to send command to the Dendron language server.",
      vim.log.levels.ERROR
    )
  end
end

---@param kind string
---@param prefix string
---@return string[]
local function request_completion(kind, prefix)
  local client = get_client()
  if not client then
    return {}
  end
  local bufnr = vim.api.nvim_get_current_buf()
  local response, request_err = client:request_sync(
    "workspace/executeCommand",
    {
      command = COMMANDS.note_completion,
      arguments = { { kind = kind, prefix = prefix } },
    },
    3000,
    bufnr
  )
  if not response then
    vim.notify(
      "Dendron completion failed: " .. tostring(request_err),
      vim.log.levels.ERROR
    )
    return {}
  end
  if response.err then
    local message = type(response.err) == "table" and response.err.message
      or response.err
    vim.notify(
      "Dendron completion failed: " .. tostring(message),
      vim.log.levels.ERROR
    )
    return {}
  end
  return response.result or {}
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

---@param uri string
---@param client table
---@return nil
local function open_note(uri, client)
  vim.api.nvim_cmd({ cmd = "edit", args = { vim.uri_to_fname(uri) } }, {})
  local bufnr = vim.api.nvim_get_current_buf()
  if #vim.lsp.get_clients({ bufnr = bufnr, id = client.id }) == 0 then
    vim.lsp.buf_attach_client(bufnr, client.id)
  end
end

---@param command_opts DendronLspCommandOpts
---@return nil
local function note_lookup(command_opts)
  local function lookup(query)
    execute(COMMANDS.note_lookup, { query }, function(notes, client)
      if #notes == 0 then
        vim.notify("No matching Dendron notes.", vim.log.levels.INFO)
        return
      end
      vim.ui.select(notes, {
        prompt = "Dendron notes",
        format_item = function(note)
          return ("%s - %s [%s]"):format(note.fname, note.title, note.vault)
        end,
      }, function(note)
        if note then
          open_note(note.uri, client)
        end
      end)
    end)
  end

  if command_opts.args ~= "" then
    lookup(command_opts.args)
    return
  end
  vim.ui.input({ prompt = "Lookup Dendron note: " }, function(query)
    if query ~= nil then
      lookup(query)
    end
  end)
end

---@param arg_lead string
---@param command_line string
---@return string[]
local function note_name_complete(arg_lead, command_line)
  local arguments = command_line:match("^%s*:%S+%s*(.*)$")
    or command_line:match("^%s*%S+%s*(.*)$")
    or ""
  local before_current = arguments:sub(
    1,
    math.max(0, #arguments - #arg_lead)
  )
  local prior_arguments = 0
  for _ in before_current:gmatch("%S+") do
    prior_arguments = prior_arguments + 1
  end
  local kind = prior_arguments > 0 and "vault" or "name"
  return request_completion(kind, arg_lead)
end

---@param kind string
---@param command_opts DendronLspCommandOpts
---@return nil
local function create_note(kind, command_opts)
  local uri = vim.uri_from_bufnr(vim.api.nvim_get_current_buf())
  local requested_name = command_opts.fargs[1] or ""
  local vault_name = command_opts.fargs[2]
  local function request_preview()
    execute(COMMANDS.note_create_preview, {
      { kind = kind, uri = uri },
    }, function(preview)
      local function create(fname)
        execute(COMMANDS.note_create, {
          { kind = kind, fname = fname, uri = uri, vault = vault_name },
        }, function(note, client)
          open_note(note.uri, client)
        end)
      end

      if requested_name ~= "" then
        create(requested_name)
      elseif kind == "journal" then
        create(preview.fname)
      elseif kind == "note" then
        vim.ui.input({ prompt = "New Dendron note name: " }, function(fname)
          if fname and fname ~= "" then
            create(fname)
          end
        end)
      else
        vim.ui.input({
          prompt = "New Dendron note name: ",
          default = preview.fname,
        }, function(fname)
          if fname == nil then
            return
          end
          create(fname ~= "" and fname or preview.fname)
        end)
      end
    end)
  end

  request_preview()
end

---@param kind string
---@return fun(command_opts: DendronLspCommandOpts): nil
function M.create_note_command(kind)
  return function(command_opts)
    create_note(kind, command_opts)
  end
end

M.note_get = note_get
M.note_find = note_find
M.workspace_info = workspace_info
M.note_lookup = note_lookup
M.note_name_complete = note_name_complete

return M
