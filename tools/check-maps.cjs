/* Run with node tools/check-maps.cjs from the repository root. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
global.window=global;
require('../data/cast.js');
require('../data/atlas.js');
require('../data/estates.js');
require('../data/outside.js');

const people=new Set(CAST.map(p=>p.name));
const {areas,extra,additions,mentions,aliases}=ESTATES;
const files=new Set([...Object.keys(areas),'outside']),ids=new Set(),names=new Set(),counts={};
const included=new Set();
assert.equal(OUTSIDE.audit.length,120);
assert(OUTSIDE.audit.every(line=>typeof line==='string'&&line.trim()));
const validChapter=n=>Number.isInteger(n)&&n>=1&&n<=READING.length;
const outsideIds=new Set();
for(const k of Object.keys(OUTSIDE.mentions))assert(validChapter(Number(k)),k);
for(const [i,s] of [...ATLAS,...extra,...OUTSIDE.scenes].entries()){
  const key=s.key||'garden',id='map'+(i+1);
  if(i>=ATLAS.length+extra.length)assert.equal(key,'outside',id);
  assert(Object.hasOwn(areas,key)||key==='outside',key);
  assert(!files.has(s.file),s.file);
  files.add(s.file);ids.add(id);names.add(s.name);
  const points=s.points.concat(additions[s.file]||[]);
  assert(points.length>0&&points.length<100,id);
  counts[key]=(counts[key]||0)+points.length;
  for(const [j,p] of points.entries()){
    ids.add(id+'-'+(j+1));names.add(p.label);
    assert(READING[p.ch-1]&&p.text&&p.label,p.label);
    if(key==='outside'){
      outsideIds.add(id+'-'+(j+1));
      assert(s.theme&&p.ref&&p.kind&&validChapter(p.ch),p.label);
      assert(!p.tags||p.tags.every(t=>typeof t==='string'&&t.length>0),p.label)
    }
    assert(p.people.length>0&&p.people.every(n=>people.has(n)),p.label+' '+p.people);
    included.add(p.ch)
  }
  for(const p of [s,...points]){
    assert(p.x>0&&p.x<100&&p.y>0&&p.y<100,id+' '+(p.label||p.name))
  }
}
for(const name of Object.keys(aliases))assert(names.has(name),name);
for(const key of Object.keys(additions))assert(ATLAS.some(s=>s.file===key),key);
for(const route of OUTSIDE.routes){
  assert(route.stops.length>1);
  for(const [scene,point] of route.stops)assert(ids.has('map'+scene+'-'+point),route.name)
}
for(let i=1;i<=120;i++){
  assert(Array.isArray(mentions[i]),'缺第'+i+'回');
  for(const id of OUTSIDE.mentions[i]||[])assert(outsideIds.has(id),id);
  for(const id of [...mentions[i],...(OUTSIDE.mentions[i]||[])]){assert(ids.has(id),id);included.add(i)}
}
for(const f of files)assert(fs.statSync('art/maps/'+f+'.webp').size>0,f);
console.log(files.size+' 幅图',counts,included.size+' 回有地点关联')
