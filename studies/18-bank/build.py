"""Compile a self-contained bank game using the series' shared pixel art."""
from pathlib import Path

HERE = Path(__file__).resolve().parent


def page():
    def read(name):
        return (HERE / name).read_text(encoding="utf-8")

    art = read("../10-pact/art.js")
    brush = art[:art.index("function sky(night)")]
    boat = art[art.index("function sailboat("):art.index("function lamp(")]
    people = read("../14-legacy/study.js")
    faces = people[people.index("const faces="):people.index("function sea(")]
    wares = read("../17-market/wares.js")
    shell = wares[wares.index("function shell("):wares.index("function coin(")]
    code = "\n".join([brush, boat, faces, shell, read("bank.js"),
                      read("harbor.js"), read("ui.js")])
    return read("viewer.in").replace("__STYLE__", read("style.css")).replace("__CODE__", code)


if __name__ == "__main__":
    (HERE / "bank.html").write_text(page(), encoding="utf-8")
