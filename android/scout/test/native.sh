#!/usr/bin/env bash
# Point ROBO_LIB to a flat folder of Robolectric 4.14.1 test JARs and the SDK 35 instrumented Android JAR.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ROBO_LIB:?Provide a local Robolectric 4.14.1 classpath folder}"
mkdir -p out/tests/com/android/tools
cat >out/tests/com/android/tools/test_config.properties <<EOF
android_resource_apk=$PWD/out/Scout.apk
android_merged_manifest=$PWD/AndroidManifest.xml
android_merged_assets=$PWD/assets
android_merged_resources=$PWD/res
android_custom_package=in.lohit.scout
EOF
CP="out/classes:.deps/*:$ROBO_LIB/*:out/tests"
javac -proc:none -encoding UTF-8 -cp "$ANDROID_HOME/platforms/android-35/android.jar:$CP" -d out/tests test/ScoutTest.java
java -Xmx1400m -Drobolectric.offline=true -Drobolectric.dependency.dir="$ROBO_LIB" -cp "$CP" org.junit.runner.JUnitCore in.lohit.scout.ScoutTest
