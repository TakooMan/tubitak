// Karbon Tırmanışı — derleme betiği.
// assets/ klasöründeki araç resimlerini ve oyun müziğini (assets/music.mp3) tek
// HTML'e gömer ve src/ altındaki parçaları, CSS'i ve Matter.js'yi tek bir HTML
// dosyasına birleştirir. Ayrıca web/ klasörüne ayrı dosyalı sürümü (index.html +
// style.css + game.js + matter.min.js + assets/) yazar.
// Kullanım: node build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(root, 'src');
const read = (p) => fs.readFileSync(p, 'utf8');

// 1) Araç resimleri: assets/<ad>.png → SPRITE_IMAGES bloğu
const ASSETS = ['filiz', 'cekirge', 'katir', 'ayca', 'leaf'];
const assetsDir = path.join(root, 'assets');
const dataUrls = {}, relPaths = {};
for (const name of ASSETS) {
  const p = path.join(assetsDir, name + '.png');
  if (!fs.existsSync(p)) throw new Error(`assets/${name}.png bulunamadı (yer tutucular için: node tools/make_placeholder_assets.cjs)`);
  dataUrls[name] = 'data:image/png;base64,' + fs.readFileSync(p).toString('base64');
  relPaths[name] = 'assets/' + name + '.png';
}
const assetBlock = (map) => `const SPRITE_IMAGES = {\n${ASSETS.map(n => `  ${n}: '${map[n]}'`).join(',\n')}\n};`;
const START = '/* __ASSETS_START__ */', END = '/* __ASSETS_END__ */';
function withAssets(source, map) {
  const a = source.indexOf(START), b = source.indexOf(END);
  if (a < 0 || b < 0 || b < a) throw new Error('04_sprites.js: assets işaretleri bulunamadı');
  return source.slice(0, a + START.length) + '\n' + assetBlock(map) + '\n' + source.slice(b);
}

// 1b) Oyun müziği: assets/music.mp3 → AUDIO_FILES bloğu (05_audio.js)
// Tek HTML'de data URL olarak gömülür; web/ sürümünde assets/music.mp3'tür.
const audioPath = path.join(root, 'assets', 'music.mp3');
if (!fs.existsSync(audioPath)) throw new Error('assets/music.mp3 bulunamadı');
const audioData = { music: 'data:audio/mpeg;base64,' + fs.readFileSync(audioPath).toString('base64') };
const audioRel = { music: 'assets/music.mp3' };
const AUDIO_START = '/* __AUDIO_START__ */', AUDIO_END = '/* __AUDIO_END__ */';
function withAudio(source, map) {
  const a = source.indexOf(AUDIO_START), b = source.indexOf(AUDIO_END);
  if (a < 0 || b < 0 || b < a) throw new Error('05_audio.js: audio işaretleri bulunamadı');
  const block = `const AUDIO_FILES = {\n${Object.keys(map).map(n => `  ${n}: '${map[n]}'`).join(',\n')}\n};`;
  return source.slice(0, a + AUDIO_START.length) + '\n' + block + '\n' + source.slice(b);
}

const css = read(path.join(src, 'style.css'));
const matter = read(path.join(root, 'vendor', 'matter.min.js'));
const jsFiles = fs.readdirSync(src).filter(f => /^\d\d_.*\.js$/.test(f)).sort();
const appFor = (map, audioMap) => `(function () {\n'use strict';\n${jsFiles.map(f => {
  let code = read(path.join(src, f));
  if (f === '04_sprites.js') code = withAssets(code, map);
  if (f === '05_audio.js') code = withAudio(code, audioMap);
  return `\n/* ==================== ${f} ==================== */\n` + code;
}).join('\n')}\n})();`;

const template = read(path.join(src, 'template.html'));

// 2) Tek HTML dosyası (resimler ve müzik data URL olarak gömülü; tamamen çevrimdışı)
{
  const app = appFor(dataUrls, audioData);
  const out = template
    .replace('/*__CSS__*/', () => css)
    .replace('/*__MATTER__*/', () => matter)
    .replace('/*__APP__*/', () => app);
  const target = path.join(root, 'karbon-tirmanisi.html');
  fs.writeFileSync(target, out, 'utf8');
  console.log(`Derlendi: ${path.relative(root, target)} (${(Buffer.byteLength(out) / 1024).toFixed(1)} KB, ${jsFiles.length} JS parçası, ${ASSETS.length} resim + 1 müzik gömülü)`);
}

// 3) Ayrı dosyalı sürüm: web/ (index.html + style.css + game.js + matter.min.js + assets/)
{
  const webDir = path.join(root, 'web');
  fs.mkdirSync(path.join(webDir, 'assets'), { recursive: true });
  const app = appFor(relPaths, audioRel);
  const webHtml = template
    .replace('<style>\n/*__CSS__*/\n</style>', '<link rel="stylesheet" href="style.css">')
    .replace('<script>\n/*__MATTER__*/\n</script>', '<script src="matter.min.js"></script>')
    .replace('<script>\n/*__APP__*/\n</script>', '<script src="game.js"></script>');
  if (/__CSS__|__MATTER__|__APP__/.test(webHtml)) throw new Error('template.html: ayrı dosyalı sürüm için işaretler değiştirilemedi');
  fs.writeFileSync(path.join(webDir, 'index.html'), webHtml, 'utf8');
  fs.writeFileSync(path.join(webDir, 'style.css'), css, 'utf8');
  fs.writeFileSync(path.join(webDir, 'matter.min.js'), matter, 'utf8');
  fs.writeFileSync(path.join(webDir, 'game.js'), app, 'utf8');
  for (const name of ASSETS) fs.copyFileSync(path.join(assetsDir, name + '.png'), path.join(webDir, 'assets', name + '.png'));
  fs.copyFileSync(audioPath, path.join(webDir, 'assets', 'music.mp3'));
  console.log(`Derlendi: web/index.html + style.css + game.js + matter.min.js + assets/ (${(Buffer.byteLength(app) / 1024).toFixed(1)} KB JS, müzik: assets/music.mp3)`);
}
