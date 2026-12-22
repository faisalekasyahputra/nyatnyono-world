"""Build an editable, packed Blender file from the exact near meshes in game."""
import bpy
from pathlib import Path

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(Path('qa/tmp-route/bengkel/garage.glb').resolve()),import_pack_images=True)
for obj in list(bpy.data.objects):
    if obj.name.endswith('_far'):
        bpy.data.objects.remove(obj,do_unlink=True)
    elif obj.type=='MESH':
        assert len(obj.data.polygons) and obj.data.uv_layers and obj.data.color_attributes, obj.name
roots=[obj for obj in bpy.context.scene.objects if obj.parent is None]
assert len(roots)==9
for obj in roots:
    obj.location.x*=1.35
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.shading.color_type='TEXTURE'
            view.shading.type='MATERIAL'
            view.region_3d.view_distance=21
            view.region_3d.view_rotation=(.812,.567,.079,.113)
bpy.ops.object.select_all(action='DESELECT')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(Path('Armada-Desa.blend').resolve()),compress=True)
