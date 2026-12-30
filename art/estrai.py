"""
Dalle tavole generate ai pixel veri.

Le immagini "pixel art" generate hanno pixel storti e di misura variabile. Qui ogni sprite
viene riportato alla sua griglia, poi tutti passano per la stessa palette e prendono lo
stesso contorno: è quello che li fa sembrare disegnati dalla stessa mano.

    pip install pillow numpy && python3 art/estrai.py
"""
import os
from collections import deque

import numpy as np
from PIL import Image

QUI = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(QUI, "..", "src", "assets", "pixel")
PASSO = 5.55  # lato medio di un pixel nella tavola
CONTORNO = (20, 17, 31)

# nome: (tavola, x0, y0, x1, y1) — il riquadro può abbondare sul nero
SPRITE = {
    "ruolo-lupo_mannaro": ("01-base", 8, 240, 215, 440),
    "ruolo-veggente": ("01-base", 230, 240, 422, 440),
    "ruolo-guardia": ("01-base", 434, 240, 617, 440),
    "ruolo-cacciatore": ("01-base", 630, 240, 830, 440),
    "ruolo-matto": ("01-base", 842, 240, 1024, 440),
    "ruolo-contadino": ("01-base", 1038, 240, 1246, 440),
    "stendardo-lupi": ("01-base", 1036, 14, 1182, 205),
    "stendardo-villaggio": ("01-base", 1203, 14, 1320, 198),
    "stendardo-giglio": ("01-base", 1338, 14, 1442, 192),
    "gruppo-forche": ("01-base", 1276, 290, 1378, 372),
    "gruppo-occhi": ("01-base", 1384, 298, 1470, 364),
    "gruppo-scudi": ("01-base", 1478, 284, 1562, 382),
    "gruppo-zanne": ("01-base", 1662, 286, 1752, 374),
    "mirino": ("01-base", 1568, 286, 1656, 376),
    "clessidra": ("01-base", 28, 472, 126, 598),
    "fumetto-esclama": ("01-base", 156, 480, 262, 590),
    "fumetto-dubbio": ("01-base", 290, 480, 398, 590),
    "fumetto-si": ("01-base", 426, 480, 532, 590),
    "fumetto-no": ("01-base", 560, 480, 670, 590),
    "teschio": ("01-base", 706, 478, 802, 584),
    "lapide": ("01-base", 816, 478, 966, 598),
    "lanterna": ("01-base", 976, 456, 1070, 598),
    "fuoco": ("01-base", 1084, 466, 1218, 602),
    "pergamena": ("01-base", 1230, 468, 1334, 594),
    "lettera": ("01-base", 1350, 496, 1470, 584),
    "libro": ("01-base", 1490, 488, 1632, 592),
}
# Contano per la palette, ma il gioco per ora non li usa: non vengono salvati
RISERVA = {"mirino", "fumetto-no", "teschio", "pergamena"}
SCENE = {
    "scena-lupo": ("01-base", 20, 644, 462, 864),
    "scena-notte": ("01-base", 484, 644, 886, 864),
    "scena-giorno": ("01-base", 908, 644, 1352, 864),
    "scena-portone": ("01-base", 1376, 646, 1750, 864),
}

_tavole = {}


def tavola(nome):
    if nome not in _tavole:
        _tavole[nome] = np.asarray(Image.open(os.path.join(QUI, "tavole", nome + ".png")).convert("RGB")).astype(float)
    return _tavole[nome]


def linee(g):
    """Linee di griglia lungo un asse: cadono dove il colore cambia, a passo circa costante."""
    n = len(g)
    g = np.r_[0, g / (g.mean() + 1e-6), 0][: n + 1]
    val, prev = np.full(n + 1, -1e9), np.zeros(n + 1, int)
    val[:7] = g[:7]
    for i in range(4, n + 1):
        for s in range(4, 8):
            if i >= s:
                v = val[i - s] + min(g[i], 4) - 0.55 * (s - PASSO) ** 2
                if v > val[i]:
                    val[i], prev[i] = v, i - s
    i = n - 6 + int(np.argmax(val[n - 6 : n + 1]))
    c = [i]
    while i > 6:
        i = prev[i]
        c.append(i)
    return sorted(set(c))


def griglia(nome, x0, y0, x1, y1):
    c = tavola(nome)[y0:y1, x0:x1]
    cx = linee(np.abs(np.diff(c, axis=1)).sum(2).sum(0))
    cy = linee(np.abs(np.diff(c, axis=0)).sum(2).sum(1))
    out = np.zeros((len(cy) - 1, len(cx) - 1, 3))
    for j in range(len(cy) - 1):
        for i in range(len(cx) - 1):
            cella = c[cy[j] + 1 : cy[j + 1] - 1, cx[i] + 1 : cx[i + 1] - 1].reshape(-1, 3)
            out[j, i] = np.median(cella, axis=0)
    return out


def palette(campioni, k=52):
    """k-medie con semi distanti: i colori rari (occhi, sigilli) non spariscono nei grigi."""
    p = np.concatenate(campioni)
    w = np.array([1.0, 1.15, 0.9])
    q = p * w
    semi = [q[0]]
    d = ((q - semi[0]) ** 2).sum(1)
    for _ in range(k - 1):
        semi.append(q[int(d.argmax())])
        d = np.minimum(d, ((q - semi[-1]) ** 2).sum(1))
    s = np.array(semi)
    for _ in range(25):
        lab = ((q[:, None] - s[None]) ** 2).sum(2).argmin(1)
        for i in range(k):
            if (lab == i).any():
                s[i] = q[lab == i].mean(0)
    return np.round(s / w)


def alla_palette(a, pal):
    f = a.reshape(-1, 3)
    return pal[((f[:, None] - pal[None]) ** 2).sum(2).argmin(1)].reshape(a.shape)


def scontorna(a, liscia=False):
    """Via il nero che tocca il bordo (non quello dentro la figura), poi un contorno uguale per tutti."""
    h, w, _ = a.shape
    buio = a.max(2) < 30
    fuori = np.zeros((h, w), bool)
    coda = deque((y, x) for y in range(h) for x in range(w) if (y in (0, h - 1) or x in (0, w - 1)) and buio[y, x])
    for y, x in coda:
        fuori[y, x] = True
    while coda:
        y, x = coda.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            v, u = y + dy, x + dx
            if 0 <= v < h and 0 <= u < w and buio[v, u] and not fuori[v, u]:
                fuori[v, u] = True
                coda.append((v, u))
    pieno = ~fuori
    # briciole isolate (sulla copia: altrimenti le linee sottili si consumano dalla punta)
    vicini = np.pad(pieno, 1)
    for y, x in np.argwhere(pieno):
        if vicini[y : y + 3, x : x + 3].sum() == 1:
            pieno[y, x] = False
    if liscia:  # sagome geometriche: via i grumi scuri attaccati al bordo
        for _ in range(2):
            v = np.pad(pieno, 1)
            n4 = v[:-2, 1:-1].astype(int) + v[2:, 1:-1] + v[1:-1, :-2] + v[1:-1, 2:]
            pieno &= ~((a.max(2) < 95) & (n4 < 4))
    ys, xs = np.where(pieno)
    pieno, a = pieno[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1], a[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
    return a, pieno


def contorna(a, pieno, sotto=False):
    """`sotto`: niente contorno alla base, per i busti che poggiano sulla cornice."""
    h, w, _ = a.shape
    A, M = np.zeros((h + 2, w + 2, 3)), np.zeros((h + 2, w + 2), bool)
    A[1:-1, 1:-1], M[1:-1, 1:-1] = a, pieno
    V = M.copy()
    V[1:] |= M[:-1]; V[:-1] |= M[1:]; V[:, 1:] |= M[:, :-1]; V[:, :-1] |= M[:, 1:]
    A[V & ~M] = CONTORNO
    out = np.dstack([A, V * 255.0]).astype("uint8")
    return out[:-1] if sotto else out


def salva(nome, a):
    Image.fromarray(a.astype("uint8")).save(os.path.join(OUT, nome + ".png"), optimize=True)


def tinta_rogo(a):
    """Il villaggio di notte sotto la luce del rogo: stessi pixel, i blu diventano braci."""
    rampa = np.array([(20, 11, 20), (48, 17, 28), (88, 28, 34), (140, 46, 38), (196, 84, 46), (240, 150, 70)], float)
    lum = a @ np.array([0.3, 0.55, 0.15])
    freddo = a[..., 2] > a[..., 0] * 0.92
    t = np.clip(lum / 135 * 5, 0, 4.999)
    i = t.round().astype(int)
    b = rampa[i]
    out = a * np.array([1.05, 0.72, 0.6])
    out[freddo] = b[freddo]
    return np.clip(out, 0, 255)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    sprite = {n: scontorna(griglia(*b), liscia=n == "lettera") for n, b in SPRITE.items()}
    scene = {n: griglia(*b) for n, b in SCENE.items()}
    pal = palette([a[m] for a, m in sprite.values()] + [a.reshape(-1, 3) for a in scene.values()])
    for n, (a, m) in sprite.items():
        if n not in RISERVA:
            salva(n, contorna(alla_palette(a, pal), m, sotto=n.startswith("ruolo-")))
    for n, a in scene.items():
        salva(n, alla_palette(a, pal))
    salva("scena-rogo", tinta_rogo(alla_palette(scene["scena-notte"], pal)))
    for f in sorted(os.listdir(OUT)):
        print(f, Image.open(os.path.join(OUT, f)).size)
