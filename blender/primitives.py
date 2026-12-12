"""Small, flat-shaded meshes using metres. Coordinates use the site's +Y up, +Z forward."""
import json
import math
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parent.parent
WEB = ROOT / 'public' / 'christmas-snow-village'
LAYOUT = json.loads((WEB / 'layout.json').read_text())
MODELS = ROOT / 'public' / 'models' / 'christmas-village'
OUTPUT = ROOT / 'blender' / 'output'


def at(x, y, z):
    return (x, -z, y)


def place(obj, x, y, z):
    obj.location = at(x, y, z)
    return obj


def aim(obj, target):
    obj.rotation_euler = (Vector(at(*target)) - obj.location).to_track_quat('-Z', 'Y').to_euler()


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    scene.render.fps = 24
    scene.frame_start, scene.frame_end = 1, 48
    scene.world = bpy.data.worlds.new('Winter Sky')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (0.17, 0.25, 0.4, 1)
    scene.world.node_tree.nodes['Background'].inputs[1].default_value = 0.42
    camera = bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera'))
    scene.collection.objects.link(camera)
    place(camera, 14, 11, 20)
    aim(camera, (0, 1, -4))
    scene.camera = camera
    key = light('Winter Sun', 'SUN', (7, 11, 6), 2.05, (1, 0.87, 0.76))
    key.data.angle = math.radians(13)
    aim(key, (0, 0, 0))
    fill = light('Sky Fill', 'SUN', (-13, 9, -2), 0.62, (0.55, 0.74, 1))
    aim(fill, (0, 0, 2))
    return scene


def light(name, kind, xyz, energy, color):
    data = bpy.data.lights.new(name, kind)
    data.energy = energy
    data.color = color
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    return place(obj, *xyz)


def linear(v):
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4


def mat(name, hexcolor, *, glow=0.0, roughness=0.78, metal=0):
    existing = bpy.data.materials.get(name)
    if existing:
        return existing
    m = bpy.data.materials.new(name)
    color = tuple(linear(int(hexcolor[i:i+2], 16) / 255) for i in (0, 2, 4)) + (1,)
    m.diffuse_color = color
    m.use_nodes = True
    shader = m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = color
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Emission Color'].default_value = color
    shader.inputs['Emission Strength'].default_value = glow
    return m


def group(name, xyz=(0, 0, 0), parent=None):
    ob = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(ob)
    ob.parent = parent
    return place(ob, *xyz)


def mesh(name, points, faces, material, parent=None, position=(0, 0, 0), smooth=False, key=None):
    data = bpy.data.meshes.get(key) if key else None
    if data is None:
        data = bpy.data.meshes.new(key or name)
        data.from_pydata([at(*v) for v in points], [], faces)
        data.update()
        if material:
            data.materials.append(material)
        if smooth:
            for face in data.polygons:
                face.use_smooth = True
    ob = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(ob)
    ob.parent = parent
    return place(ob, *position)


def box(name, xyz, size, material, parent=None, bevel=0):
    vertices = [(-.5,-.5,-.5),(.5,-.5,-.5),(.5,-.5,.5),(-.5,-.5,.5),
                (-.5,.5,-.5),(.5,.5,-.5),(.5,.5,.5),(-.5,.5,.5)]
    faces = [(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]
    # Place bevelled boxes in absolute dimensions to round each edge by the same amount.
    if bevel:
        vertices = [tuple(c * s for c, s in zip(v, size)) for v in vertices]
    ob = mesh(name, vertices, faces, material, parent, xyz, key=None if bevel else 'Box/' + material.name)
    if bevel:
        modifier = ob.modifiers.new('Soft edges', 'BEVEL')
        modifier.width, modifier.segments = bevel, 1
    else:
        ob.scale = (size[0], size[2], size[1])
    return ob


def ring_mesh(n, rings):
    vertices = [(math.cos(i * math.tau / n) * r, y, math.sin(i * math.tau / n) * r)
                for y, r in rings for i in range(n)]
    faces = [tuple(range(n)), tuple(reversed(range(len(vertices)-n, len(vertices))))]
    for j in range(len(rings)-1):
        for i in range(n):
            a, b = j*n+i, j*n+(i+1)%n
            faces.append((a, a+n, b+n, b))
    return vertices, faces


def cone(name, xyz, radius, height, material, parent=None, n=10, tip=.04, ellipse=1):
    if tip <= .04:
        vertices = [(math.cos(i*math.tau/n),-.5,math.sin(i*math.tau/n)) for i in range(n)] + [(0,.5,0)]
        faces = [tuple(range(n))] + [(i,n,(i+1)%n) for i in range(n)]
    else:
        vertices, faces = ring_mesh(n, [(-.5, 1), (.5, tip)])
    ob = mesh(name, vertices, faces, material, parent, xyz, key=f'Cone/{n}/{tip}/{material.name}')
    ob.scale = (radius, radius*ellipse, height)
    return ob


def ball(name, xyz, radii, material, parent=None, n=10, stacks=6, smooth=True):
    rings = [(-math.cos(j*math.pi/stacks), math.sin(j*math.pi/stacks)) for j in range(1, stacks)]
    vs, fs = ring_mesh(n, rings)
    fs = fs[2:]
    vs += [(0, -1, 0), (0, 1, 0)]
    lo, hi = len(vs) - 2, len(vs) - 1
    for i in range(n):
        j = (i+1)%n
        fs.extend(((lo, i, j), (hi, lo-n+j, lo-n+i)))
    ob = mesh(name, vs, fs, material, parent, xyz, smooth, f'Ball/{n}/{stacks}/{smooth}/{material.name}')
    ob.scale = (radii[0], radii[2], radii[1])
    return ob


def beam(name, a, b, r, material, parent=None, n=6):
    a, b = Vector(a), Vector(b)
    ob = cone(name, tuple((a+b)/2), r, (b-a).length, material, parent, n, tip=1)
    ob.rotation_euler = Vector(at(*(b-a))).to_track_quat('Z', 'Y').to_euler()
    return ob


def line_mesh(name, segments, material, parent=None, width=.016):
    """Ribbon paths with two intersecting strips for cables and decorative garlands."""
    points, faces = [], []
    for a, b in segments:
        for dx, dy in [(width, 0), (0, width)]:
            j = len(points)
            x, y, z = a
            u, v, w = b
            points.extend(((x-dx,y-dy,z),(x+dx,y+dy,z),(u+dx,v+dy,w),(u-dx,v-dy,w)))
            faces.append((j,j+1,j+2,j+3))
    return mesh(name, points, faces, material, parent)


def wave(ob, data_path, values, axis):
    for frame, value in zip((1, 13, 25, 37, 48), values):
        getattr(ob, data_path)[axis] = value
        ob.keyframe_insert(data_path=data_path, index=axis, frame=frame)
    ob.animation_data.action.name = ob.name + ' Motion'


def hill(x, z):
    return .031 * max(0, min(8, -15.85-x))**2


def export(name):
    import shutil
    OUTPUT.mkdir(exist_ok=True)
    MODELS.mkdir(parents=True, exist_ok=True)
    destination = OUTPUT / (name + '.glb')
    bpy.context.scene.frame_set(1)
    bpy.ops.export_scene.gltf(
        filepath=str(destination), export_format='GLB', export_yup=True, export_apply=True,
        export_cameras=False, export_lights=False, export_animation_mode='SCENE',
        export_anim_single_armature=False, export_materials='EXPORT',
    )
    shutil.copyfile(destination, MODELS / destination.name)
    print(f'Exported {MODELS / destination.name}')
