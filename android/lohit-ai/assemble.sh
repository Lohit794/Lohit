#!/bin/bash
set -eu
cd "$(dirname "$0")"
: "${ANDROID_HOME:?Set ANDROID_HOME}" "${JAVA_HOME:?Set JAVA_HOME}" "${STORE:?Set STORE}" "${KS_PASS:?Set KS_PASS}"
export ANDROID_JAR="$ANDROID_HOME/platforms/android-36/android.jar"
export BT="$ANDROID_HOME/build-tools/36.0.0"
export NDK="$ANDROID_HOME/ndk/28.2.13676358"
export LLAMA_DIR="$PWD/out/llama.cpp-b6580"
export MODEL="$PWD/out/qwen.gguf"
mkdir -p out
if ! [ -d "$LLAMA_DIR" ];then
 curl -fLsS --retry 3 https://codeload.github.com/ggml-org/llama.cpp/tar.gz/refs/tags/b6580 -o out/llama.tar.gz
 echo '5ec98c8184015800e956bc573a469f4a4567fa875c54880d4e7af1d5109fa854  out/llama.tar.gz'|sha256sum -c -
 tar -xzf out/llama.tar.gz -C out/
fi
if ! [ -f "$MODEL" ];then
 curl -fLsS --retry 3 https://huggingface.co/unsloth/Qwen3-0.6B-GGUF/resolve/50968a4468ef4233ed78cd7c3de230dd1d61a56b/Qwen3-0.6B-Q4_K_M.gguf -o "$MODEL"
fi
chmod +x native.sh
exec bash build.sh
