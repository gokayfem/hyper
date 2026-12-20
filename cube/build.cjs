const { buildSync } = require('esbuild')
const { readFileSync: read, writeFileSync: write, existsSync } = require('node:fs')
const site = existsSync('../docs/cube/films') ? '../docs/cube/' : 'docs/'
require('node:fs').mkdirSync('output', { recursive: true })
const code = buildSync({ entryPoints: ['src/app.js'], bundle: true, minify: true, write: false })
  .outputFiles[0].text
const shader = [
  read('src/field.frag', 'utf8').replace('// LIBRARY', () =>
    ['hash', 'intersect'].map((f) => read('src/lib/' + f + '.glsl', 'utf8')).join('\n'),
  ),
  read('src/finish.frag', 'utf8'),
]
const urls = (lite) =>
  Array.from({ length: 16 }, (_, i) => 'films/' + (lite ? 'lite' : 'full') + i + '.jpg')
const file = (url, online, mime = 'image/jpeg') =>
  online ? url : 'data:' + mime + ';base64,' + read(site + url, 'base64')
for (let online of [true, false]) {
  let custom = 'window.source=' + JSON.stringify(shader) + ';\n'
  custom +=
    'window.films=' +
    JSON.stringify(
      online ? [urls(false), urls(true)] : [urls(false).map((x) => file(x, false)), null],
    ) +
    ';\n'
  const script = custom + code
  let h = read('src/index.html', 'utf8').replace('/*STYLE*/', () =>
    existsSync('src/app.css') ? read('src/app.css', 'utf8') : '',
  )
  if (existsSync(site + 'cover.jpg')) h = h.replace('COVER_URL', () => file('cover.jpg', online))
  if (existsSync(site + 'score.m4a'))
    h = h.replace('SCORE_URL', () => file('score.m4a', online, 'audio/mp4'))
  if (online) {
    write(site + 'app.js', script)
    h = h.replace('<!--JS-->', '<script src="app.js"></script>')
  } else
    h = h.replace(
      '<!--JS-->',
      () => '<script>' + script.replace(/<\/script/gi, '<\\/script') + '</script>',
    )
  h += '\n<!--\n' + read('src/lib/Shader-Skills-LICENSE', 'utf8') + '\n-->'
  write(online ? site + 'index.html' : 'output/Prism.html', h)
}
