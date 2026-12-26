#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p build
out=$(mktemp -d build/classes-XXXXXXXX)
javac --release 17 -encoding UTF-8 -d "$out" src/ecnu/game/*.java src/ecnu/net/*.java
jar --create --file build/ECNU.jar --main-class ecnu.net.Server -C "$out" . web
javac --release 17 -encoding UTF-8 -cp build/ECNU.jar -d "$out" tests/Checks.java
java -cp "$out:build/ECNU.jar" ecnu.net.Checks

run_optional_test() {
  file=$1
  cls=$2
  if [ -f "tests/$file.java" ]; then
    javac --release 17 -encoding UTF-8 -cp build/ECNU.jar -d "$out" "tests/$file.java"
    java -ea -cp "$out:build/ECNU.jar" "$cls"
  else
    echo "Skipped $cls - tests/$file.java not found"
  fi
}
run_optional_test GameChecks ecnu.game.GameChecks
run_optional_test RoomChecks ecnu.net.RoomChecks
run_optional_test ReportChecks ecnu.game.ReportChecks

echo 'Passed. Run java -jar build/ECNU.jar'
