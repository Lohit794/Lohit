#!/usr/bin/env bash
set -euo pipefail
mkdir -p build/include
if [[ -n "${ANDROID_NDK_HOME:-}" ]]; then
 for d in GLES3 GLES2 EGL KHR; do ln -sfn "$ANDROID_NDK_HOME/toolchains/llvm/prebuilt/linux-x86_64/sysroot/usr/include/$d" "build/include/$d"; done
fi
g++ -std=c++17 -O2 -g -Isrc -Ibuild/include -Wall -Wno-misleading-indentation -Wno-missing-field-initializers "$1" -o "build/check" -l:libEGL.so.1 -l:libGLESv2.so.2 -pthread "${@:2}"
