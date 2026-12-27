# Vows.exe

[Play in the browser](https://lohit.daintytrillium128.chatgpt.site/play/vows) · [Project and Android download](https://lohit.daintytrillium128.chatgpt.site/projects/vows)

A single-player WebGL wedding adventure. Guide two robots through nine tasks in a floating garden. Use WASD or the touch stick to move, E to interact and Space to jump.

## Build

With Python 3.9 or newer, run `python3 build.py` in this directory. Open the resulting `Vows-Game.html` in a WebGL 2 browser. The build embeds the local game, Three.js, fonts and original soundtrack, so it works offline.

[world.js](world.js) builds the scene. [game.js](game.js) handles movement, tasks and progression. The characters follow scripted behavior. See [README.txt](README.txt) for controls, original credits and inspiration. The [vendor](vendor) folder contains the Three.js and Fraunces license notices.
