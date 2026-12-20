#!/bin/bash
set -euo pipefail
mkdir -p output
site=docs
if [[ -d ../docs/cube/films ]]; then site=../docs/cube; fi
# The shutter pair for each display frame is centered on that frame's clock.
ffmpeg -nostdin -loglevel error -y -i cache/frames/0000.jpg -vf scale=1920:1080:flags=lanczos -q:v 2 "$site/cover.jpg"
ffmpeg -nostdin -loglevel error -y -framerate 48 -i cache/frames/%04d.jpg -i "$site/score.m4a" -i "$site/cover.jpg" -map 0:v -map 1:a -map 2:v -filter:v:0 "tmix=frames=2:weights='1 1',select='mod(n,2)',setpts=N/(24*TB),scale=3840:2160:flags=lanczos:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" -r:v:0 24 -colorspace:v:0 bt709 -color_primaries:v:0 bt709 -color_trc:v:0 bt709 -c:v:0 libx264 -preset:v:0 fast -threads:v:0 8 -crf:v:0 16 -maxrate:v:0 54M -bufsize:v:0 80M -g:v:0 48 -c:v:1 copy -disposition:v:1 attached_pic -c:a copy -movflags +faststart -metadata title="Prism | The video cube" -metadata comment="Explore at https://gokayfem.github.io/hyper/cube/" output/Prism-4K.mp4
ffmpeg -nostdin -loglevel error -y -i output/Prism-4K.mp4 -map 0:V -map 0:a -map 0:v:1 -filter:v:0 'scale=1920:1080:flags=lanczos,format=yuv420p' -c:v:0 libx264 -preset:v:0 fast -threads:v:0 8 -crf:v:0 16 -maxrate:v:0 14M -bufsize:v:0 24M -g:v:0 48 -c:v:1 copy -disposition:v:1 attached_pic -c:a copy -movflags +faststart output/Prism.mp4
