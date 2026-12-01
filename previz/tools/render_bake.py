# Render a baked previz shot in Blender Cycles (see tools/bake.py).
# blender -b --factory-startup -P tools/render_bake.py -- web/blender/bake/S18.glb [--samples 96] [--every 1] [--only 811]
# Writes web/blender/<name>/f_<global frame>.png. Existing frames are skipped, so an interrupted run resumes.
import bpy, json, math, os, sys
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
glb = os.path.abspath(argv[0])
opt = lambda k, d: type(d)(argv[argv.index(k) + 1]) if k in argv else d
samples, every, only = opt('--samples', 96), opt('--every', 1), opt('--only', -1)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
meta = json.load(open(glb[:-4] + '.json'))
name = os.path.basename(glb)[:-4]
outdir = os.path.join(ROOT, 'web', 'blender', name); os.makedirs(outdir, exist_ok=True)
B = lambda x, y, z: Vector((x, -z, y))  # three.js (Y up) -> Blender (Z up)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.fps = 24
bpy.ops.import_scene.gltf(filepath=glb)
cam = next(o for o in sc.objects if o.type == 'CAMERA' and 'ShotCam' in o.name); sc.camera = cam
for o in [o for o in sc.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
acts = [a for a in bpy.data.actions]
f_first = min((a.frame_range[0] for a in acts), default=0)
cd = cam.data; cd.sensor_fit = 'VERTICAL'; cd.clip_start = 0.02; cd.dof.use_dof = True

# ---------- world + lights ----------
def world(hdri, strength):
    w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; nt = w.node_tree
    env = nt.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(os.path.join(ROOT, 'web/assets/hdri', hdri + '.hdr'))
    nt.links.new(env.outputs['Color'], nt.nodes['Background'].inputs['Color']); nt.nodes['Background'].inputs['Strength'].default_value = strength
def aim(o, target): o.rotation_euler = (target - o.location).to_track_quat('-Z', 'Y').to_euler()
def light(kind, nm, pos, target, power, color, size=0.5):
    d = bpy.data.lights.new(nm, kind); d.energy = power; d.color = color
    if kind == 'AREA': d.shape = 'DISK'; d.size = size
    elif kind == 'SUN': d.angle = math.radians(size)
    else: d.shadow_soft_size = size
    o = bpy.data.objects.new(nm, d); sc.collection.objects.link(o); o.location = pos
    if target is not None: aim(o, target)
    return o

if meta['kind'] == 'full':
    warm = meta.get('light') == 'warm'
    head = B(0, 1.25, -1.78)
    world('lythwood_lounge', 0.35 if warm else 0.5)
    light('SUN', 'Sun', B(4, 4.5, 1.5), B(0, 0, 0), 3.4 if warm else 2.6, (1, .82, .62) if warm else (1, .96, .9), 2.5)
    light('AREA', 'Key', B(0.9, 1.6, 0.6), head, 110 if warm else 95, (1, .9, .8) if warm else (1, .96, .92), 1.6)
    light('AREA', 'Rim', B(-1.6, 2.3, -3.1), head, 140, (.78, .86, 1.0), 0.8)
    light('AREA', 'Bounce', B(0, 0.4, 0.4), head, 22, (1, .97, .94), 2.0)
    for x in (-1, 1.3): light('POINT', 'Lamp', B(x, 1.95, -1.2), None, 25 if warm else 15, (1, .78, .5), 0.06)
else:
    hx, hy, hz = meta.get('head') or (0, 1.55, 0); head = B(hx, hy, hz)
    studio, lynk = meta.get('studio'), meta.get('lynk')
    world('brown_photostudio_02', 0.8 if studio else 0.4)
    light('AREA', 'Key', B(0.9, 1.9, 1.2), head, 55 if studio else 45, (1, .94, .87), 1.2)
    light('AREA', 'Screen', B(0, 1.45, 0.7), head, 10, (.87, .91, 1.0), 0.5)
    light('AREA', 'Rim', B(-1.2, 2.2, -1.5), head, 90, (1, .85, .7), 0.6)
    if meta.get('neon'):
        light('POINT', 'NeonL', B(0.8, 1.9, 0.3), None, 60, (1, .25, .82), 0.1); light('POINT', 'NeonR', B(-0.8, 1.6, 0.4), None, 40, (.25, .48, 1), 0.1)

# ---------- materials ----------
board_img = None
for m in bpy.data.materials:
    if not m.use_nodes: continue
    p = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if not p: continue
    n = m.name.lower()
    if 'whiteboard' in n:
        board_img = next((x for x in m.node_tree.nodes if x.type == 'TEX_IMAGE'), None); continue  # texture node; image swapped per frame
    if 'lynk' in n and 'eye' not in n:  # glossy gummy blue blob: deep blue base, clear coat, a little blue subsurface glow
        p.inputs['Base Color'].default_value = (0.05, 0.11, 0.85, 1); p.inputs['Roughness'].default_value = 0.2
        p.inputs['Sheen Weight'].default_value = 0.0; p.inputs['Coat Weight'].default_value = 1.0; p.inputs['Coat Roughness'].default_value = 0.06
        p.inputs['Subsurface Weight'].default_value = 0.15; p.inputs['Subsurface Radius'].default_value = (0.3, 0.45, 1.0); p.inputs['Subsurface Scale'].default_value = 0.03
        p.inputs['Emission Strength'].default_value = 0.0; continue
    if 'lynkeye' in n: p.inputs['Roughness'].default_value = 0.05; p.inputs['Coat Weight'].default_value = 1.0; continue
    if p.inputs['Metallic'].default_value > 0.5 and 'lynk' not in n: p.inputs['Metallic'].default_value = 0.2
    if n.endswith('_head') or n.endswith('_body'):
        p.inputs['Metallic'].default_value = 0.0
        p.inputs['Subsurface Weight'].default_value = 0.2
        p.inputs['Subsurface Radius'].default_value = (1.0, 0.45, 0.3)
        p.inputs['Subsurface Scale'].default_value = 0.004
        p.inputs['Roughness'].default_value = 0.5 if n.endswith('_head') else 0.62
        p.inputs['Specular IOR Level'].default_value = 0.45
        if p.inputs['Base Color'].links:
            src = p.inputs['Base Color'].links[0].from_socket
            hsv = m.node_tree.nodes.new('ShaderNodeHueSaturation'); hsv.inputs['Saturation'].default_value = 0.8
            cin = next(i for i in hsv.inputs if i.type == 'RGBA')
            m.node_tree.links.new(src, cin); m.node_tree.links.new(hsv.outputs[0], p.inputs['Base Color'])
    elif n.endswith('_opacity'):
        p.inputs['Roughness'].default_value = 0.45
    elif p.inputs['Coat Weight'].default_value > 0:  # Lynk and other glossy hero props
        p.inputs['Roughness'].default_value = min(p.inputs['Roughness'].default_value, 0.18)
    else:
        p.inputs['Roughness'].default_value = max(p.inputs['Roughness'].default_value, 0.6)
        if p.inputs['Base Color'].links:  # tame the saturated canvas-painted set textures (bricks, floor)
            src = p.inputs['Base Color'].links[0].from_socket
            hsv = m.node_tree.nodes.new('ShaderNodeHueSaturation'); hsv.inputs['Saturation'].default_value = 0.82; hsv.inputs['Value'].default_value = 0.95
            cin = next(i for i in hsv.inputs if i.type == 'RGBA')
            m.node_tree.links.new(src, cin); m.node_tree.links.new(hsv.outputs[0], p.inputs['Base Color'])

# ---------- render settings ----------
sc.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'METAL'; prefs.get_devices()
for d in prefs.devices: d.use = True
cy = sc.cycles; cy.device = 'GPU'; cy.samples = samples; cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.02
cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.max_bounces = 6; cy.caustics_reflective = cy.caustics_refractive = False
sc.render.use_persistent_data = True
sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = 0.5
small = meta['kind'] == 'feed' and (meta['shot'] in ('S01', 'S09', 'S25') or (meta['shot'] == 'S07' and meta['char'] != 'founder') or (meta.get('lynk') and meta['shot'] not in ('S15', 'S16')))
sc.render.resolution_x, sc.render.resolution_y = (640, 360) if small else (1280, 720)
sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Base Contrast'; sc.view_settings.exposure = 0.15
sc.render.image_settings.file_format = 'PNG'

# ---------- frames ----------
done = 0
for k, gf in enumerate(meta['frames']):
    if k % every or (only >= 0 and gf != only): continue
    path = os.path.join(outdir, f'f_{gf:05d}.png')
    if os.path.exists(path): continue
    sc.frame_set(int(round(f_first + k)))
    fov = meta['fov'][k]; cd.lens = (cd.sensor_height / 2) / math.tan(math.radians(fov) / 2)
    if meta['kind'] == 'full':
        cd.dof.focus_distance = meta['focus'][k]; ap = meta.get('aperture') or 0.0075
        cd.dof.aperture_fstop = 2.2 if ap >= 0.007 else 3.5
        if board_img is not None and meta.get('board'):
            bp = os.path.join(os.path.dirname(glb), meta['board'][k])
            if not board_img.image or bpy.path.abspath(board_img.image.filepath) != bp:
                board_img.image = bpy.data.images.load(bp, check_existing=True); board_img.image.colorspace_settings.name = 'sRGB'
    else:
        cd.dof.focus_distance = 0.95; cd.dof.aperture_fstop = 2.8
    sc.render.filepath = path
    import time; t0 = time.time()
    bpy.ops.render.render(write_still=True); done += 1
    print(f'{name} frame {gf} done {time.time() - t0:.1f}s', flush=True)
print(f'{name}: rendered {done} frames -> {outdir}')
