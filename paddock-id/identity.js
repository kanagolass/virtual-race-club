(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.VRCPaddockIdentity=api;
})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const validWeight=n=>Number.isSafeInteger(n)&&n>0&&n<1000;
 const signed=n=>n===0?'前走と同じ':('前走比'+(n>0?'+':'−')+Math.abs(n)+'kg');
 function completedPrevious(h,archive,meet){
  if(typeof h?.name!=='string'||!h.name||!Number.isSafeInteger(meet?.year)||!Number.isSafeInteger(meet?.index))return null;
  const rows=[];
  for(const r of archive||[]){
   if(!r||r.prior296||r.priorDate298!=null||!Array.isArray(r.runners)||!Number.isSafeInteger(r.year156)||r.year156<1||!Number.isSafeInteger(r.week301)||r.week301<0||r.year156>meet.year||(r.year156===meet.year&&r.week301>=meet.index))continue;
   const rr=r.runners.filter(x=>x?.name===h.name&&Number.isSafeInteger(x.rank)&&x.rank>0&&x.rank<=r.runners.length);
   if(rr.length!==1)continue;
   rows.push({year:r.year156,week:r.week301,runner:rr[0]});
  }
  rows.sort((a,b)=>b.year-a.year||b.week-a.week);
  const a=rows[0];if(!a||!validWeight(a.runner.weight302))return null;
  if(rows.some(r=>r.year===a.year&&r.week===a.week&&r.runner.weight302!==a.runner.weight302))return null;
  return a.runner.weight302;
 }
 function make(catalog,script){
  const names=catalog?.names||{}, clips=new Set(catalog?.clips||[]);
  const audio=key=>clips.has(key)?new URL('clips/'+key+'.mp3',script).href:'';
  function number(w){
   if(!validWeight(w))return [];
   if(w<100)return ['wt'+w];
   const part=Math.trunc(w/100)*100, rem=w-part;
   return rem?['w'+part,'wt'+rem]:['wf'+part];
  }
  const can=arr=>arr.length>0&&arr.every(k=>clips.has(k));
  function plan(h,archive,season){
   const name=typeof h?.name==='string'?h.name:'';
   const nameKey=Object.hasOwn(names,name)?names[name]:null;
   const namesAudio=nameKey&&clips.has(nameKey)?[nameKey]:[];
   const current=validWeight(h?.weight)?h.weight:null, prev=completedPrevious(h,archive,season);
   const change=current!==null&&prev!==null?current-prev:null;
   const currentText=current===null?null:'馬体重 '+current+'kg';
   const changeText=change===null?null:signed(change);
   const weightKeys=current===null?[]:clips.has('wfull'+current)?['wfull'+current]:['wstart',...number(current)];
   const wholeDiff='dfull'+(change>0?'p':'m')+Math.abs(change);
   const diffKeys=change===null?[]:change===0?['wsame']:clips.has(wholeDiff)?[wholeDiff]:['wprev',...number(Math.abs(change)),change>0?'wplus':'wminus'];
   const weightAudio=can(weightKeys)?weightKeys:[];
   const changeAudio=can(diffKeys)?diffKeys:[];
   const textOnly=[name&&!namesAudio.length?'馬名':null,currentText&&!weightAudio.length?'馬体重':null,changeText&&!changeAudio.length?'前走比':null].filter(Boolean);
   const numberKey='bn'+h?.n;const numberAudio=Number.isSafeInteger(h?.n)&&h.n>=1&&h.n<=18?audio(numberKey):'';
   return {numberAudio,nameAudio:namesAudio.map(audio),weightAudio:weightAudio.map(audio),changeAudio:changeAudio.map(audio),currentText,changeText,textOnly};
  }
  return Object.freeze({plan});
 }
 return Object.freeze({make,completedPrevious});
});
