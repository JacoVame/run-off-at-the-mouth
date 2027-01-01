"""Draws figures 2 and 3 of the post. Run from the repository root: python3 docs/snippet-per-testare-il-futuro/figure.py"""
from calendar import isleap
from pathlib import Path

OUT = Path("public/img/posts/per-testare-il-futuro")
STYLE = (
    '<style>text{font-family:"Alegreya Sans",system-ui,sans-serif;font-size:13.5px;fill:#1b1729}.b{font-weight:700}'
    ".m{fill:#5d576f}.c{text-anchor:middle}.e{text-anchor:end}.ax{stroke:#b9b3cc;stroke-width:2;fill:none}"
    ".cut{stroke:#1b1729;stroke-width:1.5;stroke-dasharray:4 4}.lens{fill:#ece8f8}.v{fill:#4a36a0}.o{fill:#d1401f}"
    ".vl{stroke:#4a36a0;stroke-width:6;stroke-linecap:round}.g{fill:#d9d5e6}</style>"
)


def svg(name: str, w: int, h: int, label: str, body: str) -> None:
    OUT.joinpath(name).write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-14 -14 {w} {h}" width="{2 * w}" height="{2 * h}" role="img" '
        f'aria-label="{label}">{STYLE}<rect x="-14" y="-14" width="{w}" height="{h}" rx="10" fill="#fbfaff"/>{body}</svg>\n',
        encoding="utf-8",
    )


# Figure 3: the cut, in ticks and on the line
X0, STEP, CUT = 23, 50, 173  # CUT = x of the expiry tick
b = ['<text x="0" y="12" class="b">Come lo vede il programma</text>', f'<path class="lens" d="M{CUT - STEP} 66L0 168H346L{CUT} 66Z"/>',
     '<path class="ax" d="M0 58H346"/>']
for i in range(7):
    x = X0 + i * STEP
    b.append(f'<circle cx="{x}" cy="58" r="7" class="{"v" if x < CUT else "o"}"/>')
b += [f'<path class="cut" d="M{CUT} 26V49"/>', f'<text x="{CUT + 6}" y="36">mezzanotte</text>',
      '<text x="48" y="88" class="c m">valido</text>', '<text x="298" y="88" class="c m">scaduto</text>',
      '<text x="173" y="132" class="c">fra un tick e l’altro</text>', '<text x="173" y="149" class="c">100 miliardesimi di secondo</text>',
      '<text x="0" y="190" class="b">Come lo vede la retta</text>',
      '<path class="ax" d="M0 224H346"/>', '<path class="vl" d="M6 224H330"/>',
      '<circle cx="6" cy="224" r="7" class="v"/>', '<circle cx="340" cy="224" r="7" class="o"/>',
      '<text x="0" y="248" class="m">ultimo tick valido</text>', '<text x="346" y="248" class="e m">mezzanotte</text>',
      '<text x="173" y="212" class="c">infiniti istanti validi, e nessuno è l’ultimo</text>']
svg("03-taglio.svg", 374, 282, "Sopra, sette tick in fila: tre validi, poi la mezzanotte e quelli scaduti. Sotto, lo spazio fra l’ultimo tick valido e la mezzanotte ingrandito: una linea continua", "".join(b))

# Figure 2: thirty-three years, nine frozen days (dates computed by Program.cs, section 3)
b = ['<text x="0" y="12" class="b">Un giorno alla volta, dal 1980 al 2012</text>']
for i, year in enumerate(range(1980, 2013)):
    x = i * 10.6
    b.append(f'<rect x="{x:.1f}" y="44" width="7" height="92" rx="2" class="g"/>')
    if isleap(year):
        b.append(f'<circle cx="{x + 3.5:.1f}" cy="134" r="6" class="o"/>')
        if year % 8 == 4:
            side, at = ("", 0) if year == 1980 else (" e", 346) if year == 2012 else (" c", x + 3.5)
            b.append(f'<text x="{at:.1f}" y="36" class="m{side}">{year}</text>')
b += ['<text x="0" y="160" class="m">Ogni colonna è un anno, con dicembre in basso.</text>',
      '<circle cx="6" cy="176" r="6" class="o"/>', '<text x="18" y="180">31 dicembre di un anno bisestile: il ciclo non finisce</text>']
svg("02-nove-giorni.svg", 374, 206, "Trentatré colonne, una per anno dal 1980 al 2012. Nove hanno un punto rosso in fondo: il 31 dicembre degli anni bisestili", "".join(b))
