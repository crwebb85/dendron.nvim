import { DendronError } from "@dendronhq/common-all";
import fs from "fs-extra";
import _ from "lodash";
import path from "path";

export enum SemverVersion {
  MAJOR = "major",
  MINOR = "minor",
  PATCH = "patch",
  PRERELEASE = "prerelease",
}

export enum PublishEndpoint {
  LOCAL = "local",
  REMOTE = "remote",
}

export enum ExtensionType {
  DENDRON = "dendron",
  NIGHTLY = "nightly",
}

export class BuildUtils {
  static getNpmRoot() {
    let current = process.cwd();
    for (let depth = 0; depth <= 4; depth += 1) {
      const packageJsonPath = path.join(current, "package.json");
      if (fs.existsSync(packageJsonPath)) {
        const packageJson = fs.readJSONSync(packageJsonPath);
        if (Array.isArray(packageJson.workspaces)) {
          return current;
        }
      }

      const parent = path.dirname(current);
      if (parent === current) {
        break;
      }
      current = parent;
    }
    throw new DendronError({
      message: `no npm project root found from ${process.cwd()}`,
    });
  }

  static getPluginRootPath() {
    return path.join(this.getNpmRoot(), "packages", "plugin-core");
  }

  /**
   * Migrate assets from next-server, plugin-views, and api-server to plugin-core
   * TODO migrate this part of the build to npm commands
   * @returns
   * ^gg4woyhxe1xn
   */
  static async syncStaticAssets() {
    // all assets are stored here
    const commonAssetsRoot = path.join(
      this.getNpmRoot(),
      "packages",
      "common-assets",
    );

    const commonAssetsBuildRoot = path.join(commonAssetsRoot, "build");
    const commonAssetsStylesRoot = path.join(commonAssetsRoot, "styles");

    // destination for assets
    const pluginAssetPath = path.join(this.getPluginRootPath(), "assets");
    const pluginStaticPath = path.join(pluginAssetPath, "static");
    const pluginViewsRoot = path.join(
      this.getNpmRoot(),
      "packages",
      "dendron-plugin-views",
    );

    fs.ensureDirSync(pluginStaticPath);
    fs.emptyDirSync(pluginStaticPath);

    // copy over common assets
    fs.copySync(path.join(commonAssetsRoot, "assets", "css"), pluginStaticPath);

    // copy over katex fonts
    const katexFontsPath = path.join(
      commonAssetsBuildRoot,
      "assets",
      "css",
      "fonts",
    );
    fs.copySync(
      katexFontsPath,
      path.join(pluginStaticPath, "css", "themes", "fonts"),
    );

    fs.copySync(
      path.join(commonAssetsRoot, "assets", "js"),
      path.join(pluginStaticPath, "js"),
    );

    // copy assets from plugin view
    fs.copySync(
      path.join(pluginViewsRoot, "build", "static", "css"),
      path.join(pluginStaticPath, "css"),
    );
    fs.copySync(
      path.join(pluginViewsRoot, "build", "static", "js"),
      path.join(pluginStaticPath, "js"),
    );
    fs.copySync(
      path.join(commonAssetsStylesRoot, "scss"),
      path.join(pluginViewsRoot, "src", "styles", "scss"),
    );
    return { staticPath: pluginStaticPath };
  }

  // ^gxyyk2p87a5z
  // TODO migrate this part of the build to npm commands
  static async syncStaticAssetsToNextjsTemplate() {
    // all assets are stored here
    const commonAssetsRoot = path.join(
      this.getNpmRoot(),
      "packages",
      "common-assets",
    );

    // destination for assets
    const templatePath = path.join(
      this.getNpmRoot(),
      "packages",
      "nextjs-template",
    );

    const templatePublicPath = path.join(templatePath, "public");
    const templateAssetPath = path.join(templatePublicPath, "assets-dendron");

    // copy files
    fs.ensureDirSync(templateAssetPath);
    fs.emptyDirSync(templateAssetPath);
    fs.copySync(
      path.join(commonAssetsRoot, "build", "assets"),
      templateAssetPath,
    );
    fs.copySync(
      path.join(commonAssetsRoot, "build", "top"),
      templatePublicPath,
    );
    fs.copySync(
      path.join(commonAssetsRoot, "styles", "scss"),
      path.join(templatePath, "styles", "scss"),
    );
  }
}
