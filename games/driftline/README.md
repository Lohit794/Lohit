# Driftline 2.0 • Port Azul Afterglow

An original single-player 3D crime-action game for landscape phones, built with the standard Godot 4.8 editor and GDScript. Drive along Coral Beach at sunset, chase a pirate radio signal through downtown, and get the evidence out of South Harbor. The story has ten short jobs and an ending. You can keep exploring after the final scene.

## Build from this repository

Run these commands in this directory before opening the project in Godot 4.8. Use Python 3, NumPy and FFmpeg with the libvorbis encoder. The material installer downloads 27 CC0 images listed in [MATERIALS.md](MATERIALS.md) and checks each against the original release. To work offline, supply `--cache /path/to/Driftline/art/pbr` from an existing source archive. The score tool generates original audio locally.

```sh
python3 -m pip install numpy
python3 tools/materials.py
python3 tools/score.py
godot --headless --import
godot --headless -- --test
godot --editor project.godot
```

The Android and iOS packaging notes below refer to the separate release builds. This Git checkout omits the APK, Xcode export, texture downloads and generated audio. See [ASSETS.md](ASSETS.md) for the credits.

## Updating from Driftline 1.0

Save in the original app, close it and open Driftline-2.apk. Choose **Update** when prompted. Both supplied releases use the same signing identity and package ID. Tap **Continue** to resume. Keep the original installation in place to preserve your save. A copy built with a different signing key will need its own package ID. This Android release is 63.0 MB and includes all 27 new surface maps in mobile texture format.

## Play on Android

1. Open the separately supplied **Driftline-2.apk** on a 64-bit ARM phone with Android 7.0 / API 24 or newer and OpenGL ES 3. Actual performance depends on your chipset and current temperature. No computer, assets folder, expansion file, account or network connection is needed to play.
2. Choose Install in the Android package installer. If the system asks, grant install permission only to the file manager you used to open this APK. You can turn it off again after installation. Leave normal Android security checks enabled.
3. Open Driftline horizontally. Choose **Start story** or **Free roam**. Tap **Skip** to go directly to the first objective. Walk up to the orange coupe and tap **Enter**. Hold **Gas**, steer north along the beach to the gold ring, and turn left at the second junction to reach Sol.
4. Tap the three horizontal lines at the top right to pause. Choose **Jobs** to continue after each mission. Use **Save** before leaving or **Load save** to restore your latest checkpoint. The game also saves at objectives, approximately every 22 seconds of play, and when Android suspends it. Starting Free roam with an existing save drops the current job but keeps completed missions and inventory. Choose Continue to preserve an active job.
5. The game defaults to Medium. For more speed, select Settings, then tap Graphics until Low appears. Turn on the FPS counter to measure your own phone.

### What to try first

- For a fast lap, choose **Free roam**, open the minimap, then tap **Palm Keys**. Move north a few steps beside the turquoise coupe until the button changes from Shop to Enter. Tap Enter. Go west for three blocks, then turn north onto the circuit at the black and white finish line. Choose **Phone > Jobs > Crown Circuit**. Drive east first, then left around the stands. Each of the five timed splits has its own clock.
- For an airport pickup, use the cab on Coral Beach and start **Last flight**. After picking up the crew, cross the eastern bridge and head west along the terminal frontage. Look beyond the building for the aircraft. Aircraft are scenery.
- For a boat trip, choose **Offshore express** and board the launch at the central harbor pier. Follow the gold markers west around the coast and north into the Palm Keys marina.
- Open the map in free roam with no wanted stars to travel instantly between Coral Beach, Palm Keys and Azul International. Your current vehicle stays where you left it. Four road bridges also connect the three islands.
- The original ten story missions, **Coastal time trial**, **Late checkout** and **Harbor lockbox** remain available.

### Frame rate and graphics

Tap **Phone > Settings > FPS target** to cycle 30, 60, 90 and 120. The default target is 60. Your display refresh setting, battery mode, graphics load and temperature affect actual FPS. Turn on **FPS counter** to see both frame rate and 3D render scale. On a mid-range phone start with Low, 60 and Adaptive resolution on. Raise Graphics one step at a time while checking night driving in the rain. High and Ultra are demanding.

| Preset | 3D resolution range | Sun shadow range | Traffic / pedestrians | Antialiasing |
| --- | --- | --- | --- | --- |
| Low | 48–62% | Off | 9 / 14 | Off |
| Medium | 56–80% | 58 m | 14 / 22 | Off |
| High | 67–93% | 96 m | 18 / 28 | 2× MSAA |
| Ultra | 77–100% | 134 m | 18 / 31 | 4× MSAA |

Adaptive resolution checks the average frame time every 2.45 seconds during mobile play. Switching it off fixes the render scale at the preset maximum. The HUD keeps its own resolution. Physics runs at 60 ticks per second, with interpolated movement for the player and vehicles. The visual effect of changing the frame limit depends on how many frames your phone can draw.

The release APK is arm64-v8a, signed with its own installation key. Its manifest declares no permissions, including no INTERNET permission. It contains the engine, project, local music and licenses. A self-built copy has a different signing identity. Give a test build a separate package ID before installing alongside this release. Removing the app can erase its save.

## Controls

| Action | Touch | Desktop during development |
| --- | --- | --- |
| Run / walk / swim | Push the movement stick fully or partly | WASD or arrows |
| Look | Swipe on unused space | Hold the right mouse button and drag |
| Enter, board, exit or shop | Tap the nearby action. Slow down to exit | E |
| Jump / vault | Approach a crate, face it and tap Climb. In the open the same control jumps | Space |
| Punch / shoot | Tap the weapon panel to select fists, pistol, SMG or shotgun. Hold the large target button | Q to cycle, F to attack |
| Aim / reload | Hold Aim to zoom. Tap Reload or fire on an empty magazine | Shift / R |
| Steer / accelerate | Move the stick horizontally and hold Gas. The vertical axis also controls throttle | A/D and W |
| Brake / reverse / slide | Hold Brake to stop, then keep holding to reverse. Slide lowers traction | S and Space |
| Chase camera | Tap View while riding to switch between standard, close and wide | V |
| Radio | Tap the speed panel or use Phone, Radio | Q in a vehicle |
| Pause or open phone | Menu at top right. Use the X to go back | Tab or P, Escape to go back |
| Map and jobs | Tap minimap, job banner or Phone | M and J |

With the phone in the position you normally use, enable **Gyro steering**. Tilt left or right to steer. Switch it off and back on to recalibrate. The stick still works without motion hardware. Settings also control aim assist, camera speed, left-handed layout, effects and music volumes, time and weather.

## Finding your way

- Gold marks the mission. Tap the full map to set a cyan waypoint. White dots indicate the seven marinas. Red marks indicate patrols or enemy crew. The map is north-up. It shows straight-line bearings. Use the bridges to cross between islands.
- The green health bar and blue armor bar sit under the map. The nearest supply kiosk can be marked in the phone. Approach a $ sign on foot to heal, buy armor and ammo, change tops or buy three ranks of engine upgrades.
- Shooting, hurting civilians, taking a moving car or triggering a heist raises heat. Patrols pursue you. Roadblocks begin at three stars. Break sight and get away from nearby units. Heat starts draining after six seconds without a nearby sighting. If you black out, return to the beach for up to $100 and restart the job.
- The bolt bike and cab are near the spawn. Approach the end of a pier to board a boat. Exit close to a marina to step onto shore, or swim back if you leave farther out. Stay on water while piloting.
- The gold chevron marks the current destination. Stand by a lockbox on foot until the gold progress bar fills. For the crate job, move to one step from the green crate and use Climb. For combat jobs aim at the red shirts. Destroying a vehicle is unnecessary.
- Timed splits have individual deadlines. Miss one and restart from Jobs. Side jobs can be repeated between story missions. Only one contract runs at a time.

## Build an APK without a network connection

The source uses the built-in APK exporter. There are no add-ons, external resource packs, Gradle downloads, cloud services or game dependencies to fetch. Install or transfer the following build tools **before** disconnecting. They are development tools and are not included in the project ZIP.

### One-time preparation on a desktop

1. Use [Godot 4.8 stable, standard edition](https://godotengine.org/download/archive/4.8-stable/). Download or transfer the matching standard export templates. The exact template file used was Godot_v4.8-stable_export_templates.tpz. Its SHA-256 is b8469c093e25fab3b78c8e3e12474cd962550116ba363eac7bb83adc9c730c78.
2. In the editor, choose **Editor > Manage Export Templates > Install from File** and select the TPZ. Verify the current version lists 4.8.stable.
3. Install the Java and Android SDKs using the Android setup link in Godot 4.8's Export dialog while online, or copy a prepared SDK for the same host OS and CPU. For manual setup use OpenJDK 17 as recommended by Godot. This release was exported on Linux with Java 21. In Android SDK Manager include these components.

| Component | Version |
| --- | --- |
| Platform-Tools | Installed, tested with 37.0.3 |
| Build-Tools | 36.1.0 |
| Android SDK platform | Android 36 |
| Command-line Tools | latest, in cmdline-tools/latest |
| NDK, side by side | 29.0.14206865 |
| CMake | 3.22.1 |

For an **online staging machine only**, the Android SDK command-line manager can install the set with the following command. Accept the tool licenses on that machine if you agree to them. No SDK manager commands are needed for the offline export.

```sh
sdkmanager "platform-tools" "build-tools;36.1.0" "platforms;android-36" "cmdline-tools;latest" "ndk;29.0.14206865" "cmake;3.22.1"
```

4. Extract the complete Driftline folder, open Godot, choose Import and select its project.godot. Let the import finish. Under **Editor > Editor Settings > Export > Android**, set Java SDK Path to the JDK root and Android SDK Path to the SDK root containing platform-tools. Do not point the settings at the bin folder. A personal debug keystore is normally generated by the editor. If one is missing, generate it locally in a private, writable folder outside the project and assign it under Android debug settings.

```sh
keytool -genkeypair -keystore debug.keystore -storepass android -alias androiddebugkey -keypass android -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug,O=Android,C=US"
```

The example credentials are for local debug installs only. Keep all personal release keys and passwords outside the source archive.

### Offline build

5. Disconnect the computer from the network. Open the project and press F6 on PortAzul.tscn or F5 for the full game. Open **Project > Export > Android**. Keep the APK format, ARM64 enabled, Gradle Build off and permissions off. For a separate test install, set Package > Unique Name to a unique value such as com.portazul.driftline.dev.
6. Choose **Export Project**, select a folder outside Driftline, enable **Export With Debug** for your personal test build and save as Driftline-local-debug.apk. A phone does not need to be connected for this step.
7. Alternatively, put Godot on PATH. From the folder containing project.godot run these commands. On Windows replace godot with the path of the Godot console executable if necessary.

```sh
godot --headless --import
godot --headless --export-debug Android ../Driftline-local-debug.apk
```

The optional helper runs the smoke, road and full-lap tests and checks the exported archive using only Python 3.9+ and the configured editor.

```sh
python3 tools/build_offline.py --test
```

For a nonstandard executable path add --godot followed by the quoted path. For a release, generate your own signing identity using keytool in a secure folder, supply the keystore path, alias and password under the Android preset's Release fields, then disable Export With Debug. The supplied APK's private key is excluded. Preserve your own key for upgrades.

```sh
keytool -genkeypair -keystore my-game.keystore -alias driftline -keyalg RSA -keysize 3072 -validity 10000
godot --headless --export-release Android ../Driftline-local-release.apk
```

8. Copy the APK by USB. Open it on the phone or use adb on a development device with USB debugging already configured. Use the Android SDK Build-Tools directory for apksigner, aapt and zipalign, and platform-tools for adb.

```sh
apksigner verify --verbose ../Driftline-local-debug.apk
aapt dump permissions ../Driftline-local-debug.apk
zipalign -c -P 16 4 ../Driftline-local-debug.apk
adb install -r ../Driftline-local-debug.apk
```

### iOS

The separate Driftline-2-Xcode.zip archive contains the pre-exported, unsigned project, release game pack, iOS framework libraries and app icons. Extract the entire archive to a Mac with Xcode and the iOS SDK. Open DriftlineMobile.xcodeproj. Choose the app target, Signing & Capabilities, automatic signing and your own developer team. Supply a unique bundle ID, choose your paired iPhone or iPad and use Product > Run. Provisioning may need network access. The game works locally after installation. The target is iOS 15 or newer, ARM64.

To regenerate the project from source, use Godot 4.8 on macOS with the matching templates. Choose Project > Export > iOS. Supply your actual Apple Team ID and bundle identifier. Export to a fresh folder outside this project using a different basename, such as DriftlineMobile. Keep an NSMotionUsageDescription explaining optional tilt steering. Open the Xcode project and sign it. No Apple credentials or signed IPA are provided.

## Source map

| Location | What to edit |
| --- | --- |
| project.godot, PortAzul.tscn | Boot scene, landscape window, input sensors and renderer selection |
| export_presets.cfg | Android and iOS package, export and permission settings |
| src/game.gd | Main loop, camera, player, weapon stats, money, options and local persistence |
| src/city.gd | Seeded city, 100 blocks, collision grid, high-rises, Tin Row, piers, highways and shops |
| src/islands.gd | Palm Keys, airport, bridges, track, stands, aircraft and wind farm |
| src/surfaces.gd | Offline surface maps and graphics detail parameters |
| src/vela.gd | Close-range coupe body, wheels and paint |
| src/geometry.gd | Batched indexed mesh builder |
| src/models.gd | Procedural people, clothing, guns, vehicle shapes and animation poses |
| src/drive.gd | Traffic, player vehicle handling, vehicle interaction, chases and roadblocks |
| src/crowd.gd | Pedestrian reactions, hostile crew, passenger spawns and aim targeting |
| src/contracts.gd | All story dialogue, cutscenes, objective state, payouts, time trials, taxi and heists |
| src/hud.gd | Touch input, desktop controls, HUD, map, phone, accessibility and title screen |
| src/sky.gd | Sun, world environment, time/weather updates and quality tiers |
| src/sound.gd | Local radio, engines, sirens and effects |
| shaders/ | Horizon, lens, road, sea, trim, walls, enamel and surfaces |
| audio/ | Three Vorbis radio loops and twelve WAV effects, with import settings |
| art/ | Original SVG launcher icon, two embedded fonts and 27 JPEG texture maps under art/pbr |
| licenses/ | Engine, third-party notices and font licenses |
| tests/ | Gameplay checks, timed driving, performance and screen capture harnesses, excluded from the APK |
| tools/ | Optional offline build helper, APK asset checks and soundtrack generator, excluded from the APK |
| ASSETS.md, MATERIALS.md, QA.md | Asset sources, use terms, validation results and hardware test plan |
| FILES.txt | Complete relative file inventory, including import metadata |

The .godot cache is regenerated locally. Keep .import, .uid and both .gdignore files. The game uses a private user://port_azul.cfg with a .bak fallback. It stores mission stage, inventory, player location and the current vehicle. Traffic, distant parked vehicles, enemies and ambient animation are recreated. Loading during a guard encounter restarts that encounter. There is one local save slot.

## Scope

Port Azul is an original stylized low-poly city, with approximately 3.23 square kilometres of land plus navigable water, exterior streets and short radio-dialogue cutscenes. It uses a simplified vehicle model with traction, steering, lateral slip, braking, bike lean and boat drag. It does not simulate individual suspension components, deformable bodies or full fluid dynamics. Driving, police behavior and missions are designed for short mobile sessions. Building interiors are scenery.

The default mobile performance target is 60 FPS. Low reduces render resolution, traffic, shadows and effects. Medium adds sun shadows, glow and speed-dependent radial blur. High adds multisampling, an eight-sample screen-space ambient occlusion approximation and six-step local fog integration. Ultra extends the view distance to 825 m. Wet roads use an analytic reflection of the block pattern with normal specular lighting. They do not mirror every moving object. Fog and blur are mobile approximations. Rendering scale adapts during play. A real handset is needed to confirm performance, thermal behavior and motion input.

## References

- [Godot 4.8 release files](https://github.com/godotengine/godot-builds/releases/tag/4.8-stable)
- [Godot Android export](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_android.html)
- [Godot iOS export](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_ios.html)
- [Android SDK tools](https://developer.android.com/tools/sdkmanager)
