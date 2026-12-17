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
 function install(root,doc){
  const assetRoot=new URL('vrc-wrap-audio/',doc.currentScript.src);
  const host=doc.getElementById('result'), create=(tag)=>doc.createElement(tag);
  const labels=root.VRCRecapText||{};
  if(!host||!Object.hasOwn(labels,'review_none'))return;
  let report=null,deck,button,status,details,job=null;
  const volume=()=>Math.min(1,Math.max(0,Number(voicePrefs.volume)||0));
  const allowed=()=>soundEnabled&&voicePrefs.enabled&&volume()>0&&doc.getElementById('vrc180-voice-enabled')?.checked!==false;
  const upstreamBusy=()=>Boolean(root.vrcRaceMetan?.busy?.()||root.vrcMetanRace?.busy?.()||voiceEngine?.speaking||voiceEngine?.pending||
   root.vrc181KanaReaction?.busy?.()||root.vrc227Payout?.audible245?.());
  const current=()=>finished&&!running&&!preActive106&&lastRaceReport===report&&deck?.isConnected&&deck.getClientRects().length&&!doc.hidden&&!doc.querySelector('dialog[open]');
  const url=k=>new URL(k+'.mp3',assetRoot).href;
  function nameAudio(h){
   const names=root.VRCPaddockIdCatalog?.names||{}, clips=root.VRCPaddockIdCatalog?.clips;
   const key=Object.hasOwn(names,h.name)?names[h.name]:null;
   return key&&Array.isArray(clips)&&clips.includes(key)?new URL('../paddock-id/clips/'+key+'.mp3',assetRoot).href:url('n'+h.n);
  }
  function end(message=''){
   const old=job;job=null;
   if(old){const a=old.audio;clearTimeout(old.timer);a.onended=null;a.onerror=null;a.pause();a.removeAttribute('src');a.load();}
   if(button){button.setAttribute('aria-pressed','false');button.textContent='振り返りを聴く';status.textContent=message;}
  }
  function run(files){
   if(job){end();return;}
   if(!current()||!allowed()){details.open=true;status.textContent='音声がオフのため、字幕を表示します。';return;}
   if(upstreamBusy()){status.textContent='実況や配当の音声が終わってから、もう一度押してください。';return;}
   const a=new Audio();a.preload='none';a.defaultPlaybackRate=1;
   const task=job={audio:a,timer:0};
   button.textContent='振り返りを止める';button.setAttribute('aria-pressed','true');
   function next(i){
    if(job!==task)return;
    clearTimeout(task.timer);
    if(i>=files.length||!current()||!allowed()){end();return;}
    if(upstreamBusy()){end('ほかの音声が始まったため、振り返りを止めました。');return;}
    const fail=()=>{if(job===task){end('音声を読み込めなかったため、字幕を表示します。');details.open=true;}};
    a.volume=volume();a.onended=()=>{if(job===task)next(i+1);};a.onerror=fail;
    a.src=files[i];a.playbackRate=1;task.timer=setTimeout(fail,18000);
    try{a.play().catch(fail);}catch(_){fail();}
   }
   next(0);
  }
  function refresh(){
   if(job&&(!current()||!allowed()))end();
   if(!finished||running||!lastRaceReport)return;
   if(report===lastRaceReport&&deck?.isConnected)return;
   const result=review(lastRaceReport,highlights143);
   if(!result||!Object.hasOwn(labels,result.key))return;
   const {win,key,data}=result;
   end();report=lastRaceReport;deck=create('section');deck.id='vrc-post-wrap';deck.dataset.resultKind=key;
   deck.style.cssText='border:1px solid #6683a3;border-radius:8px;padding:10px;margin:8px 0;display:grid;gap:6px';
   const header=create('strong');header.textContent='めたんとかなのレース振り返り';
   button=create('button');button.type='button';
   status=create('small');status.setAttribute('role','status');
   details=create('details');const sub=create('summary');sub.textContent='字幕を表示';details.append(sub);
   const credit=create('small');credit.textContent='VOICEVOX:四国めたん／VOICEVOX:東北ずん子';
   for(const line of ['四国めたん：着順が確定しました。一着は、'+win.n+'番 '+win.name+'です。かなさん、振り返ってどうでしたか？','かな：'+labels[key],data]){
    const p=create('p');p.textContent=line;details.append(p);
   }
   button.onclick=()=>run([url('call'),nameAudio(win),url('ask'),url(key)]);
   deck.append(header,button,status,details,credit);end();host.prepend(deck);
  }
  const stop=()=>{if(job)end();};
  doc.addEventListener('click',e=>{if(!deck?.contains(e.target))stop();},true);
  doc.addEventListener('keydown',e=>{if(e.key==='Escape')stop();});
  doc.addEventListener('visibilitychange',()=>{if(doc.hidden)stop();});root.addEventListener('pagehide',stop);
  for(const id of ['soundToggle','voiceEnabled','voiceVolume','vrc180-voice-enabled']){
   const e=doc.getElementById(id);if(!e)continue;
   for(const t of ['click','change','input'])e.addEventListener(t,()=>{if(!allowed())stop();else if(job)job.audio.volume=volume();});
  }
  root.vrcPostWrap=Object.freeze({busy:()=>Boolean(job),stop});
  new MutationObserver(refresh).observe(host,{childList:true});
  refresh();
 }
 return {review,install};
});
