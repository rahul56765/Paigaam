"""Two original wool-clad avatars and a golden dog. Front is +Z in the viewer."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from primitives import ball, beam, cone, export, group, line_mesh, mat, reset, wave


def elf(name, feminine=False, xyz=(0,0,0)):
    root = group(name, xyz)
    skin = mat('Skin girl' if feminine else 'Skin boy', 'e8ac90' if feminine else 'cb8d70')
    hair = mat('Chestnut hair','58394b')
    eyes = mat('Eyes','312435')
    blush = mat('Blush','ed8a89')
    mouth = mat('Smile','924d58')
    hat = mat('HatMatGirl' if feminine else 'HatMat', 'df657a' if feminine else '448e86')
    coat = mat('SweaterMatGirl' if feminine else 'SweaterMat', 'b64b64' if feminine else '3b7469')
    scarf = mat('Pearl scarf' if feminine else 'Mustard scarf','fff1df' if feminine else 'f9ba73')
    pants = mat('Wool trousers','5d485b' if feminine else '765048')
    boot = mat('Winter boots','412e45')
    ball('Wool coat',(0,.83,0),(.275,.34,.173),coat,root,9,5)
    ball('Head',(0,1.31,.025),(.23,.244,.214),skin,root,10,6)
    ball('Crown of hair',(0,1.39,-.042),(.239,.225,.203),hair,root,9,5)
    ball('Knit cap',(0,1.52,-.018),(.251,.173,.232),hat,root,9,5)
    cone('Cap cuff',(0,1.478,-.01),.249,.096,hat,root,10,tip=.98,ellipse=.93)
    ball('Pom pom',(0,1.685,-.034),(.078,.073,.08),scarf,root,7,4)
    cone('Scarf wrap',(0,1.091,.013),.199,.129,scarf,root,10,tip=.88,ellipse=.81)
    tail = ball('Scarf tail',(.132,.95,.151),(.059,.17,.036),scarf,root,7,4)
    tail.rotation_euler.y = -.22
    for s in (-1,1):
        ball('Eye',(s*.091,1.323,.217),(.025,.035,.016),eyes,root,6,3)
        ball('Cheek',(s*.145,1.253,.195),(.043,.020,.013),blush,root,6,3)
        if feminine:
            ball('Hair curl',(s*.196,1.267,-.014),(.060,.171,.108),hair,root,7,4)
        beam('Coat sleeve',(s*.206,.98,.008),(s*.34,.706,.039),.082,coat,root,7)
        ball('Mitten',(s*.348,.696,.052),(.084,.09,.074),hat,root,7,4)
        leg = group(('L' if s < 0 else 'R')+' Leg', (s*.123,.54,0),root)
        cone('Trouser',(0,-.19,0),.093,.40,pants,leg,7,tip=1.12)
        ball('Boot',(0,-.475,.057),(.111,.067,.157),boot,leg,7,4)
        wave(leg,'rotation_euler',[0,s*.39,0,-s*.39,0],0)
    line_mesh('Smile',[((-.049,1.247,.223),(0,1.228,.231)),((0,1.228,.231),(.049,1.247,.223))],mouth,root,.008)
    return root


def dog(xyz=(0,0,0)):
    root=group('Dog_Yellow',xyz)
    gold=mat('Golden dog','e7ac67')
    cream=mat('Dog muzzle','f9d69e')
    ears=mat('Dog ears','a96355')
    eyes=mat('Eyes','312435')
    collar=mat('Dog collar','9e4e68')
    ball('Pup body',(0,.31,-.062),(.165,.16,.29),gold,root,9,5)
    ball('Pup head',(0,.452,.166),(.15,.142,.137),gold,root,9,5)
    ball('Muzzle',(0,.404,.267),(.098,.066,.087),cream,root,7,4)
    ball('Nose',(0,.437,.34),(.036,.024,.026),eyes,root,7,3)
    cone('Collar',(0,.32,.153),.123,.056,collar,root,8,tip=.91,ellipse=.87)
    for s in (-1,1):
        ear=ball('Floppy ear',(s*.124,.418,.151),(.051,.124,.083),ears,root,7,4)
        ear.rotation_euler.y=-s*.22
        ball('Pup eye',(s*.063,.482,.277),(.018,.022,.013),eyes,root,6,3)
        for z in (-.226,.12):
            ball('Paw',(s*.097,.116,z),(.052,.112,.053),gold,root,6,3)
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
