"""Original parametric forms; not engineering CAD."""
import math
from mesh import add

def tube(name, label, points, radius, material=3, file='body', segments=10):
    vertices=[]
    for j,p in enumerate(points):
        a,b=points[max(0,j-1)],points[min(len(points)-1,j+1)]
        t=[b[k]-a[k] for k in range(3)]; n=math.sqrt(sum(x*x for x in t)) or 1;t=[x/n for x in t]
        seed=[0,1,0] if abs(t[1])<.9 else [1,0,0]
        u=[t[1]*seed[2]-t[2]*seed[1],t[2]*seed[0]-t[0]*seed[2],t[0]*seed[1]-t[1]*seed[0]]
        n=math.sqrt(sum(x*x for x in u)) or 1;u=[x/n for x in u]
        v=[t[1]*u[2]-t[2]*u[1],t[2]*u[0]-t[0]*u[2],t[0]*u[1]-t[1]*u[0]]
        for k in range(segments):
            a=k*math.tau/segments
            vertices.append([p[i]+radius*(u[i]*math.cos(a)+v[i]*math.sin(a)) for i in range(3)])
    faces=[list(reversed(range(segments)))]
    for j in range(len(points)-1):
        for k in range(segments):
            a,b=j*segments+k,j*segments+(k+1)%segments;faces.append([a,b,b+segments,a+segments])
    faces.append(list(range(len(vertices)-segments,len(vertices))))
    add(name,label,vertices,faces,material,file)

def surface(name,label,rows,material=0,file='body'):
    vertices=[p for row in rows for p in row];w=len(rows[0]);faces=[]
    for j in range(len(rows)-1):
        for k in range(w-1):
            i=j*w+k;faces.append([i,i+1,i+w+1,i+w])
    add(name,label,vertices,faces,material,file)

def torus(name,label,center,major,minor,material=2,file='running',axis='x',width=None):
    vertices=[];faces=[]
    for i in range(64):
        a=i*math.tau/64
        for j in range(12):
            b=j*math.tau/12;r=major+minor*math.cos(b)
            p=[(width or minor)*math.sin(b),r*math.sin(a),r*math.cos(a)]
            if axis=='z':p=[p[1],p[2],p[0]]
            if axis=='y':p=[p[1],p[0],p[2]]
            vertices.append([p[k]+center[k] for k in range(3)])
    for i in range(64):
        for j in range(12):faces.append([i*12+j,((i+1)%64)*12+j,((i+1)%64)*12+(j+1)%12,i*12+(j+1)%12])
    add(name,label,vertices,faces,material,file)

def panel(name,label,polygon,material=0,file='body'):
    add(name,label,polygon,[list(range(len(polygon)))],material,file)


def ellipsoid(name, label, center, radii, material=0, file='body', rings=24, sectors=48):
    rows=[]
    for j in range(rings+1):
        latitude=math.pi*j/rings
        rows.append([[center[0]+radii[0]*math.sin(latitude)*math.cos(k*math.tau/sectors),
                      center[1]+radii[1]*math.cos(latitude),
                      center[2]+radii[2]*math.sin(latitude)*math.sin(k*math.tau/sectors)] for k in range(sectors+1)])
    surface(name,label,rows,material,file)
