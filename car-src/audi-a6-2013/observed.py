"""Owner-photo visual cues, authored geometry only. All dimensions are visual estimates.
No private images, textures, identifiers, hidden hardware or inferred OE numbers.
"""
import math
from mesh import objects, parts, details, MATERIALS, box
from forms import ellipsoid, tube, torus, panel, surface


def build_cabin():
    mats={}
    for name,color,metal,rough in [('black_leather',[.025,.03,.036,1],.02,.56),('brown_wood',[.16,.075,.032,1],.18,.29),('light_headliner',[.58,.56,.50,1],0,.95),('red_coil',[.60,.025,.035,1],.05,.4),('carbon_intake',[.045,.05,.055,1],.15,.34)]:
        mats[name]=len(MATERIALS);MATERIALS.append((name,color,metal,rough))
    leather,wood,light=mats['black_leather'],mats['brown_wood'],mats['light_headliner']
    def group(id,label,nodes,file='cabin',note=None):
        for n in nodes:parts.pop(n,None);details.pop(n,None)
        parts[id]={'name':label,'nodes':nodes,'file':file,'specs':[['Geometría','Estimación visual; no medición ni CAD de la unidad','check']]}
        details[id]={'does':note or 'Detalle visible en las fotos del propietario. Forma simplificada; referencia OE, fijaciones y dimensiones sin verificar.'}
    def shape(id,label,center,radii,mat=leather,file='cabin'):
        if id.startswith(('seat_', 'headrest_', 'rear_headrest_', 'rear_bench', 'rear_backrest')):
            def power(x):return math.copysign(abs(x)**.48,x)
            rows=[]
            for j in range(17):
                a=math.pi*j/16
                rows.append([[center[0]+radii[0]*power(math.sin(a))*power(math.cos(k*math.tau/32)),center[1]+radii[1]*power(math.cos(a)),center[2]+radii[2]*power(math.sin(a))*power(math.sin(k*math.tau/32))] for k in range(33)])
            surface(id,label,rows,mat,file)
        else:ellipsoid(id,label,center,radii,mat,file,rings=12,sectors=24)
    box('floor','Piso de habitáculo',[-7.8,2.8,-32],[7.8,3.05,-8],7,'cabin')
    shape('dashboard','Tablero negro',[0,7.7,-9.1],[8.1,1.05,1.65])
    # Brown decorative fascia and bright trim are observed, not a material/species claim.
    tube('dashboard_wood','Moldura marrón del tablero',[[-7.8,7.5,-10.4],[-2,7.5,-10.8],[2,7.5,-10.8],[7.8,7.5,-10.4]],.21,wood,'cabin')
    tube('dashboard_bright_trim','Filete metálico del tablero',[[-7.8,7.23,-10.4],[-2,7.23,-10.8],[2,7.23,-10.8],[7.8,7.23,-10.4]],.035,3,'cabin')
    box('rmc_display','Pantalla multimedia recogida',[-1.3,8.68,-9.5],[1.3,8.76,-8.95],4,'cabin')
    panel('instrument_cluster','Cuadro de instrumentos',[[2.5,8.4,-10.8],[6.4,8.4,-10.8],[6.4,10.1,-10.8],[2.5,10.1,-10.8]],4,'cabin')
    for x in [3.35,5.5]:torus('gauge_'+str(x),'Aro de instrumento',[x,9.2,-10.86],.64,.035,3,'cabin','z')
    group('instrument_cluster','Cuadro de instrumentos',['instrument_cluster','gauge_3.35','gauge_5.5'])
    box('center_console','Consola central',[-1.3,3.5,-21],[1.3,6.35,-11],leather,'cabin')
    box('console_wood','Moldura marrón de consola',[-1.22,6.35,-18.4],[1.22,6.43,-11.5],wood,'cabin')
    box('console_armrest','Apoyabrazos central negro',[-1.27,6.4,-21],[1.27,6.8,-18.8],leather,'cabin')
    box('rmc_controls','Mando multimedia',[-1,6.44,-17.9],[1,6.52,-15.5],4,'cabin')
    torus('multimedia_dial','Perilla del mando multimedia',[0,6.57,-16.8],.34,.09,3,'cabin','y')
    group('rmc_controls','Mando multimedia',['rmc_controls','multimedia_dial'])
    tube('gear_selector','Selector de transmisión',[[0,6.45,-13.8],[0,7.15,-13.8]],.19,7,'cabin')
    shape('gear_selector_grip','Empuñadura del selector',[0,7.16,-13.8],[.4,.19,.3])
    group('gear_selector','Selector de transmisión',['gear_selector','gear_selector_grip'],note='Forma visible del selector; no permite identificar la familia ni el código de transmisión.')
    for suffix,s,side in [('left',1,'izquierda'),('right',-1,'derecha')]:
        x=s*4.5
        for id,label,center,radii in [('seat_base_','Banqueta delantera ',[x,4.75,-16.2],[2.15,.55,2.8]),('seat_back_','Respaldo delantero ',[x,7.55,-19.2],[2.1,2.9,.55])]:
            shape(id+suffix,label+side,center,radii)
            nodes=[id+suffix]
            for i,off in enumerate([-1.65,1.65]):
                n=id+suffix+'_bolster_'+str(i)
                shape(n,'Apoyo lateral de asiento',[x+off,5.15,-16.2] if id=='seat_base_' else [x+off,7.5,-18.9],[.45,.48,2.3] if id=='seat_base_' else [.45,2.45,.45]);nodes.append(n)
            group(id+suffix,label+side,nodes,note='Asiento estándar de cuero negro observado en las fotos. Costuras y apoyos son aproximados; no se representa como asiento deportivo S-line.')
        shape('headrest_'+suffix,'Apoyacabezas '+side,[x,11.1,-19.35],[1.2,.8,.45])
        # Door cards: black trim, brown inlay, silver handle and speaker grille.
        for pos,z,rz in [('front',-14,4.6),('rear',-24,3.5)]:
            key=pos+'_'+suffix;nodes=[]
            def door_shape(tag,label,center,radii,mat):
                n='door_'+key+'_'+tag;shape(n,label,center,radii,mat);nodes.append(n)
            door_shape('card','Panel interior de puerta',[s*8.05,6.15,z],[.28,2.35,rz],leather)
            door_shape('wood','Moldura marrón de puerta',[s*7.76,7.65,z],[.09,.24,rz*.88],wood)
            door_shape('handle','Manija metálica interior',[s*7.64,7.3,z+1.3],[.10,.18,.72],3)
            door_shape('armrest','Apoyabrazos de puerta',[s*7.6,5.9,z],[.45,.28,rz*.6],leather)
            door_shape('speaker','Rejilla de altavoz',[s*7.7,4.65,z+.7],[.12,.66,1.2],4)
            for i in range(7):
                n='door_'+key+'_grille_'+str(i);tube(n,'Lama de rejilla de altavoz',[[s*7.55,4.2+i*.14,z-.2],[s*7.55,4.2+i*.14,z+1.6]],.018,8,'cabin');nodes.append(n)
            group('door_card_'+key,'Panel interior '+('delantero ' if pos=='front' else 'trasero ')+side,nodes,note='Panel negro con moldura marrón, manija metálica y rejilla. Inscripción BOSE observada; altavoz y referencia montados no identificados.')
    shape('rear_bench','Banqueta trasera de cuero negro',[0,4.8,-26.1],[7.25,.7,2.8])
    shape('rear_backrest','Respaldo trasero de cuero negro',[0,7.6,-29.45],[7.25,2.7,.58])
    for i,x in enumerate([-4.8,0,4.8]):
        shape('rear_headrest_'+str(i),'Apoyacabezas trasero',[x,10.5,-29.5],[1.15,.67,.45])
    box('parcel_shelf','Bandeja posterior',[-7.5,8.2,-33],[7.5,8.5,-30.4],leather,'cabin')
    box('trunk_floor','Piso de baúl',[-7,3.3,-38],[7,3.6,-32.5],7,'cabin')
    # Three-spoke wheel with separate paddles, no inferred steering electronics.
    torus('steering_wheel','Volante de tres radios',[4.2,8.5,-11.7],1.5,.15,leather,'cabin','z')
    wheel=['steering_wheel'];shape('wheel_hub','Centro del volante',[4.2,8.5,-11.82],[.71,.61,.22]);wheel.append('wheel_hub')
    for i,end in enumerate([[2.82,8.75,-11.73],[5.58,8.75,-11.73],[4.2,7.15,-11.73]]):
        n='wheel_spoke_'+str(i);tube(n,'Radio del volante',[[4.2,8.4,-11.76],end],.13,3,'cabin');wheel.append(n)
    group('steering_wheel','Volante de tres radios',wheel,note='Volante multifunción de tres radios visible en las fotos; no se infiere código de volante ni módulo de airbag.')
    for s in [-1,1]:box('shift_paddle_'+('left' if s==1 else 'right'),'Leva de cambio', [4.2+s*1.15-.12,8.15,-11.48],[4.2+s*1.15+.12,9,-11.4],3,'cabin')
    vents=[]
    box('rear_vent_frame','Marco de aireadores traseros',[-1.1,5.2,-21.2],[1.1,6.2,-21.05],3,'cabin');vents.append('rear_vent_frame')
    for s in [-1,1]:
        n='rear_vent_'+str(s);box(n,'Aireador trasero',[s*.53-.45,5.27,-21.24],[s*.53+.45,6.12,-21.21],4,'cabin');vents.append(n)
        for i in range(5):
            n='rear_vent_'+str(s)+'_slat_'+str(i);tube(n,'Lama de aireador trasero',[[s*.53-.39,5.36+i*.15,-21.27],[s*.53+.39,5.36+i*.15,-21.27]],.023,7,'cabin');vents.append(n)
    group('rear_vents','Aireadores traseros de consola',vents)
    box('rear_climate','Panel de climatización trasera',[-1.1,4.25,-21.25],[1.1,5.05,-21.1],4,'cabin');nodes=['rear_climate']
    for s in [-1,1]:
        n='rear_climate_dial_'+str(s);torus(n,'Perilla de climatización trasera',[s*.7,4.64,-21.29],.22,.06,3,'cabin','z');nodes.append(n)
    group('rear_climate','Climatización trasera con dos mandos',nodes,note='Panel trasero con dos mandos, AUTO/OFF y aireadores observado en las fotos. No se infiere referencia OE ni código PR.')
    panel('headliner','Revestimiento claro del techo',[[-7.1,13.75,-13.7],[7.1,13.75,-13.7],[7.1,13.65,-24.3],[-7.1,13.65,-24.3]],light,'body')
    return mats


def apply_engine(mats):
    for i,(name,vertices,faces,mat) in enumerate(objects['base']):
        if name.startswith('ignition_coil_'):objects['base'][i]=(name,vertices,faces,mats['red_coil'])
        elif name in ['airbox','intake']:objects['base'][i]=(name,vertices,faces,mats['carbon_intake'])
    for id in ['airbox','intake']:
        parts[id]['name']='Admisión ECS de acabado carbono · '+('carcasa' if id=='airbox' else 'conducto')
        details[id]['does']='Admisión ECS con acabado carbono observada en las fotos del propietario. Geometría aproximada; modelo comercial, medidas y referencia exacta no confirmados. No representa la admisión OE.'
    for id in parts:
        if id.startswith('ignition_coil_'):
            details[id]['does']='Bobina con cuerpo rojo observada en las fotos. El color no identifica fabricante, modelo ni referencia; la malla es ilustrativa.'
