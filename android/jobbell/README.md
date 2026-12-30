# JobBell for Android

[Signed APK](https://lohit.daintytrillium128.chatgpt.site/api/projects/file?project=jobbell&file=0832eacb-ffb9-49d0-873c-894bc6663dd9) · [Source ZIP](https://lohit.daintytrillium128.chatgpt.site/api/projects/file?project=jobbell&file=57583ee6-26c8-49f8-9d31-64b2ec4eae0a) · [Project page](https://lohit.daintytrillium128.chatgpt.site/projects/jobbell)

JobBell checks Indian recruitment listings and keeps a personal calendar on your device. It has no registration screen, paid API requirement or server to set up. The app is independent of the organisations it lists.

## Start using the app

1. Install the signed APK on Android 8 or newer with an up-to-date Android System WebView. Open JobBell and allow notifications.
2. Open **Alerts** and tap **Send test alert**. If nothing appears, check Android notification settings for JobBell and its reminder channel.
3. Choose the categories and daily summary time. Leave keywords empty for all selected categories. A comma separates alternatives. For example, `IBPS PO, RRB NTPC, ECE` matches any of the three searches. Words inside a search must match together.
4. Bookmark a job to keep it in **Saved**. Use **+** for another vacancy or exam. Use **Mark applied** after submission. Application reminders stop for that job. Exam reminders continue when a date is known.
5. Select **Ask AI about this job** in a job's details or open **Assistant** and ask a question in English or Telugu. Examples include “Which bank jobs close this week?” and “రైల్వే ఉద్యోగాలు చూపించు”.

## How dates and alerts work

- All schedules use Indian Standard Time. The default daily summary is set to 9 AM. Application opening reminders run on the start day. The default deadline and saved-exam reminders are three days before, one day before and on the day. Seven days before is optional.
- New listings and date changes are grouped after successful refreshes. The first included snapshot acts as a baseline. The app retains up to 15 recent alert summaries. **Only saved jobs for reminders** changes the date reminders. Use **New jobs** to control discovery alerts.
- The phone schedules an online check about every six hours, with another check on launch if the prior attempt is old. To refresh manually, tap the circular arrows. Android can delay background work, particularly under battery restrictions. Reopen the app after a force stop.
- A posting date is distinct from the application start date. The app omits unavailable dates. Opening or saving a FreeJobAlert listing can fetch its article to look for a labelled start date and recruitment links. The app does not invent dates for missing fields. Private openings can close without a public deadline.
- **Alerts → Sources & update times** shows the last successful retrieval or the original snapshot date. Data may be incomplete or stale when publishers change their websites or block access. Saved entries can remain after a listing disappears. Verify eligibility, cutoff times and extensions with the recruiting organisation. Apply early.

## Sources and privacy

The original 30 December 2026 snapshot includes 507 unique listings. It includes 330 with closing dates, 39 with start dates or projected starts, and several tentative exams. The counts change with the calendar and every successful sync.

The 11 automatic sources are [IBPS](https://www.ibps.in/recruitment/), [UPSC](https://www.upsc.gov.in/exam-notification/), the FreeJobAlert [banking](https://www.freejobalert.com/bank-jobs/), [railway](https://www.freejobalert.com/railway-jobs/), [Andhra Pradesh](https://www.freejobalert.com/ap-government-jobs/), [engineering](https://www.freejobalert.com/engineering-jobs/) and [national](https://www.freejobalert.com/government-jobs/) indexes, and the India listings of Stripe, Groww, Okta and Rubrik through [Greenhouse](https://docs.greenhouse.io/job-board.html). The [UPSC annual calendar](https://www.upsc.gov.in/examination-calendar/) and [OICL notice](https://www.orientalinsurance.org.in/careers) supplement the feeds. The app links directly to source pages. FreeJobAlert is a third-party index. The tracker does not cover every employer, state, exam or corrigendum.

The offline assistant uses a linear support vector classifier trained on 1,240 short question examples. It combines word and character features with listing filters, date arithmetic and bilingual response templates. It is specialised for job search, checklists and study guidance. It can misunderstand questions. It cannot verify personal eligibility, read arbitrary PDFs or submit applications.

Searches, saved jobs, custom notes and settings remain on the device. Chat history is held in memory. Network requests go directly to the listed feeds and selected articles. External notices open in the device browser. No analytics, account, contacts, location or file access is required. Clearing app data removes the local tracker.

## Build from source

Use Linux or macOS with a full JDK 17 or 21 on PATH and the Android SDK platform 35 and build tools 35.0.0 installed. Set ANDROID_HOME. Run the following commands from this directory.

```bash
read -rsp "New local signing password " JOBBELL_PASS
export JOBBELL_PASS
./build.sh
unset JOBBELL_PASS
```

The script creates a local signing key unless JOBBELL_KEYSTORE points to an existing one. Keep the private key and password safe. The distributed signing key is excluded. A newly signed build requires a different application ID for side-by-side installation or removal of the previously signed app. Removing the app also removes saved data. The signed output appears under build/JobBell.apk.

The project uses the Android framework, local HTML/CSS/JavaScript, the included jsoup 1.18.3 JAR and DM Sans. License notices are in assets. The assistant model is included. To retrain it, run `python3 tools/train.py` with NumPy and scikit-learn installed.

## Checks

After building, run `./test.sh` to run Robolectric tests with the compiled resources at Android API 35. The first run uses curl and Python 3 to download test dependencies into build/test. The tests cover activity and bundled asset loading, permissions, notification scheduling and delivery, keyword filters, and tracking state changes.

For screen tests, install Python Playwright and its Chromium browser, or point CHROME to a compatible Chrome headless shell. Run `./test.sh ui`. This runs the Android tests and drives the web interface with a substitute bridge at three mobile viewport widths. The screen checks use a snapshot fixed to 30 December 2026. Physical-device battery policies and network restrictions still need a device check.

The optional FeedCheck and Seed Java utilities in tests are for developers who review changes to source formats. FeedCheck reads cached response bodies named after the keys in Feeds.SOURCES, with a .dat extension. Its arguments are the cache directory and output JSON path. An optional third argument of fetch requests missing feeds. Seed reads an all.json file in that directory and writes the snapshot. It takes the directory, ISO date and capture time in milliseconds. The separate 2027 calendar and OICL facts in Seed must be reviewed before producing a future snapshot.
