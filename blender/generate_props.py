"""Scene pieces for each chapter. The browser supplies personalized photos and type."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from primitives import LAYOUT, ball, beam, box, cone, export, group, line_mesh, mat, reset, wave
from generate_snowman import build as snowman


def sled(x=0,y=0,z=0):
    obj=group('Sled',(x,y,z))
    bob=group('Sled_Bob',parent=obj)
    wood=mat('Sled red','b94c62')
    gold=mat('Sled runners','c79069',metal=.28)
    dark=mat('Sled seat','85435a')
    for s in (-1,1):
        box('Runner',(s*.43,.08,0),(.092,.116,1.52),gold,bob,.025)
        beam('Curled runner',(s*.43,.09,.71),(s*.43,.24,.96),.053,gold,bob)
        box('Brace',(s*.43,.22,0),(.11,.30,.17),wood,bob,.025)
    for x in (-.35,-.18,0,.18,.35):
        box('Painted slat',(x,.37,-.04),(.151,.10,1.42),wood,bob,.022)
    box('Seat cushion',(0,.444,-.15),(.80,.075,.66),dark,bob,.041)
    wave(bob,'location',[0,.035,0,.025,0],2)
    return obj


def sign():
    x,z=LAYOUT['sign']
    root=group('Sign_Welcome',(x,0,z))
    wood=mat('SignMat','82432e')
    gold=mat('Sign edging','fabe69')
    snow=mat('Roof frosting','f3f7fd')
    for s in (-1,1):
        box('Post',(s*1.29,1.23,0),(.17,2.55,.18),wood,root,.026)
        ball('Post snow',(s*1.29,2.49,0),(.129,.058,.131),snow,root,8,4)
    box('Framed sign',(0,2.01,0),(3.26,1.18,.19),gold,root,.084)
    box('Sign board',(0,2.01,.105),(3.1,1.02,.07),wood,root,.048)
    for side in (-1,1):
        ball('Snow foot',(1.27*side,.06,0),(.52,.24,.47),snow,root,8,5)
        for j in range(3):
            ball('Red berries',(1.27*side+j*.088-.09,2.71+(j%2)*.1,.09),(.078,.082,.07),mat('Red berries','cc3052'),root,8,5)
        for j in range(2):
            leaf = ball('Holly',(1.27*side+.16*(-1)**j,2.74,.06),(.18,.067,.05),mat('Holly','2e8254'),root,7,4)
            leaf.rotation_euler.y=.54*(-1)**j
    box('Snow cap',(0,2.612,0),(3.29,.14,.27),snow,root,.06)


def memory_lane():
    x,z=LAYOUT['wall']
    root=group('Memory_Lane',(x,0,z))
    pine=mat('Memory fence','875047')
    snow=mat('Roof frosting','f3f7fd')
    twine=mat('Memory twine','f4c58e',glow=.12)
    for i in range(11):
        x=(i-5)*.39
        box('Fence slat',(x,1.32,0),(.37,2.65,.16),pine,root,.035)
        box('Frost',(x,2.66,0),(.39,.132,.24),snow,root,.046)
    for y in (.46,2.33):
        box('Fence crossrail',(0,y,.134),(4.46,.13,.13),pine,root,.024)
    coords=[(i*.25,2.38+.175*(i/8)**2,.27) for i in range(-8,9)]
    for j,(u,v,w) in enumerate(coords):
        if j%2==1:
            ball('Lane light',(u,v+.12,w),(.05,.061,.05),mat('Festoon amber','ffb965',glow=2.5),root,7,4)
    line_mesh('Memory cord',list(zip(coords,coords[1:])),twine,root,.026)


def mailbox():
    x,z=LAYOUT['mailbox']
    root=group('Mailbox',(x,0,z))
    wood=mat('SignMat','82432e')
    red=mat('Mailbox red','d93648')
    letter=mat('Envelope gold','ffe1a5',glow=.25)
    slot=mat('Letter slot','593646')
    box('Mailbox post',(0,.51,0),(.20,1.02,.2),wood,root,.033)
    box('Red mailbox',(0,1.27,0),(.88,.64,.63),red,root,.14)
    ball('Snowy mailbox',(0,1.58,0),(.44,.107,.32),mat('Roof frosting','f3f7fd'),root,12,6)
    box('Letter slot',(0,1.36,.321),(.51,.091,.025),slot,root,.024)
    box('Letter handle',(0,1.17,.338),(.17,.036,.056),letter,root,.018)
    box('Flag',(.47,1.55,-.03),(.052,.43,.074),letter,root,.013)
    box('Flag tip',(.47,1.78,.058),(.052,.147,.216),red,root,.015)


def pond():
    x,z=LAYOUT['pond']
    r=group('Pond_Ice',(x,0,z))
    snow=mat('Roof frosting','f3f7fd')
    ice=mat('Pond ice','549ecf',glow=.09,roughness=.47,metal=.17)
    cone('Snow bank',(0,-.078,0),4.4,.145,snow,r,32,tip=1,ellipse=.79)
    cone('Frozen surface',(0,.001,0),4.24,.09,ice,r,32,tip=1,ellipse=.79)
    for j in range(36):
        a=j*math.tau/36
        x,z=math.cos(a)*4.33,math.sin(a)*3.41
        ball('Ice bank',(x,0,z),(.36,.19+.053*math.cos(a*4),.30),snow,r,7,4)
        if j%2==0:
            ball('Lake light',(x,.19,z),(.065,.07,.065),mat('Festoon amber','ffb965',glow=2.5),r,6,4)
    sheen=mat('Pond shimmer','bbe9f3',glow=.16)
    for a,b in [((-2.4,.05,-1.5),(-3.4,.05,-.43)),((2.1,.05,1.82),(3,.05,1.16)),((-1.8,.05,2.05),(-3,.05,1.4))]:
        line_mesh('Ice fleck',[(a,b)],sheen,r,.02)


def market():
    x,z=LAYOUT['market']
    r=group('Chocolate_Market',(x,0,z))
    cream=mat('Awning cream','fff2df')
    rose=mat('Awning raspberry','c45971')
    teal=mat('Awning teal','519388')
    wood=mat('Stall wood','986674')
    cocoa=mat('Hot chocolate','75444d')
    twine=mat('Lantern cable','654957')
    gold=mat('Festoon amber','ffe1a2',glow=1.4)
    for i,s in enumerate((-1,1)):
        stall=group(f'Market_Stall_{i+1:02}',(s*1.54,0,0),r)
        box('Stall counter',(0,.49,0),(2.38,.99,.99),wood,stall,.057)
        box('Cream countertop',(0,1.02,0),(2.51,.126,1.13),cream,stall,.031)
        for j in range(-4,5):
            box('Counter panel',(j*.257,.49,.511),(.228,.82,.033),rose if i==0 else teal,stall,.014)
        for y in (.11,.88):
            box('Counter trim',(0,y,.543),(2.31,.045,.032),cream,stall)
        box('Stall back',(0,1.75,-.49),(2.39,1.53,.074),wood,stall,.028)
        for u in (-1,1):
            box('Support post',(u*1.10,1.73,.39),(.106,1.60,.115),wood,stall,.021)
        for j in range(9):
            x=(j-4)*.29
            stripe=cream if j%2 else (rose if i==0 else teal)
            box('Scalloped awning',(x,2.58,.01),(.29,.11,1.27),stripe,stall,.02).rotation_euler.x=.108
            box('Valance',(x,2.44,.63),(.29,.22,.071),stripe,stall,.028)
        for j in range(2):
            x=(j-.5)*.55
            cone('Cocoa cup',(x,1.225,.44),.105,.29,rose if j==0 else teal,stall,10,tip=1.21)
            cone('Chocolate',(x,1.375,.44),.11,.02,cocoa,stall,10,tip=1)
            for side in (-1,1):
                ball('Marshmallow',(x+side*.035,1.393,.44),(.035,.023,.039),cream,stall,7,4)
            cone('Cup handle',(x+.13,1.24,.44),.064,.056,cream,stall,8,tip=1).rotation_euler.x=math.pi/2
    coords=[(j*.32,2.8-.35*math.cos(j*math.pi/20),.73) for j in range(-10,11)]
    line_mesh('Market string',list(zip(coords,coords[1:])),twine,r,.017)
    for x,y,z in coords:
        ball('Market light',(x,y-.06,z),(.048,.071,.048),gold,r,7,3)
    beam('Bell cord',(0,2.46,.69),(0,2.06,.69),.018,twine,r)
    ball('Bell clapper',(0,1.89,.69),(.067,.078,.067),gold,r,8,4)
    cone('Market_Bell',(0,2.01,.69),.16,.24,gold,r,12,tip=.51)


def build():
    sled(-2,0,13)
    sign()
    memory_lane()
    mailbox()
    pond()
    market()
    snowman()


if __name__ == '__main__':
    reset()
    build()
    export('props')
