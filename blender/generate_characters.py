"""Two original wool-clad avatars and a golden dog. Front is +Z in the viewer."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from primitives import ball, beam, cone, export, group, line_mesh, mat, reset, wave


def elf(name, feminine=False, xyz=(0,0,0)):
    root = group(name, xyz)
    skin = mat('Skin girl' if feminine else 'Skin boy', 'ffbd9f' if feminine else 'ec9c76')
    hair = mat('Chestnut hair','412439')
    eyes = mat('Eyes','312435')
    blush = mat('Blush','ed8a89')
    mouth = mat('Smile','924d58')
    hat = mat('HatMatGirl' if feminine else 'HatMat', 'f63752' if feminine else '1cafa7')
    coat = mat('SweaterMatGirl' if feminine else 'SweaterMat', 'c21d43' if feminine else '126963')
    scarf = mat('Pearl scarf' if feminine else 'Mustard scarf','fff1df' if feminine else 'f9ba73')
    pants = mat('Wool trousers','5d485b' if feminine else '765048')
    boot = mat('Winter boots','412e45')
    ball('Wool coat',(0,.83,0),(.294,.359,.19),coat,root,9,5)
    head=group('Beanie',(0,1.371,-.004),root)
    head.scale=(1.32,1.29,1.23)
    for y in (.72,.84,.96):
        ball('Brass button',(0,y,.19),(.027,.027,.021),mat('Coat brass','ffd586',glow=.1),root,6,3)
    ball('Head',(0,0,.025),(.23,.244,.214),skin,head,10,6)
    ball('Crown of hair',(0,.08,-.042),(.239,.225,.203),hair,head,9,5)
    ball('Knit cap',(0,.21,-.018),(.251,.173,.232),hat,head,9,5)
    cone('Cap cuff',(0,.168,-.01),.249,.096,hat,head,10,tip=.98,ellipse=.93)
    ball('Pom pom',(0,.386,-.034),(.078,.073,.08),scarf,head,7,4)
    cone('Hat stripe',(0,.207,-.01),.252,.018,scarf,head,10,tip=.98,ellipse=.93)
    cone('Scarf wrap',(0,1.091,.013),.231,.151,scarf,root,10,tip=.88,ellipse=.81)
    tail = ball('Scarf tail',(.135,.95,.179),(.069,.18,.045),scarf,root,7,4)
    tail.rotation_euler.y = -.22
    for s in (-1,1):
        ball('Fringe',(s*.126,.109,.15),(.103,.037,.036),hair,head,8,4).rotation_euler.y=.31*s
        ball('Ear',(s*.222,-.034,.018),(.048,.057,.05),skin,head,7,4)
        ball('Glint',(s*.091-.008,.026,.238),(.009,.012,.008),scarf,head,6,3)
        ball('Eye',(s*.091,.013,.217),(.026,.034,.022),eyes,head,9,5)
        ball('Cheek',(s*.138,-.052,.184),(.032,.016,.011),blush,head,6,3)
        if feminine:
            ball('Hair curl',(s*.196,-.062,-.014),(.065,.225,.111),hair,head,7,4)
        beam('Coat sleeve',(s*.206,.98,.008),(s*.34,.706,.039),.082,coat,root,7)
        ball('Mitten',(s*.348,.696,.052),(.084,.09,.074),hat,root,7,4)
        leg = group(('L' if s < 0 else 'R')+' Leg', (s*.123,.54,0),root)
        cone('Trouser',(0,-.19,0),.093,.40,pants,leg,7,tip=1.12)
        ball('Boot',(0,-.446,.047),(.112,.103,.146),boot,leg,7,4)
        wave(leg,'rotation_euler',[0,s*.39,0,-s*.39,0],0)
    smile=[(-.047,-.046,.231),(-.026,-.066,.233),(0,-.071,.233),(.026,-.066,.233),(.047,-.046,.231)]
    for a,b in zip(smile,smile[1:]):
        beam('Smile',a,b,.008,eyes,head,5)
    return root


def dog(xyz=(0,0,0)):
    root=group('Dog_Yellow',xyz)
    gold=mat('Golden dog','e7ac67')
    cream=mat('Dog muzzle','f9d69e')
    ears=mat('Dog ears','a96355')
    eyes=mat('Eyes','312435')
    collar=mat('Dog collar','9e4e68')
    ball('Pup body',(0,.31,-.062),(.165,.16,.29),gold,root,9,5)
    ball('Pup head',(0,.452,.166),(.171,.157,.143),gold,root,9,5)
    ball('Muzzle',(0,.404,.267),(.098,.066,.087),cream,root,7,4)
    ball('Nose',(0,.437,.34),(.036,.024,.026),eyes,root,7,3)
    cone('Collar',(0,.32,.153),.123,.056,collar,root,8,tip=.91,ellipse=.87)
    for s in (-1,1):
        ear=ball('Floppy ear',(s*.124,.418,.151),(.051,.124,.083),ears,root,7,4)
        ear.rotation_euler.y=-s*.22
        ball('Pup eye',(s*.063,.482,.277),(.018,.022,.013),eyes,root,6,3)
        for z in (-.226,.12):
            ball('Paw',(s*.097,.116,z),(.062,.128,.067),gold,root,6,3)
    tail=group('Dog_Tail',(0,.334,-.308),root)
    beam('Wagging tail',(0,0,0),(0,.17,-.148),.047,gold,tail,7)
    ball('Tail tip',(0,.174,-.148),(.042,.055,.044),cream,tail,7,4)
    wave(tail,'rotation_euler',[0,.52,0,-.52,0],2)
    return root


def build():
    elf('Avatar_Boy', xyz=(-.45,0,0))
    elf('Avatar_Girl', True, (.45,0,0))
    dog((1,0,.5))


if __name__ == '__main__':
    reset()
    build()
    export('characters')
