"""Visible owner-photo details. Estimated geometry; no identifiers or photo textures."""
import math
from mesh import objects, parts, details, MATERIALS, add
from forms import tube, torus, panel, surface, ellipsoid

def refine():
    satin=len(MATERIALS);MATERIALS.append(('lamp_chrome',[.52,.55,.58,1],.92,.19))
    lens=len(MATERIALS);MATERIALS.append(('lamp_lens',[.12,.16,.19,1],.65,.12))
    blue=len(MATERIALS);MATERIALS.append(('cap_blue',[.025,.23,.52,1],.05,.34))
    def replace(id,make):
        old=parts[id].copy();desc=details[id].copy();file=old['file']
        objects[file][:]=[o for o in objects[file] if o[0] not in old['nodes']]
        for name in old['nodes']:parts.pop(name,None);details.pop(name,None)
        before=set(parts);make();names=sorted(set(parts)-before)
        nodes=[n for name in names for n in parts[name]['nodes']]
        for name in names:parts.pop(name);details.pop(name)
        old['nodes']=nodes;parts[id]=old;details[id]=desc
    # Owner's black honeycomb grille, preserving the seven selectable grille sections.
    for row in range(7):
        def honey(row=row):
            cy=3.2+row*.54
            for col in range(17):
                cx=(col-8)*.55+(.275 if row%2 else 0)
                if abs(cx)>4.55:continue
                pts=[[cx+.30*math.cos(math.pi/6+k*math.tau/6),cy+.30*math.sin(math.pi/6+k*math.tau/6),9.34] for k in range(7)]
                tube(f'cell_{row}_{col}','Panal de parrilla',pts,.027,4,segments=5)
        replace('grille_slat_'+str(row),honey)
    # Broad sculpted ten-spoke wheels seen in the owner's close-ups, rather than wire spokes.
    for axle,x,z in [('front',8.135,0),('rear',8.09,-29.12)]:
        for side,s in [('left',1),('right',-1)]:
            key=axle+'_'+side
            for j in range(10):
                def spoke(j=j,key=key,s=s,x=x,z=z):
                    angle=j*math.tau/10
                    rows=[]
                    for k in range(13):
                        t=k/12;r=.43+1.69*t;a=angle+.09*t
                        w=.10+.13*math.sin(t*math.pi*.8)
                        rows.append([[s*(x+1.12+.07*math.sin(t*math.pi)-.035*u*u),3.36+r*math.sin(a)+u*w*math.cos(a),z+r*math.cos(a)-u*w*math.sin(a)] for u in [-1,-.5,0,.5,1]])
                    surface('sculpted_'+key+'_'+str(j),'Radio ancho de llanta',rows,3,'running')
                replace('spoke_'+key+'_'+str(j),spoke)
            def rim(key=key,s=s,x=x,z=z):
                torus('outer_'+key,'Labio exterior de llanta',[s*(x+1.10),3.36,z],2.15,.065,3,'running')
                torus('barrel_'+key,'Canal interior de llanta',[s*(x+.72),3.36,z],2.05,.11,3,'running',width=.39)
            replace('rim_'+key,rim)
    # Dark optical housings, chrome reflector bowls and visible projector lenses.
    for side,s in [('left',1),('right',-1)]:
        def lamp(side=side,s=s):
            panel('housing_'+side,'Carcasa oscura de óptica',[[s*5.35,6.35,8.42],[s*7.95,6.55,7.85],[s*8.5,7.65,7.35],[s*5.35,7.5,8.1]],lens)
            for j,(x,y,z) in enumerate([(6.05,6.96,8.38),(7.25,7.12,8.02)]):
                torus('reflector_'+side+str(j),'Reflector de óptica',[s*x,y,z],.37,.065,satin,'body','z')
                ellipsoid('projector_'+side+str(j),'Lente del proyector',[s*x,y,z+.035],[.28,.28,.12],5,rings=12,sectors=24)
        replace('headlight_'+side,lamp)
    # ECS enclosure and sweeping hose: shapes visible in the engine bay, no hidden filter inferred.
    def airbox():
        rows=[]
        for j in range(20):
            t=j/19;z=4.8-8.3*t;outer=-7.7+.5*t;inner=-1.9-2.8*t
            rows.append([[outer+(inner-outer)*u,7.05+.7*t+.18*math.sin(u*math.pi),z] for u in [k/20 for k in range(21)]])
        surface('ecs_shell','Carcasa de admisión ECS',rows, next(i for i,m in enumerate(MATERIALS) if m[0]=='carbon_intake'),'base')
        panel('ecs_wall','Pared de carcasa ECS',[[-7.7,7.05,4.8],[-1.9,7.05,4.8],[-1.9,5.9,4.8],[-7.7,5.9,4.8]],4,'base')
    replace('airbox',airbox)
    def intake():
        pts=[[-5.3,8.3,-2.5],[-5.1,8.6,-3.3],[-4.5,8.8,-4.1],[-3.6,8.9,-4.8],[-2.3,8.8,-5.1],[-1.4,8.7,-4.9]]
        carbon=next(i for i,m in enumerate(MATERIALS) if m[0]=='carbon_intake')
        tube('ecs_hose','Conducto curvo ECS',pts,.66,carbon,'base',24)
        for j,p in enumerate([pts[0],pts[-1]]):torus('ecs_clamp_'+str(j),'Abrazadera visible',p,.67,.055,3,'base','y')
    replace('intake',intake)
    def cover():
        rows=[]
        for j in range(25):
            t=j/24;z=3.0-6.6*t;w=3.65-.65*math.sin(t*math.pi)
            rows.append([[w*u,8.85+.28*(1-u*u)+.12*math.sin(t*math.pi),z] for u in [k/16-1 for k in range(33)]])
        surface('cover_moulding','Cubierta moldeada V6',rows,4,'base')
        for side,s in [('left',1),('right',-1)]:
            rows=[]
            for j in range(16):
                t=j/15;z=1.7-4.4*t
                rows.append([[s*(1.12+1.55*u),9.13+.12*math.sin(t*math.pi)-.10*u,z] for u in [k/10 for k in range(11)]])
            surface('cover_inlay_'+side,'Inserto plateado de cubierta',rows,8,'base')
            for j in range(3):tube('cover_rib_'+side+str(j),'Relieve de cubierta',[[s*1.18,9.18,-.2-j*.6],[s*2.55,9.07,-.65-j*.6]],.045,8,'base')
    replace('engine_cover_front',cover)
    def rear_cover():
        ellipsoid('rear_cover_shell','Cubierta posterior moldeada',[0,8.7,-4.0],[1.8,.25,1.1],4,'base',rings=12,sectors=32)
        for j in range(4):torus('engine_ring_'+str(j),'Aro decorativo',[(j-1.5)*.46,8.96,-4.1],.32,.035,3,'base','y')
    replace('engine_cover_rear',rear_cover)
    def tank():
        power=lambda x:math.copysign(abs(x)**.55,x)
        rows=[]
        for j in range(25):
            a=math.pi*j/24
            rows.append([[6.3+1.2*power(math.sin(a))*power(math.cos(k*math.tau/48)),7+.94*power(math.cos(a)),-4.9+1.35*power(math.sin(a))*power(math.sin(k*math.tau/48))] for k in range(49)])
        surface('tank_shell','Depósito de expansión',rows,9,'base')
        torus('tank_seam','Junta del depósito',[6.3,7,-4.9],1,.045,9,'base','y')
        ellipsoid('tank_cap','Tapón azul',[6.3,8.0,-4.9],[.58,.16,.58],blue,'base',rings=10,sectors=24)
    replace('coolant_tank',tank)
