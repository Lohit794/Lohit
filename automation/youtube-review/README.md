# YouTube review queue

Two ways to review an upload before it reaches YouTube. [Start.html](Start.html) is an offline setup guide that opens in a local browser. This source snapshot contains no account credentials, video files, or active schedules.

* **Apps Script** uses a private Drive folder and a Gmail reply for each video. See [Google](Google) for the script and permissions.
* **Desktop** uses a local Python preview with an explicit confirmation. See [Desktop/SETUP.txt](Desktop/SETUP.txt).

The example is scoped to the original channel. Review the channel ID and handle checks in both implementations before configuring your own account. Keep OAuth files and refresh tokens outside this repository. Use one workflow per video.

## Offline checks

```sh
node Tests/check.cjs
python3 Tests/test_desktop.py
```

These checks use simulated services and a local preview. No upload or Google authorization is needed.
