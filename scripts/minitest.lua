if not vim.pack or type(vim.pack.add) ~= "function" then
  error("The mini.test runner requires Neovim with vim.pack.add (Neovim 0.12 or newer).")
end

vim.pack.add({
  {
    src = "https://github.com/echasnovski/mini.nvim",
    version = "017e1379c5a2670f4556de5354c2b8598976cb5e",
  },
})

vim.opt.rtp:prepend(vim.fn.getcwd())

local MiniTest = require("mini.test")

MiniTest.setup({
  execute = {
    reporter = MiniTest.gen_reporter.stdout(),
  },
})

MiniTest.run({})
