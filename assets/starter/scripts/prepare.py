"""Check private evidence, then emit only allowlisted display data."""

from pathlib import Path
import json, math

root = Path(__file__).resolve().parents[1]


def load(name):
    return json.loads((root / "private" / name).read_text())


def require(ok, label):
    if not ok:
        raise SystemExit("Check " + label)


def numbers(row, count, label):
    require(
        len(row) == count
        and all(type(x) in (int, float) and math.isfinite(x) for x in row),
        label,
    )


data = load("property.json")
evidence = {record["id"] for record in load("sources.json")}
demo = data.get("demo") is True and not evidence
keys = ["title", "location", "summary", "facts"]
for k in keys + ["scale"]:
    require(isinstance(data.get(k), str) and data[k].strip(), k)
if not demo:
    require(
        data["plans"] and set(data["plans"]) <= evidence, "plan IDs in sources.json"
    )
require(data["boxes"], "building geometry")
for name, centre, size, mat, angle in data["boxes"]:
    numbers(centre, 3, name)
    numbers(size, 3, name)
    require(
        min(size) > 0 and mat and math.isfinite(angle),
        name + " size, finish and rotation",
    )
for a, b, z, h, n in data["windows"]:
    numbers([z, h], 2, "window elevation")
    numbers(a, 2, "window start")
    numbers(b, 2, "window end")
    require(
        (a[0] == b[0]) != (a[1] == b[1]) and h > 0 and type(n) == int and n > 0,
        "window span and divisions",
    )
for row in data["lights"]:
    numbers(row, 4, "light")
    require(row[3] > 0, "positive light power")
route = data["route"]
require(len(route) >= 2 and route[0][0] == 0 and route[-1][0] == 100, "route endpoints")
prev = None
for row in route:
    numbers(row, 7, "camera key")
    require(-80 < row[5] < 80 and 20 <= row[6] <= 100, "camera pitch and lens")
    if prev:
        require(
            round(row[0] * 20) > round(prev[0] * 20) and abs(row[4] - prev[4]) <= 180,
            "camera ordering and yaw unwrap",
        )
    prev = row
if "entry" in data:
    numbers(data["entry"], 7, "entry")
    x, y, z, w, h, start, end = data["entry"]
    require(w > 0 and h > 0 and 0 <= start < end <= 100, "entry geometry and motion")
rooms = data["rooms"]
require(
    len(rooms) >= 2
    and rooms[0]["shot"] == 0
    and rooms[0]["from"] == 0
    and rooms[-1]["shot"] == 100,
    "arrival and last chapter",
)
public = []
names = set()
for i, room in enumerate(rooms):
    fields = [
        "name",
        "title",
        "line",
        "level",
        "feature",
        "description",
        "finish",
        "detail",
    ]
    require(
        all(isinstance(room.get(k), str) and room[k].strip() for k in fields),
        f"room {i+1} text",
    )
    name = room["name"]
    require(name not in names, "unique chapter names")
    names.add(name)
    if not demo:
        refs = set(room.get("sources", []))
        require(
            refs
            and refs <= evidence
            and (refs - set(data["plans"]) or room.get("inferred") is True),
            name + " photo IDs or explicit inference",
        )
    numbers(room["point"], 3, name + " feature")
    numbers(room["look"], 4, name + " limits")
    require(all(0 <= v <= 85 for v in room["look"]), name + " viewing limits")
    stop = rooms[i + 1]["from"] if i + 1 < len(rooms) else 101
    require(
        type(room["shot"]) == int
        and room["from"] <= room["shot"] < stop
        and room["shot"] in [r[0] for r in route],
        name + " shot needs a matching key",
    )
    public.append({k: room[k] for k in fields + ["from", "shot", "point", "look"]})
site = {k: data[k] for k in keys + ["lights"]}
site["film"] = all(
    (root / "public/video" / ("orbit" + suffix + ext)).is_file()
    for suffix in ("", "-portrait")
    for ext in (".mp4", ".webp")
)
for name, obj in [("site", site), ("chapters", public)]:
    (root / "src" / (name + ".json")).write_text(json.dumps(obj, indent=2) + "\n")
print("Verified", len(rooms), "views and", len(route), "camera keys")
