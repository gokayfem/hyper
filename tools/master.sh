#!/bin/bash
set -euo pipefail
mkdir -p cache output
cp cache/frames/0132.jpg output/Hyper-Poster.jpg
ffmpeg -nostdin -loglevel error -y -i output/Hyper-Poster.jpg -vf scale=1920:1080:flags=lanczos -q:v 2 cache/cover.jpg
ffmpeg -nostdin -loglevel error -y -i cache/score.wav -af loudnorm=I=-16:TP=-1.5:LRA=10 -ar 48000 -b:a 256k cache/score.m4a
for n in $(seq 0 863); do
  f="cache/frames/$(printf %04d "$n").jpg"
  next="cache/frames/$(printf %04d $((n+1))).jpg"
  if [ "$n" -eq 863 ];then next="$f"; fi
  count=0
  while [ ! -s "$next" ]; do
    sleep .25
    count=$((count+1))
    if [ "$count" -gt 360 ];then echo "Missing $next" >&2;exit 1;fi
  done
  if [ "$n" -eq 863 ];then sleep .25;fi
  cat "$f"
done | ffmpeg -nostdin -hide_banner -loglevel error -y -framerate 24 -f image2pipe -vcodec mjpeg -i pipe:0 -i cache/score.m4a -i cache/cover.jpg -map 0:v -map 1:a -map 2:v -filter:v:0 'scale=3840:2160:flags=lanczos:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p' -colorspace:v:0 bt709 -color_primaries:v:0 bt709 -color_trc:v:0 bt709 -c:v:0 libx264 -preset:v:0 fast -threads:v:0 8 -crf:v:0 16 -g:v:0 48 -c:v:1 copy -disposition:v:1 attached_pic -c:a copy -movflags +faststart -metadata title="HYPER | Five dimensions" -metadata comment="An interactive shader film by gokayfem. https://gokayfem.github.io/hyper/" output/Hyper-4K.mp4
