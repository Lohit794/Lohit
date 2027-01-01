"""Run fast checks without installing Android SDKs or contacting online accounts."""
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]

def run(folder, *args, **kwargs):
    print(f"\n{folder}  /  {args[0]}", flush=True)
    subprocess.run(args, cwd=ROOT / folder, check=True, **kwargs)

def main():
    run("android/bankstride", "node", "test.cjs")
    run("android/vakyavanam", sys.executable, "tests/catalog.py")
    run("android/scout", "node", "test/search.cjs")
    run("android/glide", "bash", "check.sh")
    run("android/freefall-flow", "bash", "tests/quick-checks.sh")
    run("automation/youtube-review", "node", "Tests/check.cjs")
    run("automation/youtube-review", sys.executable, "Tests/test_desktop.py")
    run("games/breaktide-overdrive", "bash", "tools/test-logic.sh")
    run("games/trench-run", "node", "--check", "sw.js")
    html = (ROOT / "games/trench-run/index.html").read_text(encoding="utf-8")
    script = html.split("<script>", 1)[1].split("</script>", 1)[0]
    run("games/trench-run", "node", "--check", input=script, text=True)
    for filename in ("game.js", "world.js"):
        run("games/vows", "node", "--check", filename)
    with tempfile.TemporaryDirectory() as tmp:
        checkout = Path(tmp) / "vows"
        shutil.copytree(ROOT / "games/vows", checkout, ignore=shutil.ignore_patterns("Vows-Game.html"))
        run(checkout, sys.executable, "build.py")
        if not (checkout / "Vows-Game.html").is_file():
            raise RuntimeError("Vows HTML assembly failed")
    if (ROOT / "android/freeify/app/src/main/assets/index.m3u").is_file():
        run("android/freeify", "node", "tests/catalog.cjs")
    else:
        print("Skipped freeify catalog. Run python3 android/freeify/restore_assets.py to include it.")
    print("Selected checks passed.")

if __name__ == "__main__":
    main()
