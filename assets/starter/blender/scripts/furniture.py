"""Bespoke furniture, joinery and still lifes, in Blender metres."""

from math import cos, sin, pi, tau, radians, copysign
from random import Random
import bpy
from mathutils import Vector, Euler
from kit import box, cyl, mat, mesh, group


def palette():
    global leather, linen, rug, ink, clay, ecru, olive, basalt
    leather = mat("Chestnut hide", "#925534", 0.49)
    linen = mat("Flax", "#BDA994", 0.94)
    rug = mat("Felt", "#A89681", 1)
    ink = mat("Carbon", "#1B1917", 0.62)
    clay = mat("Sienna", "#924529", 0.81)
    ecru = mat("Porcelain", "#E5D8BD", 0.38)
    olive = mat("Olive", "#4E522E", 0.75)
    basalt = mat("Honed basalt", "#514A41", 0.42)
    # Reuse the fabric relief on coloured textiles without duplicating images.
    for m, repeat in ((linen, 0.44), (rug, 1.1)):
        if m.get("scale"):
            continue
        m["scale"] = repeat
        tree = m.node_tree
        source = tree.nodes.new("ShaderNodeTexImage")
        source.image = bpy.data.images["fabric_normal.jpg"]
        source.location = (-680, 0)
        normal = tree.nodes.new("ShaderNodeNormalMap")
        normal.location = (-380, 0)
        tree.links.new(source.outputs[0], normal.inputs["Color"])
        tree.links.new(
            normal.outputs[0], tree.nodes["Principled BSDF"].inputs["Normal"]
        )


def loft(name, rings, material, cap=True):
    """Join a stack of counterclockwise perimeter loops."""
    n = len(rings[0])
    quads = [
        (i + j, i + (j + 1) % n, i + n + (j + 1) % n, i + n + j)
        for i in range(0, (len(rings) - 1) * n, n)
        for j in range(n)
    ]
    if cap:
        quads.extend(
            [
                list(reversed(range(n))),
                list(range((len(rings) - 1) * n, len(rings) * n)),
            ]
        )
    return mesh(name, [v for ring in rings for v in ring], quads, material, True)


def turn(name, pos, profile, material, n=32, aspect=1):
    x, y, z = pos
    return loft(
        name,
        [
            [
                (x + r * cos(tau * i / n), y + r * aspect * sin(tau * i / n), z + h)
                for i in range(n)
            ]
            for r, h in profile
        ],
        material,
    )


def rod(name, a, b, r, material, n=10):
    a, b = Vector(a), Vector(b)
    return cyl(
        name,
        (a + b) / 2,
        r,
        (b - a).length,
        material,
        0,
        (b - a).to_track_quat("Z", "Y").to_euler(),
        n,
    )


def padded(name, pos, size, fabric, rotation=(0, 0, 0), softness=0.32, n=24):
    """Bulging upholstered form with soft shoulders and a pinched welt."""
    A = Euler(rotation).to_matrix()
    w, d, h = (v / 2 for v in size)

    def f(x):
        return copysign(abs(x) ** softness, x)

    periphery = [(w * f(cos(tau * i / n)), d * f(sin(tau * i / n))) for i in range(n)]
    shape = [
        (0.1, -1),
        (0.84, -0.93),
        (0.965, -0.74),
        (1, -0.35),
        (0.995, 0.43),
        (0.977, 0.68),
        (0.984, 0.71),
        (0.963, 0.76),
        (0.88, 0.9),
        (0.59, 0.974),
        (0.1, 1),
    ]
    rings = [
        [Vector(pos) + A @ Vector((x * r, y * r, h * z)) for x, y in periphery]
        for r, z in shape
    ]
    return loft(name, rings, fabric)


def books(pos, scale=1, angle=0):
    x, y, z = pos
    for a, cover, w, d, h in (
        (angle, ink, 0.43, 0.33, 0.05),
        (angle + 0.18, ecru, 0.37, 0.30, 0.04),
        (angle + 0.1, clay, 0.32, 0.25, 0.028),
    ):
        w, d, h = w * scale, d * scale, h * scale
        rot = (0, 0, a)
        box(
            "Folio pages",
            (x, y, z + h / 2),
            (w - 0.011, d - 0.01, h - 0.006),
            linen,
            0,
            rot,
        )
        for lift in (0.002, h - 0.002):
            box("Cloth cover", (x, y, z + lift), (w, d, 0.004), cover, 0, rot)
        box(
            "Folio spine",
            (x + (w / 2 - 0.002) * cos(a), y + (w / 2 - 0.002) * sin(a), z + h / 2),
            (0.004, d, h),
            cover,
            0,
            rot,
        )
        z += h


def vessel(pos, height, material, shape=0):
    styles = [
        [
            (0.26, 0),
            (0.28, 0.02),
            (0.42, 0.26),
            (0.44, 0.45),
            (0.4, 0.59),
            (0.16, 0.82),
            (0.16, 0.99),
            (0.15, 1),
            (0.12, 1),
            (0.12, 0.7),
        ],
        [
            (0.22, 0),
            (0.24, 0.01),
            (0.235, 0.08),
            (0.39, 0.17),
            (0.415, 0.22),
            (0.34, 0.8),
            (0.25, 0.96),
            (0.19, 1),
            (0.16, 1),
            (0.16, 0.71),
        ],
        [
            (0.16, 0),
            (0.18, 0.02),
            (0.18, 0.75),
            (0.21, 0.95),
            (0.21, 1),
            (0.185, 1),
            (0.18, 0.94),
            (0.155, 0.7),
        ],
    ]
    turn(
        "Wheel-thrown vessel",
        pos,
        [(r * height, h * height) for r, h in styles[shape]],
        material,
        24,
    )


def bowl(pos, diameter, material):
    turn(
        "Footed dish",
        pos,
        [
            (r * diameter, z * diameter)
            for r, z in [
                (0.14, 0),
                (0.145, 0.06),
                (0.34, 0.1),
                (0.45, 0.16),
                (0.5, 0.24),
                (0.48, 0.245),
                (0.42, 0.18),
                (0.31, 0.14),
                (0.14, 0.115),
                (0.03, 0.11),
            ]
        ],
        material,
    )


def boughs(pos, scale, seed, count=7):
    """Arching woody stems with folded, lanceolate leaves batched by colour."""
    rnd = Random(seed)
    wood = mat("Bark", "#4F3C2B")
    foliage = [olive, mat("Laurel", "#333C22"), mat("Young leaves", "#82834A")]
    verts = [[] for _ in foliage]
    faces = [[] for _ in foliage]

    def stem(a, b, r):
        rod("Twig", a, b, r * scale, wood, 6)
        return b

    base = Vector(pos)

    def grow(angle, r, h):
        return Vector((r * cos(angle), r * sin(angle), h)) * scale

    for i in range(count):
        angle = 2.4 * i + rnd.uniform(-0.4, 0.4)
        rise = rnd.uniform(0.35, 0.69)
        start = stem(base, base + grow(angle, 0.07, rise * 0.58), 0.012)
        crotch = stem(start, base + grow(angle, 0.18, rise), 0.009)
        for j in range(4):
            a = angle + rnd.uniform(-1.2, 1.2)
            tip = stem(
                crotch,
                crotch + grow(a, rnd.uniform(0.12, 0.32), rnd.uniform(0.05, 0.36)),
                0.004,
            )
            for k in range(10):
                p = crotch.lerp(tip, 0.32 + 0.075 * k)
                t = a + (-1) ** k * rnd.uniform(0.46, 1.5)
                u = grow(t, rnd.uniform(0.074, 0.133), rnd.uniform(-0.067, 0.08))
                v = grow(
                    t + pi / 2, rnd.uniform(0.017, 0.035), rnd.uniform(-0.016, 0.016)
                )
                c = p + 0.43 * u + grow(t, 0, 0.025)
                slot = rnd.choice([0, 0, 0, 1, 1, 2])
                off = len(verts[slot])
                verts[slot].extend((p, c + v, c - v, c + grow(t, 0, -0.009), p + u))
                faces[slot].extend(
                    tuple(q + off for q in tri)
                    for tri in ((0, 2, 3), (0, 3, 1), (3, 2, 4), (3, 4, 1))
                )
    for vs, fs, m in zip(verts, faces, foliage):
        mesh("Laurel canopy", vs, fs, m, True)


def club(x, y, a):
    def place(u, v, z):
        return (x + cos(a) * u - sin(a) * v, y + sin(a) * u + cos(a) * v, z)

    cyl("Swivel foot", (x, y, 0.104), 0.338, 0.184, ink, 0.022)
    padded(
        "Hide seat",
        place(0, 0.035, 0.31),
        (0.846, 0.884, 0.267),
        leather,
        (0.09 * cos(a), 0.09 * sin(a), a),
        0.68,
    )
    # Crescent-shaped wrap drops to either side of the seat.
    rings = []
    for t in range(21):
        angle = pi * (0.87 + 1.26 * t / 20)
        h = 0.61 - 0.19 * cos(t * pi / 10)
        rings.append(
            [
                place(r * cos(angle), r * sin(angle), 0.26 + h * z)
                for r, z in (
                    (0.379, 0.01),
                    (0.44, 0),
                    (0.479, 0.09),
                    (0.526, 0.89),
                    (0.506, 0.97),
                    (0.449, 1),
                    (0.375, 0.969),
                    (0.336, 0.9),
                    (0.317, 0.27),
                    (0.33, 0.09),
                )
            ]
        )
    loft("Hide wrap", rings[::-1], leather)
    padded(
        "Lumbar",
        place(0, -0.235, 0.552),
        (0.61, 0.185, 0.365),
        leather,
        (0.31, 0, a),
        0.57,
        20,
    )


def dining_chair(x, y, a):
    def p(u, v, h):
        return x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a), h

    for s in (-1, 1):
        rod(
            "Taper leg",
            p(0.215 * s, 0.211, 0),
            p(0.185 * s, 0.153, 0.405),
            0.019,
            "Walnut",
        )
        rod(
            "Taper leg",
            p(0.21 * s, -0.202, 0),
            p(0.185 * s, -0.16, 0.409),
            0.019,
            "Walnut",
        )
        rod(
            "Back stile",
            p(0.185 * s, -0.16, 0.409),
            p(0.196 * s, -0.184, 0.739),
            0.021,
            "Walnut",
        )
    padded(
        "Dining cushion",
        p(0, 0, 0.426),
        (0.521, 0.531, 0.131),
        "Fabric",
        (0, 0, a),
        0.55,
        16,
    )
    hoops = []
    for k in range(17):
        theta = pi * (1.01 + 0.98 * k / 16)
        hoops.append(
            [
                p(r * cos(theta), r * sin(theta) + 0.017, h)
                for r, h in (
                    (0.256, 0.624),
                    (0.283, 0.637),
                    (0.309, 0.797),
                    (0.304, 0.821),
                    (0.272, 0.821),
                    (0.241, 0.637),
                )
            ]
        )
    loft("Bentwood shell", hoops[::-1], "Walnut")


def recliner(x, y):
    for side in [-1, 1]:
        box(
            "Teak runner",
            (x + side * 0.396, y, 0.217),
            (0.068, 2.168, 0.126),
            "Oak",
            0.011,
            segments=2,
        )
        box(
            "Foot",
            (x, y + side * 0.773, 0.094),
            (0.779, 0.067, 0.193),
            "Walnut",
            0.012,
            segments=2,
        )
        rod(
            "Headrest bracket",
            (x + side * 0.33, y - 0.871, 0.248),
            (x + side * 0.33, y - 0.587, 0.607),
            0.017,
            "Bronze",
        )
    for i in range(20):
        box(
            "Teak slat",
            (x, y - 1.016 + 0.107 * i, 0.282),
            (0.92, 0.096, 0.04),
            "Oak",
            0.004,
            segments=1,
        )
    padded(
        "Mattress",
        (x, y + 0.319, 0.373),
        (0.892, 1.494, 0.164),
        "Fabric",
        softness=0.217,
    )
    padded(
        "Adjustable back",
        (x, y - 0.732, 0.579),
        (0.892, 0.844, 0.156),
        "Fabric",
        (-0.55, 0, 0),
        0.225,
    )
    padded(
        "Head pillow",
        (x, y - 0.899, 0.837),
        (0.699, 0.282, 0.141),
        linen,
        (-0.55, 0, 0),
        0.343,
    )
    cyl(
        "Rolled towel",
        (x + 0.15, y + 0.671, 0.537),
        0.082,
        0.454,
        "Fabric",
        0.009,
        (0, pi / 2, 0),
        24,
    )
    for side in [-1, 1]:
        cyl(
            "Woven trim",
            (x + 0.15 + side * 0.161, y + 0.671, 0.537),
            0.083,
            0.026,
            linen,
            0,
            (0, pi / 2, 0),
            24,
        )


def lantern(x, y, z, k=1):
    for level in (0.026, 0.523):
        box(
            "Lantern cap",
            (x, y, z + level * k),
            (0.289 * k, 0.289 * k, 0.049 * k),
            "Bronze",
            0.006,
            segments=1,
        )
    for a in [-1, 1]:
        for b in [-1, 1]:
            box(
                "Lantern frame",
                (x + a * 0.128 * k, y + b * 0.128 * k, z + 0.269 * k),
                (0.012 * k, 0.012 * k, 0.48 * k),
                "Bronze",
            )
    cyl(
        "Lantern candle",
        (x, y, z + 0.184 * k),
        0.077 * k,
        0.294 * k,
        "Glow",
        0.009,
        vertices=16,
    )
    cyl(
        "Lantern grip",
        (x, y, z + 0.556 * k),
        0.029 * k,
        0.043 * k,
        "Brass",
        vertices=16,
    )
