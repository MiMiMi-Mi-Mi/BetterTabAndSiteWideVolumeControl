"""Compare a release archive with src/ without extracting or running it."""

import argparse
import hashlib
import json
from pathlib import Path
from zipfile import BadZipFile, ZipFile

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "src"
# Only these signing records may be added by Mozilla. Review new names manually.
SIGNING_FILES = {
    "META-INF/manifest.mf", "META-INF/mozilla.sf", "META-INF/mozilla.rsa",
    "META-INF/cose.manifest", "META-INF/cose.sig",
}


def compare(path: Path) -> None:
    expected = {p.relative_to(SOURCE).as_posix(): p for p in SOURCE.rglob("*") if p.is_file()}
    with ZipFile(path) as archive:
        entries = archive.namelist()
        names = set(entries)
        if len(entries) != len(names):
            raise ValueError("Duplicate archive paths")
        extra = names - expected.keys()
        if path.suffix.lower() == ".xpi":
            if not SIGNING_FILES.intersection(extra):
                raise ValueError("No Mozilla signing records found")
            extra -= SIGNING_FILES
        missing = expected.keys() - names
        if missing or extra:
            raise ValueError(f"Missing {sorted(missing)!r}, unexpected {sorted(extra)!r}")
        for name, source in expected.items():
            info = archive.getinfo(name)
            # AMO reformats manifest.json. Accept only the exact original or
            # its deterministic two-space rendering, including key order.
            expected_bytes = source.read_bytes()
            if name == "manifest.json" and path.suffix.lower() == ".xpi":
                formatted = json.dumps(json.loads(expected_bytes), indent=2).encode()
                if info.file_size == len(formatted) and archive.read(info) == formatted:
                    continue
            if info.file_size != len(expected_bytes) or archive.read(info) != expected_bytes:
                raise ValueError(f"Changed file: {name}")
    manifest = json.loads((SOURCE / "manifest.json").read_text(encoding="utf-8"))
    print(f"Matched {len(expected)} files for version {manifest['version']}.")
    print("This checks file contents only. Firefox must verify the signature.")
    with path.open("rb") as stream:
        print(hashlib.file_digest(stream, "sha256").hexdigest(), path.name)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    try:
        compare(parser.parse_args().archive)
    except (ValueError, BadZipFile, OSError, RuntimeError) as error:
        parser.exit(1, f"Package check failed: {error}\n")
