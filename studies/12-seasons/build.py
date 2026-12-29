"""Build a self-contained page using only Python and this repository."""
from pathlib import Path

HERE = Path(__file__).resolve().parent


def page():
    def text(name):
        return (HERE / name).read_text(encoding='utf-8')
    atlas = text('../09-trade/atlas.js')
    sprites = (atlas[:atlas.index('function ground(')]
               + atlas[atlas.index('function worker('):atlas.index('function town(')]
               + atlas[atlas.index('function vessel('):atlas.index('function drawRoutes(')])
    js = '\n'.join([text('world.js'), sprites, text('coast.js'), text('ui.js')])
    return text('viewer.in').replace('__STYLE__', text('style.css')).replace('__CODE__', js)


if __name__ == '__main__':
    (HERE / 'seasons.html').write_text(page(), encoding='utf-8')
