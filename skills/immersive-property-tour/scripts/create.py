#!/usr/bin/env python3
"""Create a new tour without editing the installed skill or publishing source media."""

import argparse, hashlib, json, shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("target", type=Path)
mode = parser.add_mutually_exclusive_group(required=True)
mode.add_argument("--inputs", type=Path, help="Folder of local photographs and plans")
mode.add_argument("--demo", action="store_true", help="Build the fictional sample")
args = parser.parse_args()
dest = args.target.resolve()
template = ROOT / "assets/starter"
if dest == ROOT or ROOT in dest.parents:
    parser.error("Choose a destination outside the installed skill.")
# Project-scoped npx installs place skills-lock.json beside the agent folders.
# Leave these entries in place and reject existing project files before copying.
allowed_entries = {
    ".git",
    ".agents",
    ".claude",
    "skills-lock.json",
    "inputs",
    "AGENTS.md",
    ".DS_Store",
}
if dest.is_dir() and any(p.name not in allowed_entries for p in dest.iterdir()):
    parser.error("Use a new folder. Existing project files were left untouched.")
if dest.exists() and not dest.is_dir():
    parser.error("Use a directory as the destination.")
files = []
if args.inputs:
    folder = args.inputs.resolve()
    if not folder.is_dir():
        parser.error("Input directory not found.")
    for file in sorted(folder.rglob("*")):
        if (
            file.is_symlink()
            or not file.is_file()
            or file.suffix.lower()
            not in {
                ".pdf",
                ".png",
                ".jpg",
                ".jpeg",
                ".webp",
                ".heic",
                ".tiff",
                ".tif",
                ".svg",
                ".dwg",
                ".dxf",
                ".ifc",
            }
        ):
            continue
        if any(part.startswith(".") for part in file.relative_to(folder).parts):
            continue
        with file.open("rb") as handle:
            digest = hashlib.file_digest(handle, "sha256").hexdigest()
        files.append(
            {
                "id": f"R{len(files)+1:03}",
                "file": file.relative_to(folder).as_posix(),
                "sha256": digest,
            }
        )
    if not files:
        parser.error("No supported photographs or plans in the input folder.")
shutil.copytree(
    template,
    dest,
    dirs_exist_ok=True,
    ignore=shutil.ignore_patterns(
        "__pycache__", ".DS_Store", "node_modules", "dist", ".astro"
    ),
)
for name in ["LICENSE", "NOTICE"]:
    shutil.copyfile(ROOT / name, dest / name)
private = dest / "private"
private.mkdir()
(private / "sources.json").write_text(json.dumps(files, indent=2) + "\n")
if args.demo:
    shutil.copyfile(ROOT / "examples/pavilion.json", private / "property.json")
    shutil.copyfile(ROOT / "examples/pavilion.py", dest / "blender/scripts/details.py")
else:
    (private / "property.json").write_text(
        json.dumps(
            {
                "title": "",
                "location": "",
                "summary": "",
                "facts": "",
                "scale": "",
                "plans": [],
                "notes": [],
                "boxes": [],
                "windows": [],
                "lights": [],
                "route": [],
                "rooms": [],
            },
            indent=2,
        )
        + "\n"
    )
print(
    "Created",
    dest,
    "with",
    len(files),
    "reference records. Source files remain in place.",
)
