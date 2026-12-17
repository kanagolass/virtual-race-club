(() => {
 'use strict';
 const board = document.querySelector('#vrc-paddock-odds');
 if (!board) return;
 const select=board.querySelector('select'), listen=board.querySelector('[data-listen]'), stopButton=board.querySelector('[data-stop]'), caption=board.querySelector('[data-caption]'), notice=board.querySelector('[data-notice]');
 const close=document.querySelector('#start');
 const samples=Object.freeze(window.VRCPaddockOddsClips || {});
 const jockeyClips=samples.jockey || {};
 function voicePlanner(rows){
  const byGroup=new Map(), normalize=line=>line.normalize('NFKC').replace(/[\s\p{P}]+/gu,'');
  for(const [id,val] of Object.entries(rows)){const x={id,...val,key:normalize(val.line)};if(!byGroup.has(x.group))byGroup.set(x.group,[]);byGroup.get(x.group).push(x);}
  let race='',used=new Set(),last={},avoid={},lastTopic='';
  const storageKey='vrc.paddock.spoken.v1';
  try{const s=JSON.parse(sessionStorage.getItem(storageKey)||'null');if(s&&typeof s.race==='string'&&Array.isArray(s.used)){race=s.race;used=new Set(s.used.slice(0,400));last=s.last||{};avoid=s.avoid||{};lastTopic=s.topic||'';}}catch{}
  function save(){try{sessionStorage.setItem(storageKey,JSON.stringify({race,used:[...used],last,avoid,topic:lastTopic}));}catch{}}
  function pool(g,role){return (byGroup.get(g)||[]).filter(x=>!used.has(x.key)&&x.key!==avoid[role]);}
  function pick(xs){return xs.length?xs[Math.floor(Math.random()*xs.length)]:null;}
  function previousWeight(h,archive,s){
   if(!Number.isFinite(h?.weight))return null;
   const strict=globalThis.VRCPaddockIdentity?.completedPrevious;if(strict)return strict(h,archive,s);
   const earlier=(archive||[]).filter(r=>!r?.prior296&&Number.isInteger(r?.year156)&&Number.isInteger(r?.week301)&&(r.year156<s.year||(r.year156===s.year&&r.week301<s.index))).sort((a,b)=>b.year156-a.year156||b.week301-a.week301);
   for(const r of earlier){const x=Array.isArray(r.runners)&&r.runners.find(e=>e?.name===h.name&&Number.isInteger(e.rank)&&e.rank>=1);if(x)return Number.isFinite(x.weight302)?x.weight302:null;}
   return null;
  }
  function plan(h,archive,s){
   const k=s.year+'/'+s.index;
   if(k!==race){race=k;used=new Set();avoid={...last};lastTopic='';save();}
   const grade=h?.work302?.grade, mood=h?.mood;
   const moodGroup={'落ち着き':'k_settled','入れ込み':'k_workedup','好気配':'k_good','やや硬い':'k_hard'}[mood];
   const gradeGroup={A:'k_grade_a',B:'k_grade_b',C:'k_grade_c'}[grade];
   const before=previousWeight(h,archive,s);
   const weightGroup=before!==null&&before!==h.weight?(before<h.weight?'k_gain':'k_loss'):null;
   const groups=[moodGroup&&grade==='A'&&mood==='落ち着き'?'k_both':null,moodGroup,gradeGroup,weightGroup].filter(Boolean);
   const available=groups.map(g=>[g,pool(g,'analyst')]).filter(([,p])=>p.length);
   const context=available.find(([g])=>g!==lastTopic)||available[0];
   const answer=context?pick(context[1]):null;
   const qGroup=context?(context[0]===weightGroup?'m_weight':context[0]===moodGroup?'m_mood':'m_work'):null;
   const intro=answer?pick(pool('m_intro','intro')):null;
   const question=qGroup?pick(pool(qGroup,'question')):null;
   const mk=(x,role)=>x&&({key:x.id,role,text:x.line,mark(){
    if(race!==k)return;
    used.add(x.key);last[role]=x.key;
    if(role==='analyst')lastTopic=x.group;
    save();
   }});
   return {intro:mk(intro,'intro'),question:mk(question,'question'),answer:mk(answer,'analyst')};
  }
  return plan;
 }

 const propose=voicePlanner(samples.bank||{});
 const subtitle=document.createElement('p');subtitle.setAttribute('aria-live','polite');subtitle.dataset.spoken='';caption.after(subtitle);
 const clips=new Set(samples.clips || []);
 const src=document.currentScript?.src || location.href;
 const clipURL=k=>new URL('clips/'+k+'.mp3',src).href;
 const identity=window.VRCPaddockIdentity.make(window.VRCPaddockIdCatalog,new URL("../paddock-id/identity.js",src));
 const player=new Audio();
 let token=0, savedList='', speakerKey='', cancelAudio=null;
 function stop(message='') {
  token++;
  if(cancelGap)cancelGap();
  if(cancelAudio) cancelAudio();
  player.pause();
  player.removeAttribute('src');
  player.load();
  stopButton.disabled=true;
  listen.disabled=!select.value||blocked();
  subtitle.textContent='';
  if(message) notice.textContent=message;
  buttons();
 }
 function blocked(){return typeof running==='undefined'||running||finished||preActive106||!horses.length||document.querySelector('#soundToggle')?.getAttribute('aria-pressed')==='false';}
 function currentKey(){
  if(typeof horses==='undefined'||!horses.length)return '';
  return JSON.stringify([season.year,season.index,horses.map(x=>[x.n,x.name])]);
 }
 function sync(){
  const key=currentKey();
  if(key!==savedList){
   const id=select.value;
   select.replaceChildren();
   if(key) for(const h of horses){
    const o=document.createElement('option');
    o.value=String(h.n);o.textContent=h.n+'番 '+h.name;select.append(o);
   }
   if(Array.from(select.options).some(o=>o.value===id))select.value=id;
   savedList=key;
   if(speakerKey&&speakerKey!==key)stop('出走馬が変わったため、案内を止めました。');
   caption.textContent='';
  }
  listen.disabled=!select.value||blocked()||!stopButton.disabled;
  if(blocked()&&!stopButton.disabled)stop('案内を止めました。');
  buttons();
 }
 function queuedPlay(k,t,extra){
  return new Promise((resolve,reject)=>{
   if(token!==t){resolve(false);return;}
   const done=()=>{dispose();resolve(true);};
   const failed=()=>{dispose();reject(new Error('音声を再生できませんでした。'));};
   const cancel=()=>{dispose();resolve(false);};
   const playing=()=>{if(token===t&&extra){extra.mark();subtitle.textContent=(extra.role==='analyst'?'かな：':'四国めたん：')+extra.text;}};
   function dispose(){
    player.removeEventListener('ended',done);
    player.removeEventListener('error',failed);
    player.removeEventListener('playing',playing);
    if(cancelAudio===cancel)cancelAudio=null;
   }
   cancelAudio=cancel;
   player.addEventListener('ended',done,{once:true});
   player.addEventListener('error',failed,{once:true});
   player.addEventListener('playing',playing,{once:true});
   player.src=typeof k==="string"?clipURL(k):k.url;
   const volume=Number(document.querySelector('#soundVolume')?.value);
   if(Number.isFinite(volume))player.volume=Math.max(0,Math.min(1,volume/100));
   player.play().catch(()=>{if(token===t)failed();else cancel();});
  });
 }
 function button(label,key){const el=document.createElement('button');el.type='button';el.textContent=label;el.dataset[key]='';stopButton.before(el);return el;}
 const introButton=button('レース紹介を聞く','paddockOpening');
 const allButton=button('全頭の案内を聞く','paddockAll');
 const endButton=button('パドックのまとめを聞く','paddockClosing');
 let localSession=null;try{localSession=sessionStorage;}catch{}
 const opener=window.VRCPaddockOpening.make(window.VRCPaddockOpeningCatalog,new URL('../paddock-open/opening.js',src),localSession);
 const closer=window.VRCPaddockClosing.create(window.VRCPaddockClosingCatalog,new URL('../paddock-close/closing.js',src));
 const changeReadout=window.VRCPaddockChanges.create(window.VRCPaddockChangesCatalog,new URL('../paddock-changes/changes.js',src));
 const here=()=>({year:season.year,index:season.index,event:schedule[season.index],course:raceCourse,surface:raceSurface,distance:raceDistance,horses});
 let cancelGap=null;
 function pauseFor(ms,t){
  return new Promise(resolve=>{
   if(token!==t||blocked()){resolve(false);return;}
   const done=()=>{clearTimeout(timer);if(cancelGap===end)cancelGap=null;resolve(token===t&&!blocked());};
   const end=()=>{clearTimeout(timer);if(cancelGap===end)cancelGap=null;resolve(false);};
   const timer=setTimeout(done,ms);
   cancelGap=end;
  });
 }
 function openPlan(){return opener.plan(here());}
 function ready(){return !blocked()&&stopButton.disabled;}
 function buttons(){
  if(!ready()){introButton.disabled=allButton.disabled=endButton.disabled=listen.disabled=true;return;}
  introButton.disabled=!openPlan();
  endButton.disabled=closer.isDone(season);
  allButton.disabled=false;
  listen.disabled=!select.value;
 }
 async function playLines(lines,t){
  let lastRole=null;
  for(const line of lines){
   if(token!==t||blocked())return false;
   const role=line.role==='analyst'?'analyst':'announcer';
   if(role==='analyst'&&lastRole==='announcer'&&!await pauseFor(400,t))return false;
   if(!await queuedPlay(line.url?line:line.key,t,line.mark?line:null))return false;
   lastRole=role;
  }
  return true;
 }
 async function playOpening(t,explicit){
  const plan=openPlan();
  if(!plan)return true;
  caption.textContent=plan.title;
  notice.textContent=plan.textOnly?'この開催の紹介は画面に表示しています。':'';
  if(!plan.lines?.length){plan.mark();return true;}
  const r=await playLines(plan.lines||[],t);
  return r;
 }
 async function playClosing(t,explicit){
  if(closer.isDone(season))return true;
  const plan=closer.plan(horses,season);
  if(!plan){if(explicit)notice.textContent='新しい寸評でまとめられる馬がいません。';return true;}
  caption.textContent=plan.summary;
  notice.textContent='';
  const played=await playLines(plan.lines,t);
  if(played&&token===t)plan.complete();
  return played;
 }
 async function playHorse(h,t){
  const n=Number(h.n),pop=Number(h.pop),odd=Number(h.odd),ride=String(h.jockey||'').trim(),name=String(h.name||'');
  const archive=typeof horseArchive!=='undefined'?horseArchive:[];
  const id=identity.plan(h,archive,season);
  const change=changeReadout.plan(h,archive,season);
  const validOdds=Number.isFinite(odd)&&odd>=1&&Math.round(odd*10)<=Number.MAX_SAFE_INTEGER;
  const shown=validOdds?odd.toFixed(1):null;
  const high=shown!==null&&Number(shown)>=100;
  const oddsKey=shown?(high?'o100plus':'o'+shown.replace('.','')):'';
  const hasOdds=clips.has(oddsKey);
  const piece=url=>({url});
  const jkey=Object.hasOwn(jockeyClips,ride)?jockeyClips[ride]:'';
  const additions=propose(h,archive,season);
  caption.textContent=[n+'番 '+name,ride?ride+'騎手':null,Number.isInteger(pop)&&pop>0?pop+'番人気':null,shown?'単勝'+shown+'倍':null,id.currentText,id.changeText,change.caption].filter(Boolean).join(' ／ ');
  notice.textContent=[ride&&!clips.has(jkey)?'騎手名':null,shown&&!hasOdds?'この倍率':null,...id.textOnly].filter(Boolean).map(x=>x+'は画面表示のみです。').join(' ');
  subtitle.textContent='';
  const seq=[];
  if(additions.intro)seq.push(additions.intro);
  if(id.numberAudio)seq.push(piece(id.numberAudio));else if(clips.has('b'+n))seq.push({key:'b'+n});
  seq.push(...id.nameAudio.map(piece));
  if(change.line)seq.push(change.line);
  if(jkey&&clips.has(jkey))seq.push({key:jkey});
  if(Number.isInteger(pop)&&pop>0&&clips.has('p'+pop))seq.push({key:'p'+pop});
  if(hasOdds)seq.push({key:oddsKey});
  seq.push(...id.weightAudio.map(piece),...id.changeAudio.map(piece));
  if(additions.question&&additions.answer)seq.push(additions.question);
  if(additions.answer)seq.push(additions.answer);
  return playLines(seq,t);
 }
 async function run(mode){
  if(!ready())return;
  const chosen=select.value;
  if(mode==='single'&&!horses.some(h=>String(h.n)===chosen))return;
  stop();const t=token;
  speakerKey=currentKey();
  notice.textContent='';stopButton.disabled=false;buttons();
  try{
   if(mode==='open')await playOpening(t,true);
   else if(mode==='close')await playClosing(t,true);
   else if(mode==='single'){await playHorse(horses.find(h=>String(h.n)===chosen),t);}
   else if(mode==='all'){
    const order=horses.map(h=>h.n).sort((a,b)=>a-b);
    let cont=await playOpening(t,false);
    for(let i=0;i<order.length&&cont;i++){
     if(token!==t||blocked()||speakerKey!==currentKey()){cont=false;break;}
     const h=horses.find(x=>x.n===order[i]);
     if(!h){cont=false;break;}
     select.value=String(h.n);
     cont=await playHorse(h,t);
     if(cont&&i+1<order.length)cont=await pauseFor(800,t);
    }
    if(cont&&token===t)await playClosing(t,false);
   }
  }catch(e){if(token===t)notice.textContent='音声を再生できませんでした。案内は上に表示しています。';}
  if(token===t){stopButton.disabled=true;buttons();}
 }
 listen.addEventListener('click',()=>run('single'));
 introButton.addEventListener('click',()=>run('open'));
 endButton.addEventListener('click',()=>run('close'));
 allButton.addEventListener('click',()=>run('all'));
 select.addEventListener('change',()=>{if(!stopButton.disabled)stop('出走馬を切り替えたため、案内を止めました。');});
 stopButton.addEventListener('click',()=>stop('案内を止めました。'));
 for(const el of [close,document.querySelector('#newRace'),document.querySelector('#vrcMobileTitle146'),document.querySelector('#soundToggle')]){
  el?.addEventListener('click',()=>{if(!stopButton.disabled)stop('案内を止めました。');queueMicrotask(sync);},true);
 }
 board.closest('details')?.addEventListener('toggle',e=>{if(!e.target.open&&!stopButton.disabled)stop('案内を止めました。');});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&!stopButton.disabled)stop('案内を止めました。');});
 const runners=document.querySelector('#runners');
 if(runners)new MutationObserver(sync).observe(runners,{childList:true});
 document.querySelector('#soundToggle')?.addEventListener('click',()=>queueMicrotask(sync));
 window.addEventListener('pagehide',()=>stop());
 sync();
})();
