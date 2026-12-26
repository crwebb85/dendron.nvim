local MiniTest = require("mini.test")

vim.opt.rtp:prepend(vim.fn.getcwd())

MiniTest.setup({
  execute = {
    reporter = MiniTest.gen_reporter.stdout(),
  },
})

MiniTest.run()
