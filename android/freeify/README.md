# freeify for Android

[Project page](https://lohit.daintytrillium128.chatgpt.site/projects/freeify) · [Signed Android APK](https://lohit.daintytrillium128.chatgpt.site/api/projects/file?project=freeify&file=2a28f92d-a826-431c-97e2-254e147b9839) · [Complete source ZIP](https://lohit.daintytrillium128.chatgpt.site/api/projects/file?project=freeify&file=6c4d46eb-a2b7-4847-9b38-4cab4d5d761e)

**Building from GitHub** — Run `python3 restore_assets.py` in this directory before opening Android Studio. The helper verifies the published ZIP by SHA-256 and restores the playlist snapshot, bundled logos, banners, font and Gradle wrapper JAR. It leaves the editable application source untouched. For an offline restore, use `python3 restore_assets.py /path/to/freeify-source.zip`. Python 3.9 or newer is required for this step.

The published APK has SHA-256 `98339d690ac890fcf760085ee6f6d94042a5bc6a9b32661ddec4a50205d11b2e`.

A personal live TV player for Lohit. The interface runs from assets shipped in the APK. AndroidX Media3 ExoPlayer handles playback over the native network stack. No web server, account or API key is required.

## Start watching

Open the signed APK on a phone running Android 8 or newer with an up-to-date Android System WebView. Open freeify and tap **Watch live**. Use **Live TV** or the magnifying glass to search by channel, country or category. Choose the Telugu filter to see entries tagged by IPTV-org and channels with Telugu in the name.

* Tap the video to show or hide controls. Swipe across the video or use the arrows to change channels. **Browse** opens channel search without closing the player.
* Swipe vertically on the left of the picture for brightness or on the right for media volume. Brightness applies to the app window until you leave the player. Volume uses the device media volume.
* Tap the quality button for Data Saver, Auto and stream-specific adaptive resolution limits. The app shows the currently selected resolution separately from the maximum listed by the directory. Auto targets up to 720p. A single-track channel may exceed the chosen limit. Data Saver prefers the lowest available bitrate, which may still be high.
* Select a speed between 0.5× and 2×. Faster playback works best after pausing. Tap **LIVE** to return to the live position at normal speed. A station can limit how far you can fall behind.
* Tap the bookmark to save a channel. Use **Saved** to access favourites and to review or clear watch history. History can be turned off in Settings.
* If a channel fails, the player tries other feeds for the same channel ID when listed. You can also select a source manually. Try **Settings → Refresh channels** when entries are stale.

## How the directory works

The bundled snapshot comes from [IPTV-org](https://github.com/iptv-org/iptv) and its [main M3U playlist](https://iptv-org.github.io/iptv/index.m3u). It holds links and metadata. No TV broadcasts are bundled. The playlist is checked on startup when the device is on an unmetered network and the last successful check was more than a day ago. A failed refresh leaves the previous copy in place. A fresh install includes the local guide, so browsing is possible before the first successful download. Live viewing requires internet.

The snapshot contains 11,463 entries. Grouping duplicate channel IDs and using HTTPS by default yields 8,339 channel listings including 751 in India and 64 tagged for Telugu. Totals change with refreshes. The Telugu tags use the [language playlist](https://iptv-org.github.io/iptv/languages/tel.m3u) at build time. The excluded channel IDs use [IPTV-org metadata](https://iptv-org.github.io/api/channels.json) at build time. The filters are not parental controls. Regional feeds with a common channel ID may differ in programming.

Streams may be unavailable, geo-restricted, off-air, encrypted, require browser headers or use codecs the phone cannot decode. The player supports HLS and DASH and does not bypass restrictions. The HTTP toggle adds unencrypted entries and is off by default. Android allows cleartext requests for these legacy sources. Providers can also reference their own media segments. The app contacts IPTV-org, logo hosts and broadcasters directly. These hosts see network requests from your device. Online logo loading can be disabled, and Data Saver skips remote logos. A small set of logos is prepackaged. No tracking or advertising SDK is included.

## Plus experiment

The day, 30-day, 90-day and 365-day offers display sample prices of ₹9, ₹49, ₹119 and ₹399. Selecting **Activate test pass** stores a local expiry time, unlocks Highest and selects it by default. **End test pass** returns to Auto. No money moves, no UPI app is launched, and nothing renews. Only a masked reference appears. The app contains no banking credentials, payment keys or full recipient phone number.

Highest requests the highest supported bitrate from the provider. It cannot create an HD feed where none exists. The experiment uses device storage and the device clock. A commercial build would need rights to offer the relevant services, a verified merchant payment destination, provider-side payment verification and server-managed entitlements before enabling real billing. Review the [UPI integration requirements](https://developers.google.com/pay/india/api/android/in-app-payments). The playlist's license does not establish rights to third-party video or trademarks.

## Build and test

Use Android Studio with SDK Platform 35, Build Tools 35 and JDK 17 or 21. Node.js is used only for the optional catalog test. The Gradle wrapper is included. In this directory run the following commands.

    ./gradlew assembleDebug
    ./gradlew testDebugUnitTest
    node tests/catalog.cjs

The debug APK appears in app/build/outputs/apk/debug/. Use your own release signing key for distribution. This package excludes signing keys. A locally rebuilt APK with a different signing key cannot update the signed test APK in place. Uninstalling clears local favourites, history and test passes.

For interface tests install Python Playwright and run the following command with the Chromium executable path for your system.

    CHROMIUM=/usr/bin/chromium python tests/ui.py

The test serves the bundled page over loopback, simulates player events, blocks remote logos, checks UI behaviour and writes local test screenshots in the working directory. The Robolectric test creates the Android activity and player using a reserved example host. It checks quality, speed, window brightness, channel replacement and cleanup. Neither test measures decoder performance or network reliability on a physical device.

## Credits

* Directory and channel metadata from [IPTV-org](https://github.com/iptv-org/iptv). Channel names and logos identify their respective providers. The four illustrated feature banners are original promotional artwork and do not show the current programme.
* [AndroidX Media3](https://github.com/androidx/media) and [AndroidX](https://developer.android.com/jetpack/androidx) use the Apache License 2.0. Third-party libraries are resolved by Gradle.
* Plus Jakarta Sans is distributed with the SIL Open Font License in app/src/main/assets/OFL.txt.
