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
	./bootstrap/scripts/watch.sh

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

setup-nextjs-public-assets:
	cd packages/nextjs-template && curl -LO https://artifacts-prod-artifactb7980f61-19orqnnuurvwy.s3.us-west-2.amazonaws.com/artifacts/dendron-site.zip && unzip dendron-site.zip
	npm run copy:robotstxt --workspace @dendronhq/nextjs-template
