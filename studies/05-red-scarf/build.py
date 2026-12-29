"""Bundle the viewer and the previous round's terrain. Python 3 standard library."""
from pathlib import Path
import base64
import struct
import sys
import zlib

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / '04-beacon'))
import coast


def island_data():
    data = bytearray()
    for part in coast.build():
        material = part[1]
        color = bytes.fromhex(coast.COLORS[material])
        light = {'lamp': 255, 'bead': 200, 'ember': 120}.get(material, 0)
        for tri in coast.triangles(part):
            data.extend(struct.pack('<9h', *(round(v*2000) for p in tri for v in p)))
            data.extend(color + bytes([light]))
    return base64.b64encode(zlib.compress(data, 9)).decode()


def page_html(film=False):
    files = ['motion', 'geometry', 'render']
    if film:
        page = """<!doctype html><meta charset="utf-8"><canvas id="canvas"></canvas><script>
        'use strict';
        __CODE__
        initGL().then(()=>document.body.dataset.ready='yes')
        </script>"""
    else:
        files.append('controls')
        page = (HERE / 'viewer.in').read_text(encoding='utf-8')
    js = '\n'.join((HERE / f'{f}.js').read_text(encoding='utf-8') for f in files)
    return page.replace('__CODE__', js.replace('__ISLAND__', island_data()))


if __name__ == '__main__':
    (HERE / 'crossing.html').write_text(page_html(), encoding='utf-8')
