#!/bin/bash
# Compact delivery encodes for the web. Keep both high-bitrate masters locally.
set -euo pipefail
mkdir -p output/web
for kind in Film 4K;do
  bitrate=10000k
  if [ "$kind" = "4K" ]; then bitrate=33000k; fi
  args=(-c:v:0 libx264 -preset:v:0 fast -b:v:0 "$bitrate" -threads:v:0 8)
  if [ "$(uname)" = Darwin ]; then args=(-c:v:0 h264_videotoolbox -b:v:0 "$bitrate" -profile:v:0 high -prio_speed:v:0 0); fi
  ffmpeg -nostdin -y -loglevel error -i "output/Hyper-$kind.mp4" -map 0:V -map 0:a -map 0:v:1 "${args[@]}" -g:v:0 48 -pix_fmt:v:0 yuv420p -c:v:1 copy -disposition:v:1 attached_pic -c:a copy -movflags +faststart "output/web/Hyper-$kind.mp4"
  ls -lh "output/web/Hyper-$kind.mp4"
done
