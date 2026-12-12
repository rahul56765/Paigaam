"""The village's four-metre memory tree, with hand-placed lights and a spinning star."""
import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from primitives import LAYOUT, ball, box, cone, export, group, line_mesh, mat, mesh, reset, wave


def star(name, xyz, size, material, parent):
    points = [(0,0,.14*size),(0,0,-.14*size)]
    for i in range(10):
        angle = math.pi/2 + i*math.tau/10
        r = size * (1 if i%2 == 0 else .43)
        points.append((r*math.cos(angle),r*math.sin(angle),0))
    triangles = []
    for i in range(10):
        a,b=2+i,2+(i+1)%10
        triangles.extend(((0,a,b),(1,b,a)))
    return mesh(name,points,triangles,material,parent,xyz)


def build():
    x,z=LAYOUT['tree']
    tree=group('Tree_Big',(x,0,z))
    trunk=mat('Cinnamon bark','745062')
    white=mat('Tree snow','d9e9ef')
    wire=mat('Garland wire','506954')
    gold=mat('StarMat','ffd88c',glow=1.55,metal=.18)
    lightmat=mat('TreeLightsMat','ffbc56',glow=2.8)
    pink=mat('Bauble rose','f3929f',metal=.18)
    ruby=mat('Bauble ruby','c04d6f',metal=.27)
    amber=mat('Bauble gold','f2b973',metal=.33)
    mint=mat('Bauble mint','73c7b6',metal=.25)
    cone('Stump',(0,.42,0),.27,.88,trunk,tree,10,tip=.81)
    tiers = [(1.58,1.50,1.02,'265052'),(1.32,1.40,1.57,'356c62'),
             (1.04,1.34,2.12,'438073'),(.76,1.24,2.64,'589487'),(.48,1.02,3.13,'6caa96')]
    bulbs=group('Tree_Lights',parent=tree)
    rng=random.Random(25)
    for i,(radius,height,y,hexcolor) in enumerate(tiers):
        green=mat(f'Hero Spruce {i}',hexcolor)
        cone(f'Fir tier {i+1}',(0,y,0),radius,height,green,tree,13)
        cone('Snowcap',(0,y+height*.12,0),radius*.81,height*.81,white,tree,13)
        for k in range(13):
            a = (k+.5)*math.tau/13
            b = ball('Frost on boughs',(.77*radius*math.cos(a),y-.25*height,.77*radius*math.sin(a)),(.065*radius,.042+.02*(k%2),.2*radius),white,tree,7,4)
            b.rotation_euler.z=-a
        coords=[]
        for j in range(21):
            angle=j*math.tau/20+i*.27
            coords.append((math.cos(angle)*radius*.91,y-height*.365-.06*math.sin(angle*3),math.sin(angle)*radius*.91))
        line_mesh('Christmas garland',list(zip(coords,coords[1:])),wire,tree,.015)
        for j,(px,py,pz) in enumerate(coords[:-1]):
            ball('Twinkle',(px,py-.025,pz),(.039,.048,.039),lightmat,bulbs,6,3)
            if j%2==0:
                m=(pink,ruby,amber,mint)[(j//2+i)%4]
                r=rng.uniform(.083,.111)
                ball('Festive ornament',(px,py-.14,pz),(r,r,r),m,tree,8,5)
    for x,y,z in [(-.86,1.33,1.28),(0,2.35,.983),(.86,1.33,1.28)]:
        box('Gold thread',(x,y+.52,z),(.022,.31,.022),gold,tree)
        box('Ornament cap',(x,y+.4,z),(.142,.098,.068),amber,tree,.018)
    strength = lightmat.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']
    for frame, value in ((1, 1.6), (13, 1.92), (25, 1.63), (37, 1.81), (48, 1.6)):
        strength.default_value = value
        strength.keyframe_insert(data_path='default_value', frame=frame)
    wave(bulbs,'scale',[1,1.018,1,1.009,1],2)
    star_root=group('Tree_Star',(0,3.82,0),tree)
    star('Gilded star',(0,0,0),.38,gold,star_root)
    wave(star_root,'rotation_euler',[0,math.pi/2,math.pi,1.5*math.pi,math.tau],2)
    for i,(px,pz,w,h,d) in enumerate([(-1.16,1.0,.56,.38,.45),(-.82,1.37,.50,.24,.54),
                                      (.75,1.2,.52,.34,.52),(1.15,.9,.36,.43,.40)]):
        gift=group(f'Tree_Gift_{i+1}',(px,0,pz),tree)
        gift.rotation_euler.z=.22*(-1)**i
        box('Gift box',(0,h/2,0),(w,h,d),(ruby,mint,pink,amber)[i],gift,.028)
        box('Gold ribbon',(0,h*.51,0),(w*.16,h+.018,d+.014),gold,gift)
        box('Gold ribbon',(0,h*.51,0),(w+.014,h+.02,d*.15),gold,gift)
        for side in (-1,1):
            bow=ball('Bow loop',(side*w*.1,h+.048,0),(w*.15,.045,.052),gold,gift,7,4)
            bow.rotation_euler.y=side*.35
    return tree


if __name__ == '__main__':
    reset()
    build()
    export('tree')
