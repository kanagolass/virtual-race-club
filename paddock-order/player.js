(()=>{
 'use strict';
 const root=new URL('../paddock-visual/',document.currentScript.src);
 const colors={
  '鹿毛':['bay','#865033',0,''], '栗毛':['bay','#ad6541',1,'brightness(1.16) saturate(1.12)'],
  '芦毛':['arabian','#93989e',3,'grayscale(1) sepia(.14) hue-rotate(162deg) contrast(.94) brightness(.73)'], '黒鹿毛':['friesian','#614536',2,'grayscale(1) sepia(.74) saturate(1.6) brightness(1.42)'],
  '青鹿毛':['friesian','#485360',2,'grayscale(1) sepia(.38) saturate(1.32) hue-rotate(170deg) brightness(1.17)'], '青毛':['friesian','#252629',2,'grayscale(1) contrast(1.12) brightness(.82)'],
  '白毛':['arabian','#f0eee8',3,'grayscale(.68) contrast(.92) brightness(1.10)'], '栃栗毛':['bay','#70412e',0,'brightness(.84)'],
  '毛色未設定':['friesian','#4d4d50',2,'grayscale(1) brightness(1.14)']
 };
 const fallback='毛色未設定';
 function coat(h){const value=h?.name ? horseProfile136(h.name)?.coat : undefined;return Object.hasOwn(colors,value)?value:fallback;}
 function paint(h){return colors[coat(h)];}
 function hex(n){return paint(horses.find(h=>h.n===n))[1];}
 function rgb(n){return hex(n).slice(1).match(/../g).map(v=>parseInt(v,16)/255);}
 function sprite(n){return paint(horses.find(h=>h.n===n))[2];}
 window.vrcPaddockPaint=Object.freeze({hex,rgb,sprite});
 const track=document.getElementById('track'); if(!track)return;
 const credit=document.createElement('small');credit.id='pv-credit';credit.append('パドック歩行素材：');
 const creator=document.createElement('a');creator.href='https://vinish.dev/free-2d-game-assets/horses';creator.textContent='Vinish.Dev';creator.target='_blank';creator.rel='noopener';credit.append(creator,'（');
 const lic=document.createElement('a');lic.href='https://creativecommons.org/licenses/by/4.0/';lic.textContent='CC BY 4.0';lic.target='_blank';lic.rel='noopener';credit.append(lic,'・切り出し／縮小／色調整）');
 const credits=[...document.querySelectorAll('summary')].find(e=>e.textContent.includes('音源クレジット'));if(credits){credits.parentElement.append(credit);}else{credit.hidden=true;track.after(credit);}
 const cv=document.createElement('canvas');cv.className='pv-track';cv.dataset.paddockOrder='front-to-back';cv.dataset.direction='left';cv.hidden=true;cv.setAttribute('role','img');track.append(cv);
 const ctx=cv.getContext('2d'); if(!ctx)return;
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const files={};
 for(const c of ['bay','arabian','friesian']){const im=new Image();im.src=new URL(c+'.webp',root);im.onload=()=>draw(last);files[c]=im;}
 const palette=['','#f5f5f2','#292830','#de353a','#2465d9','#f4d341','#249c54','#ef8437','#eb8cbe'];
 let oldKey='',lastField=null,lastVenue=null,rows=[],last=0,raf=0,previous=-1,scene=null,sceneKey='',origin=null;
 const venueName=()=>String(raceCourse||'').replace(/競馬場$/,'');
 function open(){return !document.hidden&&!running&&!finished&&!preActive106&&!document.body.classList.contains('title-open')&&track.getClientRects().length>0&&horses.length>0;}
 function rect(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
 function oval(g,x,y,w,h,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill();}
 function roof(g,x,y,w,h,c){g.fillStyle=c;g.beginPath();g.moveTo(x-w*.08,y);g.quadraticCurveTo(x+w*.27,y-h*.18,x+w*.50,y-h);g.quadraticCurveTo(x+w*.72,y-h*.18,x+w*1.08,y);g.quadraticCurveTo(x+w*.5,y+h*.10,x-w*.08,y);g.fill();}
 function build(w,h,venue){
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.scale(w/900,h/330);
  const sky=g.createLinearGradient(0,0,0,185);sky.addColorStop(0,'#527b91');sky.addColorStop(1,'#e2efeb');rect(g,0,0,900,330,sky);
  oval(g,685,25,90,15,'#ffffff52');oval(g,787,36,81,9,'#ffffff35');oval(g,120,46,104,10,'#ffffff33');
  for(let i=0;i<26;i++)oval(g,19+i*36,137+(i%5)*2,33,20+((i*9)%34),['#486e5b','#698465','#587661'][i%3]);
  if(venue==='京都'){
   for(let j=0;j<3;j++){let x=398+j*137,y=100+(j%2)*7,k=121;rect(g,x,y,k,47,'#c9b992');for(let i=0;i<7;i++)rect(g,x+9+i*17,y+12,9,35,'#5c594d');roof(g,x,y+9,k,31,'#35484c');roof(g,x+15,y+36,k-30,13,'#486562');}
   for(let i=0;i<11;i++)oval(g,7+31*i,144+(i%3)*7,33,22,['#537957','#749462','#5a7652'][i%3]);
  }else if(venue==='阪神'){
   rect(g,0,83,900,64,'#9c674f');rect(g,0,79,900,6,'#67473d');
   for(let j=0;j<7;j++){g.strokeStyle='#c890715f';g.beginPath();g.moveTo(0,85+j*8);g.lineTo(900,85+j*8);g.stroke();}
   for(let i=0;i<12;i++){let x=18+i*76;oval(g,x+20,108,23,21,'#cca788');rect(g,x-3,108,46,35,'#cca788');oval(g,x+20,110,18,17,'#435254');rect(g,x+2,110,36,34,'#435254');}
  }else if(venue==='東京'){
   rect(g,128,56,660,87,'#d1d9ce');rect(g,102,47,742,10,'#536b76');rect(g,108,51,733,5,'#9baeae');
   for(let j=0;j<3;j++)for(let i=0;i<22;i++){const x=135+i*29,y=63+j*23;rect(g,x,y,26,18,((i+j)%3)?'#63828d':'#769aa5');rect(g,x,y,24,3,'#abc2c280');}
  }else{rect(g,122,94,656,50,'#b1b5a4');rect(g,107,86,686,10,'#596c60');for(let i=0;i<30;i++)rect(g,130+i*21,102,17,12,i%2?'#607c78':'#6f8a86');}
  rect(g,0,144,900,186,'#547548');rect(g,0,156,900,11,'#587d4b');
  for(let i=0;i<154;i++){let x=(i*83)%900,y=144+(i*2)%29;rect(g,x,y,3,4,['#e3c797','#7d9486','#bdbda9','#3d697a','#945b55'][i%5]);}
  const track=g.createLinearGradient(0,173,0,302);track.addColorStop(0,'#bd986d');track.addColorStop(.66,'#d0ae81');track.addColorStop(1,'#9a7b5d');rect(g,0,171,900,124,track);
  for(let i=0;i<460;i++){let x=(i*149)%900,y=176+(i*193)%111;rect(g,x,y,2+(i%5),1,i%2?'#fbe2b130':'#503c292b');}
  for(let y of [167,177])rect(g,0,y,900,3,'#f3ead0');
  for(let i=0;i<30;i++)rect(g,i*33,166,3,17,'#e0dbbf');
  rect(g,0,295,900,35,'#526e45');rect(g,0,295,900,4,'#83966c');
  return c;
 }
 function draw(ms){
  last=ms;if(cv.hidden||!rows.length)return;
  const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
  const d=Math.min(devicePixelRatio||1,1.75),ww=Math.round(w*d),hh=Math.round(h*d);
  if(cv.width!==ww||cv.height!==hh){cv.width=ww;cv.height=hh;}
  ctx.setTransform(d,0,0,d,0,0);
  const venue=venueName(),key=ww+':'+hh+':'+venue;
  if(key!==sceneKey){scene=build(ww,hh,venue);sceneKey=key;}
  ctx.drawImage(scene,0,0,w,h);
  const width=Math.min(w*.40,h*.51,165),height=width*.78125, spacing=Math.max(108,width*1.30),visible=Math.max(1,Math.ceil(w/spacing));
  if(origin===null)origin=ms;
  const baseX=Math.min(16,spacing-width-3);
  const age=motion.matches?0:Math.max(0,ms-origin);
  const slide=age*.043, step=Math.floor(slide/spacing), phase=slide%spacing;
  for(let i=-1;i<visible+1;i++){
   // March right to left, with the lowest number at the head of the parade.
   const x=baseX+i*spacing-phase;
   const n=rows[((i+step)%rows.length+rows.length)%rows.length],base=h*.867;
   const gait=motion.matches?0:Math.floor(age/105+n.n*3)%8;
   oval(ctx,x+width*.5,base-1,width*.34,Math.max(2,height*.046),'#47382964');
   const im=files[n.style[0]];
   if(im?.complete&&im.naturalWidth){
    ctx.save();ctx.translate(x+width,0);ctx.scale(-1,1);
    ctx.filter=n.style[3]||'none';ctx.drawImage(im,gait*160,0,160,125,0,base-height,width,height);ctx.restore();
   }else{
    oval(ctx,x+width*.49,base-height*.53,width*.27,height*.23,n.style[1]);
    oval(ctx,x+width*.26,base-height*.75,width*.13,height*.12,n.style[1]);
   }
   const badgeX=x+width*.53,badgeY=base-height*.59,size=Math.max(16,Math.min(27,width*.22));
   rect(ctx,badgeX-size/2-1,badgeY-size/2-1,size+2,size+2,'#242126');
   rect(ctx,badgeX-size/2,badgeY-size/2,size,size,palette[n.frame]||palette[1]);
   ctx.fillStyle=[1,5,7,8].includes(n.frame)?'#171415':'#fff';
   ctx.font='900 '+Math.round(size*.73)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(n.n,badgeX,badgeY);
  }
  const label=(venue?venue+'競馬場　':'')+'パドック';
  ctx.textAlign='left';ctx.font='bold 13px system-ui';const len=ctx.measureText(label).width;
  rect(ctx,10,9,len+18,25,'#11293de9');rect(ctx,10,33,len+18,1,'#efd184');ctx.fillStyle='#fff1c5';ctx.fillText(label,19,22);
 }
 function animate(t){if(!open()||motion.matches){raf=0;sync();return;}if(previous<0||t-previous>38){previous=t;draw(t);}raf=requestAnimationFrame(animate);}
 function sync(){
  const ok=open();if(cv.hidden===ok){cv.hidden=!ok;track.classList.toggle('pv-active',ok);}
  if(!ok){if(raf)cancelAnimationFrame(raf);raf=0;lastField=null;return;}
  if(horses===lastField&&venueName()===lastVenue&&(!motion.matches||raf===0))return;
  lastField=horses;lastVenue=venueName();
  const key=JSON.stringify([venueName(),...horses.map(h=>[h.n,h.name,coat(h),frame(h.n)])]);
  if(key!==oldKey){oldKey=key;origin=null;rows=[...horses].sort((a,b)=>a.n-b.n).map(h=>({n:h.n,style:paint(h),frame:frame(h.n)}));cv.setAttribute('aria-label',(venueName()?venueName()+'競馬場の':'')+'パドック（イメージ）、'+rows.length+'頭');draw(motion.matches?0:performance.now());}
  if(motion.matches){if(raf)cancelAnimationFrame(raf);raf=0;draw(0);}else if(!raf){previous=-1;raf=requestAnimationFrame(animate);}
 }
 window.vrcPaddockPreview=Object.freeze({sync});
 window.addEventListener('resize',()=>{sync();if(motion.matches)draw(0);});
 document.addEventListener('visibilitychange',sync);motion.addEventListener?.('change',()=>{lastField=null;sync();});
 const newRaceBase=newRace;newRace=function(){const ret=newRaceBase.apply(this,arguments);lastField=null;sync();return ret;};
 const startBase=run;run=function(){const ret=startBase.apply(this,arguments);sync();return ret;};
 const preBase=preRace106;preRace106=function(){const ret=preBase.apply(this,arguments);sync();return ret;};
 new ResizeObserver(sync).observe(track);
 setTimeout(sync,0);
})();
