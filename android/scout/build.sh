#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
B="$ANDROID_HOME/build-tools/35.0.0"
J="$ANDROID_HOME/platforms/android-35/android.jar"
bash deps.sh
sha256sum -c deps.sha256
mkdir -p out/{classes,gen,app,vendor}
if [ ! -f out/vendor/classes.dex ] || [ deps.sha256 -nt out/vendor/classes.dex ]; then
 "$B/d8" --lib "$J" --min-api 26 --output out/vendor .deps/*.jar
fi
"$B/aapt2" compile --dir res -o out/res.zip
"$B/aapt2" link --java out/gen -o out/base.apk -I "$J" -A assets --manifest AndroidManifest.xml out/res.zip
javac -encoding UTF-8 -source 8 -target 8 -Xlint:-options -bootclasspath "$B/core-lambda-stubs.jar:$J" -cp '.deps/*' -d out/classes $(find src out/gen -name '*.java')
jar cf out/app.jar -C out/classes .
cp_args=()
for lib in .deps/*.jar; do cp_args+=(--classpath "$lib"); done
"$B/d8" --lib "$J" --min-api 26 "${cp_args[@]}" --output out/app out/app.jar
cp out/vendor/classes.dex out/app/classes2.dex
(cd out/app; zip -q ../base.apk classes*.dex)
"$B/zipalign" -f -p 4 out/base.apk out/aligned.apk
umask 077
if [ ! -f .sign/key.p12 ]; then
 mkdir -p .sign
 openssl rand -hex 28 > .sign/pass
 keytool -genkeypair -storetype PKCS12 -keystore .sign/key.p12 -storepass:file .sign/pass -alias scout -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=Scout Android' -noprompt
fi
"$B/apksigner" sign --ks .sign/key.p12 --ks-pass file:.sign/pass --out out/Scout.apk out/aligned.apk
"$B/apksigner" verify -v out/Scout.apk
"$B/aapt" dump badging out/Scout.apk | sed -n '1,10p'
