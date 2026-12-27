"""Download the licensed Poly Haven JPEGs referenced by MATERIALS.md and verify each file."""
from pathlib import Path
import argparse
import hashlib
import re
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
PATTERN = r"\| ([a-z0-9_]+\.jpg) \| \dK \| \[Source JPEG\]\((https://dl\.polyhaven\.org/file/ph-assets/Textures/jpg/[a-z0-9_./]+\.jpg)\)"
def install(cache=None):
    urls = dict(re.findall(PATTERN, (ROOT / 'MATERIALS.md').read_text()))
    hashes = {filename: digest for digest,filename in
              (line.split() for line in (ROOT / 'tools/materials.sha256').read_text().splitlines())}
    if len(hashes) != 27 or set(urls) != set(hashes):
        raise SystemExit("Material manifest and source URLs disagree")
    directory = ROOT / 'art/pbr'
    directory.mkdir(exist_ok=True, parents=True)
    for name,digest in hashes.items():
        target = directory / name
        if target.exists():
            data = target.read_bytes()
        elif cache:
            data = (cache / name).read_bytes()
        else:
            request = urllib.request.Request(urls[name], headers={"User-Agent": "Driftline-materials/2.0"})
            with urllib.request.urlopen(request,timeout=90) as response:
                data = response.read(16 * 1024 * 1024)
        if hashlib.sha256(data).hexdigest() != digest:
            raise SystemExit(f"Unexpected contents for {name}. Check the file and its source.")
        if not target.exists():
            target.write_bytes(data)
    print(f"Verified {len(hashes)} material textures")
if __name__ == '__main__':
    args=argparse.ArgumentParser(description=__doc__)
    args.add_argument('--cache',type=Path,help='Optional art/pbr folder from the 2.0 source archive')
    install(args.parse_args().cache)
