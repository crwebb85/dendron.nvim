export { URI } from "vscode-uri";
export * from "./cache/index.js";
export * from "./compat.js";
export * from "./dateFormatUtil.js";
export * from "./orderedMatchter.js";
export * from "./regex.js";
export * from "./responseUtil.js";
export * from "./stringUtil.js";
export * from "./treeUtil.js";

/**
 * Defaultdict from Python
 */
export class DefaultMap<K = string, V = any> extends Map<K, V> {
  private defaultMethod: () => V;

  get(key: K): V {
    if (!this.has(key)) {
      this.set(key, this.defaultMethod());
    }
    return super.get(key) as V;
  }
  constructor(defaultMethod: () => V) {
    super();
    this.defaultMethod = defaultMethod;
  }
}
