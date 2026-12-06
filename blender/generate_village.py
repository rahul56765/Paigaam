"""Snowbanks, sherbet-coloured cottages, lanterns and spruce for the village."""
import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from primitives import LAYOUT, ball, beam, box, cone, export, group, hill, line_mesh, mat, mesh, reset, wave


def pine(name, x, z, height, parent):
    tree = group(name, (x, hill(x, z)-.04, z), parent)
    wood = mat('Pine bark', '655063')
    green = [mat('Fir deep','234951'), mat('Fir spruce','356963'), mat('Fir mint','549084')]
    snow = mat('Pine snow','e5f4f9')
    cone('Trunk', (0,.36,0), height*.072, height*.27, wood, tree, 7, tip=.8)
    for j in range(3):
        r = height * (.30 - .064*j)
        y = height * (.35 + .21*j)
        cone('Spruce tier', (0,y,0), r, height*.47, green[j], tree, 8)
        cone('Snow mantle', (0,y+.14*height,0), r*.63, height*.27, snow, tree, 8)
    return tree


def gable(name, y, half_width, half_depth, height, material, parent):
    vs = [(-half_width,y,-half_depth),(half_width,y,-half_depth),(0,y+height,-half_depth),
          (-half_width,y,half_depth),(half_width,y,half_depth),(0,y+height,half_depth)]
    return mesh(name, vs, [(2,1,0),(4,5,3),(1,4,3,0),(3,5,2,0),(2,5,4,1)], material, parent)


def cottage(i, x, z, parent):
    h = group(f'House_{i+1:02}', (x,hill(x,z),z), parent)
    h.rotation_euler.z = (.09, -.22, .1, 0)[i%4]
    h.scale = (1+i%3*.1,) * 3
    wall = [mat('House rose','b2636d'),mat('House mint','6e9b91'),mat('House berry','855673'),
            mat('House biscuit','caa190'),mat('House blue','758eab')][i%5]
    beamwood = mat('Window trim','5e475b')
    snow = mat('Roof frosting','f3f7fd')
    plank = mat('Door wine','664057')
    gold = mat('Amber windows','ffd497',glow=.8)
    roof = mat('Roof plum','615270')
    box('Main plaster', (0,.92,0), (2.15,1.84,1.77), wall, h, .075)
    gable('Gable', 1.76, 1.13,.92, .93, wall,h)
    gable('Snow roof', 1.83, 1.28,1.06, 1.07, snow,h)
    for side in (-1,1):
        beam('Eaves', (side*1.29,1.82,-1.08),(side*1.29,1.82,1.08),.063,roof,h)
        bx=side*.72
        box('Window frame',(bx,.99,.907),(.48,.67,.086),beamwood,h,.028)
        box('Lit window',(bx,1.01,.96),(.38,.52,.045),gold,h,.016)
        box('Window mullion',(bx,1.01,.991),(.041,.53,.045),beamwood,h)
        box('Window sash',(bx,1.02,.991),(.39,.043,.045),beamwood,h)
        box('Snowy ledge',(bx,.72,1.0),(.56,.08,.19),snow,h,.018)
    box('Side window', (1.08,1.02,.12),(.061,.58,.52),gold,h,.017)
    box('Front door',(0,.54,.91),(.52,1.04,.11),plank,h,.05)
    ball('Brass knob',(.16,.47,.99),(.045,.045,.035),gold,h,6,3)
    box('Doorstep',(0,.1,1.05),(.75,.2,.53),snow,h,.035)
    cone('Attic window',(0,2.17,1.066),.204,.055,gold,h,8,tip=1).rotation_euler.x = math.pi/2
    box('Chimney',(.64,2.49,-.48),(.32,.84,.37),plank,h,.023)
    box('Chimney snow',(.64,2.93,-.48),(.45,.12,.48),snow,h,.03)
    if i in (0,2,3,6):
        smoke = mat('Pale chimney smoke','a8b9d4')
        for j in range(2):
            puff = ball(f'Smoke_{i}_{j}', (.64+j*.1,3.13+j*.24,-.48),(.11+j*.06,.10+j*.045,.09+j*.06), smoke,h,7,4)
            wave(puff,'location',[3.13+j*.24,3.26+j*.24,3.18+j*.24,3.1+j*.24,3.13+j*.24],2)


def lantern(x, z, parent):
    h = hill(x,z)
    post = mat('Wrought iron','494357')
    golden = mat('Lantern glass','ffcd7c',glow=1.45)
    snow = mat('Roof frosting','f3f7fd')
    cone('Lamp post', (x,h+.66,z),.05,1.31,post,parent,7,tip=.83)
    cone('Foot', (x,h+.09,z),.16,.18,post,parent,7,tip=.8)
    box('Lantern', (x,h+1.42,z),(.22,.29,.22),golden,parent,.027)
    cone('Lantern hood',(x,h+1.61,z),.20,.15,post,parent,4)
    cone('Dusting',(x,h+1.69,z),.123,.07,snow,parent,4)


def ridge(x, z, height, stone, snow, parent, rng):
    """A weathered peak with broken edges around the snow line."""
    n = 7
    tip = (x + rng.uniform(-.26, .26)*height, height*.91, z - .13*height)
    foot, shoulder = [], []
    for i in range(n):
        a = i*math.tau/n + .22
        radius = height * rng.uniform(.49, .76)
        point = (x+math.cos(a)*radius, -.81, z+math.sin(a)*radius*.76)
        cut = rng.uniform(.55, .75)
        foot.append(point)
        shoulder.append(tuple(lo+(hi-lo)*cut for lo,hi in zip(point,tip)))
    band = [(i, i+n, (i+1)%n+n, (i+1)%n) for i in range(n)]
    top = [(i,n,(i+1)%n) for i in range(n)]
    mesh('Mountain ridge', foot+shoulder, band, stone, parent)
    mesh('Snow peak', shoulder+[tip], top, snow, parent)


def build():
    village = group('Snow_Village')
    terrain = mat('Alpine snow','d9e6f7')
    slate = mat('Frozen earth','a9c0df')
    trail = mat('Packed snow','bfd4e9')
    rng = random.Random(1206)
    points, faces = [], []
    for j in range(21):
        for i in range(19):
            x, z = -22 + i*2.5, -21+j*2.35
            points.append((x,hill(x,z)-.13,z))
            if i and j:
                k=j*19+i
                faces.extend(((k,k-19,k-20),(k-1,k,k-20)))
    mesh('Snowfield',points,faces,terrain,village)
    box('Diorama base',(0,-.86,2.45),(45,1.35,47),slate,village,.56)
    for x,z,rx,rz in [(-4,8,2.7,1.45),(-8,3.5,3,1.45),(-9,-2.5,2.8,1.1),
                      (-5,-6,3.2,1.5),(4,-6,3.3,1.3),(9,-.5,2.8,1.5)]:
        cone('Footpath', (x,hill(x,z)-.112,z),rx,.04,trail,village,12,tip=1,ellipse=rz/rx)
    mountains = [mat('Distant lilac','a7b4d2'),mat('Distant blue','8daac7')]
    for i,(x,z,h) in enumerate([(-23,-18,8),(-16,-24,10),(-8,-27,12),(1,-28,10),
                             (9,-29,13),(18,-26,11),(25,-21,8),(-26,-8,7),(25,-10,6)]):
        ridge(x,z,h,mountains[i%2],terrain,village,rng)
    for i,(x,z) in enumerate(LAYOUT['houses']):
        cottage(i,x,z,village)
    for i,(x,z) in enumerate(LAYOUT['pines']):
        pine(f'Tree_Pine_{i+1:02}',x,z,rng.uniform(1.65,3.4),village)
    for x,z in [(-4.35,6),(-10,3),(-6,-5),(-3,-7),(5.7,-6),(11,-2.45),(5.6,4.5)]:
        lantern(x,z,village)
    for i in range(22):
        x = rng.choice((-1,1))*rng.uniform(9.5,21)
        z = rng.uniform(-15,20)
        r = rng.uniform(.26,.95)
        ball('Snow drift',(x,hill(x,z)-.11,z),(r,r*.31,r*.79),terrain,village,7,4,False)
    wire = mat('Lantern cable','654957')
    bulbs = mat('Festoon amber','ffe1a2',glow=1.4)
    for x,z in [(-11,-9),(5.1,-10)]:
        coords = [(x+j*.55,2.95-.60*math.sin(math.pi*j/12),z) for j in range(13)]
        line_mesh('Cottage festoon',list(zip(coords,coords[1:])),wire,village)
        for px,py,pz in coords:
            ball('Festoon bulb',(px,py-.07,pz),(.055,.074,.055),bulbs,village,6,3)
    return village


if __name__ == '__main__':
    reset()
    build()
    export('village')
