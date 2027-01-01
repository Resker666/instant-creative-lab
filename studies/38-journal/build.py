"""Pack original artwork, game model and controls into an offline page."""
from pathlib import Path

HERE = Path(__file__).resolve().parent


def page():
    def read(path):
        return (HERE / path).read_text(encoding="utf-8")

    pixels = read("../10-pact/art.js").split("const dark=")[0]
    island = read("../27-shortcut/bay.js").split("function jetty(")[0]
    lamps = read("../36-signals/lights.js")
    tower = lamps.split("const bays=")[0] + "function fullTower(" + lamps.split("function fullTower(")[1].split("function relay(")[0]
    station = read("../37-soundings/station.js").split("const booth=")[0]
    counts = "const census=" + read("population.json") + ";"
    script = "\n".join([pixels, island, tower, station, counts, read("journal.js"), read("study.js"), read("ui.js")])
    return read("viewer.in").replace("__STYLE__", read("style.css")).replace("__CODE__", script)


if __name__ == "__main__":
    (HERE / "journal.html").write_text(page(), encoding="utf-8")
