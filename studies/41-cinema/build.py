"""Assemble the self-contained film studio from our earlier game and new scripts."""
from pathlib import Path

HERE = Path(__file__).resolve().parent


def page():
    def read(path):
        return (HERE / path).read_text(encoding="utf-8")

    pixels = read("../10-pact/art.js").split("const dark=")[0]
    station = read("../37-soundings/station.js")
    cat = "function keeper(" + station.split("function keeper(")[1].split("const booth=")[0]
    signals = read("../36-signals/lights.js")
    tower = "function fullTower(" + signals.split("function fullTower(")[1].split("function relay(")[0]
    engine = read("../40-target/target.js")
    scripts = [pixels, cat, tower, engine] + [read(f) for f in ("cinema.js", "harbor.js", "scenes.js", "sound.js", "webm.js", "ui.js")]
    return read("viewer.in").replace("__STYLE__", read("style.css")).replace("__CODE__", "\n".join(scripts))


if __name__ == "__main__":
    (HERE / "cinema.html").write_text(page(), encoding="utf-8")
