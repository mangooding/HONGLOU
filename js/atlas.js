'use strict';
const Atlas=(()=>{
 const {extra,additions,mentions,aliases}=window.ESTATES;
 const outside=window.OUTSIDE,areas={...window.ESTATES.areas,outside:'府外'};
 const scenes=window.ATLAS.concat(extra,outside.scenes),view=$('mapView'),plane=$('mapPlane'),image=$('mapArt');
 const home=key=>key==='garden'?'map':'map-'+key;
 scenes.forEach((s,i)=>{
   s.key=s.key||'garden';s.id=i+1;
   if(additions[s.file])s.points.push(...additions[s.file])
 });
 const group=key=>scenes.filter(s=>s.key===key);
 const pins=$('mapPins'), panel=$('gazette'), labels=$('mapLabels'), status=$('mapStatus');
 const ord='壹贰叁肆伍陆', url=(s,p)=>'map'+(s||'')+(p?'-'+p:'');
 const routes=[
   {name:'刘姥姥游园',stops:[[6,2],[1,2],[2,1],[3,5],[5,4],[6,6],[4,6]]},
   {name:'香菱学诗',stops:[[2,4],[3,6],[1,5]]}
 ];
 const bookIndex=window.READING.map(()=>[]),entries=[];
 for(const s of scenes){
   entries.push({s,place:s.name,id:url(s.id),words:[s.name,s.verse,s.theme,areas[s.key],...(aliases[s.name]||[]),...(s.tags||[])]});
   s.points.forEach((p,i)=>{
     const entry={s,p,place:p.label,id:url(s.id,i+1),words:[p.label,...(aliases[p.label]||[]),...(p.tags||[]),p.kind,p.ref,
       ...p.people.flatMap(name=>[name,cast[byName.get(name)].alias]),p.text]};
     entries.push(entry);bookIndex[p.ch-1].push(entry)
   })
 }
 const byUrl=new Map(entries.map(e=>[e.id,e]));
 for(const [chapter,ids] of Object.entries(mentions)){
   const list=bookIndex[chapter-1];
   for(const id of [...ids,...(outside.mentions[chapter]||[])]){
     const e=byUrl.get(id);
     if(e&&!list.some(other=>other.id===id||(!e.p&&e.s===other.s)))list.push(e)
   }
 }
 function inChapter(n){
   const box=$('chPlaces'),list=bookIndex[n-1];
   box.hidden=!list.length;box.replaceChildren();
   for(const [heading,match] of [['本回景事',true],['提及地点',false]]){
     const row=el('div');
     for(const e of list){
       if((e.p?.ch===n)!==match)continue;
       const a=link(e.id,e.place);a.title=areas[e.s.key]+' · '+e.s.name;
       row.append(a)
     }
     if(row.childElementCount){row.prepend(el('b','',heading));box.append(row)}
   }
   const note=outside.audit[n-1];
   if(note)box.append(el('p','ch-note','府外 · '+note))
 }
 const input=$('placeQuery'),results=$('placeResults');
 function hideResults(){input.value='';results.hidden=true}
 function findPlaces(){
   const q=input.value.normalize('NFKC').trim(),n=parseChapter(q);
   if(!q){hideResults();return}
   const ranked=n?bookIndex[n-1]:entries.map(e=>{
     const hits=e.words.filter(Boolean);
     const rank=e.place===q?-2:e.p?.tags?.includes(q)?-1:hits.includes(q)?0:e.place.includes(q)?1:hits.some(t=>t.includes(q))?2:3;
     return {e,rank}
   }).filter(o=>o.rank<3).sort((a,b)=>a.rank-b.rank).map(o=>o.e);
   results.replaceChildren();
   if(n)results.append(link('ch'+n,'翻到第'+chapterName(n)+'回 ›'));
   if(!ranked.length)results.append(el('p','',n?'这回未标出具体地点':'未找到地点，试试别名或回次'));
   for(const {s,p,place,id} of ranked){
     const a=link(id,place);
     const sub=[s.theme||areas[s.key],s.name];
     if(s.name===place)sub.pop();
     if(p&&(!n||p.ch===n))sub.push('第'+p.ch+'回');
     if(n&&n!==p?.ch)sub.push('本回提及');
     a.append(el('small','',sub.join(' · ')));
     results.append(a)
   }
   results.hidden=false;results.scrollTop=0
 }
 input.oninput=findPlaces;
 input.onkeydown=e=>{
   if(e.isComposing)return;
   if(e.key==='Enter'&&!results.hidden)(results.querySelector('a[href^="#map"]')||results.querySelector('a'))?.click();
   if(e.key==='ArrowDown')results.querySelector('a')?.focus()
 };
 results.onclick=hideResults;
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!results.hidden)hideResults()});
 document.addEventListener('pointerdown',e=>{if(!results.hidden&&!e.target.closest('.place-search'))hideResults()});
 let district='garden',scene=-1,point=0,zoom=1,x=0,y=0,width=0,height=0,dragged=false;
 const touches=new Map(), bound=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 function link(href,text,cls){
   const a=el('a',cls,text);a.href='#'+href;return a
 }
 function title(){return scene?scenes[scene-1].name+' · '+scenes[scene-1].points[point-1].label:areas[district]+'全图'}
 function hash(){return scene?url(scene,point):home(district)}
 function accepts(id){
   if(Object.keys(areas).some(k=>home(k)===id))return true;
   const m=id.match(/^map([1-9]\d?)(?:-([1-9]\d?))?$/);
   return !!(m&&scenes[m[1]-1]?.points[(m[2]||1)-1])
 }
 const numeral=(i,total)=>total<=6?ord[i]:String(i+1);
 function seal(text){return el('span','atlas-seal',text)}
 function overview(){
   const abroad=district==='outside';
   const title=el('h2','',abroad?'府外诸景':areas[district]);title.append(seal('全图'));
   const list=el('div','scene-list'), trails=el('div','trails');
   const here=group(district);
   here.forEach((s,i)=>{
     const a=link(url(s.id),'','scene-row');
     a.append(el('em','',numeral(i,here.length)),el('b','',s.name),el('small','',s.verse),el('i','','›'));
     list.append(a)
   });
   const count=here.reduce((n,s)=>n+s.points.length,0);
   panel.replaceChildren(title,el('p','atlas-note',here.length+' 幅分图 · '+count+' 则记事 · 位置为示意'));
   if(district==='garden'||abroad){
     const walks=abroad?outside.routes:routes;
     walks.forEach(r=>trails.append(link(url(...r.stops[0]),r.name+'  ›')));
     panel.append(trails)
   }
   if(abroad)panel.append(guide(here,list));
   panel.append(list);
   if(district==='ning')panel.append(el('p','atlas-note','第十六回拆墙接园。第七十五回仍写到天香楼、丛绿堂，图中合绘前后景物。'))
 }
 const shelf={theme:'全部',chapter:0,open:false};
 function guide(here,list){
   const tools=el('div','outside-guide'),tabs=el('div','theme-list');
   const themes=['全部',...new Set(here.map(s=>s.theme))];
   for(const theme of themes){
     const b=el('button','',theme);
     b.setAttribute('aria-pressed',String(theme===shelf.theme));
     b.onclick=()=>{
       shelf.theme=theme;
       for(const a of tabs.children)a.setAttribute('aria-pressed',String(a===b));
       here.forEach((s,i)=>{
         const hide=theme!=='全部'&&theme!==s.theme;
         list.children[i].hidden=hide;pins.children[i].hidden=hide
       });
       setLabels(true);fit()
     };
     tabs.append(b)
   }
   if(shelf.theme!=='全部')tabs.children[themes.indexOf(shelf.theme)].click();
   // Read the chapter guide without leaving the map.
   const fold=el('details','journey'),summary=el('summary','','逐回寻景');
   const row=el('div','journey-row'),select=el('select'),prev=el('button','','‹'),next=el('button','','›');
   select.setAttribute('aria-label','选择府外场景回次');
   prev.setAttribute('aria-label','上一回');next.setAttribute('aria-label','下一回');
   const text=el('p'),stops=el('div','journey-stops');
   window.READING.forEach(({title},i)=>select.add(new Option('第'+chapterName(i+1)+'回　'+title,i+1)));
   function read(n){
     shelf.chapter=n;
     select.value=String(n);prev.disabled=n===1;next.disabled=n===120;
     text.textContent=outside.audit[n-1];stops.replaceChildren();
     for(const e of bookIndex[n-1]){
       if(e.s.key!=='outside')continue;
       const label=e.p?.ch===n?e.place:e.place+'（提及）';
       stops.append(link(e.id,label))
     }
     stops.append(link('ch'+n,'翻书 ›'))
   }
   prev.onclick=()=>read(+select.value-1);next.onclick=()=>read(+select.value+1);
   select.onchange=()=>read(+select.value);
   fold.open=shelf.open;fold.ontoggle=()=>{shelf.open=fold.open};
   read(shelf.chapter||activeChapter||1);row.append(prev,select,next);fold.append(summary,row,text,stops);
   tools.append(tabs,fold);return tools
 }
 function detail(){
   const s=scenes[scene-1],p=s.points[point-1];
   const top=el('div','atlas-top'),title=el('h2','',s.name);
   const here=group(district),index=here.indexOf(s);
   top.append(link(home(district),'‹ 全图'),title);
   if(scene<=6)top.append(link('lake'+scene,'巡游 ›','see-lake'));
   else top.append(el('small','',(index+1)+' / '+here.length));
   const list=el('div','spot-list');
   s.points.forEach(({label},i)=>{
     const a=link(url(scene,i+1),'');
     a.append(el('i','',numeral(i,s.points.length)),el('span','',label));
     if(point===i+1)a.setAttribute('aria-current','location');
     list.append(a)
   });
   const article=el('article','map-tale'),head=el('div','tale-head');
   const chapter=link('ch'+p.ch,'第'+chapterName(p.ch)+'回 ›');
   chapter.title=window.READING[p.ch-1].title;
   head.append(el('h3','',p.label),chapter);
   if(p.kind)article.append(el('div','tale-kind',s.theme+' · '+p.kind));
   const people=el('div','map-people');
   for(const n of p.people){
     const b=el('button'),index=byName.get(n);
     b.innerHTML=thumb(index);b.append(n);b.onclick=e=>openPerson(index,e);people.append(b)
   }
   article.append(head,el('p','',p.text),people);
   if(p.ref){
     const a=el('a','witness','原文 · '+p.ref+' ↗');
     a.target='_blank';a.rel='noopener';a.href='https://zh.wikisource.org/zh-hans/紅樓夢/第'+String(p.ch).padStart(3,'0')+'回';
     a.title='原文定位词据所用底本，维基文库异本用字可能不同';
     article.append(a)
   }
   const foot=el('div','scene-foot');
   const prev=here[(index+here.length-1)%here.length],next=here[(index+1)%here.length];
   foot.append(link(url(prev.id),'‹ '+prev.name),el('small','','换景'),link(url(next.id),next.name+' ›'));
   panel.replaceChildren(top,article);
   for(const r of [...routes,...outside.routes]){
     const at=r.stops.findIndex(([i,j])=>i===scene&&j===point);
     if(at<0)continue;
     const bar=el('div','story-route'),side=r.stops[at+1];
     const caption=el('span','',r.name+' · '+(at+1)+'/'+r.stops.length);
     if(at)bar.append(link(url(...r.stops[at-1]),'‹ 上一站'));
     const nextName=side&&(side[0]===scene?'下一站':scenes[side[0]-1].short||scenes[side[0]-1].name);
     const start=scenes[r.stops[0][0]-1].key;
     bar.append(caption,side?link(url(...side),nextName+' ›'):link(home(start),'回全图 ›'));
     panel.append(bar)
   }
   panel.append(list,foot);
   if(scene>6)panel.append(el('p','atlas-note',s.note||(s.key==='outside'?'同图合绘相关场景，位置和距离依画意安排。':'位置依画意标示，同一楼院可含多处记事。')))
 }
 function pinboard(){
   pins.replaceChildren();
   const here=scene?scenes[scene-1].points:group(district);
   pins.classList.toggle('many',here.length>6);
   here.forEach((p,i)=>{
     const name=p.name||p.label;
     const a=link(scene?url(scene,i+1):url(p.id),'','map-pin');
     a.style.left=p.x+'%';a.style.top=p.y+'%';
     a.setAttribute('aria-label',name);a.title=name;
     a.append(el('i','',numeral(i,here.length)),el('b','',p.short||name));
     a.dataset.x=p.x;a.dataset.y=p.y;
     // Keep names on the inside of the paper near the edges.
     if(p.y<22)a.classList.add('below');
     pins.append(a)
   });
   layoutWidth=0
 }
 function show(id){
   const [s,p]=id.startsWith('map-')?[0]:id.slice(3).split('-').map(Number);
   const key=s?scenes[s-1].key:id.slice(4)||'garden';
   const fresh=s!==scene||district!==key;
   district=key;hideResults();
   for(const a of $('districts').children)a.classList.toggle('on',a.hash==='#'+home(key));
   if(!fresh&&point===(s?p||1:0))return;
   scene=s;point=scene?p||1:0;
   $('map').classList.toggle('detail',!!s);
   if(fresh){
     $('map').scrollTop=0;touches.clear();
     status.hidden=false;status.textContent='展卷中…';plane.style.visibility='hidden';
     image.alt=(s?scenes[s-1].name:areas[key])+'工笔鸟瞰图';
     image.src='art/maps/'+(s?scenes[s-1].file:key)+'.webp';
     pinboard();setLabels(true);fit()
   }
   [...pins.children].forEach((a,i)=>i+1===point?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
   if(scene){
     detail();
     if(!fresh){
       $('map').scrollTop=0;
       const {x:px,y:py}=scenes[s-1].points[point-1];
       if(zoom>1){x=(50-px)*width/100;y=(50-py)*height/100;draw()}
       setLabels(true)
     }
   }else overview();
   panel.scrollTop=0
 }
 image.onload=()=>{status.hidden=true;plane.style.visibility='';fit()};
 image.onerror=()=>{status.hidden=false;status.textContent='图卷未能载入，请刷新重试'};
 function linkPerson(name){
   if(page==='map')return;
   let best=0,dest='',label='';
   scenes.forEach((s,i)=>s.points.forEach((p,j)=>{
     const k=p.people.indexOf(name);if(k<0)return;
     const score=(page==='book'&&activeChapter===p.ch?15:0)+(s.person===name?10:0)+5-k;
     if(score>best){best=score;dest=url(i+1,j+1);label=s.name}
   }));
   if(dest)$('source').append('　',link(dest,'地图 · '+label))
 }
 function setLabels(on){
   pins.hidden=!on;labels.setAttribute('aria-pressed',String(on));
   labels.lastElementChild.textContent=on?'隐去地名':'显示地名'
 }
 labels.onclick=()=>setLabels(pins.hidden);
 let layoutWidth=0;
 // Preserve the actual painted anchor. Displace only crowded number badges and
 // keep a short leader back to the anchor on narrow displays.
 function arrangePins(){
   if(layoutWidth===width)return;
   layoutWidth=width;
   const dots=!!scene||width<820||(district==='outside'&&width<960);
   pins.classList.toggle('dots',dots);
   const used=[],gap=width<370?28:width<475?30:36;
   for(const a of pins.children){
     const ox=width*Number(a.dataset.x)/100,oy=height*Number(a.dataset.y)/100;
     let x=ox,y=oy;
     if(dots){
       // The palace has many stories in its north court. Search past the
       // crowded edge on a small screen before placing the last badge.
       search:for(let step=0;step<40;step++){
         const count=Math.max(1,step*6);
         for(let i=0;i<count;i++){
           const t=2*Math.PI*i/count;
           x=bound(ox+5*step*Math.cos(t),gap/2,width-gap/2);
           y=bound(oy+5*step*Math.sin(t),gap/2,height-gap/2);
           if(used.every(([u,v])=>Math.hypot(x-u,y-v)>=gap+2))break search
         }
       }
       used.push([x,y])
     }
     a.style.left=x+'px';a.style.top=y+'px';
     a.style.setProperty('--stem',Math.hypot(x-ox,y-oy)+'px');
     a.style.setProperty('--angle',Math.atan2(oy-y,ox-x)+'rad');
   }
 }
 function draw(){
   const w=view.clientWidth,h=view.clientHeight;
   if(!w||!h)return;
   width=Math.min(w,h*1.5)*zoom;height=width/1.5;
   const dx=Math.max(0,(width-w)/2),dy=Math.max(0,(height-h)/2);
   x=bound(x,-dx,dx);y=bound(y,-dy,dy);
   plane.style.width=width+'px';plane.style.height=height+'px';
   plane.style.transform='translate('+((w-width)/2+x)+'px,'+((h-height)/2+y)+'px)';
   plane.classList.toggle('small',width<475);
   arrangePins();
   $('mapOut').disabled=zoom<=1;$('mapIn').disabled=zoom>=5
 }
 function fit(){zoom=1;x=y=0;draw()}
 function enlarge(by,cx,cy){
   const box=view.getBoundingClientRect();
   const ax=cx==null?0:cx-box.left-box.width/2,ay=cy==null?0:cy-box.top-box.height/2;
   const to=bound(zoom*by,1,5);
   x=ax+(x-ax)*to/zoom;y=ay+(y-ay)*to/zoom;zoom=to;draw()
 }
 $('mapIn').onclick=()=>enlarge(1.4);
 $('mapOut').onclick=()=>enlarge(1/1.4);
 $('mapFit').onclick=fit;
 const pinch=()=>{const [a,b]=touches.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
 view.onwheel=e=>{e.preventDefault();enlarge(Math.exp(-e.deltaY*.0017),e.clientX,e.clientY)};
 view.onpointerdown=e=>{
   if(e.button!==0||touches.size>=2)return;
   dragged=touches.size>0;
   touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
 };
 view.onpointermove=e=>{
   const prev=touches.get(e.pointerId);if(!prev)return;
   const dx=e.clientX-prev.x,dy=e.clientY-prev.y;
   if(!dragged&&Math.hypot(dx,dy)<5)return;
   dragged=true;view.setPointerCapture(e.pointerId);
   const dist=touches.size===2?pinch():0;
   prev.x=e.clientX;prev.y=e.clientY;
   if(dist){
     const [a,b]=touches.values();x+=dx/2;y+=dy/2;
     enlarge(pinch()/dist,(a.x+b.x)/2,(a.y+b.y)/2)
   }else{x+=dx;y+=dy;draw()}
 };
 view.onpointerup=view.onpointercancel=e=>touches.delete(e.pointerId);
 view.onpointerleave=e=>{if(!view.hasPointerCapture(e.pointerId))touches.delete(e.pointerId)};
 view.onclick=e=>{if(dragged&&e.detail)e.preventDefault()};
 view.ondragstart=()=>false;
 view.onkeydown=e=>{
   const keys={ArrowLeft:[55,0],ArrowRight:[-55,0],ArrowUp:[0,55],ArrowDown:[0,-55]};
   if(keys[e.key]){e.preventDefault();x+=keys[e.key][0];y+=keys[e.key][1];draw()}
   if(['+','=','-','0'].includes(e.key))e.key==='0'?fit():enlarge(e.key==='-'?1/1.4:1.4)
 };
 new ResizeObserver(draw).observe(view);
 return {show,title,hash,linkPerson,accepts,inChapter}
})();
