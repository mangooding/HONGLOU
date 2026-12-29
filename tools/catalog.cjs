// Build both browser bundles from UTF-8 JSON and the original WebP images.
// Run with Node 18+ from any directory, no external packages required.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const file = p => path.join(__dirname,'..',p);
const read = key => JSON.parse(fs.readFileSync(file('data/'+key+'.json'),'utf8').replace(/^\uFEFF/,''));
const pics = read('portraits');
const additions = read('audit').map(p => ({...p, supplement:true}));
const people = [...read('families'), ...read('others'), ...read('supplement'), ...additions];
const names = new Set(people.map(p => p.name));
assert.equal(names.size,people.length,'存在同名条目');
assert.equal(people.filter(p => p.group==='金陵十二钗').length,12);
assert.deepEqual(Object.keys(pics).sort(),Array.from(names).sort(),'画像名录与人物表不符');
assert.equal(new Set(Object.values(pics)).size,names.size,'有画像被重复使用');
const chapters = read('chapters');
const index = new Map(people.map(p=>[p.name,p]));
const participants = new Set();
let events = 0;
assert.equal(chapters.length,120);
for (const [i,chapter] of chapters.entries()) {
  const n = i+1;
  assert(chapter.title && chapter.events.length,'第'+n+'回缺题或无事件');
  const seen = new Set();
  for (const [from,to,term,story] of chapter.events) {
    assert(index.has(from) && index.has(to) && from!==to && term && story,'第'+n+'回关系错误 '+from+' → '+to);
    assert(!seen.has(story),'第'+n+'回重复记事 '+story);
    seen.add(story);
    participants.add(from);
    participants.add(to);
    // Keep the original kinship label, even when this pair meets in many chapters.
    const links = index.get(from).links;
    if (!links.some(([other])=>other===to)) links.push([to,term]);
    events++;
  }
}
for (const p of people) assert(participants.has(p.name),p.name+' 未列入逐回记录');
let count = 0;
const image = p => {
  const bytes = fs.readFileSync(file(p));
  assert.equal(bytes.toString('ascii',8,12),'WEBP',p);
  return 'data:image/webp;base64,'+bytes.toString('base64');
};
const assets = [image('art/sky.webp')];
const portraits = new Set();
for (const p of people) {
  const name = p.name;
  assert(name && p.group && p.role && p.bio && typeof p.alias==='string',name);
  assert(Number.isInteger(p.chapter) && p.chapter>=1 && p.chapter<=120,name+' 回数错误');
  assert(['男','女'].includes(p.gender) && ['子','青','中','老'].includes(p.age),name);
  assert(Array.isArray(p.links) && p.links.length,name+' 缺少关联');
  const seen = new Set();
  for (const [other,term] of p.links) {
    assert(other!==name && names.has(other) && term,name+' → '+other+' 关系错误');
    assert(!seen.has(other),name+' → '+other+' 重复关联');
    seen.add(other);
    count++;
  }
  p.pic = pics[name];
  assert(/^[A-Z]\d{2}$/.test(p.pic),name+' 图片编号错误');
  const portrait = image('art/people/'+p.pic+'.webp');
  assert(!portraits.has(portrait),name+' 画像内容重复');
  portraits.add(portrait);
  assets.push(portrait);
}
fs.writeFileSync(file('data/cast.js'),'window.CAST='+JSON.stringify(people)+';\nwindow.READING='+JSON.stringify(chapters)+';\n');
// file: origins cannot use adjacent files as canvas or WebGL textures.
fs.writeFileSync(file('art/offline.js'),'window.offlineArt='+JSON.stringify(assets)+';\n');
console.log(people.length+' 人，'+count+' 条有向关系，'+(assets.length-1)+' 幅独立绣像，'+events+' 条逐回记录');
