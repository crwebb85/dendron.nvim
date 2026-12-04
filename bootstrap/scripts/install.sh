#!/usr/bin/env bash
# Utility functions for installing workspace packages

function run() {
    cmd=$@
    echo $cmd
    eval $cmd || 0
}

function install() {
    package=$1
    scope=$2
    suffix=""
    if [[ -z $package || -z $scope ]]; then
        echo "install {package} {scope}"
        exit 0
    fi
    echo "install, args: $package $scope"
    if [ $scope ]; then
        suffix="--workspace=$scope"
    fi
    cmd="npm install $package"
    run $cmd $suffix
    cmd="npm install --save-dev @types/$package"
    run $cmd $suffix
}

install $1 $2
