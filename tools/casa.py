"""
La casita + el patio, hechos en Blender, con texturas reales. Exporta public/models/casa.glb

Uso (PowerShell, desde la carpeta filtro-web):
    $blender = (Get-ChildItem "C:\\Program Files\\Blender Foundation\\*\\blender.exe").FullName
    & $blender --background --python tools\\casa.py

Abrirla en Blender para verla o retocarla (sin exportar):
    & $blender --python tools\\casa.py -- --no-export

Medidas en METROS. Las coordenadas se escriben como en la web (x, y = arriba, z = frente)
y se convierten a Blender (Z arriba). La pared derecha está en x = 5.5: ahí va el filtro (en código).
Las texturas salen de public/tex (generadas con tools/texturas.py).
"""

import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.normpath(os.path.join(AQUI, ".."))
TEX = os.path.join(RAIZ, "public", "tex")
SALIDA = os.path.join(RAIZ, "public", "models", "casa.glb")
EXPORTAR = "--no-export" not in sys.argv


# ============================================================ utilidades
def b(p):
    """web (x, y, z) -> blender (x, -z, y)"""
    x, y, z = p
    return Vector((x, -z, y))


def srgb(c):
    c = c / 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


_mats = {}


def _bsdf(m):
    try:
        m.use_nodes = True
    except Exception:
        pass
    return m.node_tree.nodes.get("Principled BSDF")


def mat_color(nombre, rgb, rough=0.8, metal=0.0, doble=False):
    if nombre in _mats:
        return _mats[nombre]
    m = bpy.data.materials.new(nombre)
    bs = _bsdf(m)
    bs.inputs["Base Color"].default_value = (*[srgb(v) for v in rgb], 1)
    bs.inputs["Roughness"].default_value = rough
    bs.inputs["Metallic"].default_value = metal
    m.use_backface_culling = not doble
    m["escala"] = 1.0
    _mats[nombre] = m
    return m


def mat_vidrio(nombre="vidrio"):
    if nombre in _mats:
        return _mats[nombre]
    m = mat_color(nombre, (40, 55, 65), rough=0.05, metal=0.0)
    bs = _bsdf(m)
    bs.inputs["Alpha"].default_value = 0.55
    try:
        m.surface_render_method = "BLENDED"
    except Exception:
        try:
            m.blend_method = "BLEND"
        except Exception:
            pass
    return m


def imagen(nombre, color=True):
    ruta = os.path.join(TEX, nombre + ".webp")
    img = bpy.data.images.load(ruta, check_existing=True)
    if not color:
        img.colorspace_settings.name = "Non-Color"
    return img


def mat_tex(nombre, base, normal=None, rough=0.85, escala=1.0, metal=0.0, fuerza_normal=1.0):
    """material con textura. `escala` = metros que cubre la textura."""
    if nombre in _mats:
        return _mats[nombre]
    m = bpy.data.materials.new(nombre)
    bs = _bsdf(m)
    nt = m.node_tree
    tx = nt.nodes.new("ShaderNodeTexImage")
    tx.image = imagen(base)
    nt.links.new(tx.outputs["Color"], bs.inputs["Base Color"])
    if normal:
        tn = nt.nodes.new("ShaderNodeTexImage")
        tn.image = imagen(normal, color=False)
        nm = nt.nodes.new("ShaderNodeNormalMap")
        nm.inputs["Strength"].default_value = fuerza_normal
        nt.links.new(tn.outputs["Color"], nm.inputs["Color"])
        nt.links.new(nm.outputs["Normal"], bs.inputs["Normal"])
    bs.inputs["Roughness"].default_value = rough
    bs.inputs["Metallic"].default_value = metal
    m["escala"] = escala
    _mats[nombre] = m
    return m


def poner(o, nombre, material):
    o.name = nombre
    if material is not None:
        o.data.materials.clear()
        o.data.materials.append(material)
    return o


def biselar(o, ancho=0.01, seg=2):
    mod = o.modifiers.new("bisel", "BEVEL")
    mod.width = ancho
    mod.segments = seg
    mod.limit_method = "ANGLE"
    return o


def caja(nombre, p, s, material, bisel=0.008, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=b(p))
    o = bpy.context.active_object
    sx, sy, sz = s
    o.scale = (sx, sz, sy)
    rx, ry, rz = rot
    o.rotation_euler = (rx, -rz, ry)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bisel > 0:
        biselar(o, min(bisel, min(s) * 0.45))
    return poner(o, nombre, material)


def cilindro(nombre, p, r, h, material, verts=32, r_arriba=None, rot=(0, 0, 0), suave=True):
    if r_arriba is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=b(p))
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r_arriba, depth=h, location=b(p))
    o = bpy.context.active_object
    rx, ry, rz = rot
    o.rotation_euler = (rx, -rz, ry)
    if suave:
        bpy.ops.object.shade_smooth()
    return poner(o, nombre, material)


def aplicar(o):
    for mod in list(o.modifiers):
        with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o]):
            bpy.ops.object.modifier_apply(modifier=mod.name)


def restar(o, cortador):
    mod = o.modifiers.new("corte", "BOOLEAN")
    mod.operation = "DIFFERENCE"
    mod.object = cortador
    with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o]):
        bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cortador)


def malla_de_cajas(nombre, cajas, material):
    """Muchas cajas en un solo objeto. cajas = [(centro_web, tamaño_web), ...]"""
    bm = bmesh.new()
    for p, s in cajas:
        sx, sy, sz = s
        m = Matrix.Translation(b(p)) @ Matrix.Diagonal((sx, sz, sy, 1))
        bmesh.ops.create_cube(bm, size=1.0, matrix=m)
    me = bpy.data.meshes.new(nombre)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(nombre, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(material)
    return o


def uv_mundo(o):
    """UV proyectada en caja con coordenadas del mundo (la textura queda a escala real)."""
    if o.type != "MESH" or not o.data.materials:
        return
    esc = float(o.data.materials[0].get("escala", 1.0)) if o.data.materials[0] else 1.0
    me = o.data
    bm = bmesh.new()
    bm.from_mesh(me)
    uv = bm.loops.layers.uv.verify()
    mw = o.matrix_world
    rot = mw.to_3x3()
    for f in bm.faces:
        n = (rot @ f.normal).normalized()
        ax = max(range(3), key=lambda i: abs(n[i]))
        for lp in f.loops:
            w = mw @ lp.vert.co
            if ax == 0:
                u, v = w.y, w.z
            elif ax == 1:
                u, v = w.x, w.z
            else:
                u, v = w.x, w.y
            lp[uv].uv = (u / esc, v / esc)
    bm.to_mesh(me)
    bm.free()


# ============================================================ materiales
bpy.ops.wm.read_factory_settings(use_empty=True)

M = {
    "rosa": mat_tex("estuco_rosa", "estuco_rosa", "estuco_n", 0.9, 1.2, fuerza_normal=0.6),
    "amarillo": mat_tex("estuco_amarillo", "estuco_amarillo", "estuco_n", 0.85, 1.2, fuerza_normal=0.6),
    "blanco": mat_tex("estuco_blanco", "estuco_blanco", "estuco_n", 0.85, 1.2, fuerza_normal=0.6),
    "zocalo": mat_tex("zocalo", "estuco_zocalo", "estuco_n", 0.9, 1.2, fuerza_normal=0.6),
    "concreto": mat_tex("concreto", "concreto", "concreto_n", 0.92, 2.0),
    "techo": mat_tex("techo", "concreto", "concreto_n", 0.95, 3.0, fuerza_normal=0.7),
    "losa": mat_tex("losa", "losa", "losa_n", 0.55, 0.6),
    "madera": mat_tex("madera", "madera", "madera_n", 0.6, 0.9),
    "grama": mat_tex("grama", "grama", "grama_n", 1.0, 3.0),
    "reja": mat_color("reja_blanca", (238, 236, 230), 0.45, 0.4),
    "aluminio": mat_color("aluminio", (225, 228, 230), 0.35, 0.75),
    "oscuro": mat_color("oscuro", (40, 42, 45), 0.6),
    "ratan": mat_color("ratan", (176, 124, 66), 0.75),
    "cojin": mat_color("cojin", (232, 224, 205), 0.9),
    "barro": mat_color("barro", (178, 98, 58), 0.85),
    "hoja": mat_color("hoja", (58, 112, 48), 0.75, doble=True),
    "hoja2": mat_color("hoja_clara", (92, 140, 58), 0.75, doble=True),
    "tronco": mat_color("tronco", (128, 108, 84), 0.95),
    "tanque": mat_color("tanque", (34, 70, 110), 0.5),
    "metal": mat_color("metal", (150, 155, 160), 0.35, 0.8),
    "cobre": mat_color("cobre", (184, 115, 70), 0.35, 0.9),
    "cable": mat_color("cable", (20, 20, 20), 0.6),
    "poste": mat_tex("poste", "concreto", "concreto_n", 0.9, 1.5),
    "plastico": mat_color("plastico", (245, 245, 242), 0.4),
    "foco": mat_color("foco", (255, 240, 200), 0.2),
}
VIDRIO = mat_vidrio()

# ============================================================ terreno
caja("grama", (0, -0.05, 4), (60, 0.1, 50), M["grama"], bisel=0)
caja("marquesina", (3.5, 0.005, 6.0), (3.4, 0.03, 4.8), M["concreto"], bisel=0.01)
caja("acera_entrada", (-2, 0.005, 5.8), (1.4, 0.03, 4.4), M["concreto"], bisel=0.01)
caja("acera_calle", (0, 0.005, 9.4), (40, 0.04, 1.6), M["concreto"], bisel=0.01)
caja("calle", (0, 0.005, 13), (60, 0.02, 5.5), M["oscuro"], bisel=0)

# ============================================================ casa
caja("base", (0, 0.125, -0.2), (11.2, 0.25, 7.8), M["concreto"], bisel=0.02)
caja("cuerpo", (0, 1.625, -1.5), (11, 2.75, 5), M["rosa"], bisel=0.015)
caja("cuarto_frente", (3.5, 1.625, 2.3), (4, 2.75, 2.6), M["rosa"], bisel=0.015)
# zócalo (franja de abajo más oscura)
caja("zocalo_lado_der", (5.51, 0.45, -0.2), (0.03, 0.4, 7.6), M["zocalo"], bisel=0.005)
caja("zocalo_lado_izq", (-5.51, 0.45, -1.5), (0.03, 0.4, 5.0), M["zocalo"], bisel=0.005)
caja("zocalo_frente", (3.5, 0.45, 3.61), (4.0, 0.4, 0.03), M["zocalo"], bisel=0.005)
caja("piso_balcon", (-2, 0.265, 2.3), (7, 0.03, 2.6), M["losa"], bisel=0.003)

# pared de arcos (z 3.3 a 3.6)
ARCOS = [-2.175, 0, 2.175]
MA, ARR = 0.85, 1.75
pared = caja("pared_arcos", (-2, 0.25 + 1.375, 3.45), (7, 2.75, 0.3), M["rosa"], bisel=0)
for i, cx in enumerate(ARCOS):
    x = -2 + cx
    restar(pared, caja("cut", (x, 0.25 + (0.06 + ARR) / 2, 3.45), (2 * MA, ARR - 0.04, 1.0), None, bisel=0))
    restar(pared, cilindro("cut", (x, 0.25 + ARR, 3.45), MA, 1.0, None, verts=64, rot=(math.pi / 2, 0, 0), suave=False))
    # borde amarillo del arco
    borde = caja(f"borde_arco_{i}", (x, 0.25 + (0.06 + ARR) / 2, 3.45), (2 * (MA + 0.1), ARR - 0.06, 0.34), M["amarillo"], bisel=0)
    tapa = cilindro(f"tapa_arco_{i}", (x, 0.25 + ARR, 3.45), MA + 0.1, 0.34, M["amarillo"], verts=64, rot=(math.pi / 2, 0, 0), suave=False)
    for o in (borde, tapa):
        restar(o, caja("cut", (x, 0.25 + (0.06 + ARR) / 2, 3.45), (2 * MA, ARR - 0.04, 1.0), None, bisel=0))
        restar(o, cilindro("cut", (x, 0.25 + ARR, 3.45), MA, 1.0, None, verts=64, rot=(math.pi / 2, 0, 0), suave=False))
    restar(tapa, caja("cut", (x, 0.25 + ARR - 0.5, 3.45), (2.5, 1.0, 1.0), None, bisel=0))

# balaustrada de rejas en los arcos de los lados; el del medio es la entrada
for k, cx in enumerate([ARCOS[0], ARCOS[2]]):
    x0 = -2 + cx
    n = 14
    barras = [((x0 - 0.85 + (j + 0.5) * (1.7 / n), 0.25 + 0.48, 3.45), (0.022, 0.92, 0.022)) for j in range(n)]
    barras += [((x0, 0.25 + 0.96, 3.45), (1.7, 0.05, 0.07)), ((x0, 0.25 + 0.06, 3.45), (1.7, 0.04, 0.05))]
    barras += [((x0 - 0.42 + 0.84 * q, 0.25 + 0.48, 3.45), (0.03, 0.92, 0.03)) for q in range(2)]
    malla_de_cajas(f"baranda_{k}", barras, M["reja"])
caja("escalon", (-2, 0.13, 3.85), (1.7, 0.26, 0.5), M["concreto"], bisel=0.015)

# techo plano y pretil
caja("techo", (0, 3.11, -0.2), (11.3, 0.22, 7.9), M["techo"], bisel=0.01)
for nombre, p, s in [
    ("pretil_frente", (0, 3.39, 3.68), (11.3, 0.35, 0.14)),
    ("pretil_atras", (0, 3.39, -4.08), (11.3, 0.35, 0.14)),
    ("pretil_izq", (-5.58, 3.39, -0.2), (0.14, 0.35, 7.9)),
    ("pretil_der", (5.58, 3.39, -0.2), (0.14, 0.35, 7.9)),
]:
    caja(nombre, p, s, M["rosa"], bisel=0.015)
    sx, sy, sz = s
    caja(nombre + "_tope", (p[0], 3.585, p[2]), (sx + 0.04, 0.04, sz + 0.04), M["blanco"], bisel=0.008)
caja("franja_frente", (0, 2.92, 3.64), (11.2, 0.16, 0.05), M["amarillo"], bisel=0.006)
caja("franja_der", (5.52, 2.92, -0.2), (0.05, 0.16, 7.7), M["amarillo"], bisel=0.006)
caja("esquinera_der", (5.52, 1.6, 3.55), (0.1, 2.7, 0.14), M["amarillo"], bisel=0.01)
caja("esquinera_izq", (-5.52, 1.6, 3.55), (0.1, 2.7, 0.14), M["amarillo"], bisel=0.01)
# gárgola del techo (por donde sale el agua al bajante)
cilindro("gargola", (5.6, 3.24, 3.0), 0.045, 0.3, M["plastico"], rot=(0, 0, math.pi / 2))
cilindro("gargola_izq", (-5.6, 3.24, 0.4), 0.045, 0.3, M["plastico"], rot=(0, 0, math.pi / 2))


def girar(p, centro, ang):
    dx, dz = p[0] - centro[0], p[2] - centro[2]
    c, s = math.cos(ang), math.sin(ang)
    return (centro[0] + dx * c + dz * s, p[1], centro[2] - dx * s + dz * c)


def ventana(nombre, p, w, h, rot_y=0.0, rejas=False):
    """celosías de aluminio con vidrio detrás, marco amarillo y (opcional) rejas."""
    cx, cy, cz = p

    def en(dx, dy, dz):
        return girar((cx + dx, cy + dy, cz + dz), p, rot_y)

    r = (0, rot_y, 0)
    caja(f"{nombre}_marco", en(0, 0, 0), (w + 0.18, h + 0.18, 0.06), M["amarillo"], rot=r, bisel=0.012)
    caja(f"{nombre}_repisa", en(0, -h / 2 - 0.1, 0.05), (w + 0.3, 0.05, 0.12), M["blanco"], rot=r, bisel=0.01)
    caja(f"{nombre}_vidrio", en(0, 0, 0.02), (w, h, 0.01), VIDRIO, rot=r, bisel=0)
    n = round(h / 0.1)
    for i in range(n):
        caja(
            f"{nombre}_tabla_{i}",
            en(0, -h / 2 + (i + 0.5) * (h / n), 0.05),
            (w - 0.03, h / n + 0.012, 0.01),
            M["aluminio"],
            rot=(-0.6, rot_y, 0),
            bisel=0,
        )
    caja(f"{nombre}_parteluz", en(0, 0, 0.07), (0.035, h, 0.03), M["aluminio"], rot=r, bisel=0.004)
    if rejas:
        nb = int(w / 0.13)
        cs = [(en(-w / 2 + (j + 0.5) * (w / nb), 0, 0.14), (0.018, h + 0.1, 0.018)) for j in range(nb)]
        cs += [(en(0, y, 0.14), (w + 0.1, 0.03, 0.025)) for y in (-h / 2, 0, h / 2)]
        o = malla_de_cajas(f"{nombre}_rejas", cs, M["reja"])
        # malla_de_cajas no rota cada caja: las rejas solo van en paredes de frente (rot_y = 0)
        _ = o


ventana("vent_balcon_izq", (-4.4, 1.55, 1.02), 1.0, 1.2)
ventana("vent_balcon_der", (0.4, 1.55, 1.02), 1.0, 1.2)
ventana("vent_frente", (3.5, 1.6, 3.62), 1.5, 1.25, rejas=True)
ventana("vent_lado_1", (5.52, 1.6, 1.4), 1.2, 1.2, math.pi / 2)
ventana("vent_lado_2", (5.52, 1.6, -2.2), 1.2, 1.2, math.pi / 2)
ventana("vent_izq", (-5.52, 1.6, -1.5), 1.2, 1.2, -math.pi / 2)

# puerta de madera
caja("puerta_marco", (-2, 0.25 + 1.12, 1.01), (1.18, 2.3, 0.06), M["amarillo"], bisel=0.012)
caja("puerta", (-2, 0.25 + 1.08, 1.04), (1.0, 2.15, 0.05), M["madera"], bisel=0.008)
for i, y in enumerate([0.45, 1.1, 1.75]):
    caja(f"puerta_panel_{i}", (-2, 0.25 + y, 1.07), (0.78, 0.45, 0.02), M["madera"], bisel=0.01)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.035, location=b((-1.62, 1.3, 1.1)))
poner(bpy.context.active_object, "manija", M["metal"])
# lámpara junto a la puerta
caja("lampara_base", (-1.2, 2.2, 1.03), (0.12, 0.18, 0.04), M["oscuro"], bisel=0.005)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.07, location=b((-1.2, 2.2, 1.12)))
poner(bpy.context.active_object, "lampara_foco", M["foco"])

# ============================================================ detalles boricuas
# consola de aire acondicionado en la pared derecha
caja("ac_consola", (5.75, 0.95, -1.0), (0.32, 0.6, 0.85), M["plastico"], bisel=0.02)
cilindro("ac_rejilla", (5.915, 0.95, -0.95), 0.22, 0.02, M["oscuro"], rot=(0, 0, math.pi / 2))
for j in range(5):
    bpy.ops.mesh.primitive_torus_add(major_radius=0.05 + j * 0.04, minor_radius=0.006, location=b((5.93, 0.95, -0.95)))
    o = bpy.context.active_object
    o.rotation_euler = (0, math.pi / 2, 0)
    poner(o, f"ac_aro_{j}", M["metal"])
for k, dz in enumerate((-0.25, -0.3)):
    cilindro(f"ac_tubo_{k}", (5.58, 1.0 + k * 0.08, -1.0 + dz - 0.3), 0.012, 0.2, M["cobre"], rot=(0, 0, math.pi / 2))
caja("ac_soporte_1", (5.68, 0.62, -1.3), (0.4, 0.03, 0.04), M["metal"], bisel=0.003)
caja("ac_soporte_2", (5.68, 0.62, -0.7), (0.4, 0.03, 0.04), M["metal"], bisel=0.003)

# contador de luz con tubo hasta el techo
caja("contador_caja", (5.58, 1.5, -3.2), (0.12, 0.42, 0.3), M["metal"], bisel=0.01)
cilindro("contador_vidrio", (5.66, 1.53, -3.2), 0.09, 0.08, VIDRIO, rot=(0, 0, math.pi / 2))
cilindro("contador_tubo", (5.6, 2.9, -3.2), 0.025, 2.5, M["metal"])

# tanque de agua en el techo
caja("tanque_base", (-3.2, 3.3, -2.4), (1.2, 0.16, 1.2), M["concreto"], bisel=0.01)
cilindro("tanque", (-3.2, 3.95, -2.4), 0.52, 1.14, M["tanque"], verts=48)
for j in range(4):
    bpy.ops.mesh.primitive_torus_add(major_radius=0.525, minor_radius=0.018, location=b((-3.2, 3.55 + j * 0.27, -2.4)))
    poner(bpy.context.active_object, f"tanque_aro_{j}", M["tanque"])
cilindro("tanque_tapa", (-3.2, 4.56, -2.4), 0.22, 0.08, M["tanque"])
cilindro("tanque_tubo", (-2.6, 3.45, -2.4), 0.02, 0.3, M["metal"])


# ============================================================ muebles y matas
def silla(nombre, p, rot_y):
    cx, cy, cz = p

    def en(dx, dy, dz):
        return girar((cx + dx, cy + dy, cz + dz), p, rot_y)

    r = (0, rot_y, 0)
    caja(f"{nombre}_asiento", en(0, 0.42, 0), (0.62, 0.07, 0.56), M["ratan"], rot=r, bisel=0.03)
    caja(f"{nombre}_espaldar", en(0, 0.78, -0.26), (0.62, 0.62, 0.06), M["ratan"], rot=(0.12, rot_y, 0), bisel=0.03)
    for dx in (-0.29, 0.29):
        caja(f"{nombre}_brazo_{dx}", en(dx, 0.6, -0.02), (0.06, 0.06, 0.55), M["ratan"], rot=r, bisel=0.025)
        for dz in (-0.24, 0.24):
            cilindro(f"{nombre}_pata", en(dx, 0.3, dz), 0.022, 0.6, M["ratan"], verts=12)
    caja(f"{nombre}_cojin", en(0, 0.5, 0.02), (0.54, 0.09, 0.48), M["cojin"], rot=r, bisel=0.04)
    caja(f"{nombre}_cojin2", en(0, 0.8, -0.2), (0.52, 0.42, 0.08), M["cojin"], rot=(0.12, rot_y, 0), bisel=0.035)


silla("silla_1", (-3.7, 0.28, 1.9), 0.35)
silla("silla_2", (-0.5, 0.28, 1.9), -0.35)
cilindro("mesa_tope", (-2.1, 0.75, 2.3), 0.36, 0.04, M["vidrio"] if "vidrio" in M else VIDRIO, verts=40)
cilindro("mesa_aro", (-2.1, 0.72, 2.3), 0.37, 0.03, M["ratan"], verts=40)
cilindro("mesa_pata", (-2.1, 0.5, 2.3), 0.06, 0.44, M["ratan"], r_arriba=0.04)


def hoja_mesh(nombre, largo, ancho, curva, material, segs=10):
    """hoja alargada con nervio central doblado (en el plano local, apunta a +x)."""
    bm = bmesh.new()
    filas = []
    for i in range(segs + 1):
        t = i / segs
        x = t * largo
        w = ancho * math.sin(math.pi * min(1, t * 1.05)) * (1 - 0.3 * t)
        z = -curva * t * t
        fila = [bm.verts.new((x, -w / 2, z - w * 0.12)), bm.verts.new((x, 0, z)), bm.verts.new((x, w / 2, z - w * 0.12))]
        filas.append(fila)
    for i in range(segs):
        a, c = filas[i], filas[i + 1]
        bm.faces.new((a[0], c[0], c[1], a[1]))
        bm.faces.new((a[1], c[1], c[2], a[2]))
    me = bpy.data.meshes.new(nombre)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(nombre, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(material)
    for pol in o.data.polygons:
        pol.use_smooth = True
    return o


def mata_platano(nombre, p, esc=1.0):
    x, y, z = p
    cilindro(f"{nombre}_tallo", (x, y + 1.1 * esc, z), 0.11 * esc, 2.2 * esc, M["hoja2"], r_arriba=0.08 * esc, verts=16)
    for i in range(7):
        ang = i / 7 * math.pi * 2 + 0.4
        h = hoja_mesh(f"{nombre}_hoja_{i}", 1.6 * esc, 0.5 * esc, 0.6 * esc, M["hoja"] if i % 2 else M["hoja2"])
        h.location = b((x, y + (2.0 + 0.08 * (i % 3)) * esc, z))
        h.rotation_euler = (0, -0.5 - 0.1 * (i % 3), ang)


def mata_tiesto(nombre, p, esc=1.0):
    x, y, z = p
    cilindro(f"{nombre}_tiesto", (x, y + 0.18 * esc, z), 0.14 * esc, 0.36 * esc, M["barro"], r_arriba=0.19 * esc)
    for i in range(9):
        ang = i / 9 * math.pi * 2
        h = hoja_mesh(f"{nombre}_hoja_{i}", 0.45 * esc, 0.14 * esc, 0.18 * esc, M["hoja"] if i % 2 else M["hoja2"], segs=6)
        h.location = b((x, y + 0.34 * esc, z))
        h.rotation_euler = (0, -0.9 + 0.15 * (i % 3), ang)


def palma(nombre, p, alto=6.5):
    x, y, z = p
    segs = 12
    prev = Vector((x, y, z))
    for i in range(segs):
        t = (i + 1) / segs
        punto = Vector((x + 1.4 * t * t, y + alto * t, z + 0.3 * t))
        mid = (prev + punto) / 2
        d = punto - prev
        r = 0.17 - 0.05 * t
        o = cilindro(f"{nombre}_tronco_{i}", tuple(mid), r, d.length * 1.05, M["tronco"], verts=14, r_arriba=r * 0.95)
        dir_b = b(tuple(d)).normalized()
        o.rotation_euler = Vector((0, 0, 1)).rotation_difference(dir_b).to_euler()
        prev = punto
    for i in range(9):
        ang = i / 9 * math.pi * 2
        h = hoja_mesh(f"{nombre}_penca_{i}", 2.6, 0.7, 1.3, M["hoja"] if i % 2 else M["hoja2"], segs=12)
        h.location = b(tuple(prev))
        h.rotation_euler = (0, -0.3 - 0.15 * (i % 3), ang)


mata_tiesto("mata_1", (-5.1, 0.28, 1.4))
mata_tiesto("mata_2", (1.1, 0.28, 1.4), 0.9)
mata_tiesto("mata_3", (-1.0, 0, 4.15), 0.8)
mata_tiesto("mata_4", (-3.0, 0, 4.15), 0.8)
mata_platano("platano_1", (-7.8, 0, -1.6), 1.0)
mata_platano("platano_2", (-8.9, 0, -3.0), 0.85)
mata_platano("platano_3", (-7.4, 0, -3.9), 1.1)
palma("palma", (-8.6, 0, 5.2))

# ============================================================ verja del frente
VZ = 8.4
tramos = [(-9.0, -2.75), (-1.25, 1.6), (5.4, 9.0)]  # huecos: portón peatonal y marquesina
for k, (x0, x1) in enumerate(tramos):
    largo = x1 - x0
    xm = (x0 + x1) / 2
    caja(f"verja_muro_{k}", (xm, 0.4, VZ), (largo, 0.8, 0.2), M["blanco"], bisel=0.01)
    caja(f"verja_tope_{k}", (xm, 0.82, VZ), (largo + 0.02, 0.05, 0.26), M["concreto"], bisel=0.008)
    nb = int(largo / 0.14)
    cs = [((x0 + (j + 0.5) * largo / nb, 0.85 + 0.42, VZ), (0.02, 0.84, 0.02)) for j in range(nb)]
    cs += [((xm, 1.7, VZ), (largo, 0.035, 0.035)), ((xm, 1.05, VZ), (largo, 0.03, 0.03))]
    malla_de_cajas(f"verja_rejas_{k}", cs, M["reja"])
for k, x in enumerate([-9.0, -2.75, -1.25, 1.6, 5.4, 9.0]):
    caja(f"verja_columna_{k}", (x, 0.9, VZ), (0.34, 1.8, 0.34), M["rosa"], bisel=0.015)
    caja(f"verja_capitel_{k}", (x, 1.84, VZ), (0.42, 0.08, 0.42), M["amarillo"], bisel=0.012)

# ============================================================ poste y cables de luz
cilindro("poste", (9.6, 4.25, 10.2), 0.16, 8.5, M["poste"], r_arriba=0.11, verts=16)
caja("poste_cruceta", (9.6, 7.9, 10.2), (1.6, 0.1, 0.1), M["madera"], bisel=0.01)


def cable(nombre, a, c, comba=0.6, segs=24):
    cu = bpy.data.curves.new(nombre, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = 0.012
    cu.bevel_resolution = 2
    sp = cu.splines.new("POLY")
    sp.points.add(segs)
    for i in range(segs + 1):
        t = i / segs
        p = [a[j] + (c[j] - a[j]) * t for j in range(3)]
        p[1] -= comba * 4 * t * (1 - t)
        v = b(p)
        sp.points[i].co = (v.x, v.y, v.z, 1)
    o = bpy.data.objects.new(nombre, cu)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(M["cable"])
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target="MESH")
    return o


cable("acometida", (9.0, 7.85, 10.2), (5.6, 4.1, -3.2), 0.5)
cable("linea_1", (-30, 7.85, 10.2), (8.9, 7.85, 10.2), 1.2)
cable("linea_2", (10.3, 7.85, 10.2), (40, 7.85, 10.2), 1.2)
cable("linea_3", (-30, 7.6, 10.3), (40, 7.6, 10.3), 2.0)

# ============================================================ cerrar
for o in list(bpy.data.objects):
    if o.name.startswith("cut"):
        bpy.data.objects.remove(o)
for o in list(bpy.data.objects):
    if o.type == "MESH":
        if o.modifiers:
            aplicar(o)
        uv_mundo(o)

# unir todo por material: pocos objetos = la página corre mucho más rápido
grupos = {}
for o in list(bpy.data.objects):
    if o.type == "MESH" and o.data.materials and o.data.materials[0]:
        grupos.setdefault(o.data.materials[0].name, []).append(o)
for nombre, objs in grupos.items():
    if len(objs) < 2:
        continue
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    bpy.context.view_layer.objects.active.name = nombre
print(f"[casa.py] {len([o for o in bpy.data.objects if o.type == 'MESH'])} objetos después de unir")

if EXPORTAR:
    os.makedirs(os.path.dirname(SALIDA), exist_ok=True)
    opciones = dict(filepath=SALIDA, export_format="GLB", export_apply=True, export_yup=True)
    try:
        bpy.ops.export_scene.gltf(**opciones, export_image_format="WEBP")
    except Exception as e:
        print("[casa.py] WEBP no disponible, exporto con formato automático:", e)
        bpy.ops.export_scene.gltf(**opciones)
    print(f"\n[casa.py] Exportado: {SALIDA}\n")
