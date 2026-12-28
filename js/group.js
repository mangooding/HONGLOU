// A silk album laid out in reading order. Image coordinates stay in print pixels.
const Roll=(()=>{
 const c=$('group'),ctx=c.getContext('2d'),cols=Math.ceil(Math.sqrt(cast.length*2.1)),rows=Math.ceil(cast.length/cols);
 const dx=188,dy=266,W=dx*cols+154,H=364+rows*dy,sky=new Image();
 sky.src=window.offlineArt?.[0]||'art/sky.webp';sky.onload=paint;
 let z=0,ox=0,oy=0,base=1,w,h,focus=-1,moved=0,ready,frame=0;
 const spots=cast.map((p,i)=>({i,x:77+(i%cols+.5)*dx,y:276+(Math.floor(i/cols)+.5)*dy}));
 const photos=[],pointers=new Map();
 let overview=null;
 function detail(i){
   const img=new Image();photos[i]=img;
   img.onload=paint;img.src=art(i)
 }
 function paint(){
   if(z&&!frame&&document.body.dataset.page==='scroll')frame=requestAnimationFrame(()=>{
     frame=0;ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(ox,oy);ctx.scale(z,z);draw(ctx,false);ctx.restore()
   })
 }
 function draw(g,full){
   g.imageSmoothingEnabled=true;g.imageSmoothingQuality=full?'high':'medium';
   g.fillStyle='#f4e3bf';g.fillRect(0,0,W,H);
   if(overview)g.drawImage(overview,0,0,W,H);
   else{
   if(sky.naturalWidth){g.globalAlpha=.56;g.drawImage(sky,0,0,W,780);g.globalAlpha=1}
   g.strokeStyle='#885b36';g.lineWidth=6;g.strokeRect(32,32,W-64,H-64);g.lineWidth=2;g.strokeRect(46,46,W-92,H-92);
   g.textAlign='center';g.fillStyle='#31231a';g.font='143px Brush,serif';g.fillText('红 楼 群 芳 图',W/2,184);
   g.font='36px serif';g.fillText('百二十回本　·　人物绣像　　共 '+cast.length+' 位',W/2,244);
   g.fillStyle='#e4c994';g.fillRect(67,266,W-134,rows*dy+20);
   g.fillStyle='#22453d';g.fillRect(72,271,W-144,rows*dy+10);
   }
   if(!overview||z>overview.width/W){
   for(const {x,y,i} of spots){
     if(!full&&((x+dx)*z+ox<0||(x-dx)*z+ox>w||(y+dy)*z+oy<0||(y-dy)*z+oy>h))continue;
     if(overview&&!photos[i])detail(i);
     const img=photos[i];if(!img?.naturalWidth)continue;
     const u=dx-6,v=dy-48,k=Math.min(img.naturalWidth/u,img.naturalHeight/v);
     g.drawImage(img,(img.naturalWidth-k*u)/2,(img.naturalHeight-k*v)*.24,u*k,v*k,x-u/2,y-dy/2+3,u,v);
     g.fillStyle=i<13||(!full&&i===focus)?'#9c3229':'#22453d';g.fillRect(x-u/2,y+dy/2-45,u,43);
     g.font='34px Brush,serif';g.fillStyle='#fff0cc';g.fillText(cast[i].name,x,y+dy/2-12,u-6);
   }
   }
   const rem=cols*rows-cast.length;
   if(rem&&!overview){
     const end=W-77,cy=H-88-dy/2,span=rem*dx;
     g.fillStyle='#ffdfa2';g.font='48px Brush,serif';
     g.fillText(rem<4?'红楼梦':'满纸荒唐言　 一把辛酸泪',end-span/2,cy+13,span*.88);
   }
   if(!full&&focus>=0){
     const {x,y}=spots[focus],bx=x-dx/2,by=y-dy/2;
     g.fillStyle='#102d2a59';g.beginPath();g.rect(0,0,W,H);g.rect(bx,by,dx,dy);g.fill('evenodd');
     g.lineWidth=4/z;g.strokeStyle='#ffda7d';g.strokeRect(bx,by,dx,dy)
   }
 }
 function fit(){z=base;focus=-1;$('locate').value='';ox=(w-W*z)/2;oy=(h-H*z)/2;paint()}
 function bounds(){
   ox=W*z<=w?(w-W*z)/2:Math.min(0,Math.max(w-W*z,ox));
   oy=H*z<=h?(h-H*z)/2:Math.min(0,Math.max(h-H*z,oy));paint()
 }
 function zoom(x,y,k){const nz=Math.max(base,Math.min(3,z*k));ox=x+(ox-x)*nz/z;oy=y+(oy-y)*nz/z;z=nz;bounds()}
 function locate(i){focus=i;z=Math.max(1,base*2.5);ox=w/2-spots[i].x*z;oy=h/2-spots[i].y*z;bounds();$('found').replaceChildren();$('locate').value=cast[i].name;$('locate').blur()}
 async function load(){
   // Online, use one reduced print for the full view. Fetch only visible details on zoom.
   if(!window.offlineArt){
     const preview=new Image();preview.src='art/preview.webp?v='+cast.length;
     try{
       await preview.decode();
       if(Math.abs(preview.height-preview.width*H/W)<1){
         overview=preview;paint();$('groupCount').textContent='全卷共 '+cast.length+' 位';return
       }
     }catch{/* Fall back to individual portraits on an older checkout. */}
   }
   for(let i=0;i<cast.length;i+=20){
     await Promise.all(cast.slice(i,i+20).map(async(_,j)=>{
       const img=new Image();photos[i+j]=img;img.src=art(i+j);await img.decode()
     }));paint();
     await new Promise(resolve=>setTimeout(resolve,4));
   }
   $('groupCount').textContent='全卷共 '+cast.length+' 位';
 }
 function show(){
   if(!ready){document.fonts.load('34px Brush').then(paint);$('groupCount').textContent='正在展卷…';ready=load();document.fonts.ready.then(paint)}
   if(w===c.clientWidth&&h===c.clientHeight){paint();return}
   w=c.clientWidth;h=c.clientHeight;let d=Math.min(2,devicePixelRatio);
   c.width=w*d;c.height=h*d;ctx.setTransform(d,0,0,d,0,0);base=Math.min(w/W,h/H);fit()
 }
 function point(e){const r=c.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
 function nearest([a,b]){
   let best=-1,dist=Infinity;
   for(const {i,x,y} of spots){const dx=(a-ox)/z-x,dy0=(b-oy)/z-y,d=dx*dx+dy0*dy0;
   if(Math.abs(dx)<94&&Math.abs(dy0)<133&&d<dist){best=i;dist=d}}
   return best
 }
 function distance(){const [a,b]=[...pointers.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])||1}
 const cap=$('caption');
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);pointers.set(e.pointerId,point(e));moved=pointers.size>1?10:0;cap.textContent=''};
 c.onpointermove=e=>{
   const a=point(e),b=pointers.get(e.pointerId);
   if(!b){
     const i=nearest(a);c.style.cursor=i>=0?'pointer':'grab';cap.textContent=cast[i]?.name||'';
     cap.style.left=Math.max(48,Math.min(w-48,a[0]))+'px';cap.style.top=e.clientY+'px';return
   }
   let d=pointers.size===2?distance():0;pointers.set(e.pointerId,a);
   if(d){zoom(...a,distance()/d);moved=12;return}
   moved+=Math.hypot(a[0]-b[0],a[1]-b[1]);ox+=a[0]-b[0];oy+=a[1]-b[1];bounds()
 };
 c.onpointerleave=()=>cap.textContent='';c.onpointercancel=e=>pointers.delete(e.pointerId);
 c.onpointerup=e=>{pointers.delete(e.pointerId);const i=nearest(point(e));if(moved<7&&i>=0){focus=i;paint();openPerson(i,e)}};
 c.onwheel=e=>{e.preventDefault();zoom(...point(e),Math.exp(-e.deltaY*.0018))};
 $('fit').onclick=fit;$('plus').onclick=()=>zoom(w/2,h/2,1.65);$('minus').onclick=()=>zoom(w/2,h/2,1/1.65);
 const search=$('locate'),found=$('found');
 search.oninput=()=>{
   const q=search.value.trim();found.replaceChildren();if(!q){focus=-1;paint();return}
   const results=cast.map((p,i)=>[p,i]).filter(([p])=>[p.name,p.alias,p.group].some(s=>s?.includes(q))).sort(([a],[b])=>Number(b.name===q)-Number(a.name===q)||Number(b.alias.split(' ').includes(q))-Number(a.alias.split(' ').includes(q)));
   for(const [p,i] of results.slice(0,12)){const b=el('button','',p.name+' · '+(p.group));b.onclick=()=>locate(i);found.append(b)}
   if(!results.length)found.append('未找到该人物')
 };
 search.onkeydown=e=>{if(e.key==='Enter')found.querySelector('button')?.click();if(e.key==='Escape')found.replaceChildren()};
 search.onfocus=search.oninput;
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('.locate'))found.replaceChildren()});
 $('saveall').onclick=()=>{
   const a=el('a');a.href='art/scroll.jpg?v='+cast.length;a.download='红楼群芳图.jpg';a.click()
 };
 // The offline print tool renders strips so no client needs a 34 MP canvas.
 async function printStrip(top,height){
   if(!window.offlineArt)throw new Error('请从离线版导出');
   await Promise.all([ready,sky.decode(),document.fonts.ready]);
   const paper=el('canvas');paper.width=W;paper.height=Math.min(height,H-top);
   const g=paper.getContext('2d',{alpha:false,willReadFrequently:true});
   g.translate(0,-top);draw(g,true);
   const data=paper.toDataURL('image/png').split(',')[1];
   paper.width=0;
   return {width:W,height:H,data}
 }
 addEventListener('resize',()=>{if(page==='scroll')show()});
 return {show,locate,printStrip};
})();
