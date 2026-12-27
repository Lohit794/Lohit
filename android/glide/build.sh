#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export OUT="${OUT:-$PWD/build}"
SDK_JAR="${SDK_JAR:-$ANDROID_HOME/platforms/android-36/android.jar}"
BT="${BUILD_TOOLS:-$ANDROID_HOME/build-tools/36.0.0}"
ABIS="${ABIS:-arm64-v8a}"
MODE="${1:-full}"
mkdir -p "$OUT"
for a in $ABIS; do
  if [[ ! -f "$OUT/$a/libglide.so" || native/engine.cpp -nt "$OUT/$a/libglide.so" || native/CMakeLists.txt -nt "$OUT/$a/libglide.so" ]]; then
    ./native-build.sh "$a"
  fi
done
WORK=$(mktemp -d "$OUT/package.XXXXXXXX")
trap 'rm -rf "$WORK"' EXIT
mkdir -p "$WORK"/{classes,java,dex}
"$BT/aapt2" compile --dir res -o "$WORK/resources.zip"
"$BT/aapt2" link -o "$WORK/base.apk" -I "$SDK_JAR" --manifest AndroidManifest.xml --java "$WORK/java" -A assets "$WORK/resources.zip"
java -m jdk.compiler/com.sun.tools.javac.Main -source 17 -target 17 -encoding UTF-8 -classpath "$SDK_JAR" -d "$WORK/classes" $(find src "$WORK/java" -name '*.java')
java -m jdk.jartool/sun.tools.jar.Main cf "$WORK/classes.jar" -C "$WORK/classes" .
"$BT/d8" --release --min-api 33 --lib "$SDK_JAR" --output "$WORK/dex" "$WORK/classes.jar"
(cd "$WORK/dex" && zip -q -0 "$WORK/base.apk" classes.dex)
for a in $ABIS; do
  mkdir -p "$WORK/lib/$a"
  cp "$OUT/$a/libglide.so" "$WORK/lib/$a/"
  (cd "$WORK" && zip -q -0 base.apk "lib/$a/libglide.so")
done
if [[ "$MODE" = "full" ]]; then
  WEIGHTS="${WEIGHTS:-$OUT/qwen.gguf}"
  if [[ ! -f "$WEIGHTS" ]]; then
    curl -fLsS --retry 2 'https://huggingface.co/unsloth/Qwen3-0.6B-GGUF/resolve/main/Qwen3-0.6B-Q4_K_M.gguf' -o "$WEIGHTS"
  fi
  echo "ac2d97712095a558e31573f62f466a3f9d93990898b0ec79d7c974c1780d524a  $WEIGHTS" | sha256sum -c -
  mkdir "$WORK/assets"
  ln -s "$(realpath "$WEIGHTS")" "$WORK/assets/qwen.gguf"
  (cd "$WORK" && zip -q -0 base.apk assets/qwen.gguf)
fi
"$BT/zipalign" -P 16 -f 4 "$WORK/base.apk" "$WORK/aligned.apk"
KS="${KS:-$OUT/glide-signing.p12}"
if [[ ! -f "$KS" ]]; then
  umask 077
  openssl rand -hex 24 > "$KS.pass"
  keytool -genkeypair -storetype PKCS12 -keystore "$KS" -storepass:file "$KS.pass" -alias glide -keyalg RSA -keysize 3072 -validity 9500 -dname 'CN=Glide local build' -noprompt
fi
DEST="${DEST:-$OUT/Glide-$MODE.apk}"
"$BT/apksigner" sign --ks "$KS" --ks-pass "file:$KS.pass" --ks-key-alias glide --v4-signing-enabled false --out "$DEST" "$WORK/aligned.apk"
"$BT/apksigner" verify --verbose "$DEST"
"$BT/zipalign" -c -P 16 4 "$DEST"
"$BT/aapt" dump badging "$DEST" | grep -E '^package:|launchable-activity|native-code|^sdkVersion|^targetSdk'
ls -lh "$DEST"
