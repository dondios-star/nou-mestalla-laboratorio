"""Nou Mestalla · modelo para la intro (Blender 4, ejecutado a través del puente Blender MCP).

Estado representado: obra 2025-2026 según las fotos aéreas de referencia (cuenco de hormigón con tres
anillos de grada sin butacas, fachada de forjados abierta, torres de escalera cilíndricas, pilares blancos
perimetrales y anillo de compresión de la cubierta, césped sin instalar, dos grúas torre).
Proporciones aproximadas, no medidas: el modelo es una interpretación visual para el vídeo.
Unidades: metros. Z arriba (el exportador glTF convierte a Y arriba).
Salida: video/public/assets/intro/3d/estadio.glb
"""
import bpy, bmesh, math, random, os

OUT = '/home/user/nou-mestalla-laboratorio/video/public/assets/intro/3d'
os.makedirs(OUT, exist_ok=True)

# ------------------------------------------------------------------ escena limpia
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
for c in (bpy.data.meshes, bpy.data.materials, bpy.data.curves):
    for x in list(c): c.remove(x)

def mat(name, rgb, rough=0.9, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*[pow(v / 255, 2.2) for v in rgb], 1)
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    return m
M = dict(
    hormigon=mat('hormigon', (190, 184, 172)), grada=mat('grada', (168, 162, 152)),
    oscuro=mat('interior', (70, 64, 60)), blanco=mat('blanco', (240, 238, 232), 0.6),
    tierra=mat('tierra', (176, 146, 108)), plaza=mat('plaza', (204, 196, 182)),
    grua=mat('grua', (236, 184, 40), 0.5, 0.2), valla=mat('valla', (150, 154, 158), 0.6),
    ciudad=mat('ciudad', (214, 176, 140)), ciudad2=mat('ciudad2', (196, 160, 132)), ciudad3=mat('ciudad3', (222, 206, 186)),
    asfalto=mat('asfalto', (96, 96, 100)), arbol=mat('arbol', (92, 120, 70)),
)

# ------------------------------------------------------------------ geometría base: superelipse
A0, B0, N = 62.0, 44.0, 2.7          # borde interior de la grada (campo + márgenes)
SEG = 192

def ring_pt(i, d, z):
    """Punto i del contorno, desplazado d metros hacia fuera, a la altura z."""
    t = 2 * math.pi * i / SEG
    c, s = math.cos(t), math.sin(t)
    x = (A0 + d) * math.copysign(abs(c) ** (2 / N), c)
    y = (B0 + d) * math.copysign(abs(s) ** (2 / N), s)
    return (x, y, z)

def new_obj(name, bm, material):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    ob.data.materials.append(material)
    for p in ob.data.polygons: p.use_smooth = False
    return ob

def loft(name, profile, material, closed=True):
    """Barre un perfil [(d, z), ...] alrededor del contorno."""
    bm = bmesh.new()
    rows = [[bm.verts.new(ring_pt(i, d, z)) for (d, z) in profile] for i in range(SEG)]
    for i in range(SEG):
        a, b = rows[i], rows[(i + 1) % SEG]
        for k in range(len(profile) - 1):
            bm.faces.new((a[k], b[k], b[k + 1], a[k + 1]))
    return new_obj(name, bm, material)

def steps(d0, d1, z0, z1, tread=0.85):
    n = max(2, int((d1 - d0) / tread)); prof = [(d0, z0 - 1.0), (d0, z0)]
    for k in range(n):
        d = d0 + (d1 - d0) * k / n; z = z0 + (z1 - z0) * (k + 1) / n
        prof += [(d, z), (d + (d1 - d0) / n, z)]
    return prof

# ------------------------------------------------------------------ grada: tres anillos escalonados
loft('grada_baja', steps(0, 26, 1.2, 13.0), M['grada'])
loft('grada_media', steps(29, 44, 17.0, 27.0), M['grada'])
loft('grada_alta', steps(47, 64, 31.0, 47.0), M['grada'])
# parapetos y bandejas entre anillos (vistos como franjas oscuras en las aéreas)
loft('bandeja1', [(26, 13.0), (29, 13.0), (29, 17.0)], M['hormigon'])
loft('bandeja2', [(44, 27.0), (47, 27.0), (47, 31.0)], M['hormigon'])
loft('voladizo1', [(29, 16.0), (26, 13.6)], M['oscuro'])
loft('voladizo2', [(47, 30.0), (44, 27.6)], M['oscuro'])
# coronación y dorso de la grada alta
loft('coronacion', [(64, 47.0), (66, 47.0), (66, 45.0)], M['hormigon'])
loft('dorso', [(66, 45.0), (66, 0.0)], M['oscuro'])
# campo: tierra (aún sin césped)
bm = bmesh.new(); c0 = bm.verts.new((0, 0, 0.2)); rim = [bm.verts.new(ring_pt(i, -0.5, 0.2)) for i in range(SEG)]
for i in range(SEG): bm.faces.new((c0, rim[i], rim[(i + 1) % SEG]))
new_obj('campo', bm, M['tierra'])
loft('foso', [(-0.5, 0.2), (0, 0.2), (0, 0.2), (0, 1.2)], M['hormigon'])

# ------------------------------------------------------------------ fachada: forjados abiertos y pilares
LEVELS = [0.0, 7.0, 14.0, 21.0, 28.0, 35.0, 42.0]
for k, z in enumerate(LEVELS[1:]):
    loft(f'forjado{k}', [(66, z - 0.6), (74, z - 0.6), (74, z), (66, z), (66, z - 0.6)], M['hormigon'])
    loft(f'barandilla{k}', [(74, z), (74, z + 1.1)], M['valla'])
bm = bmesh.new()
for i in range(0, SEG, 3):
    for d in (67.5, 73.0):
        x, y, _ = ring_pt(i, d, 0)
        bmesh.ops.create_cube(bm, size=1.0, matrix=__import__('mathutils').Matrix.LocRotScale((x, y, 21), None, (0.9, 0.9, 42)))
new_obj('pilares_fachada', bm, M['hormigon'])

# torres de escalera: tambores con bandas (como en la foto aérea)
bm = bmesh.new()
import mathutils
for j in range(10):
    i = int(SEG * (j + 0.5) / 10)
    x, y, _ = ring_pt(i, 80, 0)
    for k in range(6):
        z = 3.5 + k * 7.0
        bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=7.2, radius2=7.2, depth=4.6,
                              matrix=mathutils.Matrix.Translation((x, y, z)))
torres = new_obj('torres_bandas', bm, M['blanco'])
bm = bmesh.new()
for j in range(10):
    i = int(SEG * (j + 0.5) / 10)
    x, y, _ = ring_pt(i, 80, 0)
    bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=6.6, radius2=6.6, depth=42,
                          matrix=mathutils.Matrix.Translation((x, y, 21)))
new_obj('torres_nucleo', bm, M['oscuro'])

# cubierta en obra: pilares blancos perimetrales + anillo de compresión
bm = bmesh.new()
NP = 50
for j in range(NP):
    t = SEG * j / NP; i = int(t)
    x0, y0, _ = ring_pt(i, 86, 0); x1, y1, _ = ring_pt(i, 82, 62)
    v = mathutils.Vector((x1 - x0, y1 - y0, 62)); L = v.length
    rot = v.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    m = mathutils.Matrix.Translation(((x0 + x1) / 2, (y0 + y1) / 2, 31)) @ rot
    bmesh.ops.create_cone(bm, cap_ends=True, segments=10, radius1=1.1, radius2=0.8, depth=L, matrix=m)
new_obj('pilares_cubierta', bm, M['blanco'])
loft('anillo', [(80, 60.0), (85, 60.0), (85, 64.5), (80, 64.5), (80, 60.0)], M['blanco'])

# ------------------------------------------------------------------ entorno: plaza, vallado, calles, ciudad
bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=230)
new_obj('plaza', bm, M['plaza'])
loft('vallado', [(96, 0.0), (96, 3.0)], M['valla'])
bm = bmesh.new()
for (cx, cy, sx, sy) in [(0, -150, 900, 26), (0, 150, 900, 18), (-160, 0, 20, 900), (170, 0, 22, 900)]:
    bmesh.ops.create_cube(bm, size=1, matrix=mathutils.Matrix.LocRotScale((cx, cy, 0.05), None, (sx, sy, 0.1)))
new_obj('calles', bm, M['asfalto'])
random.seed(19)
mats = [M['ciudad'], M['ciudad2'], M['ciudad3']]
groups = {0: bmesh.new(), 1: bmesh.new(), 2: bmesh.new()}
for gx in range(-9, 10):
    for gy in range(-9, 10):
        x, y = gx * 58 + random.uniform(-6, 6), gy * 58 + random.uniform(-6, 6)
        if abs(x) < 215 and abs(y) < 185: continue
        if abs(y + 150) < 30 or abs(y - 150) < 26 or abs(x + 160) < 26 or abs(x - 170) < 28: continue
        h = random.choice([18, 21, 24, 27, 30, 33]) + (40 if random.random() < 0.04 else 0)
        sx, sy = random.uniform(34, 46), random.uniform(34, 46)
        bmesh.ops.create_cube(groups[(gx * 7 + gy * 3) % 3], size=1,
                              matrix=mathutils.Matrix.LocRotScale((x, y, h / 2), None, (sx, sy, h)))
for k, bmk in groups.items(): new_obj(f'ciudad{k}', bmk, mats[k])
bm = bmesh.new()
for k in range(70):
    x = -140 + k * 4.2
    for y in (-128, 126):
        bmesh.ops.create_icosphere(bm, subdivisions=1, radius=3.4, matrix=mathutils.Matrix.Translation((x, y, 4.5)))
new_obj('arboles', bm, M['arbol'])

# ------------------------------------------------------------------ grúas torre
def crane(name, x, y, h, jib, rot):
    bm = bmesh.new()
    T = mathutils.Matrix.Translation((x, y, 0)) @ mathutils.Matrix.Rotation(rot, 4, 'Z')
    def bar(p, q, r=0.18):
        p, q = mathutils.Vector(p), mathutils.Vector(q); v = q - p
        m = T @ mathutils.Matrix.Translation((p + q) / 2) @ v.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        bmesh.ops.create_cone(bm, cap_ends=False, segments=5, radius1=r, radius2=r, depth=v.length, matrix=m)
    s = 1.0
    for cx, cy in ((-s, -s), (s, -s), (s, s), (-s, s)): bar((cx, cy, 0), (cx, cy, h), 0.22)
    for k in range(int(h / 3)):
        z0, z1 = k * 3, k * 3 + 3
        bar((-s, -s, z0), (s, -s, z1)); bar((s, s, z0), (-s, s, z1)); bar((s, -s, z0), (s, s, z1)); bar((-s, s, z0), (-s, -s, z1))
    for side in (-1, 1):                    # pluma y contrapluma
        bar((0, side * 0.8, h), (jib, side * 0.8, h), 0.2); bar((-jib * 0.3, side * 0.8, h), (0, side * 0.8, h), 0.2)
    bar((0, 0, h + 1.6), (jib, 0, h), 0.2); bar((0, 0, h + 1.6), (-jib * 0.3, 0, h), 0.2)
    for k in range(int(jib / 3)): bar((k * 3, -0.8, h), (k * 3 + 3, 0.8, h), 0.12)
    bmesh.ops.create_cube(bm, size=1, matrix=T @ mathutils.Matrix.LocRotScale((-jib * 0.26, 0, h - 1.2), None, (4, 3, 2.4)))
    bmesh.ops.create_cube(bm, size=1, matrix=T @ mathutils.Matrix.LocRotScale((0, 0, h + 0.8), None, (2.6, 2.6, 1.6)))
    bar((jib * 0.62, 0, h), (jib * 0.62, 0, h - 22), 0.08)
    bmesh.ops.create_cube(bm, size=1, matrix=T @ mathutils.Matrix.LocRotScale((jib * 0.62, 0, h - 23), None, (1.4, 1.4, 1.4)))
    return new_obj(name, bm, M['grua'])
crane('grua_campo', -38, 18, 78, 52, math.radians(-25))
crane('grua_exterior', 108, -98, 70, 46, math.radians(150))

# ------------------------------------------------------------------ exportar
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=f'{OUT}/estadio.glb', export_format='GLB', use_selection=True,
                          export_apply=True, export_yup=True)
print('ESTADIO_OK', len(bpy.data.objects), sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'))
