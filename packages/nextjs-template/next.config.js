const { env } = require("./env/server.js");

// throws if validation fails
require("./utils/validation.js");

const { NEXT_PUBLIC_ASSET_PREFIX, BUILD_DIR, DATA_DIR, PUBLIC_DIR } = env;
const isProd = process.env.NODE_ENV !== "development";

/** @type {import('next').NextConfig} */
const payload = {
  reactStrictMode: true,
  trailingSlash: true,
  basePath:
    isProd && NEXT_PUBLIC_ASSET_PREFIX ? NEXT_PUBLIC_ASSET_PREFIX : undefined,
  assetPrefix:
    isProd && NEXT_PUBLIC_ASSET_PREFIX ? NEXT_PUBLIC_ASSET_PREFIX : undefined,
  env: {
    DATA_DIR,
    PUBLIC_DIR,
  },
  distDir: BUILD_DIR || ".next",
  transpilePackages: ["@dendronhq/common-all", "@dendronhq/common-frontend"],
  bundlePagesRouterDependencies: true,
};

if (!isProd && process.env.ANALYZE) {
  const withBundleAnalyzer = require("@next/bundle-analyzer")({
    enabled: process.env.ANALYZE === "true",
  });
  module.exports = withBundleAnalyzer(payload);
} else {
  module.exports = payload;
}
