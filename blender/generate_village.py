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
    green = [mat('Fir deep','163948'), mat('Fir spruce','225454'), mat('Fir mint','377068')]
    snow = mat('Pine snow','e5f4f9')
    cone('Trunk', (0,.36,0), height*.072, height*.27, wood, tree, 7, tip=.8)
    for j in range(3):
        r = height * (.30 - .064*j)
        y = height * (.35 + .21*j)
        cone('Spruce tier', (0,y,0), r, height*.47, green[j], tree, 8)
        # A wavy lower edge keeps a band of fir showing below each cap.
        points = []
        for k in range(12):
            a = k*math.tau/12
            dy = .039 if k%2 else .085
            u = r*(.90 if k%2 else .78)
            points.append((math.cos(a)*u, y+height*(dy-.22), math.sin(a)*u))
        points.append((0,y+height*.27,0))
        mesh('Snow mantle',points,[(k,12,(k+1)%12) for k in range(12)],snow,tree)
    return tree


def gable(name, y, half_width, half_depth, height, material, parent):
    vs = [(-half_width,y,-half_depth),(half_width,y,-half_depth),(0,y+height,-half_depth),
          (-half_width,y,half_depth),(half_width,y,half_depth),(0,y+height,half_depth)]
    return mesh(name, vs, [(2,1,0),(4,5,3),(1,4,3,0),(3,5,2,0),(2,5,4,1)], material, parent)


def cottage(i, x, z, parent):
    h = group(f'House_{i+1:02}', (x,hill(x,z),z), parent)
    h.rotation_euler.z = (.28, -.24, .1, -.12)[i%4]
    h.scale = (1.18+i%3*.14,) * 3
    wall = [mat('House rose','b2636d'),mat('House mint','6e9b91'),mat('House berry','855673'),
            mat('House biscuit','caa190'),mat('House blue','758eab')][i%5]
    beamwood = mat('Window trim','5e475b')
    snow = mat('Roof frosting','f3f7fd')
    plank = mat('Door wine','664057')
    gold = mat('Amber windows','ffbc58',glow=2.0)
    roof = mat('Roof plum','615270')
    box('Main plaster', (0,.92,0), (2.15,1.84,1.77), wall, h, .075)
    gable('Gable', 1.76, 1.13,.92, 1.06, roof,h)
    gable('Snow roof', 1.83, 1.28,1.06, 1.07, snow,h)
    gable('Timber front', 1.84, 1.115,1.069, .918, wall,h)
    for s in (-1,1):
        beam('Snowy bargeboard',(s*1.30,1.84,1.07),(0,2.945,1.07),.095,snow,h,5)
        for j in range(4):
            ball('Eave light',(s*(.19+j*.3),2.63-.25*j,1.107),(.046,.064,.046),gold,h,4,2)

    for side in (-1,1):
        beam('Eaves', (side*1.29,1.82,-1.08),(side*1.29,1.82,1.08),.063,roof,h)
        bx=side*.72
        box('Window frame',(bx,.99,.907),(.48,.67,.086),beamwood,h)
        box('Lit window',(bx,1.01,.96),(.38,.52,.045),gold,h)
        box('Window mullion',(bx,1.01,.991),(.041,.53,.045),beamwood,h)
        box('Window sash',(bx,1.02,.991),(.39,.043,.045),beamwood,h)
        box('Snowy ledge',(bx,.72,1.0),(.56,.08,.19),snow,h)
    box('Side window', (1.08,1.02,.12),(.061,.58,.52),gold,h)
    box('Front door',(0,.54,.91),(.52,1.04,.11),plank,h,.05)
    ball('Brass knob',(.16,.47,.99),(.045,.045,.035),gold,h,6,3)
    box('Doorstep',(0,.1,1.05),(.75,.2,.53),snow,h)
    cone('Attic window',(0,2.17,1.079),.204,.055,gold,h,8,tip=1).rotation_euler.x = math.pi/2
    box('Chimney',(.64,2.49,-.48),(.32,.84,.37),plank,h)
    box('Chimney snow',(.64,2.93,-.48),(.45,.12,.48),snow,h)
    if i in (0,2,3,6):
        smoke = mat('Pale chimney smoke','a8b9d4')
        for j in range(2):
            puff = ball(f'Smoke_{i}_{j}', (.64+j*.1,3.13+j*.24,-.48),(.11+j*.06,.10+j*.045,.09+j*.06), smoke,h,7,4)
            wave(puff,'location',[3.13+j*.24,3.26+j*.24,3.18+j*.24,3.1+j*.24,3.13+j*.24],2)


def lantern(x, z, parent):
    h = hill(x,z)
    post = mat('Wrought iron','494357')
    golden = mat('Lantern glass','ffb954',glow=2.6)
    snow = mat('Roof frosting','f3f7fd')
    cone('Lamp post', (x,h+.66,z),.05,1.31,post,parent,7,tip=.83)
    cone('Foot', (x,h+.09,z),.16,.18,post,parent,7,tip=.8)
    box('Lantern', (x,h+1.42,z),(.22,.29,.22),golden,parent)
    cone('Lantern hood',(x,h+1.61,z),.20,.15,post,parent,6)
    cone('Dusting',(x,h+1.69,z),.123,.07,snow,parent,6)
    for side in (-1,1):
        beam('Frame',(x+.113*side,h+1.26,z+.11),(x+.113*side,h+1.56,z+.11),.014,post,parent,4)
    cone('Lamp base',(x,h+1.249,z),.16,.085,post,parent,6,tip=.92)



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
    terrain = mat('Alpine snow','dce7fc')
    rng = random.Random(1206)
    points, faces = [], []
    # Place the hill under the sleigh, leaving a continuous level promenade.
    cuts = [-44,-26,-24]+[-23.5+i*.5 for i in range(16)]+[-15.85,44]
    for z in (-46,24):
        for x in cuts:
            points.append((x,hill(x,z)-.014,z))
    for i in range(len(cuts)-1):
        faces.append((i,i+len(cuts),i+len(cuts)+1,i+1))
    mesh('Snowfield',points,faces,terrain,village)
    mountains = [mat('Distant lilac','766394'),mat('Distant blue','536c9a')]
    for i in range(17):
        ridge(-44+i*5.6,-24-(i%2)*7,rng.uniform(5.4,9.6),mountains[i%2],terrain,village,rng)
    for i,(x,z) in enumerate(LAYOUT['houses']):
        cottage(i,x,z,village)
    for i,(x,z) in enumerate(LAYOUT['pines']):
        pine(f'Tree_Pine_{i+1:02}',x,z,rng.uniform(2.15,3.72),village)
    # Overlapping layers of distant spruce give the ridgeline scale.
    forest = mat('Forest','345270')
    for i in range(80):
        x,z = rng.uniform(-37,36),rng.uniform(-18,-9.7)
        h = rng.uniform(1.8,5.1)
        cone('Forest fir',(x,h*.47,z),h*.31,h,forest,village,5)
    for x,z in LAYOUT['lamps']:
        lantern(x,z,village)
    for i in range(46):
        x,z = rng.uniform(-27,28),rng.uniform(-4.8,-2.8)
        if abs(x+1) < 4.3 and z> -3.8:
            continue
        r=rng.uniform(.43,1.45)
        ball('Snow drift',(x,hill(x,z)-.13,z),(r,r*.52,r*.73),terrain,village,6,3)
    wire = mat('Lantern cable','5c4554')
    bulbs = mat('Festoon amber','ffb965',glow=2.5)
    for x,z,end,far in [(-23.4,-2.1,-17.8,-2.45),(-16.4,-3.5,-11.5,-4.9),
                         (-11.5,-4.9,-5.5,-3.3),(-5.5,-3.3,-.2,-5.3),
                         (-.2,-5.3,5.2,-3.9),(5.2,-3.9,13,-4.1),(13,-4.1,19.25,-3.12)]:
        coords = []
        for j in range(15):
            t=j/14
            px=x+(end-x)*t
            py=3.16+hill(x,z)*(1-t)+hill(end,far)*t-.77*math.sin(math.pi*t)
            coords.append((px,py,z+(far-z)*t))
        for a,b in zip(coords,coords[1:]):
            x1,y1,z1=a
            x2,y2,z2=b
            mesh('Cottage festoon',[(x1,y1-.012,z1),(x2,y2-.012,z2),(x2,y2+.012,z2),(x1,y1+.012,z1)],[(0,1,2,3)],wire,village)
        for px,py,pz in coords:
            ball('Festoon bulb',(px,py-.07,pz),(.065,.087,.065),bulbs,village,4,2)
    return village


if __name__ == '__main__':
    reset()
    build()
    export('village')
