(function(global){
'use strict';
const names=x=>typeof x==='string'?x.normalize('NFKC').trim():'';
const id=x=>typeof x==='string'&&x.trim()?x.trim():Number.isSafeInteger(x)?String(x):'';
function priorJockey(h,archive,meet){
 if(!names(h?.name)||!Number.isSafeInteger(meet?.year)||!Number.isSafeInteger(meet?.index))return null;
 const rows=[];
 for(const r of Array.isArray(archive)?archive:[]){
  if(!r||r.prior296||r.priorDate298!=null||!Array.isArray(r.runners)||!Number.isSafeInteger(r.year156)||r.year156<1||!Number.isSafeInteger(r.week301)||r.week301<0||
   r.year156>meet.year||r.year156===meet.year&&r.week301>=meet.index)continue;
  const found=r.runners.filter(x=>x?.name===h.name&&Number.isSafeInteger(x.rank)&&x.rank>=1&&x.rank<=r.runners.length&&!x.dnf&&!x.scratched&&!x.retired);
  if(found.length!==1)continue;
  rows.push({y:r.year156,w:r.week301,who:found[0]});
 }
 rows.sort((a,b)=>b.y-a.y||b.w-a.w);
 if(!rows.length)return null;
 const a=rows[0],jid=id(a.who.jockeyId),from=names(a.who.jockey),to=names(h.jockey),now=id(h.jockeyId);
 if(!jid||!now||!from||!to||now===jid||from===to)return null;
 if(rows.some(r=>r.y===a.y&&r.w===a.w&&(id(r.who.jockeyId)!==jid||names(r.who.jockey)!==from)))return null;
 return {from,to};
}
function create(bank,script){
 let race='',seen=new Set(),used=new Set(),last=null,avoid=null;
 try{const o=JSON.parse(sessionStorage.getItem('vrc.paddock.jockey-change.v1'));if(o&&typeof o.race==='string'){race=o.race;seen=new Set(o.seen);used=new Set(o.used);last=o.last;avoid=o.avoid;}}catch{}
 function save(){try{sessionStorage.setItem('vrc.paddock.jockey-change.v1',JSON.stringify({race,seen:[...seen],used:[...used],last,avoid}));}catch{}}
 const files=Object.entries(bank||{}).filter(([k,v])=>/^ride\d+$/.test(k)&&typeof v==='string');
 function plan(h,archive,s){
  const factual=priorJockey(h,archive,s);
  if(!factual)return {caption:null,line:null};
  const k=s.year+'/'+s.index;
  if(k!==race){race=k;seen=new Set();used=new Set();avoid=last;save();}
  const horse=String(h.n)+':'+h.name, caption='前走の騎手：'+factual.from+' → 今回：'+factual.to;
  const avail=files.filter(([id])=>id!==avoid&&!used.has(id));
  if(seen.has(horse)||!avail.length)return {caption,line:null};
  const [id,text]=avail[Math.floor(Math.random()*avail.length)];
  return {caption,line:{url:new URL('clips/'+id+'.mp3',script).href,role:'notice',text,mark(){if(race!==k)return;seen.add(horse);used.add(id);last=id;save();}}};
 }
 return Object.freeze({plan});
}
const a=Object.freeze({priorJockey,create});
if(typeof module==='object')module.exports=a;
else global.VRCPaddockChanges=a;
})(globalThis);
