# వాక్యవనం · Vakyavanam 2.0

[Download the signed APK · 222.4 MB](https://lohit.daintytrillium128.chatgpt.site/api/projects/file?project=vakyavanam&file=2c30e5ac-4868-4ea6-86ac-66766f632eaa) · [All source and assets · 229.5 MB](https://lohit.daintytrillium128.chatgpt.site/api/projects/file?project=vakyavanam&file=9252cc43-cd41-405c-b1ac-089b96422165) · [Watch the Telugu sample](https://lohit.daintytrillium128.chatgpt.site/api/projects/file?project=vakyavanam&file=c0333c97-bb6a-4c6a-aa93-da2a3a722cd4) · [Project page](https://lohit.daintytrillium128.chatgpt.site/projects/vakyavanam)

Read in Telugu or English, listen to a chapter or play a short story without a connection. Each of the 66 books is represented in the film catalogue. For a quick example, open the clapperboard, tap Topics and choose Love to hear three verses from different books.

<img src="docs/reader.webp" alt="Telugu reader with the Genesis illustration" width="235"> <img src="docs/stories.webp" alt="Story films and chapter player" width="235"> <img src="docs/topics.webp" alt="Bilingual topic browser" width="235">

మీ ఫోన్‌లో **Vakyavanam.apk** తెరిచి **Install** లేదా **Update** నొక్కండి. పాత వెర్షన్‌ ఉంటే దాన్ని తీసేయాల్సిన అవసరం లేదు. పైభాగంలో వీడియో గుర్తు నొక్కి కథను ఎంచుకోండి. **అంశాలు** నొక్కితే ప్రేమ, ప్రార్థన, క్షమ వంటి అంశాల మీద వచనాలు చిత్రాలతో వినవచ్చు. వచనం పక్కన ఉన్న పుస్తకం గుర్తును తాకితే పూర్తి అధ్యాయం తెరుచుకుంటుంది.

తెలుగు స్వరాన్ని మార్చాలంటే **పఠన అమరికలు → తెలుగు పఠన స్వరం** కింద ఒక స్వరం ఎంచుకుని **స్వరం వినండి** నొక్కండి. ఈ అమరిక వచన పఠనానికి వర్తిస్తుంది. వీడియోల్లో స్త్రీ స్వరం ముందే రికార్డు చేసి ఉంది. పైభాగంలో **EN** నొక్కితే ఇంగ్లీష్‌లోకి మారుతుంది.

## On the phone

Vakyavanam is an offline Android reader for 64-bit ARM devices. The app requests no permissions. It opens in Telugu at Genesis 1 on first launch. It remembers the last reading position, language, bookmarks, text size, voice choice, speed, music and motion settings in private app storage.

- Tap Books and choose a testament, book and chapter. Tap a verse and then Listen to start at that verse. The active verse is highlighted. Tap the art to hide or show the card. The glowing points in Genesis open discoveries.
- Tap the clapperboard to open 88 narrated illustrated films across all 66 books. The first eight run for 30 seconds each and the other 80 for 18 seconds each. The speaker toggles the background music separately from narration. The book button opens the related chapter.
- Tap Topics to play 74 curated collections of illustrated verses. These are generated on the phone using the selected voice. Use the previous and next controls to move between verses, even when a collection crosses books.
- On the films page the green banner plays the selected chapter from the current verse. All 1,189 chapters have this mode. Choose the first verse to start at the beginning. Type a keyword or book name in Telugu or English to search locally. Scripture results show the first hit per matching chapter.
- Genesis has a distinct illustration for each of its 50 chapters. Other chapters use book covers and shared scenes. The films use moving illustrations, fades and lighting effects. The films and discovery notes are short retellings. Some passages of the full Bible are best read with a parent.
- Telugu narration uses a local neural model at 24 kHz. The first verse may take a few seconds to load and old words or names can sound different. If it fails to load, the reader tries an installed offline Telugu voice. The videos have a built-in Telugu voice track. English uses an offline Android voice and has a bundled meSpeak fallback which needs a working Android System WebView.
- After restoring the full release, the preview folder contains Android UI renders, including the animated reader, topic and video controls. A still image shows the player poster.

## Set up this checkout

This directory includes Java source, Android configuration, bilingual catalogues, media scripts and tests. The books, models, fonts, original images, video, music, prebuilt libraries and remaining notices are in the versioned source ZIP. Open [SHA256SUMS](SHA256SUMS) to verify the three public files. To build from a clone, run these commands from this directory with Python 3.10 or later.

```sh
python3 tests/catalog.py
python3 restore_assets.py
```

If you have already downloaded the full ZIP, use `python3 restore_assets.py /path/to/Vakyavanam-Android-Source.zip`. The script checks the entire archive before writing, restores only missing release assets and leaves existing source and local changes intact. To work from the standalone ZIP, extract it directly and go straight to the build steps.

## Build the Android app

Use Bash on Linux, JDK 21, OpenSSL, zip and the Android SDK with Platform 35 and Build Tools 35.0.0. Set ANDROID_HOME to the SDK directory and put the JDK on PATH. The restored project includes the media, model weights, Java bindings and arm64-v8a libraries. Minimum Android version is 8.0. The application ID is in.lohit.illustratedword.

```sh
bash build.sh
python3 tests/package.py
adb install -r out/Vakyavanam.apk
```

The first local build creates a signing key in .sign, or the directory set by KEY_DIR. Keep that directory private and back it up for your builds. The distributed APK is signed with the original Illustrated Bible key, which is excluded from this source archive. Android requires matching signatures for updates. Use a separate ARM64 test device for development if your phone has the distributed build. Uninstalling clears bookmarks and settings.

## Update the content

1. Add or replace a landscape WebP under assets/art. In assets/text/BOOK/CHAPTER.json set art.image_url to the local path, for example `/art/john-3.webp`. Keep art.id stable. Set art.focus between 0 and 100 to adjust the horizontal crop. Cover thumbnails are in assets/covers.
2. Each art.spots entry holds horizontal and vertical percentages, title, note and verse number. For Genesis update the matching list in assets/catalog/genesis-te.json for Telugu. The local prompt helper drafts text for an image generator using the chapter and optional scene description.

```sh
node scripts/prompt.mjs Genesis 8
node scripts/prompt.mjs --stdin "A river at dawn" < chapter.txt
```

3. Edit media/topics.txt to change reading lists. Each line contains a Telugu title, English title, references, cover key and keywords. Run `python3 media/topics.py` to validate all verses in both languages and rebuild assets/catalog/topics.json.
4. The eight Genesis timelines are in assets/catalog/films.json and films-te.json. The remaining stories are in media/stories.txt. Each row holds a book and chapter, three image keys, two titles and three captions per language. Run `python3 media/catalog.py` to generate assets/catalog/stories.json. Each book should retain at least one film. Changing a title or caption alone does not edit an MP4.
5. Render missing films on Linux with Python 3, NumPy, ONNX Runtime, libseccomp and FFmpeg with libass and libx264. Back up any film being replaced and move its old MP4 outside assets/films first. The renderer skips existing files. The sample range covers indices 0 to 87. Update the end index and test counts after adding a film.

```sh
python3 media/local_only.py python3 media/render.py 0 88 1
python3 media/verify.py
bash build.sh
```

The renderer generates a Telugu AAC track inside each H.264 MP4. Captions and the optional music are added by the Android player. The local wrapper blocks network access during rendering. Keep model and media entries uncompressed in the Android package for direct access.

## Tests

- `python3 tests/package.py` checks the archive, chapter and topic data, video count, model hashes, libraries and bundled assets. `python3 media/verify.py` uses ffprobe and FFmpeg to check stream types and lengths and decode each film. `node tests/voices.mjs` checks English fallback audio.
- For a desktop Telugu audio check, set DESKTOP_JAR to the Linux-compatible Maven com.microsoft.onnxruntime artifact onnxruntime version 1.31.0 and run `bash tests/bench.sh`. Its outputs are 24 kHz mono signed 16-bit little-endian PCM samples. Android uses the corresponding onnxruntime-android binaries.
- For UI tests set ROBO_JARS to the absolute path containing the offline dependencies listed in tests/jars.txt, including the instrumented Android 15 runtime and the classes from monitor and Espresso idling resource AARs. Run `bash tests/run.sh` after building. The JUnit and Robolectric tests cover compact and landscape views, language, topics, movies, bookmarks and navigation. They write screenshots to out/screens. Check hardware playback and installation on a physical phone separately.

## Credits

- [World English Bible](https://ebible.org/engwebp/copyright.htm), public domain, 66 books and 31,098 nonempty entries. World English Bible is a trademark of eBible.org.
- [Beblia TeluguBible.xml](https://github.com/Beblia/Holy-Bible-XML-Format/blob/master/TeluguBible.xml), Telugu BSI 1880, public domain, 31,102 entries. The two versions sometimes number verses differently. The reader selects the closest available verse on a language change.
- [Sajeeva Vahini](https://github.com/sajeevavahini/bibles) supplied the older Telugu transcription consulted for damaged entries including 2 Chronicles 35:27, Psalm 77:13 and Hebrews 13:25. The import script handles these and seven stray Latin letters. The additional reading fixes in scripts/reading-repairs.json remove embedded footnote numbers and damaged characters. To reimport, use `python3 scripts/import-telugu.py TeluguBible.xml` with the original XML at Git blob 8983ac5fd172501ba225db043a3a738c0b2f5a32.
- Telugu voices use [Indic Tiny TTS Telugu by Sulabh Katiyar](https://huggingface.co/sulabhkatiyar/indic-tiny-tts-telugu), with unmodified weights, and [AI4Bharat Rasa](https://huggingface.co/datasets/ai4bharat/Rasa) by Praveen Srinivasa Varadhan, Ashwin Sankar, Giri Raju and Mitesh M. Khapra, INTERSPEECH 2024, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Film narration was paced and levelled for the scenes. See assets/telugu/LICENSE.md and assets/notices/voice-credits.txt for model and Vocos details.
- Microsoft ONNX Runtime Android 1.31.0, Lucide icons and the fonts Noto Sans Telugu, Noto Serif Telugu, Fraunces, Nunito and Lora have notices in assets/notices. The English fallback [meSpeak](https://github.com/mikolalysenko/mespeak) and its GPL license are under assets/voice. The illustrations, film captions and instrumental accompaniment were created for this project.
