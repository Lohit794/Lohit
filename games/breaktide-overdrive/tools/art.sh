#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p build/inputs assets
if [[ -z "${FONT_BASE:-}" ]]; then
  export FONT_BASE="$PWD/build/fonts/"
  for pair in "barlow-condensed/BarlowCondensed_700Bold" "barlow-condensed/BarlowCondensed_700Bold_Italic" "space-grotesk/SpaceGrotesk_700Bold" "dm-mono/DMMono_400Regular"; do
    family=${pair%/*}
    file=${pair#*/}.ttf
    src=$(find "node_modules/@expo-google-fonts/$family" -type f -name "$file" -print -quit)
    [[ -n "$src" ]] || { echo "Unable to locate $file. Set FONT_BASE manually." >&2; exit 1; }
    mkdir -p "$FONT_BASE$family"
    cp "$src" "$FONT_BASE$pair.ttf"
  done
else
  export FONT_BASE="${FONT_BASE%/}/"
fi
node tools/type.cjs
node tools/decals.cjs
g++ -std=c++17 -O3 -fopenmp tools/smoke.cpp -o build/smoke
build/smoke
if [[ "${1:-}" == "--local-only" ]]; then exit 0; fi
if [[ -z "${MATERIAL_DIR:-}" ]]; then
  base='https://dl.polyhaven.org/file/ph-assets'
  MATERIAL_DIR="$PWD/build/inputs"
  transfer() {
    local dest="$MATERIAL_DIR/${1##*/}"
    if [[ ! -s "$dest" ]]; then
      curl --fail --retry 2 --location --proto '=https' --proto-redir '=https' -o "$dest.tmp" "$base/$1"
      mv "$dest.tmp" "$dest"
    fi
  }
  for name in sunflowers_puresky evening_road_01_puresky dikhololo_night; do
    transfer "HDRIs/hdr/4k/${name}_4k.hdr"
  done
  for name in asphalt_01 concrete_wall_007 precast_concrete_wall metal_plate_02 worn_asphalt; do
    for channel in diff nor_gl arm; do
      transfer "Textures/jpg/2k/$name/${name}_${channel}_2k.jpg"
    done
  done
fi
node tools/import.cjs "$MATERIAL_DIR"
