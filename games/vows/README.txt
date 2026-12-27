VOWS.EXE
An offline single-player 3D game for browsers
Lohit Studios

Build
Run python3 build.py with Python 3.9 or newer. Open the resulting
Vows-Game.html directly in a WebGL 2 browser. All assets are local.
No package installation or network access is needed. If your phone's
file viewer shows only a preview, choose Open with and select a browser.
A local web server also works. For example, from this folder you can run
python3 -m http.server 8000 --bind 127.0.0.1
and visit http://127.0.0.1:8000/Vows-Game.html on that computer.

Controls
Use the touch stick or WASD / arrow keys. Tap the action at lower right,
or press E. Guide me walks you to the next goal. Tap the ground or use
Space to jump. Tap your current task for a hint. Use the pause menu to
switch graphics settings or reset the game. The SFX button toggles audio.
Progress is saved after each task if the browser permits local storage.
Depending on the browser, changing the filename or opening a different
copy may give you a different save. Portrait and landscape are supported.

Project
main.html contains the interface and styling.
world.js builds the meshes, particles, lighting, reflections and animation.
game.js handles movement, the nine tasks, the small word predictor,
local progress and the wedding scenes. Characters follow scripted behavior.
The small predictor selects words based on adjacent pairs in five lines.
There are no live agents, online accounts, or multiplayer servers.
score.mp3 is an edited excerpt of the original instrumental made with
OpenAI Sound. It supplies the ceremony music and interactive sound pads.
The vendor folder includes Three.js r160 and Fraunces with their licenses.

Inspiration
A fictional interpretation of events described in OpenAI's EIM-1 report.
https://openai.com/index/surprising-agent-behavior-in-eim1/
The names, dialogue, robots, sky gardens, music and puzzles are original
to this project. This is an independent work. It contains no source code,
game assets or recordings taken from the reported wedding game.
