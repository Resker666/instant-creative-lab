"""Build the offline game using only the Python standard library."""
import base64
import struct
import sys
import zlib
from pathlib import Path

HERE = Path(__file__).resolve().parent
MODELS = HERE.parent / '05-red-scarf'
sys.path.insert(0, str(HERE.parent / '04-beacon'))
import coast


def architecture():
    pieces = [bytearray(), bytearray()]
    for item in coast.build():
        kind, mat = item[:2]
        if int(kind[:2]) <= 4:
            dest, origin = pieces[0], (coast.TX, coast.TY, coast.FOOT)
        elif kind.startswith('07'):
            dest, origin = pieces[1], (1.623, .215, coast.FOOT)
        else:
            continue
        emit = dict(lamp=255, bead=216, ember=170).get(mat, 0)
        for tri in coast.triangles(item):
            coords = [round(2000*(a-b)) for p in tri for a,b in zip(p, origin)]
            dest.extend(struct.pack('<9h', *coords))
            dest.extend(bytes.fromhex(coast.COLORS[mat])+bytes([emit]))
    blob = b''.join(struct.pack('<I', len(part))+part for part in pieces)
    return base64.b64encode(zlib.compress(blob, 9)).decode()


def page():
    def load(name):
        return name.read_text(encoding='utf-8')
    helper = load(MODELS / 'render.js')
    sources = [load(MODELS/'motion.js').split('const START=')[0],
               load(MODELS/'geometry.js').split('function boot(')[0],
               helper[helper.index('function program('):helper.index('async function island(')]]
    sources += [load(HERE / (name+'.js')) for name in
                ['sea','models','shaders','scene','game']]
    return load(HERE/'viewer.in').replace('__CODE__','\n'.join(sources).replace('__PORT__',architecture()))


if __name__ == '__main__':
    (HERE / 'passage.html').write_text(page(), encoding='utf-8')
