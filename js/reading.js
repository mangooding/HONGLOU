'use strict';
// A chapter can include multiple distinct encounters between the same two people.
const Reading=(()=>{
 const records=window.READING;
 const timeline=cast.map(()=>[]);
 const roster=records.map(({title,events},i)=>{
   const chapter=i+1,ids=new Set();
   const option=el('option','',`第${chapterName(chapter)}回　${title}`);
   option.value=String(chapter);
   $('choice').append(option);
   for(const [a,b,term,story] of events){
     for(const person of [a,b]){
       const id=byName.get(person);
       ids.add(id);
       timeline[id].push({chapter,story,other:person===a?b:a,term})
     }
   }
   return ids
 });
 // Some profiles cite a different chapter from their recorded encounters.
 cast.forEach((p,i)=>roster[p.chapter-1].add(i));

 function display(n){
   $('filters').hidden=!!n;
   $('reading').hidden=!n;
   $('readMode').href=n?'#book':'#ch1';
   $('readMode').textContent=n?'看全册':'逐回读';
   $('events').replaceChildren();
   if(!n)return;
   Atlas.inChapter(n);
   const {title,events}=records[n-1];
   $('choice').value=String(n);
   $('prevCh').disabled=n===1;
   $('nextCh').disabled=n===records.length;
   $('chTitle').replaceChildren(...title.split(' ').map(part=>el('span','',part)));
   $('readSource').href='https://zh.wikisource.org/zh-hans/紅樓夢/第'+String(n).padStart(3,'0')+'回';
   $('chPeople').textContent='本回人物　'+roster[n-1].size+' 位';
   for(const [a,b,term,story] of events){
     const item=el('article','encounter'),pair=el('div','pair');
     for(const name of [a,b]){
       const id=byName.get(name),button=el('button',name.length<=3?'short':''),portrait=el('img');
       portrait.alt='';portrait.loading='lazy';portrait.src=art(id);
       button.append(portrait,el('span','',name));
       button.onclick=e=>openPerson(id,e);
       if(name===b)pair.append(el('small','',term));
       pair.append(button)
     }
     item.append(pair,el('p','',story));
     $('events').append(item)
   }
 }
 function showTimeline(id){
   const list=timeline[id],details=$('timeline');
   details.open=false;
   const body=$('moments');
   body.scrollTop=0;
   body.replaceChildren();
   details.hidden=!list.length;
   details.querySelector('summary').textContent='逐回看关系　'+list.length+' 则';
   const box=el('div');
   if(list.length>5){
     const query=el('input','relation-query'),empty=el('p','','未找到相关记事');
     query.type='search';
     query.placeholder='在此人记事里找姓名、别名、情节';
     query.setAttribute('aria-label','筛选此人的逐回记事');
     empty.hidden=true;
     query.oninput=()=>{
       const q=query.value.trim(),n=parseChapter(q);
       let matches=0;
       for(const [i,{chapter,other}] of list.entries()){
         const row=box.children[i];
         row.hidden=n?chapter!==n:!row.textContent.includes(q)&&!cast[byName.get(other)].alias.includes(q);
         if(!row.hidden)matches++
       }
       empty.hidden=matches!==0;
     };
     body.append(query,empty)
   }
   for(const {chapter,story,other,term} of list){
     const a=el('a');
     a.href='#ch'+chapter;
     a.append(el('b','',`第${chapter}回　${other} · ${term}`),el('span','',story));
     a.onclick=()=>{ $('book').scrollTop=0 };
     box.append(a)
   }
   body.append(box)
 }
 $('choice').onchange=e=>location.hash='ch'+e.target.value;
 $('prevCh').onclick=()=>location.hash='ch'+(activeChapter-1);
 $('nextCh').onclick=()=>location.hash='ch'+(activeChapter+1);
 return {display,people:n=>Array.from(roster[n-1]),timeline:showTimeline}
})();
