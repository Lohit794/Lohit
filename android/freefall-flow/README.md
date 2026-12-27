# Freefall Flow 0.3.0 for Android

Personal build for Android 11 and newer. This is a continuation of Freefall for Android 0.2.0, with a distinct app ID and a green double chevron. Freefall Flow runs independently of the original app. It does not include OpenAI Skydive, an AI subscription or anyone's API credentials.

## Switch from the older build

1. In Android Settings, open Accessibility and turn off the previous **Freefall** service. If its floating window remains, use App info to force stop the old app and turn off its **Display over other apps** permission. Keep your old data if you need it.
2. Install the signed APK. Look for **Freefall Flow**. The prior app's signing key was unavailable, so this build installs alongside it. Your old settings, history and keys stay separate.
3. You can open an app with no AI key or Accessibility permission. Tap **తెలుగు**, then **చెప్పండి**, say **యూట్యూబ్ తెరువు**, review the text and tap **తెరవండి**. You can type the same request. On English input, try **Open YouTube**.

## Use the screen assistant

- Open **Screen assistant** and review the disclosure. The optional Accessibility service can read and control other apps and display task controls. Grant this only if you trust the build. You can leave it off and keep using the launcher. No separate Display over other apps permission is requested.
- Switch on **Freefall Flow** alone in Accessibility, then return and select **Home**. Test **Dry-run** on an ordinary screen first. A dry run previews actions. **Live** executes them after you arm the mode. A task in **Guide** can ask an AI model to explain a screen and point at controls.
- Turn on **Show floating mic** and switch to the app you want to operate. Drag the Flow label to move the mic. Tap the microphone, review the command and tap Run. You can type there if speech is unavailable. **Hide floating mic** removes the idle button. Stop and Pause still appear during tasks.
- Tap **Stop** or press volume down twice within one second to request a stop. Work already dispatched to another app may still finish. Use notification controls if enabled. To disable screen control entirely, turn off Freefall Flow in Android Accessibility.
- Keep confirmations enabled. Avoid banking, payment, password, verification code and private message screens. AI can misread a screen. Review all prompts. History can contain task text and can be cleared on the History tab.

## Try Telugu

The launcher and screen microphone share the language setting. Choose **తెలుగు** on the first screen or under **Settings → Voice**. Enable **Speak replies** for spoken responses from the assistant, including confirmation of completed local voice tasks. Allow microphone access only for voice input. The Android speech recognition service and text-to-speech engine need Telugu (India) support. They may use the internet. A voice pack may be needed. Telugu voice support does not translate all setup and advanced settings pages.

| Say or type in the screen assistant | Action in Live mode |
| --- | --- |
| వెనక్కి వెళ్ళు | Back |
| హోమ్ స్క్రీన్ కి వెళ్ళు | Home |
| కిందికి స్క్రోల్ చేయి | Scroll down |
| పైకి స్క్రోల్ చేయండి | Scroll up |
| సెట్టింగ్స్ తెరువు | Open Settings |
| కెమెరా తెరవండి | Open Camera |
| నోటిఫికేషన్లు చూపించు | Show notifications |

These simple commands are parsed on the phone. For app names, the app checks whole installed labels and common aliases. If speech recognition gets a name wrong, correct the transcript. Longer instructions or unmatched words may be sent to the AI provider when configured.

## AI setup

1. Go to **Screen assistant → Settings**. Neon is the default. Carbon and Helium are alternatives. Use your own [Google AI Studio key](https://aistudio.google.com/apikey) and check [current billing and availability](https://ai.google.dev/gemini-api/docs/pricing). Neon requires paid API access. Helium may be available on a limited free tier. The app never buys a subscription. Usage can be charged to the account associated with your API key.
2. With a Gemini preset selected, leave the Google URL unchanged. Paste the key into the app. Tap **Save & test** to send a short test without screen content. This may use billable tokens. The app saves the selection even if the test fails. Check for the Connected message before using it. The provider and key are tied to the same URL. The app encrypts the key using Android Keystore. Clear it in Settings as needed.
3. The optional **List models** button also saves the current settings. Use the filter to search. A listing does not guarantee that your account can run that model. A refresh preserves the model ID you chose. If a custom provider supports OpenAI-compatible streaming Chat Completions, enter its trusted HTTPS base URL and model ID with a key for that provider.
4. AI tasks send your request, accessible screen text and related task context to the chosen provider even in Dry-run. Screenshot sharing starts at **Never**. Enabling it can send images. Keep it off for lighter requests and review your provider's data terms before using screen tasks.

## Changes and limits

- Replaced the permanently attached, animated full-screen window with a temporary, stationary 52 dp target for previews and guides. Task controls use the accessibility service window. Between tasks the app requests no accessibility events or volume-key filtering.
- Moved launcher label scans, history reads and key operations off the UI thread. Reused the app index for up to one minute. Bounded screen traversal, reduced screenshot size and limited model-list rows. Local actions skip the delay used to wait for the next AI turn. Normal vertical scroll commands try a native list action before falling back to a swipe.
- Added Telugu recognition settings, local phrases, reviewed command transcripts, optional spoken responses and model presets. Model requests use streaming and a reduced reasoning effort on the presets. Performance depends on device speed, the speech service, connectivity and provider response times.

## Build and test

Use JDK 17, Android SDK platform 34 and Build Tools 34.0.0. Set ANDROID_HOME, open this folder in Android Studio, or run the following from this folder.

```sh
./gradlew testDebugUnitTest assembleDebug
sh tests/quick-checks.sh
```

The debugging variant adds .debug to dev.freefall.flow. To make your own release use Android Studio's signed APK workflow and retain your own private signing key. The key for this personal build is excluded. A differently signed build needs a different app ID or removal of the existing package, which deletes app data.

The supplied APK was built from these sources using Kotlin 1.9.24, Java targeting 17, Android platform 34, AAPT2, D8, zipalign and apksigner. A Gradle rebuild may differ byte for byte. The app includes Kotlin stdlib and uses Android framework APIs. The HTTP tests use a local mock server. See LICENSE and NOTICE.md for upstream credits.

## Verification record

The 70 JVM tests and 65 quick launcher checks passed. They cover English and Telugu command parsing, simulated model traffic, local Live and Dry-run behavior, retry handling, cancellation and safety checks. The signed APK passed Android signature, alignment, archive and DEX integrity checks. Its SHA-256 digest is `d1d394e96dd43b6e2c832323b34e9e81808c37f50fcc4a617e2bbd3f5cb69c7d`.

An Android 12 software emulator was used to check installation, the Telugu launcher, opening Settings, previewing a Telugu scroll, the model selection UI, showing the mic over a second app, tapping and scrolling that app typing when speech recognition is unavailable, and completing a live scroll in Android Settings from the floating mic after reviewing typed input. The emulator had no speech recognizer or live AI credentials. This was a functional check only. Speech quality, model response times and frame rates on a physical phone were not measured.
