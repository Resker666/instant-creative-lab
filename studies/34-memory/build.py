"""Bundle the memory experiment with their reusable pixel brushes and boats."""
from pathlib import Path

HERE = Path(__file__).resolve().parent


def page():
    def read(path):
        return (HERE / path).read_text(encoding="utf-8")

    art = read("../10-pact/art.js")
    bay = read("../27-shortcut/bay.js")
    ships = read("../29-priority/cargo.js")
    code = "\n".join([art[:art.index("function hairLock(")], bay[:bay.index("function mill(")],
                      ships[:ships.index("const backdrops")],
                      ships[ships.index("function crateIcon("):ships.index("function berth(")],
                      read("memory.js"), read("clock.js"), read("ui.js")])
    return read("viewer.in").replace("__STYLE__", read("style.css")).replace("__CODE__", code)


if __name__ == "__main__":
    (HERE / "memory.html").write_text(page(), encoding="utf-8")
