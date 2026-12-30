"""Make one offline sea chart from the sources and two shared pixel-art files."""
from pathlib import Path

HERE = Path(__file__).resolve().parent


def page():
    def read(path):
        return (HERE / path).read_text(encoding="utf-8")

    src = read("../10-pact/art.js")
    brush = src[:src.index('const palettes=')]
    town = src[src.index('function hut('):src.index('function sky(')]
    boat = src[src.index('function sailboat('):src.index('function lamp(')]
    icons = read("../17-market/wares.js")
    shell = icons[icons.index('function shell('):icons.index('function coin(')]
    code = '\n'.join([brush, town, boat, shell, read("clearing.js"),
                       read("atlas.js"), read("ui.js")])
    return read('viewer.in').replace('__STYLE__', read('style.css')).replace('__CODE__', code)


if __name__ == '__main__':
    (HERE / "links.html").write_text(page(), encoding="utf-8")
