"""Original campus structures and scale models. Turns are baked by atlas.py."""
def plinth():
    box(steel,0,0,.002,.942,.942,.023)
    box(concrete,0,0,.025,.931,.931,.021)

def offices(storeys=5):
    plinth()
    w=.759 if storeys==5 else .601
    h=.136*storeys+.065
    box(steel,0,0,.038,w+.055,.776,.054)
    for j in range(storeys):
        z=.086+.136*j
        box(glass2 if j%3==0 else glass,0,0,z,w,.732,.118)
        box(white,0,0,z+.118,w+.055,.776,.019)
        for i in range(7):
            u=(i-3)/7
            for a in (-1,1):
                box(steel,u*w,.371*a,z,.009,.014,.116)
                box(steel,(w/2+.006)*a,u*.732,z,.014,.009,.116)
                if i==j and j>0:box(mint,u*w+w/14,.37*a,z+.082,w/9,.008,.014)
    for a in (-1,1):
        box(white,a*w*.46,.362,.061,.052,.07,h)
        box(silver,-w*.5,.183*a,.061,.062,.085,h)
    box(white,0,0,h+.021,w+.072,.801,.027)
    box(al,0,0,h+.048,w,.739,.016)
    box(char,.104,-.169,h+.064,.305,.325,.051)
    fan(.104,-.169,h+.114,.104)
    vent(-.183,0,h+.064,.126,.56,13)
    box(verdant,.118,.164,h+.064,.252,.25,.018)
    box(white,.121,.407,.219,.38,.155,.021)
    for i in [-1,1]:
        box(silver,.121+i*.179,.46,.046,.014,.013,.18)
        box(glass2,.121+i*.061,.381,.06,.106,.016,.111)
    for i in range(3):
        box(concrete,-.302+i*.053,.413,.052,.039,.073,.04)
        cyl(verdant,-.302+i*.053,.413,.08,.033,.094,.01)

def hall(tier=1):
    plinth()
    h=[0,.34,.507,.719][tier]
    accent=[concrete,blue,cyan,aubergine][tier]
    box(steel,0,-.013,.045,.85,.796,h-.045)
    box(white,0,-.042,.08,.87,.783,h-.08)
    if tier>1:
        box(glass,0,0,.154,.873,.727,h-.219)
    for a in [-1,1]:
        for i in range(10):
            box(silver,.434*a,.276-.072*i,.092,.018,.015,h-.103)
            box(al,.373-.081*i,-.431,.079,.018,.013,h-.09)
        for i in range(5):
            box(steel,.449*a,.029-.057*i,.136,.016,.038,.117)
        box(accent,.436*a,-.035,h-.083,.029,.781,.057)
        box(white,.363*a,.375,.046,.103,.099,h-.056)
        box(accent,.364*a,.428,.174,.077,.011,h-.2)
    box(white,0,-.028,h,.899,.834,.03)
    box(al,0,-.028,h+.03,.823,.768,.017)
    box(char,0,.389,.057,.59,.041,.178)
    for i in [-1,0,1]:
        box(silver,i*.18,.414,.072,.144,.022,.13)
        for j in range(5):box(steel,i*.18,.428,.084+j*.024,.142,.01,.007)
        box(warm,i*.18,.427,.221,.076,.013,.008)
    box(accent,0,.415,.25,.584,.092,.025)
    box(glass,0,.379,.278,.58,.04,h-.281)
    if tier>1:
        for i in range(7):box(silver,(i-3)*.079,.404,.278,.014,.018,h-.287)
    for j in range(1 if tier==1 else 2):
        y=j*.257-.231
        box(silver,.11,y,h+.049,.468,.244,.079)
        for x in [-.004,.223]:fan(x,y,h+.127,.087)
    vent(-.254,-.088,h+.049,.158,.546,15)
    for j in [-1,1]:
        y=.254+.029*j
        tubes(cyan if j>0 else safety,(-.175,-.257,h+.05),(-.175,-.257,h+.091),(-.175,y,h+.091),(.315,y,h+.091),(.315,y,h+.049),r=.013)
    if tier==3:
        cyl(steel,-.326,.23,h+.046,.012,.211)
        cyl(warm,-.326,.23,h+.257,.017,.037)
        for y in [-.132,.079]:cyl(al,-.241,y,h+.076,.051,.054)

def wind():
    cyl(concrete,0,0,.008,.194,.03)
    cyl(al,0,0,.038,.114,.084,.082)
    cyl(white,0,0,.122,.065,.764,.034)
    cyl(safety,0,0,.153,.066,.056,.063)
    rod(al,0,-.157,.885,0,.077,.885,.064)
    rod(white,0,-.127,.885,0,.119,.885,.069)
    rod(red,0,.092,.885,0,.118,.885,.071)
    box(steel,.186,.018,.01,.138,.195,.132)
    vent(.186,.018,.142,.11,.17)
def solar():
    for y in [-.29,.015,.32]:
        for x in (-.333,.333):
            box(steel,x,y,.01,.031,.071,.125)
        for j in range(4):
            v=y+.066*(j-1.5)
            z=.177-.024*j
            box(silver,0,v,z-.012,.914,.074,.012)
            for i in range(8):
                x=.112*(i-3.5)
                box(panel if i%3 else glass,x,v,z,.105,.063,.012)
                box(steel,x,v,z+.012,.004,.065,.003)
def generator():
    plinth()
    for x in (-.213,.213):
        box(char,x,0,.068,.387,.797,.264)
        box(amber,x,0,.103,.402,.655,.241)
        for i in range(7):
            box(black,x,.321,.128+i*.026,.286,.028,.009)
            for a in [-1,1]:box(safety,x+.201*a,-.22+i*.069,.133,.012,.013,.145)
        vent(x,.099,.346,.275,.319)
        for j in [-1,1]:
            cyl(steel,x+.084*j,-.26,.339,.042,.266)
            cyl(rubber,x+.084*j,-.26,.605,.031,.005)
            cyl(silver,x+.084*j,-.26,.562,.051,.019)
            box(steel,x+.084*j,.375,.078,.015,.027,.23)

def grid():
    plinth()
    for x in [-.251,.14]:
        box(steel,x,.13,.053,.311,.413,.247)
        for i in range(10):
            box(al,x,-.036+i*.036,.067,.359,.013,.219)
        for j in (-1,0,1):
            y=j*.139+.13
            cyl(char,x,y,.3,.029,.183)
            for i in range(5):cyl(rubber,x,y,.309+i*.029,.053,.014)
            tubes(amber,(x,y,.485),(x+.113,y,.528),(x+.113,-.316,.531),r=.007)
    for a in (-1,1):
        for i in range(6):
            rod(steel,.433*a,-.372,.062+i*.11,.433*a,-.25,.172+i*.11,.009)
        for y in [-.372,-.25]:box(steel,.433*a,y,.048,.022,.023,.697)
    box(al,0,-.316,.683,.915,.065,.048)
    for i in range(3):
        x=i*.27-.27
        cyl(rubber,x,-.316,.522,.021,.162)
        for j in range(6):cyl(red,x,-.316,.584+j*.016,.042,.011)
def tower():
    plinth()
    for x in [-.221,.221]:
        for y in [-.221,.221]:
            cyl(steel,x,y,.04,.218,.1)
            cyl(concrete,x,y,.14,.213,.286,.135)
            cyl(al,x,y,.426,.135,.157,.157)
            cyl(red,x,y,.583,.157,.043,.168)
            cyl(white,x,y,.626,.168,.036,.183)
            fan(x,y,.662,.151)
def post():
    box(steel,-.272,0,.011,.34,.419,.198)
    box(glass2,-.272,0,.209,.34,.419,.157)
    box(amber,-.272,0,.366,.41,.495,.045)
    for x in [-.402,-.122]:
        for y in [-.19,.19]:box(white,x,y,.154,.018,.018,.224)
    for j in range(9):
        box(red if j%2 else white,-.105+j*.066,.093,.181,.066,.026,.037)
    box(safety,.42,.09,.018,.066,.079,.212)
    cyl(warm,.42,.09,.23,.027,.032)
def warehouse():
    plinth()
    box(concrete,0,0,.042,.851,.752,.276)
    for i in range(3):
        x=(i-1)*.255
        box(char,x,.38,.054,.221,.02,.2)
        box(amber,x,.403,.258,.231,.027,.023)
        for j in range(7):box(steel,x,.399,.067+j*.022,.178,.014,.018)
    for j in range(17):
        x=(j-8)*.054
        z=.427-.012*abs(j-8)
        box(al,x,0,.317,.054,.814,z-.317)
        box(silver,x,0,z,.012,.814,.01)
        if j%4==2:
            box(glass,x,-.047,z,.039,.483,.014)
    for i in range(8):box(steel,.432,(i-3.5)*.088,.13,.014,.016,.131)
def research():
    plinth()
    for z in [.058,.224,.39,.556,.722]:
        cyl(glass,0,0,z,.397,.123,n=36)
        cyl(white,0,0,z+.123,.43,.043,n=36)
        for i in range(20):
            a=pi*i/10+z
            cyl(al,.395*cos(a),.395*sin(a),z,.01,.132)
    cyl(verdant,0,0,.888,.379,.022,n=36)
    cyl(white,0,0,.91,.271,.05,n=28)
    cyl(glass2,0,0,.96,.234,.124,.124,n=28)
    cyl(mint,0,0,1.084,.124,.018)
    for i in range(12):
        a=pi*i/6
        rod(white,.235*cos(a),.235*sin(a),.96,.124*cos(a),.124*sin(a),1.084,.008)
campus=[hall,offices,wind,solar,generator,grid,tower,post,warehouse,research,lambda:hall(2),lambda:hall(3)]
