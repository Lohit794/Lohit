# Lohit AI 1.0

[Signed APK · 399.4 MB](https://lohit.daintytrillium128.chatgpt.site/api/projects/file?project=lohit-ai&file=4a25952c-9d57-4a20-9b84-b19791808ba7) · [Source ZIP](https://lohit.daintytrillium128.chatgpt.site/api/projects/file?project=lohit-ai&file=6ff1e307-5dc4-49b3-a200-2c916931f5cc) · [Project page](https://lohit.daintytrillium128.chatgpt.site/projects/lohit-ai)

Verify the APK with [its SHA-256 checksum](APK-SHA256.txt). Typed local chat runs without an account. Optional cloud features require your own Agnes API key and may cost money.

Android 10 or later on 64-bit ARM. Install the signed APK, then open Chat. The first generative reply copies the bundled 397 MB Qwen3 model into private app storage and verifies its SHA-256 checksum. Allow about 1.3 GB of free space for the download, installation and model together. The small local model has a 2,048-token context and a 288-token reply limit. Longer chats keep only recent context. Accuracy varies, especially in Telugu.

## Use the app

- **On device** starts local chat. Try “Explain Ohm’s law.” Arithmetic and common commands can run before the model loads. Use the square button to stop a reply. The clock opens saved conversations.
- **EN** switches between English and Telugu voice input. The microphone opens Android dictation. Review the text before sending. The speaker button reads a reply through Android text-to-speech. These features require compatible installed speech services, which may use the network.
- **Memory** stores editable notes. You can choose to include up to 320 characters from the latest three notes in offline chat. Notes and drafts are stored in the app sandbox without separate encryption. Avoid saving passwords. Clearing Android app data removes local records.
- **Settings** offers a larger Qwen3 1.7B model from Unsloth on Hugging Face. It is a separate 1.11 GB download and may be slower. Stay in the app until verification finishes.
- **Studio → Add key** opens setup. Create an API key at [Agnes](https://platform.agnes-ai.com). Paste it only into the app's native key dialog. It is encrypted with Android Keystore. Check provider pricing and quotas. No key or cloud credits are supplied.
- **Video** supports 4–12 second clips, a first or last frame and up to five reference images by public HTTPS link. **Image** can produce stills and pass a result into video mode. **Story** submits two to five separate prompts. Results appear in the clock menu. Status checks resume while the app is open. Download results before URLs expire. Compatible video and audio tracks can be joined and saved as an MP4. If formats differ, save clips individually.
- Cloud chat sends up to ten recent messages in that cloud conversation. Switching models starts a new thread. Cloud generation sends selected prompts and links to Agnes. Stopping local display, deleting links or pausing checks does not cancel a request already received by the provider. Check your provider account before resubmitting after an interruption.
- Typed local chat requires no account. Device actions open Android controls after a tap. Searches open Google in your browser after a tap.

## Training

The [original v0.1 classifier](../../ai/lohit-ai) is a separate experiment. Its English and Telugu dataset appears in training/original.json. Training adds handcrafted examples for a total of 192 across eight intent categories. The TF-IDF and logistic regression classifier is exported to assets/router.js for in-app command suggestions. It matched 32 of 32 simple held-out examples. This narrow test does not measure general chat quality or real-world accuracy. The Qwen3 language model is pretrained and was not fine-tuned on chat history.

To reproduce the router use Python 3 with scikit-learn 1.8 and NumPy, then run `python training/train.py`. The build includes the exported weights.

## Build

Use Linux x86-64, JDK 21, Android SDK platform 36, build tools 36.0.0, Android NDK r28c, Python 3, CMake 3.31, curl and Ninja. Set JAVA_HOME and ANDROID_HOME. Provide a private PKCS12 keystore at STORE and its password in KS_PASS. Do not publish either. Use a single key with the same store and key password. Rebuilding with a different key creates a separately signed build, which cannot update the original installation.

Run `bash assemble.sh` to fetch pinned dependencies and build out/Lohit-AI.apk. To use existing local files instead, export the variables shown in assemble.sh and run `bash build.sh`. No signing material or user credentials are included. The large GGUF and llama.cpp sources are fetched during assembly.

## Tests and credits

- Run `python tests/ui.py` with Playwright and Chromium. Set CHROME to a custom browser executable if needed. This checks chat, notes, speech selection, model switching and Studio workflows with simulated native replies.
- The JNI smoke test in tests/Run.java uses the same native model code. With JAVA_HOME and LLAMA_DIR set, run `bash native.sh host`, `javac -d out/test tests/Run.java src/app/lohit/ai/Engine.java` and `java -Djava.library.path=out/host -cp out/test Run "$MODEL"`.
- The tests do not establish live Agnes access, voice availability, output media compatibility, on-device performance or successful installation on a particular phone.
- [Qwen3](https://huggingface.co/Qwen/Qwen3-0.6B) with [Unsloth Q4_K_M](https://huggingface.co/unsloth/Qwen3-0.6B-GGUF) under Apache 2.0. [llama.cpp](https://github.com/ggml-org/llama.cpp/tree/b6580) under MIT. Manrope under SIL Open Font License. Notices are in licenses.
- [Agnes video documentation](https://agnes-ai.com/en/docs/agnes-video-25-flash) and [image documentation](https://agnes-ai.com/en/docs/agnes-image-25-flash). Lohit AI is an independent app.

