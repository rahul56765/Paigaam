"""A snowman with a tintable scarf, a carrot and a candy-button coat."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from primitives import LAYOUT, ball, beam, box, cone, export, group, mat, reset, wave


def build():
    x,z=LAYOUT['snowman']
    root=group('Snowman',(x,0,z))
    snow=mat('Snowman snow','edf5fb')
    coal=mat('Coal','443950')
    twig=mat('Twigs','806158')
    scarf=mat('ScarfMat','b94b67')
    hat=mat('Snowman hat','3d4d68')
    nose=mat('Carrot','ef9356')
    gold=mat('Cinnamon button','d5917d')
    ball('Snowball base',(0,.44,0),(.64,.49,.61),snow,root,16,9)
    ball('Snowball middle',(0,1.03,0),(.51,.45,.48),snow,root,14,8)
    ball('Snowball head',(0,1.58,.025),(.40,.39,.37),snow,root,14,8)
    cone('Snowman scarf',(0,1.295,0),.434,.154,scarf,root,14,tip=.96,ellipse=.94)
    box('Scarf fringe',(.235,1.11,.379),(.19,.41,.071),scarf,root,.028).rotation_euler.y=-.2
    for s in (-1,1):
        ball('Coal eye',(s*.141,1.644,.36),(.038,.048,.030),coal,root,8,4)
        beam('Twig arm',(s*.42,1.035,0),(s*.89,1.45,.08),.035,twig,root)
        beam('Twig finger',(s*.78,1.35,.063),(s*.83,1.58,.08),.025,twig,root)
    cone('Carrot nose',(0,1.566,.455),.083,.263,nose,root,9).rotation_euler.x=math.pi/2
    for i in range(-2,3):
        ball('Coal smile',(i*.051,1.46+i*i*.012,.365),(.022,.022,.019),coal,root,6,3)
    for y in (.78,.99,1.15):
        ball('Sugared button',(0,y,.478),(.032,.032,.026),gold,root,7,4)
    cone('Hat brim',(0,1.87,0),.428,.084,hat,root,12,tip=.96)
    cone('Top hat',(0,2.012,-.014),.247,.27,hat,root,12,tip=.87)
    cone('Hat band',(0,1.928,-.014),.25,.067,scarf,root,12,tip=.99)
    wave(root, 'rotation_euler', [0,.09,0,-.09,0], 1)
    return root


if __name__ == '__main__':
    reset()
    build()
    export('snowman')
