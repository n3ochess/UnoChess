#!/usr/bin/env python3
"""Gera os sprites 32x32 (peças + ícones) no estilo da referência: luz de cima-esquerda,
sombreamento por patamares, contorno escuro. Os PNG vão para assets/. Podes substituí-los
pelos teus (mesmos nomes e 32x32) e o jogo usa-os sem mais alterações.
Uso: python3 tools/gen_sprites.py   (requer pillow + numpy)"""
import math, os
import numpy as np
from PIL import Image, ImageDraw

N = 32
H = lambda s: tuple(int(s[i:i + 2], 16) for i in (1, 3, 5))
# rampas escuro → claro (a branca vem da paleta da imagem de referência)
RAMPS = {
    'w': [H(c) for c in ['#2d2c35', '#43434f', '#5e5d6a', '#858493', '#c3c3cf', '#cecece', '#ffffff']],
    'b': [H(c) for c in ['#0f0b1a', '#1e1733', '#2f2552', '#43377a', '#5b4ca3', '#8576cf', '#c9bdfb']],
    'g': [H(c) for c in ['#4a2f08', '#7a4f0c', '#a8741a', '#d29a2a', '#f0c24a', '#ffe08a', '#fff7d0']],
}
OUTL = {'w': H('#14131c'), 'b': H('#06040c'), 'g': H('#2a1904')}
LIGHT = np.array([-0.5, -0.62, 0.6]); LIGHT /= np.linalg.norm(LIGHT)


class Canvas:
    def __init__(s):
        s.id = np.zeros((N, N), int); s.n = np.zeros((N, N, 3)); s.k = 0
        s.force = {}  # (x,y) -> cor fixa (olhos, fechadura…)

    def paint(s, mask, normals):
        s.k += 1
        s.id[mask] = s.k
        s.n[mask] = normals[mask]


def _norm(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-6)


def lathe(c, y0, y1, r, cut=None, cx=16.0):
    mask = np.zeros((N, N), bool); nrm = np.zeros((N, N, 3))
    for y in range(y0, y1):
        yc = y + 0.5; rr = r(yc)
        dr = r(yc + 0.5) - r(yc - 0.5)
        for x in range(N):
            dx = x + 0.5 - cx
            if rr > 0.4 and abs(dx) <= rr and not (cut and cut(dx, y)):
                nx = max(-1, min(1, dx / rr)); nz = math.sqrt(max(0, 1 - nx * nx))
                mask[y, x] = True; nrm[y, x] = (nx, -dr * 1.1, nz)
    c.paint(mask, _norm(nrm))


def sphere(c, cxp, cyp, R):
    lathe(c, int(cyp - R), int(cyp + R) + 1, lambda y: math.sqrt(max(0, R * R - (y - cyp) ** 2)), cx=cxp)


def box(c, x0, y0, x1, y1, bev=1.6):
    mask = np.zeros((N, N), bool); nrm = np.zeros((N, N, 3))
    for y in range(y0, y1):
        for x in range(x0, x1):
            dl, dr, dt, db = x + .5 - x0, x1 - (x + .5), y + .5 - y0, y1 - (y + .5)
            nx = (max(0, (bev - dr) / bev) - max(0, (bev - dl) / bev)); ny = (max(0, (bev - db) / bev) - max(0, (bev - dt) / bev))
            mask[y, x] = True; nrm[y, x] = (nx, ny, 1)
    c.paint(mask, _norm(nrm))


def pillow(c, mask, smooth=2, depth=3.2):
    """Volume 'almofada' para silhuetas arbitrárias (cavalo, ícones): altura = distância à borda."""
    ys, xs = np.nonzero(~mask)
    d = np.zeros((N, N))
    for y in range(N):
        for x in range(N):
            if mask[y, x]:
                d[y, x] = np.min(np.hypot(xs + .5 - (x + .5), ys + .5 - (y + .5))) if len(xs) else 5
    h = np.minimum(d, depth) ** 0.8
    for _ in range(smooth):
        p = np.pad(h, 1, mode='edge')
        h = (p[1:-1, 1:-1] * 4 + p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 8
    gy, gx = np.gradient(h)
    nrm = _norm(np.dstack([-gx * 2.2, -gy * 2.2, np.ones((N, N))]))
    c.paint(mask, nrm)


def poly_mask(pts):
    im = Image.new('L', (N * 8, N * 8), 0)
    ImageDraw.Draw(im).polygon([(x * 8, y * 8) for x, y in pts], fill=255)
    a = np.array(im.resize((N, N), Image.BOX)) > 127
    return a


def circle_mask(cx, cy, R, r_in=0):
    yy, xx = np.mgrid[0:N, 0:N]; d = np.hypot(xx + .5 - cx, yy + .5 - cy)
    return (d <= R) & (d >= r_in)


def render(c, ramp, outline, level_bias=0.0):
    R = RAMPS[ramp]; img = np.zeros((N, N, 4), np.uint8)
    lam = np.clip((c.n * LIGHT).sum(-1), 0, 1)
    v = np.clip(0.1 + 0.95 * lam + level_bias, 0, 0.999)
    lvl = (v * len(R)).astype(int)
    # separação entre volumes: borda da primitiva de cima fica mais escura
    for y in range(N):
        for x in range(N):
            if c.id[y, x] == 0: continue
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                yy, xx = y + dy, x + dx
                if 0 <= yy < N and 0 <= xx < N and 0 < c.id[yy, xx] < c.id[y, x]:
                    lvl[y, x] = max(0, lvl[y, x] - 2); break
    for y in range(N):
        for x in range(N):
            if c.id[y, x]: img[y, x] = (*R[lvl[y, x]], 255)
    for (x, y), col in c.force.items():
        if c.id[y, x]: img[y, x] = (*col, 255)
    # contorno escuro exterior
    m = c.id > 0
    for y in range(N):
        for x in range(N):
            if m[y, x]: continue
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                yy, xx = y + dy, x + dx
                if 0 <= yy < N and 0 <= xx < N and m[yy, xx]: img[y, x] = (*OUTL[ramp], 255); break
    return Image.fromarray(img, 'RGBA')


def base(c):
    lathe(c, 25, 27, lambda y: 8.6)
    lathe(c, 27, 30, lambda y: 10.6 + 0.5 * (y - 27) / 3)


def draw_piece(t):
    c = Canvas()
    base(c)
    if t == 'p':
        lathe(c, 16, 26, lambda y: 3.2 + (y - 16) * 0.38)
        lathe(c, 14, 16, lambda y: 5.6)
        sphere(c, 16, 9.6, 5.8)
    elif t == 'r':
        lathe(c, 11, 26, lambda y: 5.6 + (y - 11) * 0.09)
        notch = lambda dx, y: y < 6 and not (abs(dx) <= 1.7 or abs(dx) >= 5.0)
        lathe(c, 3, 8, lambda y: 7.4, cut=notch)
        lathe(c, 8, 11, lambda y: 8.1)
    elif t == 'b':
        lathe(c, 19, 26, lambda y: 3.8 + (y - 19) * 0.45)
        lathe(c, 17, 19, lambda y: 6.4)
        lathe(c, 4, 18, lambda y: 5.4 * math.sqrt(max(0, 1 - ((y - 11) / 7.2) ** 2)))
        sphere(c, 16, 3.6, 2.2)
        for p in [(18, 6), (17, 7), (16, 8), (15, 9), (14, 10), (15, 10)]: c.force[p] = RAMPS['w'][0] if False else None
    elif t == 'q':
        # silhueta esguia: saia → cintura fina → coroa em taça aberta com 5 pontas e pérolas
        lathe(c, 18, 26, lambda y: 3.0 + ((y - 18) / 8) ** 1.6 * 4.2)
        lathe(c, 16, 18, lambda y: 6.0)
        lathe(c, 9, 16, lambda y: 8.0 - (y - 9) * 0.3)
        for off, top in ((-7.0, 6.0), (-3.5, 4.5), (0.0, 3.0), (3.5, 4.5), (7.0, 6.0)):
            lathe(c, int(top), 10, lambda y, tp=top: 0.55 + (y - tp) * 0.38, cx=16 + off)
        for off, top, R in ((-7.0, 6.0, 1.5), (-3.5, 4.5, 1.5), (0.0, 3.0, 2.0), (3.5, 4.5, 1.5), (7.0, 6.0, 1.5)):
            sphere(c, 16 + off, top - 0.4, R)
    elif t == 'k':
        lathe(c, 17, 26, lambda y: 3.6 + ((y - 17) / 9) ** 1.4 * 3.2)
        lathe(c, 15, 17, lambda y: 7.4)
        lathe(c, 9, 15, lambda y: math.sqrt(max(0, 7.6 ** 2 - (15 - y) ** 2)))
        box(c, 14, 1, 18, 10, 1.4); box(c, 11, 3, 21, 6.5 and 7, 1.4)
    elif t == 'n':
        pts = [(9, 26), (10, 21), (14, 17), (8, 17), (5, 15), (6, 12), (10, 8), (12, 4), (15, 7), (20, 9), (24, 15), (25, 21), (24, 26)]
        pillow(c, poly_mask(pts), smooth=2, depth=3.6)
        c.force.update({(11, 11): RAMPS['w'][0], (6, 13): RAMPS['w'][0], (7, 13): RAMPS['w'][0]})
    return c


def colorize(c, team):
    ramp = 'w' if team == 'w' else 'b'
    cc = Canvas(); cc.id, cc.n = c.id, c.n
    cc.force = {k: RAMPS[ramp][0] for k in c.force}
    return render(cc, ramp, ramp)


def draw_icon(name):
    c = Canvas(); ramp = 'w'
    if name == 'lock':
        pillow(c, circle_mask(16, 14, 8.6, 5.0) & (np.mgrid[0:N, 0:N][0] < 17), 1, 2.4)
        box(c, 7, 14, 25, 28, 2.0)
        for y in range(19, 25):
            for x in (15, 16): c.force[(x, y)] = RAMPS['w'][0]
        for p in [(14, 20), (17, 20), (14, 21), (17, 21), (14, 19), (17, 19)]: c.force[p] = RAMPS['w'][0]
    elif name == 'crown':
        ramp = 'g'
        pts = [(3, 25), (3, 9), (9.5, 16), (16, 5), (22.5, 16), (29, 9), (29, 25)]
        pillow(c, poly_mask(pts), 2, 3.2)
        box(c, 3, 22, 29, 27, 1.6)
        for p in [(15, 24), (16, 24), (8, 24), (9, 24), (23, 24), (24, 24)]: c.force[p] = H('#e0314b')
        for p in [(3, 8), (16, 4), (28, 8)]: c.force[p] = H('#ffffff') if False else RAMPS['g'][6]
    elif name == 'coin':
        ramp = 'g'
        pillow(c, circle_mask(16, 16, 13.2), 2, 4)
        pillow(c, circle_mask(16, 16, 9.4), 2, 3.0)
        ring = circle_mask(16, 16, 10.4, 9.4)
        for y in range(N):
            for x in range(N):
                if ring[y, x]: c.force[(x, y)] = RAMPS['g'][1]
        star = []
        for i in range(10):
            a = -math.pi / 2 + i * math.pi / 5; r = 7.2 if i % 2 == 0 else 3.1
            star.append((16 + r * math.cos(a), 16.4 + r * math.sin(a)))
        pillow(c, poly_mask(star), 1, 2)
    elif name == 'plus':
        pts = [(12, 4), (20, 4), (20, 12), (28, 12), (28, 20), (20, 20), (20, 28), (12, 28), (12, 20), (4, 20), (4, 12), (12, 12)]
        pillow(c, poly_mask(pts), 2, 3.4)
    elif name == 'swap':
        a = [(4, 9), (20, 9), (20, 5), (29, 11.5), (20, 18), (20, 14), (4, 14)]
        b = [(29, 20), (13, 20), (13, 16), (4, 22.5), (13, 29), (13, 25), (29, 25)]
        pillow(c, poly_mask(a), 2, 2.8); pillow(c, poly_mask(b), 2, 2.8)
    cc = Canvas(); cc.id, cc.n, cc.force = c.id, c.n, c.force
    return render(cc, ramp, ramp)


if __name__ == '__main__':
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
    os.makedirs(os.path.join(root, 'pieces'), exist_ok=True); os.makedirs(os.path.join(root, 'icons'), exist_ok=True)
    sheet = Image.new('RGBA', (N * 12 + 13 * 4, N * 2 + 3 * 4 + N + 4), (20, 18, 32, 255))
    for i, t in enumerate('pnbrqk'):
        c = draw_piece(t)
        for j, team in enumerate('wb'):
            im = colorize(c, team); im.save(os.path.join(root, 'pieces', f'{team}{t}.png'))
            sheet.paste(im, (4 + i * (N + 4) + j * 6 * (N + 4), 4), im)
    for i, n in enumerate(['lock', 'crown', 'coin', 'plus', 'swap']):
        im = draw_icon(n); im.save(os.path.join(root, 'icons', f'{n}.png'))
        sheet.paste(im, (4 + i * (N + 4), N + 12), im)
    sheet.resize((sheet.width * 5, sheet.height * 5), Image.NEAREST).save('/tmp/preview.png')
    print('ok')
