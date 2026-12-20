# Prism

[**Explore the cube**](https://gokayfem.github.io/hyper/cube/) · [4K film](https://github.com/gokayfem/hyper/releases/download/prism-v1/Prism-4K.mp4) · [1080p film](https://github.com/gokayfem/hyper/releases/download/prism-v1/Prism.mp4) · [Offline viewer](https://github.com/gokayfem/hyper/releases/download/prism-v1/Prism.html)

[![A tiger, jellyfish and butterfly forming a three-dimensional video mosaic](../docs/cube/cover.jpg)](https://gokayfem.github.io/hyper/cube/)

Start with the tiger. Click its forehead, pick a moving square, then press **Enter tile**. That square becomes the front face of the next cube. **Back** retraces your path. **Play film** takes you through a 32-second sequence with the original score. Choose **Explore** at any point to take over the camera.

Each of the six faces contains **256 × 256** moving tiles. The 393,216 tile settings reuse **24 source shots** from eight MiniMax H3 Max generations, made in two batches of four concurrent requests. Every tile has its own combination of source, phase, playback rate, framing and reflection. The viewer samples visible tiles on the GPU.

## Explore

| Action | Control |
| --- | --- |
| Orbit, then pan when zoomed in | Drag |
| Approach a point | Click, tap, scroll or pinch |
| Switch between cube, mosaic and tile | 1, 2, 3 |
| Open the center tile as a cube | Enter |
| Return to the cube or previous level | Escape or Back |
| Pause or advance a frame | Space or left and right arrows |
| Reset or toggle fullscreen | R or F |

The browser needs WebGL 2. Touch devices use smaller frame textures while preserving the 256 × 256 lattice. [Lightweight mode](https://gokayfem.github.io/hyper/cube/?lite) also works on desktops with limited GPU memory. The standalone HTML contains full-size textures and the soundtrack.

## Five coordinates

The shader evaluates a color field at **(x, y, z, t, w)**. A viewing ray selects a point on one of six planes in three-dimensional space. The face supplies the local coordinate frame. **Time** advances the film clocks, **Slice** cuts up to 255 layers into the selected face and **World** sweeps a transition through the cube. Pause and move World to explore different edits at exactly the same time. The volume is procedural. Its interior views are synthesized from the shot library.

1. [prompts.json](prompts.json) records the eight generation inputs in order. Each of the first four reels supplies two shots. Each remaining reel supplies four.
2. [pack.py](tools/pack.py) trims the edit handles and lays the shots out in 16 sheets of 8 × 11 frames. The 8 long shots get 88 frames each. The remaining 16 get 44 each. Frame interpolation and mirrored time keep the motion continuous on a 29-second loop.
3. [gpu.js](src/gpu.js) distributes subjects across the faces. The same source cannot repeat within two cells on either axis of a square neighborhood. A 19-bit permutation supplies the remaining settings. CPU picking and GPU rendering share the same camera and face orientations.
4. [field.frag](src/field.frag) samples a tile and its frame average from different mip levels. It scales the local color deviation around the face film's target color. The image reads as one moving shot at a distance. Close up, the shader progressively restores the tile's own colors.
5. [path.js](src/path.js) passes the selected wolf tile's exact settings and time into a new cube at 14 seconds. [finish.frag](src/finish.frag) resolves the background light and fine image detail. [score.py](tools/score.py) synthesizes the music.

## Run from the repository

Node 22+ builds the viewer. The checked-in [sheets and soundtrack](../docs/cube/) let you run it without model calls or API keys.

```sh
git clone https://github.com/gokayfem/hyper.git
cd hyper/cube
npm ci
npm run build
# Open output/Prism.html directly, or serve the Pages directory
python3 -m http.server 8080 --directory ../docs/cube
```

Run `npm test` with Google Chrome installed. It checks all tile recipes, neighborhood separation, picking on each face, slice positions and the wolf transition, then exercises the viewer at desktop and mobile viewport sizes.

## Rebuild the film

With Chrome, Bash and FFmpeg with libx264 installed, run `npm run film` from this directory. The render uses 1,536 JPEG shutter samples for 768 frames. Allow several GB for the intermediate files. The MP4s appear in `output/`.

To regenerate the music or repack footage, install the Python dependencies in a local environment. The optional packer expects `raw/0.mp4` through `raw/7.mp4` in prompt order. The frame counts and shot boundaries in the packer are specific to this edit. Inspect and adjust them for new generations.

```sh
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
python3 tools/score.py
ffmpeg -y -i cache/original.wav -af loudnorm=I=-15:TP=-1.5:LRA=10 -ar 48000 -c:a aac -b:a 224k -movflags +faststart ../docs/cube/score.m4a
# Only when replacing the checked-in footage
python3 tools/pack.py
npm run build
```

## Credits

Prism is a project by gokayfem. Original code is [MIT licensed](LICENSE). The GLSL hash and ray intersection helpers come from [Shader Skills](https://github.com/gokayfem/shader-skills) with its [license](src/lib/Shader-Skills-LICENSE). The nature footage is AI-generated with MiniMax H3 Max. The score is synthesized locally.
