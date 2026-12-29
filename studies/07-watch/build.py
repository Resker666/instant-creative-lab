"""Bundle the entire island, game and shaders as a single offline HTML file."""
import base64
from pathlib import Path
import struct
import sys
import zlib

HERE = Path(__file__).resolve().parent
WALK = HERE.parent / '05-red-scarf'
REPLY = HERE.parent / '06-reply'
sys.path.insert(0,str(HERE.parent / '04-beacon'))
import coast


def pieces():
    # Keep the original 04 solids, but place them independently of the miniature.
    buffers = {name:bytearray() for name in ('tower','house','ship')}
    for part in coast.build():
        group, mat = part[:2]
        if group[:2] in ('01','02','03','04'):
            name='tower'
            center=(coast.TX,coast.TY,coast.FOOT)
        elif group.startswith('07'):
            name='house'
            center=(1.623,.215,coast.FOOT)
        elif group.startswith('09'):
            name='ship'
            center=(1.96,-6.71,0)
            if mat=='sand':
                continue  # mooring lines would tie the boat to the old coordinates
        else:
            continue
        glow={'lamp':255,'bead':220,'ember':170}.get(mat,0)
        for tri in coast.triangles(part):
            coords=[round((v-c)*2000) for p in tri for v,c in zip(p,center)]
            buffers[name].extend(struct.pack('<9h',*coords))
            buffers[name].extend(bytes.fromhex(coast.COLORS[mat])+bytes([glow]))
    data=b''.join(struct.pack('<I',len(buf))+buf for buf in buffers.values())
    return base64.b64encode(zlib.compress(data,9)).decode()


def page():
    def read(p):
        return p.read_text(encoding='utf-8')
    geometry=read(WALK/'geometry.js').replace('jacket();head();equipment();jetty();','jacket();equipment();')
    actors=read(REPLY/'actors.js').split("group('console');")[0]
    renderer=read(WALK/'render.js')
    gl=renderer[renderer.index('function program('):renderer.index('async function island(')]
    code=[read(WALK/'motion.js'),geometry,actors,gl]
    code.extend(read(HERE/f'{name}.js') for name in ['world','island','animation','shaders','render','ui'])
    return read(HERE/'viewer.in').replace('__CODE__','\n'.join(code).replace('__MODEL__',pieces()))


if __name__ == '__main__':
    (HERE/'watch.html').write_text(page(),encoding='utf-8')
