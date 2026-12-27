// Karbon Tırmanışı — yerel önizleme sunucusu. Kök adres (/) oyuna (web/index.html) yönlendirir.
// Kullanım: node tools/serve.cjs   (varsayılan port 3002, PORT ile değişir)
const http = require('http');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT) || 3002;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.json': 'application/json',
};
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  // Kökü oyuna yönlendir; böylece index.html içindeki göreli yollar (game.js, style.css, assets/) doğru çözülür.
  if (p === '/') { res.writeHead(302, { Location: '/web/index.html' }); return res.end(); }
  const file = path.join(ROOT, path.normalize(p));
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Bulunamadı: ' + p);
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(PORT, '0.0.0.0', () => console.log('Karbon Tırmanışı: http://localhost:' + PORT + '/'));
