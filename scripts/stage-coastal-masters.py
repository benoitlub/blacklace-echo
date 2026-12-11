"""Copy explicitly reviewed flat masters from a private staging ZIP into Blacklace Echo.

Usage: python3 scripts/stage-coastal-masters.py /path/to/private.zip
Always review the diff before deployment; this script does not publish or extract any other member.
"""
import hashlib
import sys
import zipfile
from pathlib import Path

REVIEWED = {
    "mushroom-garden/day/master.webp": "48f881827cfc514957f88b86c7e2fbeeaaae476ee09f002d0194be69e15f0c25",
    "mushroom-garden/night/master.webp": "d76700436721a9e2bafa6743fcf31a217d234e67335498c02bd702b9b46a0d1b",
    "lantern-path/day/master.webp": "e0cc1d75f37d74d319bdb05c75526aa85e35a9da9aa85ae27bd3d07a8568aed5",
}
ROOT = Path(__file__).resolve().parents[1]

def main(bundle):
    verified = {}
    with zipfile.ZipFile(bundle) as z:
        for name, expected in REVIEWED.items():
            items = [i for i in z.infolist() if i.filename == name]
            if len(items) != 1 or not 12 <= items[0].file_size <= 2_000_000:
                raise ValueError(f"Missing, duplicate or oversized master: {name}")
            data = z.read(items[0])
            if data[:4] != b"RIFF" or data[8:12] != b"WEBP" or hashlib.sha256(data).hexdigest() != expected:
                raise ValueError(f"Master is not the reviewed WebP: {name}")
            verified[name] = data
    for name, data in verified.items():
        dest = ROOT / "public" / "assets" / "coastal-walk" / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)
    print(f"Copied {len(verified)} reviewed masters. Nothing was deployed.")

if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    main(sys.argv[1])
