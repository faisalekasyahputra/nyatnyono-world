import bpy, numpy as np
from pathlib import Path
from mathutils import Vector
p=Path('qa/tmp-route/bengkel')
for d in p.iterdir():
 if not d.is_dir(): continue
 bpy.ops.wm.read_factory_settings(use_empty=True)
 f=next(f for f in d.rglob('*') if f.suffix in ['.glb','.gltf','.fbx','.usdz'])
 file=str(f.resolve())
 if f.suffix=='.fbx':bpy.ops.import_scene.fbx(filepath=file,use_image_search=True)
 elif f.suffix=='.usdz':bpy.ops.wm.usd_import(filepath=file)
 else:bpy.ops.import_scene.gltf(filepath=file,import_pack_images=True)
 bpy.context.view_layer.update()
 pts=[]
 with open(d/'log.txt','w',encoding='utf8') as out:
    for o in bpy.context.scene.objects:
        if o.type!='MESH' or not o.data.vertices:continue
        vs=np.empty(len(o.data.vertices)*3,np.float32)
        o.data.vertices.foreach_get('co',vs)
        m=np.array(o.matrix_world);vs=vs.reshape(-1,3)@m[:3,:3].T+m[:3,3]
        pts.append(vs)
        print(o.name,len(vs),np.round(vs.min(0),4),np.round(vs.max(0),4),[x.name for x in o.material_slots][:4],file=out)
    for mat in bpy.data.materials:
        print('MAT',mat.name,[(n.image.name,list(n.image.size)) for n in mat.node_tree.nodes if n.type=='TEX_IMAGE' and n.image] if mat.node_tree else '',file=out)
    a=np.vstack(pts)
    print('TOTAL',d.name,len(pts),len(a),len(bpy.data.materials),a.min(0),a.max(0),file=out)
    np.save(d/'pts.npy',a)
 bpy.ops.wm.save_as_mainfile(filepath=str((p/(d.name+'.blend')).resolve()))
