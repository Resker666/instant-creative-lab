"""Generate a single-file game. No remote fonts, images, libraries or scripts."""
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent


def page():
    def text(name):
        return (HERE/name).read_text(encoding='utf-8')
    code = '\n'.join(text(name+'.js') for name in ('story', 'art', 'game'))
    names = re.findall(r'^function (\w+)\(', code, re.MULTILINE)
    if len(names) != len(set(names)):
        raise ValueError('Duplicate top-level function in the game bundle')
    return (text('viewer.in').replace('__STYLE__', text('style.css'))
            .replace('__CODE__', code))


if __name__ == '__main__':
    (HERE/'pact.html').write_text(page(), encoding='utf-8')
