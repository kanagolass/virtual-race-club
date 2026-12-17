(function(root,factory){
 const fn=factory();
 if(typeof module==='object'&&module.exports)module.exports=fn;
 if(root?.document)fn.install(root,root.document);
})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 // The game draws the second bend until .83 and labels the final straight from .83.
 const straightPhase=p=>Number.isFinite(p)&&p>=.83&&p<1;
 const rateFor=(mode,phase)=>mode==='race'&&straightPhase(phase)?1.1:1;
 function install(root,doc){
  const settings=doc.getElementById('voiceEnabled'), container=settings?.closest('p');
  if(!container)return;
  const manifest=root.VRCRacePacedCatalog||{};
  const references=root.VRCPaddockIdCatalog||{};
  const installed=Object.keys(manifest).length>0;
  if(!installed)return;
  const set=doc.createElement('label'), option=doc.createElement('input'), wrap=doc.createElement('p'), credit=doc.createElement('small');
  option.id='vrc-metan-paced-enabled';option.type='checkbox';
  try{option.checked=localStorage.getItem('vrc-metan-paced-v1')==='1';}catch{}
  set.append(option,' レース実況を四国めたんにする');
  credit.textContent='（通常 1.00倍・最後の直線のみ 1.10倍）／VOICEVOX:四国めたん';
  wrap.append(set,doc.createElement('br'),credit);container.after(wrap);
  const source=new URL(doc.currentScript.src), clips=new Set(references.clips||[]);
  const local=k=>Object.hasOwn(manifest,k)?{url:new URL('clips/'+k+'.mp3',source).href,d:manifest[k].seconds||2.5}:null;
  function horse(h){
   const raw=h?.name;if(typeof raw!=='string')return null;
   const key=Object.hasOwn(references.names||{},raw)?references.names[raw]:null;
   const byNum=Number.isInteger(h.n)&&h.n>0&&h.n<=18?'bn'+h.n:'';
   const actual=key&&clips.has(key)?key:clips.has(byNum)?byNum:'';
   return actual?{url:new URL('../paddock-id/clips/'+actual+'.mp3',source).href,d:1.6}:null;
  }
  const a=new Audio();a.preload='none';
  let owned=false,silenced=false,mode='idle',phase=0,job=null,serial=0,seenResult=false,
    lead=null,leadSince=0,lastCalled=null,lastAudio=-Infinity,straightSpoken=false,early=false,mid=false,close=false,prevPair=null;
  const bags=new Map(),prev=new Map();
  const can=()=>option.checked&&voicePrefs.enabled&&Number(voicePrefs.volume)>0&&soundEnabled&&!doc.hidden;
  function take(group,eligible=()=>true){
   let bag=bags.get(group);
   if(!bag?.length){
    bag=Object.keys(manifest).filter(k=>manifest[k].group===group);
    for(let i=bag.length-1;i>0;i--){const j=(Math.random()*(i+1))|0;[bag[i],bag[j]]=[bag[j],bag[i]];}
    if(bag.length>1&&bag[0]===prev.get(group))[bag[0],bag[1]]=[bag[1],bag[0]];
    bags.set(group,bag);
   }
   const key=bag.find(eligible);if(!key)return null;
   return {...local(key),commit:()=>{const i=bag.indexOf(key);if(bags.get(group)===bag&&i!==-1){bag.splice(i,1);prev.set(group,key);}}};
  }
  function clear(){
   ++serial;const x=job;job=null;
   if(x)clearTimeout(x.timer);
   a.onended=a.onerror=a.onplaying=null;
   a.pause();a.removeAttribute('src');a.load();
  }
  function stop(){if(owned)silenced=true;clear();}
  function play(parts,override=false){
   const rows=parts.filter(Boolean);if(!rows.length||!owned||silenced||!can()||job&&!override)return false;
   if(override)clear();
   const token=++serial;const x=job={timer:0};lastAudio=performance.now();
   function go(i){
    if(token!==serial||job!==x)return;
    clearTimeout(x.timer);
    if(i>=rows.length||!can()||silenced){clear();return;}
    const item=rows[i];a.volume=Math.max(0,Math.min(1,Number(voicePrefs.volume)));
    a.defaultPlaybackRate=rateFor(mode,phase);
    const skip=()=>{if(token===serial)clear();};
    a.onplaying=()=>{if(token===serial)item.commit?.();};
    a.onended=()=>go(i+1);a.onerror=skip;
    a.src=item.url;a.playbackRate=rateFor(mode,phase);x.timer=setTimeout(skip,Math.max(11000,Math.ceil(item.d*2000)));
    try{a.play().catch(skip);}catch(e){skip();}
   }
   go(0);return true;
  }
  function start(g){
   clear();owned=option.checked;silenced=!can();seenResult=false;mode='race';phase=0;lead=null;leadSince=0;lastCalled=null;lastAudio=-Infinity;straightSpoken=early=mid=close=false;prevPair=null;
   if(owned&&!silenced){
    for(const k of ['vrc181KanaReaction','vrc195NewsVoice','vrc223Greeting','vrc222BetVoice','vrc227Payout','vrc231Venue','vrc230LateVoice'])root[k]?.stop?.();
    play([take(g==='GI'||g==='GⅠ'?'gstart':'start')]);
   }
   return owned;
  }
  function live(rows,p,duration,distance){
   if(!owned||silenced)return;
   if(!can()){stop();return;}
   phase=p;const rate=rateFor(mode,phase);if(job&&a.playbackRate!==rate){a.defaultPlaybackRate=rate;a.playbackRate=rate;}
   if(!rows?.length||p>=1)return;
   const now=performance.now(),l=rows[0],r=rows[1],h=horses.find(x=>x.n===l.n),named=horse(h);
   if(lead!==l.n){lead=l.n;leadSince=now;}
   const gap=r?(l.progress-r.progress)*distance:Infinity;
   const closing=prevPair?.first===l.n&&prevPair?.second===r?.n&&prevPair.gap-gap>.10;
   prevPair={first:l.n,second:r?.n,gap};
   const leftRealMs=(1-p)*duration/Math.max(1,speed);
   if(job||leftRealMs<950||now-lastAudio<1100)return;
   if(straightPhase(p)&&!straightSpoken&&leftRealMs>=1650){if(play([local('straight')]))straightSpoken=true;return;}
   if(!early&&p>=.14&&p<.42&&leftRealMs>=4500&&named){
    if(play([local('early'),named])){early=true;lastCalled=l.n;}return;
   }
   if(!mid&&p>=.50&&p<.80&&leftRealMs>=4500&&named){
    if(play([local('mid'),named])){mid=true;lastCalled=l.n;}return;
   }
   if(lastCalled!==null&&lastCalled!==l.n&&now-leadSince>=420&&leftRealMs>=4900&&named){
    if(play([named,take('take')]))lastCalled=l.n;return;
   }
   if(!close&&p>=.60&&gap>0&&gap<1.2&&leftRealMs>=3100){
    if(play([take('close',k=>k!=='V-close-06'||closing)]))close=true;
   }
  }
  function lineEnd(){if(!owned)return false;clear();mode='await';phase=1;return true;}
  function photo(){if(!owned)return false;mode='photo';phase=1;play([local('photo')],true);return true;}
  function confirmed(report){
   if(!owned)return false;
   if(seenResult)return true;
   seenResult=true;mode='confirmed';phase=1;
   const w=report?.ranks?.find(x=>x.rank===1);
   const name=horse(w);
   if(name)play([local('confirmed'),name,local('end')],true);return true;
  }
  option.addEventListener('change',()=>{try{localStorage.setItem('vrc-metan-paced-v1',option.checked?'1':'0');}catch{}if(!option.checked)stop();});
  for(const id of ['voiceEnabled','voiceVolume','soundToggle']){
   doc.getElementById(id)?.addEventListener(id==='voiceVolume'?'input':id==='soundToggle'?'click':'change',()=>{
    if(!can())stop();else if(job)a.volume=Math.max(0,Math.min(1,Number(voicePrefs.volume)));
   });
  }
  doc.addEventListener('click',e=>{
   const node=e.target;
   if(node.closest?.('#newRace,#vrcMobileTitle146,#vrcNew,#vrc138-result-close,[data-tab]:not([data-tab="race"]),[data-vrc227-replay],#vrc181-reaction-play,[data-vrc181-play]'))stop();
  },true);
  doc.addEventListener('visibilitychange',()=>{if(doc.hidden)stop();});
  root.addEventListener('pagehide',stop);
  root.vrcRaceMetan=Object.freeze({start,live,lineEnd,photo,confirmed,stop,owns:()=>owned,busy:()=>Boolean(job)});
  if(!root.vrcMetanRace)root.vrcMetanRace=root.vrcRaceMetan; // existing optional results recap can wait on this player
 }
 return {straightPhase,rateFor,install};
});
