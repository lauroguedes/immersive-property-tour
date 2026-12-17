"""Build and publish the same authored camera, animation and geometry."""

import sys, json
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from kit import ROOT, palette, uv_project, bpy, Vector
import architecture, furniture, details, clearance
from math import atan, tan, radians, degrees

args = sys.argv[sys.argv.index("--") + 1 :]
op = args[0]
plan = json.loads((ROOT / "private/property.json").read_text())
path = ROOT / "blender/scenes/Property.blend"
chapters = plan["rooms"]
rail = plan["route"]
rate = 20
scene = bpy.context.scene


def metal():
    scene.render.engine = "CYCLES"
    p = bpy.context.preferences.addons["cycles"].preferences
    try:
        p.compute_device_type = "METAL"
        p.refresh_devices()
        if "--cpu" not in args and any(d.type == "METAL" for d in p.devices):
            for d in p.devices:
                d.use = d.type == "METAL"
            scene.cycles.device = "GPU"
    except TypeError:
        scene.cycles.device = "CPU"
    if "--cpu" in args:
        scene.cycles.device = "CPU"
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 5
    scene.cycles.transparent_max_bounces = 14


def lighting():
    world = bpy.data.worlds.new("Environment")
    scene.world = world
    world.use_nodes = True
    tree = world.node_tree
    env = tree.nodes.new("ShaderNodeTexEnvironment")
    env.location = (-560, 310)
    env.image = bpy.data.images.load(str(ROOT / "public/textures/alpine.jpg"))
    bg = tree.nodes.get("Background")
    tree.links.new(env.outputs[0], bg.inputs[0])
    bg.inputs[1].default_value = 1.32
    sun = bpy.data.lights.new("Late sun", "SUN")
    sun.energy = 5.3
    sun.color = (1, 0.65, 0.37)
    sun.angle = 0.085
    ob = bpy.data.objects.new("Late sun", sun)
    scene.collection.objects.link(ob)
    ob.rotation_euler = Vector((-16, -9, 5.5)).to_track_quat("Z", "Y").to_euler()
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = 0.32


def camera():
    data = bpy.data.cameras.new("Tour optics")
    cam = bpy.data.objects.new("Property • Dolly", data)
    scene.collection.objects.link(cam)
    scene.camera = cam
    data.clip_start = 0.035
    data.clip_end = 180
    data.sensor_fit = "VERTICAL"
    scene.frame_start = 1
    scene.frame_end = 100 * rate + 1
    for p, x, y, z, yaw, pitch, vf in rail:
        cam.location = (x, y, z)
        cam.rotation_euler = (radians(90 + pitch), 0, -radians(yaw))
        data.lens = data.sensor_height * 0.5 / tan(radians(vf * 0.5))
        for o, prop in [(cam, "location"), (cam, "rotation_euler"), (data, "lens")]:
            o.keyframe_insert(prop, frame=round(p * rate) + 1)
    cam.animation_data.action.name = "Dolly • north through the house"
    data.animation_data.action.name = "Tour • dolly and field of view"

    for c in chapters:
        scene.timeline_markers.new(c["name"], frame=c["shot"] * rate + 1)
    scene.frame_set(1)


def structure():
    group = architecture.group
    group("Envelope")
    for name, centre, size, material, angle in plan["boxes"]:
        architecture.box(
            name,
            centre,
            size,
            material,
            min(0.012, min(size) * 0.16),
            (0, 0, radians(angle)),
        )
    for row in plan["windows"]:
        architecture.window(*row)
    if "entry" in plan:
        x, y, z, w, h, start, end = plan["entry"]
        pivot = bpy.data.objects.new("EntryPivot", None)
        scene.collection.objects.link(pivot)
        pivot.location = (x, y, z)
        door = architecture.box(
            "Entrance",
            (w / 2, 0, h / 2),
            (w - 0.025, 0.072, h - 0.024),
            "Walnut",
            0.006,
        )
        handle = architecture.box(
            "Handle", (w - 0.12, -0.075, h * 0.44), (0.028, 0.04, 0.64), "Brass", 0.006
        )
        door.parent = handle.parent = pivot
        for p, angle in [(0, 0), (start, 0), (end, 91), (100, 91)]:
            pivot.rotation_euler.z = radians(angle)
            pivot.keyframe_insert("rotation_euler", frame=round(p * rate) + 1)
    group("Practical lights")
    for x, y, z, power in plan["lights"]:
        architecture.area("Wash", (x, y, z), power, 1.6)
    group("Details")
    details.furnish(plan)


def sample():
    cam = scene.camera
    rows = []
    for frame in range(1, scene.frame_end + 1):
        scene.frame_set(frame)
        x, y, z = cam.location
        pitch, _, heading = cam.rotation_euler
        fov = degrees(2 * atan(cam.data.sensor_height * 0.5 / cam.data.lens))
        entry = bpy.data.objects.get("EntryPivot")
        a = entry.rotation_euler.z if entry else 0
        b = (
            bpy.data.objects["SlideR"].location.x - 0.9
            if "SlideR" in bpy.data.objects
            else 0
        )
        rows.append(
            [round(v, 6) for v in (x, z, -y, heading, pitch - radians(90), fov, a, b)]
        )
    (ROOT / "public/data/rail.json").write_text(json.dumps(rows, separators=(",", ":")))
    scene.frame_set(1)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    global scene
    scene = bpy.context.scene
    bpy.context.preferences.filepaths.save_version = 0
    palette()
    furniture.palette()
    structure()
    uv_project()
    lighting()
    metal()
    camera()
    scene.render.resolution_x = 1920
    scene.render.resolution_y = 1080
    scene.render.resolution_percentage = 100
    scene.cycles.samples = 48
    bpy.ops.wm.save_as_mainfile(filepath=str(path), relative_remap=True)


def export():
    sample()
    if not bpy.context.scene.camera:
        raise ValueError("Missing tour camera")
    import bake

    bake.run()
    bpy.ops.export_scene.gltf(
        filepath=str(ROOT / "blender/exports/house.glb"),
        export_format="GLB",
        export_apply=True,
        export_animations=False,
        export_cameras=False,
        export_lights=False,
        export_vertex_color="ACTIVE",
        export_yup=True,
        export_image_format="AUTO",
    )


def render():
    draft = op == "draft"
    scene.cycles.samples = 5 if draft else 48
    scene.render.resolution_percentage = 40 if draft else 100
    scene.render.image_settings.file_format = "PNG"
    shots = [int(s) for s in args if s.isdigit()] or [c["shot"] for c in chapters]
    for p in shots:
        scene.frame_set(p * rate + 1)
        scene.render.filepath = str(
            ROOT
            / "blender/renders"
            / (("draft" if draft else "view") + str(p) + ".png")
        )
        bpy.ops.render.render(write_still=True)


if op == "scene":
    build()
else:
    bpy.ops.wm.open_mainfile(filepath=str(path))
    scene = bpy.context.scene
    metal()
    if op in ("draft", "render"):
        render()
    elif op == "inspect":
        result = clearance.check_path(scene)
        print(result)
        if result.get("flagged_frames", 1):
            raise RuntimeError("Review the camera route and openings before exporting")
    elif op == "export":
        export()
