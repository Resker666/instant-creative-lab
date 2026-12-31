"""Bundle shared portraits, the four clockhouse forecasters and the council."""
from pathlib import Path

HERE = Path(__file__).resolve().parent


def page():
    def read(path):
        return (HERE / path).read_text(encoding="utf-8")

    art = read("../10-pact/art.js").split("function cloud(")[0]
    experts = read("../34-memory/memory.js").split("function inspect(")[0]
    code = "\n".join([art, experts, read("council.js"), read("hall.js"), read("ui.js")])
    return read("viewer.in").replace("__STYLE__", read("style.css")).replace("__CODE__", code)


if __name__ == "__main__":
    (HERE / "council.html").write_text(page(), encoding="utf-8")
