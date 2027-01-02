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
    def decorate(id,make):
        before=set(parts);make()
        for name in sorted(set(parts)-before):
            parts[id]['nodes'].extend(parts.pop(name)['nodes']);details.pop(name)
    # New owner side views resolve the continuous roof arc and triangular rear quarter glass.
    def roof_height(z):return 14.12+.35*math.sin(math.pi*(z+24.8)/11.4)
    def roof():
        geometry={0:([],[]),1:([],[])}
        for j in range(44):
            z0=-13.4-j*11.4/44;z1=z0-11.4/44
            for k in range(40):
                u0=k/20-1;u1=(k+1)/20-1
                midz=(z0+z1)/2;midu=(u0+u1)/2
                mat=1 if -19.9<midz<-14.9 and abs(midu)<.69 else 0
                vertices,faces=geometry[mat];n=len(vertices)
                vertices.extend([[7.18*u,roof_height(z)+.29*(1-u*u),z] for z,u in [(z0,u0),(z0,u1),(z1,u1),(z1,u0)]])
                faces.append([n,n+1,n+2,n+3])
        for mat,(vertices,faces) in geometry.items():add('roof_panel_'+str(mat),'Techo con techo solar',vertices,faces,mat)
        ellipsoid('roof_antenna_base','Base de antena',[0,14.35,-25],[.24,.07,.5],0,rings=8,sectors=16)
        panel('roof_antenna_fin','Antena de techo',[[0,14.35,-24.6],[0,15.05,-25.2],[0,14.35,-25.6]])
    replace('roof',roof)
    def roof_lining():
        light=next(i for i,m in enumerate(MATERIALS) if m[0]=='light_headliner')
        for j,(x0,x1,z0,z1) in enumerate([(-7.1,-5,-13.7,-24.3),(5,7.1,-13.7,-24.3),(-5,5,-13.7,-14.9),(-5,5,-19.9,-24.3)]):
            panel('headliner' if j==0 else 'lining_'+str(j),'Revestimiento alrededor del techo solar',[[x0,13.75,z0],[x1,13.75,z0],[x1,13.75,z1],[x0,13.75,z1]],light)
        ellipsoid('overhead_console','Consola de iluminación del techo',[0,13.55,-14.3],[1.05,.18,.55],light,rings=10,sectors=24)
    replace('headliner',roof_lining)
    def rear_trim():
        for j in range(4):torus('rear_emblem_'+str(j),'Aro de emblema posterior',[(j-1.5)*.58,8.04,-40.18],.4,.045,3,'body','z')
        tube('trunk_lip','Borde superior de tapa de baúl',[[-8,8.38,-39.5],[-4,8.48,-39.9],[0,8.5,-40.04],[4,8.48,-39.9],[8,8.38,-39.5]],.07,0)
    decorate('trunk_lid',rear_trim)
    for side,s in [('left',1),('right',-1)]:
        def window(front,side=side,s=s):
            rows=[]
            for j in range(33):
                t=j/32
                z=(-8.15-10*t) if front else (-18.55-11.15*t)
                if front:
                    top=9.1+5.12*min(1,t/.57)
                else:
                    top=9.15+5.04*(1-max(0,(t-.5)/.5)**1.1)
                bottom=9.05+.07*math.sin(t*math.pi)
                top=max(bottom+.05,top)
                rows.append([[s*(8.35-(y-bottom)/5.2*1.17),y,z] for y in [bottom+(top-bottom)*k/12 for k in range(13)]])
            surface(('front_' if front else 'rear_')+'curved_glass_'+side,'Cristal lateral curvo',rows,1)
            if not front:
                tube('quarter_divider_'+side,'Separación de cristal fijo',[[s*8.35,9.08,-25.65],[s*7.75,11.8,-25.65]],.075,4)
        replace('glass_front_'+side,lambda:window(True))
        replace('glass_rear_'+side,lambda:window(False))
        def trim(side=side,s=s):
            pts=[]
            for j in range(33):
                t=j/32;z=-8.15-10*t;y=9.1+5.12*min(1,t/.57)
                pts.append([s*(8.35-(y-9.05)/5.2*1.17),y+.04,z])
            for j in range(1,33):
                t=j/32;z=-18.15-11.55*t;y=9.15+5.04*(1-max(0,(t-.5)/.5)**1.1)
                pts.append([s*(8.35-(y-9.05)/5.2*1.17),y+.04,z])
            pts += [[s*8.35,9.02,-29.7],[s*8.35,9.02,-8.15],pts[0]]
            tube('curved_trim_'+side,'Marco cromado curvo',pts,.055,3)
        replace('window_trim_'+side,trim)
        def rear_lamp(side=side,s=s):
            outline=[[s*4.55,7.1,-40.13],[s*8.45,7.12,-39.18],[s*8.52,8.6,-38.96],[s*4.3,8.48,-39.98]]
            panel('tail_shell_'+side,'Óptica trasera roja',outline,6)
            for j in range(2):
                y=7.48+j*.46
                tube('tail_guide_'+side+str(j),'Guía interior de luz trasera',[[s*4.7,y,-40.16],[s*6.1,y+.1,-39.88],[s*8.22,y+.13,-39.35]],.055,6,segments=8)
            tube('tail_reverse_'+side,'Franja clara de luz trasera',[[s*4.7,7.92,-40.18],[s*6.05,7.97,-39.88],[s*8.2,8.03,-39.36]],.065,5,segments=8)
        replace('taillight_'+side,rear_lamp)
    # Dashboard seen straight-on: a broad wood fascia around long horizontal vents.
    def fascia():
        surface('wood_fascia','Moldura ancha marrón',[[[x,7.15+(j/8)*.8,-10.72+.24*(x/7.8)**2] for x in [-7.8+k*15.6/40 for k in range(41)]] for j in range(9)],next(i for i,m in enumerate(MATERIALS) if m[0]=='brown_wood'),'cabin')
    replace('dashboard_wood',fascia)
    def vents():
        for side,s in [('left',1),('right',-1)]:
            panel('dash_vent_'+side,'Aireador central',[[s*.4,7.25,-10.98],[s*3.4,7.25,-10.98],[s*3.4,8.05,-10.98],[s*.4,8.05,-10.98]],4,'cabin')
            for j in range(5):tube('dash_louver_'+side+str(j),'Lama de aireador',[[s*.45,7.32+j*.14,-11.02],[s*3.35,7.32+j*.14,-11.02]],.025,8,'cabin')
        panel('hazard_button','Botón central de emergencia',[[-.25,7.3,-11.03],[.25,7.3,-11.03],[.25,7.98,-11.03],[-.25,7.98,-11.03]],4,'cabin')
        panel('hazard_triangle','Triángulo de emergencia',[[-.13,7.5,-11.05],[.13,7.5,-11.05],[0,7.8,-11.05]],6,'cabin')
    decorate('dashboard',vents)
    def display():
        panel('mmi_screen','Pantalla multimedia desplegada',[[-1.6,8.65,-9.65],[1.6,8.65,-9.65],[1.6,10.5,-9.65],[-1.6,10.5,-9.65]],4,'cabin')
        tube('mmi_border','Marco de pantalla',[[-1.65,8.6,-9.67],[-1.65,10.55,-9.67],[1.65,10.55,-9.67],[1.65,8.6,-9.67],[-1.65,8.6,-9.67]],.045,3,'cabin')
    replace('rmc_display',display)
    parts['rmc_display']['name']='Pantalla multimedia desplegada'
    details['rmc_display']['does']='Pantalla retráctil representada desplegada según la nueva foto del propietario. La imagen anterior también la muestra recogida; no se reproduce contenido privado de las pantallas.'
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
