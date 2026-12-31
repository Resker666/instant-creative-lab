"""Pack original artwork, game model and controls into an offline page."""
from pathlib import Path

HERE = Path(__file__).resolve().parent


def page():
    def read(path):
        return (HERE / path).read_text(encoding="utf-8")

    pixels = read("../10-pact/art.js").split("const dark=")[0]
    island = read("../27-shortcut/bay.js").split("function jetty(")[0]
    script = "\n".join([pixels, island, read("signals.js"), read("lights.js"), read("ui.js")])
    return read("viewer.in").replace("__STYLE__", read("style.css")).replace("__CODE__", script)


if __name__ == "__main__":
    (HERE / "signals.html").write_text(page(), encoding="utf-8")
