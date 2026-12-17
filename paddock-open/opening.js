(function(root){
 'use strict';
 function make(data,base,state){
  const candidates=Array.isArray(data?.races)?data.races:[];
  const clips=data?.lines||{};
  let previous='';
  const storageKey='vrc.paddock.opening.last.v1';
  try { previous=state?.getItem(storageKey)||''; }catch{}
  function normalize(t){return typeof t==='string'?t.trim():'';}
  function plan({year,index,event,course,surface,distance,horses}={}){
   if(!Number.isSafeInteger(year)||year<1||!Number.isSafeInteger(index)||index<0||!event||!Array.isArray(horses)||!horses.length)return null;
   const key=year+'/'+index;
   if(key===previous)return null;
   const name=normalize(event.name);
   const actualCourse=normalize(course);
   const actualSurface=normalize(surface);
   const hasKnownSurface=actualSurface==='芝'||actualSurface==='ダート';
   const actualDistance=Number.isSafeInteger(distance)&&distance>0?distance:null;
   const n=horses.length;
   const title=[actualCourse?actualCourse+'のパドック':null,name||null,hasKnownSurface&&actualDistance?actualSurface+actualDistance+'メートル':hasKnownSurface?actualSurface:actualDistance?actualDistance+'メートル':null,n+'頭立て'].filter(Boolean).join(' ／ ');
   const candidate=candidates.find(r=>r.name===name&&r.c===actualCourse&&r.t===actualSurface&&r.d===actualDistance);
   const field='po-field-'+String(n).padStart(2,'0');
   const lines=[];
   const mark=()=>{previous=key;try{state?.setItem(storageKey,key);}catch{}};
   function clip(k,line,onStart){return {url:new URL('clips/'+k+'.mp3',base).href,text:line,role:'announcer',mark:onStart};}
   if(candidate&&clips[candidate.clip]) {
    lines.push(clip(candidate.clip,clips[candidate.clip],mark));
    if(clips[field])lines.push(clip(field,clips[field],()=>{}));
   }
   return {key,title,lines,mark,textOnly:!lines.length?'開幕の案内は画面表示のみです。':!clips[field]?'頭数は画面表示のみです。':''};
  }
  return {plan};
 }
 const api={make};
 if(typeof module==='object')module.exports=api;
 if(root)root.VRCPaddockOpening=api;
})(typeof window==='object'?window:null);
