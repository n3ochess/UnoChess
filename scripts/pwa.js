// Corre depois de "expo export -p web": copia os ficheiros PWA e liga-os ao index.html
const fs = require('fs');
const path = require('path');
const dist = path.join(__dirname, '..', 'dist');
const pwa = path.join(__dirname, '..', 'pwa');
for (const f of fs.readdirSync(pwa)) fs.copyFileSync(path.join(pwa, f), path.join(dist, f));
const file = path.join(dist, 'index.html');
let html = fs.readFileSync(file, 'utf8');
const tags =
  '<link rel="manifest" href="manifest.json">' +
  '<meta name="theme-color" content="#1b1030">' +
  '<meta name="apple-mobile-web-app-capable" content="yes">' +
  '<link rel="apple-touch-icon" href="icon-192.png">' +
  '<link rel="icon" href="icon-192.png">' +
  '<script>if("serviceWorker" in navigator)window.addEventListener("load",function(){navigator.serviceWorker.register("sw.js")})</script>';
html = html.replace('</head>', tags + '</head>');
fs.writeFileSync(file, html);
fs.copyFileSync(file, path.join(dist, '404.html'));
console.log('PWA pronta em dist/');
