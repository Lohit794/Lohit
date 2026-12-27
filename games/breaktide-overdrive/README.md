# Breaktide Overdrive 3.0

Breaktide Overdrive is an original offline first-person demolition game. Use a jet pack and a grappling hook to get around three island districts. Blast the lower floors, break rooftop power cores and set off chain reactions. There is no multiplayer service, login, ad SDK or network permission.

## Start with the source

Run `bash tools/test-logic.sh` with a C++17 compiler to exercise the gameplay and UI logic without an Android SDK, OpenGL context or baked textures.

For a playable build, generate the asset files on Linux before packaging. Use Node 24, npm, curl, g++ and OpenMP. The art step renders the font atlas, signs and smoke, then imports the three skies and five CC0 materials credited in [assets/Credits.txt](assets/Credits.txt). It can take several minutes.

```sh
npm install
npm run art
bash build-android.sh
```

For an offline art build, set `MATERIAL_DIR` to a folder with the original HDR and JPG files listed below. Optionally set `FONT_BASE` to the root of a local font tree as described in [tools/type.cjs](tools/type.cjs). Use `bash tools/art.sh --local-only` to rebuild just the font, sign and smoke assets. The standalone logic test and offline art step are separate from the Android and rendering tests.

## New in Overdrive

- Use the magnetic glove to lift a parked car, a fuel tank or even a section of a tower. Throw it at another building to open a gap in its supports.
- Sling Run gives you 90 seconds to launch objects through floating rings. Each district has its own record. Later rings move up and down and shrink.
- Tap the time control in Free Play to see a collapse at quarter speed. Unsupported floors can split into groups and knock pieces out of nearby towers as they fall. Rubble remains on the ground for the rest of the round.
- Tap Clear or Rain on the main menu to switch the weather. The game saves your choice on the device.

## The city

Solar Quay, Copper Reach and Ion Heights each have 36 blocks. The city has an elevated tram, crushable spans, towers up to 21 storeys, roof equipment, street signs and parked cars. Try breaking the support below the passing tram or grappling to a roof and firing Skyfall at the power core. Damage to a tower can isolate an entire section. Detached pieces tip and fall, leaving debris and scorch marks.

The renderer uses three 4096 × 1024 sky panoramas, five packed 2048 × 2048 surface maps, 16 sign designs, simulated smoke and fire sprites, and beveled machinery. Shader effects include parallax inside windows, sky reflections, wet pavement, filtered sunlight shadows, contact shading, bloom and edge smoothing.

## Play

The app targets Android 8.0 and higher, OpenGL ES 3.0 and a landscape touch screen. It includes arm64-v8a, armeabi-v7a and x86_64 libraries.

1. Open `Breaktide-Overdrive.apk` on Android and follow the system installer. If the earlier signed Breaktide app is already installed, choose Update to retain local progress.
2. Choose Free Play, Contracts, Blitz, Drone Siege or Sling Run. Use the arrows in the lower right to change districts. Each of the nine contracts specifies its own district.
3. Try Sling Run first. Tap Play, tap Lift while facing the car, aim at the glowing ring and tap Throw. Aim at a wall to take a piece of a building for the next throw. If nothing is in reach, Sling Run supplies a practice weight.
4. In Free Play, hold the large crosshair button to fire at the lower floors of the Sunline building in Solar Quay. Turn right toward the elevated track to find the tram.

| Control | Action |
| --- | --- |
| Left thumb | Drag to move. The stick follows your thumb. |
| Right thumb | Drag to aim. You can drag on the fire button too. |
| Large crosshair | Hold to repeat shots. All six tools have unlimited ammo. Tap to launch an object you are carrying. |
| Lift / Throw | Tap once to pick up an object. Aim, then tap again to throw. |
| 1x / 1/4 | Toggle quarter speed in Free Play. |
| Two upward arrows | Hold to lift off and release to recharge. The cyan ring shows remaining fuel. |
| Hook | Aim at a roof or wall and hold to pull yourself closer. |
| Tool name | Choose a different tool. The game pauses while you choose. |
| Pause | Resume, restart, open settings, see the controls or return to the menu. |

In Blitz, keep a combo alive for a higher score. In Drone Siege, keep moving when a drone locks on. Every fifth drone restores one health segment, up to five. Settings, best scores and completed contracts are stored locally. An unfinished round can pause in memory, but it is not saved across process restarts.

## Frame rate

All three presets request the highest supported refresh rate at the active display resolution. During play, the live FPS readout appears next to Pause.

| Preset | How it works |
| --- | --- |
| Ultra (default) | Starts at up to 1440 pixels high, with full shading, and adjusts the scene resolution to maintain motion. |
| Max FPS | Starts at up to 900 pixels high, uses a single filtered shadow lookup and skips screen-space contact shading. Scene resolution adapts under load. |
| Native | Keeps the 3D scene and interface at display resolution with full shading. |

The interface stays at display resolution in all three modes. Use the gear on the title screen or Settings in the pause menu to switch.

The game has no fixed 60 FPS limit during play. The FPS readout counts game frames submitted over elapsed time. Actual frame rate depends on the hardware, system settings, temperature and scene. Menus refresh less often. The renderer batches instances, skips objects outside the camera frustum or hidden behind intact buildings, and reuses the city shadow map until the scene changes. Physics advances in steps of at most 1/120 second. Debris and collapsing groups have independent limits.

## Build an APK

Use a Linux x86-64 host with Bash, zip, Java 21, Android SDK platform 36, Build Tools 36.1.0 and NDK 29.0.14206865. Run the art step above once to populate the asset folder. The APK build needs no Gradle project, network connection or Node runtime.

```sh
export ANDROID_HOME="$HOME/Android/Sdk"
export ANDROID_NDK_HOME="$ANDROID_HOME/ndk/29.0.14206865"
bash build-android.sh
```

The build produces `build/Breaktide-Overdrive.apk` and checks its signature and native library alignment. Without a custom `KEYSTORE` and `SIGNING_PASS`, the script generates a local development signing key inside `build/`. Keep that directory private. The supplied APK's private signing key is excluded. A separately signed build requires a different package name to install alongside the supplied APK. Removing the supplied build clears local scores.

## Source guide

| File | Purpose |
| --- | --- |
| `src/android.cpp` | Android lifecycle, refresh request, input and rendering loop |
| `src/base.h`, `src/city.h` | Math, contracts, district generation and breakable architecture |
| `src/game.h` | Motion, ray tests, scoring, support failure, debris and drones |
| `src/magnet.h` | Magnetic lift, ballistic flight, collisions and scoring through rings |
| `src/models.h`, `src/mesh.h`, `src/gl.h`, `src/lit.h`, `src/egl.h` | Models, instanced renderer, shaders and EGL surfaces |
| `src/ui.h`, `src/glyphs.h` | Menus, touch targets and type metrics |
| `src/audio.h` | Synthesized sound effects and Android audio output |
| `src/performance.h` | Frame measurement, adaptive resolution and local progress |

## Verify the game

Use a Linux host with g++, Mesa EGL and GLES. The script reads GLES headers from the NDK set above when system headers are unavailable.

```sh
export EGL_PLATFORM=surfaceless
export LIBGL_ALWAYS_SOFTWARE=1
bash tools/linux.sh tools/tests.cpp
build/check
bash tools/linux.sh tools/render_tests.cpp
build/check
bash tools/linux.sh tools/look.cpp
build/check 1440 720
```

The tests cover four screen sizes, multi-touch, all tools, each contract, tram derailment, ground damage, timed play, drone defeat, settings, local saves and stress runs. They also check magnetic lift and release, wall removal, Sling Run in every district, quarter speed, weather and progress migration. The rendering tests compare 18 camera views with a full draw, checking the visibility optimization, three graphics profiles and GL errors. The final tool renders reference frames into `build/`.

The game logic, shaders and UI were exercised on a host with software OpenGL ES. APK packaging and signature checks also passed. Physical Android input, audio output, installation and sustained phone FPS remain unverified.

## Render the trailers

The promotional films use the same city meshes, shaders, physics and synthesized effects as the game. The camera follows its own path. Each aspect ratio has its own framing and animated titles. The films have no player interface. Their fixed playback rate does not measure phone performance.

The Linux rendering environment above also needs Python 3, NumPy, SciPy and FFmpeg with libx264 and AAC. Run this command from the project root.

```sh
bash tools/clip.sh
```

Each 26-second cut contains 1,560 frames at 60 fps and a stereo mix at 48 kHz.

| Output in `build/` | Framing |
| --- | --- |
| `Breaktide-Overdrive-Trailer.mp4` | Landscape, 1920 × 1080 |
| `Breaktide-Overdrive-Vertical.mp4` | Portrait, 1080 × 1920 |

Use `bash tools/clip.sh landscape` for the wide cut alone. Use `bash tools/clip.sh vertical` to render the tall cut and reuse the existing mix. If no mix exists, this will first render the wide cut. The shot timings, independent cameras and typography are in `tools/promo.cpp`. The original score, percussion, rail sounds and final effects mix are in `tools/score.py`.

## Rebuilding the art

The playable build bundles its runtime files. In the source tree, the art script runs these steps.

- The Poly Haven sky and material credits with source links are in `assets/Credits.txt`. To rebuild these textures, use Node with `sharp` and run `node tools/import.cjs /path/to/downloads`. The directory must contain the three 4K RGBE panoramas named `<id>_4k.hdr` and the five material sets with files named `<id>_diff_2k.jpg`, `<id>_nor_gl_2k.jpg` and `<id>_arm_2k.jpg`. The importer combines normal XY, occlusion-modulated luminance and roughness into four channels.
- Run `g++ -std=c++17 -O3 -fopenmp tools/smoke.cpp -o build/smoke && build/smoke` to bake eight smoke volumes into the sprite array.
- With the fonts installed and `@napi-rs/canvas` available, run `node tools/decals.cjs` for the sign textures and `node tools/type.cjs` for the icon and text atlas. Both scripts read `FONT_BASE`, including its trailing slash. The first lines of each script list the required subdirectories and font filenames.

## Credits

The city, models, weapon effects, interface and audio are generated by this project. The type atlas uses Barlow Condensed, Space Grotesk and DM Mono. Their Open Font License notices are included under `assets/`. Android runtime and toolchain notices are included there as well. The source material for the skies and surfaces is from Poly Haven under CC0.
