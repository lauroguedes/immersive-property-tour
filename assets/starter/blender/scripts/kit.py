"""Metre-based building kit. Helpers return editable, unbeveled source meshes."""

from pathlib import Path
from math import sin, cos, tau
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
MATS = ROOT / "blender/materials"
current = None


def group(name):
    global current
    current = bpy.data.collections.get(name)
    if current is None:
        current = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(current)
    return current


def color(hex_string):
    s = hex_string.lstrip("#")
    return tuple((int(s[i : i + 2], 16) / 255) ** 2.2 for i in [0, 2, 4]) + (1,)


def mat(name, hex_string, rough=0.65, metal=0, emit=0):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = bpy.data.materials.new(name)
    m.diffuse_color = color(hex_string)
    m.use_nodes = True
    bs = m.node_tree.nodes.get("Principled BSDF")
    for k, v in [
        ("Base Color", m.diffuse_color),
        ("Roughness", rough),
        ("Metallic", metal),
        ("Emission Color", m.diffuse_color),
        ("Emission Strength", emit),
    ]:
        bs.inputs[k].default_value = v
    return m


def texture(name, source, scale, rough=0.68, cutout=False):
    m = mat(name, "ffffff", rough)
    m["scale"] = scale
    tree = m.node_tree
    bs = tree.nodes.get("Principled BSDF")
    img = tree.nodes.new("ShaderNodeTexImage")
    img.location = (-660, 350)
    img.image = bpy.data.images.load(
        str(MATS / (source + (".png" if cutout else ".jpg"))), check_existing=True
    )
    tree.links.new(img.outputs["Color"], bs.inputs["Base Color"])
    if cutout:
        tree.links.new(img.outputs["Alpha"], bs.inputs["Alpha"])
        m.surface_render_method = "DITHERED"
    else:
        n = tree.nodes.new("ShaderNodeNormalMap")
        n.location = (-380, 0)
        roughness = MATS / (source + "_roughness.jpg")
        n.inputs[0].default_value = 0.88 if roughness.exists() else 0.56
        if roughness.exists():
            physical = tree.nodes.new("ShaderNodeTexImage")
            physical.location = (-660, -340)
            physical.image = bpy.data.images.load(str(roughness), check_existing=True)
            physical.image.colorspace_settings.name = "Non-Color"
            tree.links.new(physical.outputs[0], bs.inputs["Roughness"])
            if name in {"Wool", "Boucle"}:
                bs.inputs["Sheen Weight"].default_value = 0.21
            elif name == "Chestnut hide":
                bs.inputs["Coat Weight"].default_value = 0.12
                bs.inputs["Coat Roughness"].default_value = 0.42
        normal = tree.nodes.new("ShaderNodeTexImage")
        normal.location = (-680, 0)
        normal.image = bpy.data.images.load(
            str(MATS / (source + "_normal.jpg")), check_existing=True
        )
        normal.image.colorspace_settings.name = "Non-Color"
        tree.links.new(normal.outputs[0], n.inputs["Color"])
        tree.links.new(n.outputs[0], bs.inputs["Normal"])
    return m


def palette():
    for name, source, scale in [
        ("Chestnut hide", "leather", 0.52),
        ("Boucle", "boucle", 0.51),
        ("Wool", "rug", 0.93),
        ("Travertine", "travertine", 2.14),
    ]:
        texture(name, source, scale)
    for name, scale in [
        ("Concrete", 2.6),
        ("Oak", 2),
        ("Walnut", 2.5),
        ("Fabric", 0.38),
        ("Stone", 3),
        ("Gravel", 3),
        ("Grass", 4),
        ("Marble", 3.6),
    ]:
        texture(
            name,
            name.lower(),
            scale,
            0.44 if name in ["Stone", "Marble", "Walnut"] else 0.78,
        )
    mat("Bronze", "302720", 0.41, 0.63)
    mat("Brass", "bb8749", 0.32, 0.72)
    mat("Glow", "ffba65", 0.55, 0, 4)
    m = mat("Glass", "b2c6cc", 0.09, 0.25)
    bs = m.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Alpha"].default_value = 0.16
    m.surface_render_method = "BLENDED"


def mesh(name, verts, faces, material, smooth=False):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    (current or bpy.context.scene.collection).objects.link(obj)
    m = bpy.data.materials[material] if isinstance(material, str) else material
    data.materials.append(m)
    if smooth:
        for p in data.polygons:
            p.use_smooth = True
    return obj


def finish(o, loc, rot, bevel, segments):
    o.location = loc
    o.rotation_euler = rot
    if bevel:
        b = o.modifiers.new("Soft arris", "BEVEL")
        b.width = bevel
        b.segments = segments
        b.harden_normals = True
    return o


def box(name, loc, size, material, bevel=0, rot=(0, 0, 0), segments=3):
    a, b, c = [v * 0.5 for v in size]
    verts = [
        (x, y, z) for z in (-c, c) for x, y in ((-a, -b), (a, -b), (a, b), (-a, b))
    ]
    faces = [
        (3, 2, 1, 0),
        (4, 5, 6, 7),
        (0, 1, 5, 4),
        (1, 2, 6, 5),
        (2, 3, 7, 6),
        (3, 0, 4, 7),
    ]
    return finish(mesh(name, verts, faces, material), loc, rot, bevel, segments)


def cyl(name, loc, radius, depth, material, bevel=0, rot=(0, 0, 0), vertices=32):
    n = vertices
    vs = [
        (radius * cos(i * tau / n), radius * sin(i * tau / n), z)
        for z in (-depth / 2, depth / 2)
        for i in range(n)
    ]
    fs = [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)] + [
        tuple(reversed(range(n))),
        tuple(range(n, 2 * n)),
    ]
    o = mesh(name, vs, fs, material)
    for f in list(o.data.polygons)[:n]:
        f.use_smooth = True
    return finish(o, loc, rot, bevel, 3)


def uv_project():
    for d in bpy.data.meshes:
        if d.uv_layers or not d.materials:
            continue
        m = d.materials[0]
        if not m.get("scale"):
            continue
        s = m["scale"]
        uv = d.uv_layers.new(name="UVMap")
        offset = (sum(map(ord, d.name)) % 43) / 43
        for p in d.polygons:
            axis = max(range(3), key=lambda i: abs(p.normal[i]))
            a, b = [i for i in range(3) if i != axis]
            for j in p.loop_indices:
                v = d.vertices[d.loops[j].vertex_index].co
                uv.data[j].uv = (v[a] / s + offset, v[b] / s + 0.5)
