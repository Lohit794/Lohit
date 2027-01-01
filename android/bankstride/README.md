# Bankstride

[Open in your browser](https://lohit.daintytrillium128.chatgpt.site/play/bankstride) · [Download the Android APK](https://lohit.daintytrillium128.chatgpt.site/api/projects/file?project=bankstride&file=33f37376-c1d0-40bc-a549-2be6a650d905) · [Read the 30-day guide](docs/Bankstride-30-Day-Guide.pdf) · [Visit Lohit Studios](https://lohit.daintytrillium128.chatgpt.site/projects/bankstride)

Bankstride is a free, offline study app for Indian banking exams. Start with squares from 1 to 30. Learn a shortcut, follow three examples, try a timed set and finish with two minutes of revision. Miss a day? Use **Move to today** to bring the first unfinished lesson forward.

## Try your first session

1. Select **Start lesson** on Home. To change your name, exam goal or language, use the profile button.
2. Open **Practice** to revisit mistakes, play a 60-second sprint, or take a section or full Clerk-style mock. Two players can take turns on the same phone.
3. Search the **Vault** for squares, cubes, tables or conversions. Save useful formulas with the bookmark button.
4. Use **Analytics** to pick a weak topic for the next drill. The score is a study aid.

The common 30-day plan includes 14 days of speed maths plus quantitative aptitude, reasoning, English, banking and data interpretation. Extended practice adds 30 questions. The interface is in English. Telugu and Hindi explanations are available for the first lesson and selected maths questions. Current affairs notes are entered manually. This is an independent practice app. Consult the official exam notice for the pattern for your post.

## Run and test

- **Android 8 or later** with a recent System WebView. The signed prototype is version 1.0.1 (code 2). The APK contains its own content and needs no network permission. Links to RBI and PIB open in an external browser.
- **Web** runs from the same files in `app/src/main/assets`. Use `node build-web.cjs` to assemble a standalone HTML release in `build/`, or serve the assets folder with a static HTTP server for the multi-file version. Local file storage support varies by browser.
- **Checks** run with `node test.cjs` from this directory. They cover course structure, answer options, all 30 squares, review, errors, section sizes, scoring and rescheduling.

Progress, notes and preferences are stored locally. Browser and Android progress are separate. Clearing storage removes that copy. No accounts, user records, API keys or private signing files are bundled.

## Build from source

On Linux, install Android SDK Platform 35, Build Tools 35.0.0, JDK 17 or 21, and zip. Set `ANDROID_HOME` to the SDK directory and run `bash build.sh`. The script creates a local prototype key and writes `build/Bankstride.apk`. Keep your signing key out of Git. A differently signed APK cannot upgrade an installation in place. Android Studio can also import this project with Gradle 8.11.1 and Android Gradle Plugin 8.9.2.

The Java Activity serves packaged assets from a local HTTPS origin. The UI, quiz engine and saved state live in `app.js`. See `course.js` for the timetable, `items.js` for question generation and `extra.js` for additional puzzles and charts. DM Sans is bundled under the [SIL Open Font License](app/src/main/assets/fonts/OFL.txt).
