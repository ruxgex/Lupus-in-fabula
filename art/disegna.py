"""
Quello che nelle tavole non c'è, disegnato a pixel con la stessa palette:
stemmi dei giocatori, stendardi per i ruoli ancora senza ritratto, cornici delle finestre.

    python3 art/estrai.py && python3 art/disegna.py
"""
import json
import os

import numpy as np
from PIL import Image

from estrai import CONTORNO, OUT, contorna, salva

ORO, ORO_L, ORO_S = (227, 160, 68), (250, 206, 122), (134, 82, 42)
FERRO, FERRO_L, FERRO_S = (134, 138, 164), (190, 194, 212), (74, 76, 108)
ROSSO, BLU, VERDE, CREMA, NERO, VIOLA, OCRA, PETROLIO = (
    (168, 62, 54), (70, 88, 148), (84, 116, 62), (240, 214, 168), (48, 42, 62), (110, 66, 112), (222, 156, 62), (52, 108, 116))

CARICHE = {
    "torre": "#.#.#.#.#\n#########\n.#######.\n..#####..\n..##.##..\n..##.##..\n..#####..\n..#####..\n.###.###.\n.##...##.\n.##...##.",
    "albero": "...###...\n..#####..\n.#######.\n#########\n#########\n.#######.\n..#####..\n....#....\n....#....\n...###...\n..#####..",
    "chiave": "...###...\n..#...#..\n..#...#..\n...###...\n....#....\n....#....\n....#....\n....###..\n....#....\n....###..\n....#....",
    "stella": "....#....\n....#....\n...###...\n#########\n.#######.\n..#####..\n..#####..\n.###.###.\n.##...##.\n#.......#",
    "pesce": ".........\n..####..#\n.######.#\n##.######\n#########\n#########\n########.\n.######.#\n..####..#\n.........",
    "corona": ".........\n#...#...#\n#...#...#\n##.###.##\n#########\n#########\n#.##.##.#\n#########\n.........\n#########",
    "campana": "....#....\n...###...\n..#####..\n..#####..\n.#######.\n.#######.\n.#######.\n.#######.\n#########\n....#....\n...###...",
    "martello": ".#######.\n#########\n#########\n.#######.\n....#....\n....#....\n....#....\n....#....\n....#....\n...###...\n...###...",
    "spiga": "....#....\n...###...\n.#..#..#.\n.##.#.##.\n..#####..\n.#..#..#.\n.##.#.##.\n..#####..\n....#....\n....#....\n....#....",
    "calice": "#########\n#########\n#########\n.#######.\n..#####..\n...###...\n....#....\n....#....\n...###...\n..#####..\n.#######.",
    "cuore": ".##...##.\n####.####\n#########\n#########\n#########\n.#######.\n..#####..\n...###...\n....#....",
    "spada": "....#....\n...###...\n...###...\n...###...\n...###...\n...###...\n...###...\n#########\n....#....\n....#....\n...###...",
    "sole": "....#....\n.#..#..#.\n..#####..\n..#####..\n#########\n..#####..\n..#####..\n.#..#..#.\n....#....",
    "luna": "...####..\n.####....\n.###.....\n###......\n###......\n###......\n###.....#\n.###...##\n.#######.\n...####..",
    "croce": "...###...\n...###...\n...###...\n#########\n#########\n#########\n...###...\n...###...\n...###...\n...###...",
}

# (partizione, campo 1, campo 2, carica, colore della carica, orlo)
STEMMI = [
    ("pieno", ROSSO, ROSSO, "torre", CREMA, "oro"),
    ("pieno", BLU, BLU, "stella", ORO_L, "ferro"),
    ("palo", VERDE, CREMA, "albero", None, "oro"),
    ("pieno", OCRA, OCRA, "chiave", NERO, "ferro"),
    ("fascia", VIOLA, NERO, "luna", CREMA, "oro"),
    ("banda", CREMA, PETROLIO, "pesce", None, "ferro"),
    ("palo", NERO, ROSSO, "spada", FERRO_L, "ferro"),
    ("pieno", PETROLIO, PETROLIO, "campana", ORO_L, "oro"),
    ("fascia", CREMA, ROSSO, "cuore", None, "oro"),
    ("quarti", BLU, CREMA, "corona", ORO, "oro"),
    ("pieno", VERDE, VERDE, "spiga", ORO_L, "ferro"),
    ("banda", OCRA, ROSSO, "martello", NERO, "ferro"),
    ("pieno", VIOLA, VIOLA, "calice", ORO_L, "oro"),
    ("palo", OCRA, BLU, "sole", CREMA, "ferro"),
    ("pieno", CREMA, CREMA, "croce", ROSSO, "ferro"),
]


def tono(c, k):
    return tuple(int(min(255, max(0, v * k + (8 if k < 1 else 0) * (i == 2)))) for i, v in enumerate(c))


def stemma(part, c1, c2, carica, col, orlo):
    W, H = 25, 28
    a, m = np.zeros((H, W, 3)), np.zeros((H, W), bool)
    for y in range(H):
        r = 12 if y < 15 else 12 * (1 - ((y - 14) / 13.6) ** 2) ** 0.62
        for x in range(W):
            m[y, x] = abs(x - 12) <= r
    m[0, 0] = m[0, -1] = False
    L, B, S = (ORO_L, ORO, ORO_S) if orlo == "oro" else (FERRO_L, FERRO, FERRO_S)
    p = np.pad(m, 2)
    for y, x in np.argwhere(m):
        d = 2
        for k in (1, 2):
            if not (p[y + 2 - k, x + 2] and p[y + 2 + k, x + 2] and p[y + 2, x + 2 - k] and p[y + 2, x + 2 + k]):
                d = k - 1
                break
        sin = (x - 12) + (y - 12) * 0.8 < 0
        if d == 0:
            a[y, x] = L if sin else B
        elif d == 1:
            a[y, x] = S
        else:
            due = {"pieno": False, "palo": x > 12, "fascia": y > 12, "banda": x - 12 > (y - 12) * 0.95, "quarti": (x > 12) != (y > 12)}[part]
            c = c2 if due else c1
            a[y, x] = tono(c, 1.14 if x < 6 and y < 9 else 0.8 if x > 18 or y > 20 else 1)
    righe = CARICHE[carica].split("\n")
    y0, x0 = 13 - len(righe) // 2, 8
    pieni = [(y0 + j, x0 + i) for j, r in enumerate(righe) for i, ch in enumerate(r) if ch == "#"]
    for y, x in pieni:
        if (y + 1, x) not in pieni:
            a[y + 1, x] = tono(tuple(a[y + 1, x]), 0.6)
    for y, x in pieni:
        c = col
        if c is None:  # colori scambiati: la carica prende il campo opposto
            due = {"palo": x > 12, "fascia": y > 12, "banda": x - 12 > (y - 12) * 0.95}[part]
            c = c1 if due else c2
        a[y, x] = c if (y - 1, x) in pieni else tono(c, 1.18)
    return contorna(a, m)


def stendardo(gruppo, campo):
    """Per i ruoli senza ritratto: lo stendardo del loro gruppo."""
    W, H = 29, 34
    a, m = np.zeros((H, W, 3)), np.zeros((H, W), bool)
    a[0:3, :], m[0:3, :] = ORO, True
    a[0, :], a[2, :] = ORO_L, ORO_S
    for y in range(3, H):
        for x in range(2, W - 2):
            u = x - 2
            punta = [0, 1, 2, 3, 4, 3, 2, 1, 0, 1, 2, 3, 4, 3, 2, 1, 0, 1, 2, 3, 4, 3, 2, 1, 0][u]
            if y < H - 1 - (4 - punta):
                m[y, x] = True
                a[y, x] = tono(campo, 0.72 if u in (0, 24) or y == 3 else 1.12 if u in (1, 9, 17) else 0.88 if u in (7, 15, 23) else 1)
    ico = np.asarray(Image.open(os.path.join(OUT, f"gruppo-{gruppo}.png")).convert("RGBA")).astype(float)
    h, w = ico.shape[:2]
    y0, x0 = 16 - h // 2, W // 2 - w // 2
    s = ico[..., 3] > 0
    a[y0 : y0 + h, x0 : x0 + w][s] = ico[s][:, :3]
    return contorna(a, m)


DISEGNI = {
    "cursore": """
....####........
...#wwww#.......
..#wwwwww#######
.#wwwwwwwwwwwww#
#wwwwwwwwwwwwws#
#wwwwwwws######.
#wwwwwwwww#.....
#wwwwwwws#......
.#wwwwwww#......
..#ssssss#......
...######.......""",
    "torcia": """
...#...
..#y#..
.#yo#..
.#yoo#.
#oyyo#.
#oyyro#
.#ryr#.
..###..
..#b#..
..#d#..
..#b#..
..#d#..
...#...""",
}
TINTE = {"#": CONTORNO, "w": CREMA, "s": (196, 150, 108), "y": (255, 236, 160), "o": (240, 150, 60), "r": (200, 78, 48), "b": (150, 96, 56), "d": (104, 62, 42)}


def disegno(nome):
    righe = DISEGNI[nome].strip("\n").split("\n")
    a = np.array([[(*TINTE[c], 255) if c != "." else (0, 0, 0, 0) for c in r] for r in righe])
    salva(nome, a)


def cornice(nome, fondo, chiaro, medio, scuro, borchia=True, premuto=False, dentro=None):
    """Riquadro da border-image, 16 celle con fetta da 6. Ingrandito 6 volte perché i browser non lo sfochino."""
    N = 16
    a, al = np.zeros((N, N, 3)), np.full((N, N), 255.0)
    for y in range(N):
        for x in range(N):
            d = min(x, y, N - 1 - x, N - 1 - y)
            alto = (x + y < N - 1) != premuto
            a[y, x] = CONTORNO if d == 0 else (chiaro if alto else medio) if d == 1 else scuro if d == 2 else fondo
            if d == 3 and dentro:
                a[y, x] = dentro[0] if alto else dentro[1]
    for cy in (0, N - 1):
        for cx in (0, N - 1):
            al[cy, cx] = 0
            if borchia:
                for j in range(1, 5):
                    for i in range(1, 5):
                        y, x = abs(cy - j), abs(cx - i)
                        a[y, x] = CONTORNO if 4 in (i, j) else chiaro if (i, j) == (1, 1) or (i, j) == (2, 2) else medio
                a[abs(cy - 4), abs(cx - 4)] = fondo
    img = np.dstack([a, al]).astype("uint8")
    Image.fromarray(img).resize((N * 6, N * 6), 0).save(os.path.join(OUT, nome + ".png"), optimize=True)


if __name__ == "__main__":
    for i, s in enumerate(STEMMI, 1):
        salva(f"stemma-{i}", stemma(*s))
    for g, c in (("zanne", (70, 34, 50)), ("occhi", (62, 74, 128)), ("scudi", (74, 98, 58)), ("forche", (118, 52, 48))):
        salva(f"stendardo-{g}", stendardo(g, c))
    BLU_F, BLU_L, BLU_S = (38, 40, 74), (54, 58, 100), (28, 29, 56)
    cornice("ui-finestra", BLU_F, ORO_L, ORO, ORO_S, dentro=(BLU_S, BLU_S))
    cornice("ui-carta", CREMA, ORO, ORO_S, (92, 54, 36), dentro=((222, 188, 138), (222, 188, 138)))
    cornice("ui-bottone", ROSSO, ORO_L, ORO, ORO_S, dentro=((204, 96, 74), (120, 38, 42)))
    cornice("ui-bottone-giu", (136, 46, 46), ORO, ORO_L, ORO_S, dentro=((96, 30, 38), (150, 56, 52)))
    cornice("ui-bottone-spento", (52, 50, 72), FERRO, FERRO_S, (36, 34, 54), dentro=((60, 58, 82), (44, 42, 64)))
    cornice("ui-bottone2", BLU_L, FERRO_L, FERRO, FERRO_S, borchia=False, dentro=((78, 84, 134), (40, 43, 80)))
    cornice("ui-bottone2-giu", (44, 47, 84), FERRO, FERRO_L, FERRO_S, borchia=False, dentro=((34, 36, 68), (56, 60, 102)))
    cornice("ui-posto", BLU_S, FERRO, FERRO_S, (24, 22, 42), borchia=False)
    cornice("ui-posto-scelto", (64, 52, 78), ORO_L, ORO, ORO_S, borchia=False)
    for d in DISEGNI:
        disegno(d)

    # trama del fondo: pietre appena accennate, 24x16 celle, ripetibile
    f = np.zeros((16, 24, 4))
    for y in range(16):
        for x in range(24):
            fila = y // 8
            if y % 8 == 7 or (x + fila * 6) % 12 == 11:
                f[y, x] = (0, 0, 0, 46)
            elif y % 8 == 0 and (x + fila * 6) % 12 < 9:
                f[y, x] = (255, 255, 255, 9)
    Image.fromarray(f.astype("uint8")).resize((144, 96), 0).save(os.path.join(OUT, "ui-fondo.png"), optimize=True)

    lupo = Image.open(os.path.join(OUT, "ruolo-lupo_mannaro.png"))
    ico = Image.new("RGBA", (40, 40), (38, 40, 74, 255))
    ico.paste(lupo, (1, 40 - lupo.height), lupo)
    ico.resize((160, 160), 0).save(os.path.join(OUT, "..", "..", "..", "public", "favicon.png"), optimize=True)

    misure = {f[:-4]: Image.open(os.path.join(OUT, f)).size for f in sorted(os.listdir(OUT)) if not f.startswith("ui-")}
    with open(os.path.join(OUT, "..", "..", "art", "sprites.json"), "w") as fp:
        json.dump(misure, fp, indent=1)
        fp.write("\n")
