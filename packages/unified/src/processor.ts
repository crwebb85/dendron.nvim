import type { Node } from "unist";
import type { VFile } from "vfile";

export type DendronProcessedFile = VFile & {
  contents: VFile["value"];
};

export type DendronTransformer = (
  tree: Node,
  file: unknown,
) => Node | void | Promise<Node | void>;

export const initializeLegacyVFile = function (
  this: DendronProcessor,
): DendronTransformer {
  const stringify = this.stringify;
  this.stringify = (tree: Node, file: unknown) => {
    const result = stringify.call(this, tree, file);
    hideModernVFileValue(file);
    return result;
  };
  const process = this.process;
  this.process = (...args: unknown[]) => {
    const result = process.apply(this, args);
    if (result && typeof result.then === "function") {
      return result.then((file: unknown) => {
        hideModernVFileValue(file);
        return file;
      });
    }
    return result;
  };
  const processSync = this.processSync;
  this.processSync = (...args: unknown[]) => {
    const file = processSync.apply(this, args);
    hideModernVFileValue(file);
    return file;
  };

  return (_tree, file) => {
    if (!file || typeof file !== "object" || "contents" in file) {
      return;
    }

    const vfile = file as VFile & { contents?: VFile["value"] };
    hideModernVFileValue(vfile);
    Object.defineProperty(vfile, "contents", {
      configurable: true,
      enumerable: true,
      get: () => vfile.value,
      set: (value: VFile["value"]) => {
        vfile.value = value;
      },
    });
  };
};

export function hideModernVFileValue(file: unknown): void {
  if (!file || typeof file !== "object") {
    return;
  }
  const valueDescriptor = Object.getOwnPropertyDescriptor(file, "value");
  if (valueDescriptor?.enumerable) {
    Object.defineProperty(file, "value", {
      ...valueDescriptor,
      enumerable: false,
    });
  }
}

export type DendronPlugin<Settings extends unknown[] = never[]> = (
  this: DendronProcessor,
  ...settings: Settings
) => void | DendronTransformer;

export type DendronProcessor = any;
