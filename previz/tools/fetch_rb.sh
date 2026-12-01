#!/bin/bash
# fetch_rb.sh <Category/Name> ... -> previz/assets_src/rocketbox/<Name>/{fbx, Textures(2k)}
set -e
DEST="$(cd "$(dirname "$0")/.." && pwd)/assets_src/rocketbox"
RAW=https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/Assets/Avatars
API=https://api.github.com/repos/microsoft/Microsoft-Rocketbox/contents/Assets/Avatars
for P in "$@"; do
  N=$(basename "$P"); D="$DEST/$N"; mkdir -p "$D/Textures"
  curl -sfL "$RAW/$P/Export/${N}_facial.fbx" -o "$D/${N}_facial.fbx"
  for f in $(curl -sf "$API/$P/Textures" | python3 -c "import json,sys;[print(x['name']) for x in json.load(sys.stdin) if x['name'].endswith('.tga') and 'specular' not in x['name']]"); do
    curl -sfL "$RAW/$P/Textures/$f" -o "$D/Textures/$f"
    magick "$D/Textures/$f" -resize 2048x2048\> "$D/Textures/$f"
  done
  echo "$N $(ls $D/Textures | tr '\n' ' ')"
done
