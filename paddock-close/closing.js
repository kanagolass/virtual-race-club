(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.VRCPaddockClosing=api;
})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const keyFor=s=>Number.isSafeInteger(s?.year)&&s.year>=1&&Number.isSafeInteger(s?.index)&&s.index>=0?s.year+'/'+s.index:'';
 function choose(horses,season){
  if(!keyFor(season)||!Array.isArray(horses))return [];
  const limit=18,counts=new Map();
  for(const h of horses)counts.set(h?.n,(counts.get(h?.n)||0)+1);
  const out=[];
  for(const h of horses){
   if(!Number.isSafeInteger(h?.n)||h.n<1||h.n>limit||counts.get(h.n)!==1||typeof h.name!=='string'||!h.name.trim()||h.scratched===true||h.withdrawn===true)continue;
   const mood=h.mood,grade=h.work302?.grade;
   if(mood==='やや硬い'||mood==='入れ込み'||grade==='C')continue;
   const good=mood==='好気配',quiet=mood==='落ち着き',work=grade==='A';
   const type=work?(good?'bothGood':quiet?'bothSettled':'work'):good?'good':quiet?'settled':null;
   if(!type)continue;
   const reasons=[good?'気配：好気配':quiet?'気配：落ち着き':null,work?'追い切り：A評価':null].filter(Boolean);
   out.push({n:h.n,name:h.name,type,reasons,score:+good*2+(quiet?1:0)+2*work});
  }
  // No odds, popularity, inferred fitness or predicted finishing order is consulted.
  const pivot=(season.year*11+season.index*7)%limit;
  return out.sort((a,b)=>b.score-a.score||((a.n+limit-pivot)%limit)-((b.n+limit-pivot)%limit)).slice(0,3);
 }
 function create(catalog,script){
  const groups=new Map(),state={last:Object.create(null),done:[],key:'',heard:[]},storageKey='vrc.paddock.closing.v1';
  for(const [k,v] of Object.entries(catalog||{}))if(/^[A-Za-z0-9]+$/.test(k)&&typeof v?.group==='string'&&typeof v?.text==='string'){
   if(!groups.has(v.group))groups.set(v.group,[]);
   groups.get(v.group).push({k,...v});
  }
  try{const saved=JSON.parse(sessionStorage.getItem(storageKey)||'null');if(saved){if(Array.isArray(saved.done))state.done=saved.done.filter(x=>/^\d+\/\d+$/.test(x)).slice(-600);if(saved.last&&typeof saved.last==='object')Object.assign(state.last,saved.last);if(typeof saved.key==='string'&&Array.isArray(saved.heard)){state.key=saved.key;state.heard=saved.heard.slice(-80);}}}catch{}
  const save=()=>{try{sessionStorage.setItem(storageKey,JSON.stringify(state));}catch{}};
  const isDone=s=>state.done.includes(keyFor(s));
  function plan(horses,season){
   const key=keyFor(season);
   if(!key||isDone(season))return null;
   const picks=choose(horses,season);
   if(!picks.length)return null;
   if(state.key!==key){state.key=key;state.heard=[];save();}
   const used=new Set(state.heard);
   const options=(tag,unique=true)=>{
    const pool=(groups.get(tag)||[]).filter(x=>!used.has(x.k)&&(!unique||state.last[tag]!==x.k));
    if(!pool.length)return null;
    const x=pool[Math.floor(Math.random()*pool.length)];used.add(x.k);return x;
   };
   const fixed=(group,k)=>(groups.get(group)||[]).find(x=>x.k===k)||null;
   const asLine=(item,role,variant=true)=>item&&({
    url:new URL('clips/'+item.k+'.mp3',script).href,
    role,text:item.text,mark(){if(variant){state.last[item.group]=item.k;if(state.key===key&&!state.heard.includes(item.k))state.heard.push(item.k);save();}}
   });
   const question=asLine(options('ask'),'question');
   const lead=asLine(options('repeat'),'intro');
   const finish=asLine(options('finish'),'intro');
   if(!question||!lead||!finish)return null;
   const first=[],last=[];
   for(const pick of picks){
    const i=String(pick.n).padStart(2,'0');
    const num=asLine(fixed('knum','knum'+i),'analyst',false);
    const reason=asLine(options(pick.type),'analyst');
    const repeat=asLine(fixed('mnum','mnum'+i),'intro',false);
    if(!num||!reason||!repeat)return null;
    first.push(num,reason);last.push(repeat);
   }
   const summary='かなのパドック寸評：'+picks.map(p=>p.n+'番 '+p.name+'（'+p.reasons.join('・')+'）').join(' ／ ');
   return {lines:[question,...first,lead,...last,finish],summary,complete(){if(!state.done.includes(key)){state.done.push(key);state.done=state.done.slice(-600);save();}}};
  }
  return Object.freeze({plan,isDone});
 }
 return Object.freeze({create,choose});
});
