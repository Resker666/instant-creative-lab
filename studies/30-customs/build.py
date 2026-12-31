"""Build one self-contained offline file from local drawing and simulation code."""
from pathlib import Path

HERE = Path(__file__).resolve().parent


def page():
    def read(path):
        return (HERE / path).read_text(encoding="utf-8")

    brush = read("../10-pact/art.js").split("function hairLock(")[0]
    coast = read("../27-shortcut/bay.js").split("function mill(")[0]
    ships = read("../29-priority/cargo.js")
    palette = ships[:ships.index("const backdrops")]
    boat = ships[ships.index("function crateIcon("):ships.index("function berth(")]
    code = "\n".join([brush, coast, palette, boat, read("customs.js"),
                      read("gate.js"), read("ui.js")])
    return read("viewer.in").replace("__STYLE__", read("style.css")).replace("__CODE__", code)


if __name__ == "__main__":
    (HERE / "customs.html").write_text(page(), encoding="utf-8")
