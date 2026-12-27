"""Fetch pinned host test dependencies and extract the two Android test AARs."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import hashlib, subprocess, sys, zipfile
target=Path(sys.argv[1])
target.mkdir(exist_ok=True,parents=True)
def fetch(entry):
    digest, url=entry.split()
    path=target/url.rsplit('/',1)[-1]
    if not path.is_file():
        subprocess.run(['curl','-fsSL','--retry','2',url,'-o',str(path)],check=True)
    with path.open('rb') as f:
        if hashlib.file_digest(f,'sha256').hexdigest()!=digest:
            raise RuntimeError('Hash mismatch for '+path.name)
    if path.suffix=='.aar':
        with zipfile.ZipFile(path) as z:
            path.with_suffix('.jar').write_bytes(z.read('classes.jar'))
with ThreadPoolExecutor(max_workers=5) as pool:
    list(pool.map(fetch,Path(__file__).with_name('dependencies.lock').read_text().splitlines()))
