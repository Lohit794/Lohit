#!/usr/bin/env python3
"""Run a desktop check of the compiled game assets inside your Driftline APK.
Requires the Godot 4.8 editor and a working Linux display. Only use trusted local builds.
"""
import argparse
import os
import pathlib
import shutil
import subprocess
import sys
import tempfile
import zipfile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("apk", type=pathlib.Path)
parser.add_argument("--godot", default=os.getenv("GODOT","godot"))
args = parser.parse_args()
if not sys.platform.startswith("linux"):
    sys.exit("The temporary per-test XDG game profiles used here require Linux.")
godot = shutil.which(args.godot)
if not godot:
    sys.exit("Use --godot to supply the path to Godot 4.8.")
tests = pathlib.Path(__file__).resolve().parent.parent / "tests"
with tempfile.TemporaryDirectory(prefix="driftline-check-") as tmp:
    path = pathlib.Path(tmp)
    pack = path / "game.zip"
    with zipfile.ZipFile(args.apk) as package, zipfile.ZipFile(pack,"w") as exported:
        names = package.namelist()
        assert len([n for n in names if n.endswith(".etc2.ctex")]) >= 27
        for name in names:
            if name.startswith("assets/") and not name.endswith("/"):
                exported.writestr(name[7:],package.read(name))
    for test,width,marker in [("export_story", "1440x648", "PACK TEST 9"),("export_test","1080x486","EXPANSION 20")]:
        env = {**os.environ, "XDG_DATA_HOME":str(path / test)}
        run = subprocess.run([godot, "--main-pack",str(pack),"--audio-driver","Dummy","--resolution",width,"--script",str(tests / (test+".gd"))],
                              env=env, cwd=tmp, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=150)
        if run.returncode or marker not in run.stdout or "ERROR:" in run.stdout:
            print(run.stdout)
            sys.exit("Packed game test failed.")
        print(next(line for line in run.stdout.splitlines() if marker in line))
