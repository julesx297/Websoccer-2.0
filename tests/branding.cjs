const fs=require('fs'),path=require('path'),assert=require('assert'),vm=require('vm');
const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const m=JSON.parse(read('manifest.json')),i=read('index.html'),sw=read('sw.js');
assert.equal(m.name,'90:01');assert.equal(m.short_name,'90:01');assert.equal(m.start_url,'./');assert.equal(m.scope,'./');assert(i.includes('<title>90:01</title>')&&i.includes('apple-mobile-web-app-title" content="90:01"'));
const shell=vm.runInNewContext(sw.split('self.addEventListener')[0]+';SHELL');
for(const icon of m.icons){const b=fs.readFileSync(path.join(root,icon.src)),[w,h]=icon.sizes.split('x').map(Number);assert.equal(b.readUInt32BE(16),w);assert.equal(b.readUInt32BE(20),h);assert(shell.includes(icon.src))}
assert(m.icons.some(x=>x.purpose==='maskable'));
assert(shell.includes('icons/wordmark-9001.svg')&&shell.includes('icons/apple-touch-icon-9001.png'));
for(const [_,url] of i.matchAll(/(?:src|href)="([^"]+\?v=[^"]+)"/g))assert(shell.includes(url),url);
for(const f of ['js/home.js','js/draft.js','sb.js']){assert(read(f).includes('icons/wordmark-9001.svg'));assert(!read(f).includes('HEAD COACH'))}
assert(read('sb.js').includes("DOM='websoccer.app'"));assert(sw.includes("d.title||'90:01'"));
console.log('Branding: matching app name, icon dimensions, maskable icon, cached logo assets and unchanged app identity passed.');
