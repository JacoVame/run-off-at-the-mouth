"""Draws the seven figures of «Chi aspetta chi» as standalone SVG files.
usage: python3 figure.py OUT_DIR      (needs numpy and Pillow, for the drum only)
They are loaded through <img>, so they cannot read the site's theme: each one carries its own background."""
import base64, io, math, pathlib, sys
import numpy as np
from PIL import Image

OUT = pathlib.Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
BG, INK, MUTE, LINE, V, O, FIELD = '#fbfaff', '#1b1729', '#5d576f', '#d9d5e6', '#4a36a0', '#d1401f', '#35276e'
CSS = (f'text{{font-family:"Alegreya Sans",system-ui,sans-serif;font-size:13.5px;fill:{INK}}}.b{{font-weight:700}}.w{{fill:#fff}}'
       f'.m{{fill:{MUTE}}}.ax{{stroke:{LINE};fill:none}}.ln{{stroke:{V};stroke-width:3;fill:none}}.ar{{stroke:{MUTE};stroke-width:2;fill:none}}'
       f'.v{{fill:{V}}}.o{{fill:{O}}}.g{{fill:#b9b3cc}}')

def save(name, w, h, label, body, scale=2, pad=14, bg=BG, css=CSS):
    W, H = w + 2 * pad, h + 2 * pad
    (OUT / name).write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-pad} {-pad} {W} {H}" width="{W*scale}" height="{H*scale}" role="img" aria-label="{label}">'
        f'<style>{css}</style><rect x="{-pad}" y="{-pad}" width="{W}" height="{H}" rx="10" fill="{bg}"/>{body}</svg>\n', encoding='utf-8')
    print(name, W * scale, H * scale, (OUT / name).stat().st_size)

# 1. cover: the wave of the 2005 report as a net, painter's algorithm (back to front)
def cover():
    lerp = lambda a, b, t: tuple(round(x + (y - x) * t) for x, y in zip(a, b))
    stops = [(-1, (86, 204, 242)), (0, (214, 205, 255)), (.45, (255, 214, 74)), (1, (255, 98, 77))]
    def colour(v):
        v = round(v * 12) / 12
        for (a, ca), (b, cb) in zip(stops, stops[1:]):
            if v <= b + 1e-9: return '#%02x%02x%02x' % lerp(ca, cb, (v - a) / (b - a))
    n, W, H = 40, 1200, 600
    f = lambda x, y: math.sin(math.pi * x) * math.sin(math.pi * y)
    P = lambda x, y: (W / 2 + (x - y) * 285, 112 + (x + y) * 99 - f(x, y) * 122)
    out = []
    for s in range(2 * n - 1):
        for i in range(n):
            j = s - i
            if 0 <= j < n:
                p = [P(2 * a / n, 2 * b / n) for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]
                out.append('<path stroke="%s" d="M%sz"/>' % (colour(f(2 * (i + .5) / n, 2 * (j + .5) / n)), 'L'.join('%.1f %.1f' % q for q in p)))
    save('01-copertina.svg', W, H, 'L’onda della tesina: due creste e due avvallamenti su una rete di linee',
         f'<g fill="{FIELD}" stroke-width="1.7" stroke-linejoin="round">{"".join(out)}</g>', scale=1, pad=0, bg=FIELD, css='')

def neighbours():
    o = []
    for k, (t, on) in enumerate((('ieri', [(1, 1)]), ('oggi', [(1, 1), (0, 1), (2, 1), (1, 0), (1, 2)]), ('domani', [(1, 1)]))):
        x0 = 14 + k * 122
        for a in range(3): o.append(f'<path class="ax" d="M{x0-8} {24+a*32}h88M{x0+4+a*32} 12v88"/>')
        for a in range(3):
            for b in range(3):
                h = (a, b) in on
                o.append(f'<circle cx="{x0+4+a*32}" cy="{24+b*32}" r="{8 if h else 3}" class="{("o" if k == 2 else "v") if h else "g"}"/>')
        o.append(f'<text x="{x0+36}" y="124" text-anchor="middle" class="b">{t}</text>')
        if k < 2: o.append(f'<path class="ar" d="M{x0+88} 56h18m-6-5l6 5l-6 5"/>')
    save('02-cinque-punti.svg', 346, 130, 'Tre griglie: ieri, oggi, domani. Un punto di domani dipende da uno di ieri e da cinque di oggi', ''.join(o))

def queue():
    def panel(y0, title, turns):
        o = [f'<text x="0" y="{y0}" class="b">{title}</text>']
        for t, pairs in enumerate(turns):
            y = y0 + 22 + t * 22
            o.append(f'<text x="0" y="{y+4}" class="m">turno {t+1}</text>')
            for a in pairs: o.append(f'<path class="ln" d="M{78+a*37} {y}h37"/>')
            for p in range(8):
                act = any(p in (a, a + 1) for a in pairs)
                o.append(f'<circle cx="{78+p*37}" cy="{y}" r="{6 if act else 3}" class="{"v" if act else "g"}"/>')
        return ''.join(o)
    save('03-in-fila.svg', 346, 252, 'Turni per scambiare i bordi fra otto processori: sette nella tesina, due alternando il lato di partenza',
         panel(12, 'Tutti da sinistra, come nella tesina', [[k] for k in range(7)]) + panel(206, 'Un colore da sinistra, l’altro da destra', [[0, 2, 4, 6], [1, 3, 5]]))

def bars(name, rows, label):
    top, o = max(r[2] for r in rows), []
    for i, (n, v, x, hi) in enumerate(rows):
        y = 12 + i * 44
        o.append(f'<text x="0" y="{y}">{n}</text><text x="346" y="{y}" text-anchor="end" class="b">{v}</text>'
                 f'<path class="{"o" if hi else "v"}" d="M0 {y+7}h{max(346*x/top, 1.5):.1f}v14H0z"/>')
    save(name, 346, 44 * len(rows) - 10, label, ''.join(o))

def tiles():
    W, T, R = 346, 8, 22; y = lambda t: 200 - t * R
    k, sl = 3, 5; w = W / k; o = []
    for a in range(k):
        l, r = a * w, (a + 1) * w; L = l + (0 if a == 0 else T * sl); Q = r - (0 if a == k - 1 else T * sl)
        o.append(f'<path class="v" stroke="{BG}" stroke-width="2" d="M{l:.1f} {y(0)}L{r:.1f} {y(0)}L{Q:.1f} {y(T)}L{L:.1f} {y(T)}Z"/><text x="{(L+Q)/2:.0f}" y="{y(3)}" text-anchor="middle" class="w b">prima</text>')
    for a in range(1, k):
        c = a * w
        o.append(f'<path class="o" stroke="{BG}" stroke-width="2" d="M{c:.1f} {y(0)}L{c-T*sl:.1f} {y(T)}L{c+T*sl:.1f} {y(T)}Z"/><text x="{c:.0f}" y="{y(6)}" text-anchor="middle" class="w b">poi</text>')
    o.append(f'<text x="{W}" y="220" text-anchor="end">punti del tamburo →</text><text x="0" y="12">↑ istanti</text>')
    save('06-piramidi.svg', W, 222, 'Il tamburo diviso a piramidi nel tempo: tre zone avanzano prima, le due fra loro poi', ''.join(o))

# 7. the drum: two stills of the interactive page, same scheme, same tap, same number of steps
def drum(lam, steps, N=101):
    i, j = np.mgrid[0:N, 0:N]; a = np.zeros((N, N), np.float32)
    a[1:-1, 1:-1] = (1.4 * np.exp(-((i - 38) ** 2 + (j - 44) ** 2) / 18))[1:-1, 1:-1]
    b, l2 = a.copy(), np.float32(lam * lam)
    for _ in range(steps):
        c = b[1:-1, 1:-1]
        a[1:-1, 1:-1] = 2 * c - a[1:-1, 1:-1] + l2 * (b[2:, 1:-1] + b[1:-1, 2:] + b[:-2, 1:-1] + b[1:-1, :-2] - 4 * c)
        a, b = b, a
    v = np.clip(b * 2.2, -1, 1)[..., None]; t = np.abs(v)
    base = np.array([53, 39, 110.]); px = base + (np.where(v > 0, [255, 190, 60], [90, 205, 245]) - base) * t
    buf = io.BytesIO(); Image.fromarray(px.round().astype(np.uint8)).save(buf, 'PNG', optimize=True)
    return base64.b64encode(buf.getvalue()).decode(), float(np.abs(b).max())

def drums():
    o = []
    for k, (lam, txt) in enumerate(((.60, 'passo 0,60'), (.72, 'passo 0,72'))):
        png, top = drum(lam, 59); print('  drum', lam, 'max', round(top, 2))
        o.append(f'<image x="{k*179}" y="0" width="167" height="167" style="image-rendering:pixelated" href="data:image/png;base64,{png}"/><text x="{k*179+83.5}" y="187" text-anchor="middle" class="b">{txt}</text>')
    save('07-tamburo.svg', 346, 192, 'Lo stesso colpo dopo 59 istanti: con passo 0,60 un’onda, con 0,72 una scacchiera', ''.join(o))

cover(); neighbours(); queue()
bars('04-66-secondi.svg', [('Copiare i quaderni', '≈ 52 s', 51.6, 1), ('Calcolare', '≈ 12 s', 12.4, 0), ('Non spiegati', '≈ 2 s', 2.1, 0), ('Scambiare messaggi', '≈ 0,2 s', .2, 0)], 'Dove vanno i 66 secondi con sedici processori: copie 52, calcolo 12, non spiegati 2, messaggi 0,2')
bars('05-tempi.svg', [('Nell’ordine del 2005', '21,1 s', 21.13, 1), ('Nel verso giusto', '2,57 s', 2.57, 0), ('A manciate (SIMD)', '0,58 s', .576, 0), ('A piramidi', '0,46 s', .457, 0), ('A piramidi, in due', '0,23 s', .229, 0)], 'Tempi delle versioni in C#: 21,1 poi 2,57 poi 0,58 poi 0,46 poi 0,23 secondi')
tiles(); drums()
