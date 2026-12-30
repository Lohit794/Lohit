#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
: "${ANDROID_HOME:?Set ANDROID_HOME to your Android SDK}"
[[ -e build/JobBell.apk ]] || { echo "Build the APK first"; exit 1; }
out="$PWD/build/test"
mkdir -p "$out/com/android/tools"
(cd "$out" && python3 ../../tests/fetch_test_libs.py)
cat >"$out/com/android/tools/test_config.properties" <<CONF
android_merged_manifest=$PWD/AndroidManifest.xml
android_merged_resources=$PWD/res
android_merged_assets=$PWD/assets
android_resource_apk=$PWD/build/JobBell.apk
android_custom_package=in.jobbell.app
CONF
cp="$out/lib/*:build/classes:lib/*"
javac -source 11 -target 11 -Xlint:-options -d "$out" -classpath "$ANDROID_HOME/platforms/android-35/android.jar:$cp" tests/NativeTest.java
java -Dsnapshot="$out/state.json" -Drobolectric.offline=true -Drobolectric.dependency.dir="$out/lib" -cp "$cp:$out" org.junit.runner.JUnitCore in.jobbell.app.NativeTest
if [[ ${1:-} == ui ]]; then python3 tests/ui/flows.py; fi
