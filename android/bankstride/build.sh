#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
sdk="${ANDROID_HOME:?Set ANDROID_HOME to your SDK path}"
tools="$sdk/build-tools/35.0.0"
android="$sdk/platforms/android-35/android.jar"
out="$PWD/build"
mkdir -p "$out"/{classes,dex}
src=app/src/main
"$tools/aapt2" compile --dir "$src/res" -o "$out/res.zip"
"$tools/aapt2" link -o "$out/base.apk" -I "$android" -A "$src/assets" --manifest "$src/AndroidManifest.xml" "$out/res.zip"
javac -encoding UTF-8 --release 8 -classpath "$android" -d "$out/classes" "$src"/java/in/lohit/bankstride/*.java
"$tools/d8" --min-api 26 --lib "$android" --output "$out/dex" "$out"/classes/in/lohit/bankstride/*.class
(cd "$out/dex" && zip -q ../base.apk classes.dex)
"$tools/zipalign" -p -f 4 "$out/base.apk" "$out/align.apk"
if [ ! -f "$out/test.p12" ]; then
  keytool -genkeypair -alias prototype -keystore "$out/test.p12" -storetype PKCS12 -dname "CN=Bankstride Prototype,O=Bankstride,C=IN" -keyalg RSA -keysize 2048 -validity 7300 -storepass android -keypass android
fi
"$tools/apksigner" sign --ks "$out/test.p12" --ks-pass pass:android --out "$out/Bankstride.apk" "$out/align.apk"
"$tools/apksigner" verify --verbose "$out/Bankstride.apk"
"$tools/aapt" dump badging "$out/Bankstride.apk" | sed -n "1,10p"

