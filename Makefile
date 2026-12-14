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
	dendron dev prep_plugin && rm package.json
	env FAST=1 LOG_LEVEL=info dendron dev package_plugin

docs-build:
	npx typedoc --plugin typedoc-plugin-markdown --out docs/generated-api-docs --entryPointStrategy packages "packages/{common-all,common-server}"

setup-nextjs-test:
	cd test-workspace && npx dendron exportPod --podId dendron.nextjs --config "dest=../packages/nextjs-template/"
