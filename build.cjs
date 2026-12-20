// Publish static relative paths for Pages. Inline everything in the offline player.
const { buildSync } = require('esbuild')
const { readFileSync: read, writeFileSync: write, mkdirSync: mkdir } = require('fs')
const maps = {},
  urls = {}
for (let k of ['stone', 'stoneN', 'breccia', 'iceN', 'wet', 'wetN', 'leaf', 'leafN', 'noiseMap']) {
  let ext = k == 'noiseMap' ? 'png' : 'jpg',
    file = 'assets/' + (k == 'noiseMap' ? 'noise' : k) + '.' + ext
  maps[k] =
    'data:image/' + (k == 'noiseMap' ? 'png' : 'jpeg') + ';base64,' + read('docs/' + file, 'base64')
  urls[k] = file
}
const js = buildSync({
  entryPoints: ['src/app.js'],
  bundle: true,
  minify: true,
  write: false,
  loader: { '.bin': 'binary', '.vert': 'text', '.frag': 'text', '.glsl': 'text' },
}).outputFiles[0].text
const license = [
  'LICENSE',
  'src/lib/Three-LICENSE.txt',
  'src/lib/LICENSE',
  'src/kestrel/LICENSE',
  'docs/assets/CALDERA-LICENSE',
  'CREDITS.md',
]
  .map((f) => read(f, 'utf8'))
  .join('\n')
mkdir('output', { recursive: true })
write('docs/.nojekyll', '')
const score = 'assets/sound.m4a'
for (const online of [true, false]) {
  const css = read('src/style.css', 'utf8').replace(
    'POSTER_URL',
    online ? 'poster.jpg' : 'data:image/jpeg;base64,' + read('docs/poster.jpg', 'base64'),
  )
  const code = ('window.textures=' + JSON.stringify(online ? urls : maps) + ';\n' + js).replace(
    /<\/script/gi,
    '<\\/script',
  )
  let html = read('src/index.html', 'utf8')
    .replace('/*STYLE*/', () => css)
    .replace('SCORE_URL', online ? score : 'data:audio/mp4;base64,' + read('docs/' + score, 'base64'))
  if (online) {
    write('docs/viewer.js', code)
    html = html.replace('<script>/*CODE*/</script>', '<script src="viewer.js"></script>')
  } else html = html.replace('/*CODE*/', () => code)
  write(
    online ? 'docs/index.html' : 'output/Hyper.html',
    html + '\n<!--\n' + license.replaceAll('--', '—') + '\n-->',
  )
}
