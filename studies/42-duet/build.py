"""Bundle the earlier pixel library, target rules and WebM muxer with the new film."""
from pathlib import Path

HERE = Path(__file__).resolve().parent


def read(name):
    return (HERE / name).read_text(encoding="utf-8")


def between(text, start, end):
    i = text.index(start)
    return text[i:text.index(end, i)]


def page():
    forty_one = "../41-cinema/"
    scenes = read(forty_one + "scenes.js")
    cinema = read(forty_one + "cinema.js")
    scripts = [
        read("../10-pact/art.js").split("const dark=")[0],
        between(read("../37-soundings/station.js"), "function keeper(", "const booth="),
        between(read("../36-signals/lights.js"), "function fullTower(", "function relay("),
        read("../40-target/target.js"),
        cinema[:cinema.index("const kindTitles")],
        read(forty_one + "harbor.js"),
        between(scenes, "function towerView(", "function chartView("),
        between(scenes, "function type(", "function titleCard("),
        read("sound.js"), read(forty_one + "webm.js"),
        read("duet.js"), read("islands.js"), read("picture.js"), read("ui.js"),
        between(read(forty_one + "ui.js"), "// The interactive desk", "let exporting="),
        "assemble(records[0]);document.body.dataset.ready='yes';",
    ]
    return read("viewer.in").replace("__STYLE__", read("style.css")).replace("__CODE__", "\n".join(scripts))


if __name__ == "__main__":
    (HERE / "duet.html").write_text(page(), encoding="utf-8")
