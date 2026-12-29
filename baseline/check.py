"""Audit the unmodified README baseline without touching existing output."""
from collections import Counter
from itertools import product
from math import isclose
from pathlib import Path
from tempfile import TemporaryDirectory
from xml.etree import ElementTree as ET
import os
import runpy

HERE = Path(__file__).resolve().parent


def geometry(still):
    # The visible lower edge of the moon follows two ridge segments near x=170.
    # The scarf's upper edge goes from (-49,-78) to (-35,-75) in local space.
    root = ET.fromstring(still)
    person = root.find('{*}g')
    assert person.attrib['transform'] == 'translate(258 560) scale(1.92)'
    assert 'L-35 -75L-49 -78' in person[-1].attrib['d']
    assert 'L112 390L170 412L310 350' in root[3].attrib['d']
    assert [float(root[2].attrib[k]) for k in ('cx','cy','r')] == [156,363,65]
    slope = 3 / 14
    tip_x, tip_y = 258 - 49 * 1.92, 560 - 78 * 1.92
    height = 412 - (tip_y + (170 - tip_x) * slope)
    left = 170 - height / (22 / 58 - slope)
    right = 170 + height / (62 / 140 + slope)
    assert tip_x < left < 170 < right < 258 - 35 * 1.92
    triangle = [(left, 412 - (170-left) * 22 / 58),
                (170, 412), (right, 412 - (right-170) * 62 / 140)]
    assert all((x-156)**2 + (y-363)**2 < 65**2 for x,y in triangle)
    assert all(y < tip_y + (x-tip_x) * 8 / 13 for x,y in triangle)
    area = (right - left) * height / 2
    print(f'Scarf / visible moon at 30%: x={left:.4f}..{right:.4f}, area={area:.4f} px^2')
    assert isclose(area, 0.792183, abs_tol=1e-6)
    # A point on the bottom lobe of the scarf lies inside the first ripple.
    cx,cy,rx,ry = [float(root[5].attrib[k]) for k in ('cx','cy','rx','ry')]
    x, y = 258-36*1.92, 560-70*1.92
    assert ((x-cx)/rx)**2 + ((y-cy)/ry)**2 < 1


def audit():
    original = (HERE.parent/'README.md').read_text(encoding='utf-8')
    block = original.split('```python\n',1)[1].split('\n```',1)[0]
    assert (HERE/'demo.py').read_text(encoding='utf-8') == block+'\n'
    lab = runpy.run_path(str(HERE/'demo.py'))
    out = Path('lab-output')
    assert len(list(out.iterdir())) == 95
    assert all(ET.parse(p).getroot().tag.endswith('}svg') for p in out.glob('*.svg'))
    geometry((out/'still-30.svg').read_text(encoding='utf-8'))
    frames = [p.read_text(encoding='utf-8') for p in sorted(out.glob('frame-*.svg'))]
    assert len(frames) == 90 and frames[0] == lab['scene'](.18,90)
    x = [float(ET.fromstring(f).findall('{*}ellipse')[-1].get('cx')) for f in frames]
    jumps = [round(x[(i+1)%90] - x[i],2) for i in [88,89,0]]
    equal = [i for i,f in enumerate(frames) if f == frames[(i+1)%90]]
    print('Unique SVGs:',len(set(frames)), 'equal to next:',equal, 'seam dx:',jumps)
    assert (len(set(frames)),equal,jumps) == (45,[22,67],[.76,.77,.77])
    outcomes = Counter(lab['play'](m) for m in product([-1,0,1],repeat=4))
    counts = [outcomes[(i,False)] for i in range(4)] + [outcomes[(4,True)]]
    print('Failure in rounds 1..4, win:',counts)
    assert counts == [27,18,18,6,12]
    lines = (out/'tower.obj').read_text(encoding='utf-8').splitlines()
    vertices = [s for s in lines if s.startswith('v ')]
    faces = [list(map(int,s.split()[1:])) for s in lines if s.startswith('f ')]
    assert all(len(set(f))==len(f)==4 and min(f)>=1 and max(f)<=len(vertices) for f in faces)
    edges = Counter((a,b) for f in faces for a,b in zip(f,f[1:]+f[:1]))
    assert all(n == edges[b,a] == 1 for (a,b),n in edges.items())
    assert (len(vertices),len(edges)//2,len(faces)) == (12,20,10)
    print('OBJ vertices, undirected edges, quads:',len(vertices),len(edges)//2,len(faces))


if __name__ == '__main__':
    if not __debug__:
        raise SystemExit('Run without -O so assertions are enabled.')
    previous = Path.cwd()
    with TemporaryDirectory(dir=previous) as folder:
        try:
            os.chdir(folder)
            audit()
        finally:
            os.chdir(previous)
