"""Read a local polygon OBJ and report its structure. Python 3 standard library only."""
from collections import defaultdict
import argparse
from pathlib import Path
import math
import json

def sub(a,b):
    return (a[0]-b[0],a[1]-b[1],a[2]-b[2])

def cross(a,b):
    return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])

def dot(a,b):
    return sum(i*j for i,j in zip(a,b))

def parse(text):
    vertices=[];faces=[]
    for num,row in enumerate(text.splitlines(),1):
        fields=row.split('#',1)[0].split()
        if not fields:continue
        try:
            if fields[0]=='v':
                v=tuple(map(float,fields[1:4]))
                if len(v)!=3 or not all(math.isfinite(x) for x in v):raise ValueError('invalid position')
                vertices.append(v)
            elif fields[0]=='f':
                raw=[int(tok.split('/',1)[0]) for tok in fields[1:]]
                if len(raw)<3:raise ValueError('too few face corners')
                if any(i==0 or i>len(vertices) or i< -len(vertices) for i in raw):
                    raise ValueError('invalid vertex reference')
                ids=[i-1 if i>0 else len(vertices)+i for i in raw]
                if len(set(ids))!=len(ids):raise ValueError('repeated vertex within a face')
                faces.append(ids)
        except ValueError as e:
            raise ValueError(f'line {num}: {e}') from e
    if not faces:raise ValueError('no polygon faces')
    return vertices,faces

def inspect(text):
    vs,faces=parse(text)
    edges=defaultdict(list);incident=defaultdict(set);degenerate=0
    for i,face in enumerate(faces):
        for a,b in zip(face,face[1:]+face[:1]):
            edges[(min(a,b),max(a,b))].append((i,a<b))
            incident[a].add(i)
        v=vs[face[0]]
        normals=[cross(sub(vs[a],v),sub(vs[b],v)) for a,b in zip(face[1:],face[2:])]
        if math.hypot(*(math.fsum(k) for k in zip(*normals)))==0:degenerate+=1
    links=defaultdict(set);fans=defaultdict(lambda:defaultdict(set))
    boundary=multi=orientation=0
    for edge,uses in edges.items():
        if len(uses)==1:boundary+=1
        if len(uses)>2:multi+=1
        if len(uses)==2 and uses[0][1]==uses[1][1]:orientation+=1
        first=uses[0][0]
        for second,_ in uses[1:]:
            links[first].add(second);links[second].add(first)
            for v in edge:
                fans[v][first].add(second);fans[v][second].add(first)
    def flood(seed,graph):
        reached={seed};todo=[seed]
        while todo:
            a=todo.pop()
            for b in graph[a]:
                if b not in reached:reached.add(b);todo.append(b)
        return reached
    split_fans=sum(len(flood(next(iter(fs)),fans[v]))!=len(fs) for v,fs in incident.items())
    unseen=set(range(len(faces)))
    volumes=[]
    while unseen:
        component=flood(next(iter(unseen)),links)
        unseen.difference_update(component)
        ref=vs[faces[next(iter(component))][0]]
        terms=[]
        for i in component:
            pts=[sub(vs[k],ref) for k in faces[i]]
            terms.extend(dot(pts[0],cross(a,b))/6 for a,b in zip(pts[1:],pts[2:]))
        volumes.append(math.fsum(terms))
    bounds=[max(v[i] for v in vs)-min(v[i] for v in vs) for i in range(3)]
    closed=not any([degenerate,boundary,multi,orientation,split_fans])
    return dict(vertices=len(vs),unreferenced_vertices=len(vs)-len(incident),faces=len(faces),edges=len(edges),
                triangles=sum(len(f)-2 for f in faces),width_height_depth=[round(v,6) for v in bounds],
                shells=len(volumes),boundary_edges=boundary,overused_edges=multi,misoriented_pairs=orientation,
                disconnected_vertex_fans=split_fans,zero_area_faces=degenerate,
                nonpositive_shells=sum(v<=0 for v in volumes) if closed else None,
                edge_and_orientation_pass=closed and all(v>0 for v in volumes))

def test():
    root=Path(__file__).resolve().parent
    original=(root/'original.obj').read_text()
    raw=inspect(original);detailed=inspect((root/'beacon.obj').read_text())
    assert raw['edge_and_orientation_pass'] and raw['vertices']==12 and raw['edges']==20
    assert detailed['edge_and_orientation_pass'] and detailed['shells']==200 and detailed['vertices']==3692
    assert inspect(original.replace('f 1 2 3 4',''))['boundary_edges']==4
    assert inspect(original.replace('f 1 2 3 4','f 4 3 2 1'))['misoriented_pairs']==4
    assert inspect(original+'f 1 2 3 4\n')['overused_edges']==4
    assert inspect(original.replace('f 1 2 3 4','f -12/1 -11/2 -10/3 -9/4'))==raw
    flipped='\n'.join('f '+' '.join(reversed(s.split()[1:])) if s.startswith('f ') else s for s in original.splitlines())
    assert inspect(flipped)['nonpositive_shells']==1
    for s in ['f 1 2 50','f 1 0 2','f 2 2 3','v nan 1 2']:
        try:inspect(original+s+'\n')
        except ValueError:continue
        raise AssertionError(s)
    print('PASS baseline, detailed tower, topology failures, relative indices, invalid values')

if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('objects',nargs='*',type=Path)
    cli.add_argument('--test',action='store_true')
    args=cli.parse_args()
    if args.test:test()
    if not (args.objects or args.test):cli.print_help()
    failed=False
    for path in args.objects:
        try:
            result=inspect(path.read_text(encoding='utf-8-sig'))
            failed|=not result['edge_and_orientation_pass']
        except (OSError,ValueError,OverflowError) as e:
            result={'error':str(e)};failed=True
        print(json.dumps({path.name:result},ensure_ascii=False,indent=2))
    raise SystemExit(int(failed))
