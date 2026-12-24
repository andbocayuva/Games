"""Bat (InSpace) gerado por código no Blender.

Uso: python bat.py <pasta_de_saida> [--folha 03-vestimentas.png] [--rapido]
Precisa de bpy; com --folha, também de opencv-python-headless e numpy.
Medidas tiradas em pixels da vista frontal da folha 03-vestimentas reduzida para 1600 px.
+X é a esquerda anatômica (braço de nanorrobôs); -Y é a frente.
"""
import math
import os
import random
import sys

import bpy  # precisa vir antes: registra bmesh e mathutils
import bmesh
from mathutils import Vector, noise

ESCALA = 1.86 / 947  # metros por pixel: 947 px do topo do capacete à sola
CX, CHAO = 240, 975


def X(px):
    return (px - CX) * ESCALA


def Z(py):
    return (CHAO - py) * ESCALA


def M(px):
    return px * ESCALA


bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene


# ---------- materiais ----------
def material(nome, cor, rugoso=0.5, metal=0.0, brilho=None, forca=0.0, relevo=0.0, escala=60.0):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    nos, liga = m.node_tree.nodes, m.node_tree.links
    b = nos['Principled BSDF']
    b.inputs['Base Color'].default_value = (*cor, 1)
    b.inputs['Roughness'].default_value = rugoso
    b.inputs['Metallic'].default_value = metal
    if brilho:
        b.inputs['Emission Color'].default_value = (*brilho, 1)
        b.inputs['Emission Strength'].default_value = forca
    if relevo:
        ruido = nos.new('ShaderNodeTexNoise')
        ruido.inputs['Scale'].default_value = escala
        ruido.inputs['Detail'].default_value = 6
        coord = nos.new('ShaderNodeTexCoord')
        bump = nos.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = relevo
        bump.inputs['Distance'].default_value = 0.004
        liga.new(coord.outputs['Object'], ruido.inputs['Vector'])
        liga.new(ruido.outputs['Fac'], bump.inputs['Height'])
        liga.new(bump.outputs['Normal'], b.inputs['Normal'])
    return m


PLACA = material('placa grafite', (0.055, 0.058, 0.064), 0.42, 0.75, relevo=0.25, escala=55)
PLACA2 = material('placa escura', (0.03, 0.032, 0.036), 0.5, 0.6, relevo=0.06, escala=120)
TECIDO = material('tecido tecnico', (0.012, 0.012, 0.014), 0.85, relevo=0.6, escala=260)
COURO = material('faixa ferrugem', (0.19, 0.062, 0.018), 0.65, relevo=0.7, escala=90)
FIVELA = material('metal fivela', (0.22, 0.22, 0.23), 0.3, 1.0)
VISOR = material('visor ambar', (1.0, 0.45, 0.06), 0.2, brilho=(1.0, 0.42, 0.04), forca=3.5)
NANO = material('nanorrobos', (0.035, 0.042, 0.05), 0.34, 0.85, relevo=0.35, escala=420)
ENERGIA = material('linhas de energia', (0.05, 0.3, 0.4), 0.3, brilho=(0.1, 0.6, 0.9), forca=0.9)


# ---------- construtores ----------
def objeto(nome, bm, mat, suave=True, bisel=0.0, espessura=0.0):
    malha = bpy.data.meshes.new(nome)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(malha)
    bm.free()
    o = bpy.data.objects.new(nome, malha)
    cena.collection.objects.link(o)
    malha.materials.append(mat)
    for p in malha.polygons:
        p.use_smooth = suave
    if espessura:
        s = o.modifiers.new('solido', 'SOLIDIFY')
        s.thickness = espessura
        s.offset = 0
    if bisel:
        b = o.modifiers.new('bisel', 'BEVEL')
        b.width = bisel
        b.segments = 2
        b.limit_method = 'ANGLE'
        b.angle_limit = math.radians(35)
    return o


def loft(nome, secoes, mat, n=40, quadrado=2.4, tampa=True, **kw):
    """Tubo por seções (centro, meia_largura, meia_profundidade), perpendiculares ao eixo."""
    bm = bmesh.new()
    aneis = []
    for i, (c, a, b) in enumerate(secoes):
        antes = Vector(secoes[max(i - 1, 0)][0])
        depois = Vector(secoes[min(i + 1, len(secoes) - 1)][0])
        eixo = (depois - antes).normalized()
        if eixo.z < 0:
            eixo = -eixo
        u = Vector((1, 0, 0))
        u = (u - eixo * u.dot(eixo)).normalized()
        v = eixo.cross(u)
        anel = []
        for k in range(n):
            t = 2 * math.pi * k / n
            cs, sn = math.cos(t), math.sin(t)
            e = 2 / quadrado
            p = Vector(c) + u * (a * math.copysign(abs(cs) ** e, cs)) + v * (b * math.copysign(abs(sn) ** e, sn))
            anel.append(bm.verts.new(p))
        aneis.append(anel)
    for r0, r1 in zip(aneis, aneis[1:]):
        for k in range(n):
            bm.faces.new((r0[k], r0[(k + 1) % n], r1[(k + 1) % n], r1[k]))
    if tampa:
        bm.faces.new(aneis[0])
        bm.faces.new(aneis[-1])
    return objeto(nome, bm, mat, **kw)


def perfil(lista):
    """lista de (py, meia_largura_px, meia_prof_px, y_px) → função py → (a, b, cy) em metros."""
    def f(py):
        if py <= lista[0][0]:
            r = lista[0]
        elif py >= lista[-1][0]:
            r = lista[-1]
        else:
            for p, q in zip(lista, lista[1:]):
                if p[0] <= py <= q[0]:
                    t = (py - p[0]) / (q[0] - p[0])
                    r = [p[i] + (q[i] - p[i]) * t for i in range(4)]
                    break
        return M(r[1]), M(r[2]), M(r[3])
    return f


TORSO = [(160, 40, 34, 2), (182, 66, 40, 3), (200, 90, 50, 2), (245, 88, 62, -2), (290, 76, 56, 0),
         (345, 64, 46, 3), (395, 62, 44, 4), (440, 74, 52, 6), (480, 70, 50, 6), (505, 40, 36, 6)]
torso_f = perfil(TORSO)


def placa(nome, pontos, centro_x, raio, mat=PLACA, lado=-1, folga=0.012, espessura=0.016, bisel=0.005, cortes=5):
    """Placa que acompanha o corpo: contorno em pixels, projetado numa superfície elíptica.

    centro_x(py) em pixels e raio(py) -> (a, b, cy) descrevem o volume coberto. lado -1 = frente, 1 = costas.
    """
    bm = bmesh.new()
    vs = [bm.verts.new((X(px), 0, Z(py))) for px, py in pontos]
    bm.faces.new(vs)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    for _ in range(cortes):
        longas = [e for e in bm.edges if e.calc_length() > 0.022]
        if not longas:
            break
        bmesh.ops.subdivide_edges(bm, edges=longas, cuts=1)
        bmesh.ops.triangulate(bm, faces=bm.faces)
    for v in bm.verts:
        py = CHAO - v.co.z / ESCALA
        a, b, cy = raio(py)
        a, b = a + folga, b + folga
        dx = v.co.x - X(centro_x(py))
        q = max(0.0, 1 - min(1.0, abs(dx) / a) ** 2.4)
        v.co.y = cy + lado * max(b * q ** (1 / 2.4), b * 0.28)
    return objeto(nome, bm, mat, suave=False, espessura=espessura, bisel=bisel)


def meio(_):
    return CX


def espelha(pontos):
    return [(2 * CX - x, y) for x, y in pontos]


def caixa(nome, centro, tam, mat, bisel=0.008, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * tam[0], v.co.y * tam[1], v.co.z * tam[2]))
    o = objeto(nome, bm, mat, suave=False, bisel=bisel)
    o.location = centro
    o.rotation_euler = rot
    return o


def linha(nome, pontos, raio, mat):
    c = bpy.data.curves.new(nome, 'CURVE')
    c.dimensions = '3D'
    c.bevel_depth = raio
    c.bevel_resolution = 3
    s = c.splines.new('POLY')
    s.points.add(len(pontos) - 1)
    for p, q in zip(s.points, pontos):
        p.co = (*q, 1)
    o = bpy.data.objects.new(nome, c)
    o.data.materials.append(mat)
    cena.collection.objects.link(o)
    return o


def rotulo(py):
    a, b, cy = torso_f(py)
    return (Vector((X(CX), cy, Z(py))), a, b)


# ---------- tronco e pescoço ----------
loft('tronco', [rotulo(p) for p in (505, 480, 440, 395, 345, 290, 245, 200, 182, 160)], TECIDO)
loft('gola', [((0, M(2), Z(188)), M(50), M(44)), ((0, M(3), Z(150)), M(36), M(36)), ((0, M(2), Z(128)), M(33), M(33))], TECIDO)

# ---------- capacete ----------
CAP = [(158, 24, 28, -2), (148, 34, 40, -4), (125, 42, 48, -3), (100, 45, 51, 0), (75, 45, 52, 2),
       (52, 39, 46, 3), (38, 29, 34, 3), (30, 15, 18, 3)]
loft('capacete', [((0, M(cy), Z(p)), M(a), M(b)) for p, a, b, cy in CAP], PLACA, n=56, quadrado=2.15)
cap_f = perfil(sorted(CAP))
placa('visor', [(203, 83), (222, 87), (258, 87), (277, 83), (276, 93), (256, 98), (224, 98), (204, 93)], meio, cap_f,
      VISOR, folga=0.004, espessura=0.008, bisel=0.001)
placa('sobrevisor', [(197, 74), (240, 79), (283, 74), (281, 83), (258, 86), (222, 86), (199, 83)], meio, cap_f,
      PLACA2, folga=0.006, espessura=0.012)
placa('mascara', [(212, 108), (240, 103), (268, 108), (262, 147), (250, 156), (230, 156), (218, 147)], meio, cap_f,
      PLACA2, folga=0.006, espessura=0.016)
for i in range(5):
    for j in range(3):
        a, b, cy = cap_f(132 + j * 7)
        caixa('respiro', (X(228 + i * 6), cy - b - 0.02, Z(132 + j * 7)), (0.007, 0.006, 0.008), TECIDO, 0.001)
for s in (-1, 1):
    for r, esp, mat in ((24, 14, PLACA2), (13, 22, PLACA)):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=28, radius1=M(r), radius2=M(r * 0.86), depth=M(esp))
        o = objeto('audio', bm, mat, suave=False, bisel=0.004)
        o.location = (s * M(45), M(6), Z(100))
        o.rotation_euler = (0, s * math.pi / 2, 0)

# ---------- peito, abdômen e costas ----------
peito = [(178, 200), (214, 190), (237, 212), (237, 262), (205, 272), (170, 254), (166, 222)]
placa('peito D', peito, meio, torso_f, folga=0.014, espessura=0.02)
placa('peito E', espelha(peito), meio, torso_f, folga=0.014, espessura=0.02)
placa('clavicula', [(205, 182), (240, 196), (275, 182), (270, 192), (240, 210), (210, 192)], meio, torso_f, PLACA2, folga=0.02)
for i, (py, w) in enumerate([(272, 56), (298, 50), (323, 45), (347, 41), (370, 37)]):
    placa(f'abdomen {i}', [(240 - w, py - 4), (240 - w * 0.45, py + 4), (240 + w * 0.45, py + 4), (240 + w, py - 4),
                           (240 + w * 0.8, py + 16), (240 + w * 0.4, py + 24), (240 - w * 0.4, py + 24), (240 - w * 0.8, py + 16)],
          meio, torso_f, PLACA if i % 2 == 0 else PLACA2, folga=0.012 - i * 0.0005)
for s in (-1, 1):
    placa('costela', [(240 + s * 82, 262), (240 + s * 62, 278), (240 + s * 48, 345), (240 + s * 60, 385), (240 + s * 66, 320)],
          meio, torso_f, PLACA2, folga=0.008)
    placa('omoplata', [(240 + s * 22, 196), (240 + s * 80, 204), (240 + s * 74, 268), (240 + s * 30, 282), (240 + s * 20, 240)],
          meio, torso_f, PLACA, lado=1, folga=0.014)
for linha_n, py in enumerate(range(212, 392, 27)):
    for col in ((0,) if linha_n % 2 else (-13, 13)):
        cx = 240 + col
        placa('hexagono', [(cx - 7, py), (cx + 7, py), (cx + 13, py + 12), (cx + 7, py + 24), (cx - 7, py + 24), (cx - 13, py + 12)],
              meio, torso_f, PLACA2, lado=1, folga=0.018 if py < 300 else 0.01, espessura=0.012)

# ---------- faixa ferrugem: ombro direito → quadril esquerdo, frente e costas ----------
FAIXA = [(160, 178), (184, 184), (318, 298), (326, 334), (300, 320), (158, 202)]
placa('faixa frente', FAIXA, meio, torso_f, COURO, folga=0.036, espessura=0.009, bisel=0.002, cortes=7)
placa('faixa costas', FAIXA, meio, torso_f, COURO, lado=1, folga=0.034, espessura=0.009, bisel=0.002, cortes=7)
for px, py in ((188, 204), (300, 299)):
    a, b, cy = torso_f(py)
    y = cy - (b + 0.036) * max(0, 1 - (abs(X(px)) / (a + 0.036)) ** 2.4) ** (1 / 2.4) - 0.01
    for dx, dz, w, h in ((-13, 0, 4, 34), (13, 0, 4, 34), (0, 15, 30, 4), (0, -15, 30, 4)):
        c = Vector((M(dx), 0, M(dz)))
        ang = math.radians(40)
        caixa('fivela', (X(px) + c.x * math.cos(ang) + c.z * math.sin(ang), y, Z(py) - c.x * math.sin(ang) + c.z * math.cos(ang)),
              (M(w), 0.012, M(h)), FIVELA, 0.002, (0, ang, 0))

# ---------- cinto e bolsas ----------
loft('cinto', [((0, M(5), Z(p)), torso_f(p)[0] + 0.016, torso_f(p)[1] + 0.016) for p in (428, 398)], PLACA2, tampa=False,
     suave=True, espessura=0.012, bisel=0.003)
caixa('fecho', (0, M(5) - torso_f(413)[1] - 0.03, Z(413)), (M(46), 0.022, M(22)), FIVELA)
caixa('fecho miolo', (0, M(5) - torso_f(413)[1] - 0.044, Z(413)), (M(26), 0.01, M(12)), PLACA2)
for px, larg in ((158, 34), (193, 28), (287, 28), (322, 34), (182, 30), (298, 30)):
    costas = px in (182, 298)
    a, b, cy = torso_f(425)
    q = max(0.08, 1 - (abs(X(px)) / (a + 0.016)) ** 2.4) ** (1 / 2.4)
    y = cy + (1 if costas else -1) * ((b + 0.016) * q + 0.026)
    giro = math.atan2(X(px), a) * (-0.75 if costas else 0.75)
    caixa('bolsa', (X(px), y, Z(426)), (M(larg), 0.052, M(56)), TECIDO, 0.012, (0, 0, giro))
    caixa('tampa da bolsa', (X(px), y, Z(405)), (M(larg + 4), 0.062, M(18)), PLACA2, 0.008, (0, 0, giro))
    caixa('presilha', (X(px), y + (0.033 if costas else -0.033), Z(418)), (M(7), 0.008, M(22)), FIVELA, 0.001, (0, 0, giro))


# ---------- pernas ----------
def perna(s):
    cx_py = perfil([(455, 36, 0, 0), (505, 44, 0, 0), (690, 62, 0, 0), (900, 78, 0, 0), (975, 82, 0, 0)])

    def centro(py):
        return CX + s * cx_py(py)[0] / ESCALA

    raio = perfil([(455, 36, 46, 6), (505, 40, 46, 4), (590, 34, 40, 2), (665, 25, 29, 4), (700, 25, 30, 6),
                   (760, 29, 35, 12), (840, 22, 25, 12), (905, 18, 21, 10), (935, 19, 22, 10)])

    def sec(py):
        a, b, cy = raio(py)
        return ((X(centro(py)), cy, Z(py)), a, b)

    bruto = raio

    def raio(py):
        a, b, cy = bruto(py)
        return a * 1.16, b * 1.1, cy

    loft('perna', [sec(p) for p in (935, 905, 840, 760, 700, 665, 590, 505, 455)], TECIDO)

    def c(dx, py):
        return (centro(py) + s * dx, py)

    placa('coxa', [c(-6, 478), c(30, 470), c(44, 510), c(38, 608), c(16, 645), c(-4, 620), c(-12, 540)], centro, raio,
          folga=0.016, espessura=0.022)
    placa('coxa detalhe', [c(6, 505), c(28, 500), c(30, 590), c(14, 610), c(4, 590)], centro, raio, PLACA2, folga=0.028, espessura=0.01)
    placa('coxa costas', [c(0, 500), c(36, 500), c(30, 610), c(4, 620)], centro, raio, PLACA2, lado=1, folga=0.012)
    for py in (545, 612):
        loft('cinta coxa', [sec_folga(sec, p, 0.011) for p in (py + 11, py - 11)], PLACA2, tampa=False, espessura=0.008)
    placa('joelho', [c(-20, 662), c(0, 648), c(20, 662), c(17, 700), c(0, 722), c(-17, 700)], centro, raio,
          folga=0.03, espessura=0.03, bisel=0.01)
    placa('canela', [c(-24, 728), c(0, 716), c(26, 730), c(22, 830), c(14, 896), c(-12, 896), c(-18, 830)], centro, raio,
          folga=0.017, espessura=0.022)
    placa('crista canela', [c(-6, 738), c(6, 738), c(8, 850), c(0, 880), c(-8, 850)], centro, raio, PLACA2, folga=0.032, espessura=0.01)
    placa('panturrilha', [c(-18, 740), c(20, 740), c(14, 850), c(-12, 850)], centro, raio, PLACA2, lado=1, folga=0.012)

    # bota: cano, peito do pé, bico e sola
    x = X(centro(945))
    loft('cano', [((x, M(10), Z(948)), M(29), M(33)), ((x, M(10), Z(915)), M(25), M(29)), ((x, M(10), Z(885)), M(24), M(28))],
         PLACA2, quadrado=2.6, bisel=0.004)
    loft('pe', [((x + s * M(2), M(-6), Z(968)), M(30), M(66)), ((x + s * M(2), M(-8), Z(948)), M(30), M(62)),
                ((x, M(2), Z(930)), M(24), M(40))], PLACA2, quadrado=3, bisel=0.006)
    loft('sola', [((x + s * M(2), M(-7), Z(975)), M(33), M(70)), ((x + s * M(2), M(-7), Z(962)), M(33), M(70))],
         TECIDO, quadrado=3.2, bisel=0.008)
    for py, prof in ((928, 36), (897, 32)):
        caixa('tira bota', (x, M(10) - M(prof), Z(py)), (M(44), 0.02, M(16)), PLACA, 0.005)


def sec_folga(sec, py, folga):
    c, a, b = sec(py)
    return (c, a + folga, b + folga)


perna(-1)
perna(1)


# ---------- braços ----------
def braco(s, mat):
    pts = [(188, 208, 24), (140, 228, 31), (116, 285, 27), (97, 352, 21), (90, 385, 25), (84, 440, 17), (80, 478, 13)]
    secoes = [((X(CX + s * (CX - px)), M(6 if py < 360 else 6 - (py - 360) * 0.12), Z(py)), M(r), M(r * 1.04))
              for px, py, r in pts]
    loft('braco', secoes[::-1], mat, quadrado=2.1)
    punho = Vector(secoes[-1][0])
    # palma e cinco dedos (polegar para a frente)
    palma = punho + Vector((s * M(3), -0.004, -M(24)))
    loft('palma', [(punho, M(13), M(16)), (palma, M(13), M(25)), (palma - Vector((0, 0, M(22))), M(10), M(24))], mat, n=20,
         quadrado=2.8, bisel=0.003)
    for i, comp in enumerate((30, 36, 34, 27)):
        base = palma + Vector((0, M(-18 + i * 12), -M(20)))
        meio_d = base + Vector((s * M(1), 0, -M(comp * 0.55)))
        ponta = meio_d + Vector((-s * M(4), 0, -M(comp * 0.45)))
        loft('dedo', [(ponta, M(4.2), M(4.6)), (meio_d, M(5.2), M(5.4)), (base, M(6), M(6))], mat, n=12, quadrado=2.2)
    raiz = punho + Vector((0, -M(20), -M(12)))
    loft('polegar', [(raiz + Vector((-s * M(3), -M(8), -M(30))), M(5), M(5)), (raiz + Vector((0, -M(8), -M(14))), M(6.4), M(6.4)),
                     (raiz, M(8), M(8))], mat, n=12, quadrado=2.2)
    return secoes


direito = braco(-1, TECIDO)
braco(1, NANO)


def raio_braco(lista):
    return perfil(lista)


ante = raio_braco([(330, 25, 26, 5), (385, 30, 31, 2), (440, 22, 23, -4), (478, 17, 18, -8)])


def centro_braco(py):
    return perfil([(330, 103, 0, 0), (385, 90, 0, 0), (440, 84, 0, 0), (480, 80, 0, 0)])(py)[0] / ESCALA


placa('antebraco D', [(82, 338), (112, 348), (108, 420), (94, 470), (72, 466), (56, 392)], centro_braco, ante, folga=0.012, espessura=0.022)
placa('antebraco D crista', [(66, 385), (88, 368), (98, 420), (86, 452), (74, 440)], centro_braco, ante, PLACA2, folga=0.028, espessura=0.01)
placa('antebraco D costas', [(74, 370), (106, 372), (94, 460), (74, 456)], centro_braco, ante, PLACA2, lado=1, folga=0.012)
for i in range(4):
    caixa('no da luva', (X(70 + i), M(-22 + i * 12), Z(515)), (0.016, 0.018, 0.018), PLACA, 0.005)


def ombreira(nome, niveis, mat, s=-1):
    """Placas facetadas sobrepostas: cada nível é (px, py, meia_larg, meia_prof, altura, inclinação)."""
    # poucos planos grandes, como na folha: cumeeira reta, faces chanfradas e borda inferior em bico
    forma = [(-0.55, -0.7, 0.75), (-0.55, 0.7, 0.75), (0.35, -0.6, 0.8), (0.35, 0.6, 0.8), (0.95, -0.5, 0.25),
             (0.95, 0.5, 0.25), (1.0, 0.0, -0.25), (-0.95, -0.85, 0.05), (-0.95, 0.85, 0.05), (0.55, -1.0, -0.2),
             (0.55, 1.0, -0.2), (-0.6, -0.8, -0.35), (-0.6, 0.8, -0.35)]
    for i, (px, py, a, b, h, inc) in enumerate(niveis):
        bm = bmesh.new()
        for x, y, z in forma:
            bm.verts.new((s * x * M(a), y * M(b), z * M(h)))
        casco = bmesh.ops.convex_hull(bm, input=bm.verts[:])
        bmesh.ops.delete(bm, geom=[g for g in casco['geom_interior'] if isinstance(g, bmesh.types.BMVert)], context='VERTS')
        bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(4), verts=bm.verts[:], edges=bm.edges[:])
        o = objeto(f'{nome} {i}', bm, mat if i % 2 == 0 else PLACA2, suave=False, bisel=0.006)
        o.location = (X(px), M(6), Z(py))
        o.rotation_euler = (0, s * math.radians(inc), 0)


# ombreira maior: somente na direita anatômica
ombreira('ombreira D', [(122, 224, 60, 66, 76, 34), (107, 252, 50, 60, 46, 52), (102, 280, 42, 52, 36, 66)], PLACA)
placa('crista ombreira', [(92, 180), (130, 142), (168, 176), (150, 200), (112, 214)],
      lambda py: 130, perfil([(140, 30, 40, 6), (220, 55, 66, 6)]), folga=0.004, espessura=0.02)

# braço esquerdo: trilhas de energia sobre a superfície contínua
random.seed(7)
pts_e = [(2 * CX - px, py, r) for px, py, r in [(140, 228, 31), (116, 285, 27), (97, 352, 21), (90, 385, 25), (84, 440, 17), (80, 478, 13)]]
for trilha, ang0 in enumerate((-2.25, -1.55, -0.6)):
    caminho = []
    for i, (px, py, r) in enumerate(pts_e):
        ang = ang0 + random.uniform(-0.3, 0.3)
        y0 = 6 if py < 360 else 6 - (py - 360) * 0.12
        p = Vector((X(px) + math.cos(ang) * (M(r) + 0.0012), M(y0) + math.sin(ang) * (M(r * 1.04) + 0.0012), Z(py)))
        caminho.append(p)
        if i % 2 == trilha % 2:
            bm = bmesh.new()
            bmesh.ops.create_icosphere(bm, subdivisions=2, radius=0.0045)
            objeto('no de energia', bm, ENERGIA).location = p
    linha(f'trilha {trilha}', caminho, 0.0011, ENERGIA)
# borda reforçada da cava esquerda
loft('cava', [((X(318), M(5), Z(188)), M(20), M(36)), ((X(340), M(5), Z(222)), M(20), M(40))], PLACA2, tampa=False,
     espessura=0.01)


# ---------- estúdio e saídas ----------
def luz(nome, pos, energia, cor, tam=1.5):
    l = bpy.data.lights.new(nome, 'AREA')
    l.energy, l.color, l.size = energia, cor, tam
    o = bpy.data.objects.new(nome, l)
    cena.collection.objects.link(o)
    o.location = pos
    o.rotation_euler = (Vector((0, 0, 1.0)) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()


def dobras():
    """Amassados no tecido: mais fortes onde o corpo dobra."""
    random.seed(11)
    for o in list(cena.collection.objects):
        if o.type != 'MESH' or not o.data.materials or o.data.materials[0] != TECIDO or o.name.startswith(('dedo', 'polegar', 'palma', 'sola')):
            continue
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=2, use_grid_fill=True, smooth=0.6)
        bm.normal_update()
        for v in bm.verts:
            z = v.co.z
            junta = max(math.exp(-((z - Z(py)) / 0.06) ** 2) for py in (330, 430, 500, 690, 900))
            p = v.co
            onda = noise.noise(Vector((p.x * 22, p.y * 22, p.z * 48))) + 0.5 * noise.noise(p * 70)
            v.co += v.normal * onda * (0.0025 + 0.0065 * junta)
        bm.to_mesh(o.data)
        bm.free()


def main():
    saida = sys.argv[1]
    rapido = '--rapido' in sys.argv
    dobras()
    if '--folha' in sys.argv:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        from pintar import pintar
        fora = (VISOR, ENERGIA, NANO, COURO, FIVELA)
        alvos = [o for o in cena.collection.objects if o.type == 'MESH' and o.data.materials[0] not in fora and not o.name.startswith('ombreira')]
        pintar(alvos, sys.argv[sys.argv.index('--folha') + 1], saida, ESCALA, CX, CHAO,
               {'frente': (30, 420), 'lado': (390, 665), 'costas': (740, 1100)}, M(78), 1024 if rapido else 4096)
    bpy.ops.export_scene.gltf(filepath=f'{saida}/bat.glb', export_format='GLB', export_apply=True,
                              export_image_format='JPEG', export_image_quality=88)

    mundo = bpy.data.worlds.new('cinza')
    mundo.use_nodes = True
    mundo.node_tree.nodes['Background'].inputs['Color'].default_value = (0.075, 0.075, 0.075, 1)
    cena.world = mundo
    luz('principal', (-2.0, -2.6, 2.8), 130, (1, 0.96, 0.92))
    luz('preenchimento', (2.6, -1.8, 1.4), 45, (0.85, 0.9, 1))
    luz('recorte E', (2.2, 2.2, 2.2), 140, (0.8, 0.88, 1), 1)
    luz('recorte D', (-2.4, 2.0, 1.8), 100, (1, 0.9, 0.85), 1)
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = 2.02
    camera = bpy.data.objects.new('cam', cam)
    cena.collection.objects.link(camera)
    cena.camera = camera
    cena.render.engine = 'CYCLES'
    cena.cycles.samples = 16 if rapido else 64
    cena.cycles.use_denoising = True
    cena.render.resolution_x, cena.render.resolution_y = (450, 900) if rapido else (700, 1400)
    # o ângulo gira a câmera em torno do personagem: 0 = frente, 90 = lado esquerdo dele
    for nome, ang in (('frente', 0), ('tresquartos', -35), ('lado', -90), ('costas', 180)):
        a = math.radians(ang)
        camera.location = (math.sin(a) * 4, -math.cos(a) * 4, 0.93)
        camera.rotation_euler = (math.pi / 2, 0, a)
        cena.render.filepath = f'{saida}/bat-{nome}.png'
        bpy.ops.render.render(write_still=True)


main()
