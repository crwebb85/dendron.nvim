.PHONY: test-nvim

test-nvim:
	NVIM_APPNAME=dendron-tests nvim --headless -u ./scripts/minitest.lua

clean:
	echo "Cleaning project"
	./bootstrap/scripts/cleanup.sh

install:
	echo "Installing npm dependencies..."
	npm run setup

lint:
	echo "Linting"
	npm run lint

watch:
	echo "Watching for changes..."
	npm run watch --workspaces --if-present --scope @dendronhq/common-all --scope @dendronhq/unified --scope @dendronhq/common-server --scope @dendronhq/dendron-viz --scope @dendronhq/engine-server --scope @dendronhq/plugin-core --scope @dendronhq/dendron-cli --scope @dendronhq/pods-core --scope @dendronhq/api-server --scope @dendronhq/common-test-utils --scope @dendronhq/engine-test-utils --scope @dendronhq/bootstrap

cleanBuild:
	echo "Clean building..."
	make clean
	make install
	make setup-nextjs-public-assets

db-gen:
	cd packages/engine-server && npx prisma generate

publish-local:
	npm publish --workspaces --ignore-scripts --registry http://localhost:4873/

build-plugin:
	npm install --no-package-lock
	npm run build:prod
	vsce package

docs-build:
	npx typedoc --plugin typedoc-plugin-markdown --out docs/generated-api-docs --entryPointStrategy packages "packages/{common-all,common-server}"

setup-nextjs-test:
	cd test-workspace && npx dendron exportPod --podId dendron.nextjs --config "dest=../packages/nextjs-template/"

# Placeholder: this used to be a dendron cli dev command I removed. 
# Not planning to get this to work but don't want to lose this information yet
# install-plugin-locally:
# 	cd pluginroot && code-insiders --install-extension "dendron-${version}.vsix" --force
# 	cd pluginroot && codium --install-extension "dendron-${version}.vsix" --force
