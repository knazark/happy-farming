import bpy, os
from mathutils import Vector
SRC="/private/tmp/claude-501/s/037183101850/scratchpad/dl_farm/x/Farm Animals by @Quaternius/Blends/"
OUT="/Users/knazark/work/happyFarming/public/models/"
PALETTE={ # softer, warmer versions of the pack's flat colours
 "White":(0.97,0.96,0.92),"Black":(0.10,0.09,0.09),"Pink":(0.95,0.62,0.68),
}
KEEP=("Idle","Walk","Run","Jump")
# where on the head the eyes sit: fraction along its length from the nose, and up its height
EYE={"cow":(0.5,0.66),"horse":(0.55,0.72),"pig":(0.5,0.66),"sheep":(0.5,0.66),"dog":(0.4,0.62)}
def process(name, out, recolor=None, render=True):
    bpy.ops.wm.read_homefile(use_empty=True, use_factory_startup=True)
    for a in list(bpy.data.actions): bpy.data.actions.remove(a)
    # Append data only (objects and actions) from the pack's .blend: nothing in the file is executed.
    with bpy.data.libraries.load(SRC+name+".blend", link=False) as (src, dst):
        dst.objects=list(src.objects); dst.actions=list(src.actions)
    for o in dst.objects:
        if o is not None: bpy.context.scene.collection.objects.link(o)
    arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
    meshes=[o for o in bpy.data.objects if o.type=='MESH']
    mats={}
    for o in meshes:
        bpy.context.view_layer.objects.active=o
        m=o.modifiers.new("sub",'SUBSURF'); m.levels=2; m.render_levels=2
        # subdivide before the armature deforms it
        while o.modifiers[0].name!="sub": bpy.ops.object.modifier_move_up(modifier="sub")
        bpy.ops.object.modifier_apply(modifier="sub")
        for p in o.data.polygons: p.use_smooth=True
        for slot in o.material_slots:
            mt=slot.material
            if not mt: continue
            col=(recolor or {}).get(mt.name, PALETTE.get(mt.name)) or tuple(mt.diffuse_color[:3])
            # These are pre-node materials, which the glTF exporter writes as plain white:
            # swap each for a fresh node material of the same colour.
            fresh=bpy.data.materials.new(out+"_"+mt.name.replace(".","_")); fresh.use_nodes=True; fresh.diffuse_color=(*col,1)
            bs=fresh.node_tree.nodes["Principled BSDF"]; bs.inputs["Base Color"].default_value=(*col,1); bs.inputs["Roughness"].default_value=0.85
            slot.material=fresh; mt=fresh
            mats[mt.name]=[round(c,2) for c in mt.diffuse_color[:3]]
    # Big friendly eyes, bound to the head bone: found from where the head's own vertices are.
    body=meshes[0]
    gi=body.vertex_groups.find("Head")
    if gi>=0:
        hv=[body.matrix_world @ v.co for v in body.data.vertices if any(g.group==gi and g.weight>0.5 for g in v.groups)]
        if hv:
            lo=Vector((min(p.x for p in hv),min(p.y for p in hv),min(p.z for p in hv))); hi=Vector((max(p.x for p in hv),max(p.y for p in hv),max(p.z for p in hv)))
            L=hi.y-lo.y; H=hi.z-lo.z
            ey=lo.y+EYE.get(out,(0.5,0.62))[0]*L; ez=lo.z+EYE.get(out,(0.5,0.62))[1]*H
            near=[abs(p.x) for p in hv if abs(p.y-ey)<0.18*L and abs(p.z-ez)<0.22*H]
            ex=(max(near) if near else (hi.x-lo.x)/2)*0.72
            r=0.16*H
            def mk(n,c):
                m=bpy.data.materials.new(out+"_"+n); m.use_nodes=True; m.diffuse_color=(*c,1)
                m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value=(*c,1); return m
            mw=mk("eye_white",(1,1,1)); mp=mk("eye_dark",(0.03,0.03,0.04)); mb=mk("blush",(1.0,0.55,0.62))
            extras=[]
            def ball(loc,rad,mat,scale=(1,1,1)):
                bpy.ops.mesh.primitive_uv_sphere_add(segments=14,ring_count=10,radius=rad,location=loc); e=bpy.context.active_object; e.scale=scale
                e.data.materials.append(mat)
                for p in e.data.polygons: p.use_smooth=True
                g=e.vertex_groups.new(name="Head"); g.add(list(range(len(e.data.vertices))),1.0,'REPLACE'); extras.append(e)
            for sx in (1,-1):
                ball((sx*ex,ey,ez),r,mw)
                ball((sx*(ex+r*0.45),ey-r*0.3,ez),r*0.62,mp)
                ball((sx*(ex+r*0.85),ey-r*0.55,ez+r*0.3),r*0.2,mw)
                ball((sx*ex*0.95,ey-0.16*L,ez-0.42*H),r*0.75,mb,(0.5,1,0.7))
            bpy.ops.object.select_all(action='DESELECT')
            for e in extras: e.select_set(True)
            bpy.context.view_layer.objects.active=extras[0]; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
            body.select_set(True); bpy.context.view_layer.objects.active=body; bpy.ops.object.join()
    # clips: one NLA track each, plainly named
    ad=arm.animation_data or arm.animation_data_create(); ad.action=None
    for t in list(ad.nla_tracks): ad.nla_tracks.remove(t)
    clips=[]; seen=set()
    for a in bpy.data.actions:
        short=a.name.split("|")[-1]
        if short not in KEEP or short in seen: continue
        seen.add(short)
        a.name=short; tr=ad.nla_tracks.new(); tr.name=short; st=tr.strips.new(short,int(a.frame_range[0]),a); st.name=short
        clips.append((short, round(a.frame_range[1]-a.frame_range[0])))
    # stand on the ground, one unit tall
    pts=[o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
    lo=min(p.z for p in pts); hi=max(p.z for p in pts); k=1.0/(hi-lo)
    arm.scale=tuple(s*k for s in arm.scale); arm.location=(arm.location.x*k, arm.location.y*k, arm.location.z*k - lo*k)
    for o in meshes:
        if o.parent is None:
            o.scale=tuple(s*k for s in o.scale); o.location=(o.location.x*k,o.location.y*k,o.location.z*k-lo*k)
    bpy.ops.object.select_all(action='DESELECT'); arm.select_set(True)
    for o in meshes: o.select_set(True)
    bpy.context.view_layer.objects.active=arm
    bpy.ops.export_scene.gltf(filepath=OUT+out+".glb", use_selection=True, export_animations=True, export_animation_mode='NLA_TRACKS', export_skins=True, export_yup=True)
    if render:
        sc=bpy.context.scene; sc.render.engine='BLENDER_WORKBENCH'; sc.render.resolution_x=sc.render.resolution_y=420; sc.render.film_transparent=True
        sc.display.shading.light='STUDIO'; sc.display.shading.color_type='MATERIAL'
        cam=bpy.data.objects.new("cam",bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera=cam
        cam.data.type='ORTHO'; cam.data.ortho_scale=2.3
        d=Vector((1,-1,0.5)).normalized(); cam.location=Vector((0,-0.2,0.5))+d*8
        cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
        sc.render.filepath="/private/tmp/claude-501/s/037183101850/scratchpad/qa_"+out+".png"; bpy.ops.render.render(write_still=True)
    pts2=[o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
    return {"min":[round(min(p[i] for p in pts2),2) for i in range(3)],"max":[round(max(p[i] for p in pts2),2) for i in range(3)],"faces":sum(len(o.data.polygons) for o in meshes),"clips":clips,"materials":mats,"size":os.path.getsize(OUT+out+".glb")}
result={}
for name,out,rc in (("Cow","cow",None),("Horse","horse",{"Material.003":(0.50,0.27,0.14),"Material.006":(0.10,0.07,0.06)}),("Pig","pig",{"Material.003":(0.97,0.66,0.72),"Material":(0.55,0.30,0.28)}),("Sheep","sheep",None),("Pug","dog",{"Beige":(0.90,0.72,0.46),"Brown":(0.24,0.14,0.10)})):
    result[out]=process(name,out,rc)
