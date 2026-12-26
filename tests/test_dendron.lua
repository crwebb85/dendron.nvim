local MiniTest = require("mini.test")
local eq = MiniTest.expect.equality
local child = MiniTest.new_child_neovim()
local plugin_root = vim.fn.getcwd()
local child_running = false

---@return nil
local function start_child()
  child.start({ "-u", "NONE" })
  child_running = true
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
  if child_running then
    child.stop()
    child_running = false
  end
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

T["LSP integration"] = MiniTest.new_set()

---@return nil
local function test_language_server_features_with_demo_workspace()
  local workspace_root = vim.fn.tempname()
  local cli_path = vim.fs.joinpath(
    plugin_root,
    "packages",
    "dendron-cli",
    "lib",
    "bin",
    "dendron-cli.js"
  )

  local ok, err = pcall(function()
    child.lua([[
      vim.system = dendron_test.original_system
      dendron_test.use_real_cli = true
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
      "local result = vim.system({ 'node', "
        .. vim.inspect(cli_path)
        .. ", 'workspace', 'create', '--wsRoot', "
        .. vim.inspect(workspace_root)
        .. " }, { text = true }):wait(); dendron_test.create_exit = result.code"
    )
    eq(child.lua_get("dendron_test.create_exit"), 0)

    child.lua(
      "local root = "
        .. vim.inspect(workspace_root)
        .. [=[
      local vault = vim.fs.joinpath(root, "vault")
      vim.fn.writefile({
        "version: 1",
        "schemas:",
        "  - id: daily",
        "    parent: root",
        "    children:",
        "      - pattern: journal",
        "        children:",
        "          - pattern: \"[0-2][0-9][0-9][0-9]\"",
        "            children:",
        "              - pattern: \"[0-1][0-9]\"",
        "                children:",
        "                  - pattern: \"[0-3][0-9]\"",
      }, vim.fs.joinpath(vault, "daily.schema.yml"))
      vim.fn.writefile({
        "version: 1",
        "schemas:",
        "  - id: scratch",
        "    parent: root",
        "    children:",
        "      - pattern: template",
      }, vim.fs.joinpath(vault, "scratch.schema.yml"))
      vim.fn.writefile({
        "version: 1",
        "imports: []",
        "",
        "_anchors:",
        "  person_expansion: &person_expansion",
        "    title: Person-Title",
        "    template: templates.person",
        "",
        "schemas:",
        "  - <<: *person_expansion",
        "    id: public_persona",
        "    parent: root",
        "    children: []",
      }, vim.fs.joinpath(vault, "person.schema.yml"))
      vim.fn.writefile({
        "---",
        "id: 55555555-5555-4555-8555-555555555555",
        "title: Person Template",
        "created: 20260101000000000",
        "updated: 20260101000000000",
        "---",
        "Schema template body marker",
      }, vim.fs.joinpath(vault, "templates.person.md"))
      vim.fn.writefile({
        "---",
        "id: 11111111-1111-4111-8111-111111111111",
        "title: Source",
        "created: 20260101000000000",
        "updated: 20260101000000000",
        "---",
        "See [[target#original-header]]",
        "[[tar",
        "Visit https://example.com",
        "See [[missing-note]]",
        "Selection for extraction",
      }, vim.fs.joinpath(vault, "source.md"))
      vim.fn.writefile({
        "---",
        "id: 22222222-2222-4222-8222-222222222222",
        "title: Target",
        "created: 20260101000000000",
        "updated: 20260101000000000",
        "---",
        "# Original Header",
        "Target body",
      }, vim.fs.joinpath(vault, "target.md"))
      vim.fn.writefile({
        "---",
        "title: Broken",
        "---",
        "Body without an id",
      }, vim.fs.joinpath(vault, "broken.md"))
      vim.fn.writefile({
        "---",
        "id: 33333333-3333-4333-8333-333333333333",
        "title: Journal",
        "created: 20261226000000000",
        "updated: 20261226000000000",
        "---",
        "Journal body",
      }, vim.fs.joinpath(vault, "daily.journal.1999.12.25.md"))
      local scratch_note_dir = vim.fs.joinpath(vault, "scratch")
      vim.fn.mkdir(scratch_note_dir, "p")
      vim.fn.writefile({
        "---",
        "id: 44444444-4444-4444-8444-444444444444",
        "title: Scratch existing",
        "created: 20261226000000000",
        "updated: 20261226000000000",
        "---",
        "Scratch body",
      }, vim.fs.joinpath(scratch_note_dir, "existing.md"))
    ]=]
    )

    child.lua(
      "dendron_test.lsp_results = (function() "
        .. "local root = "
        .. vim.inspect(workspace_root)
        .. "; local cli = "
        .. vim.inspect(cli_path)
        .. [=[
      local function open_note(name)
        local buffer = vim.fn.bufadd(vim.fs.joinpath(root, "vault", name))
        vim.fn.bufload(buffer)
        vim.bo[buffer].filetype = "markdown"
        return buffer
      end
      local source_buf = open_note("source.md")
      local target_buf = open_note("target.md")
      local broken_buf = open_note("broken.md")
      local capabilities = vim.lsp.protocol.make_client_capabilities()
      capabilities.workspace.workspaceEdit.documentChanges = true
      capabilities.workspace.workspaceEdit.resourceOperations = {
        "create",
        "rename",
        "delete",
      }
      local lsp_config = vim.lsp.config.dendron
      local client_id = assert(vim.lsp.start({
        name = "dendron",
        cmd = lsp_config.cmd or { "node", cli, "lsp" },
        root_dir = root,
        capabilities = capabilities,
      }, { bufnr = source_buf }))
      vim.api.nvim_create_autocmd("VimLeavePre", {
        once = true,
        callback = function()
          vim.lsp.stop_client(client_id, true)
        end,
      })
      local ready = vim.wait(30000, function()
        local client = vim.lsp.get_client_by_id(client_id)
        return client ~= nil and client.initialized
      end, 50)
      assert(ready, "Dendron LSP did not initialize")
      local client = assert(vim.lsp.get_client_by_id(client_id))
      local execute_commands =
        client.server_capabilities.executeCommandProvider.commands
      local command_set = {}
      for _, command in ipairs(execute_commands) do command_set[command] = true end
      assert(command_set["dendron.note.get"], "Note-get command was not advertised")
      assert(command_set["dendron.note.find"], "Note-find command was not advertised")
      assert(command_set["dendron.note.complete"],
        "Note completion command was not advertised")
      assert(command_set["dendron.workspace.info"],
        "Workspace-info command was not advertised")
      assert(vim.lsp.buf_attach_client(target_buf, client_id))
      assert(vim.lsp.buf_attach_client(broken_buf, client_id))

      local source_uri = vim.uri_from_bufnr(source_buf)
      local target_uri = vim.uri_from_bufnr(target_buf)
      local function request(method, buffer, params)
        if method:match("^textDocument/") then
          params.textDocument = { uri = vim.uri_from_bufnr(buffer) }
        end
        local response, request_err = client:request_sync(method, params, 15000, buffer)
        assert(response, method .. " timed out: " .. tostring(request_err))
        assert(not response.err, method .. " failed: " .. vim.inspect(response.err))
        return response.result
      end
      local function position(line, text, needle)
        local start = assert(text:find(needle, 1, true))
        return { line = line, character = start - 1 }
      end
      local function range(line, text, needle)
        local start = assert(text:find(needle, 1, true)) - 1
        return {
          start = { line = line, character = start },
          ["end"] = { line = line, character = start + #needle },
        }
      end
      local source_lines = vim.api.nvim_buf_get_lines(source_buf, 0, -1, false)
      local target_lines = vim.api.nvim_buf_get_lines(target_buf, 0, -1, false)

      local link_position = position(6, source_lines[7], "target")
      local definition = request("textDocument/definition", source_buf, {
        position = link_position,
      })
      assert(definition and #definition == 1, "Expected one wiki-link definition")
      assert(definition[1].uri == target_uri, "Definition did not target target.md")

      local references = request("textDocument/references", source_buf, {
        position = link_position,
        context = { includeDeclaration = true },
      })
      assert(references and #references >= 1, "Expected wiki-link references")
      assert(references[1].uri == source_uri, "Reference did not include source.md")

      local hover = request("textDocument/hover", source_buf, {
        position = link_position,
      })
      assert(hover and vim.inspect(hover.contents):find("Target", 1, true),
        "Hover did not include the target title")

      local completion = request("textDocument/completion", source_buf, {
        position = { line = 7, character = #source_lines[8] },
      })
      local completion_items = completion and (completion.items or completion)
      assert(completion_items, "Expected completion items")
      local found_target = false
      for _, item in ipairs(completion_items) do
        if item.label == "target" then found_target = true end
      end
      assert(found_target, "Completion did not suggest target")

      local note_get = request("workspace/executeCommand", source_buf, {
        command = "dendron.note.get",
        arguments = { "22222222-2222-4222-8222-222222222222" },
      })
      assert(note_get.fname == "target" and note_get.title == "Target",
        "Note-get command returned the wrong note")
      local note_find = request("workspace/executeCommand", source_buf, {
        command = "dendron.note.find",
        arguments = { { fname = "target" } },
      })
      assert(#note_find == 1 and note_find[1].fname == "target",
        "Note-find command returned unexpected results")
      local workspace_info = request("workspace/executeCommand", source_buf, {
        command = "dendron.workspace.info",
        arguments = {},
      })
      assert(type(workspace_info.version) == "string",
        "Workspace-info command did not return a version")

      local function complete_names(prefix)
        return request("workspace/executeCommand", source_buf, {
          command = "dendron.note.complete",
          arguments = { { kind = "name", prefix = prefix } },
        })
      end
      local top_level_names = complete_names("")
      local daily_children = complete_names("daily.")
      local fuzzy_daily_children = complete_names("daily.jou")
      local invalid_parent_children = complete_names("dail.jou")
      local year_children = complete_names("daily.journal.199")
      local month_children = complete_names("daily.journal.1999.")
      local vault_names = request("workspace/executeCommand", source_buf, {
        command = "dendron.note.complete",
        arguments = { { kind = "vault", prefix = "va" } },
      })
      local function has_candidate(candidates, expected)
        for _, candidate in ipairs(candidates) do
          if candidate == expected then return true end
        end
        return false
      end
      assert(has_candidate(top_level_names, "daily"),
        "Top-level completion did not include a schema hierarchy")
      assert(has_candidate(top_level_names, "scratch"),
        "Top-level completion did not include another schema hierarchy")
      assert(has_candidate(top_level_names, "source"),
        "Top-level completion did not include an existing note hierarchy")
      assert(has_candidate(daily_children, "daily.journal"),
        "Second-level completion did not include the schema value")
      assert(has_candidate(fuzzy_daily_children, "daily.journal"),
        "Leaf-level completion did not fuzzy match a schema value")
      assert(#invalid_parent_children == 0,
        "Completion fuzzy-matched a previous hierarchy level")
      assert(has_candidate(year_children, "daily.journal.1999"),
        "Completion did not suggest an existing year hierarchy: "
          .. vim.inspect(year_children))
      assert(has_candidate(month_children, "daily.journal.1999.12"),
        "Completion did not suggest an existing month hierarchy")
      assert(has_candidate(vault_names, "vault"),
        "Vault completion did not include the workspace vault")

      local lookup_results = request("workspace/executeCommand", source_buf, {
        command = "dendron.note.lookup",
        arguments = { "target" },
      })
      assert(#lookup_results > 0 and lookup_results[1].fname == "target",
        "Note lookup did not return the matching note")
      local note_kinds = { "journal", "scratch", "meeting", "task" }
      local note_previews = {}
      for _, kind in ipairs(note_kinds) do
        note_previews[kind] = request("workspace/executeCommand", source_buf, {
          command = "dendron.note.createPreview",
          arguments = { { kind = kind, uri = source_uri } },
        })
        assert(type(note_previews[kind].fname) == "string"
          and note_previews[kind].fname ~= "",
          "Note creation preview did not return a filename for " .. kind)
      end
      assert(note_previews.journal.fname:match("^daily%.journal%."),
        "Journal preview did not use the configured daily domain and name")
      assert(note_previews.scratch.fname:match("^scratch%."),
        "Scratch preview did not use the configured name")
      assert(note_previews.meeting.fname:match("^meet%."),
        "Meeting preview did not use the meeting name")
      assert(note_previews.task.fname:match("^task%."),
        "Task preview did not use the configured name")

      local function create_note(kind, fname)
        return request("workspace/executeCommand", source_buf, {
          command = "dendron.note.create",
          arguments = { { kind = kind, fname = fname, uri = source_uri } },
        })
      end
      local function file_contains(uri, text)
        local contents = table.concat(vim.fn.readfile(vim.uri_to_fname(uri)), "\n")
        return contents:find(text, 1, true) ~= nil
      end
      local created_note = create_note("note", "created-by-lsp")
      local created_from_template = create_note("note", "public_persona")
      local created_scratch = create_note("scratch", "scratch-from-lsp")
      local created_meeting = create_note("meeting", "meeting-from-lsp")
      local created_task = create_note("task", "task-from-lsp")
      for _, note in ipairs({
        created_note,
        created_scratch,
        created_meeting,
        created_task,
      }) do
        assert(vim.fn.filereadable(vim.uri_to_fname(note.uri)) == 1,
          "LSP note creation did not write " .. note.fname)
      end
      assert(file_contains(created_from_template.uri, "Schema template body marker"),
          "Schema-matched note did not include its configured template")
      local existing_target = create_note("note", "target")
      assert(existing_target.uri == lookup_results[1].uri,
        "Creating an existing note did not return its existing URI")
      assert(file_contains(existing_target.uri, "Target body"),
        "Creating an existing note changed its contents")
      assert(file_contains(created_meeting.uri, "meetingNote"),
        "Meeting note did not include its trait")
      assert(file_contains(created_task.uri, "status:"),
        "Task note did not include default task properties")

      vim.api.nvim_set_current_buf(source_buf)
      local lsp_commands = require("dendron.lsp_commands")
      local command_name_completion = lsp_commands.note_name_complete(
        "daily.jou",
        ":DendronCreateNote daily.jou",
        34
      )
      local command_vault_completion = lsp_commands.note_name_complete(
        "va",
        ":DendronCreateNote daily.journal va",
        38
      )
      assert(has_candidate(command_name_completion, "daily.journal"),
        "Create-note command did not use hierarchical completion")
      assert(has_candidate(command_vault_completion, "vault"),
        "Create-note command did not complete vault names")

      local command_notifications = {}
      local original_notify = vim.notify
      vim.notify = function(message)
        command_notifications[#command_notifications + 1] = message
      end
      vim.api.nvim_cmd({
        cmd = "DendronNoteGet",
        args = { "22222222-2222-4222-8222-222222222222" },
      }, {})
      vim.api.nvim_cmd({ cmd = "DendronNoteFind", args = { "target" } }, {})
      vim.api.nvim_cmd({ cmd = "DendronWorkspaceInfo" }, {})
      local commands_completed = vim.wait(15000, function()
        return #command_notifications == 3
      end, 50)
      vim.notify = original_notify
      assert(commands_completed, "Neovim Dendron user commands did not complete")
      local function notification_contains(text)
        for _, message in ipairs(command_notifications) do
          if message:find(text, 1, true) then return true end
        end
        return false
      end
      assert(notification_contains("ID: 22222222-2222-4222-8222-222222222222"),
        "DendronNoteGet did not display the note")
      assert(notification_contains("target - Target"),
        "DendronNoteFind did not display its results")
      assert(notification_contains(workspace_info.version),
        "DendronWorkspaceInfo did not display the engine version")

      local original_select = vim.ui.select
      local original_user_notify = vim.notify
      local user_command_notifications = {}
      vim.notify = function(message)
        user_command_notifications[#user_command_notifications + 1] = message
      end
      vim.ui.select = function(items, _, on_choice)
        local target
        for _, item in ipairs(items) do
          if item.fname == "target" then target = item end
        end
        on_choice(target)
      end
      local function run_note_command(command, args, expected_name)
        vim.api.nvim_cmd({ cmd = command, args = args or {} }, {})
        local opened = vim.wait(15000, function()
          local current_name = vim.api.nvim_buf_get_name(0)
          return current_name:find(expected_name, 1, true) ~= nil
            and current_name:match("%.md$") ~= nil
        end, 50)
        assert(opened, command .. " did not open " .. expected_name
          .. "; current file: " .. vim.api.nvim_buf_get_name(0)
          .. "; notifications: " .. vim.inspect(user_command_notifications))
      end
      run_note_command("DendronLookupNote", { "target" }, "target")
      vim.api.nvim_set_current_buf(source_buf)
      run_note_command("DendronCreateNote", { "target", "vault" }, "target")
      assert(file_contains(vim.uri_from_bufnr(0), "Target body"),
        "Create-note user command did not open the existing note")
      run_note_command("DendronCreateNote", { "created-by-usercommand", "vault" },
        "created-by-usercommand")
      run_note_command("DendronCreateDailyJournalNote", {}, "daily.journal.")
      assert(file_contains(vim.uri_from_bufnr(0), "journalNote"),
        "Daily journal note did not include its trait")
      run_note_command("DendronCreateScratchNote", { "scratch-from-usercommand" },
        "scratch-from-usercommand")
      run_note_command("DendronCreateMeetingNote", { "meeting-from-usercommand" },
        "meeting-from-usercommand")
      assert(file_contains(vim.uri_from_bufnr(0), "meetingNote"),
        "Meeting command did not include its trait")
      run_note_command("DendronCreateTaskNote", { "task-from-usercommand" },
        "task-from-usercommand")
      assert(file_contains(vim.uri_from_bufnr(0), "status:"),
        "Task command did not include default task properties")
      vim.ui.select = original_select
      vim.notify = original_user_notify

      local prepared_rename = request("textDocument/prepareRename", source_buf, {
        position = link_position,
      })
      assert(prepared_rename and prepared_rename.placeholder == "target",
        "Note rename was not prepared")
      local note_rename = request("textDocument/rename", source_buf, {
        position = link_position,
        newName = "renamed-target",
      })
      local saw_note_file_rename = false
      local saw_wikilink_rename = false
      for _, change in ipairs(note_rename.documentChanges or {}) do
        if change.kind == "rename" and change.newUri:find("renamed-target.md", 1, true) then
          saw_note_file_rename = true
        elseif change.edits then
          for _, edit in ipairs(change.edits) do
            if edit.newText == "renamed-target" then
              saw_wikilink_rename = true
            end
          end
        end
      end
      assert(saw_note_file_rename, "Note rename did not include a RenameFile operation")
      assert(saw_wikilink_rename, "Note rename did not update its wiki link")

      local header_position = position(6, target_lines[7], "Original Header")
      local prepared_header_rename = request("textDocument/prepareRename", target_buf, {
        position = header_position,
      })
      assert(prepared_header_rename and prepared_header_rename.placeholder == "Original Header",
        "Heading rename was not prepared")
      local header_rename = request("textDocument/rename", target_buf, {
        position = header_position,
        newName = "Updated Header",
      })
      assert(header_rename and #(header_rename.documentChanges or {}) >= 1,
        "Heading rename did not return workspace edits")
      local saw_heading_text_update = false
      local saw_header_reference_update = false
      for _, change in ipairs(header_rename.documentChanges or {}) do
        for _, edit in ipairs(change.edits or {}) do
          if edit.newText == "Updated Header" then saw_heading_text_update = true end
          if edit.newText == "updated-header" then saw_header_reference_update = true end
        end
      end
      assert(saw_heading_text_update, "Heading rename did not update the heading")
      assert(saw_header_reference_update, "Heading rename did not update its reference")

      local function actions(buffer, line, selected_text, diagnostics)
        return request("textDocument/codeAction", buffer, {
          range = range(line, vim.api.nvim_buf_get_lines(buffer, line, line + 1, false)[1],
            selected_text),
          context = { diagnostics = diagnostics or {} },
        })
      end
      local url_actions = actions(source_buf, 8, "https://example.com")
      local saw_wrap_url = false
      for _, action in ipairs(url_actions or {}) do
        if action.title == "Wrap as Markdown Link" then
          saw_wrap_url = true
          assert(action.edit.documentChanges[1].edits[1].newText
            == "[https://example.com](https://example.com)",
            "URL wrapping returned an unexpected edit")
        end
      end
      assert(saw_wrap_url, "URL wrapping code action was not offered")

      local extraction_actions = actions(source_buf, 10, "Selection for extraction")
      local saw_extract = false
      for _, action in ipairs(extraction_actions or {}) do
        if action.title == "Extract text to new note" then
          saw_extract = true
          assert(action.edit.documentChanges[1].kind == "create",
            "Extract action did not create a note")
        end
      end
      assert(saw_extract, "Extract-to-note code action was not offered")

      local missing_actions = request("textDocument/codeAction", source_buf, {
        range = range(9, source_lines[10], "missing-note"),
        context = { diagnostics = {} },
      })
      local saw_missing_note = false
      for _, action in ipairs(missing_actions or {}) do
        if action.title == "Add missing note for wikilink declaration" then
          saw_missing_note = true
          assert(action.edit.documentChanges[1].kind == "create",
            "Missing-note action did not create a file")
        end
      end
      assert(saw_missing_note, "Missing-note code action was not offered")

      local header_actions = request("textDocument/codeAction", target_buf, {
        range = { start = header_position, ["end"] = header_position },
        context = { diagnostics = {} },
      })
      local copy_header_command
      for _, action in ipairs(header_actions or {}) do
        if action.title == "Copy Header Reference" then
          copy_header_command = action.command and action.command.command
        end
      end
      assert(copy_header_command == "dendron.copyHeaderReference",
        "Copy-header-reference code action was not offered")

      local has_frontmatter_diagnostics = vim.wait(10000, function()
        return #vim.diagnostic.get(broken_buf) > 0
      end, 50)
      assert(has_frontmatter_diagnostics, "Expected Dendron frontmatter diagnostics")
      local broken_diagnostics = vim.diagnostic.get(broken_buf)
      local quick_fixes = request("textDocument/codeAction", broken_buf, {
        range = { start = { line = 0, character = 0 }, ["end"] = { line = 3, character = 0 } },
        context = { diagnostics = broken_diagnostics },
      })
      local saw_frontmatter_fix = false
      for _, action in ipairs(quick_fixes or {}) do
        if action.title == "Fix the frontmatter" then saw_frontmatter_fix = true end
      end
      assert(saw_frontmatter_fix, "Frontmatter fix code action was not offered")

      vim.lsp.stop_client(client_id, true)
      return {
        definition = definition[1].uri,
        references = #references,
        hover = vim.inspect(hover.contents),
        completion = found_target,
        note_get = note_get.fname,
        note_find = #note_find,
        workspace_info = workspace_info.version,
        note_lookup = lookup_results[1].fname,
        top_level_completions = top_level_names,
        name_completions = fuzzy_daily_children,
        vault_completions = vault_names,
        note_creation_previews = note_previews,
        note_creation = created_note.fname,
        task_creation = created_task.fname,
        user_commands = command_notifications,
        note_rename = saw_note_file_rename,
        note_link_update = saw_wikilink_rename,
        heading_rename = true,
        wrap_url = saw_wrap_url,
        extract_note = saw_extract,
        missing_note = saw_missing_note,
        copy_header = copy_header_command,
        frontmatter_fix = saw_frontmatter_fix,
      }
    end)()
    ]=]
    )

    local results = child.lua_get("dendron_test.lsp_results")
    eq(results.definition:match("target%.md$"), "target.md")
    eq(results.completion, true)
    eq(results.note_get, "target")
    eq(results.note_find, 1)
    eq(type(results.workspace_info), "string")
    eq(results.note_lookup, "target")
    eq(results.note_creation, "created-by-lsp")
    eq(results.task_creation, "task-from-lsp")
    eq(results.note_creation_previews.journal.fname:match("^daily%.journal%."), "daily.journal.")
    eq(results.note_creation_previews.scratch.fname:match("^scratch%."), "scratch.")
    eq(results.note_creation_previews.meeting.fname:match("^meet%."), "meet.")
    eq(results.note_creation_previews.task.fname:match("^task%."), "task.")
    eq(#results.user_commands, 3)
    eq(results.note_rename, true)
    eq(results.note_link_update, true)
    eq(results.heading_rename, true)
    eq(results.wrap_url, true)
    eq(results.extract_note, true)
    eq(results.missing_note, true)
    eq(results.copy_header, "dendron.copyHeaderReference")
    eq(results.frontmatter_fix, true)
  end)

  pcall(function()
    child.lua([=[
      vim.env.HOME = dendron_test.original_home
      vim.env.USERPROFILE = dendron_test.original_userprofile
    ]=])
  end)
  stop_child()
  vim.fn.delete(workspace_root, "rf")
  if not ok then
    error(err, 0)
  end
  if vim.fn.isdirectory(workspace_root) == 1 then
    error("Failed to remove the temporary LSP demo workspace")
  end
end
T["LSP integration"]["supports navigation, refactors, and code actions"] =
  test_language_server_features_with_demo_workspace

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
