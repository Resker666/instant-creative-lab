"""Run with Blender 4.3 in background mode. Compare imported and source world transforms."""
import json
import subprocess
from pathlib import Path
import bpy
from mathutils import Matrix

HERE = Path(__file__).resolve().parent
sample_all = """
const {TOTAL,FPS,sample}=require('./scene.cjs');
console.log(JSON.stringify(Array.from({length:TOTAL+1},(_,f)=>sample(f/FPS).bones)));
"""
reference = json.loads(subprocess.check_output(['node', '-e', sample_all], cwd=HERE))
# Use an empty temporary scene only in a fresh background Blender session.
assert bpy.app.background and not bpy.data.filepath
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 24
bpy.ops.import_scene.gltf(filepath=str(HERE / 'traveller.glb'))
objects = {obj.name: obj for obj in scene.objects if obj.type == 'MESH'}
assert objects.keys() == reference[0].keys()
assert all(obj.animation_data and obj.animation_data.action for obj in objects.values())
# Blender converts glTF vertex coordinates from Y-up to Z-up on import.
basis = Matrix.Rotation(1.5707963267948966, 4, 'X')
worst = 0
for frame, src in enumerate(reference):
    scene.frame_set(frame)
    for name, b in src.items():
        world = objects[name].matrix_world @ basis
        error = max(abs(world[i][j] - b[key][i])
                    for j, key in enumerate(('x', 'y', 'z', 'p')) for i in range(3))
        worst = max(worst, error)
        assert error < 1e-5, (name, frame, error, world, b)
print('GLB verified:', len(objects), 'animated groups,', len(reference),
      'poses, max matrix element error', worst)
