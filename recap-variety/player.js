(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root?.document)api.install(root,root.document);
})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const margins={ハナ:'review_hana',アタマ:'review_atama',クビ:'review_kubi'};
 function review(report,points){
  const first=report?.ranks?.filter(x=>x?.rank===1&&Number.isInteger(x.n)&&x.n>=1&&x.n<=18&&typeof x.name==='string'&&x.name);
  if(first?.length!==1)return null;
  const win=first[0],second=report.ranks.find(x=>x.rank===2);
  const near=report.close177?.find(x=>x.rank===2);
  const photo=Array.isArray(report.photo178)?report.photo178:[];
  const firstDistance=photo.find(x=>x.n===win.n)?.distance,secondDistance=photo.find(x=>x.n===second?.n)?.distance;
  const gap=Number.isFinite(firstDistance)&&Number.isFinite(secondDistance)?secondDistance-firstDistance:Infinity;
  const observed=gap>=0&&gap<.65?(gap<.18?'ハナ':gap<.35?'アタマ':'クビ'):null;
  const rankAt=t=>{const p=points?.find(x=>x.t===t)?.ranks;return Array.isArray(p)&&p.filter(n=>n===win.n).length===1?p.indexOf(win.n)+1:null;};
  const early=rankAt(.25),late=rankAt(.9);
  const data=[early!==null?'序盤の計測 '+early+'番手':null,late!==null?'終盤の計測 '+late+'番手':null,'確定 1着'].filter(Boolean).join(' → ');
  if(second&&observed===near?.margin&&Object.hasOwn(margins,observed))return {win,key:margins[near.margin],data:'確定した1着・2着の差：'+near.margin+'差',early,late};
  const key=late===null?'review_none':late>1?'review_late':early===null?'review_front':early===1?'review_held':'review_rose';
  return {win,key,data,early,late};
 }
 function otherReview(report,points){
  const ranks=report?.ranks;
  const n=ranks?.length;
  if(!Array.isArray(ranks)||n<3||n>18||ranks.some(x=>!Number.isInteger(x?.n)||x.n<1||x.n>18||
      !Number.isInteger(x.rank)||x.rank<1||x.rank>n||typeof x.name!=='string'||!x.name.trim())||
      new Set(ranks.map(x=>x.n)).size!==n||new Set(ranks.map(x=>x.rank)).size!==n)return null;
  if(!Array.isArray(points))return null;
  const field=new Set(ranks.map(x=>x.n));
  const at=t=>{
   const found=points.filter(x=>x?.t===t);
   const order=found.length===1?found[0].ranks:null;
   return Array.isArray(order)&&order.length===n&&new Set(order).size===n&&order.every(x=>field.has(x))?order:null;
  };
  const middle=at(.5),bend=at(.75),late=at(.9);
  if(!late)return null;
  const candidates=ranks.filter(x=>x.rank>=2&&x.rank<=Math.min(n,5)).map(horse=>({
   horse,mid:middle?middle.indexOf(horse.n)+1:null,bend:bend?bend.indexOf(horse.n)+1:null,last:late.indexOf(horse.n)+1
  }));
  const lateMoves=candidates.filter(x=>x.last-x.horse.rank>=2)
   .sort((a,b)=>(b.last-b.horse.rank)-(a.last-a.horse.rank)||a.horse.rank-b.horse.rank);
  const hold=candidates.find(x=>x.horse.rank===2&&x.mid!==null&&x.bend!==null&&x.mid<=2&&x.bend<=2&&x.last<=2);
  const midMoves=candidates.filter(x=>x.mid!==null&&x.mid-x.last>=3&&x.horse.rank<=x.last+1)
   .sort((a,b)=>(b.mid-b.last)-(a.mid-a.last)||a.horse.rank-b.horse.rank);
  const x=lateMoves[0]||hold||midMoves[0];
  if(!x)return null;
  const kind=lateMoves.length?'late':hold?'hold':'move';
  const data=[x.mid!==null?'中盤の計測 '+x.mid+'番手':'',x.bend!==null?'終盤手前の計測 '+x.bend+'番手':'',
   '終盤の計測 '+x.last+'番手','確定 '+x.horse.rank+'着'].filter(Boolean).join(' → ');
  const finalOrder=ranks.slice().sort((a,b)=>a.rank-b.rank).map(row=>row.n);
  const fieldChanged=[middle,bend,late].filter(Boolean).some(order=>order.some((id,i)=>id!==finalOrder[i]));
  return {...x,kind,data,fieldChanged};
 }
 const tags=Object.freeze({review_hana:'photo',review_atama:'photo',review_kubi:'photo',review_late:'late',review_held:'held',review_rose:'rose',review_front:'front',review_none:'none'});
 function tonePlanner(bank,storage,random=Math.random){
  const stateKey='vrc.recap.variety.1';let count=0,seen={},used=[];
  try{
   const x=JSON.parse(storage?.getItem(stateKey)||storage?.getItem('vrc.recap.tone.1')||'null');
   if(x){
    count=Number.isInteger(x.count)?Math.min(4,Math.max(0,x.count)):0;
    used=Array.isArray(x.used)?x.used.filter(item=>typeof item==='string').slice(-32):[];
    seen=Object.create(null);
    for(const [slot,keys] of Object.entries(x.seen||{}))if(Array.isArray(keys))seen[slot]=keys.filter(item=>typeof item==='string').slice(-32);
    for(const [group,id] of Object.entries(x.last||{}))if(typeof id==='string')seen['q:'+group]=[id];
   }
  }catch{}
  const touched=new WeakSet(),executed=new WeakMap();
  function save(){try{storage?.setItem(stateKey,JSON.stringify({count,seen,used}));}catch{}}
  function pick(items,slot){
   if(!items?.length)return null;
   const recent=Object.hasOwn(seen,slot)?seen[slot]:[];
   const fresh=items.filter(x=>!recent.includes(x.key));
   if(fresh.length)return fresh[Math.floor(random()*fresh.length)];
   const least=recent.find(k=>items.some(x=>x.key===k));
   return items.find(x=>x.key===least)||items[0];
  }
  function remember(slot,item){
   if(!item)return;
   const recent=Object.hasOwn(seen,slot)?seen[slot]:[];
   seen[slot]=[...recent.filter(k=>k!==item.key),item.key].slice(-32);
   save();
  }
  const questionSlot=result=>'q:'+(tags[result.key]||'none');
  const answerSlot=result=>'a:'+result.key;
  const askFor=result=>pick(bank.questions?.[tags[result.key]||'none'],questionSlot(result));
  const answerFor=result=>pick(bank.answers?.[result.key],answerSlot(result));
  const markAsk=(result,item)=>remember(questionSlot(result),item);
  const markAnswer=(result,item)=>remember(answerSlot(result),item);
  function planAside(report,result){
   const group=tags[result.key]||'none';
   if(executed.has(report)||touched.has(report)||count<4)return null;
   const eligible=(bank.asides||[]).filter(x=>group==='none'?x.only?.includes('none'):!x.only||x.only.includes(group));
   let pool=eligible.filter(x=>!used.includes(x.key));
   if(!pool.length){
    const oldest=used.find(key=>key!==used.at(-1)&&eligible.some(x=>x.key===key));
    pool=eligible.filter(x=>x.key===oldest);
   }
   if(!pool.length)return null;
   return pool[Math.floor(random()*pool.length)];
  }
  function markFact(report,aside){
   if(touched.has(report))return;
   if(!aside)count=Math.min(4,count+1);
   touched.add(report);save();
  }
  function markAside(report,item){
   if(!item||executed.has(report))return false;
   used=used.filter(key=>key!==item.key);used.push(item.key);executed.set(report,item.key);count=0;save();return true;
  }
  return {askFor,markAsk,answerFor,markAnswer,planAside,markFact,markAside,pick,remember};
 }
 function install(root,doc){
  const singleRoot=new URL('./',doc.currentScript.src);
  const assetRoot=new URL('../vrc-wrap-audio/',singleRoot);
  const host=doc.getElementById('result'), create=(tag)=>doc.createElement(tag);
  const labels=root.VRCRecapText||{};
  if(!host||!Object.hasOwn(labels,'review_none'))return;
  let report=null,deck,button,status,details,job=null;
  const otherBank=root.VRCRecapOthers1||{};
  let saved=null;try{saved=root.sessionStorage;}catch{}
  const voices=tonePlanner(root.VRCRecapVariety||{},saved);
  const toneUrl=x=>new URL((x.source==='tone'?'../recap-tone/clips/':x.source==='wrap'?'../vrc-wrap-audio/':'clips/')+x.key+'.mp3',singleRoot).href;
  const volume=()=>Math.min(1,Math.max(0,Number(voicePrefs.volume)||0));
  const allowed=()=>soundEnabled&&voicePrefs.enabled&&volume()>0&&doc.getElementById('vrc180-voice-enabled')?.checked!==false;
  const upstreamBusy=()=>Boolean(root.vrcRaceMetan?.busy?.()||root.vrcMetanRace?.busy?.()||voiceEngine?.speaking||voiceEngine?.pending||
   root.vrc181KanaReaction?.busy?.()||(root.vrc227Payout?.pendingFor?.(report)||root.vrc227Payout?.audible245?.()));
  const current=()=>finished&&!running&&!preActive106&&lastRaceReport===report&&deck?.isConnected&&deck.getClientRects().length&&!doc.hidden&&!doc.querySelector('dialog[open]');
  const url=k=>new URL(k+'.mp3',assetRoot).href;
  function nameAudio(h){
   const names=root.VRCPaddockIdCatalog?.names||{}, clips=root.VRCPaddockIdCatalog?.clips;
   const key=Object.hasOwn(names,h.name)?names[h.name]:null;
   return key&&Array.isArray(clips)&&clips.includes(key)?new URL('../paddock-id/clips/'+key+'.mp3',assetRoot).href:url('n'+h.n);
  }
  function end(message=''){
   const old=job;job=null;
   if(old){const a=old.audio;clearTimeout(old.timer);if(a){a.onended=null;a.onerror=null;a.onplaying=null;a.pause();a.removeAttribute('src');a.load();}}
   if(old?.trigger){old.trigger.setAttribute('aria-pressed','false');old.trigger.textContent=old.label;}
   if(button){button.setAttribute('aria-pressed','false');if(!old||old.trigger===button)button.textContent='振り返りを聴く';status.textContent=message;}
  }
  function run(compose,trigger=button,transcript=details,label='振り返りを聴く'){
   if(job){const was=job.trigger;end();if(was===trigger)return;}
   if(!current())return;
   if(!allowed()){transcript.open=true;status.textContent='音声がオフのため、字幕を表示します。';return;}
   const task=job={audio:null,timer:0,trigger,label};
   const until=performance.now()+24000;
   let files=null,a=null;
   trigger.setAttribute('aria-pressed','true');
   function begin(){
    if(job!==task)return;
    if(!current()){end();return;}
    if(!allowed()){end('音声がオフのため、字幕を表示します。');transcript.open=true;return;}
    const at=root.vrcRaceMetan?.completedAt?.(report);
    const since=Number.isFinite(at)?performance.now()-at:Infinity;
    const wait=upstreamBusy()?120:Math.max(0,450-since);
    if(wait){
     if(performance.now()>until){end('音声の待機を解除しました。もう一度押して再生できます。');return;}
     trigger.textContent='振り返りの再生待ちを取り消す';
     status.textContent='実況・配当の音声のあとに再生します。';
     task.timer=setTimeout(begin,Math.ceil(wait));return;
    }
    a=task.audio=new Audio();a.preload='none';a.defaultPlaybackRate=1;
    trigger.textContent='振り返りを止める';status.textContent='';
    files=compose(since<12000);
    next(0);
   }
   function next(i){
    if(job!==task)return;
    clearTimeout(task.timer);
    if(i>=files.length||!current()||!allowed()){end();return;}
    if(upstreamBusy()){end('ほかの音声が始まったため、振り返りを止めました。');return;}
    const fail=()=>{if(job===task){end('音声を読み込めなかったため、字幕を表示します。');transcript.open=true;}};
    const clip=typeof files[i]==='string'?{url:files[i]}:files[i];
    a.volume=volume();a.onended=()=>{if(job===task)next(i+1);};a.onerror=fail;
    a.onplaying=()=>{if(job===task){a.onplaying=null;clip.played?.();}};
    a.src=clip.url;a.playbackRate=1;task.timer=setTimeout(fail,18000);
    try{a.play().catch(fail);}catch(_){fail();}
   }
   begin();
  }
  function refresh(){
   if(job&&(!current()||!allowed()))end();
   if(!finished||running||!lastRaceReport){if(deck?.isConnected)deck.remove();return;}
   if(report===lastRaceReport&&deck?.isConnected)return;
   const result=review(lastRaceReport,highlights143);
   if(!result||!Object.hasOwn(labels,result.key)){end();if(deck?.isConnected)deck.remove();return;}
   const {win,key,data}=result;
   end();if(deck?.isConnected)deck.remove();report=lastRaceReport;deck=create('section');deck.id='vrc-post-wrap';deck.dataset.resultKind=key;
   deck.style.cssText='border:1px solid #6683a3;border-radius:8px;padding:10px;margin:8px 0;display:grid;gap:6px';
   const header=create('strong');header.textContent='めたんとかなのレース振り返り';
   button=create('button');button.type='button';
   status=create('small');status.setAttribute('role','status');
   details=create('details');const sub=create('summary');sub.textContent='字幕を表示';details.append(sub);
   const credit=create('small');credit.textContent='VOICEVOX:四国めたん／VOICEVOX:東北ずん子';
   const finalized=report;
   let firstDisplay={question:voices.askFor(result),answer:voices.answerFor(result)},joined=false;
   const names=root.VRCPaddockIdCatalog?.names||{}, clips=root.VRCPaddockIdCatalog?.clips;
   const named=Object.hasOwn(names,win.name)&&Array.isArray(clips)&&clips.includes(names[win.name]);
   const winner=create('p');winner.textContent='四国めたん：着順が確定しました。一着は、'+(named?win.name:win.n+'番')+'です。';
   const qText=create('p'), aText=create('p'), stats=create('p');stats.textContent=data;
   function fill(question,answer){
    qText.textContent='四国めたん：'+(question?.line||'かなさん、振り返ってどうでしたか？');
    aText.textContent='かな：'+(answer?.line||labels[key]);
   }
   fill(firstDisplay.question,firstDisplay.answer);details.append(winner,qText,aText,stats);
   button.onclick=()=>run(recent=>{
    const {question,answer}=firstDisplay||{question:voices.askFor(result),answer:voices.answerFor(result)};
    firstDisplay=null;fill(question,answer);
    const aside=voices.planAside(finalized,result);
    const a=answer||{key,source:'wrap'};
    const join=Boolean(recent&&!joined&&question);
    if(join)joined=true;
    winner.hidden=join;
    return [...(join?[]:[url('call'),nameAudio(win)]),
     ...(question?[...(join?[]:[new URL('../race-paced/clips/end.mp3',singleRoot).href]),{url:toneUrl(question),played:()=>voices.markAsk(result,question)}]:[url('ask')]),
     {url:toneUrl(a),played:()=>{voices.markAnswer(result,a);voices.markFact(finalized,aside);}},
     ...(aside?[{url:toneUrl(aside),played:()=>{
      if(!voices.markAside(finalized,aside))return;
      const p=create('p');p.className='vrc-recap-aside';p.textContent='かな：'+aside.line;details.append(p);
     }}]:[])
    ];
   });
   deck.append(header,button,status,details);
   const extra=otherReview(finalized,highlights143);
   if(extra&&otherBank.m_lead?.length&&otherBank['m_'+extra.kind]?.length&&otherBank['k_'+extra.kind]?.length){
    const other=create('button'),subtitles=create('details'),subTitle=create('summary'),introText=create('p'),questionText=create('p'),answerText=create('p'),numbers=create('p');
    const title='ほかの馬の振り返りを聴く';
    other.type='button';other.textContent=title;other.id='vrc-recap-other1';other.dataset.otherKind=extra.kind;other.setAttribute('aria-pressed','false');
    subTitle.textContent='ほかの馬の振り返りの字幕';
    subtitles.id='vrc-recap-other-text1';
    other.setAttribute('aria-controls',subtitles.id);
    const {horse,kind}=extra, clipNames=root.VRCPaddockIdCatalog?.names||{}, clipSet=root.VRCPaddockIdCatalog?.clips||[];
    const spokenName=Object.hasOwn(clipNames,horse.name)&&clipSet.includes(clipNames[horse.name])?horse.name:horse.n+'番';
    const choose=()=>({
     lead:voices.pick(otherBank.m_lead,'other:intro'),
     question:voices.pick(otherBank['m_'+kind],'other:m:'+kind),
     answer:voices.pick(otherBank['k_'+kind].filter(item=>item.key!=='k_hold-06'||extra.fieldChanged),'other:k:'+kind)
    });
    const format=x=>{
     introText.textContent='四国めたん：'+x.lead.line+' '+spokenName+'。';
     questionText.textContent='四国めたん：'+x.question.line;
     answerText.textContent='かな：'+x.answer.line;
    };
    let preview=choose();
    format(preview);numbers.textContent=horse.n+'番 '+horse.name+' ｜ '+extra.data;
    subtitles.append(subTitle,introText,questionText,answerText,numbers);
    const mp3=(item,slot)=>({url:new URL('../recap-others/clips/'+item.key+'.mp3',singleRoot).href,played:()=>voices.remember(slot,item)});
    other.onclick=()=>run(()=>{
     const x=preview||choose();preview=null;format(x);
     return [mp3(x.lead,'other:intro'),nameAudio(horse),mp3(x.question,'other:m:'+kind),mp3(x.answer,'other:k:'+kind)];
    },other,subtitles,title);
    deck.append(other,subtitles);
   }
   deck.append(credit);end();host.prepend(deck);
  }
  const stop=()=>{if(job)end();};
  doc.addEventListener('click',e=>{if(!deck?.contains(e.target))stop();},true);
  doc.addEventListener('keydown',e=>{if(e.key==='Escape')stop();});
  doc.addEventListener('visibilitychange',()=>{if(doc.hidden)stop();});root.addEventListener('pagehide',stop);
  for(const id of ['soundToggle','voiceEnabled','voiceVolume','vrc180-voice-enabled']){
   const e=doc.getElementById(id);if(!e)continue;
   for(const t of ['click','change','input'])e.addEventListener(t,()=>{if(!allowed())stop();else if(job?.audio)job.audio.volume=volume();});
  }
  root.vrcPostWrap=Object.freeze({busy:()=>Boolean(job),playing:()=>Boolean(job?.audio),stop});
  new MutationObserver(refresh).observe(host,{childList:true});
  refresh();
 }
 return {review,otherReview,tonePlanner,install};
});
