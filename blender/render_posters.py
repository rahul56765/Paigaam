"""Catalogue image and the ten WebGL-independent chapter backdrops."""
import math

import bpy
from mathutils import Vector

import generate_characters
import generate_props
import generate_tree
import generate_village
from primitives import LAYOUT, WEB, aim, hill, light, place, reset


def render_posters():
    scene = reset()
    generate_village.build()
    generate_props.build()
    generate_characters.build()
    generate_tree.build()

    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 22
    scene.cycles.use_denoising = False
    scene.render.threads_mode = 'FIXED'
    scene.render.threads = 3
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.render.image_settings.file_format = 'WEBP'
    scene.render.image_settings.quality = 84
    scene.render.resolution_percentage = 100
    scene.camera.data.lens = 36
    scene.camera.data.clip_end = 130
    camera = scene.camera
    winter_sun = bpy.data.objects['Winter Sun']
    moon = light('Moon', 'AREA', (-4, 11, 3), 1150, (.50,.69,1))
    moon.data.shape = 'DISK'
    moon.data.size = 9
    aim(moon, (0,0,-7))
    firelight = light('Tree light', 'POINT', (0,3.3,-6.3), 82, (1,.52,.22))
    firelight.data.shadow_soft_size = 1.3
    background = scene.world.node_tree.nodes['Background']

    def stand(x, z, spread=.42, scale=1, turn=0):
        for index, name in enumerate(('Avatar_Boy','Avatar_Girl','Dog_Yellow')):
            offset = (-spread, spread, spread+1)[index]
            y = hill(x+offset,z)
            character = bpy.data.objects[name]
            place(character,x+offset,y,z+(.46 if index==2 else 0))
            character.scale=(scale,)*3
            character.rotation_euler.z=turn

    def render_file(name, eye, focus, width, height, night):
        place(camera,*eye)
        aim(camera,focus)
        winter_sun.data.energy=2.15*(1-night)+.23
        firelight.data.energy=30+150*night
        background.inputs[0].default_value=(.15-.106*night,.24-.156*night,.38-.21*night,1)
        scene.render.resolution_x,scene.render.resolution_y=width,height
        scene.render.filepath=str(WEB / name)
        bpy.ops.render.render(write_still=True)

    stand(0,-3.65,.55,1.2,.15)
    render_file('thumbnail.webp', (8,6.4,10), (0,1.8,-6.9), 1200, 756, .60)
    stops = [(0,-3.5),(-2,14),(-5.5,8.55),(-11.9,2),(-9.1,-4.2),
             (-1.85,4),(5.75,3.6),(8.8,-2.28),(0,-4.4),(0,-4.4)]
    for i, chapter in enumerate(LAYOUT['chapters']):
        x,z=stops[i]
        stand(x,z,.47,1,.24 if i!=1 else .7)
        if i==1:
            sled=bpy.data.objects['Sled']
            place(sled,x,hill(x,z),z)
            sled.rotation_euler.z=math.pi*.14
            for index,name in enumerate(('Avatar_Boy','Avatar_Girl')):
                elf=bpy.data.objects[name]
                place(elf,x+(index-.5)*.65,hill(x,z)+.27,z)
                elf.scale=(.82,.79,.83)
        elif i==2:
            place(bpy.data.objects['Sled'],-2,.4,13)
        eye, focus=Vector(chapter['eye']),Vector(chapter['focus'])
        # Square posters retain the central subject when cropped into tall screens.
        eye=focus+(eye-focus)*(1.06 if i in (0,7,8,9) else 1.0)
        render_file(f'chapter-{i+1:02}.webp',eye,focus,800,860,i/10)
