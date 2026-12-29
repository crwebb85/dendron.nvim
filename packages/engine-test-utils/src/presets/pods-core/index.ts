import JSON from "./json.js";
import MARKDOWN from "./markdown.js";

export const PODS_CORE = {
  JSON,
  MARKDOWN,
};

export const PODS_PRESETS = [{ name: "json", presets: JSON }];
