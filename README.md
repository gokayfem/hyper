# HYPER

**New experiment** · [Prism, the 5D video cube](https://gokayfem.github.io/hyper/cube/) · [Source and instructions](cube/)

[**Open the interactive film**](https://gokayfem.github.io/hyper/) · [1080p with titles](https://github.com/gokayfem/hyper/releases/download/v1.0.0/Hyper-Film.mp4) · [Clean 4K film](https://github.com/gokayfem/hyper/releases/download/v1.0.0/Hyper-4K.mp4) · [Offline viewer](https://github.com/gokayfem/hyper/releases/download/v1.0.0/Hyper.html)

[![A dancer in red silk silhouetted against the sunlit opening of a flooded museum](docs/poster.jpg)](https://gokayfem.github.io/hyper/)

HYPER is a 36-second WebGL 2 film you can interrupt. Select **Play film** for the camera sequence and original score. Select **Explore** during a shot to pause the action and take over the camera.

Three coordinates locate a point in the museum. **T** samples a ten-second movement. **W** varies the rendering continuously between six designed scenes. This is an artistic five-parameter model. The dancer and architecture are authored 3D geometry. The project does not reconstruct a scene from arbitrary video or train a neural field.

## Try it

Drag to orbit. Use the wheel or pinch to change distance. Shift-drag or use two fingers to pan. The clock and reality sliders work independently. The six marks below the color strip jump to travertine, breccia, glass, overgrowth, submerged and prism.

| Mode | What to try |
| --- | --- |
| Scene | Pause at 5.08 seconds. Orbit the suspended spray. Change W without advancing the pose. |
| Time slice | Move the cut through the pool. The two sides of the plane use opposing clocks. |
| Mix worlds | Drag W to sweep different materials, plants, fish and crystals across the same room. Change the width of the blend using Spatial blend. |
| Time volume | Orbit nine samples of the dancer spaced 0.68 seconds apart. Pose spacing separates the samples in space. |

Use Space to pause or resume, R to reset the current view and F for full screen where available. Left and right step through time. Up and down adjust W. Escape leaves the guided sequence.

## How the renderer works

1. [The rig](src/kestrel/rig/solve.mjs) blends a new walking cycle into the turn from Relevé. The [adapter](src/adapter.js) samples 23 joint transforms at 120 Hz. The skin, hair, skirt and free fabric sample the same GPU texture.
2. [The atrium](src/atrium.js) constructs the oculi, stairs, colonnades, hanging vegetation, shoals and crystal clusters. [The common shader](src/common.glsl) selects time on each side of a plane in world space. W varies across the room during the transition shots.
3. [The water](src/pool.frag) combines a mirrored view, seven analytic wave components, footfall rings, Fresnel response and a projected shadow. Spray and rings share event positions. Glass, underwater scattering and cloth motion use shader approximations.
4. [The time volume](src/motion.glsl) evaluates nine times on the GPU. Each sampled surface vertex becomes an oriented Gaussian projected to a screen-space ellipse. The [fragment shader](src/fabric.frag) accumulates light additively so earlier and later poses remain visible. These are animated geometry samples, without a fitted splat model.
5. [The renderer](src/engine.js) draws the performer shadow, reflected scene, main HDR scene, and display pass in order. [The 4K export](tools/render.cjs) samples three shutter times, averages the scene radiance and resolves bloom, AgX tone mapping, film grain and dithering. [The timeline](src/timeline.js) drives the browser sequence and the video render.

## Run and modify

The deployed site is the static `docs` folder. Serve it over HTTP with `python3 -m http.server 8000 --directory docs` or open the self-contained HTML from the release. A WebGL 2 browser with hardware acceleration is recommended. The viewer reduces resolution on smaller devices. The real-time view uses fewer samples than the exported film.

For source edits use Node.js 22+ and npm.

```sh
npm ci
npm run build
npm test
```

The build refreshes `docs/index.html` and `docs/viewer.js` and creates `output/Hyper.html` with embedded textures and sound. Tests use a local Chrome installation and exercise three viewport sizes, playback, scrubbing, the four modes and the handoff from the film.

### Render the films

Use Bash, FFmpeg with libx264, Chrome, Python 3.12 and around 6 GB of working space. The title overlay uses Avenir Next and Baskerville on macOS, with DejaVu Sans as a fallback.

```sh
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
npm run film
bash tools/stream.sh
```

The film task writes 864 frames at 3840 × 2160, a synthesized score and two masters. The optional stream step produces smaller H.264 delivery files in `output/web`. To regenerate the surface previews from the full Caldera collection run `python3 tools/maps.py /path/to/caldera/materials`. The distributed previews already work offline.

## Credits

Built with [shader-skills](https://github.com/gokayfem/shader-skills), [Caldera](https://github.com/gokayfem/caldera), [Relevé](https://github.com/gokayfem/releve), [Nightglass Kestrel](https://github.com/kevintngo/nightglass-kestrel) and Three.js. See [credits and data provenance](CREDITS.md) and the [MIT license](LICENSE).

## Citation

If you use this repository in your work, please cite it using the BibTeX below or the [citation metadata](CITATION.cff). Please also cite any third-party work you use.

Repository maintained by [Gökay Aydoğan](https://www.researchgate.net/profile/Goekay-Aydogan-2) at [fal.ai](https://fal.ai) ([ORCID](https://orcid.org/0000-0002-2343-9433) · [gokay@fal.ai](mailto:gokay@fal.ai)).

<details>
<summary>📚 <i>BibTeX</i></summary>

```bibtex
@misc{aydogan2026hyper,
  author       = {Gökay Aydoğan},
  title        = {{HYPER}},
  year         = {2026},
  howpublished = {\url{https://github.com/gokayfem/hyper}},
  note         = {GitHub repository, fal.ai},
  url          = {https://github.com/gokayfem/hyper}
}
```

</details>
