"""Build Driftline using a locally configured Godot 4.8 editor. Python 3.9+."""
import argparse
import os
from pathlib import Path
import shutil
import subprocess
import sys
import zipfile

project = Path(__file__).resolve().parent.parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--godot", default=os.getenv("GODOT", "godot"),
                    help="Path to the Godot 4.8 executable")
parser.add_argument("--release", action="store_true", help="Use your local Android release signing configuration")
parser.add_argument("--test", action="store_true", help="Run mission and road integration tests before exporting")
parser.add_argument("--output", type=Path, help="Write the APK here, outside the project folder")
args = parser.parse_args()
editor = shutil.which(args.godot)
if not editor:
    sys.exit("Godot was not found. Pass --godot with its full executable path.")
version = subprocess.check_output([editor, "--version"], text=True).strip()
if not version.startswith("4.8.stable"):
    sys.exit(f"Found {version}. Use Godot 4.8 stable with matching templates for this build.")
target = (args.output or project.parent / ("Driftline-local-release.apk" if args.release else "Driftline-local-debug.apk")).resolve()
if project in target.parents or target.suffix.lower() != ".apk":
    sys.exit("Choose an .apk path outside the Godot project folder.")
target.parent.mkdir(exist_ok=True, parents=True)
def run(*opts, required=None):
    proc = subprocess.run([editor, "--headless", "--path", str(project), *opts],
                          stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    lines = proc.stdout.splitlines()
    issues = [s for s in lines if "ERROR:" in s or "FAIL " in s]
    if proc.returncode or issues or (required is not None and required not in proc.stdout):
        print(proc.stdout)
        sys.exit("Godot reported a problem. Check the local SDK, template, import and signing settings.")
    for s in lines:
        if "TEST RESULTS" in s or "ROAD TEST " in s or "CIRCUIT TEST " in s:
            print(s)
print("Importing assets with", version)
run("--import")
if args.test:
    run("--", "--test", required=" 0 failures")
    run("--", "--test", "--drive", required="ROAD TEST PASS")
    run("--", "--test", "--circuit", required="CIRCUIT TEST PASS")
run("--export-release" if args.release else "--export-debug", "Android", str(target))
with zipfile.ZipFile(target) as apk:
    if apk.testzip() is not None:
        sys.exit("The output archive has a CRC error.")
    required_files = {"AndroidManifest.xml", "assets/project.binary", "assets/src/game.gdc"}
    if not required_files.issubset(apk.namelist()) or not any(p.startswith("lib/arm64-v8a/") for p in apk.namelist()):
        sys.exit("Expected project or ARM64 files are missing in the export.")
print("Built", target, "-", target.stat().st_size, "bytes")
