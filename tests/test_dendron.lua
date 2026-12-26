local MiniTest = require("mini.test")
local eq = MiniTest.expect.equality
local child = MiniTest.new_child_neovim()
local plugin_root = vim.fn.getcwd()

---@return nil
local function start_child()
  child.start({ "-u", "NONE" })
  child.lua("vim.opt.rtp:prepend(" .. vim.inspect(plugin_root) .. ")")
  child.lua([[
    _G.dendron_test = {
      cli_exists = true,
      cli_checks = 0,
      build_calls = 0,
      build_result = { code = 0, stdout = "", stderr = "" },
      enabled = {},
    }

    local original_filereadable = vim.fn.filereadable
    vim.fn.filereadable = function(path)
      if path:match("dendron%-cli%.js$") then
        dendron_test.cli_checks = dendron_test.cli_checks + 1
        return dendron_test.cli_exists and 1 or 0
      end
      return original_filereadable(path)
    end

    vim.system = function(command, options)
      dendron_test.build_calls = dendron_test.build_calls + 1
      dendron_test.build_command = command
      dendron_test.build_cwd = options.cwd
      return {
        wait = function()
          if dendron_test.build_result.code == 0 then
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
