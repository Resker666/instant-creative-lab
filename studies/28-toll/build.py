"""Bundle the toll game and its shared pixel drawing routines."""
from pathlib import Path

HERE = Path(__file__).resolve().parent


def page():
    def read(path):
        return (HERE / path).read_text(encoding="utf-8")

    src = read("../10-pact/art.js")
    brush = src[:src.index('function hairLock(')]
    bay = read("../27-shortcut/bay.js")
    chart = bay[:bay.index("function barrier(")] + bay[bay.index("function sail("):bay.index("function layoutBoats(")]
    code = '\n'.join([brush, read("pricing.js"), chart, read("harbor.js"), read("ui.js")])
    return read("viewer.in").replace("__STYLE__", read("style.css")).replace("__CODE__", code)


if __name__ == "__main__":
    (HERE / "toll.html").write_text(page(), encoding="utf-8")
