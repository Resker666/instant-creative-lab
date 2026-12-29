"""Bundle the illustrated trading game as one network-independent HTML file."""
from pathlib import Path

HERE = Path(__file__).resolve().parent


def page():
    def text(name):
        return (HERE/name).read_text(encoding='utf-8')
    return (text('viewer.in').replace('__STYLE__', text('style.css'))
            .replace('__CODE__', '\n'.join(text(name + '.js') for name in ['trade', 'atlas', 'ui'])))


if __name__ == '__main__':
    (HERE/'trade.html').write_text(page(), encoding='utf-8')
