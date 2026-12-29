"""Assemble the two renderers from identical meshes, movement and shader code."""
from pathlib import Path
import base64
import json
import struct
import subprocess
import sys
import zlib

HERE = Path(__file__).resolve().parent
WALK = HERE.parent / '05-red-scarf'
sys.path.insert(0, str(HERE.parent / '04-beacon'))
import coast


def island():
    data = bytearray()
    for part in coast.build():
        group, material = part[:2]
        col = bytes.fromhex(coast.COLORS[material])
        value = {'lamp': 255, 'bead': 201, 'ember': 115}.get(material, 0)
        if group != '04 Lantern' and value:
            value = 115
        for tri in coast.triangles(part):
            data.extend(struct.pack('<9h', *(round(v*2000) for p in tri for v in p)))
            data.extend(col + bytes([value]))
    return base64.b64encode(zlib.compress(data, 9)).decode()


def shared():
    sources = [WALK / 'motion.js', WALK / 'geometry.js', HERE / 'actors.js',
               HERE / 'direction.js', HERE / 'shaders.js']
    return '\n'.join(p.read_text(encoding='utf-8') for p in sources) + '\n' + """
function loadIsland(raw){
  group('island');
  for(let b=0;b<raw.byteLength;b+=22){
    const v=[0,6,12].map(start=>[0,2,4].map(j=>raw.getInt16(b+start+j,true)/2000));
    const n=unit(cross(sub(v[1],v[0]),sub(v[2],v[0])));
    const color=[18,19,20,21].map(j=>raw.getUint8(b+j)/255);
    for(const p of v)current.idx.push(vertex(p,n,color));
  }
}
"""


def evaluate(code):
    js = "'use strict';\n" + shared() + """
const data=require('node:zlib').inflateSync(Buffer.from('""" + island() + """','base64'));
loadIsland(new DataView(data.buffer,data.byteOffset,data.byteLength));
""" + code
    return json.loads(subprocess.check_output(['node'], input=js.encode()))


def page_html():
    helper = (WALK / 'render.js').read_text(encoding='utf-8')
    gl = helper[helper.index('function program('):helper.index('async function island(')]
    js = shared() + gl + (HERE / 'foley.js').read_text() + (HERE / 'player.js').read_text(encoding='utf-8')
    page = (HERE / 'viewer.in').read_text(encoding='utf-8')
    page = page.replace('__STRIP__', base64.b64encode((HERE/'shots.jpg').read_bytes()).decode())
    return page.replace('__CODE__', js.replace('__ISLAND__', island()))


if __name__ == '__main__':
    (HERE / 'reply.html').write_text(page_html(), encoding='utf-8')
