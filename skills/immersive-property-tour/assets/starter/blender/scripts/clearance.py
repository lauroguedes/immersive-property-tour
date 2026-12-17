"""Executed by Blender in a disposable background session."""

from pathlib import Path
import json
import bpy
from mathutils import Vector


def check_path(scene):
    # Nine rays at each sampled pose go to the corners, midpoints and center
    # of the perspective camera's near plane (with a small safety margin).
    count = min(scene.frame_end - scene.frame_start + 1, 2001)
    hits = []
    for index in range(count):
        frame = scene.frame_start + round(
            (scene.frame_end - scene.frame_start) * index / max(1, count - 1)
        )
        scene.frame_set(frame)
        graph = bpy.context.evaluated_depsgraph_get()
        camera = scene.camera.evaluated_get(graph)
        if camera.data.type != "PERSP":
            return {"skipped": "Perspective cameras required"}
        pose = camera.matrix_world
        corners = list(camera.data.view_frame(scene=scene))
        rays = corners + [(corners[i - 1] + corners[i]) * 0.5 for i in range(4)]
        rays.append(sum(corners, Vector((0, 0, 0))) * 0.25)
        for ray in rays:
            depth = max(camera.data.clip_start * 1.1, 0.1)
            vector = pose.to_quaternion() @ (ray * (depth / abs(ray.z)))
            hit, _, _, _, obj, _ = scene.ray_cast(
                graph, pose.translation, vector.normalized(), distance=vector.length
            )
            if hit:
                hits.append({"frame": frame, "object": obj.name})
                break
    return {"samples": count, "flagged_frames": len(hits), "first_hits": hits[:10]}
