import sys, pathlib,zipfile, shutil
p=pathlib.Path('qa/tmp-route/bengkel')
p.mkdir(parents=True,exist_ok=True)
for f in pathlib.Path(sys.argv[1]).glob('*'):
    k={'1997':'rz','2024':'kuhl','2025':'a90','honda_pcx':'pcx','honda-super':'cub','honda-vario':'drag','motorcycle':'cafe','Scooter':'lx','vario-':'vario'}
    key=next((v for a,v in k.items() if f.name.startswith(a)),None)
    if not key:continue
    d=p/key
    d.mkdir(exist_ok=True)
    if f.suffix=='.zip':
        with zipfile.ZipFile(f) as z:
            for n in z.namelist():
                if n.endswith('/') or pathlib.Path(n).suffix.lower() not in ('.txt','.glb','.fbx','.gltf','.bin','.png','.jpg','.jpeg'):continue
                path=(d/n).resolve()
                if not path.is_relative_to(d.resolve()):raise ValueError(n)
                z.extract(n,d)
    else:shutil.copyfile(f,d/f.name)
