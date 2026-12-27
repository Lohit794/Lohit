#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p build
"${CXX:-g++}" -std=c++17 -DBREAKTIDE_LOGIC_ONLY -O2 -Isrc tools/tests.cpp -pthread -o build/test-logic
build/test-logic
