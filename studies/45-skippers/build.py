"""Package the interactive cut with the lab's earlier drawing and encoding routines."""
from pathlib import Path

HERE = Path(__file__).resolve().parent


def read(filename):
    return (HERE / filename).read_text(encoding="utf-8")


def between(text, start, end):
    return text[text.index(start):text.index(end, text.index(start))]


def page():
    cinema = "../41-cinema/"
    duet = "../42-duet/"
    scene = read(cinema + "scenes.js")
    fork = "../43-fork/"
    story = read(fork + "fork.js")
    scripts = [
        read("../10-pact/art.js").split("const dark=")[0],
        between(read("../37-soundings/station.js"), "function keeper(", "const booth="),
        between(read("../36-signals/lights.js"), "function fullTower(", "function relay("),
        read(cinema + "harbor.js"),
        between(scene, "function type(", "function titleCard("),
        read(duet + "islands.js"),
        between(read(duet + "picture.js"), "function shade(", "function subtitles("),
        story[:story.index("function opposite(")],
        between(story, "const atFrame=", "const demoA="),
        read("../44-keepsake/memory.js").split("const routeEvents=")[0],
        read(fork+"art.js"), read("skippers.js"), read("log.js"), read("stage.js"),
        read(fork + "sound.js"),
        read(cinema + "webm.js"), read("ui.js"),
    ]
    return read("viewer.in").replace("__STYLE__", read("style.css")).replace("__CODE__", "\n".join(scripts))


if __name__ == "__main__":
    (HERE / "skippers.html").write_text(page(), encoding="utf-8")
