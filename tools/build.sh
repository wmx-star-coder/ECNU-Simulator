#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p build
out=$(mktemp -d build/classes-XXXXXXXX)
javac --release 17 -encoding UTF-8 -d "$out" src/ecnu/game/*.java src/ecnu/net/*.java
jar --create --file build/ECNU.jar --main-class ecnu.net.Server -C "$out" . web
javac --release 17 -encoding UTF-8 -cp build/ECNU.jar -d "$out" tests/Checks.java
java -cp "$out:build/ECNU.jar" ecnu.net.Checks
echo 'Passed. Run java -jar build/ECNU.jar'
