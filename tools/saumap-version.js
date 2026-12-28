// Raises the map's version by one and stamps the time, for the line on its loading screen,
// and gives its scripts the same number so that browsers fetch the new ones.
// Run once before every commit that changes saumap/:  node tools/saumap-version.js
const fs = require('fs'), path = require('path');
const file = path.join(__dirname, '..', 'saumap', 'index.html');
const page = fs.readFileSync(file, 'utf8');
const old = page.match(/id="ver" data-v="(\d+)" data-at="[^"]*"/);
if (!old) throw Error('version line not found in saumap/index.html');
const v = +old[1] + 1;
fs.writeFileSync(file, page
  .replace(old[0], `id="ver" data-v="${v}" data-at="${new Date().toISOString().slice(0, 19)}Z"`)
  .replace(/(src="[\w-]+\.js\?v=)\d+"/g, `$1${v}"`));
console.log('saumap version', v);
