#!/bin/bash
set -eu
cd "$(dirname "$0")"
export PATH="$BT:$PATH"
echo "ac2d97712095a558e31573f62f466a3f9d93990898b0ec79d7c974c1780d524a  $MODEL" | sha256sum -c -
./native.sh arm64-v8a
tmp=out/apk
rm -rf "$tmp"; mkdir -p "$tmp"/{classes,stage/lib/arm64-v8a,assets}
cp assets/* "$tmp/assets/"
cat licenses/*.txt > "$tmp/assets/credits.txt"
cp "$NDK"/NOTICE.toolchain "$tmp/assets/ndk-notice.txt"
aapt2 compile --dir res -o "$tmp/res.zip"
aapt2 link -I "$ANDROID_JAR" --manifest AndroidManifest.xml -A "$tmp/assets" "$tmp/res.zip" -o "$tmp/base.apk"
javac -encoding UTF-8 -Xlint:-options -source 8 -target 8 -bootclasspath "$ANDROID_JAR:$BT/core-lambda-stubs.jar" -d "$tmp/classes" src/app/lohit/ai/*.java
jar cf "$tmp/main.jar" -C "$tmp/classes" .
d8 --min-api 29 --lib "$ANDROID_JAR" --output "$tmp/stage" "$tmp/main.jar"
"$NDK"/toolchains/llvm/prebuilt/linux-x86_64/bin/llvm-strip --strip-unneeded out/arm64-v8a/liblohit.so -o "$tmp/stage/lib/arm64-v8a/liblohit.so"
python3 - "$MODEL" <<'PY'
import sys,zipfile,pathlib
p=pathlib.Path('out/apk')
with zipfile.ZipFile(p/'base.apk','a',compression=zipfile.ZIP_STORED) as z:
 for f in sorted((p/'stage').rglob('*')):
  if f.is_file(): z.write(f,f.relative_to(p/'stage'))
 z.write(sys.argv[1],'assets/model.gguf')
PY
zipalign -f -P 16 4 "$tmp/base.apk" "$tmp/align.apk"
apksigner sign --ks "$STORE" --ks-pass env:KS_PASS --key-pass env:KS_PASS --v4-signing-enabled false --out out/Lohit-AI.apk "$tmp/align.apk"
apksigner verify --verbose out/Lohit-AI.apk
zipalign -c -P 16 4 out/Lohit-AI.apk
aapt dump badging out/Lohit-AI.apk | grep -E 'package:|sdkVersion|targetSdk|launchable-activity|native-code|uses-permission'
ls -lh out/Lohit-AI.apk
