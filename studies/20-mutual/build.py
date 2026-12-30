"""Bundle the mutual fund game and its shared pixel drawing routines."""
from pathlib import Path

HERE = Path(__file__).resolve().parent


def page():
    def read(path):
        return (HERE / path).read_text(encoding="utf-8")

    src = read("../10-pact/art.js")
    brush = src[:src.index('function sky(')]
    study = read("../14-legacy/study.js")
    faces = study[study.index('const faces='):study.index('function sea(')]
    icons = read("../17-market/wares.js")
    shell = icons[icons.index('function shell('):icons.index('function coin(')]
    code = '\n'.join([brush, faces, shell, read("pool.js"),
                       read("bay.js"), read("ui.js")])
    return read('viewer.in').replace('__STYLE__', read('style.css')).replace('__CODE__', code)


if __name__ == '__main__':
    (HERE / "mutual.html").write_text(page(), encoding="utf-8")
