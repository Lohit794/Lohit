#!/usr/bin/env bash
# Build this native Android game without Gradle. Use your own private signing key.
set -euo pipefail
cd "$(dirname "$0")"
: "${ANDROID_HOME:?Set ANDROID_HOME to an Android SDK with platform 36}"
NDK="${ANDROID_NDK_HOME:-$ANDROID_HOME/ndk/29.0.14206865}"
BIN="$NDK/toolchains/llvm/prebuilt/linux-x86_64/bin"
TOOLS="$ANDROID_HOME/build-tools/${ANDROID_BUILD_TOOLS:-36.1.0}"
GLUE="$NDK/sources/android/native_app_glue"
mkdir -p build
for file in assets/{sky{0..2},surface{0..4},pyro,decals}.bt assets/types.bin; do
  [[ -s "$file" ]] || { echo "Missing $file. Run npm install and npm run art first." >&2; exit 1; }
done
"$TOOLS/aapt2" compile --dir res -o build/res.zip
"$TOOLS/aapt2" link -o build/unsigned.apk -I "$ANDROID_HOME/platforms/android-36/android.jar" --manifest AndroidManifest.xml -A assets build/res.zip
build_native(){
 local abi=$1 triple=$2
 local dest="build/lib/$abi"
 mkdir -p "$dest"
 local opts=(-O3 -DNDEBUG -fPIC -ffunction-sections -fdata-sections -fvisibility=hidden -I"$GLUE")
 "$BIN/${triple}26-clang" "${opts[@]}" -DANativeActivity_onCreate=BtCoreOnCreate -c "$GLUE/android_native_app_glue.c" -o "build/$abi-glue.o"
 "$BIN/${triple}26-clang++" -std=c++17 "${opts[@]}" -fno-exceptions -fno-rtti -shared -static-libstdc++ \
  src/android.cpp "build/$abi-glue.o" -Wl,--no-undefined,--gc-sections,-z,relro,-z,now,-z,max-page-size=16384,-soname,libbreaktide.so \
  -landroid -llog -lEGL -lGLESv3 -laaudio -ldl -o "$dest/libbreaktide.so"
 "$BIN/llvm-strip" --strip-unneeded "$dest/libbreaktide.so"
}
build_native arm64-v8a aarch64-linux-android &
a=$!
build_native armeabi-v7a armv7a-linux-androideabi &
b=$!
build_native x86_64 x86_64-linux-android &
c=$!
wait "$a";wait "$b";wait "$c"
(cd build && zip -q -0 unsigned.apk lib/*/libbreaktide.so)
"$TOOLS/zipalign" -f -P 16 4 build/unsigned.apk build/aligned.apk
if [[ -z "${KEYSTORE:-}" ]]; then
 KEYSTORE=build/local.p12
 if [[ ! -e "$KEYSTORE" ]]; then
  umask 077
  head -c 36 /dev/urandom | base64 > build/local.pass
  keytool -genkeypair -keystore "$KEYSTORE" -storepass:file build/local.pass -alias breaktide -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=Breaktide Private Build' -noprompt
 fi
 export SIGNING_PASS=$(cat build/local.pass)
fi
: "${SIGNING_PASS:?Set SIGNING_PASS with the password of the signing keystore}"
"$TOOLS/apksigner" sign --ks "$KEYSTORE" --ks-pass env:SIGNING_PASS --out build/Breaktide-Overdrive.apk build/aligned.apk
"$TOOLS/apksigner" verify --verbose build/Breaktide-Overdrive.apk
"$TOOLS/zipalign" -c -P 16 4 build/Breaktide-Overdrive.apk
ls -lh build/Breaktide-Overdrive.apk

