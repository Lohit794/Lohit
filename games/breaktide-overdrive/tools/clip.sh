#!/usr/bin/env bash
# Render the promotional film twice with different camera framing and type.
set -euo pipefail
cd "$(dirname "$0")/.."
export EGL_PLATFORM=surfaceless
render_film() {
  local format=$1 label=$2
  shift 2
  bash tools/linux.sh tools/promo.cpp "$@"
  build/check | ffmpeg -nostdin -loglevel error -y -f rawvideo -pix_fmt rgba -s "$format" -r 60 -i - \
    -vf 'vflip,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p' \
    -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -crf 17 \
    -maxrate 22M -bufsize 40M -g 120 -preset veryfast -threads 4 -an "build/$label.mp4"
  if [[ "$label" == Trailer ]]; then
    python3 tools/score.py
  fi
  ffmpeg -nostdin -loglevel error -y -i "build/$label.mp4" -f f32le -ar 48000 -ac 2 -i build/score.f32 \
    -map 0:v -map 1:a -c:v copy -c:a aac -b:a 224k \
    -metadata title='Breaktide Overdrive | Android Trailer' -movflags +faststart "build/Breaktide-Overdrive-$label.mp4"
}
if [[ "${1:-both}" != "vertical" || ! -s build/score.f32 ]]; then
  render_film 1920x1080 Trailer
fi
if [[ "${1:-both}" != "landscape" ]]; then
  render_film 1080x1920 Vertical -DPORTRAIT
fi
