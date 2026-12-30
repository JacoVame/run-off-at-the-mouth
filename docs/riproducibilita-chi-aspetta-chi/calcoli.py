"""Recomputes every derived number quoted in the essay. Measured times are read from the companion code.

usage: python3 calcoli.py PATH_TO_CODE      (a clone of github.com/JacoVame/who-waits-for-whom)
The 2005 Fortran is not public: its timings are in ablation-fortran-2005.csv, next to this file."""
import csv, math, pathlib, re, sys
R = pathlib.Path(sys.argv[1]) / "results"
bad = 0
def check(what, value, low, high):
    global bad
    ok = low <= value <= high
    bad += not ok
    print(f"{'ok ' if ok else 'NO '} {what}: {value:.4g}   [{low:g}, {high:g}]")

t = {}; grid = None
for line in (R / "bench-2vcpu.txt").read_text().splitlines():
    if m := re.match(r"(\d+) x \d+$", line): grid = int(m[1])
    elif m := re.match(r"(.+?)\s{2,}([\d.]+)\s+[\d.]+\s+\d+$", line): t[grid, m[1]] = float(m[2])
walk, scalar, simd = (t[2000, "serial, " + k] for k in ("2005 memory walk", "scalar", "SIMD"))
tiles1, tiles2 = t[2000, "time tiles x1 (16/64)"], t[2000, "time tiles x2 (16/64)"]
print("Cap. 5");  check("otto volte: verso giusto, C#", walk / scalar, 7.5, 8.5)
check("quattro volte e mezzo: SIMD", scalar / simd, 4.3, 4.7); check("trentasette volte", walk / simd, 36, 38)
for name, v, shown in (("21,1", walk, 21.1), ("2,57", scalar, 2.57), ("0,58", simd, .58), ("0,46", tiles1, .46), ("0,23", tiles2, .23)):
    check(f"figura, {name} s", v, shown * .985, shown * 1.015)
a = {(int(r["cells"]), r["variant"], r["geometry"]): r for r in csv.DictReader((pathlib.Path(__file__).with_name("ablation-fortran-2005.csv")).open())}
f = lambda v, g, k="integration_s": float(a[2000, v, g][k])
check("otto volte: verso giusto, Fortran", f("original", "1x1") / f("right loop order", "1x1"), 7.5, 8.5)
print("Cap. 3");  check("le copie non si dividono (2 processi / 1)", f("right loop order", "1x2", "full_copies_s") / f("right loop order", "1x1", "full_copies_s"), .95, 1.1)
check("il calcolo si divide", (f("both", "1x1")) / f("both", "1x2"), 1.8, 2.4)
T1, T16 = 223, 223 / (16 * .21); check("66 secondi", T16, 65, 67)
gb = 2 * 2001**2 * 4 * 498 / 1e9; check("16 GB copiati per processo", gb, 15.5, 16.5)
cop = 4 * 2 * gb * 1000 / 2472.8; check("copie, circa 52 s", cop, 51, 52.5)
calc = (T1 - 2 * gb * 1000 / 1331.2) / 16; check("calcolo, circa 12 s", calc, 11.5, 13)
msg = 6 * 2 * (2000 / 66e6 + 2.9e-6) * 498; check("messaggi, due decimi", msg, .15, .25)
check("messaggi con latenza dieci volte peggiore", 6 * 2 * (2000 / 66e6 + 29e-6) * 498, .2, .5)
check("non spiegati, circa 2 s", T16 - cop - calc - msg, 1.5, 2.5)
h = lambda g: f("original", g) - f("original", g, "full_copies_s")
check("originale, calcolo 1x2 / uno", h("1x2") / h("1x1"), .35, .55); check("originale, calcolo 2x1 / uno", h("2x1") / h("1x1"), .35, .55)
check("originale, copie 1x2 / uno", f("original", "1x2", "full_copies_s") / f("original", "1x1", "full_copies_s"), .75, 1); check("originale, copie 2x1 / uno", f("original", "2x1", "full_copies_s") / f("original", "1x1", "full_copies_s"), .75, 1)
check("lavoro di quattro: minimo", 16 * .21, 3, 4); check("lavoro di quattro: massimo", 16 * .27, 4, 4.5)
check("quattro CPU, meno del doppio di una", 2472.8 / 1331.2, 1.5, 2)
fs = {(r["variant"], int(r["processes"])): float(r["median_s"]) for r in csv.DictReader((R / "ablation-2vcpu.csv").open()) if r["cells"] == "2000"}
w, own = "rows in the right order", "and only own part copied"
check("F#, copie intere: guadagno del secondo", fs[w, 1] / fs[w, 2], 1.355, 1.365); check("F#, copia della sola parte propria", fs[own, 1] / fs[own, 2], 1.875, 1.885)
print("Cap. 4");  check("circa cento volte i calcoli", 128 / 1.334, 90, 110)
check("memoria per core, minimo", 614 / 128 / 1.3, 3.5, 5.2); check("memoria per core, massimo", 845 / 128 / 1.3, 3.5, 5.2)
check("circa il due per cento, DDR5", 100 * 7 / 16 * 614 / (128 * 128), 1.5, 2.5); check("circa il due per cento, MRDIMM", 100 * 7 / 16 * 845 / (128 * 128), 1.5, 2.5)
print("Cap. 6");  g = lambda k: t[4000, k]
check("piramidi da solo, 2,1 s", g("time tiles x1 (16/64)"), 2.05, 2.15); check("fasce in due, 2,2 s", g("bands x2"), 2.15, 2.25)
check("piramidi in due, 1,1 s", g("time tiles x2 (16/64)"), 1.05, 1.15); check("Dataflow e fasce alla pari su 4000", g("dataflow x2 (4 bands)") / g("bands x2"), .95, 1.05)
check("Dataflow meglio su 1000", t[1000, "dataflow x2 (4 bands)"] / t[1000, "bands x2"], .65, .75)
check("Dataflow appena meglio su 2000", t[2000, "dataflow x2 (4 bands)"] / t[2000, "bands x2"], .9, .97)
print("Cap. 7");  check("0,707", math.sqrt(2) / 2, .7071, .7072)
print(f"\n{'Tutto torna.' if not bad else str(bad) + ' differenze.'}"); sys.exit(bool(bad))
