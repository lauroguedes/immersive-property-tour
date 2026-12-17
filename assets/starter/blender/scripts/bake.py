"""Pack box faces in a second UV set, then capture Cycles diffuse irradiance."""

import bpy, math
from kit import ROOT


def layout(rects, side):
    # A shelf packer, with the shorter axis vertical on each shelf.
    density = 42
    while density > 2:
        x = y = row = 0
        result = []
        for a, b, _, _ in rects:
            w, h = [max(3, math.ceil(v * density)) + 8 for v in (a, b)]
            if x + w > side:
                y += row
                x = row = 0
            if y + h > side or w > side:
                break
            result.append((x + 4, y + 4, w - 8, h - 8))
            x += w
            row = max(h, row)
        else:
            print("Lightmap density", density, "texels/m")
            return result
        density -= 1
    raise ValueError("Increase lightmap resolution")


def run():
    scene = bpy.context.scene
    bpy.ops.object.select_all(action="DESELECT")
    rects = []
    side = 2048
    for obj in list(scene.objects):
        if obj.type != "MESH" or obj.parent:
            continue
        d = obj.data
        if len(d.polygons) != 6 or len(d.vertices) != 8:
            continue
        if d.materials[0].name in [
            "Glass",
            "Glow",
            "Grass",
            "Gravel",
            "Bronze",
            "Brass",
        ]:
            continue
        if sorted(obj.dimensions)[-2] < 0.15:
            continue
        if not d.uv_layers:
            d.uv_layers.new(name="UVMap")
        d.uv_layers[0].name = "UVMap"
        d.uv_layers.new(name="Light")
        for face in d.polygons:
            v = [d.vertices[i].co for i in face.vertices]
            w, h = (v[0] - v[1]).length, (v[1] - v[2]).length
            rects.append((max(w, h), min(w, h), d, (list(face.loop_indices), w < h)))
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
    if not rects:
        raise ValueError(
            "Add a static wall or floor with a diffuse finish for the light map"
        )
    rects.sort(key=lambda x: -x[1])
    for (_, _, data, (indices, swap)), (x, y, w, h) in zip(rects, layout(rects, side)):
        uv = data.uv_layers["Light"]
        for idx, (a, b) in zip(indices, [(0, 0), (1, 0), (1, 1), (0, 1)]):
            if swap:
                a, b = b, a
            uv.data[idx].uv = ((x + w * a) / side, (y + h * b) / side)
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.join()
    target = bpy.context.object
    target.name = "Indirect light receivers"
    target.data.uv_layers.active_index = 1
    target.data.uv_layers[0].active_render = True
    image = bpy.data.images.new("Irradiance", side, side, float_buffer=True)
    nodes = []
    for mat in target.data.materials:
        tree = mat.node_tree
        node = tree.nodes.new("ShaderNodeTexImage")
        node.image = image
        tree.nodes.active = node
        nodes.append((tree, node))
    scene.cycles.samples = 72
    scene.cycles.max_bounces = 3
    scene.cycles.use_denoising = False
    scene.render.bake.margin = 4
    scene.render.bake.margin_type = "EXTEND"
    scene.render.bake.use_pass_color = False
    scene.render.bake.use_pass_direct = True
    scene.render.bake.use_pass_indirect = True
    bpy.ops.object.bake(type="DIFFUSE", uv_layer="Light")
    import numpy as np

    pixels = np.empty(side * side * 4, dtype=np.float32)
    image.pixels.foreach_get(pixels)
    print(
        "Light percentiles",
        np.percentile(pixels.reshape((-1, 4))[:, :3], [20, 50, 70, 95, 99]),
    )
    pixels.reshape((-1, 4))[:, :3] /= 3
    image.pixels.foreach_set(pixels)
    image.filepath_raw = str(ROOT / "blender/exports/light.png")
    image.file_format = "PNG"
    image.save()
    for tree, node in nodes:
        tree.nodes.remove(node)
    target.data.uv_layers.active_index = 0
    contact_shading()


def contact_shading():
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    from math import sqrt, sin, cos

    objects = []
    verts = []
    faces = []
    for o in bpy.context.scene.objects:
        if (
            o.type != "MESH"
            or o.parent
            or o.data.materials[0].name.startswith(
                ("Glass", "Glow", "Botanical", "Water")
            )
        ):
            continue
        if len(o.data.uv_layers) < 2 and o.location.y >= -1:
            objects.append(o)
        base = len(verts)
        verts.extend(o.matrix_world @ v.co for v in o.data.vertices)
        faces.extend(tuple(i + base for i in f.vertices) for f in o.data.polygons)
    tree = BVHTree.FromPolygons(verts, faces)
    rays = []
    for i in range(16):
        z = sqrt((i + 0.5) / 16)
        r = sqrt(1 - z * z)
        rays.append(Vector((r * cos(i * 2.4), r * sin(i * 2.4), z)))
    for obj in objects:
        d = obj.data
        if d.color_attributes:
            continue
        colors = d.color_attributes.new(
            name="Occlusion", type="BYTE_COLOR", domain="POINT"
        )
        normal = obj.matrix_world.to_3x3()
        for v in d.vertices:
            n = normal @ v.normal
            point = obj.matrix_world @ v.co + n * 0.008
            rotation = n.to_track_quat("Z", "Y")
            occ = 0
            for ray in rays:
                dist = tree.ray_cast(point, rotation @ ray, 0.65)[3]
                if dist != None:
                    occ += 1 - dist / 0.65
            k = max(0.17, 1 - occ * 0.068)
            colors.data[v.index].color = (k, k, k, 1)
        d.color_attributes.active_color = colors
