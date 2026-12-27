'use strict'
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'../app/src/main/assets',name),'utf8');
const ctx={self:{}};
vm.runInNewContext(read('catalog.js'),ctx);
const meta=JSON.parse(read('meta.json'));
const fixture=read('index.m3u');
const normal=ctx.parse(fixture,meta,false);
const extra=ctx.parse(fixture,meta,true);
assert.ok(normal.length>8000 && extra.length>normal.length);
assert.equal(new Set(normal.map(c=>c.id)).size,normal.length);
assert.ok(normal.every(c=>c.sources.every(src=>src.u.startsWith('https://'))));
assert.ok(normal.find(c=>c.id==='DDSports.in').sources.length>=2);
assert.ok(normal.find(c=>c.id==='TV9Telugu.in').tel);
assert.ok(normal.find(c=>c.id==='ETVTelugu.in').logo.startsWith('logos/'));
const test=[
  '#EXTM3U',
  '#EXTINF:-1 tvg-id="First.in@HD" group-title="News;General",First (1080p)',
  '#EXTVLCOPT:option=unsupported',
  'https://example.invalid/a.m3u8',
  '#EXTINF:-1 tvg-id="First.in@SD" group-title="News",First (360p)',
  'https://example.invalid/b.m3u8',
  '#EXTINF:-1 tvg-id="Other.in@SD" group-title="News",Invalid',
  'file:///etc/hosts',
  '#EXTINF:-1 tvg-id="Other.in@SD" group-title="News",Other',
  'http://example.invalid/example.m3u8'
].join('\r\n');
const a=ctx.parse(test,meta,false);
assert.equal(a.length,1);
assert.equal(a[0].sources.length,2);
assert.equal(a[0].name,'First');
assert.equal(a[0].max,1080);
assert.equal(ctx.parse(test,meta,true).length,2);
console.log('Directory checks passed',normal.length,extra.length);
