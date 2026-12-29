"""Photo-referenced A6 C7 exterior and schematic assemblies; see README sources.
Original parametric meshes, no redistributed photographs. Python stdlib only.
Hidden components and hardware are not engineering reconstructions.
"""
import math
import json
from mesh import objects, parts, details, DEST, box, cylinder, loft, write_model, MATERIALS
from forms import tube, torus, panel, surface

FRONT,REAR,WB=9.12,-40.03,29.12
MATERIALS += [('interior',[.065,.072,.08,1],.05,.85),('engine',[.32,.35,.38,1],.6,.5),('reservoir',[.72,.69,.64,1],0,.5),('led',[.85,.91,1,1],.1,.15)]
SIDES=[('left',1,'izquierda'),('right',-1,'derecha')]
def width(z):return 9.37-.95*(max(0,abs(z+15.45)-18)/7)**1.2
def shoulder(z):return 8.7-.9*max(0,(z-1)/8)-.7*max(0,(-z-34)/6)

def flank(name,label,z0,z1,s):
    rows=[]
    for j in range(70):
        z=z0+(z1-z0)*j/69;y0=2.2
        for axle in [0,-WB]:
            d=abs(z-axle)
            if d<3.65:y0=max(y0,3.36+math.sqrt(3.65**2-d*d))
        y1=shoulder(z)
        rows.append([[s*(width(z)-.55*(1-k/8)+.12*math.sin(k/8*math.pi)),y0+(y1-y0)*k/8,z] for k in range(9)])
    surface(name,label,rows)

def deck(name,label,z0,z1,y0,y1,w=8.7):
    rows=[]
    for j in range(28):
        t=j/27;z=z0+(z1-z0)*t;half=w-.65*abs(t-.5)
        rows.append([[half*(k/12-1),y0+(y1-y0)*t+.22*(1-(k/12-1)**2)+(.25*math.sin(t*math.pi) if name=='roof' else 0),z] for k in range(25)])
    surface(name,label,rows)

for suffix,s,side in SIDES:
    for key,label,z0,z1 in [('fender','Aleta delantera',8.7,-7.7),('front_door','Puerta delantera',-7.8,-18.2),('rear_door','Puerta trasera',-18.3,-28),('rear_quarter','Panel lateral trasero',-28.1,REAR)]:flank(key+'_'+suffix,label+' '+side,z0,z1,s)
    tube('sill_'+suffix,'Estribo '+side,[[s*8.7,2.25,-3.8],[s*8.8,2.2,-25.2]],.22)
    for axle,z in [('front',0),('rear',-WB)]:tube('arch_'+axle+'_'+suffix,'Borde del pasarruedas '+axle+' '+side,[[s*(width(z)-.02),3.36+3.68*math.sin(i*math.pi/48),z+3.68*math.cos(i*math.pi/48)] for i in range(49)],.07)
    for position,z in [('front',-16.2),('rear',-25.8)]:tube('handle_'+position+'_'+suffix,'Manija '+position+' '+side,[[s*9.37,7.75,z-.55],[s*9.42,7.78,z+.55]],.12)
deck('hood','Capó',7.8,-7.65,7.25,8.9)
deck('trunk_lid','Tapa del baúl',-31.2,-39.5,9,8.05)
deck('roof','Techo',-13.6,-24.4,14.1,14,7.4)
# Catalogue-linked right liner: illustrative envelope only, not a fitment confirmation.
surface('liner_front_right','Revestimiento del pasarruedas delantero derecho',
    [[[-8.85+j*2.2/8,3.36+3.78*math.sin(i*math.pi/48),3.78*math.cos(i*math.pi/48)] for j in range(9)] for i in range(49)],4)
for name,label,z0,z1,y0,y1,w0,w1 in [('windshield','Parabrisas',-7.8,-13.55,8.95,14.05,8.35,7.25),('rear_glass','Luneta',-24.5,-31.1,14.05,9,7.2,8.25)]:
    rows=[]
    for j in range(16):
        t=j/15;w=w0+(w1-w0)*t
        rows.append([[w*(k/12-1),y0+(y1-y0)*t+.1*(1-(k/12-1)**2),z0+(z1-z0)*t] for k in range(25)])
    surface(name,label,rows,1)
for suffix,s,side in SIDES:
    f=[[s*8.35,9,-8.1],[s*7.25,14,-13.7],[s*7.25,14.15,-18.15],[s*8.45,9,-18.15]]
    r=[[s*8.45,9,-18.55],[s*7.25,14.15,-18.55],[s*7.2,14,-24.3],[s*8.2,9.1,-29.8]]
    panel('glass_front_'+suffix,'Cristal delantero '+side,f,1);panel('glass_rear_'+suffix,'Cristal trasero '+side,r,1)
    for key,pts in [('a_pillar',[[s*8.4,8.95,-7.9],[s*7.3,14.1,-13.6]]),('c_pillar',[[s*7.3,14,-24.4],[s*8.3,9,-30.4]])]:tube(key+'_'+suffix,'Pilar '+key[0].upper()+' '+side,pts,.25)
    tube('b_pillar_'+suffix,'Pilar B '+side,[[s*8.45,8.8,-18.35],[s*7.25,14.2,-18.35]],.23,4)
    tube('window_trim_'+suffix,'Marco de ventanillas '+side,[f[0],f[1],f[2],r[2],r[3],f[3],f[0]],.065,3)
    a,b=sorted([s*8.4,s*10.2]);box('mirror_'+suffix,'Retrovisor '+side,[a,9.4,-9.9],[b,10.25,-8.3])
    tube('mirror_indicator_'+suffix,'Intermitente de retrovisor '+side,[[s*9,9.6,-8.27],[s*10,9.6,-8.27]],.055,10)
loft('front_bumper','Paragolpes delantero',[(7.85,2.4,6.3,8.75,8.55),(9.12,2.8,6.1,8.1,8.15)])
grille=[[-4.7,2.9,9.24],[4.7,2.9,9.24],[5.25,6.8,9.24],[4.5,7.2,9.24],[-4.5,7.2,9.24],[-5.25,6.8,9.24]]
panel('grille','Parrilla frontal',grille,4);tube('grille_surround','Marco cromado de parrilla',grille+[grille[0]],.085,3)
for j in range(7):
    y=3.3+j*.55;z=9.3;tube('grille_slat_'+str(j),'Lama de parrilla '+str(j+1),[[-4.55,y,z],[4.55,y,z]],.035,3)
for j in range(4):torus('emblem_'+str(j),'Aro de emblema '+str(j+1),[(j-1.5)*.64,6.2,9.4],.47,.055,3,'body','z')
for suffix,s,side in SIDES:
    panel('headlight_'+suffix,'Óptica delantera '+side,[[s*5.35,6.35,8.42],[s*7.95,6.55,7.85],[s*8.5,7.65,7.35],[s*5.35,7.5,8.1]],5)
    tube('drl_'+suffix,'Luz diurna '+side,[[s*5.45,6.47,8.45],[s*7.7,6.7,7.99],[s*8.25,7.4,7.55]],.07,10)
    panel('lower_intake_'+suffix,'Entrada inferior '+side,[[s*5.5,3.2,9.25],[s*7.8,3.25,9.25],[s*8.0,4.3,9.25],[s*5.5,4.35,9.25]],4)
    panel('taillight_'+suffix,'Óptica trasera '+side,[[s*4.6,7.3,-40.05],[s*8.45,7.2,-39.1],[s*8.35,8.4,-38.9],[s*4.6,8.45,-39.85]],6)
    torus('exhaust_tip_'+suffix,'Salida de escape '+side,[s*6.35,2.8,-40.2],.52,.09,3,'running','z')
loft('rear_bumper','Paragolpes trasero',[(-38.6,2.3,6.7,8.8,8.9),(-40.03,2.8,6.9,8,8.4)])
panel('rear_panel','Panel posterior',[[-8.4,6.4,-40],[8.4,6.4,-40],[8.2,8,-39.9],[-8.2,8,-39.9]])

# Interior and trunk: visible assemblies only, no hidden restraint hardware.
for name,label,lo,hi,mat in [
 ('floor','Piso de habitáculo',[-7.8,2.8,-32],[7.8,3.05,-8],7),('dashboard','Tablero',[-8,7,-10.5],[8,8.8,-7.6],7),
 ('rmc_display','Pantalla RMC · representación',[-1.3,8.8,-9.5],[1.3,10.2,-9.25],1),('center_console','Consola central',[-1.3,3.5,-21],[1.3,6.5,-11],7),
 ('rmc_controls','Mando multimedia',[-1,6.5,-17],[1,6.7,-14],8),('rear_bench','Banqueta trasera',[-7.2,4,-29],[7.2,5.6,-23.5],7),
 ('rear_backrest','Respaldo trasero',[-7.2,5.2,-30.3],[7.2,10,-28.9],7),('parcel_shelf','Bandeja posterior',[-7.5,8.2,-33],[7.5,8.5,-30.4],7),
 ('trunk_floor','Piso de baúl',[-7,3.3,-38],[7,3.6,-32.5],7)]:box(name,label,lo,hi,mat,'cabin')
torus('steering_wheel','Volante · representación',[4.2,8.5,-11.7],1.5,.15,7,'cabin','z')
for suffix,s,side in SIDES:
    a,b=sorted([s*2.2,s*6.8]);box('seat_base_'+suffix,'Banqueta delantera '+side,[a,4.1,-19],[b,5.3,-13.5],7,'cabin');box('seat_back_'+suffix,'Respaldo delantero '+side,[a,5,-20],[b,10.5,-18.5],7,'cabin')
    box('headrest_'+suffix,'Apoyacabezas '+side,[s*4.5-1.2,10.4,-19.7],[s*4.5+1.2,12,-18.8],7,'cabin')

for name,label,lo,hi,mat in [
 ('battery','Batería · envolvente en baúl',[-2.3,3.7,-36.7],[2.3,5.8,-33.8],4),('engine_block','Bloque V6 · envolvente',[-2.6,3.4,-4.5],[2.6,6,3.3],8),
 ('supercharger','Compresor volumétrico · envolvente',[-2.2,7,-3.8],[2.2,8.6,2.8],8),('engine_cover_front','Cubierta decorativa delantera del motor',[-4.2,7.8,1.1],[4.2,8.65,3.2],4),
 ('engine_cover_rear','Cubierta decorativa posterior del motor',[-4,8.6,-4.2],[4,9.1,-2.5],4),('airbox','Caja del filtro de aire · envolvente',[-7.9,4.8,-3.5],[-4.4,7.5,.8],4),
 ('coolant_tank','Depósito de refrigerante · envolvente',[5.1,6.2,-6.2],[7.5,8.2,-3.6],9),('radiator','Radiador · envolvente',[-6.5,3,5.7],[6.5,7.8,6.1],8),
 ('condenser','Condensador · envolvente',[-6.5,3,6.4],[6.5,7.7,6.65],8),('front_carrier','Portarradiador · envolvente',[-7.4,7.8,5.6],[7.4,8.1,6.4],4),
 ('oil_pan','Cárter · envolvente',[-2.4,2.5,-4.1],[2.4,3.4,2.7],8),('gearbox','Transmisión por identificar · envolvente',[-2.4,2.8,-12.8],[2.4,6.3,-4.7],8),
 ('undertray','Protector inferior del motor · envolvente',[-7.1,1.95,-7],[7.1,2.1,5],4)]:box(name,label,lo,hi,mat,'base')
for suffix,s,side in SIDES:
    a,b=sorted([s*1.2,s*4.1]);box('cylinder_head_'+suffix,'Culata '+side+' · envolvente',[a,5.8,-4],[b,7.3,3],8,'base');box('valve_cover_'+suffix,'Tapa de culata '+side,[a,7.3,-4],[b,7.65,3],4,'base')
    for c in range(3):
        z=-2.8+c*2.2;box('ignition_coil_'+suffix+'_'+str(c),'Bobina '+side+' '+str(c+1),[s*3-.3,7.6,z-.35],[s*3+.3,8.1,z+.35],4,'base')
tube('intake','Conducto de admisión · esquema',[[-5.9,7.2,.8],[-5,8.1,2.8],[-2.6,8.2,3.4],[0,8,2.8]],.55,4,'base')
tube('propshaft','Árbol longitudinal · esquema',[[0,3.3,-12.9],[0,3.3,-28.3]],.23,8,'running')
box('rear_diff','Diferencial trasero · envolvente',[-1.6,2.8,-30.6],[1.6,5,-27.8],8,'running');box('fuel_tank','Depósito de combustible · envolvente',[-6.5,2.3,-28],[6.5,3.5,-22.5],4,'running')
for suffix,s,side in SIDES:tube('exhaust_'+suffix,'Línea de escape '+side+' · esquema',[[s*2,3.5,1],[s*2.8,2.6,-8],[s*2.8,2.6,-22],[s*5.8,2.6,-35],[s*6.35,2.8,-40.2]],.18,8,'running')

# Wheel styles and hidden assemblies are schematic; no bolt count or brake size claimed.
for axle,z,x in [('front',0,8.135),('rear',-WB,8.09)]:
    box('subframe_'+axle,'Subchasis '+axle+' · envolvente',[-5.7,2.7,z-2.1],[5.7,3,z+2.1],8,'running')
    for suffix,s,side in SIDES:
        key=axle+'_'+suffix
        torus('tire_'+key,'Neumático '+axle+' '+side,[s*x,3.36,z],2.72,.64,2,'running',width=1.1)
        torus('rim_'+key,'Llanta '+axle+' '+side,[s*(x+1.1),3.36,z],2.12,.09,3,'running')
        a,b=sorted([s*(x+.94),s*(x+1.18)]);cylinder('hub_'+key,'Centro de rueda '+axle+' '+side,a,b,3.36,z,.45,3,'running')
        for j in range(10):
            angle=j*math.tau/10;tube('spoke_'+key+'_'+str(j),'Radio de llanta '+key+' '+str(j+1),[[s*(x+1.08),3.36+.42*math.sin(angle),z+.42*math.cos(angle)],[s*(x+1.12),3.36+2.1*math.sin(angle+.08),z+2.1*math.cos(angle+.08)]],.1,3,'running')
        a,b=sorted([s*(x+.5),s*(x+.65)]);cylinder('brake_disc_'+key,'Disco de freno '+axle+' '+side,a,b,3.36,z,1.5,8,'running')
        a,b=sorted([s*(x+.25),s*(x+.85)]);box('caliper_'+key,'Pinza de freno '+axle+' '+side,[a,3.1,z+1],[b,4.4,z+1.7],8,'running')
        tube('halfshaft_'+key,'Semieje '+axle+' '+side,[[s*1.3,3.6,z],[s*(x-.3),3.36,z]],.16,8,'running')
        tube('strut_'+key,'Amortiguador '+axle+' '+side,[[s*6.4,3.8,z],[s*6,7.8,z-.5]],.2,8,'running')
        tube('spring_'+key,'Resorte '+axle+' '+side,[[s*6+.55*math.sin(t),4.5+t/(math.tau*5)*2.5,z-.3+.55*math.cos(t)] for t in [i*math.tau*5/120 for i in range(121)]],.085,4,'running',8)
        for j,offset in enumerate([-1.4,1.4]):tube('link_'+key+'_'+str(j),'Brazo de suspensión '+key+' '+str(j+1),[[s*3.7,3,z+offset],[s*7.5,3.7,z]],.12,8,'running')

descriptions={'supercharger':'Comprime el aire de admisión. Esta familia utiliza compresor volumétrico; la malla no reproduce sus internos.',
 'engine_cover_front':'Cubierta decorativa a presión. La guía local permite revisar su retirada y colocación; confirmar que los anclajes coinciden.',
 'engine_cover_rear':'Cubierta posterior decorativa a presión; geometría simplificada.',
 'gearbox':'Envolvente de una transmisión longitudinal. No se identifica como 0B5 ni 0BK ni reproduce sus internos.'}
for id,p in parts.items():
    # Keep the schematic top-end below the photo-referenced closed hood.
    if id in ['supercharger','engine_cover_front','engine_cover_rear','intake'] or id.startswith(('ignition_coil_','valve_cover_')):
        for mesh in objects[p['file']]:
            if mesh[0]==id:
                for point in mesh[1]:point[1]-=1.15
    p['area']={'body':'car','cabin':'cabin','running':'car','base':'bay'}[p['file']]
    if id in descriptions:details[id]['does']=descriptions[id]
    p['specs'].append(['Representación','Referenciada visualmente; no CAD de taller','check'])
for file,meshes in objects.items():write_model(file,meshes)
(DEST/'data/parts.js').write_text("import details from './details.js';\nconst parts = "+json.dumps(parts,ensure_ascii=False,indent=2)+";\nfor(const id in parts)Object.assign(parts[id],details[id]);\nexport default parts;\n")
(DEST/'data/details.js').write_text('export default '+json.dumps(details,ensure_ascii=False,indent=2)+';\n')
(DEST/'data/assembly.js').write_text('export default '+json.dumps({k:[id for id,p in parts.items() if p['file']==k] for k in objects},ensure_ascii=False,indent=2)+';\n')
print(f'{len(parts)} elementos seleccionables, cuatro conjuntos. Exterior por referencia visual; internos esquemáticos.')
