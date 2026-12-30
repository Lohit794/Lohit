#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
: "${ANDROID_HOME:?Set ANDROID_HOME to your Android SDK}"
TOOLS="$ANDROID_HOME/build-tools/${BUILD_TOOLS:-35.0.0}"
PLATFORM="$ANDROID_HOME/platforms/android-35/android.jar"
PATH="$TOOLS:$PATH"
out=$PWD/build
rm -rf "$out/classes" "$out/dex" "$out/generated"
mkdir -p "$out/classes" "$out/dex" "$out/generated"
aapt package -f -M AndroidManifest.xml -A assets -S res -I "$PLATFORM" -J "$out/generated" -F "$out/base.apk"
javac -Xlint:-options --release 8 -classpath "$PLATFORM:lib/*" -d "$out/classes" -encoding UTF-8 $(find src "$out/generated" -name '*.java')
jar cf "$out/java.jar" -C "$out/classes" .
d8 --min-api 26 --lib "$PLATFORM" --output "$out/dex" "$out/java.jar" lib/*.jar
(cd "$out/dex" && aapt add "$out/base.apk" classes*.dex >/dev/null)
zipalign -f -p 4 "$out/base.apk" "$out/aligned.apk"
KS="${JOBBELL_KEYSTORE:-$PWD/local-signing.p12}"
if [[ ! -f "$KS" ]]; then
    [[ -n "${JOBBELL_PASS:-}" ]] || { echo "Set JOBBELL_PASS to generate a new private signing key."; exit 1; }
    keytool -genkeypair -keystore "$KS" -storetype PKCS12 -storepass:env JOBBELL_PASS -alias jobbell -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=JobBell Android, O=JobBell, C=IN'
fi
apksigner sign --ks "$KS" --ks-pass env:JOBBELL_PASS --out "$out/JobBell.apk" "$out/aligned.apk"
apksigner verify --verbose "$out/JobBell.apk"
zipalign -c 4 "$out/JobBell.apk"
