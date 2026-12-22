"""Run in Blender 5 after qa/sculta-armada.mjs. Model fitted panels in metres.
Coordinates are X, height, longitudinal, reference U and V in panel.jpg pixels.
The negative Y axis of Blender maps to the forward +Z axis of the game.
"""
import bpy
import bmesh
import math
from pathlib import Path
from mathutils import Vector

root = Path(__file__).resolve().parents[1]
work = root / 'qa/tmp-route/sculta'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(work / 'armada.glb'), merge_vertices=False)
objects = bpy.data.objects
atlas = bpy.data.images.load(str(work / 'diffuse.jpg'))
atlas.pack()
material = objects['supra_body'].active_material
material.node_tree.nodes.get('Image Texture').image = atlas
material.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value = .62
for obj in list(objects):
    if obj.type == 'MESH':
        for uv in obj.data.uv_layers.active.data:
            uv.uv.x *= .5

panels = {}
def skin(owner, name, rows, inward, depth=.012):
    # Build the outer skin and an inner return, with a lip all the way round.
    w = len(rows[0])
    n = w*len(rows)
    points = [p for row in rows for p in row]
    coords = [(x, -z, y) for x,y,z,u,v in points]
    tex = [((1024+u)/2048,1-v/1024) for x,y,z,u,v in points]
    delta = Vector((inward[0],-inward[2],inward[1])).normalized()*depth
    coords += [Vector(p)+delta for p in coords]
    faces = []
    for j in range(len(rows)-1):
        for i in range(w-1):
            a=j*w+i
            face=[a,a+1,a+w+1,a+w]
            faces += [face,[k+n for k in reversed(face)]]
    edge = list(range(w))+list(range(2*w-1,n,w))+list(range(n-2,n-w-1,-1))+list(range(n-2*w,0,-w))
    for a,b in zip(edge,edge[1:]+edge[:1]):
        faces.append([a,a+n,b+n,b])
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(coords,[],faces)
    mesh.update()
    uv=mesh.uv_layers.new(name='UVMap')
    for loop in mesh.loops:
        uv.data[loop.index].uv=tex[loop.vertex_index%n]
    bm=bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    assert all(e.is_manifold for e in bm.edges), name
    for e in bm.edges:
        e.smooth=e.calc_face_angle(0)<.93
    for face in bm.faces:
        face.smooth=True
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(material)
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent=objects[owner].parent
    panels.setdefault(owner,[]).append(obj)
    return obj

def fairing(owner,name,cols,depth=.017):
    # Each profile spans the lower swage, shoulder and upper lip.
    for s in (-1,1):
        rows=[]
        for x,z,l,h,u,v,b in cols:
            rows.append([(s*(x-.012),l,z,u,b),(s*x,l*.53+h*.47,z,u,b*.53+v*.47),(s*(x-.008),h,z,u,v)])
        skin(owner,name,rows,(-s,0,0),depth)

def mask(owner,name,columns,center,depth=.028):
    # Curved left/right shells meet on the nose. Preserve all lens contours.
    for s in (-1,1):
        rows=[[(s*(x if x else -.001),y,z,center+s*(u-center),v) for x,y,z,u,v in col] for col in columns]
        skin(owner,name,rows,(-s*.42,-.14,-1),depth)

# Aerox: bronze beltline, bifurcated headlamp and angular wind deflector.
fairing('aerox_body','Aerox • panel perunggu',[
 (.166,-.766,.686,.825,87,115,135),(.211,-.539,.551,.743,120,132,153),
 (.231,-.326,.459,.644,145,143,173),(.234,-.153,.386,.585,174,155,184),
 (.207,.112,.35,.423,204,177,193)],.035)
fairing('aerox_body','Aerox • tameng samping',[
 (.194,.118,.2,.429,222,161,192),(.242,.25,.234,.638,238,139,196),
 (.259,.357,.383,.745,248,119,174),(.267,.464,.561,.856,262,110,158),
 (.262,.555,.604,.831,275,112,146),(.195,.661,.658,.775,293,127,143)],.034)
mask('aerox_body','Aerox • lampu ganda',[
 [(0,.652,.77,448,153),(0,.725,.778,448,132),(0,.814,.657,448,118),(0,.921,.467,448,99)],
 [(.075,.649,.756,461,151),(.091,.747,.742,463,129),(.083,.831,.632,463,117),(.089,.925,.454,462,99)],
 [(.169,.675,.695,474,147),(.178,.789,.675,476,121),(.163,.874,.573,475,109),(.163,.913,.46,475,99)],
 [(.233,.698,.605,480,136),(.245,.807,.603,480,116),(.223,.871,.543,478,106),(.194,.894,.475,477,100)]],448,.054)
mask('aerox_fork','Aerox • penutup setang',[
 [(0,.961,.622,448,85),(0,1.059,.582,448,62),(0,1.124,.418,448,55)],
 [(.079,.969,.606,459,82),(.106,1.059,.546,461,65),(.09,1.101,.434,460,60)],
 [(.143,.993,.548,469,76),(.171,1.038,.517,473,71),(.14,1.069,.447,465,68)]],448)

# Underbone frame with red and silver chevrons on its own cowl.
fairing('supra_body','Supra • panel ekor',[
 (.138,-.826,.751,.813,61,324,330),(.17,-.659,.643,.758,80,329,345),
 (.183,-.479,.556,.712,105,338,363),(.181,-.269,.466,.614,134,347,379),
 (.165,-.107,.431,.526,156,368,384),(.162,.108,.379,.466,193,377,388)],.029)
fairing('supra_body','Supra • chevron',[
 (.138,.104,.28,.467,207,383,398),(.152,.163,.178,.526,215,375,404),(.169,.219,.382,.616,220,361,387),
 (.219,.329,.533,.741,233,337,368),(.227,.422,.625,.875,242,314,353),
 (.219,.524,.665,.842,253,319,342),(.167,.613,.696,.78,264,326,336)],.033)
mask('supra_body','Supra • sein',[
 [(0,.661,.7,428,344),(0,.774,.694,428,324),(0,.921,.534,428,301)],
 [(.068,.663,.682,438,342),(.092,.762,.681,441,326),(.109,.895,.526,445,303)],
 [(.148,.667,.626,451,339),(.166,.808,.606,454,322),(.171,.897,.47,455,303)],
 [(.186,.664,.568,455,338),(.199,.793,.565,455,323),(.197,.868,.478,453,308)]],428,.047)

# Classic and step-through headlights have separate cut lines.
for name,cx,upper in [('supra',427,265),('mio',438,883)]:
    y=objects[name]['y']
    z=objects[name]['z']
    mask(name+'_fork',name+' • reflektor',[
     [(0,y-.09,z+.201,cx,upper+28),(0,y-.019,z+.208,cx,upper+13),(0,y+.056,z+.152,cx,upper-3)],
     [(.073,y-.073,z+.196,cx+12,upper+25),(.084,y-.015,z+.193,cx+12,upper+13),(.088,y+.052,z+.142,cx+12,upper-2)],
     [(.134,y-.042,z+.16,cx+21,upper+21),(.144,y-.012,z+.163,cx+21,upper+12),(.143,y+.045,z+.105,cx+21,upper+1)],
     [(.166,y-.036,z+.11,cx+27,upper+19),(.181,y-.002,z+.106,cx+28,upper+11),(.166,y+.038,z+.08,cx+26,upper+5)]],cx,.034)

# Mio's smile-shaped indicator lenses and high, tapered violet tail.
fairing('mio_body','Mio • grafis ungu',[
 (.157,-.723,.645,.756,291,941,954),(.179,-.586,.56,.704,275,948,966),
 (.184,-.416,.474,.642,252,956,979),(.183,-.26,.417,.544,227,970,989),
 (.171,-.136,.351,.419,200,991,1000)],.026)
mask('mio_body','Mio • sein senyum',[
 [(0,.567,.715,438,975),(0,.629,.721,438,962),(0,.785,.602,438,944),(0,.902,.46,438,918)],
 [(.086,.573,.708,452,971),(.097,.661,.689,453,956),(.092,.815,.592,452,942),(.104,.893,.446,454,919)],
 [(.162,.611,.651,463,965),(.173,.749,.634,465,945),(.161,.848,.562,464,934),(.159,.885,.428,462,922)],
 [(.192,.654,.576,467,955),(.21,.765,.57,467,943),(.191,.831,.537,467,933),(.172,.86,.452,464,927)]],438,.05)
fairing('mio_body','Mio • dinding depan',[
 (.157,.288,.217,.382,119,961,999),(.193,.392,.331,.86,108,925,995),
 (.21,.496,.54,.83,93,932,972),(.192,.589,.587,.739,76,953,970)],.034)

# RX-King tank: sloping shoulder, knee recess, zig-zag inlay and side cover.
fairing('rxking_body','RX • tangki biru',[
 (.14,-.152,.69,.756,147,518,526),(.181,-.065,.665,.837,160,504,526),
 (.198,.059,.659,.878,181,499,525),(.208,.204,.676,.911,206,491,524),
 (.198,.283,.7,.925,222,486,517),(.187,.344,.753,.911,233,487,508),
 (.141,.403,.795,.875,237,491,501)],.032)
fairing('rxking_body','RX • tutup filter',[
 (.13,-.499,.659,.737,109,536,544),(.153,-.406,.575,.736,119,536,552),
 (.158,-.287,.53,.722,138,535,561),(.154,-.193,.572,.71,155,534,558),
 (.151,-.126,.673,.708,166,533,539)],.023)

# MPV lamp units wrap from the horizontal grille around both fenders.
for name in ['innova','veloz']:
    car=objects[name]
    L,w=car['L'],car['w']
    big=name=='innova'
    y=.829 if big else .774
    mask(name+'_body',name+' • lampu proyektor',[
     [(.406,y-.089,L+.052,686,723),(.411,y+.085,L+.031,684,709)],
     [(.58,y-.07,L+.035,702,722),(.578,y+.098,L+.011,701,706)],
     [(w-.17,y-.046,L-.017,716,720),(w-.178,y+.126,L-.062,715,701)],
     [(w-.068,y-.012,L-.102,722,718),(w-.073,y+.152,L-.151,719,700)],
     [(w-.003,y+.074,L-.286,723,713),(w-.022,y+.172,L-.416,719,700)]],646,.053)
    if big:
        skin('innova_body','Innova • pelat depan',[
          [(x,.388,L+.084,u,772),(x,.512,L+.084,u,756)]
          for x,u in [(-.219,628),(.219,665)]],(0,0,-1),.018)
        mask('innova_body','Innova • grille',[
          [(0,.508,L+.059,646,749),(0,.757,L+.078,646,722),(0,.944,L+.054,646,706)],
          [(.39,.508,L+.064,683,749),(.418,.757,L+.082,685,722),(.387,.938,L+.054,683,707)],
          [(.54,.535,L+.051,696,746),(.493,.761,L+.068,689,722),(.444,.931,L+.054,686,709)]],646,.052)
        for s in (-1,1):
            # Front and rear door character lines match up with the belt.
            for part,a,b,ua,ub in [('body',-1.033,-.19,309,239),('exit' if s>0 else 'driver',-.176,.977,236,146)]:
                rows=[]
                for j in range(4):
                    t=j/3
                    z=a*(1-t)+b*t
                    u=ua*(1-t)+ub*t
                    rows.append([(s*(w-.011),.361,z,u,771),(s*(w+.014),.532,z,u,751),
                                 (s*(w+.016),.889,z,u,719),(s*(w-.021),1.142,z,u,691)])
                skin(name+'_'+part,'Innova • pintu',rows,(-s,0,0),.021)

# The tail lamps, instrument bezels and lower nacelles have individual UVs.
for kind,cx,top,base,z in [
        ('mio',606,931,965,-.843),('supra',590,309,341,-.929),
        ('aerox',602,95,118,-.916)]:
    yy={'mio':.715,'supra':.783,'aerox':.824}[kind]
    rows=[]
    for a,d in [(-1,.037),(-.69,0),(0,-.012),(.69,0),(1,.037)]:
        u=cx+a*(17 if kind!='aerox' else 18)
        rows.append([(a*.114,yy-.063,z-.039+d,u,base),
                     (a*.123,yy+.003,z-.048+d,u,(top+base)/2),
                     (a*.095,yy+.045,z-.033+d,u,top)])
    skin(kind+'_body',kind+' • mika belakang',rows,(0,0,1),.043)
    if kind!='supra':
        for side in (-1,1):
            # Small triangular kick panels just above the floor board.
            x=.222 if kind=='aerox' else .174
            a=252 if kind=='aerox' else 105
            v=171 if kind=='aerox' else 957
            skin(kind+'_body',kind+' • ambang',[
             [(side*(x-.026),.208,.175,a+1,v+19),(side*(x-.026),.256,.183,a+3,v+16)],
             [(side*x,.211,.282,a+6,v+17),(side*(x+.007),.454,.342,a+6,v+5)],
             [(side*(x-.005),.361,.381,a+8,v+13),(side*(x+.008),.551,.409,a+10,v)]],(-side,0,0),.02)
# Sculpt the lower folds of the leg shield around the front wheel.
for s in (-1,1):
    skin('aerox_body','Aerox • kisi samping',[
      [(s*.202,.197,.163,232,200),(s*.238,.298,.204,231,191),(s*.227,.461,.163,223,168)],
      [(s*.231,.286,.314,250,195),(s*.255,.405,.312,250,175),(s*.255,.563,.288,240,150)],
      [(s*.249,.479,.384,266,174),(s*.274,.554,.413,265,161),(s*.277,.632,.435,260,145)],
      [(s*.233,.572,.459,277,160),(s*.268,.611,.502,274,154),(s*.271,.667,.532,274,143)]
    ],(-s,0,0),.019)
# Enclose the upper corner of the rear quarter window with its D pillar.
for s in [-1,1]:
    skin('innova_body','Innova • kaca samping',[
        [(s*.866,1.184,-2.229,397,674),(s*.829,1.405,-2.084,390,658),(s*.773,1.649,-1.979,388,638)],
        [(s*.878,1.19,-1.673,350,677),(s*.832,1.428,-1.649,348,658),(s*.782,1.674,-1.586,346,638)],
        [(s*.869,1.185,-1.064,317,679),(s*.828,1.428,-1.108,317,660),(s*.781,1.667,-1.152,316,638)]
    ],(-s,0,0),.029)
    skin('veloz_body','Veloz • lampu kabut',[
        [(s*.542,.34,2.151,701,758),(s*.577,.518,2.154,701,745),(s*.61,.635,2.14,705,733)],
        [(s*.643,.337,2.145,717,764),(s*.651,.525,2.15,717,748),(s*.65,.64,2.143,717,731)],
        [(s*.701,.358,2.089,724,758),(s*.716,.506,2.12,724,747),(s*.703,.61,2.118,724,730)]
    ],(-s*.33,0,-1),.046)
    skin('innova_body','Innova • lekuk bemper',[
        [(s*.577,.358,2.419,701,759),(s*.554,.539,2.408,701,745),(s*.616,.685,2.396,705,731)],
        [(s*.699,.338,2.416,717,764),(s*.722,.55,2.421,717,748),(s*.714,.682,2.409,717,731)],
        [(s*.792,.342,2.316,724,758),(s*.812,.533,2.341,724,747),(s*.798,.644,2.327,724,730)]
    ],(-s*.33,0,-1),.046)
# Rear tailgate and recessed licence surround use the actual rear view.
skin('innova_body','Innova • pintu bagasi',[
 [(x,.557,-2.393+abs(x)*.026,u,737),
  (x,.774,-2.423+abs(x)*.042,u,722),
  (x,.956,-2.413+abs(x)*.052,u,701),
  (x,1.148,-2.401+abs(x)*.05,u,684)]
 for x,u in [(-.688,969),(-.345,940),(0,910),(.345,880),(.688,851)]],(0,0,1),.063)
# Inner cheek cover joins the air-box and frame on the RX.
for side in [-1,1]:
    skin('rxking_body','RX • blok mesin',[
      [(side*.151,.331,-.182,167,595),(side*.164,.453,-.176,168,575)],
      [(side*.163,.298,-.073,181,601),(side*.162,.475,-.073,182,574)],
      [(side*.155,.313,.066,202,599),(side*.15,.454,.073,202,579)],
      [(side*.124,.347,.112,207,595),(side*.13,.432,.122,208,583)]],(-side,0,0),.027)
    skin('rxking_body','RX • sirip silinder',[
      [(side*.134,.459,-.054,171,575),(side*.13,.626,-.003,184,542)],
      [(side*.136,.471,.101,206,578),(side*.136,.648,.175,226,551)]],(-side,0,0),.013)
# Use continuous door paint gradients on the sheet metal around both arches.
# Project only the primary body shell, leaving lamp and glazing UVs intact.
chassis = objects['innova_body'].data
uvs = chassis.uv_layers.active.data
for face in chassis.polygons:
    if abs(face.normal.x) < .63:
        continue
    if not all(.126 < uvs[i].uv.x < .249 and uvs[i].uv.y > .754 for i in face.loop_indices):
        continue
    for i in face.loop_indices:
        p=chassis.vertices[chassis.loops[i].vertex_index].co
        u=186+min(20,max(-20,p.y*11))
        v=max(691,min(771,805-p.z*99))
        uvs[i].uv=((1024+u)/2048,1-v/1024)
# Keep separate editable panels in the .blend, then batch them into their
# steering / door / body mesh for runtime without flattening wheel pivots.
bpy.ops.object.select_all(action='DESELECT')
for owner, parts in panels.items():
    for obj in parts:
        bevel=obj.modifiers.new('Bibir panel','BEVEL')
        bevel.width=.004
        bevel.segments=2
        bevel.angle_limit=1.09
        bevel.harden_normals=True
        obj.select_set(True)
        bpy.context.view_layer.objects.active=obj
        bpy.ops.object.modifier_apply(modifier=bevel.name)
        col=obj.data.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
        tint=(1,1,1,1)
        if 'kaca samping' in obj.name:
            tint=(.54,.61,.67,1)
        if 'penutup setang' in obj.name:
            tint=(.35,.37,.4,1)
        for c in col.data:
            c.color=tint
        obj.select_set(False)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'Armada-Nyatnyono.blend'),compress=True)
for owner,parts in panels.items():
    bpy.ops.object.select_all(action='DESELECT')
    main=objects[owner]
    main.select_set(True)
    bpy.context.view_layer.objects.active=main
    for obj in parts:
        obj.select_set(True)
    bpy.ops.object.join()
    print('BATCH',owner,len(main.data.polygons),list(main.data.color_attributes.keys()))
bpy.ops.export_scene.gltf(filepath=str(root/'Armada-Nyatnyono.glb'),export_format='GLB',export_image_format='AUTO',export_extras=True,export_yup=True,export_texcoords=True,export_normals=True)

