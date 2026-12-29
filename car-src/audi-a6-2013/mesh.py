"""Rebuild a schematic exterior, not a service-accurate scan. Python stdlib only."""
import base64
import json
import math
from pathlib import Path
import struct

ROOT = Path(__file__).resolve().parents[2]
DEST = ROOT / 'cars/audi-a6-2013'
MATERIALS = [
    ('silver', [.62, .65, .69, 1], .7, .3),
    ('glass', [.035, .075, .105, 1], .3, .2),
    ('rubber', [.025, .028, .033, 1], 0, .9),
    ('alloy', [.7, .73, .76, 1], .8, .3),
    ('grille', [.035, .04, .045, 1], .3, .55),
    ('headlight', [.7, .82, .9, 1], .3, .2),
    ('tail', [.6, .025, .035, 1], .2, .3),
]


def write_model(file, objects):
    binary = bytearray()
    doc = {'asset': {'version': '2.0', 'generator': 'Garage Audi schematic exterior'},
           'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [],
           'buffers': [], 'bufferViews': [], 'accessors': [],
           'materials': [{'name': n, 'doubleSided': True, 'pbrMetallicRoughness': {
               'baseColorFactor': c, 'metallicFactor': m, 'roughnessFactor': r}}
               for n, c, m, r in MATERIALS]}

    def accessor(values, kind):
        while len(binary) % 4:
            binary.append(0)
        offset = len(binary)
        flat = [v for row in values for v in row]
        binary.extend(struct.pack('<' + 'f' * len(flat), *flat))
        view = len(doc['bufferViews'])
        doc['bufferViews'].append({'buffer': 0, 'byteOffset': offset, 'byteLength': len(flat) * 4})
        a = {'bufferView': view, 'componentType': 5126, 'count': len(values), 'type': kind}
        a['min'] = [min(row[i] for row in values) for i in range(3)]
        a['max'] = [max(row[i] for row in values) for i in range(3)]
        doc['accessors'].append(a)
        return len(doc['accessors']) - 1

    for name, vertices, faces, material in objects:
        positions, normals, triangles = [], [], []
        smooth = len(vertices) > 32
        sums = [[0., 0., 0.] for _ in vertices]
        for face in faces:
            for j in range(1, len(face) - 1):
                ids = [face[k] for k in (0, j, j + 1)]
                points = [vertices[k] for k in ids]
                u = [points[1][k] - points[0][k] for k in range(3)]
                v = [points[2][k] - points[0][k] for k in range(3)]
                n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]]
                triangles.append((ids, n))
                for index in ids:
                    for axis in range(3): sums[index][axis] += n[axis]
        for ids, face_normal in triangles:
            for index in ids:
                normal = sums[index] if smooth else face_normal
                length = math.sqrt(sum(x*x for x in normal)) or 1
                positions.append(vertices[index]); normals.append([x / length for x in normal])
        p, n = accessor(positions, 'VEC3'), accessor(normals, 'VEC3')
        doc['scenes'][0]['nodes'].append(len(doc['nodes']))
        doc['nodes'].append({'name': name, 'mesh': len(doc['meshes'])})
        doc['meshes'].append({'primitives': [{'attributes': {'POSITION': p, 'NORMAL': n}, 'material': material}]})
    doc['buffers'] = [{'byteLength': len(binary)}]
    text = json.dumps(doc, separators=(',', ':')).encode()
    text += b' ' * (-len(text) % 4)
    binary += b'\0' * (-len(binary) % 4)
    chunks = struct.pack('<I4s', len(text), b'JSON') + text + struct.pack('<I4s', len(binary), b'BIN\0') + binary
    glb = struct.pack('<4sII', b'glTF', 2, 12 + len(chunks)) + chunks
    (DEST / 'model' / (file + '.glb.txt')).write_text(base64.b64encode(glb).decode())


objects, parts, details = {key: [] for key in ['base', 'body', 'cabin', 'running']}, {}, {}


def add(name, label, vertices, faces, material=0, file='body'):
    objects[file].append((name, vertices, faces, material))
    parts[name] = {'name': label, 'nodes': [name], 'file': file,
                   'specs': [['Geometría', 'Aproximada; no usar como referencia de taller', 'check']]}
    details[name] = {'does': label + '. Forma y ubicación aproximadas; no verificadas sobre esta unidad.'}


def box(name, label, lo, hi, material=0, file='body'):
    vertices = [[x, y, z] for x in [lo[0], hi[0]] for y in [lo[1], hi[1]] for z in [lo[2], hi[2]]]
    faces = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]
    add(name, label, vertices, faces, material, file)


def loft(name, label, sections, material=0):
    # Each cross-section is z, lower y, upper y, lower half-width, upper half-width.
    vertices = []
    for z, bottom, top, low, high in sections:
        vertices.extend([[-low, bottom, z], [low, bottom, z], [high, top, z], [-high, top, z]])
    faces = [[3, 2, 1, 0]]
    for j in range(len(sections) - 1):
        for k in range(4):
            faces.append([j*4+k, j*4+(k+1)%4, (j+1)*4+(k+1)%4, (j+1)*4+k])
    faces.append(list(range(len(vertices)-4, len(vertices))))
    add(name, label, vertices, faces, material)


def cylinder(name, label, x0, x1, y, z, radius, material, file='base'):
    vertices = [[x, y + radius*math.sin(i*math.tau/48), z + radius*math.cos(i*math.tau/48)]
                for x in [x0, x1] for i in range(48)]
    faces = [list(reversed(range(48))), list(range(48, 96))]
    faces += [[i, (i+1)%48, (i+1)%48+48, i+48] for i in range(48)]
    add(name, label, vertices, faces, material, file)
