# Blender look-dev render of a shot exported from the three.js previz (tools/export_shot.py).
# blender -b --factory-startup -P tools/lookdev_cycles.py -- lookdev/S18.glb lookdev/S18_cycles.png [samples]
import bpy, json, math, os, sys
from mathutils import Vector

a = sys.argv[sys.argv.index('--') + 1:]
glb, out = a[0], a[1]
samples = int(a[2]) if len(a) > 2 else 192
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cam_info = json.load(open(glb.replace('.glb', '.json')))

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)
sc = bpy.context.scene

# camera: the exported ShotCam node; drop the imported punctual lights (three.js units don't map to watts)
cam = next(o for o in sc.objects if o.type == 'CAMERA')
sc.camera = cam
for o in [o for o in sc.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
cd = cam.data
cd.sensor_fit = 'VERTICAL'; cd.angle_y = math.radians(cam_info['fov'])
cd.clip_start = 0.02
cd.dof.use_dof = True; cd.dof.focus_distance = cam_info['focus'] * 0.97; cd.dof.aperture_fstop = 2.0

# world: same Poly Haven HDRI as the previz office
w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True
nt = w.node_tree; bg = nt.nodes['Background']
env = nt.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(os.path.join(ROOT, 'web/assets/hdri/lythwood_lounge.hdr'))
nt.links.new(env.outputs['Color'], bg.inputs['Color']); bg.inputs['Strength'].default_value = 0.55

# lights relative to the camera: soft warm key from camera-right, cool rim from behind-left, bounce fill
cpos = cam.matrix_world.translation.copy()
fwd = cam.matrix_world.to_quaternion() @ Vector((0, 0, -1)); right = cam.matrix_world.to_quaternion() @ Vector((1, 0, 0))
subject = cpos + fwd * cam_info['focus']
def area(name, pos, power, color, size):
    d = bpy.data.lights.new(name, 'AREA'); d.energy = power; d.color = color; d.size = size; d.shape = 'DISK'
    o = bpy.data.objects.new(name, d); sc.collection.objects.link(o); o.location = pos
    o.rotation_euler = (subject - pos).to_track_quat('-Z', 'Y').to_euler(); return o
area('Key', subject + right * 1.1 - fwd * 0.9 + Vector((0, 0, 0.55)), 120, (1.0, 0.95, 0.9), 1.2)
area('Rim', subject - right * 0.9 + fwd * 1.0 + Vector((0, 0, 0.8)), 160, (0.75, 0.85, 1.0), 0.6)
area('Fill', subject - right * 1.4 - fwd * 0.6 + Vector((0, 0, -0.1)), 25, (1.0, 0.95, 0.9), 2.0)

# materials: subsurface skin, softer cloth, glossy Lynk
for m in bpy.data.materials:
    if not m.use_nodes: continue
    p = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if not p: continue
    n = m.name.lower()
    p.inputs['Metallic'].default_value = 0.0
    if any(k in n for k in ('head', 'body', 'skin')):
        p.inputs['Subsurface Weight'].default_value = 0.2
        p.inputs['Subsurface Radius'].default_value = (1.0, 0.45, 0.3)
        p.inputs['Subsurface Scale'].default_value = 0.004
        p.inputs['Roughness'].default_value = 0.5
        p.inputs['Specular IOR Level'].default_value = 0.45
        # pull the over-warm Rocketbox albedo back toward neutral before it scatters
        tex = p.inputs['Base Color'].links[0].from_node if p.inputs['Base Color'].links else None
        if tex:
            hsv = m.node_tree.nodes.new('ShaderNodeHueSaturation'); hsv.inputs['Saturation'].default_value = 0.78; hsv.inputs['Value'].default_value = 1.05
            src = p.inputs['Base Color'].links[0].from_socket; cin = next(i for i in hsv.inputs if i.type == 'RGBA')
            m.node_tree.links.new(src, cin); m.node_tree.links.new(hsv.outputs[0], p.inputs['Base Color'])
    elif 'hair' in n or 'opacity' in n:
        p.inputs['Roughness'].default_value = 0.42; m.blend_method = 'HASHED' if hasattr(m, 'blend_method') else None
    elif 'lynk' in n or 'blob' in n:
        p.inputs['Roughness'].default_value = 0.12; p.inputs['Coat Weight'].default_value = 0.6
    else:
        p.inputs['Roughness'].default_value = max(p.inputs['Roughness'].default_value, 0.78)

# render: Cycles on the Apple GPU, denoised, AgX
sc.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'METAL'; prefs.get_devices()
for d in prefs.devices: d.use = True
sc.cycles.device = 'GPU'; sc.cycles.samples = samples; sc.cycles.use_denoising = True
sc.cycles.denoiser = 'OPENIMAGEDENOISE'; sc.cycles.max_bounces = 8
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1280, 720, 100
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = 0.2
sc.render.filepath = out; sc.render.image_settings.file_format = 'PNG'
print('materials:', [m.name for m in bpy.data.materials])
bpy.ops.render.render(write_still=True)
print('wrote', out)
