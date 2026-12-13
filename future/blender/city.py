# Builds the city + a figure seen from behind, exports future/city.glb
# Run: /home/claude/bl/bin/python /home/claude/blend/city.py <out.glb> <phone:0|1>
import bpy, bmesh, math, random, sys
from mathutils import Vector

out = sys.argv[1]; phone = sys.argv[2] == '1'
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)

N = 30 if phone else 44
SP = 2.15
bm = bmesh.new()
col_layer = bm.loops.layers.float_color.new('Col')   # r=seed g=dist/100 b=height/40 a=kind(0 building,1 roof detail)

def add_box(cx, cz, y0, w, h, d, seed, dist, kind=0.0, bevel=0.0):
    verts = []
    for dy in (0, h):
        for dx, dz in ((-w/2, -d/2), (w/2, -d/2), (w/2, d/2), (-w/2, d/2)):
            verts.append(bm.verts.new((cx+dx, y0+dy, cz+dz)))
    b0, t0 = verts[:4], verts[4:]
    faces = [ (b0[3], b0[2], b0[1], b0[0]), (t0[0], t0[1], t0[2], t0[3]) ]
    for i in range(4):
        j = (i+1) % 4
        faces.append((b0[i], b0[j], t0[j], t0[i]))
    top = y0 + h
    for f in faces:
        face = bm.faces.new(f)
        for loop in face.loops:
            loop[col_layer] = (seed, min(dist/100, 1), min(top/40, 1), kind)

roofs = []
for i in range(N):
    for j in range(N):
        x = (i - (N-1)/2) * SP; z = (j - (N-1)/2) * SP
        d = math.hypot(x, z)
        if d < 7.5: continue
        if abs(x) < 3.2 and z > 0: continue   # the boulevard the viewer stands on
        if i % 6 == 2 or j % 7 == 3: continue
        if random.random() < 0.08: continue
        x += (random.random()-.5)*.3; z += (random.random()-.5)*.3
        near = max(0, 1 - d/(N*SP*0.5))
        h = 1.2 + random.random()**2.2 * 9 * (0.35 + near*1.3)
        tower = random.random() < 0.05 and d < 28
        if tower: h += 8 + random.random()*10
        w = 1.1 + random.random()*0.75; dd = 1.1 + random.random()*0.75
        seed = random.random()
        if h > 5 and random.random() < 0.7:
            # setbacks: 2-3 stacked tiers
            tiers = 3 if h > 12 else 2
            y = 0; ww, dw = w, dd
            parts = [0.55, 0.3, 0.15] if tiers == 3 else [0.68, 0.32]
            for k, pf in enumerate(parts):
                hh = h * pf
                add_box(x, z, y, ww, hh, dw, seed, d)
                y += hh; ww *= 0.78; dw *= 0.78
            top = y; rw, rd = ww, dw
        else:
            add_box(x, z, 0, w, h, dd, seed, d); top = h; rw, rd = w*0.8, dd*0.8
        # roof details: AC boxes / water tanks / antenna
        r = random.random()
        if r < 0.35:
            add_box(x + (random.random()-.5)*rw*0.4, z + (random.random()-.5)*rd*0.4, top, rw*0.35, 0.25, rd*0.3, seed, d, 1.0)
        elif r < 0.5 and top > 8:
            add_box(x, z, top, 0.06, 1.2 + random.random()*2.5, 0.06, seed, d, 1.0)
        roofs.append((x, top, z, d))

me = bpy.data.meshes.new('city'); bm.to_mesh(me); bm.free()
me.color_attributes.active_color_name = 'Col'
me.color_attributes.render_color_index = 0
me.attributes.active_color_name = 'Col' if hasattr(me.attributes,'active_color_name') else None
ob = bpy.data.objects.new('city', me); bpy.context.collection.objects.link(ob)
# Blender is Z-up; we built Y-up, the exporter converts Z-up→Y-up, so rotate our data to Z-up first.
ob.rotation_euler = (math.radians(90), 0, 0)

# ---- figure, seen from behind: skin-modifier mannequin in a long coat, hands in pockets ----
J = {  # name: (x, y, z) blender Z-up, y = depth (+y = toward the core)
 'pelvis': (0, 0, 0.98), 'spine': (0, 0.0, 1.18), 'chest': (0, -0.01, 1.36), 'neck': (0, 0.0, 1.50), 'head': (0, 0.02, 1.62), 'top': (0, 0.03, 1.74),
 'hipL': (-0.1, 0, 0.94), 'kneeL': (-0.11, 0.01, 0.52), 'footL': (-0.12, 0.0, 0.06),
 'hipR': (0.1, 0, 0.94), 'kneeR': (0.12, 0.0, 0.52), 'footR': (0.14, -0.02, 0.06),
 'shL': (-0.19, -0.01, 1.42), 'elL': (-0.23, 0.0, 1.13), 'haL': (-0.2, 0.03, 0.92),
 'shR': (0.19, -0.01, 1.42), 'elR': (0.23, 0.0, 1.13), 'haR': (0.2, 0.03, 0.92),
}
R = {'pelvis': .15, 'spine': .14, 'chest': .16, 'neck': .055, 'head': .095, 'top': .07, 'hipL': .09, 'kneeL': .065, 'footL': .05,
     'hipR': .09, 'kneeR': .065, 'footR': .05, 'shL': .065, 'elL': .055, 'haL': .045, 'shR': .065, 'elR': .055, 'haR': .045}
E = [('pelvis','spine'),('spine','chest'),('chest','neck'),('neck','head'),('head','top'),('pelvis','hipL'),('hipL','kneeL'),('kneeL','footL'),
     ('pelvis','hipR'),('hipR','kneeR'),('kneeR','footR'),('chest','shL'),('shL','elL'),('elL','haL'),('chest','shR'),('shR','elR'),('elR','haR')]
names = list(J)
fm = bpy.data.meshes.new('figure'); fm.from_pydata([J[k] for k in names], [(names.index(a), names.index(b)) for a, b in E], [])
fig = bpy.data.objects.new('figure', fm); bpy.context.collection.objects.link(fig)
sk = fig.modifiers.new('skin', 'SKIN'); sk.use_smooth_shade = True
for i, k in enumerate(names):
    fm.skin_vertices[0].data[i].radius = (R[k], R[k] * 0.85)
fm.skin_vertices[0].data[0].use_root = True
ss = fig.modifiers.new('sub', 'SUBSURF'); ss.levels = 2
# the coat: a flared cone from shoulders to knees around the body
bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.25, radius2=0.17, depth=1.0, location=(0, 0, 0.92), end_fill_type='NOTHING')
coat = bpy.context.active_object; coat.scale = (1, 0.72, 1)
cs = coat.modifiers.new('sub', 'SUBSURF'); cs.levels = 1
bpy.context.view_layer.objects.active = coat; bpy.ops.object.shade_smooth()
bpy.ops.object.select_all(action='DESELECT')
for o in (fig, coat): o.select_set(True)
bpy.context.view_layer.objects.active = fig
bpy.ops.object.convert(target='MESH')
bpy.ops.object.join()
fig = bpy.context.active_object; fig.name = 'figure'
fig.location = (-0.55, -5.6, 0.0)   # three: (-0.55, 0, 5.6)

bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=True, export_vertex_color='ACTIVE',
                          export_all_vertex_colors=False, export_materials='NONE', export_normals=True, export_yup=True)
print('roofs', len(roofs), 'verts', len(me.vertices))
import json
json.dump([[round(a,2) for a in r] for r in roofs], open(out.replace('.glb', '-roofs.json'), 'w'))
