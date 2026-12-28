#!/bin/bash
set -eu
abi=${1:-arm64-v8a}
args=()
if [[ "$abi" != host ]];then args+=("-DCMAKE_TOOLCHAIN_FILE=$NDK/build/cmake/android.toolchain.cmake" "-DANDROID_ABI=$abi" -DANDROID_PLATFORM=android-29 -DANDROID_STL=c++_static -DANDROID_SUPPORT_FLEXIBLE_PAGE_SIZES=ON);fi
cmake -G Ninja -B out/$abi -S native -DCMAKE_BUILD_TYPE=Release "${args[@]}"
cmake --build out/$abi --target ${2:-lohit} -j4
