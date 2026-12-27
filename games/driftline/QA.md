# Driftline 2.0 verification

## Verified here

- Godot 4.8 stable for Linux imported a source copy with its .godot cache removed. The included Python helper executed the tests and produced a new debug APK from the installed templates and local SDK.
- The exported Android release passed APK ZIP integrity, zipalign with 16 KB native library alignment checking, and apksigner v2 and v3 checks. The manifest contains a launcher alias, landscape activity, ARM64 native libraries, API 24 minimum and API 36 target. No uses-permission entries were present.
- The separate Godot test runner launched the compiled resource files extracted from the release APK. Nine simulated screen touches started the story, skipped a scene, entered the car, opened the phone and settings, changed the quality preset, returned to the phone, saved and loaded. It restored the first mission in a car with High selected. This checks the packed game scripts on the desktop runtime.
- An additional 20 simulated taps and a joystick move traveled to both expansion areas, entered a coupe, changed the chase camera, switched to Ultra and a 120 FPS ceiling, enabled the FPS counter, started the circuit, saved and loaded. The restored state included the car, camera, graphics, frame limit and mission. The Mesa driver expanded the Android ETC2 textures to RGBA8 on the desktop.
- A version 1.0 save was created using the earlier game source in an isolated data directory. Version 2.0 recovered story progress, the active intro, the car, armor, money and quality. New options defaulted to adaptive rendering at 60 FPS. Both released APKs have identical signing certificate fingerprints and package IDs. Installation over the earlier build has yet to be tried on a device.
- The smoke suite passed 227 checks. It relocates the player to checkpoints to exercise the 40 story stages and 29 side-job stages. It also checks weapon use, reloading, damage, shop purchases, steering, police pursuit, evasion, vehicle interaction, jumping, climbing, the four quality levels, four frame limits, travel restrictions, land at bridge crossings, radio selection and recovery from a damaged primary save. It does not play every route end to end.
- A second test completed mission 1 by using steering, throttle and brake inputs for 246 metres through active traffic. It enters the starting car and drives both objectives without teleporting.
- A third route test started at the Crown Circuit line, checked all three chase cameras, drove a lap using steering and pedal inputs and finished all timed checkpoints. It covered 1,592 m in 60.48 simulated seconds and earned $1,650.
- The OpenGL compatibility renderer drew the city, title, cinematics, touch HUD, phone, map, settings, driving, wet night streets, fog and boat view on Linux with Mesa software rendering. Views were checked at 1280 by 720 and 1500 by 675. The gallery captures can be recreated in the editor build with the command below. Create a sibling directory named build first. A working graphical display is required.
- The iOS export generated an Xcode project, release PCK, app icons and iOS libraries. All iOS framework binaries listed in the supplied property lists and all named icon files were checked. The team is blank for local signing. The Linux exporter cannot compile, sign or install an iOS app.

## Comparing performance

The route timing script drove the same 246 m first mission on both versions, alternating between versions for three runs each with the Godot 4.8 Linux editor in headless mode. Both versions finished all three drives at the same coordinates in 1,016 ticks. The measurement covers the game simulation in each physics callback. It excludes drawing, display latency and startup.

| Build | Three mean simulation times per tick | Median |
| --- | --- | --- |
| 1.0 | 579.3, 571.5, 590.1 microseconds | 579.3 microseconds |
| 2.0 | 289.2, 293.6, 294.8 microseconds | 293.6 microseconds |

The median fell by about 49%. The main changes were local traffic queries, less work on distant models and cached lists of nearby parked vehicles. This is a CPU comparison on the build host. Mobile frame rates also depend on GPU load, the display and thermal limits.

The second benchmark used a fixed camera by the beach at 800 × 450 under Mesa llvmpipe with adaptive scaling off on desktop. Each preset had six warmup frames followed by 12 sampled frames. Results vary on a shared machine.

| Preset | Draw calls, old → new | Primitives, old → new | Desktop software draw time, old → new |
| --- | --- | --- | --- |
| Low | 232 → 202 | 91,826 → 72,954 | 42.0 → 30.5 ms |
| Medium | 324 → 264 | 169,274 → 113,192 | 52.8 → 42.3 ms |
| High | 343 → 299 | 204,984 → 138,656 | 109.3 → 111.1 ms |

High added map detail and took slightly longer on this software renderer. Ultra is new in this version. These results cannot establish an Android or iPhone FPS figure.

## Reproduce the checks

Run these commands from the project folder. Use the standard Godot editor, not a release template. Use an isolated desktop test profile for the benchmarks. The gameplay tests and gallery use a separate save filename. The export test uses the normal save slot in the profile in which it runs.

```sh
godot --headless --import
godot --headless -- --test
godot --headless -- --test --drive
godot --headless -- --test --circuit
godot --headless --script res://tests/route_timings.gd
godot --resolution 800x450 --audio-driver Dummy --script res://tests/benchmark.gd
godot --resolution 1280x720 -- --capture
```

Expected test messages include 227 checks with 0 failures plus ROAD TEST PASS and CIRCUIT TEST PASS. The camera gallery is separate from the tests. It writes PNG files outside the project in ../build.

### Optional Android resource test on Linux

For a release you trust, use the standard desktop Godot 4.8 executable with a working graphical display. From the project folder, run the following command with the path to the APK. The check makes separate temporary save profiles and reads the packed assets. It runs the 9-touch story test and 20-touch expansion test. A software driver can warn about expanding ETC2 to RGBA8. The Android activity and the phone hardware require separate device tests.

```sh
python3 tools/check_apk.py ../Driftline-2.apk
```

## Test on a device

No Android or iOS handset was available. Neither real-device FPS nor battery, tilt calibration, pause behavior or on-device audio was measured. Native Xcode compilation and signing remain unverified.

1. Install, switch on airplane mode, start the game, enter a car and run a story objective. Listen for music and effects. Try restarting while offline.
2. Drive in heavy downtown traffic for five minutes with the FPS counter visible. Repeat under rain at night with police. Compare Low and Medium after the phone warms up. The 60 FPS target is 16.7 ms per frame.
3. Check dual-thumb steering, gas and brake, then left-handed mode, gyro calibration and aiming on the same screen. Verify the UI clears the camera cutout.
4. Save near a kiosk and again in a boat, switch apps, then reopen and load. Check the mission, vehicle, inventory and appearance. Finish at least one timed job.
5. On iOS, compile and run the separate Xcode project with your own signing team. Test graphics on the mobile renderer and motion input on the device.

## Release identification

- Package — com.portazul.driftline
- Android release APK — 63,008,878 bytes
- APK SHA-256 — d22059cba210d12e1f4344e61ace05a73b1c440b10f513dd7604acebc3a2ce3f
- Signing certificate SHA-256 — 3b3f9dafbec4024182581e2c00ccffa853e344dcd2e792ef61c446154cfcbbaa
