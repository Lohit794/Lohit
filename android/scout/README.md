# Scout for Android

Scout helps shoppers in India look up official offers, compare product prices in rupees, find free software and troubleshoot Android devices. The app uses a local, rule-based catalogue. It does not use a hosted chatbot or require an account.

**Scout 1.0** · [Signed APK](https://lohit.daintytrillium128.chatgpt.site/api/projects/file?project=scout&file=6dbf46d8-0250-47d7-a349-51628a4484ce) · [Source ZIP](https://lohit.daintytrillium128.chatgpt.site/api/projects/file?project=scout&file=152a5907-68f7-4236-9b05-fad2eab7d2dc) · [Project page](https://lohit.daintytrillium128.chatgpt.site/projects/scout)

The Scout.apk SHA-256 checksum is `996c416ab96d3ef497ddf7406094fdb95148d64b94aea7054f629f2dbcb519ca`. Automated checks cover search, price calculations and Android startup. Installation on a physical device remains unverified.

## Start using Scout

Install the signed APK on Android 8.0 or later with an up-to-date Android System WebView. On a phone that prompts about the installation source, review the source before permitting this one install. There is no need to turn off Play Protect.

* Search for **YouTube** to open the offers, free options and pro tips tabs. Try **Compare subscription costs** to compare introductory, monthly and annual prices over 12 months. Check eligibility and renewal on the official page.
* Type **runwayml.com**, **AI video generator** or another service name. Tools are grouped by task. Labels distinguish free tiers, credit limits, ad-supported services and local software. Similar tools can have different features or licensing terms. For an unrecognised site, Scout can read its public homepage with your permission, or you can select the task yourself. You can also share a link to Scout from Android and review the query before searching.
* Choose **Deals** and enter a precise product, such as **earbuds under ₹2,000**. Choose the highest listed discount or lowest price. Select **Compare** on each listing and then **Compare checkout totals** to add immediate discounts, fees and delivery. Enter prices manually for stores outside the feed. Match size, model, seller terms and warranty. Do not count a trade-in as a price cut.
* **Phone** reads Android storage, available memory, battery, power saving and thermal status. These figures are a snapshot. Thermal status is available from Android 10 on supported devices. Storage covers the data partition. Scout opens Android settings without changing them. Search **Bluetooth switching off**, **gaming lag**, **phone is slow** or **camera fails** for guided troubleshooting.
* Use the bookmark icon to save guides or product searches locally. Select the sliders on Explore to manage history. Turning history off clears it. Saved searches refresh prices when opened.

## Data and limits

The only declared permission is INTERNET. The WebView renders only packaged content on a dedicated HTTPS origin, with file access, third-party navigation and mixed content blocked. Internet links open through Android. On-device recommendations use keywords, recent searches if enabled, and local device readings. No root, accessibility, contacts, account or file access is needed.

Product searches use the [Scoopdeals India public API](https://scoopdeals.in/developers/). It receives the product phrase, sort, store and pagination options. This is an indexed selection of deals. It cannot guarantee full store coverage, inventory, delivery to a PIN code, an identical variant or the current lowest price. Discount percentages come from the merchant’s list price. Check the posted date and store price. A merchant may pay Scoopdeals a commission. Direct store shortcuts are separate searches. Accessory filtering is a heuristic. Online calls use normal HTTPS and can fail when services are unavailable or rate-limited.

Unknown-site identification sends a request for the HTTPS homepage on the chosen public domain. It discards any supplied path, fragment and query parameters. It reads a bounded amount of HTML without running site scripts. It does not visit private addresses or sign in. Sites that require scripts, authentication, redirects across domains or additional context may require manual category selection. Reddit and Discord links lead to public discussions or community help. Scout does not collect private messages or index hidden services. It does not distribute modified apps or bypass subscriptions.

## Build

Use Linux, JDK 21, Bash, curl, OpenSSL, zip, sha256sum and the Android SDK with platform 35 and Build Tools 35.0.0. Set ANDROID_HOME to the SDK folder. Put the JDK on PATH.

```sh
bash build.sh
node test/search.cjs
```

The build downloads the pinned dependencies from Maven Central, verifies their SHA-256 hashes, compiles and signs the app, and checks the APK. The result is in `out/Scout.apk`. The first build creates a fresh private signing key in `.sign/`. Keep that directory private and back it up separately if you want to update your own build later. The distributed APK’s private key is excluded. A self-built copy uses a different key and cannot update the distributed copy in place. Uninstalling clears local data.

## Tests

The Node script checks routing, budgets, catalogue entries, accessory separation, domain handling, device advice, ranking and both cost calculators. It needs no network. For native tests, provide a folder of JUnit 4.13.2, Robolectric 4.14.1, its transitive dependencies, AndroidX monitor and Espresso idling resource classes, and android-all-instrumented-15-robolectric-12650502-i7.jar. Set ROBO_LIB to that folder and run `bash test/native.sh` after the build. It checks the packaged Android resources, activity startup, blocked navigation, input restrictions and a settings intent.

## Sources and notices

The catalogue contains direct links to providers, including [YouTube plan help](https://support.google.com/youtube/answer/16475192?hl=en-IN), [Google AI Pro benefits](https://support.google.com/googleone/answer/17101453?hl=en-IN), [Runway](https://runwayml.com/pricing), [Firefly](https://www.adobe.com/in/products/firefly.html) and [Android Help](https://support.google.com/android/answer/7667018). Offers change by account and region.

DM Sans uses the SIL Open Font License. Lucide icons are used under the ISC and MIT terms. OkHttp, Okio, Kotlin and JetBrains annotations use Apache 2.0. jsoup uses MIT. See the notices in `assets/` and in Preferences. Product names identify their respective services. Scout is independent.
