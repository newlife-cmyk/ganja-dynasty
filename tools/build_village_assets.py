#!/usr/bin/env python3
"""Deterministic, dependency-light GLB builder for TÊTE DE BEUH: ORIGINES.
Creates a compact, textured village cottage with a furnished walk-in interior.
Run from the repository root: python tools/build_village_assets.py
"""
from __future__ import annotations
import json, math, os, random, struct, zlib
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public' / 'models' / 'hemp-village-cottage.glb'
TEX_DIR = ROOT / 'public' / 'textures' / 'village'
TEX_DIR.mkdir(parents=True, exist_ok=True)
random.seed(90210)

MATERIALS = [
    ('hemp_plaster', (0.72, 0.66, 0.52), 0.96, 0.0),
    ('weathered_wood', (0.35, 0.22, 0.12), 0.9, 0.0),
    ('dark_wood', (0.14, 0.105, 0.07), 0.94, 0.0),
    ('thatched_roof', (0.42, 0.39, 0.23), 0.98, 0.0),
    ('rough_stone', (0.39, 0.39, 0.34), 0.98, 0.0),
    ('old_iron', (0.22, 0.25, 0.23), 0.48, 0.72),
    ('window_glass', (0.42, 0.55, 0.45), 0.22, 0.06),
    ('linen_and_clay', (0.62, 0.54, 0.39), 0.98, 0.0),
]
MAT = {name: i for i, (name, *_rest) in enumerate(MATERIALS)}

# Generate seamless color maps with readable microstructure rather than flat swatches.
def make_tileable(image: Image.Image, band: int = 56) -> Image.Image:
    """Cross-fade opposite borders so each material can meet UV seams cleanly."""
    width, height = image.size
    band = max(2, min(band, width // 4, height // 4))

    # Blend each edge with its mirrored counterpart. The alpha mask is strongest
    # at the border and fades to zero before reaching the central image detail.
    vertical_average = Image.blend(image, image.transpose(Image.Transpose.FLIP_LEFT_RIGHT), 0.5)
    vertical_mask = Image.new('L', image.size, 0)
    vertical_draw = ImageDraw.Draw(vertical_mask)
    for offset in range(band):
        alpha = round(255 * (1.0 - offset / (band - 1)))
        vertical_draw.line((offset, 0, offset, height - 1), fill=alpha)
        vertical_draw.line((width - 1 - offset, 0, width - 1 - offset, height - 1), fill=alpha)
    image = Image.composite(vertical_average, image, vertical_mask)

    horizontal_average = Image.blend(image, image.transpose(Image.Transpose.FLIP_TOP_BOTTOM), 0.5)
    horizontal_mask = Image.new('L', image.size, 0)
    horizontal_draw = ImageDraw.Draw(horizontal_mask)
    for offset in range(band):
        alpha = round(255 * (1.0 - offset / (band - 1)))
        horizontal_draw.line((0, offset, width - 1, offset), fill=alpha)
        horizontal_draw.line((0, height - 1 - offset, width - 1, height - 1 - offset), fill=alpha)
    return Image.composite(horizontal_average, image, horizontal_mask)


def texture(name: str, base: tuple[int, int, int], mode: str, seed: int) -> Path:
    rng = random.Random(seed)
    size = 512
    img = Image.new('RGB', (size, size), base)
    px = img.load()
    for y in range(size):
        for x in range(size):
            n = rng.randint(-13, 13)
            if mode == 'stone': n = rng.randint(-23, 23)
            if mode == 'thatch': n = rng.randint(-19, 18)
            if mode == 'wood': n = int(math.sin((y + math.sin(x * .045) * 2.2) * .22) * 9) + rng.randint(-8, 8)
            if mode == 'glass': n = rng.randint(-3, 5)
            px[x, y] = tuple(max(0, min(255, c + n)) for c in base)
    d = ImageDraw.Draw(img, 'RGBA')
    if mode == 'wood':
        for _ in range(260):
            y = rng.randrange(size); x = rng.randrange(size); length = rng.randrange(35, 230)
            col = (35, 22, 12, rng.randrange(18, 55)) if rng.random() < .58 else (220, 166, 105, rng.randrange(15, 45))
            d.line((x, y, (x + length) % size, y + rng.randrange(-2, 3)), fill=col, width=rng.randrange(1, 4))
        for _ in range(16):
            x, y = rng.randrange(size), rng.randrange(size)
            d.ellipse((x-5,y-2,x+5,y+2), outline=(35,23,14,100), width=2)
    elif mode == 'hemp':
        for _ in range(2300):
            x, y = rng.randrange(size), rng.randrange(size)
            col = (230, 211, 165, rng.randrange(20, 90)) if rng.random() < .68 else (73, 62, 42, rng.randrange(15, 50))
            d.line((x, y, (x+rng.randrange(2, 13)) % size, (y+rng.randrange(-2, 3)) % size), fill=col, width=1)
    elif mode == 'thatch':
        for _ in range(1400):
            x, y = rng.randrange(size), rng.randrange(size)
            length = rng.randrange(8, 55)
            col = (202, 180, 112, rng.randrange(20, 95)) if rng.random() < .55 else (31, 33, 20, rng.randrange(18, 80))
            d.line((x, y, (x + length) % size, (y + rng.randrange(-8, 9)) % size), fill=col, width=rng.randrange(1, 3))
    elif mode == 'stone':
        for _ in range(320):
            x, y = rng.randrange(size), rng.randrange(size)
            r = rng.randrange(2, 11)
            d.ellipse((x-r, y-r//2, x+r, y+r//2), fill=(220,215,195,rng.randrange(8,35)))
        for y in range(45, size, 90):
            d.line((0, y, size, y + rng.randrange(-4, 5)), fill=(30,28,23,60), width=2)
    elif mode == 'linen':
        for x in range(0, size, 4): d.line((x,0,x,size), fill=(45,35,22,22), width=1)
        for y in range(0, size, 4): d.line((0,y,size,y), fill=(245,230,196,30), width=1)
    elif mode == 'glass':
        for x in range(0, size, 48): d.line((x,0,x,size), fill=(210,235,205,20), width=1)
    img = img.filter(ImageFilter.GaussianBlur(0.18))
    img = make_tileable(img, band=56)
    path = TEX_DIR / f'{name}.png'
    img.save(path, optimize=True)
    return path

TEX_FILES = [
    texture('hemp-plaster', (169, 155, 124), 'hemp', 11),
    texture('weathered-wood', (112, 78, 48), 'wood', 12),
    texture('dark-wood', (62, 47, 33), 'wood', 13),
    texture('thatch', (113, 104, 63), 'thatch', 14),
    texture('stone', (112, 111, 99), 'stone', 15),
    texture('iron', (82, 91, 83), 'stone', 16),
    texture('glass', (119, 152, 126), 'glass', 17),
    texture('linen-clay', (166, 143, 102), 'linen', 18),
]

# Generate matching non-color PBR maps. Roughness uses glTF's green channel;
# normals are tangent-space RGB and intentionally kept low amplitude.
ROUGHNESS_FILES = []
NORMAL_FILES = []
for index, color_path in enumerate(TEX_FILES):
    stem = color_path.stem
    source = Image.open(color_path).convert('RGB').resize((256, 256), Image.Resampling.LANCZOS)
    luminance = source.convert('L')
    pixels = luminance.load()
    size = 256
    normal = Image.new('RGB', (size, size))
    normal_pixels = normal.load()
    strength = 1.15 if index in (0, 1, 2, 3, 4, 7) else 0.45
    for y in range(size):
        ym, yp = (y - 1) % size, (y + 1) % size
        for x in range(size):
            xm, xp = (x - 1) % size, (x + 1) % size
            dx = (pixels[xp, y] - pixels[xm, y]) / 255.0 * strength
            dy = (pixels[x, yp] - pixels[x, ym]) / 255.0 * strength
            nx, ny, nz = -dx, -dy, 1.0
            length = math.sqrt(nx * nx + ny * ny + nz * nz)
            normal_pixels[x, y] = tuple(int(max(0, min(255, round((v / length * 0.5 + 0.5) * 255)))) for v in (nx, ny, nz))
    normal = make_tileable(normal, band=24)
    normal_path = TEX_DIR / f'{stem}-normal.png'
    normal.save(normal_path, optimize=True)
    NORMAL_FILES.append(normal_path)

    rough = Image.new('RGB', (size, size))
    rough_pixels = rough.load()
    base_rough = [235, 225, 238, 242, 245, 132, 72, 248][index]
    for y in range(size):
        for x in range(size):
            variation = (pixels[x, y] - 128) // 9
            value = max(0, min(255, base_rough + variation))
            rough_pixels[x, y] = (value, value, value)
    rough = make_tileable(rough, band=24)
    rough_path = TEX_DIR / f'{stem}-roughness.png'
    rough.save(rough_path, optimize=True)
    ROUGHNESS_FILES.append(rough_path)

class Geometry:
    def __init__(self):
        self.parts = {name: {'p': [], 'n': [], 'uv': [], 'i': []} for name, *_ in MATERIALS}
    def add_quad(self, material, points, uv=((0,0),(1,0),(1,1),(0,1))):
        g = self.parts[material]
        a, b, c = points[:3]
        u = [b[k]-a[k] for k in range(3)]; v = [c[k]-a[k] for k in range(3)]
        n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]]
        ln = math.sqrt(sum(x*x for x in n)) or 1
        n = [x/ln for x in n]
        base = len(g['p']) // 3
        for pt, tex in zip(points, uv):
            g['p'].extend(pt); g['n'].extend(n); g['uv'].extend(tex)
        g['i'].extend([base,base+1,base+2,base,base+2,base+3])
    def add_triangle(self, material, points, uv=((0,0),(1,0),(0.5,1))):
        g = self.parts[material]
        a,b,c = points
        u = [b[k]-a[k] for k in range(3)]; v = [c[k]-a[k] for k in range(3)]
        n = [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
        ln = math.sqrt(sum(x*x for x in n)) or 1; n=[x/ln for x in n]
        base=len(g['p'])//3
        for pt,tex in zip(points,uv): g['p'].extend(pt);g['n'].extend(n);g['uv'].extend(tex)
        g['i'].extend([base,base+1,base+2])
    def box(self, material, center, size, rotation=(0,0,0)):
        cx,cy,cz=center; sx,sy,sz=[v/2 for v in size]; rx,ry,rz=rotation
        def trans(v):
            x,y,z=v
            # Euler XYZ, applied X then Y then Z
            y,z=y*math.cos(rx)-z*math.sin(rx), y*math.sin(rx)+z*math.cos(rx)
            x,z=x*math.cos(ry)+z*math.sin(ry), -x*math.sin(ry)+z*math.cos(ry)
            x,y=x*math.cos(rz)-y*math.sin(rz), x*math.sin(rz)+y*math.cos(rz)
            return (cx+x,cy+y,cz+z)
        c=[(-sx,-sy,-sz),(sx,-sy,-sz),(sx,sy,-sz),(-sx,sy,-sz),(-sx,-sy,sz),(sx,-sy,sz),(sx,sy,sz),(-sx,sy,sz)]
        faces=[(0,3,2,1),(4,5,6,7),(0,4,7,3),(1,2,6,5),(0,1,5,4),(3,7,6,2)]
        uv=((0,0),(1,0),(1,1),(0,1))
        for face in faces:self.add_quad(material,[trans(c[i]) for i in face],uv)
    def cylinder(self, material, center, radius, height, segments=12, radius_top=None):
        cx,cy,cz=center; rt=radius if radius_top is None else radius_top
        for i in range(segments):
            a=i*2*math.pi/segments;b=(i+1)*2*math.pi/segments
            p0=(cx+radius*math.cos(a),cy-height/2,cz+radius*math.sin(a))
            p1=(cx+radius*math.cos(b),cy-height/2,cz+radius*math.sin(b))
            p2=(cx+rt*math.cos(b),cy+height/2,cz+rt*math.sin(b))
            p3=(cx+rt*math.cos(a),cy+height/2,cz+rt*math.sin(a))
            self.add_quad(material,[p0,p3,p2,p1])
            self.add_triangle(material,[(cx,cy-height/2,cz),p0,p1])
            self.add_triangle(material,[(cx,cy+height/2,cz),p2,p3])
    def ring(self, material, center, major, minor, segments=24, tube_segments=6):
        cx,cy,cz=center
        for i in range(segments):
            a=i*2*math.pi/segments;b=(i+1)*2*math.pi/segments
            for j in range(tube_segments):
                u=j*2*math.pi/tube_segments;v=(j+1)*2*math.pi/tube_segments
                def point(t,q):
                    return (cx+(major+minor*math.cos(q))*math.cos(t),cy+minor*math.sin(q),cz+(major+minor*math.cos(q))*math.sin(t))
                self.add_quad(material,[point(a,u),point(a,v),point(b,v),point(b,u)])

G=Geometry()
# Foundation: stone plinth courses around the cottage, with a threshold break.
G.box('rough_stone',(0,.10,-2.25),(5.15,.20,.3));G.box('rough_stone',(-2.48,.10,0),(.28,.20,4.7));G.box('rough_stone',(2.48,.10,0),(.28,.20,4.7))
G.box('rough_stone',(-1.78,.10,2.25),(1.4,.20,.28));G.box('rough_stone',(1.78,.10,2.25),(1.4,.20,.28))
# Floor: individual wide planks and cross joists.
for i in range(8): G.box('weathered_wood',(0,.22,-1.82+i*.50),(4.55,.09,.46))
for x in (-2.25,2.25): G.box('dark_wood',(x,.27,0),(.12,.16,4.4))
# Hemp-lime walls, with wide front opening and clear interior walk space.
G.box('hemp_plaster',(0,1.52,-2.22),(4.95,2.62,.18))
G.box('hemp_plaster',(-2.4,1.52,0),(.18,2.62,4.45));G.box('hemp_plaster',(2.4,1.52,0),(.18,2.62,4.45))
G.box('hemp_plaster',(-1.55,1.52,2.22),(1.90,2.62,.18));G.box('hemp_plaster',(1.55,1.52,2.22),(1.90,2.62,.18))
# Front and rear gables.
G.add_triangle('hemp_plaster',[(2.45,2.84,-2.31),(-2.45,2.84,-2.31),(0,4.0,-2.31)])
G.add_triangle('hemp_plaster',[(-2.45,2.84,2.31),(2.45,2.84,2.31),(0,4.0,2.31)])
# Exposed timber frame and cross bracing.
for x in (-2.34,-1.18,1.18,2.34):
    G.box('weathered_wood',(x,1.48,2.34),(.16,2.82,.16));G.box('weathered_wood',(x,1.48,-2.30),(.16,2.82,.16))
for x in (-.62,.62): G.box('weathered_wood',(x,1.48,2.34),(.12,2.82,.16))
for z in (-1.45,0,1.45):
    G.box('dark_wood',(-2.31,1.5,z),(.11,2.68,.11));G.box('dark_wood',(2.31,1.5,z),(.11,2.68,.11))
G.box('weathered_wood',(0,2.85,2.34),(4.8,.18,.18));G.box('weathered_wood',(0,2.85,-2.30),(4.8,.18,.18))
for x,angle in [(-1.95,.52),(1.95,-.52)]: G.box('dark_wood',(x,.95,2.39),(.12,1.42,.14),(0,0,angle))
# Gable braces and roof rafters.
for x in (-1.65,-.82,0,.82,1.65): G.box('dark_wood',(x,3.0,-.1),(.09,.09,4.48),(.42,0,0))
# Thatch roof panels; eaves overhang the plaster by ~35 cm.
G.box('thatched_roof',(-1.43,3.36,0),(3.10,.24,5.05),(0,0,.43));G.box('thatched_roof',(1.43,3.36,0),(3.10,.24,5.05),(0,0,-.43))
G.box('dark_wood',(0,3.98,0),(.18,.18,5.35))
# Layered fascia strips along front and back edges.
for z in (-2.56,2.56): G.box('dark_wood',(0,3.10,z),(5.0,.13,.14))
# Open door, hinged to the left jamb and rotated away from the passage.
# rotate local points around Y and translate.
def rotated_box(material, center, size, yaw): G.box(material,center,size,(0,yaw,0))
rotated_box('weathered_wood',(0,1.25,2.46),(.88,2.08,.10),-.95)
for i in range(5):
    # slim vertical planks on door front, offset along its rotated local X axis
    dx=(-.34+i*.17)*math.cos(-.95); dz=-(-.34+i*.17)*math.sin(-.95)
    G.box('dark_wood',(dx,1.25,2.46+dz),(.022,1.96,.018),(0,-.95,0))
G.cylinder('old_iron',(-.34,1.27,2.78),.045,.04,10)
# Window frames and recessed glazed panes on the front wall.
for x in (-1.65,1.65):
    G.box('dark_wood',(x,1.78,2.35),(.92,.9,.13))
    G.box('window_glass',(x,1.78,2.425),(.68,.66,.025))
    G.box('weathered_wood',(x,1.78,2.45),(.055,.76,.045));G.box('weathered_wood',(x,1.78,2.45),(.84,.055,.045))
    G.box('weathered_wood',(x,1.28,2.53),(1.02,.10,.34))
    G.box('weathered_wood',(x-.46,1.78,2.34),(.12,.96,.08));G.box('weathered_wood',(x+.46,1.78,2.34),(.12,.96,.08))
# Chimney and indoor hearth on the back-left.
G.box('rough_stone',(-1.62,3.12,-1.62),(.62,1.95,.62));G.box('dark_wood',(-1.62,4.13,-1.62),(.78,.12,.78))
G.box('rough_stone',(-1.58,.79,-1.72),(1.12,1.08,.72));G.box('dark_wood',(-1.58,.77,-1.32),(.72,.72,.07));G.box('old_iron',(-1.58,.66,-1.27),(.48,.30,.03))
G.box('linen_and_clay',(-1.58,2.23,-1.34),(.48,.16,.28))
# Dining table, four legs and two benches near the front half of the room.
G.box('weathered_wood',(-.40,.77,.15),(1.42,.12,.88))
for x in (-.98,.18):
    for z in (-.19,.49): G.box('dark_wood',(x,.52,z),(.09,.56,.09))
G.box('weathered_wood',(-.4,.57,.86),(1.55,.12,.25))
G.cylinder('linen_and_clay',(-.22,.91,.08),.11,.12,10)
G.ring('linen_and_clay',(.10,.89,.02),.10,.022,14,5)
# Bed, frame, mattress, pillow, blanket and headboard.
G.box('weathered_wood',(.98,.34,-.72),(1.18,.20,1.95));G.box('linen_and_clay',(.98,.50,-.72),(1.09,.16,1.83))
G.box('linen_and_clay',(.98,.62,-1.40),(.82,.18,.38));G.box('dark_wood',(.98,.78,-1.70),(1.20,.95,.10))
G.box('linen_and_clay',(.98,.60,-.45),(1.12,.08,.82))
# Back shelf with stacked boards, clay jars and a hanging rug.
for y in (.43,1.08,1.72):
    G.box('weathered_wood',(1.82,y,-1.90),(.78,.09,.42))
    for x in (1.55,1.82,2.06): G.cylinder('linen_and_clay',(x,y+.14,-1.88),.09,.22,9,.12)
G.box('linen_and_clay',(-.55,1.72,-2.105),(1.10,1.05,.035))
# Artisan/farm storage, sacks and water barrel inside near the side wall.
G.box('weathered_wood',(1.78,.63,.55),(.78,.78,.70));G.box('linen_and_clay',(1.78,1.05,.55),(.82,.10,.74))
G.cylinder('weathered_wood',(1.95,.63,2.94),.25,.78,12,.27);G.ring('old_iron',(1.95,.63,2.94),.25,.035,16,6)
G.box('weathered_wood',(-2.04,.10,2.95),(.80,.18,.52))
for i in range(4): G.cylinder('weathered_wood',(-2.04,.56,2.95+i*.07),.09,.64,8)
# Small hanging lantern and wall sconce.
G.cylinder('old_iron',(0,2.45,-.08),.025,.48,8);G.box('window_glass',(0,2.18,-.08),(.20,.24,.20));G.box('old_iron',(0,2.32,-.08),(.28,.035,.28))
G.box('weathered_wood',(2.35,2.0,1.95),(.18,.42,.18));G.box('window_glass',(2.35,1.86,1.95),(.22,.25,.22))
# A low threshold step bridges the outside path and the raised timber floor.
G.box('rough_stone',(0,.10,2.48),(1.28,.20,.48))
# Entry stones and two low planters.
for i in range(3): G.box('rough_stone',(-.30+i*.42,.035,2.96+i*.06),(.38,.07,.30))
for x in (-1.65,1.65):
    G.box('weathered_wood',(x,1.19,2.69),(.78,.08,.28))
    for j in range(4): G.cylinder('linen_and_clay',(x-.25+j*.16,1.32,2.70),.035,.10,7,.065)

# Serialize buffers, mesh attributes and embedded PBR color textures.
bin_data=bytearray(); views=[]; accessors=[]
def align4(buf):
    while len(buf)%4: buf.append(0)
def add_view(data, target=None):
    align4(bin_data); offset=len(bin_data); bin_data.extend(data)
    v={'buffer':0,'byteOffset':offset,'byteLength':len(data)}
    if target: v['target']=target
    views.append(v); return len(views)-1
def add_accessor(view, component, count, typ, mins=None, maxs=None):
    a={'bufferView':view,'componentType':component,'count':count,'type':typ}
    if mins is not None:a['min']=mins
    if maxs is not None:a['max']=maxs
    accessors.append(a);return len(accessors)-1
meshes=[]
primitives=[]
for mi,(name,_color,_rough,_metal) in enumerate(MATERIALS):
    part=G.parts[name]
    if not part['i']: continue
    p=part['p']; n=part['n']; uv=part['uv']; idx=part['i']
    pv=add_view(struct.pack('<%sf'%len(p),*p),34962)
    nv=add_view(struct.pack('<%sf'%len(n),*n),34962)
    uvv=add_view(struct.pack('<%sf'%len(uv),*uv),34962)
    iv=add_view(struct.pack('<%sI'%len(idx),*idx),34963)
    count=len(p)//3
    pa=add_accessor(pv,5126,count,'VEC3',[min(p[k::3]) for k in range(3)],[max(p[k::3]) for k in range(3)])
    na=add_accessor(nv,5126,count,'VEC3')
    uva=add_accessor(uvv,5126,count,'VEC2')
    ia=add_accessor(iv,5125,len(idx),'SCALAR')
    primitives.append({'attributes':{'POSITION':pa,'NORMAL':na,'TEXCOORD_0':uva},'indices':ia,'material':mi})

images=[];textures=[];samplers=[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}]
ALL_TEXTURE_FILES = TEX_FILES + ROUGHNESS_FILES + NORMAL_FILES
for i,path in enumerate(ALL_TEXTURE_FILES):
    raw=path.read_bytes(); view=add_view(raw)
    images.append({'bufferView':view,'mimeType':'image/png','name':path.stem})
    textures.append({'sampler':0,'source':i})
materials=[]
texture_count = len(TEX_FILES)
for i,(name,color,rough,metal) in enumerate(MATERIALS):
    mat={'name':name,'pbrMetallicRoughness':{
        'baseColorFactor':[1,1,1,0.62 if name=='window_glass' else 1],
        'baseColorTexture':{'index':i},
        'metallicFactor':metal,
        'roughnessFactor':rough,
        'roughnessTexture':{'index':texture_count+i},
    }, 'normalTexture':{'index':texture_count*2+i,'scale':0.42 if name!='window_glass' else 0.08}}
    if name=='window_glass': mat.update({'alphaMode':'BLEND','doubleSided':True})
    materials.append(mat)

mesh={'name':'HempVillageCottage_01','primitives':primitives}
root={'asset':{'version':'2.0','generator':'TÊTE DE BEUH : ORIGINES procedural asset pipeline'},'scene':0,'scenes':[{'nodes':[0]}],
      'nodes':[{'name':'HempVillageCottage_01','mesh':0}], 'meshes':[mesh], 'materials':materials,
      'textures':textures,'images':images,'samplers':samplers,'accessors':accessors,'bufferViews':views,'buffers':[{'byteLength':0}]}
root['buffers'][0]['byteLength']=len(bin_data)
json_chunk=json.dumps(root,separators=(',',':')).encode('utf-8')
while len(json_chunk)%4: json_chunk+=b' '
while len(bin_data)%4: bin_data.append(0)
# Update actual byteLength after final alignment.
root['buffers'][0]['byteLength']=len(bin_data)
json_chunk=json.dumps(root,separators=(',',':')).encode('utf-8')
while len(json_chunk)%4: json_chunk+=b' '
bin_chunk=bytes(bin_data)
total=12+8+len(json_chunk)+8+len(bin_chunk)
with OUT.open('wb') as f:
    f.write(struct.pack('<III',0x46546C67,2,total))
    f.write(struct.pack('<II',len(json_chunk),0x4E4F534A));f.write(json_chunk)
    f.write(struct.pack('<II',len(bin_chunk),0x004E4942));f.write(bin_chunk)
print(f'Wrote {OUT} ({OUT.stat().st_size/1024:.1f} KiB) with {len(primitives)} material batches and {len(images)} embedded textures.')
