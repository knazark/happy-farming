#!/bin/sh
# Shrinks the GLB models for the web: drops unused vertex data, thins animation keys, and packs
# the meshes with Draco (the game unpacks them with the decoder in public/draco).
# Run after rebuilding models in Blender; a file that is already packed is left alone.
#   sh assets-src/toybox/compress-models.sh public/models/toy-cow.glb ...
set -e
TOOL="npx --yes @gltf-transform/cli@4"
for f in "$@"; do
  if $TOOL inspect "$f" 2>/dev/null | grep -q KHR_draco_mesh_compression; then
    echo "already packed: $f"
    continue
  fi
  before=$(wc -c < "$f")
  tmp="${f%.glb}.tmp.glb"
  $TOOL prune "$f" "$tmp" --keep-attributes false >/dev/null 2>&1
  $TOOL resample "$tmp" "$tmp" >/dev/null 2>&1
  $TOOL draco "$tmp" "$tmp" >/dev/null 2>&1
  mv "$tmp" "$f"
  echo "$f: $before -> $(wc -c < "$f")"
done
