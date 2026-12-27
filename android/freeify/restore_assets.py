"""Restore the exact asset snapshot and Gradle bootstrap from the published source release."""
import argparse
import hashlib
import io
import re
import urllib.request
import zipfile
from pathlib import Path

RELEASE = "https://lohit.daintytrillium128.chatgpt.site/api/projects/file?project=freeify&file=6c4d46eb-a2b7-4847-9b38-4cab4d5d761e"
DIGEST = "3269aed1153dff92be1ee782b9c5c67b481960c0c4d77b04f3b8894b5543ef55"
ROOT = Path(__file__).resolve().parent
ASSETS = re.compile(r"freeify/(?:app/src/main/assets/(?:logos/[\w.-]+\.webp|art/hero[0-3]\.webp|index\.m3u|plus\.ttf)|gradle/wrapper/gradle-wrapper\.jar)")

def restore(data):
    if hashlib.sha256(data).hexdigest() != DIGEST:
        raise SystemExit("Expected the original freeify-source.zip. No files written.")
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        entries = [p for p in archive.namelist() if ASSETS.fullmatch(p)]
        destinations = [(ROOT / p.partition("/")[2], archive.read(p)) for p in entries]
    for path, content in destinations:
        if not path.resolve().is_relative_to(ROOT):
            raise SystemExit("Unexpected destination")
        if path.exists() and path.read_bytes() != content:
            raise SystemExit(f"Move the modified file before restoring: {path}")
    for path, content in destinations:
        if not path.exists():
            path.parent.mkdir(exist_ok=True, parents=True)
            path.write_bytes(content)
    print(f"Verified {len(entries)} release files")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", nargs="?", type=Path, help="Path to the original freeify-source.zip")
    args = parser.parse_args()
    if args.archive:
        restore(args.archive.read_bytes())
    else:
        with urllib.request.urlopen(RELEASE, timeout=45) as response:
            restore(response.read(2_000_000))
