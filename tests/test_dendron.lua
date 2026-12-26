local MiniTest = require("mini.test")
local eq = MiniTest.expect.equality
local child = MiniTest.new_child_neovim()
local plugin_root = vim.fn.getcwd()

---@return nil
local function start_child()
  child.start({ "-u", "NONE" })
  child.lua("vim.opt.rtp:prepend(" .. vim.inspect(plugin_root) .. ")")
  child.lua("vim.cmd('runtime plugin/dendron.lua')")
  child.lua([[
    _G.dendron_test = {
      cli_exists = true,
      cli_checks = 0,
      build_calls = 0,
      workspace_calls = 0,
      original_system = vim.system,
      original_filereadable = vim.fn.filereadable,
      build_result = { code = 0, stdout = "", stderr = "" },
      enabled = {},
    }

    vim.fn.filereadable = function(path)
      if path:match("dendron%-cli%.js$") then
        dendron_test.cli_checks = dendron_test.cli_checks + 1
        if dendron_test.use_real_cli then
          return dendron_test.original_filereadable(path)
        end
        return dendron_test.cli_exists and 1 or 0
      end
      return dendron_test.original_filereadable(path)
    end

    vim.system = function(command, options)
      local is_build = command[1] == "npm"
      if is_build then
        dendron_test.build_calls = dendron_test.build_calls + 1
        dendron_test.build_command = command
        dendron_test.build_cwd = options.cwd
      else
        dendron_test.workspace_calls = dendron_test.workspace_calls + 1
        dendron_test.workspace_command = command
        dendron_test.workspace_cwd = options.cwd
      end
      return {
        wait = function()
          if is_build and dendron_test.build_result.code == 0 then
            dendron_test.cli_exists = true
          end
          return dendron_test.build_result
        end,
      }
    end

    vim.lsp.enable = function(name)
      table.insert(dendron_test.enabled, name)
    end
  ]])
end

---@return nil
local function stop_child()
  child.stop()
end

local T = MiniTest.new_set({
  hooks = {
    pre_case = start_child,
    post_case = stop_child,
  },
})

T["setup"] = MiniTest.new_set()

---@return nil
local function test_setup_defaults()
  child.lua("require('dendron').setup()")

  eq(child.lua_get("dendron_test.cli_checks"), 1)
  eq(child.lua_get("dendron_test.build_calls"), 0)
  eq(child.lua_get("dendron_test.enabled"), { "dendron" })
end
T["setup"]["uses defaults"] = test_setup_defaults

---@return nil
local function test_builds_missing_cli()
  child.lua("dendron_test.cli_exists = false")
  child.lua("require('dendron').setup()")

  eq(child.lua_get("dendron_test.build_calls"), 1)
  eq(
    child.lua_get("dendron_test.build_command"),
    { "npm", "run", "build", "--workspace", "@dendronhq/dendron-cli" }
  )
  eq(vim.fs.normalize(child.lua_get("dendron_test.build_cwd")), vim.fs.normalize(plugin_root))
  eq(child.lua_get("dendron_test.cli_checks"), 2)
end
T["setup"]["builds a missing CLI"] = test_builds_missing_cli

---@return nil
local function test_reports_cli_build_failures()
  child.lua([[
    dendron_test.cli_exists = false
    dendron_test.build_result = {
      code = 1,
      stdout = "",
      stderr = "build failed",
    }
    local ok, err = pcall(require("dendron").setup, { enable_lsp = false })
    dendron_test.setup_ok = ok
    dendron_test.setup_error = err
  ]])

  eq(child.lua_get("dendron_test.setup_ok"), false)
  eq(
    child.lua_get("dendron_test.setup_error"):match("Failed to build the Dendron CLI"),
    "Failed to build the Dendron CLI"
  )
  eq(child.lua_get("dendron_test.enabled"), {})
end
T["setup"]["reports CLI build failures"] = test_reports_cli_build_failures

---@return nil
local function test_can_skip_cli_build()
  child.lua("require('dendron').setup({ ensure_cli = false })")

  eq(child.lua_get("dendron_test.cli_checks"), 0)
  eq(child.lua_get("dendron_test.build_calls"), 0)
  eq(child.lua_get("dendron_test.enabled"), { "dendron" })
end
T["setup"]["can skip CLI build"] = test_can_skip_cli_build

---@return nil
local function test_can_skip_lsp_enable()
  child.lua("require('dendron').setup({ enable_lsp = false })")

  eq(child.lua_get("dendron_test.cli_checks"), 1)
  eq(child.lua_get("dendron_test.enabled"), {})
end
T["setup"]["can skip LSP enable"] = test_can_skip_lsp_enable

---@return nil
local function test_validates_options()
  child.lua([[
    local ok_ensure, err_ensure = pcall(require("dendron").setup, {
      ensure_cli = "yes",
    })
    local ok_enable, err_enable = pcall(require("dendron").setup, {
      enable_lsp = "yes",
    })
    dendron_test.validation = {
      ok_ensure = ok_ensure,
      err_ensure = err_ensure,
      ok_enable = ok_enable,
      err_enable = err_enable,
    }
  ]])

  eq(child.lua_get("dendron_test.validation.ok_ensure"), false)
  eq(child.lua_get("dendron_test.validation.err_ensure"):match("ensure_cli"), "ensure_cli")
  eq(child.lua_get("dendron_test.validation.ok_enable"), false)
  eq(child.lua_get("dendron_test.validation.err_enable"):match("enable_lsp"), "enable_lsp")
end
T["setup"]["validates options"] = test_validates_options

T["workspace command"] = MiniTest.new_set()

---@return nil
local function test_initializes_workspace_in_given_directory()
  local workspace_root = vim.fn.tempname()
  local created_files = {
    vim.fs.joinpath(workspace_root, "dendron.yml"),
    vim.fs.joinpath(workspace_root, ".gitignore"),
    vim.fs.joinpath(workspace_root, "dendron.code-workspace"),
    vim.fs.joinpath(workspace_root, "vault", "root.md"),
    vim.fs.joinpath(workspace_root, "vault", "root.schema.yml"),
    vim.fs.joinpath(
      workspace_root,
      "vault",
      ".vscode",
      "dendron.code-snippets"
    ),
  }

  local ok, err = pcall(function()
    child.lua([[
      dendron_test.use_real_cli = true
      vim.system = dendron_test.original_system
      dendron_test.original_home = vim.env.HOME
      dendron_test.original_userprofile = vim.env.USERPROFILE
    ]])
    child.lua("require('dendron').ensure_cli()")
    child.lua(
      "vim.env.HOME = "
        .. vim.inspect(workspace_root)
        .. "; vim.env.USERPROFILE = "
        .. vim.inspect(workspace_root)
    )
    child.lua(
      "vim.api.nvim_cmd({ cmd = 'DendronInitializeWorkspace', args = { "
        .. vim.inspect(workspace_root)
        .. " } }, {})"
    )

    for _, file_path in ipairs(created_files) do
      eq(child.lua_get("vim.fn.filereadable(" .. vim.inspect(file_path) .. ")"), 1)
    end
  end)

  pcall(function()
    child.lua([[
      vim.env.HOME = dendron_test.original_home
      vim.env.USERPROFILE = dendron_test.original_userprofile
    ]])
  end)
  vim.fn.delete(workspace_root, "rf")
  if vim.fn.isdirectory(workspace_root) == 1 then
    error("Failed to remove the temporary workspace directory")
  end
  if not ok then
    error(err, 0)
  end
end
T["workspace command"]["uses the provided directory"] = test_initializes_workspace_in_given_directory

---@return nil
local function test_initializes_workspace_in_current_directory_by_default()
  child.lua("vim.api.nvim_cmd({ cmd = 'DendronInitializeWorkspace' }, {})")

  local command = child.lua_get("dendron_test.workspace_command")
  eq(vim.fs.normalize(command[6]), vim.fs.normalize(vim.fn.getcwd()))
end
T["workspace command"]["defaults to the current directory"] =
  test_initializes_workspace_in_current_directory_by_default

T["LSP config"] = MiniTest.new_set()

---@return nil
local function test_returns_default_markdown_settings()
  child.lua([[
    local config = vim.lsp.config.dendron
    dendron_test.config = {
      cmd = config.cmd,
      filetypes = config.filetypes,
      root_markers = config.root_markers,
    }
  ]])

  local config = child.lua_get("dendron_test.config")
  local expected_cli_path = vim.fs.joinpath(
    plugin_root,
    "packages",
    "dendron-cli",
    "lib",
    "bin",
    "dendron-cli.js"
  )
  eq(config.cmd[1], "node")
  eq(config.cmd[3], "lsp")
  eq(vim.fs.normalize(config.cmd[2]), vim.fs.normalize(expected_cli_path))
  eq(config.filetypes, { "markdown" })
  eq(config.root_markers, { "dendron.yml" })
end
T["LSP config"]["returns default Markdown settings"] = test_returns_default_markdown_settings

return T
