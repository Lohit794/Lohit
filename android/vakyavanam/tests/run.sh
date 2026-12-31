#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"/..
: "${ANDROID_HOME:?Set ANDROID_HOME}" "${ROBO_JARS:?Set ROBO_JARS to your offline Robolectric jar directory}"
ROOT="$PWD"
D=out/test
mkdir -p "$D/com/android/tools" out/screens
test -f out/Vakyavanam.apk || bash build.sh
cat > "$D/com/android/tools/test_config.properties" <<EOF
android_resource_apk=$ROOT/out/Vakyavanam.apk
android_merged_manifest=$ROOT/AndroidManifest.xml
android_merged_assets=$ROOT/assets
android_merged_resources=$ROOT/res
android_custom_package=in.lohit.illustratedword
EOF
CP="out/classes:lib/onnx.jar:$ROBO_JARS/*:$D"
javac -proc:none -encoding UTF-8 -cp "$ANDROID_HOME/platforms/android-35/android.jar:$CP" -d "$D" tests/*.java
java --add-opens java.base/java.io=ALL-UNNAMED -Xmx1650m -Drobolectric.offline=true -Drobolectric.dependency.dir="$ROBO_JARS" -Dscreens=out/screens -cp "$CP" org.junit.runner.JUnitCore in.lohit.illustratedword.BibleTest
