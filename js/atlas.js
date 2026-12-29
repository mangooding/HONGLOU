'use strict';
const Atlas=(()=>{
 const scenes=window.ATLAS, view=$('mapView'), plane=$('mapPlane'), image=$('mapArt');
 const pins=$('mapPins'), panel=$('gazette'), labels=$('mapLabels'), status=$('mapStatus');
 const ord='壹贰叁肆伍陆', url=(s,p)=>'map'+(s||'')+(p?'-'+p:'');
 const routes=[
   {name:'刘姥姥游园',stops:[[6,2],[1,2],[2,1],[3,5],[5,4],[6,6],[4,6]]},
   {name:'香菱学诗',stops:[[2,4],[3,6],[1,5]]}
 ];
 let scene=-1,point=0,zoom=1,x=0,y=0,width=0,height=0,dragged=false;
 const touches=new Map(), bound=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 function link(href,text,cls){
   const a=el('a',cls,text);a.href='#'+href;return a
 }
 function title(){return scene?scenes[scene-1].name+' · '+scenes[scene-1].points[point-1].label:'大观园全图'}
 function hash(){return url(scene,point)}
 function seal(text){return el('span','atlas-seal',text)}
 function overview(){
   const title=el('h2','','大观园');title.append(seal('全图'));
   const list=el('div','scene-list'), trails=el('div','trails');
   scenes.forEach((s,i)=>{
     const a=link(url(i+1),'','scene-row');
     a.innerHTML=thumb(byName.get(s.person));
     a.append(el('b','',s.name),el('small','',s.verse),el('i','','›'));
     list.append(a)
   });
   routes.forEach(r=>trails.append(link(url(...r.stops[0]),r.name+'  ›')));
   panel.replaceChildren(title,el('p','atlas-note','全园六景 · 方位与尺度依画意布置'),list,
     el('h3','trail-title','循书游园'),trails)
 }
 function detail(){
   const s=scenes[scene-1],p=s.points[point-1];
   const top=el('div','atlas-top'),title=el('h2','',s.name);
   title.append(seal('图'+ord[scene-1]));
   top.append(link('map','‹  全图'),title,link('lake'+scene,'巡游  ›','see-lake'));
   const list=el('div','spot-list');
   s.points.forEach(({label},i)=>{
     const a=link(url(scene,i+1),'');
     a.append(el('i','',ord[i]),label);
     if(point===i+1)a.setAttribute('aria-current','location');
     list.append(a)
   });
   const article=el('article','map-tale'),head=el('div','tale-head');
   const chapter=link('ch'+p.ch,'第'+chapterName(p.ch)+'回 ›');
   chapter.title=window.READING[p.ch-1].title;
   head.append(el('h3','',p.label),chapter);
   const people=el('div','map-people');
   for(const n of p.people){
     const b=el('button'),index=byName.get(n);
     b.innerHTML=thumb(index);b.append(n);b.onclick=e=>openPerson(index,e);people.append(b)
   }
   article.append(head,el('p','',p.text),people);
   const foot=el('div','scene-foot');
   const prev=scene===1?scenes.length:scene-1,next=scene===scenes.length?1:scene+1;
   foot.append(link(url(prev),'‹ '+scenes[prev-1].name),el('small','','换景'),link(url(next),scenes[next-1].name+' ›'));
   panel.replaceChildren(top,list,article);
   for(const r of routes){
     const at=r.stops.findIndex(([i,j])=>i===scene&&j===point);
     if(at<0)continue;
     const bar=el('div','story-route'),side=r.stops[at+1];
     const caption=el('span','',r.name+' · '+(at+1)+'/'+r.stops.length);
     if(at)bar.append(link(url(...r.stops[at-1]),'‹ 上一站'));
     bar.append(caption,side?link(url(...side),scenes[side[0]-1].name+' ›'):link('map','回全图 ›'));
     panel.append(bar)
   }
   panel.append(foot)
 }
 function pinboard(){
   pins.replaceChildren();
   (scene?scenes[scene-1].points:scenes).forEach((p,i)=>{
     const name=p.name||p.label;
     const a=link(scene?url(scene,i+1):url(i+1),'','map-pin');
     a.style.left=p.x+'%';a.style.top=p.y+'%';
     a.setAttribute('aria-label',name);a.title=name;
     a.append(el('i','',ord[i]),el('b','',name));
     // Keep names on the inside of the paper near the edges.
     if(p.y<22)a.classList.add('below');
     if(scene===3&&i===4)a.classList.remove('below');
     pins.append(a)
   });
 }
 function show(id){
   const [s,p]=id.slice(3).split('-').map(Number);
   const fresh=s!==scene;
   if(!fresh&&point===(s?p||1:0))return;
   scene=s;point=scene?p||1:0;
   $('map').classList.toggle('detail',!!s);
   if(fresh){
     $('map').scrollTop=0;touches.clear();
     status.hidden=false;status.textContent='展卷中…';plane.style.visibility='hidden';
     image.alt=(s?scenes[s-1].name:'大观园')+'工笔鸟瞰图';
     image.src='art/maps/'+(s?scenes[s-1].file:'garden')+'.webp';
     pinboard();setLabels(true);fit()
   }
   [...pins.children].forEach((a,i)=>i+1===point?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
   if(scene){
     detail();
     if(!fresh){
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
 function draw(){
   const w=view.clientWidth,h=view.clientHeight;
   if(!w||!h)return;
   width=Math.min(w,h*1.5)*zoom;height=width/1.5;
   const dx=Math.max(0,(width-w)/2),dy=Math.max(0,(height-h)/2);
   x=bound(x,-dx,dx);y=bound(y,-dy,dy);
   plane.style.width=width+'px';plane.style.height=height+'px';
   plane.style.transform='translate('+((w-width)/2+x)+'px,'+((h-height)/2+y)+'px)';
   plane.classList.toggle('compact',width<670);
   plane.classList.toggle('small',width<400);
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
 return {show,title,hash,linkPerson}
})();
