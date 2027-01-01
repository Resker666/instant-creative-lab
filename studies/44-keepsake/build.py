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
    movie = read(fork + "movie.js")
    movie = movie.replace(between(movie, "const k=Math.round(text.length/2);", "letter(x,459,"),
                          "const cut=captionBreak(text);\n           ")
    scripts = [
        read("../10-pact/art.js").split("const dark=")[0],
        between(read("../37-soundings/station.js"), "function keeper(", "const booth="),
        between(read("../36-signals/lights.js"), "function fullTower(", "function relay("),
        read(cinema + "harbor.js"),
        between(scene, "function type(", "function titleCard("),
        read(duet + "islands.js"),
        between(read(duet + "picture.js"), "function shade(", "function subtitles("),
        story[:story.index("function opposite(")],
        between(story, "const outcome=", "function collection("),
        between(story, "function buildScenes(", "function filmFor("),
        between(story, "const atFrame=", "const demoA="),
        read("memory.js"), read(fork + "art.js"),
        movie[:movie.index("function titleText(")].replace("function tableau(", "function originalScene("),
        read("souvenirs.js"), movie[movie.index("function overlay("):]
        .replace("17,58,42", "17,79,42").replace("46+480*j,48,j?'乙':'甲'", "57+480*j,48,j?'记得':'初见'"),
        read(fork + "sound.js"),
        read(cinema + "webm.js"), read("ui.js"),
    ]
    return read("viewer.in").replace("__STYLE__", read("style.css")).replace("__CODE__", "\n".join(scripts))


if __name__ == "__main__":
    (HERE / "keepsake.html").write_text(page(), encoding="utf-8")
