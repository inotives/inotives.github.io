import sys,trimesh,numpy as np,json,struct
for f in sys.argv[1:]:
    raw=open(f,'rb').read(); n=struct.unpack('<I',raw[12:16])[0]; j=json.loads(raw[20:20+n])
    s=trimesh.load(f,force='scene',process=False)
    print('==',f,len(raw),'bytes; nodes',[(x.get('name'),x.get('translation')) for x in j['nodes']],'mats',[(m.get('name'),[round(c,3) for c in m.get('pbrMetallicRoughness',{}).get('baseColorFactor',[])]) for m in j.get('materials',[])])
    tot=0;gv=0
    for name,g in s.geometry.items():
        gv+=len(g.vertices); m=g.copy(); m.merge_vertices(merge_tex=True,merge_norm=True); tot+=len(m.faces)
        print('  ',name,'tris',len(m.faces),'watertight',m.is_watertight,'winding',m.is_winding_consistent,'vol',round(float(m.volume),6),'uv',getattr(g.visual,'uv',None) is not None, 'degenerate',int((m.area_faces<1e-10).sum()))
    print('  TOTAL tris',tot,'gpu verts',gv,'extents(Y up)',np.round(s.extents,3))
