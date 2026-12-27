#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
tmp_dir=$(mktemp -d)
trap 'rm -rf "$tmp_dir"' EXIT
if command -v javac >/dev/null 2>&1
then
  javac -encoding UTF-8 -d "$tmp_dir" app/src/main/java/dev/freefall/mobile/quick/AppNames.java tests/QuickChecks.java
else
  java -m jdk.compiler/com.sun.tools.javac.Main -encoding UTF-8 -d "$tmp_dir" app/src/main/java/dev/freefall/mobile/quick/AppNames.java tests/QuickChecks.java
fi
java -cp "$tmp_dir" QuickChecks
