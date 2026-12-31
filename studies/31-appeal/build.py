"""Bundle original pixels, rules and UI for offline play."""
from pathlib import Path

HERE = Path(__file__).resolve().parent


def page():
    def read(path):
        return (HERE / path).read_text(encoding="utf-8")

    art = read("../10-pact/art.js")
    bay = read("../27-shortcut/bay.js")
    code = "\n".join([art[:art.index("function cloud(")], bay[:bay.index("function mill(")],
                      read("court.js"), read("hall.js"), read("ui.js")])
    return read("viewer.in").replace("__STYLE__", read("style.css")).replace("__CODE__", code)


if __name__ == "__main__":
    (HERE / "appeal.html").write_text(page(), encoding="utf-8")
