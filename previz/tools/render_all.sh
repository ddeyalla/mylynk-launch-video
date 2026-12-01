#!/bin/bash
# Render every baked shot in Cycles, one Blender process per bake (resumable: finished frames are skipped).
cd "$(dirname "$0")/.."
BLENDER=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
for g in web/blender/bake/*.glb; do
  n=$(basename "$g" .glb)
  case "$n" in
    S24|S25|S11) s=48 ;;      # under heavy end-card / thesis overlays
    S*) s=96 ;;               # full-frame office shots
    feed_lynk_*) s=24 ;;      # Lynk self-view, tiny tile
    *_S01|*_S07|*_S09|*_S25) s=32 ;;  # small gallery tiles
    *) s=48 ;;                # speaker-view webcam feeds
  esac
  echo "== $n ($s samples) $(date +%H:%M:%S)"
  "$BLENDER" -b --factory-startup -P tools/render_bake.py -- "$g" --samples $s 2>&1 | grep -E "rendered|Traceback|Error:" 
done
echo "ALL DONE $(date +%H:%M:%S)"
