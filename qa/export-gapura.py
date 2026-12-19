"""Blender -b --disable-autoexec project_gapura[1].blend --python qa/export-gapura.py
Read-only extraction. Keep the two gate collections and the packed batik.
"""
import bpy, struct, math
from pathlib import Path
from collections import defaultdict
from mathutils import Vector
dest = Path(__file__).resolve().parents[1] / 'src' / 'materials'
groups=defaultdict(lambda: ({},[]))
objects=[o for c in ['GAPURA','ring atas'] for o in bpy.data.collections[c].objects if o.type in ('FONT','CURVE','MESH')]
for obj in objects:
    if obj.type in ('CURVE','FONT'):
        obj.data.resolution_u=6
        obj.data.bevel_resolution=1
    if obj.name=='Text.002':
        obj.data.body='Desa Religi Nyatnyono'
bpy.context.view_layer.update()
deps=bpy.context.evaluated_depsgraph_get()
for obj in objects:
    eo=obj.evaluated_get(deps)
    mesh=eo.to_mesh()
    mesh.calc_loop_triangles()
    coords=[eo.matrix_world @ v.co for v in mesh.vertices]
    if obj.name=='Text.002':
        lo,hi=min(v.x for v in coords),max(v.x for v in coords)
        for v in coords:
            v.x=-9.5+9.82*(v.x-lo)/(hi-lo)
    for face in mesh.loop_triangles:
        if face.area<1e-10: continue
        material=obj.material_slots[face.material_index].name
        slot=int(material.split('.')[-1]) if '.' in material else 0
        vertices,indices=groups[slot]
        for index in face.vertices:
            x,y,z=coords[index]
            pt=tuple(round(a*2000) for a in (x+4.616,z+3.68,-y))
            indices.append(vertices.setdefault(pt,len(vertices)))
    eo.to_mesh_clear()
with (dest/'gapura.bin').open('wb') as file:
    for slot,(vertices,indices) in sorted(groups.items()):
        assert len(vertices)<65536 and len(indices)%3==0
        file.write(struct.pack('<HHI',slot,len(vertices),len(indices)))
        for v in vertices: file.write(struct.pack('<hhh',*v))
        file.write(struct.pack('<%dH'%len(indices),*indices))
        print('material',slot,'vertices',len(vertices),'triangles',len(indices)//3)
(dest/'batik-gapura.jpg').write_bytes(bpy.data.images['batik solo 5.jpg'].packed_file.data)
