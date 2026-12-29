"use strict";
const $=id=>document.getElementById(id),cast=window.CAST,byName=new Map(cast.map((p,i)=>[p.name,i]));
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e};
const escapeText=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const art=i=>window.offlineArt?.[i+1]||'art/people/'+cast[i].pic+'.webp';
const thumb=i=>'<span class="thumb"><img alt="" src="'+art(i)+'"></span>';
const links=cast.map(p=>new Map(p.links.map(([n,t])=>[byName.get(n),t])));
cast.forEach((p,i)=>{p.links.forEach(([n,t])=>{const j=byName.get(n);if(j!=null&&!links[j].has(i))links[j].set(i,'← '+t)})});
const related=links.map((m,i)=>Array.from(m).filter(([j])=>j!=null&&i!==j));
const added='本次补录';
function chapterName(n){
 const digit='零一二三四五六七八九',t=Math.floor(n%100/10),u=n%10;
 return (n>=100?'一百':'')+(t?(n>=100||t>1?digit[t]:'')+'十':n>100?'零':'')+(u?digit[u]:'')
}
const chapters=new Map();
for(let c=1;c<=120;c++){
 for(const label of [String(c),String(c).padStart(3,'0'),chapterName(c)]){
   chapters.set(label,c)
 }
}
function parseChapter(query){
 const q=query.normalize('NFKC').replace(/\s/g,'');
 if(!/^[0-9]+$|^第|回$/.test(q))return 0;
 return chapters.get(q.replace(/^第|回$/g,''))||0
}
function searchBook(query){
 const q=query.normalize('NFKC').trim();
 if(activeChapter)return Reading.people(activeChapter);
 const results=[];
 cast.forEach((p,i)=>{
   if(group===added?!p.supplement:group!=='全部'&&p.group!==group)return;
   const name=p.name.normalize('NFKC');
   const rank=!q||name===q?0:p.alias.split(' ').includes(q)?1:name.includes(q)?2:p.alias.includes(q)?3:[p.role,p.group,p.bio].some(s=>s.normalize('NFKC').includes(q))?4:-1;
   if(rank>=0)results.push([i,rank]);
 });
 return results.sort((a,b)=>a[1]-b[1]).map(([i])=>i)
}
const saveBlob=(data,name)=>{const a=el('a');a.href=URL.createObjectURL(data);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
let tm;function say(message){const e=$('toast');($('card').open?$('card'):document.body).append(e);e.textContent=message;e.className='show';clearTimeout(tm);tm=setTimeout(()=>e.className='',2300)}
const track=$('track'),sound=$('sound'),dialog=$('card'),leaf=dialog.querySelector('.leaf');
let muted=false;
function music(on){if(on){track.volume=.58;track.play().catch(()=>say("点右上角声波开启配乐"))}else track.pause()}
function audioLabel(){sound.classList.toggle('on',!track.paused);sound.setAttribute('aria-label',sound.title=track.paused?'播放配乐':'暂停配乐')}
track.onplay=track.onpause=audioLabel;sound.onclick=()=>{muted=!track.paused;music(!muted)};
$('enter').onclick=()=>{if(!muted)music(true)};
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
if(!document.fullscreenEnabled)$('full').hidden=true;
let page='home',current=-1,stack=[],pos=[0,0],sheet=0,group='全部',visible=cast.map((_,i)=>i);
let activeChapter=0;
function sectionHash(){
 if(page==='map')return Atlas.hash();
 if(page==='lake')return Lake.hash();
 if(page!=='book')return page;
 return activeChapter?'ch'+activeChapter:group===added?'new':'book'
}
function openPerson(i,ev){
 if(!cast[i]||current===i)return;
 pos=ev?.clientX?[ev.clientX-innerWidth/2,ev.clientY-innerHeight/2]:[0,0];
 location.hash=sectionHash()+'/'+encodeURIComponent(cast[i].name);
}
function closeCard(){
 if(current>=0){history.replaceState(null,'','#'+sectionHash());route()}
}
function change(n){
 const a=page==='book'&&visible.includes(current)&&visible.length>1?visible:cast.map((_,i)=>i);
 openPerson(a[(a.indexOf(current)+n+a.length)%a.length]);
}
function route(){
 const [url,name]=location.hash.slice(1).split('/');
 const ch=/^ch\d{1,3}$/.test(url)?parseChapter(url.slice(2)):0;
 const lake=/^lake[1-6]?$/.test(url),map=/^map([1-6](-[1-6])?)?$/.test(url);
 const next=ch||url==='new'?'book':map?'map':lake?'lake':['scroll','book'].includes(url)?url:'home';
 let target;try{target=byName.get(decodeURIComponent(name||''))}catch{}
 const changed=next!==page;
 if(changed&&page==='lake')Lake.leave();
 page=next;document.body.dataset.page=page;
 document.querySelectorAll('main section').forEach(s=>s.hidden=s.id!==page);
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.hash==='#'+page));
 if(page==='book'){
   if(ch!==activeChapter){
     activeChapter=ch;
     $('query').value=ch?'第'+chapterName(ch)+'回':'';
     choose(url==='new'?added:'全部');
     $('book').scrollTop=0;
   }else if(url==='new'&&group!==added)choose(added);
   else if(url==='book'&&group===added)choose('全部');
   else if(!$('list').childElementCount)renderBook()
 }
 if(page==='scroll')Roll.show();
 if(map)Atlas.show(url);
 if(lake&&(changed||(!dialog.open&&url.length>4)))Lake.enter(Number(url.slice(4)));
 if(target===undefined){
   current=-1;stack=[];dialog.close();
   document.title=map?Atlas.title()+' · 园景地图':ch?'第'+chapterName(ch)+'回 · 红楼梦':'红楼梦 · 大观园';
   if(page==='lake')Lake.resume();
 }else{
   if(page==='lake')Lake.freeze();
   if(stack.at(-1)===target)stack.pop();else if(current>=0&&current!==target)stack.push(current);
   current=target;sheet=0;renderCard();
 }
}
function renderCard(){
 const p=cast[current];
 document.title=p.name+' · 红楼梦';
 $('goBack').textContent=stack.length?'‹ '+cast[stack.at(-1)].name:'‹ 返回';
 $('name').textContent=p.name;$('name').style.fontSize=p.name.length>3?'clamp(21px,3.6vw,'+Math.min(45,340/p.name.length)+'px)':'';
 $('alias').textContent=(p.alias||p.role).split(' ').slice(0,2).join(' · ');
 $('rank').textContent=p.group;
 dialog.dataset.long=p.name.length>5?'yes':'no';
 $('face').src=art(current);$('face').alt=p.name;
 $('role').textContent=p.role;$('story').textContent=p.bio;
 $('source').innerHTML=(p.chapter?'<a target="_blank" rel="noopener" href="https://zh.wikisource.org/zh-hans/紅樓夢/第'+String(p.chapter).padStart(3,'0')+'回">原著 · 第'+p.chapter+'回 ↗</a>':'百二十回本')+(p.alias?'　'+escapeText(p.alias.split(' ').slice(2).join(' · ')):'');
 Atlas.linkPerson(p.name);
 Reading.timeline(current);
 graph();if(!dialog.open)dialog.showModal();
 leaf.scrollTop=0;leaf.classList.remove('flip');leaf.style.setProperty('--x',pos[0]*.55+'px');leaf.style.setProperty('--y',pos[1]*.55+'px');
 void leaf.offsetWidth;leaf.classList.add('flip');pos=[0,0];
}
function graph(){
 const arr=related[current],limit=6,N=Math.ceil(arr.length/limit);
 $('degree').textContent=arr.length+' 人'+(arr.slice(sheet*limit,sheet*limit+limit).some(x=>x[1].startsWith('←'))?' · ← 反向':'');$('pager').textContent='';
 if(N>1){const move=(label,d)=>{const b=el('button','',label);b.onclick=()=>{sheet=(sheet+d+N)%N;graph()};return b};
 $('pager').append(move('‹',-1),(sheet+1)+' / '+N,move('›',1))}
 const g=$('graph'),slice=arr.slice(sheet*limit,sheet*limit+limit);
 let lines='',html='';
 slice.forEach(([i,r],k)=>{
  const n=slice.length,x=k%2?80:20,rows=k%2?Math.floor(n/2):Math.ceil(n/2),y=50+(Math.floor(k/2)-(rows-1)/2)*33;
  lines+='<line x1="50%" y1="50%" x2="'+x+'%" y2="'+y+'%"/>';
  html+='<button data-i="'+i+'" style="left:'+x+'%;top:'+y+'%;animation-delay:'+k*38+'ms">'+thumb(i)+'<span><b>'+escapeText(cast[i].name)+'</b><small>'+escapeText(r)+'</small></span></button>';
 });
 g.innerHTML='<svg aria-hidden="true">'+lines+'</svg>'+html+'<span class="center">'+escapeText(cast[current].name)+'</span>';
 for(const b of g.querySelectorAll('b'))b.classList.toggle('long',b.textContent.length>5);
 g.querySelectorAll('button').forEach(b=>b.onclick=e=>openPerson(+b.dataset.i,e));
 $('degree').title='← 表示从相邻人物指向本人的关联';
}
$('goBack').onclick=()=>stack.length?openPerson(stack.at(-1)):closeCard();
$('close').onclick=closeCard;$('prev').onclick=()=>change(-1);$('next').onclick=()=>change(1);
dialog.oncancel=e=>{e.preventDefault();closeCard()};dialog.onclick=e=>{if(e.target===dialog)closeCard()};
$('inScroll').onclick=()=>{const i=current;history.replaceState(null,'','#scroll');route();Roll.locate(i)};
$('share').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);say('人物链接已复制')}catch{prompt('人物链接',location.href)}};
$('download').onclick=async()=>{
 const p=cast[current],a=$('face');
 try{
   await Promise.all([a.decode(),document.fonts.load('50px Brush')]);
   const c=el('canvas');c.width=900;c.height=1300;const ctx=c.getContext('2d');
   ctx.fillStyle='#faf0dd';ctx.fillRect(0,0,900,1300);
   const ratio=Math.max(830/a.naturalWidth,1040/a.naturalHeight);
   const width=a.naturalWidth*ratio,height=a.naturalHeight*ratio;
   ctx.save();ctx.beginPath();ctx.rect(35,35,830,1040);ctx.clip();
   ctx.drawImage(a,(900-width)/2,35+(1040-height)*.2,width,height);ctx.restore();
   ctx.fillStyle='#902921';ctx.textAlign='center';ctx.font='95px Brush,serif';ctx.fillText(p.name,450,1182,816);
   ctx.font='32px serif';ctx.fillStyle='#433022';ctx.fillText([p.group,p.role,'《红楼梦》第'+p.chapter+'回'].join('　·　'),450,1255,820);
   ctx.strokeStyle='#946532';ctx.lineWidth=3;ctx.strokeRect(18,18,864,1264);
   c.toBlob(b=>b?saveBlob(b,p.name+'-红楼梦.png'):say('画像保存失败'))
 }catch{say('画像载入失败，请稍后重试')}
};
let swipe;dialog.querySelector('.portrait').ontouchstart=e=>swipe=e.touches[0].clientX;
dialog.querySelector('.portrait').ontouchend=e=>{const d=e.changedTouches[0].clientX-swipe;if(Math.abs(d)>58)change(d>0?-1:1)};
document.addEventListener('keydown',e=>{if(dialog.open){if(e.key==='ArrowRight')change(1);if(e.key==='ArrowLeft')change(-1)}else if(page==='lake'&&e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();$('toggle').click()}});
$('total').textContent=cast.length;
for(const [name,x,y] of [['史湘云',36.8,35],['林黛玉',53.4,41],['贾宝玉',68.4,28],['薛宝钗',80,40],['王熙凤',91.4,20]]){
 const i=byName.get(name);
 const b=el('button');b.innerHTML=thumb(i)+cast[i].name;b.onclick=e=>openPerson(i,e);$('lineup').append(b);
 const pin=el('button');pin.setAttribute('aria-label','翻阅'+name+'人物卡');pin.style.cssText='left:'+x+'%;top:'+y+'%';pin.append(el('span','',cast[i].name));pin.onclick=b.onclick;$('pins').append(pin)
}
const groups=['全部',added,'金陵十二钗',...new Set(cast.map(p=>p.group).filter(x=>x!=='金陵十二钗'))];
function choose(v){
 group=v;
 for(const b of $('filters').children){
   const selected=b.textContent===v;
   b.classList.toggle('chosen',selected);
   b.setAttribute('aria-pressed',String(selected))
 }
 renderBook();
}
groups.forEach((v,i)=>{
 const b=el('button',i?'':'chosen',v);
 b.setAttribute('aria-pressed',String(!i));
 b.onclick=()=>{choose(v);history.replaceState(null,'','#'+sectionHash())};
 $('filters').append(b)
});
function renderBook(){
 Reading.display(activeChapter);
 visible=searchBook($('query').value);const out=document.createDocumentFragment();
 visible.forEach(i=>{
 const p=cast[i],b=el('button','entry'),img=el('img');img.alt='';img.loading='lazy';img.src=art(i);
 const s=el('span','',p.name);if(p.name.length>5)s.className='long';s.append(el('small','',p.alias?.split(' ')[0]||p.role));b.append(img,s);
 b.onclick=e=>openPerson(i,e);out.append(b);
 });
 $('count').textContent=visible.length+' / '+cast.length+' 人';
 if(!visible.length)out.append('未找到人物，请换个称谓或选择全部。');
 $('list').replaceChildren(out)
}
$('query').oninput=()=>{
 const ch=parseChapter($('query').value);
 if(ch!==activeChapter){
   activeChapter=ch;
   choose('全部');
   history.replaceState(null,'','#'+sectionHash());
   document.title=ch?'第'+chapterName(ch)+'回 · 红楼梦':'红楼梦 · 大观园'
 }else renderBook()
};
window.addEventListener('hashchange',route);
window.addEventListener('DOMContentLoaded',route);

for(let i=0;i<14;i++){const p=el('i');p.style.cssText='left:'+(6+(i*47)%95)+'%;animation-delay:-'+(i*4.7)+'s;animation-duration:'+(13+(i*7)%12)+'s';document.querySelector('.flutter').append(p)}
