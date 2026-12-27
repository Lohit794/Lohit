"""Assemble the single-file browser game using the bundled assets."""
import base64
from pathlib import Path
root = Path(__file__).resolve().parent

def read(name):
    return (root / name).read_text(encoding="utf-8")

def asset(name):
    return base64.b64encode((root / name).read_bytes()).decode("ascii")

licenses = read("vendor/three-LICENSE.txt") + "\n" + read("vendor/fraunces-LICENSE.txt")
parts = {
    "LICENSE": licenses.replace("--", "—"),
    "FR": asset("vendor/fraunces.woff2"),
    "SCORE": asset("score.mp3"),
    "ENGINE": read("vendor/three.min.js"),
    "WORLD": read("world.js"),
    "GAME": read("game.js")
}
compiled = read("main.html")
for part, text in parts.items():
    token = "__" + part + "__"
    assert token in compiled, token
    compiled = compiled.replace(token, text)
(root / "Vows-Game.html").write_text(compiled, encoding="utf-8")
