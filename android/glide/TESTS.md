# Verification of the supplied builds

## Passed

- 55 host checks for the direct command parser, language aliases, literal dictation, sequencing, review rules and blocked requests.
- Six Android 16 Robolectric tests for the start screen, language switching and intents, service lifecycle, visible-text and password filtering, review of taps and typing, cancellation after a screen change, stopping queued commands, simulated Telugu speech input and local AI.
- The native engine ran on the build computer. Using the packaged model and simulated Android environment, it selected the third choice (Battery) for a battery-usage task, extracted 09:45 from a sample train listing and answered a simple arithmetic question. These are smoke tests. They do not measure general accuracy.
- Both APKs passed Android SDK apksigner verification and zipalign checks at 16 KB alignment. Their compiled code, native libraries and shared app resources match. The full package also includes the verified model. Signature metadata differs.

The signing certificate SHA-256 is 5ffae852abb3fdf59fbd9ebbc37819cc70c0246cda83effc68e17b6666607e07.

## Still unverified

Full Android device emulation did not complete startup reliably in the build environment. No physical phone was connected. Installation, cross-app overlays on vivo OS, OEM power management, actual speech recognition, real-world latency and model performance on ARM hardware remain unverified. The simulated checks do not guarantee installation or device-specific compatibility.

## Device smoke test

1. Open Glide and try Type → Open Settings → Run before enabling any service.
2. In the full build, use Ask offline with a short question. Check whether the model prepares and returns a reply without an account.
3. If comfortable granting Accessibility access, start a session. Tap the wing, choose Type and enter “Open Settings then tap Display”. Review the highlighted target. Cancel to leave it untouched.
4. Try Read on a non-sensitive page. Choose the language matching an installed offline voice. If speech is unavailable, the visible text should remain readable.
5. Choose Numbers, pick a control, then change screens before confirming. The original action should be cancelled.
6. Stop the session and check that the floating wing disappears. Turn off the service in Android Accessibility if no longer needed.
