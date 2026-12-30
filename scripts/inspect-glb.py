"""List GLB meshes with bounding boxes in apartment coordinates (metres). python scripts/inspect-glb.py pack [regex]"""
import json,struct,sys,re
import numpy as np
X={'core-living-foyer-puja':None,'deck-pool':(.407,.36,6.52,-.09,-9.91),'kitchen-pantry':(.64,.64,.05,0,-.5),'bed1-upper':(.78,.78,14.45,0,-4.57),
'bed2-lower':(.72,.72,16.45,0,-2.3),'rooms-123':(1.08,1.08,12.85,0,-2.05),'bed3-gaming':(.78,.78,.05,0,-6.95)}
def nodes(pack):
    b=open(f'public/models/{pack}.glb','rb').read();n=struct.unpack('<I',b[12:16])[0];g=json.loads(b[20:20+n]);out=[]
    def mat(nd):
        if 'matrix' in nd:return np.array(nd['matrix']).reshape(4,4).T
        t=nd.get('translation',[0,0,0]);x,y,z,w=nd.get('rotation',[0,0,0,1]);s=nd.get('scale',[1,1,1])
        R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
        M=np.eye(4);M[:3,:3]=R*np.array(s);M[:3,3]=t;return M
    def walk(i,M,par):
        nd=g['nodes'][i];W=M@mat(nd)
        if 'mesh' in nd:
            for p in g['meshes'][nd['mesh']]['primitives']:
                a=g['accessors'][p['attributes']['POSITION']];lo,hi=a['min'],a['max']
                c=np.array([[x,y,z,1] for x in(lo[0],hi[0]) for y in(lo[1],hi[1]) for z in(lo[2],hi[2])])@W.T
                t=g['accessors'][p['indices']]['count']//3 if 'indices' in p else a['count']//3
                out.append((nd.get('name','?'),par,g['materials'][p['material']]['name'] if 'material' in p else '-',c[:,:3].min(0),c[:,:3].max(0),t))
        for ch in nd.get('children',[]):walk(ch,W,nd.get('name','?'))
    for r in g['scenes'][g.get('scene',0)]['nodes']:walk(r,np.eye(4),'')
    return out
def place(pack,name,lo,hi):
    if pack=='core-living-foyer-puja':
        cx=(lo[0]+hi[0])/2;by=-(lo[2]+hi[2])/2
        s,ox,oz=(1.02,6.79,-1.15) if by>=3.6 else (.96,6.009,-.431) if cx>=2 else (.82,6.131,-2.2);sy,oy=s,0
    else:s,sy,ox,oy,oz=X[pack]
    return (ox+s*lo[0],ox+s*hi[0],-(oz+s*hi[2]),-(oz+s*lo[2]),oy+sy*lo[1],oy+sy*hi[1])
if __name__=='__main__':
    pack,rx=sys.argv[1],re.compile(sys.argv[2] if len(sys.argv)>2 else '.',re.I);ns=nodes(pack);grp={}
    for n,p,m,lo,hi,t in ns:
        if not rx.search(n+' '+p+' '+m):continue
        b=place(pack,n,lo,hi);k=(re.sub(r'[\d_.]+$','',re.sub(r'\d+','#',n)),p,m);e=grp.setdefault(k,[0,0,list(b)])
        e[0]+=1;e[1]+=t
        for i in(0,2,4):e[2][i]=min(e[2][i],b[i]);e[2][i+1]=max(e[2][i+1],b[i+1])
    print(pack,len(ns),'meshes')
    for (n,p,m),(c,t,b) in sorted(grp.items(),key=lambda x:(x[0][1],x[1][2][0])):
        print(f"{n}|{p[:22]}|{m}|x{c}|{t}t|bx{b[0]:.2f}..{b[1]:.2f} by{b[2]:.2f}..{b[3]:.2f} z{b[4]:.2f}..{b[5]:.2f}")
