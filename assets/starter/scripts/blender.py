import os, sys, shutil, subprocess
from pathlib import Path

root = Path(__file__).resolve().parents[1]
op = sys.argv[1]
exe = (
    os.environ.get("BLENDER_BIN")
    or shutil.which("blender")
    or "/Applications/Blender.app/Contents/MacOS/Blender"
)
if op == "scene" and (root / "blender/scenes/Property.blend").exists():
    raise SystemExit(
        "Preserve or rename Property.blend before rebuilding. Use npm run export for saved edits."
    )
for d in [
    "blender/scenes",
    "blender/exports",
    "blender/renders",
    "public/data",
    "public/images",
    "public/models",
]:
    (root / d).mkdir(exist_ok=True, parents=True)
subprocess.run(
    [
        exe,
        "--background",
        "--factory-startup",
        "--disable-autoexec",
        "--offline-mode",
        "--python-exit-code",
        "1",
        "--python",
        "blender/scripts/build.py",
        "--",
        op,
        *sys.argv[2:],
    ],
    cwd=root,
    check=True,
)
