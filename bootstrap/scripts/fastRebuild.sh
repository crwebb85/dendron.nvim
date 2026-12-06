#!/usr/bin/env bash

echo "reset repo"
git checkout package.json
git checkout packages/plugin-core/package.json

echo "remove compiled assets"
npm run clean --workspace=@dendronhq/dendron-plugin-views --workspace=@dendronhq/plugin-core

echo "link packages..."
npm ci --include=dev --legacy-peer-deps

echo "re-building packages..." # NOTE: order matters, must run serially
npm run build --workspace=@dendronhq/dendron-plugin-views
npm run build --workspace=@dendronhq/plugin-core
