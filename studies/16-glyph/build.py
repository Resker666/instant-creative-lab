"""Bundle the island language game and the earlier rounds' shared pixel drawing code."""
from pathlib import Path

HERE = Path(__file__).resolve().parent


def page():
    def read(name):
        return (HERE/name).read_text(encoding='utf-8')

    raster = read('../10-pact/art.js')
    brush = raster[:raster.index('function sky(night)')]
    boat = raster[raster.index('function sailboat('):raster.index('function lamp(')]
    people = read('../14-legacy/study.js')
    people = people[people.index('const faces='):people.index('function sea(')]
    code = '\n'.join([brush, boat, people, read('model.js'), read('dusk.js'),
                      read('../15-works/icons.js'), read('ui.js')])
    return read('viewer.in').replace('__STYLE__',read('style.css')).replace('__CODE__',code)


if __name__ == '__main__':
    (HERE/'glyph.html').write_text(page(),encoding='utf-8')
