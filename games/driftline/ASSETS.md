# Art, music and asset sources

After the setup steps in README.md all playable assets are in the folder. There is no downloader, attribution server, remote playlist, real-world map or third-party vehicle pack. The city layout, characters, names, missions, UI, music and procedural models are original to Driftline.

## Editable assets

| Asset | Source in the project |
| --- | --- |
| Street plan, skyline, signage, palm meshes, beach, rides and docks | src/city.gd, src/islands.gd and src/geometry.gd |
| Character, weapon, car, patrol, cab, bike and boat meshes | src/models.gd and src/vela.gd |
| Physical surface maps | art/pbr, src/surfaces.gd and MATERIALS.md |
| Neon, simulated glass, asphalt, water, sky, haze and lens effects | shaders/*.gdshader |
| Controls, HUD and in-game icons | src/hud.gd |
| App icon | art/compass.svg |
| Radio and effects | tools/score.py and audio/ |

The original game-specific code, score, effects, procedural meshes, SVG and shaders may be used, changed and redistributed royalty-free with this project or your own games. No music subscription, track license purchase or attribution to a sampled recording is required. The third-party items below remain subject to their own licenses.

## Radio

| Station | Original track | File | Tempo |
| --- | --- | --- | --- |
| Pulse FM 96.4 | Night Ferry | audio/radio0.ogg | 108 BPM |
| Velvet 88.1 | Sandbar | audio/radio1.ogg | 88 BPM |
| Orbit 104.7 | Breakwater | audio/radio2.ogg | 128 BPM |

Each is a 32-bar loop. The generator uses mathematical oscillators, envelopes, chord sequences and seeded noise. There are no sampled songs or voices. The twelve effects are synthesized by the same program. To generate the audio, use Python 3 with NumPy installed and FFmpeg with libvorbis on PATH, then run the command below from the project root. This authoring step overwrites the audio files. Reimport them in Godot. Run it once for a fresh Git checkout.

```sh
python3 tools/score.py
```

## Surface textures

The [Poly Haven license](https://polyhaven.com/license) places its assets under CC0. The following materials are included in the source archive. [MATERIALS.md](MATERIALS.md) lists the exact 27 original JPEG files and download links. The setup script installs all 27.

| Surface | Source | Base color and normal resolution |
| --- | --- | --- |
| City and bridge pavement | [Asphalt 02](https://polyhaven.com/a/asphalt_02) | 2048 × 2048 |
| Runway and circuit | [Asphalt Track](https://polyhaven.com/a/asphalt_track) | 2048 × 2048 |
| Beaches | [Coast Sand 03](https://polyhaven.com/a/coast_sand_03) | 2048 × 2048 |
| Sidewalks | [Concrete Tiles 02](https://polyhaven.com/a/concrete_tiles_02) | 2048 × 2048 |
| Lawns | [Grass Ground](https://polyhaven.com/a/grass_ground) | 1024 × 1024 |
| Facades and stucco | [Grey Plaster 02](https://polyhaven.com/a/grey_plaster_02) | 1024 × 1024 |
| Brick walls | [Brown Brick 02](https://polyhaven.com/a/brown_brick_02) | 1024 × 1024 |
| Coastal rocks | [Coast Sand Rocks 02](https://polyhaven.com/a/coast_sand_rocks_02) | 1024 × 1024 |
| Harbor sheds | [Rusty Metal 04](https://polyhaven.com/a/rusty_metal_04) | 1024 × 1024 |

All packed property maps are 1K. Low quality samples the color maps with reduced shading. Higher presets enable more material detail. This project uses no map, models, characters, songs or logos from commercial crime games.

## Free third-party sources

- [Godot Engine 4.8 stable](https://github.com/godotengine/godot/tree/4.8-stable) and [matching release templates](https://github.com/godotengine/godot-builds/releases/tag/4.8-stable). See licenses/Engine.txt and licenses/Copyright.txt for the MIT license and bundled software notices.
- [DM Sans](https://github.com/googlefonts/dm-fonts) Bold, included as art/body.ttf. See licenses/DM-Sans.txt, SIL Open Font License 1.1.
- [Barlow Condensed](https://github.com/jpt/barlow) Bold Italic, included as art/title.ttf. See licenses/Barlow.txt, SIL Open Font License 1.1.

Keep those notices when redistributing the assets. The Android package and Xcode archive include the notices. The Java and Android SDKs, operating-system tools and Xcode are separate build prerequisites.
