#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
B="${ANDROID_HOME:?Set ANDROID_HOME}/build-tools/35.0.0"
J="$ANDROID_HOME/platforms/android-35/android.jar"
mkdir -p out/{gen,dex}
rm -rf out/classes
mkdir -p out/classes
if [[ ! -f out/resources.apk || -n "$(find res assets AndroidManifest.xml -newer out/resources.apk -print -quit)" || build.sh -nt out/resources.apk ]]; then
  "$B/aapt2" compile --dir res -o out/res.zip
  "$B/aapt2" link --java out/gen -o out/resources.apk -I "$J" -A assets -0 onnx -0 mp4 -0 m4a -0 webp --manifest AndroidManifest.xml out/res.zip
fi
if [[ "${1:-}" == "resources" ]]; then exit 0; fi
javac -source 8 -target 8 -Xlint:-options -encoding UTF-8 -bootclasspath "$B/core-lambda-stubs.jar:$J" -cp lib/onnx.jar -d out/classes $(find src out/gen -name '*.java')
jar cf out/app.jar -C out/classes .
"$B/d8" --lib "$J" --min-api 26 --output out/dex out/app.jar lib/onnx.jar
cp out/resources.apk out/unsigned.apk
(cd out/dex && zip -q ../unsigned.apk classes*.dex)
zip -q -3 out/unsigned.apk lib/arm64-v8a/*.so
"$B/zipalign" -f -P 16 4 out/unsigned.apk out/aligned.apk
umask 077
KEY_DIR="${KEY_DIR:-.sign}"
if [[ ! -e "$KEY_DIR/word.p12" ]]; then
  mkdir -p "$KEY_DIR"
  openssl rand -hex 32 > "$KEY_DIR/pass"
  keytool -genkeypair -storetype PKCS12 -keystore "$KEY_DIR/word.p12" -storepass:file "$KEY_DIR/pass" -alias word -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=Illustrated Bible Android" -noprompt
fi
"$B/apksigner" sign --ks "$KEY_DIR/word.p12" --ks-pass file:"$KEY_DIR/pass" --v4-signing-enabled false --out out/Vakyavanam.apk out/aligned.apk
"$B/apksigner" verify --verbose --print-certs out/Vakyavanam.apk
"$B/zipalign" -c -P 16 4 out/Vakyavanam.apk
"$B/aapt" dump badging out/Vakyavanam.apk | head -16 || true
