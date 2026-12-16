"""Original fleet. Front faces +x. Every fleet member has four physical views."""
def tires(x,y,z,r):
    for s in (-1,1):
        a=s*y
        rod(black,x,a*.74,z,x,a,z,r,20)
        rod(al,x,a,z,x,a*1.05,z,r*.53,14)
        rod(steel,x,a*1.05,z,x,a*1.07,z,r*.28,12)
def lorry():
    for x in [.264,-.214,-.333]:tires(x,.151,.065,.065)
    box(char,0,0,.068,.856,.248,.062)
    box(white,.274,0,.125,.267,.299,.099)
    box(glass,.274,0,.224,.262,.294,.116)
    box(white,.269,0,.34,.26,.31,.023)
    box(cyan,.388,0,.216,.043,.303,.023)
    box(rubber,.413,0,.135,.017,.166,.077)
    box(steel,.42,0,.091,.014,.304,.033)
    box(silver,-.158,0,.142,.573,.318,.278)
    for sign in (-1,1):
        y=.16*sign
        box(white,.192,y*.917,.223,.051,.015,.12)
        box(cyan,-.163,y,.162,.564,.01,.074)
        box(blue,-.163,y,.239,.562,.01,.025)
        for i in range(3):
            box(al,-.267+.039*i,y,.305,.031,.015,.06)
        box(light,.414,y*.72,.146,.02,.049,.038)
        box(red,-.445,y*.74,.158,.014,.061,.027)
        box(amber,.29,.04*sign,.365,.051,.053,.021)
def pickup():
    for x in (-.216,.186):tires(x,.139,.064,.064)
    box(char,0,0,.077,.624,.227,.039)
    box(safety,0,0,.106,.631,.272,.071)
    box(safety,.032,0,.175,.281,.28,.037)
    box(glass,.045,0,.212,.215,.266,.102)
    box(amber,.045,0,.314,.221,.274,.018)
    box(safety,.115,0,.178,.337,.271,.045)
    box(steel,.317,0,.107,.024,.257,.036)
    box(black,-.217,0,.179,.184,.234,.012)
    for s in (-1,1):
        y=.132*s
        box(light,.312,.113*s,.144,.021,.041,.028)
        box(al,.035,y,.211,.021,.013,.112)
        box(white,0,y*1.036,.134,.621,.008,.02)
        box(red,-.314,.111*s,.124,.016,.041,.038)
        box(warm,.02,.056*s,.336,.032,.069,.033)
        box(white,-.221,y,.177,.167,.022,.03)
def lift():
    for x in [-.251,.048]:tires(x,.161,.081,.082)
    box(amber,-.098,0,.093,.478,.322,.162)
    box(black,-.241,0,.193,.134,.316,.153)
    box(char,-.148,0,.247,.039,.157,.179)
    box(black,-.097,0,.247,.138,.161,.026)
    for j in (-1,1):
        rod(steel,-.256,.134*j,.322,-.256,.134*j,.555,.017)
        rod(steel,.097,.134*j,.235,.097,.134*j,.555,.017)
        box(char,.155,.129*j,.028,.037,.036,.608)
        box(steel,.291,.129*j,.119,.298,.04,.034)
        box(warm,-.163,.105*j,.573,.047,.044,.054)
    box(amber,-.076,0,.522,.405,.332,.049)
    box(concrete,.308,0,.158,.243,.302,.251)
    for i in [-1,1]:box(steel,.31,.085*i,.41,.243,.028,.011)
def orientation(fn,turn):
    def body():
        fn()
        for i,(x,y,z) in enumerate(V):
            a=-turn*pi/2
            V[i]=(x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z)
    return body
traffic=[orientation(fn,t) for fn in (lorry,pickup,lift) for t in range(4)]
