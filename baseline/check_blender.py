"""Run via Blender's --python in a fresh background process."""
import bpy
import bmesh
import os
import runpy
from math import isclose
from pathlib import Path
from tempfile import TemporaryDirectory

here = Path(__file__).resolve().parent
old = Path.cwd()
if not bpy.app.background or not __debug__:
    raise RuntimeError('Use Blender in background mode with assertions enabled.')
with TemporaryDirectory(dir=old) as folder:
    try:
        os.chdir(folder)
        runpy.run_path(str(here/'demo.py'))
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.wm.obj_import(filepath=str(Path('lab-output/tower.obj').resolve()),
                              forward_axis='NEGATIVE_Z', up_axis='Y')
    finally:
        os.chdir(old)
obj, = bpy.context.selected_objects
bpy.context.view_layer.update()
mesh = bmesh.new()
mesh.from_mesh(obj.data)
mesh.transform(obj.matrix_world)
mesh.normal_update()
assert (len(mesh.verts), len(mesh.edges), len(mesh.faces)) == (12,20,10)
assert all(e.is_manifold and e.is_contiguous for e in mesh.edges)
center = sum((v.co for v in mesh.verts),obj.location*0) / len(mesh.verts)
assert all((f.calc_center_median()-center).dot(f.normal)>0 for f in mesh.faces)
bottom, *_, top = sorted(mesh.faces,key=lambda f:f.calc_center_median().z)
assert bottom.normal.z < -.999 and top.normal.z > .999
vol = mesh.calc_volume(signed=True)
assert isclose(vol,9.28,abs_tol=1e-5)
print('Blender',bpy.app.version_string,'closed mesh, outward normals, signed volume',vol)
mesh.free()
