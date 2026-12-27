#!/usr/bin/env bash
# Uses the full APK as the Android resource package. No connected device is needed.
set -euo pipefail
cd "$(dirname "$0")/../.."
export OUT="${OUT:-$PWD/build}"
SDK_JAR="${SDK_JAR:-$ANDROID_HOME/platforms/android-36/android.jar}"
BT="${BUILD_TOOLS:-$ANDROID_HOME/build-tools/36.0.0}"
FULL="${FULL:-$OUT/Glide-full.apk}"
LLAMA="${LLAMA:-$OUT/llama.cpp-b9000}"
T="$OUT/phone"
D="$T/deps"
mkdir -p "$T"/{gen,compiled/com/android/tools,jni}
if [[ ! -f "$FULL" ]]; then ./build.sh full; fi
if [[ ! -f "$OUT/host/glide" || native/engine.cpp -nt "$OUT/host/glide" ]]; then ./native-build.sh host; fi
python3 tests/phone/deps.py "$D"
cp "$ANDROID_NDK_HOME"/toolchains/llvm/prebuilt/*/sysroot/usr/include/jni.h "$T/jni/"
sed 's/#ifdef __ANDROID__/#if 1/g' native/engine.cpp > "$T/jni/host.cpp"
lib="$OUT/host/llama-source"
g++ -std=c++17 -O3 -fPIC -shared -I"$T/jni" -I"$LLAMA/include" -I"$LLAMA/ggml/include" "$T/jni/host.cpp" \
 "$lib/src/libllama.a" "$lib/ggml/src/libggml.a" -ldl "$lib/ggml/src/libggml-cpu.a" "$lib/ggml/src/libggml-base.a" -lm -lpthread -o "$T/libglide.so"
"$BT/aapt2" compile --dir res -o "$T/resources.zip"
"$BT/aapt2" link -o "$T/base.apk" -I "$SDK_JAR" --manifest AndroidManifest.xml --java "$T/gen" -A assets "$T/resources.zip"
JARS="$(find "$D" -name '*.jar' ! -name 'android-all-*' |paste -sd: -)"
java -m jdk.compiler/com.sun.tools.javac.Main -encoding UTF-8 -classpath "$SDK_JAR:$JARS" -d "$T/compiled" $(find src "$T/gen" -name '*.java') tests/phone/*Test.java
printf 'android_merged_manifest=%s\nandroid_resource_apk=%s\nandroid_custom_package=in.lohit.glide\n' "$PWD/AndroidManifest.xml" "$FULL" > "$T/compiled/com/android/tools/test_config.properties"
java -Dglide.check.dir="$T" -Djava.library.path="$T" -Drobolectric.offline=true -Drobolectric.dependency.dir="$D" -cp "$T/compiled:$JARS:$D/*" org.junit.runner.JUnitCore in.lohit.glide.PhoneTest in.lohit.glide.ModelTest
