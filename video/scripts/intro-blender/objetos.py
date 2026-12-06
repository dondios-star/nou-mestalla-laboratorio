"""Intro · letras «19» / «AÑOS» en hormigón y lápiz (Blender 4 vía puente Blender MCP).
Salida: video/public/assets/intro/3d/letras.glb y lapiz.glb
Letras con la tipografía Anton (OFL), extruidas y biseladas; origen en la base, centradas en X.
Lápiz de 1 m a lo largo de +Y con la punta en el origen (se escala en Three.js).
"""
import bpy, bmesh, math, mathutils

OUT = '/home/user/nou-mestalla-laboratorio/video/public/assets/intro/3d'
FONT = '/tmp/claude-0/s/864357552207/scratchpad/blender/Anton.ttf'

def clean():
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()

def mat(name, rgb, rough=0.85, metal=0.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*[pow(v / 255, 2.2) for v in rgb], 1)
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    return m

def text_obj(name, body, size, depth, material):
    cu = bpy.data.curves.new(name, 'FONT'); cu.body = body
    cu.font = bpy.data.fonts.load(FONT, check_existing=True)
    cu.size = size; cu.extrude = depth / 2; cu.bevel_depth = size * 0.012; cu.bevel_resolution = 2
    cu.align_x = 'CENTER'; cu.align_y = 'BOTTOM'; cu.space_character = 1.04
    ob = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(ob)
    ob.data.materials.append(material)
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.object.convert(target='MESH'); ob.select_set(False)
    ob.rotation_euler = (math.radians(90), 0, 0)          # de pie, mirando a -Y
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.object.transform_apply(rotation=True); ob.select_set(False)
    # base en z = 0
    zmin = min(v.co.z for v in ob.data.vertices)
    for v in ob.data.vertices: v.co.z -= zmin
    return ob

# ------------------------------------------------------------------ letras
clean()
horm = mat('hormigon_letra', (205, 199, 188), 0.92)
text_obj('N19', '19', 44.0, 10.0, horm)
text_obj('ANOS', 'AÑOS', 15.0, 6.0, horm)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=f'{OUT}/letras.glb', export_format='GLB', use_selection=True, export_apply=True)
dims = {o.name: [round(x, 2) for x in o.dimensions] for o in bpy.data.objects}

# ------------------------------------------------------------------ lápiz
clean()
madera = mat('madera', (226, 190, 140), 0.7); pintura = mat('pintura', (75, 25, 49), 0.45)
mina = mat('mina', (40, 40, 44), 0.35, 0.3); metal = mat('virola', (200, 170, 90), 0.3, 1.0); goma = mat('goma', (232, 118, 45), 0.8)
def cone(r1, r2, h, z, m, seg=6, name='p'):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r1, radius2=r2, depth=h,
                          matrix=mathutils.Matrix.Translation((0, 0, z + h / 2)))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); ob.data.materials.append(m)
    return ob
R = 0.042
cone(0.0, 0.006, 0.02, 0.0, mina, 12, 'punta')            # punta de grafito
cone(0.006, R * 0.98, 0.11, 0.02, madera, 18, 'madera')    # cono de madera tallada
cone(R, R, 0.72, 0.13, pintura, 6, 'cuerpo')               # cuerpo hexagonal burdeos
cone(R * 1.03, R * 1.03, 0.07, 0.85, metal, 24, 'virola')
cone(R * 0.97, R * 0.97, 0.08, 0.92, goma, 24, 'goma')
for o in bpy.data.objects:                                  # eje +Z -> +Y (glTF lo pasa a Y arriba)
    o.select_set(True)
bpy.ops.export_scene.gltf(filepath=f'{OUT}/lapiz.glb', export_format='GLB', use_selection=True, export_apply=True)
print('OBJETOS_OK', dims)
