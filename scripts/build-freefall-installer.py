"""Create reproducible source-only Windows preview installer ZIP, no network."""
from pathlib import Path
import argparse, hashlib, io, zipfile
root = Path(__file__).resolve().parent.parent
files = ["FREEFALL-DESKTOP.md", "Freefall Desktop.cmd", "Freefall Test Window.cmd",
         "Install Freefall.cmd", "Prepare Freefall.cmd", "freefall-prepare.mjs", "freefall-desktop.ps1", "freefall-desktop-native.ps1",
         "freefall-desktop-fixture.ps1", "freefall-desktop-plan.mjs", "router.mjs"]
def build():
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_STORED) as archive:
        for filename in sorted(files):
            entry = zipfile.ZipInfo(filename, (2026, 12, 29, 0, 0, 0))
            entry.create_system = 0
            entry.external_attr = 0x20
            # Git checkout may use CRLF; normalize consistently for the archive.
            raw = (root / filename).read_bytes().replace(b"\r\n", b"\n")
            if filename.endswith(".cmd"):
                raw = raw.replace(b"\n", b"\r\n")
            archive.writestr(entry, raw)
    return buf.getvalue()
def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    path = root / "freefall-demo" / "freefall-desktop.zip"
    checksum = path.with_suffix(".zip.sha256")
    payload = build()
    digest = hashlib.sha256(payload).hexdigest() + "  " + path.name + "\n"
    if args.check:
        if args.output:
            (args.output / path.name).write_bytes(payload)
            (args.output / checksum.name).write_text(digest, encoding="ascii", newline="\n")
        assert checksum.read_text() == digest, "Installer checksum differs"
        print("Freefall installer ZIP and checksum match source exactly.")
    else:
        path.write_bytes(payload)
        checksum.write_text(digest, encoding="ascii", newline="\n")
        print(digest.strip())
if __name__ == "__main__":
    main()
