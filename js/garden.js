// Six garden views. Distances and sight lines are an artistic interpretation.
window.Lake=(()=>{
 'use strict';
 const shots=[
   // place, caption, centre height, start/end azimuth, distance, elevation, cast
   ['沁芳亭','水绕亭心，一桥通向花深处。',3.72, .39,-.12,21,16,.13,.06,['贾宝玉','林黛玉','贾政']],
   ['潇湘馆','隔一痕粉墙，听万竿修竹。',3.02,-.35,.16,18,14,.09,.06,['林黛玉','紫鹃','雪雁']],
   ['蘅芜苑','石隙牵藤，风前暗送冷香。',3.42,.25,-.25,19,15,.23,.10,['薛宝钗','莺儿','香菱']],
   ['怡红院','蕉叶舒青，海棠倚槛生红。',3.66,-.26,.22,20,16,.07,.19,['贾宝玉','袭人','晴雯']],
   ['栊翠庵','雪压枝头，隔窗一树红梅。',3.45,.27,-.18,19,15,.17,.04,['妙玉','贾母','刘姥姥']],
   ['大观楼','灯火照花，万家箫鼓春宵。',5.94,-.29,.36,24,32,.09,.31,['贾元春','王熙凤','贾母']]
 ];
 const host=$('stage'),pins=$('markers'),toggle=$('toggle'),seek=$('seek');
 const buttons=[],groves=[],pointers=new Map(),TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 let T,renderer,scene,camera,sky,water,mirror,world,particles,dust,wind,snow,evening;
 let init,ready=false,active=false,playing=true,paused=false,resumeMusic=false,failed=false;
 let frame,last=0,time=0,life=0,shot=-1,theta=0,phi=0,factor=1;
 let seed=41;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const texCache=new Map(),swatch=new Map();
 // Ink and mineral colours in sRGB. Geometry uses linear-space vertex colours.
 const ink=0x202f32,wood=0x742e24,gold=0xdbab69,cinnabar=0xb73825,celadon=0x35786f,
       chalk=0xf8edce,slate=0x315058,stone=0xd1c3a1;
 let xyz=[],rgb=[];
 function quad(a,b,c,d,col,tone=1){
   if(!swatch.has(col))swatch.set(col,new T.Color(col));
   const t=swatch.get(col);
   xyz.push(...a,...b,...c,...c,...d,...a);
   for(let i=0;i<6;i++)rgb.push(t.r*tone,t.g*tone,t.b*tone);
 }
 function box(x,y,z,w,h,d,col,v=1){
   const ring=Y=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+a*w/2,Y,z+b*d/2]);
   const a=ring(y),b=ring(y+h);
   quad(...b,col,1.08*v);quad(...a,col,.38*v);
   for(let i=0;i<4;i++){const j=(i+1)%4;quad(a[i],a[j],b[j],b[i],col,[.6,.65,.95,1.05][i]*v)}
 }
 function finish(){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
   world.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));
   xyz=[];rgb=[];
 }
 function paint(key,w,h,fn){
   if(texCache.has(key))return texCache.get(key);
   const canvas=el('canvas');canvas.width=w;canvas.height=h;
   const c=canvas.getContext('2d');
   c.lineCap=c.lineJoin='round';
   const old=seed;seed=100;
   for(const s of key)seed=seed*17+s.charCodeAt(0)|0;
   fn(c,w,h);seed=old;
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
   map.anisotropy=1;
   texCache.set(key,map);return map;
 }
 function screen(map,x,y,z,w,h,angle=0,flip=false){
   const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.38}));
   m.position.set(x,y+h/2,z);m.rotation.y=angle;if(flip)m.scale.x=-1;
   world.add(m);return m;
 }
 function oval(c,x,y,w,h,r,col,edge,line=1){
   c.beginPath();c.ellipse(x,y,w,h,r,0,TAU);c.fillStyle=col;c.fill();
   if(edge){c.strokeStyle=edge;c.lineWidth=line;c.stroke()}
 }
 function line(c,x,y,u,v,w,col){
   c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=w;c.strokeStyle=col;c.stroke();
 }
 // Each tree is a layered brush study, placed on two crossing planes.
 function foliage(c,kind){
   const willow=kind==='willow',pine=kind==='pine',plum=kind==='plum',pink=kind==='peach';
   const pal=pine?['#1c4944','#2f6556','#4b7662','#849363']:
     willow?['#516d42','#688342','#97a84f','#c0c370']:
     plum?['#982522','#c73b2a','#ed6850','#fff0d0']:
     pink?['#b5534d','#dd857b','#f2aca0','#ffe2cc']:
     ['#295247','#49734f','#6b8c5d','#a7ac6b'];
   function sprig(x,y,a,s){
     if(willow){
       const d=99+rand()*245;
       for(let i=0;i<d;i+=9){
         const u=x+16*(Math.sin(a+i*.015)-Math.sin(a))+i*.10,v=y+i;
         line(c,u,v,u+1.5,v+10,1.45,'#5e6838');
         oval(c,u+(i%2?5:-3),v,1.9,11+rand()*6,i%2?-.49:.23,pal[Math.floor(rand()*4)]);
       }
       return
     }
     if(pink||plum){
       for(let i=0;i<(plum?6:19);i++){
         const u=x+(rand()-.5)*69*s,v=y+(rand()-.5)*43*s,r=s*(1.7+rand()*5);
         const col=pal[clamp(Math.floor(1+(y-v)/22+2*rand()),0,3)];
         if(i%3){
           oval(c,u,v,r*1.3,r,0,col,pal[0],.65);continue
         }
         for(let j=0;j<5;j++){
           const t=j*TAU/5;
           oval(c,u+Math.cos(t)*r*.78,v+Math.sin(t)*r*.78,r*.69,r*.61,t,col,pal[0],.7)
         }
         oval(c,u,v,1.8,1.8,0,'#ffd477')
       }
       return
     }
     for(let i=0;i<50;i++){
       const u=(rand()-.5)*98*s,v=(rand()-.5)*46*s+u*u*.007;
       oval(c,x+u,y+v,3+rand()*4,5+rand()*9,pine?u*.02:rand()*3,
         pal[clamp(Math.floor(1.3+rand()*1.8-v/13),0,3)],'#1d483a',.9)
     }
   }
   function branch(x,y,a,d,r,n){
     const curve=(rand()-.5)*.8,midX=x+Math.sin(a+curve)*d*.58,midY=y-Math.cos(a+curve)*d*.58,
       u=midX+Math.sin(a)*d*.42,v=midY-Math.cos(a)*d*.42;
     function draw(X,Y,U,V,R){
       line(c,X,Y,U,V,R+1.5,'#312527');line(c,X,Y,U,V,R,'#694533');
       if(R>4){
         line(c,X-R*.21,Y,U-R*.24,V,R*.13,'#a97850');
         line(c,X+R*.24,Y,U+R*.23,V,R*.14,'#49302b');
         if(plum)line(c,X-2,Y-3,U-2,V-3,R*.2,'#fffbec')
       }
     }
     draw(x,y,midX,midY,r);draw(midX,midY,u,v,r*.78);
     if(n===0){sprig(u,v,a,.8+rand()*.6);return}
     for(let i=0;i<2;i++){
       const t=a*.78+(i?1:-1)*(.28+rand()*.58);
       branch(u,v,t,d*(.61+rand()*.29),r*.64,n-1)
     }
     if(n>2)branch(midX,midY,(rand()-.5)*2.5,d*.63,r*.47,n-2)
   }
   for(let i=-1;i<=1;i++)branch(380,785,i*.75-.1,willow?174:151,i===0?36:22,5);
 }
 function bamboo(c){
   for(let j=0;j<16;j++){
     const x=87+rand()*580,a=(rand()-.5)*.52,h=350+rand()*378,w=3+rand()*6;
     for(let i=0;i<h;i+=56){
       const u=x+a*i,v=770-i;
       line(c,u,v,u+a*56,v-56,w,'#356447');line(c,u-1,v,u+a*56-1,v-56,w*.36,'#82a25b');
       line(c,u-w*.8,v,u+w*.8,v,w*.33,'#263c2a');
       if(i<h*.29||rand()>.64)continue;
       const side=rand()>.5?1:-1;
       for(let k=1;k<6;k++){
         const U=u+k*side*18,V=v-k*12;
         line(c,U,V,U-side*18,V+12,1.5,'#465e31');
         for(let f=-1;f<=1;f++){
           const dx=side*rand()*42,dy=rand()*26+f*25;
           oval(c,U+dx*.5,V+dy*.5,2+rand()*2,Math.hypot(dx,dy)*.62,-Math.atan2(dx,dy),
             ['#214d43','#33634b','#628343','#88a246'][Math.floor(rand()*4)])
         }
       }
     }
   }
 }
 function banana(c){
   for(let i=0;i<14;i++){
     const t=i*.219-1.43,h=310+rand()*350,d=Math.sin(t)*370;
     c.save();c.translate(380,762);c.rotate(t*.79);
     const H=h*(1-Math.abs(d)/850);
     c.beginPath();c.moveTo(0,-H*.24);c.bezierCurveTo(-105,-H*.58,-87,-H*.92,0,-H);
     c.bezierCurveTo(72,-H*.87,99,-H*.65,0,-H*.24);
     c.lineWidth=3;c.strokeStyle='#143a30';c.fillStyle=['#24604b','#407d48','#6f954e'][i%3];c.fill();c.stroke();
     c.save();c.clip();
     for(let j=0;j<H;j+=9){
       for(const side of [-1,1])line(c,0,-j,side*80,-j-61,1.7,'#a6b96189')
     }
     c.restore();line(c,0,0,0,-H*.98,5,'#aec06d');c.restore()
   }
 }
 function tree(x,y,z,h,kind='leaf',flip=false){
   for(let j=0;j<(Math.abs(z)>9||Math.abs(x)>12?1:2);j++){
     const map=paint(kind+j,768,768,c=>kind==='bamboo'?bamboo(c):kind==='banana'?banana(c):foliage(c,kind));
     groves.push([screen(map,x,y,z,h,h,0,flip),j?.97:-.09])
   }
 }
 function crag(x,y,z,h,w=h*1.2){
   const map=paint('stone'+(snow?'s':'')+Math.floor(rand()*4),384,384,c=>{
     for(let j=0;j<9;j++){
       const u=75+rand()*238,v=35+rand()*180+j*10,r=26+rand()*44;
       const g=c.createLinearGradient(u-r,0,u+r,0);
       g.addColorStop(0,'#dbcfaa');g.addColorStop(.46,'#87948a');g.addColorStop(1,'#455959');
       c.beginPath();c.moveTo(u-r*.9,388);
       for(let i=7;i>=0;i--)c.lineTo(u-r*(.51+rand()*.64),v+(388-v)*i/8);
       c.lineTo(u,v-r*.31);
       for(let i=0;i<=8;i++)c.lineTo(u+r*(.35+rand()*.73),v+(388-v)*i/8);
       c.fillStyle=g;c.fill();c.lineWidth=3;c.strokeStyle='#354f4b';c.stroke();
       c.save();c.clip();
       for(let i=0;i<23;i++){
         const a=u+(rand()-.5)*r*2,b=v+rand()*236;
         line(c,a,b,a+rand()*12-6,b+rand()*72,1+rand()*3,'#3344427a')
       }
       c.restore();
       for(let i=0;i<25;i++)oval(c,u+(rand()-.5)*r*1.7,v+rand()*24-11,rand()*10+3,rand()*6+2,0,
         snow?'#fffdf4':i%2?'#65804b':'#3a5b45')
     }
   });
   groves.push([screen(map,x,y,z,w,h),rand()*.47-.24],[screen(map,x,y,z,w*.78,h*.92,0,true),.97])
 }
 function rocks(x,z,w,count,tall){
   for(let i=0;i<count;i++){
     const s=.46+rand()*.7;
     crag(x+(rand()-.5)*w,-.06,z+rand()*1.25,tall*s,tall*(.62+rand()*.73))
   }
 }
 // All four slopes share their hip vertices, including the raised corner tips.
 function roof(x,y,z,w,d,h,col=slate,tower=false){
   const spine=tower?0:(w-d*.78)*.5,upturn=tower?.34:.25;
   for(let side=0;side<4;side++){
     const end=side%2;
     function p(a,t,dy=0){
       const u=w*.5*(1-t)+spine*t,v=d*.5*(1-t);
       const f=Math.pow(Math.abs(a),6)*upturn*(1-t);
       return [x+(side===3?-1:1)*u*(end?1:a),y+h*(.37*t+.63*t*t+f)+dy,z+(side===2?-1:1)*v*(end?a:1)]
     }
     const n=Math.ceil((end?d:w)*3),shading=[1,.7,.8,1.18][side];
     for(let i=-n;i<n;i++){
       const a=i/n,b=(i+1)/n;
       for(let j=0;j<5;j++){
         const u=j/5,v=(j+1)/5;
         quad(p(a,u),p(b,u),p(b,v),p(a,v),snow?0xdce3dc:col,(i%2?.86:1.22)*shading*(.86+j*.07));
         if(i===-n||i===n-1){
           const edge=i===-n?-1:1,E=edge*(1-.29/n);
           quad(p(edge,u,.07),p(E,u,.07),p(E,v,.07),p(edge,v,.07),snow?chalk:gold);
           quad(p(edge,u),p(edge,u,.07),p(edge,v,.07),p(edge,v),ink)
         }
       }
       for(const [a0,a1,c] of [[.025,-.044,ink],[-.044,-.075,gold],[-.075,-.18,wood],[-.18,-.21,ink]])
         quad(p(a,0,a0),p(b,0,a0),p(b,0,a1),p(a,0,a1),c);
       quad(p(a,0,-.2),p(b,0,-.2),[x,y-.22,z],[x,y-.22,z],wood,.54);
     }
   }
   if(tower){
     box(x,y+h-.08,z,.24,.63,.24,ink);box(x,y+h+.44,z,.19,.4,.19,gold);
     box(x,y+h+.48,z,.41,.09,.41,gold)
   }else{
     box(x,y+h-.03,z,spine*2,.19,.2,ink);box(x,y+h+.14,z,spine*2+.23,.07,.2,snow?chalk:gold);
     for(const s of [-1,1]){
       for(let i=0;i<3;i++)
         box(x+s*(spine+i*.1),y+h+i*.13,z,.22,.19,.2,i===2?gold:ink)
     }
   }
 }
 function lattice(side=false){
   const variant=side?shot:0;
   return paint('windows'+variant,512,512,c=>{
     const g=c.createLinearGradient(0,0,0,512);
     g.addColorStop(0,'#301c19');g.addColorStop(.68,['#eed99e','#dae1b7','#c8d6a4','#f5c59f','#eae6da','#ffd270'][variant]);g.addColorStop(1,'#94613a');
     c.fillStyle=g;c.fillRect(0,0,512,512);
     if(variant===1||variant===4){
       c.fillStyle=variant===1?'#f2e5c5':'#eee5d0';c.fillRect(0,0,512,512);
       const wash=c.createLinearGradient(0,0,0,512);
       wash.addColorStop(0,'#150d1299');wash.addColorStop(.38,'#52351811');wash.addColorStop(1,'#4b271f44');
       c.fillStyle=wash;c.fillRect(0,0,512,512);
       c.fillStyle='#72503a';c.fillRect(0,444,512,68);
       if(variant===1)oval(c,256,242,170,167,0,g,'#542c1b',18);
       else{c.beginPath();c.rect(56,110,400,269);c.fillStyle=g;c.fill();c.lineWidth=16;c.strokeStyle='#39261f';c.stroke()}
       c.clip();
       for(let i=4;i<512;i+=32){
         line(c,i,0,i,512,7,'#4e241c');
         if(variant===4||i%64===4)line(c,0,i,512,i,5,'#4e241c')
       }
       return
     }
     if(variant===2||variant===3){
       for(let i=-512;i<1024;i+=48)for(const s of [-1,1])line(c,i,0,i+s*512,512,5,'#60221d')
     }else{
       for(let i=0;i<=512;i+=64){
         for(let j=0;j<=512;j+=64){
           c.strokeStyle='#652c20';c.lineWidth=5;
           c.strokeRect(i-18,j-18,36,36);c.strokeRect(i+18,j+18,28,28)
         }
       }
     }
     for(let i=0;i<512;i+=128){
       for(let j=0;j<4;j++){
         c.strokeStyle=['#361b18','#8a3b28','#d9a559','#57261d'][j];c.lineWidth=[24,16,6,4][j];
         c.strokeRect(i+6,12,116,475);c.strokeRect(i+6,356,116,131)
       }
       c.fillStyle='#873f28';c.fillRect(i+15,365,98,113);
       oval(c,i+64,422,29,29,0,'#5d291d','#d09b54',3);
       for(let j=0;j<8;j++)oval(c,i+64+12*Math.cos(j*.785),422+12*Math.sin(j*.785),4,10,j*.785,'#daa95e')
     }
   })
 }
 function lantern(x,y,z,s=1){
   const m=paint('silk',192,384,c=>{
     line(c,96,0,96,58,6,'#482419');
     const g=c.createRadialGradient(86,102,8,96,128,94);
     g.addColorStop(0,'#ffda74');g.addColorStop(.51,'#ed4920');g.addColorStop(1,'#a31a0b');
     oval(c,96,132,87,90,0,g,'#ac4527',5);
     for(let i=1;i<=4;i++)oval(c,96,132,i*19,89,0,'transparent','#f7b044',2);
     for(const v of [35,212]){
       c.fillStyle='#5f261b';c.fillRect(52,v,88,17);c.fillStyle='#ffcb67';c.fillRect(52,v+4,88,4)
     }
     line(c,96,229,96,283,9,'#cb4025');
     for(let i=-5;i<=5;i++)line(c,96+i*2,267,98+i*4,361+rand()*20,4,i%2?'#d72d14':'#f68b31');
     oval(c,96,263,14,15,0,'#ffcb67');
   });
   screen(m,x,y-1.36*s,z,.68*s,1.36*s)
 }
 function plaque(words,x,y,z,s=1){
   const map=paint(words,640,212,c=>{
     c.fillStyle='#15383a';c.fillRect(0,0,640,212);
     c.strokeStyle='#eac07a';c.lineWidth=9;c.strokeRect(6,6,628,200);c.lineWidth=3;c.strokeRect(22,22,596,168);
     for(const X of [36,604])for(const Y of [36,176])c.strokeRect(X-11,Y-11,22,22);
     c.fillStyle='#ffdf98';c.textAlign='center';c.textBaseline='middle';c.font='145px Brush, KaiTi, serif';
     c.fillText([...words].reverse().join(' '),320,115,512);
   });
   screen(map,x,y-.35*s,z,2.28*s,.76*s)
 }
 function rail(x,y,z,w,red=false){
   const col=red?cinnabar:stone,n=Math.ceil(w/1.3);
   for(const d of [.2,.65])box(x,y+d,z,w,.096,.11,col);
   for(let i=0;i<=n*4;i++){
     const X=x+w*(i/(n*4)-.5),post=i%4===0;
     box(X,y,z,post?.14:.056,post?.83:.65,.12,col);
     if(post)box(X,y+.81,z,.18,.12,.18,red?gold:chalk)
   }
 }
 function hall(x,y,z,w,label='',open=false,tall=false){
   const s=clamp(w/8,.64,1.35),d=open?w:w*.57,h=3.32*s,beam=y+h;
   const red=evening||shot===3,primary=red?cinnabar:snow?0x57382e:wood;
   box(x,y-.43,z,w+.78,.43,d+.72,snow?chalk:stone);
   if(!open){
     box(x,y,z,w*.97,h-.1,d*.81,shot===1||snow?chalk:primary);
     for(let i=0;i<3;i++){
         for(const e of [-1,1])screen(lattice(i!==1||evening),x+(i-1)*w*.32,y,z+e*d*.41,w*.307,h-.5,e<0?Math.PI:0)
     }
     for(const e of [-1,1])screen(lattice(),x+e*w*.491,y,z,d*.77,h-.42,e*Math.PI/2)
   }
   for(const e of [-1,1]){
     const f=z+e*d*.5,n=open?1:3;
     for(let i=0;i<=n;i++){
       const X=x+w*(i/n-.5);
       box(X,y,f,.22*s,h,.22*s,primary);
       box(X,y,f,.32*s,.24*s,.32*s,ink);
       box(X,y+.22*s,f,.28*s,.08*s,.28*s,gold);
       for(let j=0;j<3;j++)box(X,beam-(.88-j*.165)*s,f,(.37+j*.23)*s,.14*s,(.34+j*.13)*s,j===1?gold:celadon)
     }
     box(x,beam-.56*s,f,w+.4,.48*s,.37*s,celadon);
     for(const k of [.26,.51])box(x,beam-k*s,f,w+.5,.045*s,.39*s,gold);
     for(let i=-5;i<=5;i++)box(x+w*i/11,beam-.414*s,f,.13*s,.13*s,.41*s,gold);
       if(w>=4&&!snow&&shot!==1)lantern(x+e*w*.405,beam-.53*s,z+d*.55,.96*s);
     box(x+e*w*.5,beam-.53*s,z,.35*s,.43*s,d,celadon);
       if(open&&e===-1)rail(x,y,z+e*d*.46,w-.22,true)
   }
   roof(x,beam,z,w+2.7*s,d+2.7*s,(tall?2.9:1.95)*s,snow?slate:red?0x3b5259:0x2c5457,open);
   if(label)plaque(label,x,beam-.72*s,z+d*.5+.41*s,s*1.05)
 }
 function wall(x,y,z,w){
   box(x,y,z,w,2.29,.4,snow?0xfff7ed:chalk);
   box(x,y,z,w,.35,.48,slate);box(x,y+2.2,z,w,.13,.66,ink);
   box(x,y+2.35,z,w,.14,.4,snow?chalk:slate);
   for(let i=0;i<Math.floor(w/4.6);i++){
     const X=x-w*.5+2.3+i*4.6;
     screen(paint('window',192,192,c=>{
       oval(c,96,96,94,94,0,'#386256','#294339',4);c.clip();
       for(let k=-5;k<=5;k++)for(const e of [-1,1])line(c,96+k*38,0,96+k*38+e*192,192,6,'#f3dcaa');
       oval(c,96,96,87,87,0,'transparent','#53645f',12)
     }),X,y+.56,z+.24,1.28,1.28)
   }
 }
 function bridge(){
   const point=(t,face,a)=>[t*9,a,face*1.54];
   for(const f of [-1,1]){
     for(let i=-36;i<36;i++){
       function upper(t){return 2.93-2.24*t*t}
       function lower(t){return Math.sqrt(Math.max(0,1-(t/.375)**2))*2.32-.1}
       const u=i/36,v=(i+1)/36,p=(t,h)=>point(t,f,h);
       quad(p(u,upper(u)),p(v,upper(v)),p(v,lower(v)),p(u,lower(u)),stone,.79+rand()*.16);
       const edge=(t,h)=>[t*9,h,1.56*f];
       quad(edge(u,lower(u)),edge(v,lower(v)),edge(v,lower(v)+.22),edge(u,lower(u)+.22),i%2?0x8e8469:0x797560);
       quad(edge(u,upper(u)),edge(v,upper(v)),edge(v,upper(v)-.16),edge(u,upper(u)-.16),chalk);
       for(let k=0;k<7;k++){
         const y=upper(u)-.38-k*.34;
         if(y<Math.max(lower(u),lower(v))+.19)break;
         const step=upper(v)-upper(u);
         quad(edge(u,y),edge(v,y+step),edge(v,y+step-.014),edge(u,y-.014),0xad9c7e);
         if((i+k)%4===0)quad(edge(u,y),edge(u+.0009,y),edge(u+.0009,y+.32),edge(u,y+.32),0xad9c7e)
       }
       if(f===1)for(const edge of [lower,upper])
         quad(p(u,edge(u)),p(v,edge(v)),point(v,-1,edge(v)),point(u,-1,edge(u)),edge===upper?stone:ink);
       if(Math.abs(u)<.21)continue;
       for(const delta of [.23,.76]){
         const r=(t,d)=>[t*9,upper(t)+delta+d,f*1.46];
         quad(r(u,0),r(v,0),r(v,.10),r(u,.10),cinnabar)
       }
       box(u*9,upper(u),f*1.46,.084,.84,.1,wood);
       if(i%4===0){
         box(u*9,upper(u),f*1.46,.16,1,.16,cinnabar);
         box(u*9,upper(u)+1,f*1.46,.19,.11,.19,gold)
       }
     }
   }
   hall(0,3.21,0,4.8,'沁芳亭',true,true);
 }
 function lotus(x,z,s){
   const leaf=paint('lotus',256,256,c=>{
     oval(c,128,128,123,120,0,'#42725a','#1c5147',4);
     for(let j=0;j<26;j++)line(c,115,130,128+Math.cos(j*.25)*116,128+Math.sin(j*.25)*113,1.8,'#91a565');
     oval(c,115,130,9,9,0,'#c8c677')
   });
   const base=screen(leaf,x,.03-s*.5,z,s,s);
   base.rotation.x=-Math.PI*.5+.15*rand();
   if(rand()>.31)return;
   const flower=paint('blossom',256,256,c=>{
     for(let i=0;i<15;i++){
       const a=(i%2?1:-1)*(i+1)*.092;
       oval(c,128+Math.sin(a)*65,178-Math.cos(a)*62,21,63,a,i%3===0?'#df7278':'#ffd4c4','#bb615a',2)
     }
   });
   box(x,0,z,.026,s*.72,.026,0x677747);screen(flower,x,s*.61,z,s*.6,s*.6);
 }
 function vines(x,y,z,w){
   const map=paint('vine',768,512,c=>{
     for(let i=0;i<28;i++){
       const u=rand()*704+32,d=60+rand()*372;
       for(let j=0;j<d;j+=7){
         const a=u+22*Math.sin(j*.036+i);
         line(c,a,j,a+22*(Math.sin((j+7)*.036+i)-Math.sin(j*.036+i)),j+7,4,'#37492c');
         const s=j%2?1:-1,b=j>d*.71;
         oval(c,a+s*9,j+6,b?7:9,b?11:17,-s*.82,
           b?(rand()>.5?'#a389ae':'#d8bfd2'):(rand()>.5?'#6b8b45':'#3c6543'),'#374b36')
       }
     }
   });
   screen(map,x,y-w*.665,z,w,w*.665);
 }
 function arrange(){
   if(world){
     scene.remove(world);
     world.traverse(m=>{m.geometry?.dispose();m.material?.dispose()})
   }
   groves.length=0;world=new T.Group();scene.add(world);seed=528+shot;
   snow=shot===4;evening=shot===5;
   scene.fog=new T.FogExp2(snow?0xf3f4ed:evening?0xe3ad88:0xefe4c8,evening?.014:.021);
   scene.background=sky;
   renderer.domElement.style.filter=snow?'saturate(.78) hue-rotate(-6deg)':evening?'saturate(1.25) sepia(.15)':'';
   // Two receding layers of walls and treetops extend behind the camera.
   const main=['willow','bamboo','leaf','peach','pine','peach'][shot];
   for(let i=0;i<22;i++){
     const a=i*TAU/22,r=28+rand()*7,u=Math.cos(a)*r,v=Math.sin(a)*r;
     tree(u,0,v,5+rand()*6,i%4?main:'pine',i%2);
     if(i%4===0){
       box(u,0,v,7,3.5,4,wood);
       roof(u,3.5,v,9,6,2.5)
     }
   }
   wall(0,0,-14,48);
   for(let i=0;i<9;i++)tree((i-4)*4.2,0,-11-rand()*2,5+rand()*3,main,i%2);
   if(!shot){
     bridge();hall(-5,.6,-13,7);hall(7,.55,-10,5,'',true);
     for(const s of [-1,1]){
       rocks(10*s,0,7,7,2.6);tree(s*9.6,.4,-2,7.2,s===1?'willow':'peach',s===-1);
       tree(s*6,.2,-4,5.7,s===1?'peach':'willow')
     }
   }else{
     const W=evening?16:11,h=evening?1.67:.97;
     box(0,-.22,-3,W,h+.22,10,0xb6ab8d);
     box(0,h-.24,-3,W+.21,.14,10.28,slate);
     box(0,h-.10,-3,W+.41,.15,10.37,snow?chalk:stone);
     const n=evening?10:6;
     for(let i=0;i<n;i++)box(0,-.05,2.24+i*.31,evening?5:2.97,h*(1-i/n)+.05,.33,snow?chalk:stone,i%2?.92:.81);
     for(const s of [-1,1]){
       wall(s*(W*.5+6),0,-1.55,13);
       rail(s*W*.33,h,1.98,W*.33,evening||shot===3);
       rocks(s*(W*.5+1),1,5,8,snow?2.35:1.86)
     }
     if(shot===1){
       hall(-.75,h,-1.52,7.1,'潇湘馆');
       // A circular opening in the limewashed garden wall.
       const wallMap=paint('moon',640,448,c=>{
         c.fillStyle='#ffefcf';c.fillRect(0,0,640,448);
         c.globalCompositeOperation='destination-out';oval(c,320,249,184,184,0,'#000');
         c.globalCompositeOperation='source-over';oval(c,320,249,187,187,0,'transparent','#385354',18);
         oval(c,320,249,201,201,0,'transparent','#928572',6)
       });
       screen(wallMap,5,h,1,4.4,3.1);roof(5,h+3.16,1,4.8,.82,.41);
       for(const s of [-1,1])for(let i=0;i<3;i++)tree(s*(6.33+rand()*3),.14,i-3,5+rand()*3,'bamboo',i%2);
       tree(-4,.44,2.01,4.5,'bamboo')
     }else if(shot===2){
       hall(.4,h,-1.9,8.8,'蘅芜苑');hall(-7,.75,-5,5,'',true,true);
       for(const s of [-1,1]){
         const x=s*4.93;
         crag(x,0,2.19,5.98,4.97);crag(x+s*1.73,0,1.6,7.54,4.9);
         vines(x,4.48,2.44,3.64);vines(x+s*1.79,5.74,1.84,3.51);
         vines(x*.69,4.09,1.42,2.17);rocks(x*.77,2.46,2.64,7,2.1)
       }
     }else if(shot===3){
       hall(0,h,-1.38,8.8,'怡红院');
       for(const s of [-1,1]){
         hall(s*8,.5,-4.7,5.35);
         tree(s*6.79,.12,1.28,6.87,s===1?'banana':'peach',s===1)
       }
       tree(4.27,0,2.6,5.29,'banana');tree(-4.56,0,2.5,4.76,'peach',true);
       for(const e of [-1,1])rocks(4.5*e,2.45,1.54,4,1.1);
       tree(-2,.2,-8,8.2,'peach')
     }else if(snow){
       hall(-.61,h,-1.95,7.47,'栊翠庵');hall(5.6,.45,-5,4.9,'',true,true);
       tree(5.24,.5,1.59,7.44,'plum',true);tree(-5.02,.58,1.92,6,'plum');
       tree(-9.25,.2,-.48,7.55,'pine');tree(-7.71,.1,2.59,6.3,'plum')
     }else{
       hall(0,h,-2.42,11.9);hall(0,6.85,-2.42,8.74,'大观楼',false,true);
       box(0,6.49,-2.42,9.77,.19,6.38,cinnabar);
       rail(0,6.61,.54,9.38,true);
       for(const s of [-1,1]){
         hall(s*10.61,.55,-4.69,7.79);hall(s*10.61,3.97,-4.69,5.79,'',true,true);
         hall(s*15.51,.63,-1.12,5.5);
         tree(s*8.81,.3,1.91,6.73,'peach');
         for(let i=0;i<8;i++)lantern(s*(3.14+i*1.34),i%2?3.08:2.87,2.3,.82)
       }
     }
   }
   for(const s of [-1,1]){
     tree(s*(evening?13.2:9.31),0,5.09,evening?10:7.04,snow?'plum':s<0||shot?main:'willow',s<0);
     rocks(s*(evening?12:8.3),4.2,4.42,5,2.25);
     if(!snow)for(let i=0;i<19;i++)lotus(s*(2.48+rand()*5.79),3.64+rand()*4.91,.36+rand()*.64)
   }
   finish();
   wind=Float32Array.from({length:510},()=>rand());
   dust=new T.BufferAttribute(new Float32Array(wind.length),3);
   const g=new T.BufferGeometry();g.setAttribute('position',dust);
   particles=new T.Points(g,new T.PointsMaterial({
     color:snow?0xffffff:evening?0xffca53:shot===1?0xacc466:0xffaca6,size:snow?.072:.095,
     map:paint('petal',32,32,c=>oval(c,16,16,9,15,.67,'white')),alphaTest:.36
   }));
   particles.frustumCulled=false;world.add(particles)
 }
 function build(){
   T=window.THREE;
   renderer=new T.WebGLRenderer({antialias:true,alpha:false});
   renderer.setPixelRatio(Math.min(devicePixelRatio,1.3));
   host.replaceChildren(renderer.domElement);
   scene=new T.Scene();
   sky=new T.TextureLoader().load(window.offlineArt?.[0]||'art/sky.webp');
   sky.wrapS=T.MirroredRepeatWrapping;sky.colorSpace=T.SRGBColorSpace;
   camera=new T.PerspectiveCamera(43,1,.14,180);
   mirror=new T.WebGLRenderTarget(1,1);
   water=new T.Mesh(new T.PlaneGeometry(380,380),new T.ShaderMaterial({
     transparent:true,depthWrite:false,
     uniforms:{reflection:{value:mirror.texture},size:{value:new T.Vector2()},t:{value:0},winter:{value:0}},
     vertexShader:`
       varying vec3 p;
       void main(){
         p=(modelMatrix*vec4(position,1.)).xyz;
         gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
       }`,
     fragmentShader:`
       varying vec3 p;
       uniform sampler2D reflection;
       uniform vec2 size;
       uniform float t,winter;
       float fish(vec2 p,float dir){
         p.x*=dir;
         p.y+=sin(t*4.+9.*p.x)*.039*(.6-p.x);
         float b=length((p+vec2(.02,0.))*vec2(2.9,10.8));
         float f=abs(p.y)*8.+clamp(3.7+p.x*8.,0.,1.);
         return 1.-smoothstep(.83,1.1,min(b,max(f,-p.x*1.82)));
       }
       void main(){
         vec2 uv=gl_FragCoord.xy/size;
         float a=sin(8.*p.z+sin(2.3*p.x-t)+t)+sin(21.*p.z+p.x*1.2-2.*t)*.47;
         float b=sin(p.x*3.1-t+sin(38.*p.z+t))*.6;
         vec3 m=texture2D(reflection,uv+vec2(.0015*b,.0075*a)).rgb;
         vec3 c=mix(vec3(.054,.216,.212),vec3(.29,.41,.42),winter);
         vec2 q=p.xz+.04*vec2(b,a);
         float koi=fish(q-vec2(3.*sin(t*.26),5.89+sin(t*.73)),cos(t*.26)>0.?1.:-1.);
         koi+=fish(q-vec2(2.8*cos(t*.29),6.44+sin(t*.4)),sin(t*.29)>0.?-1.:1.);
         c=mix(c,vec3(.93,.23,.053),min(koi,1.)*(1.-winter));
         c=mix(c,m,.48+uv.y*.28)+a*.012;
         c+=vec3(.52,.41,.21)*smoothstep(1.76,2.09,a+b);
         // Let the far shore fade into the silk backdrop in elevated views.
         float opacity=1.-smoothstep(31.,75.,length(p.xz));
         gl_FragColor=vec4(c,opacity);
         #include <colorspace_fragment>
       }`
   }));
   water.rotation.x=-Math.PI/2;water.renderOrder=-1;scene.add(water)
 }
 function resize(){
   if(!renderer||!host.clientWidth)return;
   const w=host.clientWidth,h=host.clientHeight;
   camera.aspect=w/h;camera.fov=w<h?57:43;camera.updateProjectionMatrix();
   renderer.setSize(w,h,false);renderer.getDrawingBufferSize(water.material.uniforms.size.value);
   mirror.setSize(Math.round(w*.55),Math.round(h*.55));
   sky.repeat.set(Math.min(1,w/h*.46),.8)
 }
 function setShot(k){
   shot=k;
   $('toMap').href='#map'+(k+1);
   const [label,line,,,,,,,,people]=shots[k];
   $('act').textContent='第 '+'壹贰叁肆伍陆'[k]+' 景 · 大观园';$('place').textContent=label;$('verse').textContent=line;
   buttons.forEach((b,i)=>b.classList.toggle('active',i===k));pins.replaceChildren();
   people.forEach((n,i)=>{
     const j=byName.get(n);if(j==null)return;
     const b=el('button','pin');b.innerHTML=thumb(j)+n;b.onclick=e=>openPerson(j,e);
     b.style.left=[21,50,79][i]+'%';b.style.top=[61,69,56][i]+'%';pins.append(b)
   });
   if(!failed)arrange()
 }
 const clock=t=>'0'+Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
 function show(){
   if(!ready)return;
   const k=Math.min(5,Math.floor(time/12)),u=(time-k*12)/12;
   if(k!==shot)setShot(k);
   $('clock').textContent=clock(time);seek.value=time;
   if(failed)return;
   const [,,cy,q1,q2,d1,d2,h1,h2]=shots[k];
   const angle=q1+(q2-q1)*u+theta,d=(d1+(d2-d1)*u)*factor*(camera.aspect<1?1.25:1);
   const h=clamp(h1+(h2-h1)*u+phi,.01,1.26);
   camera.position.set(d*Math.sin(angle)*Math.cos(h),cy+d*Math.sin(h),d*Math.cos(angle)*Math.cos(h));
   camera.lookAt(0,cy,0);
   sky.offset.set((1-sky.repeat.x)*.48-angle*.117,.19-.18*h);
   // Keep the layered brushwork legible even when orbiting beyond the side elevation.
   for(const [m,tilt] of groves)
     m.rotation.y=Math.atan2(camera.position.x-m.position.x,camera.position.z-m.position.z)+tilt;
   for(let j=0;j<wind.length;j+=3){
     const a=wind[j],b=wind[j+1],z=wind[j+2],v=life*(.41+.45*z);
     dust.setXYZ(j/3,23*a-11.5+Math.sin(v+z*6)*1.7,12-((b*12+v)%12),14*z-3+Math.sin(v*1.22+b*5))
   }
   dust.needsUpdate=true;
   water.visible=false;world.scale.y=-1;renderer.setRenderTarget(mirror);renderer.render(scene,camera);
   world.scale.y=1;renderer.setRenderTarget(null);water.material.uniforms.t.value=life;
   water.material.uniforms.winter.value=+snow;water.visible=true;renderer.render(scene,camera)
 }
 function refresh(){
   toggle.title=(time>=72?'重播':playing?'暂停':'继续')+'巡游';toggle.setAttribute('aria-label',toggle.title);
   toggle.textContent=time>=72?'↺':playing?'Ⅱ':'▶'
 }
 function tick(t){
   if(!active||paused)return;
   const dt=last?Math.min((t-last)*.001,.25):0;last=t;life+=dt;
   if(playing){
     time+=dt;
     if(!track.paused&&track.currentTime>time+.6)time=track.currentTime;
     if(time>=72){time=72;playing=false;refresh();music(false)}
   }
   show();frame=requestAnimationFrame(tick)
 }
 function reset(){theta=phi=0;factor=1}
 function jump(t){time=t;reset();if(!track.paused)track.currentTime=t;refresh();show()}
 toggle.onclick=()=>{
   if(time>=72){jump(0);playing=true}else playing=!playing;
   if(playing&&!muted){track.currentTime=time;music(true)}else music(false);
   refresh()
 };
 $('reset').onclick=reset;seek.oninput=()=>jump(+seek.value);
 shots.forEach((s,i)=>{const b=el('button','',s[0]);buttons.push(b);$('reel').append(b);b.onclick=()=>jump(i*12)});
 function manual(){if(playing){playing=false;music(false);refresh()}}
 const length=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)||1};
 host.onpointerdown=e=>{host.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)};
 host.onpointerup=host.onpointercancel=e=>pointers.delete(e.pointerId);
 host.onpointermove=e=>{
   const prev=pointers.get(e.pointerId);if(!prev||failed)return;
   manual();const old=pointers.size===2?length():0;pointers.set(e.pointerId,e);
   if(old)factor=clamp(factor*old/length(),.61,1.85);
   else{theta-=(e.clientX-prev.clientX)*.005;phi=clamp(phi+(e.clientY-prev.clientY)*.004,-.3,1)}
 };
 host.onwheel=e=>{e.preventDefault();manual();factor=clamp(factor*Math.exp(e.deltaY*.001),.61,1.85)};
 addEventListener('resize',()=>{if(active&&!failed)resize()});
 function freeze(){
   if(paused)return;
   paused=true;resumeMusic=!track.paused;if(resumeMusic)music(false);cancelAnimationFrame(frame)
 }
 function resume(){
   if(!active||!ready)return;
   if(paused&&resumeMusic&&!muted)music(true);
   paused=false;last=0;cancelAnimationFrame(frame);frame=requestAnimationFrame(tick)
 }
 async function enter(number){
   active=true;
   if(number){
     time=(number-1)*12;playing=true;reset();
     if(!track.paused)track.currentTime=time
   }
   if(!init)init=new Promise(resolve=>{
     const lib=el('script');lib.src='vendor/three.js';
     function fallback(){
       failed=true;host.replaceChildren();host.style.background='url(art/sky.webp) center/cover';
       $('hint').textContent='此设备未开启 WebGL，当前为平面导览';$('reset').hidden=true;resolve()
     }
     lib.onerror=fallback;
     lib.onload=async()=>{
       try{await document.fonts.load('32px Brush');build();resolve()}
       catch(err){console.warn('三维场景不可用',err);fallback()}
     };
     document.head.append(lib)
   });
   await init;ready=true;if(!active)return;
   if(!failed)resize();if(time>=72){time=0;playing=true}
   refresh();show();if(!dialog.open)resume()
 }
 function leave(){active=false;cancelAnimationFrame(frame);pointers.clear()}
 return {enter,leave,freeze,resume,hash:()=>shot<0?'lake':'lake'+(shot+1)}
})();
