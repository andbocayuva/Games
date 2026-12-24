"""Pinta um modelo projetando nele as vistas da folha do personagem e assa tudo num único mapa.

O modelo precisa estar medido em pixels da folha reduzida para 1600 px de largura, de frente para -Y.
"""
import math

import bpy  # antes de bmesh
import bmesh
import cv2
import numpy as np
from mathutils import Vector

LARGURA = 1600


def _mascara(img, x0, x1):
    m = np.zeros(img.shape[:2], np.uint8)
    cv2.grabCut(img, m, (x0, 15, x1 - x0, img.shape[0] - 90), np.zeros((1, 65)), np.zeros((1, 65)), 8,
                cv2.GC_INIT_WITH_RECT)
    fg = np.isin(m, (1, 3)).astype(np.uint8) * 255
    return _cheia(cv2.morphologyEx(fg, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (23, 23))))


def _cheia(m):
    cont, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    out = np.zeros_like(m)
    cv2.drawContours(out, [c for c in cont if cv2.contourArea(c) > 400], -1, 255, -1)
    return out


def _mascara_bordas(img, x0, x1):
    """Para o perfil, em que o grabCut se perde: contorno das bordas, preenchido."""
    g = cv2.GaussianBlur(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY), (3, 3), 0)
    b = cv2.Canny(g, 14, 40)
    b[:, :x0] = 0
    b[:, x1:] = 0
    b[img.shape[0] - 85:] = 0
    b = cv2.morphologyEx(b, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))
    return _cheia(cv2.morphologyEx(_cheia(b), cv2.MORPH_OPEN, np.ones((7, 7), np.uint8)))


def _estende(img, mascara):
    """Troca o fundo pela cor do pixel do personagem mais próximo, para a projeção não pegar cinza."""
    dentro = cv2.erode(mascara, np.ones((5, 5), np.uint8))
    _, rotulos = cv2.distanceTransformWithLabels((dentro == 0).astype(np.uint8), cv2.DIST_L2, 5,
                                                 labelType=cv2.DIST_LABEL_PIXEL)
    cores = np.zeros((rotulos.max() + 1, 3), np.uint8)
    cores[rotulos[dentro > 0]] = img[dentro > 0]
    return cores[rotulos]


def _imagem(nome, bgr, pasta):
    caminho = f'{pasta}/{nome}.png'
    cv2.imwrite(caminho, bgr)
    return bpy.data.images.load(caminho)


def preparar_vistas(folha, pasta, faixas):
    img = cv2.imread(folha)
    img = cv2.resize(img, (LARGURA, round(img.shape[0] * LARGURA / img.shape[1])), interpolation=cv2.INTER_AREA)
    vistas = {}
    for nome, (x0, x1) in faixas.items():
        m = (_mascara_bordas if nome == 'lado' else _mascara)(img, x0, x1)
        # leve ganho: a folha já tem sombra e o render soma a dele
        claro = cv2.LUT(_estende(img, m), np.array([min(255, 255 * (i / 255) ** 1.18) for i in range(256)], np.uint8))
        ys, xs = np.nonzero(m[35:110])
        vistas[nome] = {'img': _imagem(f'vista-{nome}', claro, pasta), 'mask': m, 'eixo': (xs.min() + xs.max()) / 2}
    return vistas, img.shape[0]


def juntar(objetos, nome):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objetos:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objetos[0]
    bpy.ops.object.convert(target='MESH')  # aplica os modificadores
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = nome
    return o


def _uvs(o, vistas, altura, escala, cx, chao):
    """Uma camada de UV por vista. O perfil é ajustado linha a linha à silhueta da folha."""
    malha = o.data
    co = np.array([v.co for v in malha.vertices])
    py = chao - co[:, 2] / escala
    faixa = np.clip((py / 8).astype(int), 0, 127)

    mn, mx = np.full(128, np.nan), np.full(128, np.nan)
    esq, dire = np.full(128, np.nan), np.full(128, np.nan)
    ml = vistas['lado']['mask']
    for i in range(128):
        y = co[faixa == i, 1]
        if len(y):
            mn[i], mx[i] = np.percentile(y, 1), np.percentile(y, 99)
        colunas = np.nonzero(ml[i * 8:(i + 1) * 8])[1]
        if len(colunas):
            esq[i], dire[i] = np.percentile(colunas, 1), np.percentile(colunas, 99)

    def suave(a):
        ok = ~np.isnan(a)
        a = np.interp(np.arange(128), np.arange(128)[ok], a[ok])
        return np.convolve(np.pad(a, 1, 'edge'), np.ones(3) / 3, 'valid')

    mn, mx, esq, dire = map(suave, (mn, mx, esq, dire))
    t = np.clip((co[:, 1] - mn[faixa]) / np.maximum(mx[faixa] - mn[faixa], 1e-4), 0, 1)
    pxs = {
        'frente': cx + co[:, 0] / escala,
        'costas': vistas['costas']['eixo'] - co[:, 0] / escala,
        'lado': esq[faixa] + t * (dire[faixa] - esq[faixa]),
    }
    indices = np.array([l.vertex_index for l in malha.loops])
    for nome, px in pxs.items():
        camada = malha.uv_layers.new(name=nome)
        uv = np.stack([px / LARGURA, 1 - py / altura], axis=1)[indices]
        camada.data.foreach_set('uv', uv.astype(np.float32).ravel())


def _material_mistura(vistas, limite_braco):
    m = bpy.data.materials.new('projecao')
    m.use_nodes = True
    nos, liga = m.node_tree.nodes, m.node_tree.links
    nos.clear()

    def no(tipo, **props):
        n = nos.new(tipo)
        for k, v in props.items():
            setattr(n, k, v)
        return n

    def conta(op, a, b=None):
        n = no('ShaderNodeMath', operation=op)
        for i, v in enumerate((a, b)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                liga.new(v, n.inputs[i])
        return n.outputs[0]

    geo = no('ShaderNodeNewGeometry')
    normal = no('ShaderNodeSeparateXYZ')
    liga.new(geo.outputs['True Normal'], normal.inputs[0])
    pos = no('ShaderNodeSeparateXYZ')
    liga.new(geo.outputs['Position'], pos.inputs[0])
    frente = conta('POWER', conta('MAXIMUM', conta('MULTIPLY', normal.outputs['Y'], -1), 0), 3)
    costas = conta('POWER', conta('MAXIMUM', normal.outputs['Y'], 0), 3)
    # nos braços o perfil da folha mostra o tronco, então só valem frente e costas
    tronco = conta('LESS_THAN', conta('ABSOLUTE', pos.outputs['X']), limite_braco)
    lado = conta('MULTIPLY', conta('POWER', conta('ABSOLUTE', normal.outputs['X']), 3), tronco)

    soma = None
    peso_total = conta('ADD', conta('ADD', frente, costas), conta('ADD', lado, 0.002))
    for nome, peso in (('frente', conta('ADD', frente, 0.002)), ('costas', costas), ('lado', lado)):
        uv = no('ShaderNodeUVMap', uv_map=nome)
        tex = no('ShaderNodeTexImage', image=vistas[nome]['img'], extension='EXTEND')
        liga.new(uv.outputs[0], tex.inputs[0])
        parte = no('ShaderNodeVectorMath', operation='SCALE')
        liga.new(tex.outputs[0], parte.inputs[0])
        liga.new(conta('DIVIDE', peso, peso_total), parte.inputs['Scale'])
        if soma is None:
            soma = parte.outputs[0]
        else:
            s = no('ShaderNodeVectorMath', operation='ADD')
            liga.new(soma, s.inputs[0])
            liga.new(parte.outputs[0], s.inputs[1])
            soma = s.outputs[0]
    luz = no('ShaderNodeEmission')
    liga.new(soma, luz.inputs[0])
    liga.new(luz.outputs[0], no('ShaderNodeOutputMaterial').inputs[0])
    return m


def _material_final(nome, mapa):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    nos, liga = m.node_tree.nodes, m.node_tree.links
    b = nos['Principled BSDF']
    tex = nos.new('ShaderNodeTexImage')
    tex.image = mapa
    liga.new(tex.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.6
    b.inputs['Metallic'].default_value = 0.2
    # as costuras e placas desenhadas viram relevo
    relevo = nos.new('ShaderNodeBump')
    relevo.inputs['Strength'].default_value = 0.6
    relevo.inputs['Distance'].default_value = 0.012
    liga.new(tex.outputs['Color'], relevo.inputs['Height'])
    liga.new(relevo.outputs['Normal'], b.inputs['Normal'])
    return m


def pintar(objetos, folha, pasta, escala, cx, chao, faixas, limite_braco, tamanho=4096):
    vistas, altura = preparar_vistas(folha, pasta, faixas)
    o = juntar(objetos, 'traje')
    malha = o.data
    for camada in list(malha.uv_layers):
        malha.uv_layers.remove(camada)
    _uvs(o, vistas, altura, escala, cx, chao)

    atlas = malha.uv_layers.new(name='atlas')
    malha.uv_layers.active = atlas
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.002)
    bpy.ops.object.mode_set(mode='OBJECT')

    mistura = _material_mistura(vistas, limite_braco)
    malha.materials.clear()
    malha.materials.append(mistura)
    for p in malha.polygons:
        p.material_index = 0
    mapa = bpy.data.images.new('traje-cor', tamanho, tamanho, alpha=False)
    alvo = mistura.node_tree.nodes.new('ShaderNodeTexImage')
    alvo.image = mapa
    mistura.node_tree.nodes.active = alvo
    cena = bpy.context.scene
    cena.render.engine = 'CYCLES'
    cena.cycles.samples = 4
    bpy.ops.object.bake(type='EMIT', margin=8)
    mapa.filepath_raw = f'{pasta}/traje-cor.jpg'
    mapa.file_format = 'JPEG'
    mapa.save()

    malha.materials[0] = _material_final('traje pintado', mapa)
    for nome in ('frente', 'costas', 'lado'):
        malha.uv_layers.remove(malha.uv_layers[nome])
    return o
