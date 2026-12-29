import { env } from "./env/server.js";

// throws if validation fails
import "./utils/validation.js";
import withBundleAnalyzerFactory from "@next/bundle-analyzer";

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

const config =
  !isProd && process.env.ANALYZE
    ? withBundleAnalyzerFactory({
        enabled: process.env.ANALYZE === "true",
      })(payload)
    : payload;

export default config;
