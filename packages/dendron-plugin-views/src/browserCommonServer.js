"use strict";

const write = (method, args) => {
  if (typeof console[method] === "function") {
    console[method](...args);
  }
};

const createLogger = (context) => ({
  debug: (...args) => write("debug", [context, ...args]),
  error: (...args) => write("error", [context, ...args]),
  info: (...args) => write("info", [context, ...args]),
  log: (...args) => write("log", [context, ...args]),
  warn: (...args) => write("warn", [context, ...args]),
});

module.exports = { createLogger };
