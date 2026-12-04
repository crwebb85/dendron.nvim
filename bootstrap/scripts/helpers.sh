#!/usr/bin/env bash

# Used locally with `source ./bootstrap/scripts/helpers.sh`

function cdvs() {
    version=`cat package.json | jq ".version" -r`
    pushd ~/.vscode-insiders/extensions/dendron.dendron-$version
}

function setRegLocal() {
    npm config set registry http://localhost:4873/
}

function setRegRemote() {
    npm config set registry https://registry.npmjs.org/
}

function pweb() {
    sed  -ibak 's/out\/extension/dist\/extension/' package.json
}
