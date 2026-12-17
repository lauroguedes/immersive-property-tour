from kit import MATS, bpy, Vector, group, texture, mat, mesh, box, cyl, cos, sin, tau
from math import pi, radians
from random import Random


def area(name, pos, watts, size, tint=(1, 0.63, 0.32), target=None):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = watts
    data.color = tint
    data.shape = "DISK"
    data.size = size
    ob = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = pos
    if target:
        ob.rotation_euler = (
            (Vector(target) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
        )
    return ob


def wall(a, b, z, w, h, m="Concrete", name="Pier"):
    x, y = a
    u, v = b
    return box(
        name,
        ((x + u) / 2, (y + v) / 2, z + h / 2),
        (abs(u - x) or w, abs(v - y) or w, h),
        m,
        0.014,
        segments=2,
    )


def window(a, b, z, h, n):
    x, y = a
    dx = (b[0] - x) / n
    dy = (b[1] - y) / n
    for i in range(n + 1):
        box(
            "Mullion",
            (x + i * dx, y + i * dy, z + h / 2),
            (0.071, 0.083, h),
            "Bronze",
            0.006,
            segments=1,
        )
    for j in [z + 0.035, z + h - 0.035]:
        wall(a, b, j - 0.035, 0.12, 0.07, "Bronze", "Bronze track")
    wall(a, b, z + 0.05, 0.014, h - 0.1, "Glass", "Low-iron glazing")


def slats(a, b, z, h, n, depth=0.13):
    x, y = a
    dx = (b[0] - x) / n
    dy = (b[1] - y) / n
    for i in range(n):
        box(
            "Oiled batten",
            (x + (i + 0.5) * dx, y + (i + 0.5) * dy, z + h / 2),
            (abs(dx) * 0.56 or depth, abs(dy) * 0.56 or depth, h),
            "Walnut",
            0.004,
            segments=1,
        )
