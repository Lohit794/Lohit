# Glide 1.0

Glide is an independent Android utility for voice and typed control. The [Joyride project](https://github.com/fundotinc/joyride) inspired the interaction. Glide uses its own Android code and a local Qwen model. It has no ChatGPT sign-in, remote control server, paid API, API key or Skydive access.

## Choose one APK

Both packages use the same app ID, code and signing certificate. Install one on a 64-bit ARM or x86-64 device running Android 13 or newer. The target SDK is Android 16.

| File | What you get |
| --- | --- |
| Glide-AI.apk | 404 MB including the local Qwen3 0.6B model. Keep an additional 420 MB free for first use of AI. |
| Glide-Lite.apk | 7.5 MB for commands, screen reading, numbered controls and voice input. You can add the same AI later by choosing Download and then Import file inside Glide. |

The included APKs are locally signed test builds. Android may restrict Accessibility access for sideloaded apps. Review the app and the system warning before enabling it. See [Android’s restricted settings guidance](https://support.google.com/android/answer/12623953?hl=en). No root, developer options, wireless debugging or computer is necessary on your phone.

## First try

1. Open Glide. Tap **Type**, enter **Open Settings**, then tap **Run**. This works without granting Accessibility access.
2. In the full build, scroll to **Ask offline** and ask a short question. The first request checks and stores the bundled model on this device. In Lite, you can use the file picker to import [the specific 397 MB GGUF](https://huggingface.co/unsloth/Qwen3-0.6B-GGUF/resolve/main/Qwen3-0.6B-Q4_K_M.gguf). Other files are rejected.
3. For controls across apps, tap **Enable controls**. Find **Glide Controls** in Android Accessibility and review what it can do. If you choose to enable it, return to Glide and tap **Start session**.
4. Open a non-sensitive app. Tap the wing to see the controls, hold to speak, or drag to move it. Choose **Numbers** to label buttons and try **Tap 2**. Check the highlight and app name before tapping **Tap**. A changed or missing target cancels the action.
5. Tap the wing and **Stop** when finished. The session also ends on screen off or after ten minutes of inactivity. To remove access entirely, switch off Glide Controls in Android Accessibility.

## Commands

| Example | Expected behavior |
| --- | --- |
| Open YouTube | Opens an installed launcher entry, with a web fallback for YouTube. |
| Search YouTube for RRB maths | Opens a YouTube results link. |
| Search for trains to Vijayawada | Opens a Google search in another app. |
| Maps Samalkot | Opens a map search. |
| Scroll down, Scroll up, Swipe left, Swipe right | Moves through a supported screen. Say one at a time. |
| Back, Home, Recent apps, Volume up, Volume down | Uses Android navigation or adjusts media volume. |
| Open Settings then tap Display | Chains direct commands. The tap still requires review. |
| Type Hello | Replaces text in the focused field or the only available editable field after review. |
| Read screen | Shows a limited amount of visible text. An installed offline voice can read it aloud. |
| Ask screen | Uses visible text to answer a question locally. |
| Guide me | Suggests one visible button for your goal. Review each suggestion. Choose Next step to look again. |

For Telugu, select **తెలుగు**. Try **యూట్యూబ్ తెరువు**, **కిందికి స్క్రోల్ చేయి**, **స్క్రీన్ చదువు**, **వెనక్కి వెళ్ళు** and **ఆపు**. The phone must have a compatible recognition provider for speech. You can type in either language. English usually works best with this small AI model.

Quick voice is off by default. If enabled, one spoken navigation or volume command can run without tapping Run during an active session. Stop can also run immediately. Taps and text replacement always require a separate confirmation. Direct command sequences accept up to six steps separated by “then”. Start a standalone dictation with “type” to keep the rest literal. Read, Numbers, Guide and Ask end a chain.

## Privacy and limits

Glide declares no internet, microphone, camera, storage or contacts permission. Voice uses Android's speech recognition activity and asks for offline recognition. [The provider can ignore this preference](https://developer.android.com/reference/android/speech/RecognizerIntent#EXTRA_PREFER_OFFLINE) and process speech online. Keyboards and destination apps have their own privacy policies. Web searches, videos and maps may require network access and can use mobile data.

Accessibility can read visible content and perform actions on your behalf. Glide uses a bounded read when you request a screen action. It does not continuously transmit the screen, record audio, store an activity log, or read screenshots. Standard password fields and many sensitive controls are filtered. These checks are incomplete, particularly in custom UI or other languages. Keep Glide off on private, payment, authentication and security screens. Never dictate secrets. Do final sends, purchases, deletions and permission changes yourself.

The local model can make mistakes, work slowly, or run out of memory. It uses accessible text, so images, games, protected windows and unlabeled controls may be unavailable. Guide sees at most 24 candidate controls per step. Scrolling can reveal more. Glide has no live vision, always-on listening or independent long-running agent. It cannot reproduce the full Skydive service.

## Build on Linux

Use JDK 21, the Android SDK with platform 36 and build tools 36.0.0, NDK r28c, CMake 3.31, Ninja, Bash, curl, OpenSSL, zip, Python 3.11+ and standard GNU command-line tools. Keep build paths free of spaces. Start in the folder containing this README.

~~~sh
export ANDROID_HOME="$HOME/Android/Sdk"
export ANDROID_NDK_HOME="$ANDROID_HOME/ndk/28.2.13676358"
export ABIS="arm64-v8a x86_64"
./check.sh
./build.sh light
./build.sh full
~~~

The build downloads a checksum-pinned llama.cpp b9000 archive and, for the full build, a checksum-pinned GGUF. The default ABI is arm64-v8a. Set JOBS to reduce C++ build parallelism on lower-memory machines. Outputs are build/Glide-light.apk and build/Glide-full.apk. For a custom model file location, set WEIGHTS to an absolute path to the exact same GGUF.

Signing keys are generated locally in the build directory. Protect the .p12 and .pass files. The supplied test key is excluded from this source archive. Rebuilds with a new key cannot be installed over an existing build signed by another key.

## Tests

The basic checks run without a model or an Android device. To rerun native and simulated Android 16 tests after building, install g++ and run the following from this folder.

~~~sh
./native-build.sh host
WEIGHTS="$PWD/build/qwen.gguf" ./check.sh
./tests/phone/run.sh
~~~

The phone test downloads pinned Robolectric and JUnit dependencies. It runs the Java UI and service against simulated Android framework objects, using the full APK for assets and the host build of the native inference engine. It saves an internal layout check at build/phone/phone.png. It cannot establish microphone quality, Android vendor restrictions, ARM inference speed or behavior on every app.

See TESTS.md and SHA256SUMS for this delivery. Third-party notices are in assets. The scripts download the code and model from their original sources. No signing secrets, build cache, SDK, model weights or vendor source are in this ZIP.
