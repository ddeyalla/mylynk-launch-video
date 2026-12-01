# blender -b --factory-startup -P rocketbox2glb.py -- in_facial.fbx Textures_dir out.glb [keep_prefixes e.g. AA_VI_,AK_]
import bpy,sys,os
a=sys.argv[sys.argv.index('--')+1:]
fbx,texdir,out=a[0],a[1],a[2]
keep=a[3].split(',') if len(a)>3 else ['AA_VI_','AK_']
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=fbx, automatic_bone_orientation=False)
for img in bpy.data.images:  # FBX holds absolute D:/ Windows paths -> relink by basename
    b=os.path.basename(img.filepath.replace('\\','/'))
    p=os.path.join(texdir,b)
    if os.path.exists(p): img.filepath=p; img.reload()
for o in bpy.data.objects:
    if o.type=='MESH' and o.data.shape_keys:
        for k in list(o.data.shape_keys.key_blocks)[1:]:
            if not any(k.name.startswith(p) for p in keep): o.shape_key_remove(k)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_image_format='JPEG',
    export_jpeg_quality=88, export_morph=True, export_morph_normal=False, export_animations=False)
