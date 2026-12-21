"""Bake the supplied materials to one atlas per model. Run in Blender after ukur.py."""
import bmesh
from mathutils import Vector
import bpy,numpy as np,json,subprocess,math
from pathlib import Path
base=Path('qa/tmp-route/bengkel')
# axis of travel, metres per unit, transverse centre, height of ground,
# front/rear axle in source, wheel radius, grip, seat, footrests.
spec={
 'pcx':('x',1.035,.0106,-.0016,.7152,-.5727,.264,[.286,1.019,.131],[0,.775,-.228],[.171,.235,.08]),
 'cub':('x',7.62,.0273,-.0035,.091,-.0765,.282,[.332,.923,.252],[0,.78,-.313],[.15,.215,.05]),
 'drag':('y',.938,0,-.002,.757,-.87,.301,[.308,.783,.426],[0,.694,-.319],[.181,.191,.062]),
 'cafe':('x',.938,.115,0,1.061,-.451,.321,[.346,1.084,.305],[0,.815,-.324],[.192,.211,-.097]),
 'vario':('-y',.933,-.027,0,-.744,.679,.253,[.297,1.029,.236],[0,.767,-.303],[.15,.209,.152]),
 'lx':('x',.418,-.438,.183,1.625,-1.57,.221,[.293,.978,.259],[0,.852,-.246],[.136,.22,.103]),
 'kuhl':('-y',100,0,-.000112,-.01215,.0124,.339),
 'a90':('-y',100,0,-.000112,-.01215,.0124,.339),
 'rz':('-y',1,-.0133,-.1539,-1.234,1.324,.327)}
def polish(points,normals):
 # Smooth the shading along a panel, never across gaps or sharp creases.
 # Work on welded position/normal pairs so UV splits don't show in highlights.
 p,ids=np.unique(np.hstack((points,normals)).round(5),axis=0,return_inverse=True)
 indices=ids.reshape(-1,3)
 edges=np.unique(np.sort(np.column_stack((indices.flatten(),np.roll(indices,1,axis=1).flatten()))),axis=0)
 src,dst=np.vstack((edges,edges[:,::-1])).T
 n=p[:,3:]
 # Bilateral weights keep a character line sharp even in a dense curved area.
 dot=(n[src]*n[dst]).sum(axis=1)
 d=np.linalg.norm(p[src,:3]-p[dst,:3],axis=1)
 weight=np.clip((dot-.83)/.17,0,1)**2*np.exp(-(d/.043)**2)
 def gather(values):
    return np.bincount(src,weights=values,minlength=len(p))
 total=np.maximum(gather(weight),1e-8)[:,None]
 original=n.copy()
 for _ in range(10):
    mean=np.column_stack([gather(v*weight) for v in n[dst].T])/total
    n=.22*n+.73*mean+.05*original
    n/=np.maximum(np.linalg.norm(n,axis=1)[:,None],1e-8)
 return n[ids.reshape(-1)]

def round_seat(triangles):
 # Split the seat only once. Project each edge midpoint onto the two
 # tangent planes so the silhouette rounds out without shrinking the seat.
 # A seam has two lighting normals. Give both faces the same new midpoint.
 pts,index=np.unique(triangles[:,:3].round(5),axis=0,return_inverse=True)
 index=index.reshape(-1)
 normals=np.zeros_like(pts)
 np.add.at(normals,index,triangles[:,3:6])
 normals/=np.maximum(np.linalg.norm(normals,axis=1,keepdims=True),1e-8)
 triangles[:,3:6]=normals[index]
 a,b,c=triangles.reshape(-1,3,11).transpose(1,0,2)
 def middle(a,b):
    m=(a+b)*.5
    edge=b[:,:3]-a[:,:3]
    u,v=a[:,3:6],b[:,3:6]
    m[:,:3]+=((edge*v).sum(axis=1,keepdims=True)*v-(edge*u).sum(axis=1,keepdims=True)*u)*.125
    m[:,3:6]/=np.maximum(np.linalg.norm(m[:,3:6],axis=1,keepdims=True),1e-8)
    return m
 ab,bc,ca=middle(a,b),middle(b,c),middle(c,a)
 return np.stack((a,ab,ca, ab,b,bc, ca,bc,c, ab,bc,ca),axis=1).reshape(-1,11)

def extract(k):
 d=base/k
 bpy.ops.wm.open_mainfile(filepath=str((base/(k+'.blend')).resolve()))
 axis,scale,across,ground,front,rear,r,*rig=spec[k]
 forward={'x':(1,0,0),'y':(0,1,0),'-y':(0,-1,0)}[axis]
 rot=np.array([np.cross([0,0,1],forward),[0,0,1],forward])
 center=np.array([across*sum(rot[0]),ground,(front+rear)*.5*sum(forward)])
 axle=abs(front-rear)*.5*scale
 meta=dict(radius=r,front=axle,rear=-axle)
 if rig:meta.update(grips=rig[0],seat=rig[1],feet=rig[2])
 else:meta.update(track=.778 if k=='rz' else .887,L=2.32 if k=='rz' else 2.27,w=.93 if k=='rz' else 1.027,h=1.32,post=-.74,hinge=.593)
 mats=[]; images=[]
 for m in bpy.data.materials:
    b=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None) if m.node_tree else None
    if not b:continue
    c=b.inputs['Base Color']
    im=next((l.from_node.image for l in c.links if l.from_node.type=='TEX_IMAGE'),None)
    if k=='lx':im=None
    if k=='vario':im=bpy.data.images.load(str((d/'textures/vario.png').resolve()))
    rgb=np.array(c.default_value[:3])
    n=m.name
    if n=='glass_surr' or 'Window' in n or k=='rz' and n=='Material.003':
        im=None;rgb=np.array([.043,.072,.093])
    if k=='rz' and n in ('Material.002','Material.049','Material.050'):rgb=np.array([.14,.17,.21])
    if k=='rz' and n=='Material':rgb=np.array([.615,.642,.684])
    if k=='kuhl' and 'Rim_Main' in n:rgb=np.array([.35,.368,.39])
    if 'Wheel1A' in n:im=None;rgb=np.array([.014,.015,.018])
    if n=='Light_Glass':rgb=np.array([.23,.291,.315])
    if 'Interior' in n:im=None;rgb=np.array([.048,.045,.041])
    if n=='Material.022' and k=='rz':rgb=np.array([.32,.36,.391])
    if k=='drag' and n=='Material':rgb=np.array([.016,.014,.013])
    if k=='drag' and n=='Besi':rgb=np.array([.23,.253,.28])
    if k=='pcx' and n=='FarolPCX':rgb=np.array([.32,.42,.54])
    if im and im.size[0]:
        if im not in images:images.append(im)
        rgb=np.ones(3)
    else:
        im=None
        rgb=np.maximum(rgb,.009)
        if k=='cub':rgb=rgb**.74
        if k=='pcx' and n=='Body':rgb=np.array([.033,.087,.232])
    mats.append((m,im,rgb))
 single=len(images)==1
 cells=math.ceil(math.sqrt(len(images)+int(not single)))
 cell=768 if single else (192 if len(images)>10 else 224) if images else 4
 size=cell*cells
 # The chrome lettering on the scooter is a cutout, not an opaque sticker.
 cutout=k=='pcx'
 atlas=np.full((size,size,4 if cutout else 3),255,dtype='uint8')
 for i,im in enumerate(images):
    pad=0 if single else 3
    im.scale(cell-2*pad,cell-2*pad)
    px=np.empty(im.size[0]**2*4,np.float32);im.pixels.foreach_get(px)
    rgb=px.reshape(im.size[0],im.size[0],4)[::-1,:,:3].clip(0,1)
    if im.colorspace_settings.name!='Non-Color':rgb=np.where(rgb<.0031308,rgb*12.92,1.055*rgb**(1/2.4)-.055)
    x=i%cells*cell;y=i//cells*cell
    atlas[y:y+cell,x:x+cell,:3]=np.pad(rgb*255,((pad,pad),(pad,pad),(0,0)),mode='edge')
    if cutout and im.name.startswith(('uni_hondaChromeLogo','logo')):
        alpha=px.reshape(im.size[0],im.size[0],4)[::-1,:,3].clip(0,1)
        atlas[y:y+cell,x:x+cell,3]=np.pad(alpha*255,pad,mode='edge')
 fmt,filename=('rgba','atlas.png') if cutout else ('rgb24','atlas.jpg')
 subprocess.run(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-s',f'{size}x{size}','-pix_fmt',fmt,'-i','-','-frames:v','1','-q:v','3',str(d/filename)],input=atlas.tobytes(),check=True)
 blocks=[];names=[];cloud=[]
 for o in bpy.context.scene.objects:
    if o.type!='MESH' or not o.data.polygons or o.name.startswith('Icosphere'):continue
    mesh=o.data
    mesh.calc_loop_triangles()
    # These vehicles have authored split normals. Welding them across
    # panel breaks changes the highlights on the hood and wheel arches.
    if not (mesh.has_custom_normals and k in ('kuhl','a90','pcx')):
        # Smooth duplicate UV seams in local space but retain the hard surface cuts.
        bm=bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.000018/(scale*max(1e-7,o.matrix_world.to_scale().length/1.732)))
        if k=='lx':
            for _ in range(4):
                bmesh.ops.smooth_vert(bm,verts=list(bm.verts),factor=.53,use_axis_x=True,use_axis_y=True,use_axis_z=True)
        bm.normal_update()
        for e in bm.edges:
            e.smooth=e.is_manifold and e.calc_face_angle(0)<(.98 if k=='lx' else .655)
        for poly in bm.faces:poly.smooth=True
        bm.to_mesh(mesh);bm.free();mesh.update()
        if mesh.has_custom_normals:
            mesh.normals_split_custom_set([(0,0,0)]*len(mesh.loops))
    def array(seq,prop,n=1,typ=np.float32):
        a=np.empty(len(seq)*n,typ);seq.foreach_get(prop,a)
        return a.reshape(-1,n) if n>1 else a
    m=np.array(o.matrix_world);mat=rot@m[:3,:3]
    pos=(array(mesh.vertices,'co',3)@mat.T+rot@m[:3,3]-center)*scale
    norm=array(mesh.corner_normals,'vector',3)@np.linalg.inv(mat)
    if k=='vario':
        steering=o.name in ['wheel.vario','stang_vario']
        wheel=bpy.data.objects['wheel.vario' if steering else 'wheel.vario.001']
        origin=(rot@np.array(wheel.matrix_world.translation)-center)*scale
        basis=o if o.name=='stang_vario' else wheel
        direction=Vector(rot@np.array(basis.matrix_world)[:3,0]).normalized()
        align=np.array(direction.rotation_difference(Vector((-1 if steering else 1,0,0))).to_matrix())
        pos=(pos-origin)@align.T+[0,r,axle if steering else -axle]
        norm=norm@align.T
    norm/=np.maximum(1e-6,np.linalg.norm(norm,axis=1)[:,None])
    tri=mesh.loop_triangles
    idx=array(tri,'loops',3,np.int32)
    if np.linalg.det(mat)<0:idx=idx[:,::-1]
    points=pos[array(mesh.loops,'vertex_index',1,np.int32)]
    uv=array(mesh.uv_layers.active.data,'uv',2) if mesh.uv_layers.active else np.zeros((len(points),2))
    slots=array(tri,'material_index',1,np.int32)
    for j in np.unique(slots):
        sel=idx[slots==j].reshape(-1)
        name=o.material_slots[j].material if j<len(o.material_slots) else None
        _,im,rgb=next((t for t in mats if t[0]==name),(None,None,[.1,.1,.1]))
        if im:
            i=images.index(im);coord=uv[sel].reshape(-1,3,2)
            coord-=np.floor(coord.mean(axis=1,keepdims=True))
            coord=coord.reshape(-1,2).clip(0,1)
            coord[:,1]=1-coord[:,1]
            coord=(coord*(cell-2*pad)+pad+np.array([i%cells,i//cells])*cell)/size
        else:coord=np.full((len(sel),2),1-.5/cells)
        if k=='cafe':
            # Keep the original tread and dirt under a charcoal rubber tint.
            z=points[sel].reshape(-1,3,3).mean(axis=1)
            distance=np.hypot(z[:,1]-r,abs(z[:,2])-axle)
            tire=(distance>.245)&(distance<.325)&(abs(z[:,0])<.073)
            rgb=np.where(tire[:,None],[.107,.112,.125],[.83,.85,.884]).repeat(3,axis=0)
        if k=='vario':
            z=points[sel].reshape(-1,3,3).mean(axis=1)
            tire=(np.hypot(z[:,1]-r,abs(z[:,2])-axle)>.18)&o.name.startswith('wheel')
            rgb=np.where(tire[:,None],[.11,.12,.14],[.67,.75,.85]).repeat(3,axis=0)
        if k=='lx':
            # Retopologise the scanned scooter using its cross sections.
            cloud.append(points[sel])
            continue
        if k=='pcx' and name and name.name=='uni_hondaChromeLogo_alpha':
            # Separate the decal from the surface by a millimetre after reduction.
            points[sel]=points[sel]+norm[sel]*.0013
        rows=np.column_stack([points[sel],norm[sel],coord,np.broadcast_to(rgb,(len(sel),3))])
        if k=='pcx' and name and name.name in ('Body','banco','plastic_marrom'):
            rows[:,3:6]=polish(rows[:,:3],rows[:,3:6])
            if o.name=='Object_9':rows=round_seat(rows)
        names.append([o.name,name.name if name else '',len(rows)])
        blocks.append(rows)
 if k in ('lx','cub','cafe','drag','vario'):
    repair(k,r,axle,blocks,names,1-.5/cells,cloud)
 if not rig:
    cabin(k,blocks,names,1-.5/cells)
 a=np.vstack(blocks).astype('f')
 # Soft underbody shading baked once, without an extra pass in the game.
 high=np.clip(a[:,1]/.58,0,1)
 ao=(.74+.26*high)*(.88+.12*np.clip(a[:,4]+.25,0,1))
 a[:,8:11]=np.clip(a[:,8:11]*ao[:,None],0,1)
 a.tofile(d/'faces.bin')
 (d/'parts.json').write_text(json.dumps([meta,names]))
 print('MODEL',k,len(a)//3,len(images),size)
def repair(k,r,f,blocks,names,white,cloud):
 # New moving parts are modelled with bmesh in the same metric frame.
 def add(bm,part,color):
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    bm.normal_update()
    lines=[]
    for face in bm.faces:
        for v in face.verts:
            lines.append([*v.co,*v.normal,white,white,*color])
    names.append(['fix_'+part,'',len(lines)])
    blocks.append(np.array(lines));bm.free()
 def beam(part,c,a,b,radius,n=8):
    bm=bmesh.new();v=Vector(b)-Vector(a)
    bmesh.ops.create_cone(bm,cap_ends=True,segments=n,radius1=radius,radius2=radius,depth=v.length)
    rot=Vector((0,0,1)).rotation_difference(v.normalized())
    for p in bm.verts:p.co=rot@p.co+Vector(a)+v*.5
    add(bm,part,c)
 def oval(part,c,p,size):
    bm=bmesh.new()
    bmesh.ops.create_uvsphere(bm,u_segments=24,v_segments=14,radius=1)
    for v in bm.verts:v.co=Vector(np.array(v.co)*size+p)
    add(bm,part,c)
 dark=[.018,.021,.024];silver=[.39,.423,.456];chrome=[.572,.629,.682]
 if k=='vario':
    # Reinforce the open underside of this very low-poly PSX handlebar.
    beam('fork',dark,(0,.838,.336),(0,1.029,.246),.055,16)
    for s in [-1,1]:
        beam('fork',dark,(s*.216,1.028,.238),(s*.355,1.029,.236),.021,14)
        beam('fork',silver,(s*.223,1.009,.273),(s*.343,1.003,.282),.005)
        beam('fork',silver,(s*.326,1.015,.254),(s*.326,1.005,.28),.004)
    return
 for s in [-1,1]:
    part='front' if s>0 else 'rear'
    if k=='lx':
        bm=bmesh.new()
        prev=None
        for j in range(41):
            a=2*math.pi*j/40
            row=[bm.verts.new((x,r+u*math.sin(a),s*f+u*math.cos(a))) for x,u in [(-.038,.141),(-.053,.174),(-.04,.209),(0,.221),(.04,.209),(.053,.174),(.038,.141)]]
            if prev:
                for i in range(6):bm.faces.new((prev[i],prev[i+1],row[i+1],row[i]))
            prev=row
        bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00001)
        add(bm,part,dark)
        beam(part,silver,(-.04,r,s*f),(.04,r,s*f),.148,36)
        beam(part,dark,(-.041,r,s*f),(.041,r,s*f),.125,36)
        beam(part,chrome,(-.061,r,s*f),(.061,r,s*f),.051,20)
        for d in [-1,1]:
            for i in range(5):
                a=i*math.tau/5
                beam(part,silver,(d*.047,r,s*f),(d*.041,r+.137*math.sin(a),s*f+.137*math.cos(a)),.015)
    if k in ('cub','cafe','drag'):
        if k=='drag' and s>0:continue
        for j in range(32):
            a=j*math.tau/32
            b=a+(-1)**j*.27
            w={'cub':.228,'drag':.257,'cafe':.238}[k]
            beam(part,[.19,.22,.24],((-.026 if j%2 else .026),r+.041*math.sin(b),s*f+.041*math.cos(b)),(0,r+w*math.sin(a),s*f+w*math.cos(a)),.0035,6)
 if k=='cafe':
    # Chain line on the left. Pin heads follow the two straight runs and
    # semicircular wraps, separately from the wheel's rotation.
    x=.099
    line=[(x,r+.088*math.cos(t),-f-.088*math.sin(t)) for t in np.linspace(0,math.pi,13)]
    line+=[(x,r-.028-.054*math.cos(t),-.237+.054*math.sin(t)) for t in np.linspace(0,math.pi,11)]
    beam('body',[.112,.119,.128],(.077,r,-f),(.095,r,-f),.083,24)
    for a,b in zip(line,line[1:]+line[:1]):
        beam('chain',[.063,.07,.072],a,b,.008,6)
        n=max(1,round((Vector(b)-Vector(a)).length/.022))
        for j in range(n):
            _,y,z=Vector(a).lerp(Vector(b),j/n)
            beam('chain',silver,(x+.004,y,z),(x+.009,y,z),.004,5)
 if k!='lx':return
 # Fit regular edge loops along the scan. Discard the stand, holes in the
 # footboard and reflected background the phone scan fused to the surface.
 scan=np.vstack(cloud)
 enamel=[.375,.432,.501]
 def shell(rows,colour,power=.63,part='body',fit=False):
    bm=bmesh.new()
    prev=None
    for z,b,h,w in rows:
        if fit:
            samples=scan[(np.abs(scan[:,2]-z)<.023)&(scan[:,1]>b)&(scan[:,1]<h)]
            if len(samples)>60:
                w=.68*w+.32*np.clip(np.percentile(abs(samples[:,0]),97),w*.81,w*1.22)
        def point(i):
            q=i*math.tau/28
            p=lambda a:math.copysign(abs(a)**power,a)
            return bm.verts.new((w*p(math.cos(q)),(b+h)/2+(h-b)*.5*p(math.sin(q)),z))
        row=[point(i) for i in range(28)]
        if prev is None:bm.faces.new(list(reversed(row)))
        else:
            for i in range(28):bm.faces.new((prev[i-1],prev[i],row[i],row[i-1]))
        prev=row
    bm.faces.new(prev)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    add(bm,part,colour)
 shell([(-.939,.54,.607,.046),(-.897,.455,.665,.111),(-.824,.408,.719,.181),(-.709,.393,.742,.223),(-.574,.346,.76,.245),(-.432,.304,.756,.243),(-.291,.243,.756,.216),(-.19,.217,.744,.191),(-.126,.214,.715,.149),(-.099,.201,.687,.093)],enamel,.74,fit=True)
 shell([(-.844,.797,.856,.072),(-.792,.768,.888,.149),(-.692,.749,.912,.177),(-.559,.737,.913,.19),(-.401,.741,.898,.185),(-.297,.738,.869,.178),(-.191,.73,.861,.152),(-.12,.728,.849,.11),(-.087,.758,.825,.064),(-.079,.786,.812,.03)],[.047,.031,.025],.7,fit=True)
 shell([(-.37,.213,.365,.158),(-.191,.189,.351,.181),(-.118,.175,.281,.195),(.024,.171,.265,.204),(.185,.173,.263,.206),(.288,.179,.307,.191),(.361,.213,.365,.166),(.409,.291,.366,.13)],enamel,.45,fit=True)
 shell([(.225,.246,.354,.105),(.263,.228,.428,.163),(.286,.254,.861,.191),(.322,.277,.921,.219),(.366,.312,.917,.223),(.399,.369,.859,.215),(.434,.442,.758,.186),(.449,.512,.672,.115),(.457,.544,.634,.062)],enamel,.78,fit=True)
 shell([(f-.237,.343,.434,.047),(f-.173,.411,.512,.085),(f-.092,.453,.557,.101),(f,.456,.569,.109),(f+.082,.444,.554,.102),(f+.16,.409,.507,.091),(f+.209,.388,.449,.056)],enamel,.72,'fork')
 shell([(-.916,.498,.584,.092),(-.889,.467,.648,.109),(-.856,.475,.643,.104)],[.551,.011,.007])
 oval('body',dark,[0,.315,-.509],[.143,.116,.31])
 oval('body',[.118,.137,.159],[-.139,.251,-.61],[.077,.091,.259])
 oval('body',silver,[-.2,.268,-.61],[.023,.056,.218])
 oval('body',dark,[.118,.26,-.551],[.064,.088,.286])
 for s in [-1,1]:
    for i in [1,2,3]:beam('body',dark,(s*.05*i,.262,-.104),(s*.05*i,.262,.245),.0055)
    oval('body',chrome,[s*.228,.527,-.569],[.025,.054,.236])
    oval('body',enamel,[s*.232,.528,-.569],[.027,.049,.216])
    beam('body',chrome,(s*.176,.694,-.611),(s*.125,.738,-.87),.014)
    for i in range(4):beam('body',dark,(s*.224,.48+i*.022,-.695),(s*.248,.48+i*.022,-.604),.005)
 beam('body',chrome,(-.126,.738,-.87),(.126,.738,-.87),.014)
 for i in range(4):beam('body',dark,(-.031,.564+i*.024,.455),(.031,.564+i*.024,.455),.006)
 oval('body',[.018,.08,.245],[0,.735,.431],[.028,.037,.009])
 oval('fork',dark,[0,.338,f-.068],[.064,.109,.052])
 beam('fork',silver,(-.078,r,f),(-.078,.624,.327),.027)
 beam('fork',dark,(0,.852,.317),(0,.999,.316),.062)
 oval('fork',silver,[0,.989,.314],[.211,.075,.108])
 beam('fork',chrome,(0,1.035,.31),(0,1.035,.417),.097,28)
 oval('fork',dark,[0,1.035,.414],[.092,.092,.015])
 oval('fork',[.408,.525,.61],[0,1.035,.423],[.083,.083,.024])
 for i in range(-4,5):
    h=.065*math.sqrt(1-(i/5)**2)
    z=.446-.0005*i*i
    beam('fork',chrome,(.015*i,1.035-h,z-.006),(.015*i,1.035+h,z-.006),.002)
 for s in [-1,1]:
    beam('fork',dark,(s*.155,.981,.31),(s*.348,.976,.261),.022,14)
    beam('fork',chrome,(s*.154,1,.31),(s*.262,1.161,.32),.007)
    oval('fork',chrome,[s*.276,1.188,.323],[.061,.051,.021])
    oval('body',silver,[s*.135,.652,.422],[.034,.08,.028])
    oval('body',[.762,.351,.038],[s*.135,.652,.429],[.028,.069,.026])
    beam('fork',silver,(s*.182,1.003,.327),(s*.322,.975,.34),.006)
    oval('fork',dark,[s*.276,1.188,.315],[.056,.046,.017])
def cabin(k,blocks,names,white):
 # Rebuild only the cabin visible through the windows and open doors.
 # These pieces are appended after the original streams so the simplifier
 # can preserve the small parts at the hinges and the stitched panel edges.
 pieces={}
 def pad(part,x,y,z,w,h,d,c,bevel=.012,tilt=0):
    bm=bmesh.new()
    bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts:v.co=Vector((v.co.x*w,v.co.y*h,v.co.z*d))
    if bevel:
        bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(bevel,min(w,h,d)*.35),segments=2,affect='EDGES')
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    bm.normal_update()
    lines=pieces.setdefault(part,[])
    from mathutils import Matrix
    rot=Matrix.Rotation(tilt,3,'X')
    for face in bm.faces:
        for vert in face.verts:
            lines.append([*(rot@vert.co+Vector((x,y,z))),*(rot@face.normal),white,white,*c])
    bm.free()
 dark=[.012,.016,.022];trim=[.037,.045,.056];edge=[.114,.127,.143]
 silver=[.36,.382,.387];stitch=[.394,.158,.066] if k!='kuhl' else [.535,.029,.023]
 leather=[.073,.047,.036] if k=='a90' else [.038,.048,.062]
 pad('cabin',0,.184,-.111,1.52,.056,1.54,dark)
 pad('cabin',0,.485,-.728,1.45,.134,.148,trim)
 pad('cabin',0,.327,.526,1.45,.335,.112,trim)
 pad('cabin',0,.265,-.067,.206,.205,1.038,trim,.04)
 pad('cabin',0,.372,-.135,.19,.073,.45,leather)
 pad('cabin',0,.432,.183,.04,.129,.038,silver)
 pad('cabin',0,.503,.183,.068,.059,.07,dark)
 for side in [-1,1]:
    leaf='driver' if side<0 else 'exit'
    x=.774 if k=='rz' else .729
    pad(leaf,side*x,.495,-.069,.078,.488,1.266,dark,.027)
    pad(leaf,side*(x-.045),.603,-.066,.035,.242,1.213,leather,.016)
    pad(leaf,side*(x-.066),.651,-.088,.018,.014,1.125,stitch,0)
    pad(leaf,side*(x-.082),.549,-.109,.079,.061,.735,trim,.017)
    pad(leaf,side*(x-.073),.687,.257,.041,.055,.212,dark,.011)
    pad(leaf,side*(x-.098),.695,.252,.016,.017,.165,silver,.004)
    pad(leaf,side*(x-.058),.364,-.159,.023,.088,.659,trim,.011)
    pad(leaf,side*(x-.025),.731,-.064,.071,.032,1.243,edge,.012)
    pad('cabin',side*.719,.217,-.064,.159,.054,1.405,trim)
    pad('cabin',side*.722,.248,-.125,.074,.011,.971,silver,0)
    pad('cabin',side*.685,.486,-.778,.198,.572,.116,trim)
    pad('cabin',side*.717,.502,.649,.119,.541,.124,dark)
    pad('cabin',side*.533,.344,.399,.166,.075,.193,dark)
    # Sports seats with side bolsters, angled squabs and contrast piping.
    x=side*.343
    pad('cabin',x,.249,-.185,.461,.114,.471,leather,.043)
    pad('cabin',x,.593,-.468,.457,.631,.122,leather,.041,-.16)
    pad('cabin',x,.954,-.527,.293,.184,.114,trim,.038,-.16)
    for t in [-1,1]:
        pad('cabin',x+t*.19,.579,-.416,.077,.564,.128,trim,.03,-.16)
        pad('cabin',x+t*.146,.588,-.397,.008,.489,.008,stitch,0,-.16)
    for i in range(4):pad('cabin',x,.432+i*.069,-.374-i*.011,.269,.012,.012,dark,0,-.16)
 for part,rows in pieces.items():
    names.append(['fix_'+part,'',len(rows)])
    blocks.append(np.array(rows))
for k in spec:extract(k)
