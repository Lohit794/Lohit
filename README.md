# Lohit Studios

I build Android apps, games and bilingual tools in Telugu and English. This repository collects 17 projects. Each folder has its own source, setup guide and dependencies.

[Visit my portfolio](https://lohit.daintytrillium128.chatgpt.site) · [Try freeify on Android](https://lohit.daintytrillium128.chatgpt.site/projects/freeify) · [Play Vows in your browser](https://lohit.daintytrillium128.chatgpt.site/play/vows) · [Run the checks](#local-checks)

| [Driftline 2.0](games/driftline) | [Breaktide Overdrive](games/breaktide-overdrive) |
| --- | --- |
| [![Driftline at sunset on the streets of Port Azul](docs/driftline.jpg)](games/driftline) | [![Breaktide demolition gameplay with the grappling hook](docs/breaktide.jpg)](games/breaktide-overdrive) |
| Explore three islands and follow a pirate radio signal across ten missions. | Pull a wall from a tower, throw it through a moving ring and watch the structure collapse. |

## Android

| Project | What to try | Built with |
| --- | --- | --- |
| [Bankstride](android/bankstride) | [Try a 20-minute lesson](https://lohit.daintytrillium128.chatgpt.site/play/bankstride), practise mental maths and retry missed questions in a 30-day bank exam plan. | Java, JavaScript, WebView |
| [Vakyavanam · వాక్యవనం](android/vakyavanam) | Read or listen to all 1,189 Bible chapters offline in Telugu or English. Explore 88 short films and 74 topics. | Java, ONNX Runtime, Python |
| [Scout](android/scout) | Compare prices in India, find free alternatives to paid apps and troubleshoot your phone. | Java, JavaScript |
| [JobBell](android/jobbell) | Track Indian job and exam deadlines, set reminders and ask questions offline in English or Telugu. | Java, JavaScript, Python |
| [Lohit AI](android/lohit-ai) | Chat offline with Qwen3, save notes and try English or Telugu voice input. Optional image and video generation uses Agnes. | Java, C++, JavaScript, Python |
| [freeify](android/freeify) | Switch live channels with a swipe, try Data Saver and filter the guide for Telugu. | Java, Media3, JavaScript |
| [Glide](android/glide) | Launch an app in Telugu or English and preview screen actions. The local language model is optional. | Java, C++, JNI |
| [Freefall Flow](android/freefall-flow) | Explore voice input, the quick launcher and a dry run of an accessibility task. [Upstream credits](android/freefall-flow/NOTICE.md) | Kotlin, Java |

**Bankstride 1.0.1** · [Signed APK](https://lohit.daintytrillium128.chatgpt.site/api/projects/file?project=bankstride&file=33f37376-c1d0-40bc-a549-2be6a650d905) · [30-day guide](android/bankstride/docs/Bankstride-30-Day-Guide.pdf) · [Source ZIP](https://lohit.daintytrillium128.chatgpt.site/api/projects/file?project=bankstride&file=eae80b3e-57f8-4821-a194-5d79e7b35646) · [Project page](https://lohit.daintytrillium128.chatgpt.site/projects/bankstride)

**Vakyavanam 2.0** · [Signed APK · 222.4 MB](https://lohit.daintytrillium128.chatgpt.site/api/projects/file?project=vakyavanam&file=2c30e5ac-4868-4ea6-86ac-66766f632eaa) · [Full source ZIP](https://lohit.daintytrillium128.chatgpt.site/api/projects/file?project=vakyavanam&file=9252cc43-cd41-405c-b1ac-089b96422165) · [Telugu preview](https://lohit.daintytrillium128.chatgpt.site/api/projects/file?project=vakyavanam&file=c0333c97-bb6a-4c6a-aa93-da2a3a722cd4) · [Project page](https://lohit.daintytrillium128.chatgpt.site/projects/vakyavanam)

**Scout 1.0** · [Signed APK](https://lohit.daintytrillium128.chatgpt.site/api/projects/file?project=scout&file=6dbf46d8-0250-47d7-a349-51628a4484ce) · [Source ZIP](https://lohit.daintytrillium128.chatgpt.site/api/projects/file?project=scout&file=152a5907-68f7-4236-9b05-fad2eab7d2dc) · [Project page](https://lohit.daintytrillium128.chatgpt.site/projects/scout)

**JobBell 1.0** · [Signed APK](https://lohit.daintytrillium128.chatgpt.site/api/projects/file?project=jobbell&file=0832eacb-ffb9-49d0-873c-894bc6663dd9) · [Source ZIP](https://lohit.daintytrillium128.chatgpt.site/api/projects/file?project=jobbell&file=57583ee6-26c8-49f8-9d31-64b2ec4eae0a) · [Project page](https://lohit.daintytrillium128.chatgpt.site/projects/jobbell)

**Lohit AI 1.0** · [Signed APK · 399.4 MB](https://lohit.daintytrillium128.chatgpt.site/api/projects/file?project=lohit-ai&file=4a25952c-9d57-4a20-9b84-b19791808ba7) · [Source ZIP](https://lohit.daintytrillium128.chatgpt.site/api/projects/file?project=lohit-ai&file=6ff1e307-5dc4-49b3-a200-2c916931f5cc) · [Project page](https://lohit.daintytrillium128.chatgpt.site/projects/lohit-ai)

**freeify downloads** · [Signed APK](https://lohit.daintytrillium128.chatgpt.site/api/projects/file?project=freeify&file=2a28f92d-a826-431c-97e2-254e147b9839) · [Complete Android Studio ZIP](https://lohit.daintytrillium128.chatgpt.site/api/projects/file?project=freeify&file=6c4d46eb-a2b7-4847-9b38-4cab4d5d761e)

freeify uses the [IPTV-org directory](https://github.com/iptv-org/iptv). Channel availability and quality depend on the provider and region. Plus is a local subscription experiment. It does not collect payments.

## Games

| Project | Inside the source | Start here |
| --- | --- | --- |
| [Driftline](games/driftline) | Godot 4.8, GDScript, vehicle physics, missions and shaders | [Restore textures and synthesize audio](games/driftline#build-from-this-repository) |
| [Breaktide Overdrive](games/breaktide-overdrive) | C++17, OpenGL ES, Android NDK and procedural destruction | [Run headless gameplay tests](games/breaktide-overdrive#start-with-the-source) |
| [Vows.exe](games/vows) | Three.js, nine story tasks and a Python builder for one offline HTML file | [Play online](https://lohit.daintytrillium128.chatgpt.site/play/vows) |
| [Trench Run](games/trench-run) | Canvas, touch controls, service worker and local high scores | [Serve the game locally](games/trench-run#trench-run) |

## Web, AI and automation

| Project | What it does | Built with |
| --- | --- | --- |
| [Wavehop](web/wavehop) | One-to-one video calls for adults with room links, random matching and reporting | WebRTC, TypeScript, D1 |
| [RRB Practice](web/rrb-practice) | Try [three sample railway exam questions](https://rrb-practice-50-telugu.daintytrillium128.chatgpt.site) with worked solutions in Telugu and English | React, TypeScript, Drizzle |
| [Portfolio Lab](web/portfolio-lab) | Simulate pinch-to-volume control and sensor warnings or try a bilingual command panel | React, SVG, Vite |
| [Lohit AI · original classifier](ai/lohit-ai) | Train an English and Telugu classifier on a small synthetic dataset and inspect every held-out prediction | Python, scikit-learn |
| [YouTube review queue](automation/youtube-review) | Preview a video and require an explicit decision before each upload | Google Apps Script, Python |

## Local checks

Use a Linux shell with Python 3.10+, Node 24, JDK 21 and a C++17 compiler. Start in the directory where you want to clone the repository.

```sh
git clone https://github.com/Lohit794/Lohit.git
cd Lohit
python3 android/freeify/restore_assets.py
python3 tools/check.py
```

The optional restore step downloads and verifies the freeify source release. Without it, the runner skips the catalog check. The remaining checks cover Bankstride drills, marking and streaks, the Vakyavanam story and topic catalogues, Scout search and price comparisons, Glide and Freefall launcher logic, simulated YouTube approvals, Breaktide game logic, Trench Run syntax and the Vows build. No live account or phone is required. The web apps, Driftline and Lohit AI have their own setup and test commands.

## Source and privacy

The projects are independent. Build each from its own directory. Some project guides describe separately distributed release builds. Keep your own signing files, API keys, OAuth tokens and local databases outside version control. Review accessibility permissions before using device controls.

Third-party libraries, fonts and other assets retain their respective licenses. See each project’s notices and credits.
