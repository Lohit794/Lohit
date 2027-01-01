/* Build the same study app into one offline HTML file. */
const fs = require('node:fs');
const path = require('node:path');
const assets = path.join(__dirname, 'app/src/main/assets');
const read = file => fs.readFileSync(path.join(assets, file), 'utf8');
const data = (file, mime) => 'data:' + mime + ';base64,' + fs.readFileSync(path.join(assets, file)).toString('base64');
const css = read('design.css').replace(/url\((fonts\/[^)]+\.woff)\)/g, (_, file) => 'url(' + data(file, 'font/woff') + ')');
let page = read('index.html');
const scripts = [...page.matchAll(/<script defer src="([^"]+)"><\/script>/g)].map(([, file]) => {
  let code = read(file);
  // A single-file release has no service worker and must not register on its host.
  if (file === 'app.js') code = code.replace(/^if\('serviceWorker' in navigator.*$/m,'');
  if (code.includes('</script>')) throw new Error('Unexpected closing script tag in '+file);
  return '<script>' + code + '</script>';
}).join('\n');
const brand = data('mark.svg','image/svg+xml');
page = page.replace(/<script defer src="[^"]+"><\/script>/g, '')
  .replace('<link rel="manifest" href="app.webmanifest">', '')
  .replace('<link rel="stylesheet" href="design.css">', () => '<style>' + css + '</style>')
  .replace('</body>', () => scripts + '</body>')
  .replaceAll('mark.svg', brand)
  .replaceAll('study.webp', data('study.webp', 'image/webp'));
if (page.includes('serviceWorker.register(') || page.includes('src="study.webp"')) throw new Error('External references left');
const out = path.join(__dirname, 'build');
fs.mkdirSync(out, {recursive:true});
fs.writeFileSync(path.join(out, 'Bankstride.html'), page);
console.log('Built Bankstride.html');
