#!/bin/bash

# Remove all compiled assets

npm run clean --workspace=@dendronhq/dendron-plugin-views --workspace=@dendronhq/plugin-core --workspace=@dendronhq/nextjs-template
find packages -name "node_modules" -type d -prune -exec rm -rf '{}' +
# rm -rf node_modules
