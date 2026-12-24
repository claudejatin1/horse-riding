import fs from 'fs'; const r = f => fs.readFileSync('src/' + f, 'utf8'), V = '0.180.0', js = fs.readdirSync('src').filter(f => f.endsWith('.js')).sort().map(r).join('\n');
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Long Rein</title>
<meta name="description" content="Long Rein is a 3D open-world horse riding game that runs in the browser. You ride, jump, feed and brush a detailed horse across five landscapes: countryside, forest, snowy mountains, desert and tropical beach. It has four seasons, changing weather, a day and night cycle and several cameras. Also known as a horse simulator or equestrian game.">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;600&family=Marcellus&display=swap">
<style>
${r('style.css')}</style>
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@${V}/build/three.module.min.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@${V}/examples/jsm/"}}</script>
</head>
<body>
${r('body.html')}
<script>addEventListener('error',e=>{if(!window.__ready&&e.target?.tagName==='SCRIPT')document.getElementById('msg').textContent='The 3D library could not be downloaded. Check your internet connection and reload.'},true)</script>
<script>${fs.readFileSync('vendor/qrcode.js', 'utf8')}</script>
<script type="module">
${js}
</script>
</body>
</html>
`; fs.mkdirSync('dist', { recursive: true }); fs.writeFileSync('dist/horse-riding-game.html', html); console.log((html.length / 1024).toFixed(0) + ' KB');
