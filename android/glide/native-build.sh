#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
: "${OUT:=$PWD/build}"
: "${LLAMA:=$OUT/llama.cpp-b9000}"
if [[ ! -d "$LLAMA" ]]; then
 mkdir -p "$OUT"
 curl -fsSL https://codeload.github.com/ggml-org/llama.cpp/tar.gz/refs/tags/b9000 -o "$OUT/llama.tgz"
 echo "98bac6351ee3a1c6490e6c84940fdf213a39cf5f8f2100a680e646fa57a43608  $OUT/llama.tgz" | sha256sum -c -
 tar xzf "$OUT/llama.tgz" -C "$OUT"
fi
abi="${1:-arm64-v8a}"
args=()
if [[ "$abi" != "host" ]]; then
  args+=("-DCMAKE_TOOLCHAIN_FILE=$ANDROID_NDK_HOME/build/cmake/android.toolchain.cmake" "-DANDROID_ABI=$abi" "-DANDROID_PLATFORM=android-33" "-DANDROID_STL=c++_static")
fi
cmake -S native -B "$OUT/$abi" -G Ninja -DCMAKE_BUILD_TYPE=Release "-DLLAMA_SRC=$LLAMA" "${args[@]}"
cmake --build "$OUT/$abi" -j "${JOBS:-5}" --target "${2:-glide}"
if [[ "$abi" != "host" && "${2:-glide}" == "glide" ]]; then
  "$ANDROID_NDK_HOME"/toolchains/llvm/prebuilt/*/bin/llvm-strip "$OUT/$abi/libglide.so"
fi
