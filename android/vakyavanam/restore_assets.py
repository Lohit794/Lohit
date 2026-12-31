"""Restore only missing app assets from the verified public source release."""
import argparse
import hashlib
from pathlib import Path, PurePosixPath
import shutil
import tempfile
import urllib.request
import zipfile

ROOT = Path(__file__).resolve().parent
RELEASE = "https://lohit.daintytrillium128.chatgpt.site/api/projects/file?project=vakyavanam&file=9252cc43-cd41-405c-b1ac-089b96422165"
SHA256 = "92dce36db4fed418124d250a3881fe132697b3017189aa6f92c758b9ee89f01c"
SIZE = 229547198


def restore(archive):
    if archive.stat().st_size != SIZE:
        raise SystemExit("Incomplete release. No files written.")
    checksum = hashlib.sha256()
    with archive.open('rb') as source:
        for block in iter(lambda: source.read(1024 * 1024), b""):
            checksum.update(block)
    if checksum.hexdigest() != SHA256:
        raise SystemExit("Source ZIP checksum mismatch. No files written.")
    count = 0
    with zipfile.ZipFile(archive) as bundle:
        for entry in bundle.infolist():
            name = PurePosixPath(entry.filename)
            if entry.is_dir() or name.parts[0] not in {"assets", "res", "lib", "preview"}:
                continue
            output = ROOT / name
            if ".." in name.parts or not output.resolve().is_relative_to(ROOT) or output.is_symlink():
                raise SystemExit("Unexpected path in release")
            if output.exists():
                continue
            output.parent.mkdir(parents=True, exist_ok=True)
            with bundle.open(entry) as src, tempfile.NamedTemporaryFile(dir=output.parent,delete=False) as tmp:
                stage=Path(tmp.name)
                shutil.copyfileobj(src, tmp)
            try:
                stage.chmod(0o644)
                if not output.exists():
                    stage.rename(output)
                    count += 1
            finally:
                stage.unlink(missing_ok=True)
    print(f"Restored {count} files. Existing files were preserved.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path, nargs="?", help="Previously downloaded source ZIP")
    args = parser.parse_args()
    if args.archive:
        restore(args.archive)
        return
    with tempfile.TemporaryDirectory() as folder:
        archive = Path(folder) / "Vakyavanam-Android-Source.zip"
        print("Downloading Vakyavanam 2.0 source release (229.5 MB)")
        with urllib.request.urlopen(RELEASE, timeout=180) as source, archive.open("wb") as out:
            shutil.copyfileobj(source, out, 1024 * 1024)
        restore(archive)


if __name__ == "__main__":
    main()
