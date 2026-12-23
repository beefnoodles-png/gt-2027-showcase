'use strict';
(()=>{
const zh=root.lang==='zh-Hant',t=(en,tw)=>zh?tw:en;
const titles=zh?['朱紅燙金','銀底黑印','黑底金墨']:['Vermilion Gold','Silver Black','Black Gold'];
const choices=[...document.querySelectorAll('.choices button')],surface=$('surface');
const canvas=surface.querySelector('canvas'),ctx=canvas.getContext('2d');
const meter=document.querySelector('.meter'),reading=$('needle').querySelector('span');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let track=['rotate','explode'].includes(params.get('mode'))?params.get('mode'):'showcase';
let mode=track==='explode'?'explode':'rotate',playing=params.get('autoplay')!=='0'&&!reduced.matches;
let visible=false,ready=false,elapsed=0,last=0,frame=0,transition=null,drag=null,request=0;
const period=()=>track==='showcase'?14:track==='rotate'?9:10;
const text=(id,value)=>$(id).textContent=value;
const label=(el,name)=>el.setAttribute('aria-label',name);
text('series',t('Photo Card Spring Couplet','卡磚春聯'));
document.title='GT-2027 — '+$('series').textContent+' · Spring Works';
$('launch').querySelector('span').textContent=t('Open simulator','開啟模擬器');
$('rotate').querySelector('span').textContent=t('Rotate','旋轉');
$('explode').querySelector('span').textContent=t('Explode','分解');
label($('modes'),t('Interaction mode','操作模式'));
label($('front'),t('Reset view','重設視角'));
label(document.querySelector('.choices'),t('Select design','選擇款式'));
text('retry',t('Try again','重試'));
$('ticks').innerHTML='<i></i>'.repeat(21);
const ease=v=>(1-Math.cos(Math.PI*clamp(v,0,1)))/2;
const front=[0,0,0],split=[48,22,100];
const current=()=>[ui.yaw,ui.pitch,s.explode];
function pose([y,p,e]){ui.yaw=y;ui.pitch=p;s.explode=e}
function mix(a,b,u){return a.map((n,i)=>n+(b[i]-n)*u)}
function sample(time){
 if(track==='rotate')return [18*Math.sin(time*2*PI/9),6*Math.sin(time*4*PI/9),0];
 if(track==='explode')return [48+9*Math.sin(time*PI/5),22,100*(1-ease((time-1)/3)+ease((time-6)/3))];
 const stops=[[0,front],[1.8,[-17,5,0]],[5,[45,19,0]],[8,[50,21,100]],[10,[61,14,100]],[12.7,[30,10,0]],[14,front]];
 const i=stops.findIndex(([when])=>when>time);
 if(i<1)return front;
 const [start,a]=stops[i-1],[end,b]=stops[i];
 return mix(a,b,ease((time-start)/(end-start)))
}
function controls(){
 const e=mode==='explode';
 for(const key of ['rotate','explode'])$(key).setAttribute('aria-pressed',key===mode);
 $('play').classList.toggle('paused',!playing);
 label($('play'),playing?t('Pause motion','暫停播放'):t('Play motion','自動播放'));
 text('hint',e?t('Drag up or down','上下拖曳分解'):t('Drag to rotate','拖曳旋轉'));
 label(surface,e?t('Separation','分解程度'):t('Rotation','旋轉角度'));
 surface.setAttribute('aria-orientation',e?'vertical':'horizontal');
 surface.setAttribute('aria-valuemin',e?0:-180);surface.setAttribute('aria-valuemax',e?100:180);
 meter.hidden=!e;
}
function paint(){
 const w=surface.clientWidth,h=surface.clientHeight;
 if(!w||!h)return;
 const scale=Math.min(devicePixelRatio||1,2,Math.sqrt(2300000/(w*h)));
 if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  surface.style.setProperty('--grip',Math.min(w*.89,h*.96)+'px')
 }
 const grip=$('gripZone');
 const spread=s.explode/100;
 grip.style.height=Math.min(h*.94,w*(.98-.23*spread))+'px';
 grip.style.width=Math.min(w*.9,h*(.96+.8*spread))+'px';
 draw(ctx,w,h,scale);
 const e=mode==='explode',value=Math.round(e?s.explode:ui.yaw);
 surface.setAttribute('aria-valuenow',value);
 surface.setAttribute('aria-valuetext',value+(e?'%':'°'));
 if(e){$('needle').style.top=(100-s.explode)+'%';reading.textContent=value+'%'}
}
const active=()=>visible&&!document.hidden&&ready;
function queue(){if(!frame&&active())frame=requestAnimationFrame(tick)}
function tick(now){
 frame=0;if(!active())return;
 const dt=last?Math.min(.25,(now-last)/1000):0;
 if(last&&dt<.029&&(playing||transition)){queue();return}
 last=now;
 if(transition){
  transition.age+=dt;
  pose(mix(transition.from,transition.to,ease(transition.age/.74)));
  if(transition.age>=.74){pose(transition.to);transition=null}
 }else if(playing){
  elapsed=(elapsed+dt)%period();pose(sample(elapsed));
  if(track==='showcase'){
   const next=elapsed>=5&&elapsed<12.7?'explode':'rotate';
   if(next!==mode){mode=next;controls()}
  }
 }
 paint();
 if(playing||transition)queue();else last=0
}
function sync(){
 if(!active()){cancelAnimationFrame(frame);frame=last=0}
 else queue()
}
function pause(){playing=false;transition=null;last=0;controls();queue()}
function go(to){
 const from=current();
 if(reduced.matches||from.every((n,i)=>n===to[i]))pose(to);
 else transition={from,to,age:0};
 last=0;queue()
}
function setMode(next){
 mode=track=next;elapsed=0;pause();go(mode==='explode'?split:front)
}
$('rotate').onclick=()=>setMode('rotate');
$('explode').onclick=()=>setMode('explode');
$('front').onclick=()=>{pause();elapsed=0;if(track==='showcase')mode='rotate';controls();go(mode==='explode'?split:front)};
$('play').onclick=()=>{
 if(playing)return pause();
 playing=true;controls();go(sample(elapsed))
};
function move(dx,dy){
 ui.yaw=((ui.yaw+dx+540)%360)-180;
 if(mode==='explode')s.explode=clamp(s.explode-dy*100/Math.max(100,surface.clientHeight*.52),0,100);
 else ui.pitch=clamp(ui.pitch-dy*.42,-85,85);
 queue()
}
surface.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;
 if(e.pointerType==='touch'&&e.target!==$('gripZone'))return;
 pause();drag={id:e.pointerId,x:e.clientX,y:e.clientY};
 surface.setPointerCapture(e.pointerId);surface.classList.add('held')
};
surface.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return;
 move((e.clientX-drag.x)*.49,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY
};
surface.onlostpointercapture=surface.onpointercancel=()=>{drag=null;surface.classList.remove('held')};
surface.onkeydown=e=>{
 if(e.key===' '){e.preventDefault();$('play').click();return}
 if(e.key==='Home'){e.preventDefault();$('front').click();return}
 const d={ArrowLeft:[-6,0],ArrowRight:[6,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[e.key];
 if(d){e.preventDefault();pause();move(...d)}
};
async function select(i){
 const id=++request;
 $('feedback').hidden=$('retry').hidden=true;
 try{
  await getImage(samples[i]);if(id!==request)return;
  scheme(i);invalidate();ready=true;
  choices.forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
  text('number','0'+(i+1)+' / 03');text('name',titles[i]);sync()
 }catch(err){
  if(id!==request)return;
  text('feedback',t('Could not load card','小卡載入失敗'));
  $('feedback').hidden=$('retry').hidden=false;$('retry').onclick=()=>select(i)
 }
}
choices.forEach((b,i)=>{label(b,titles[i]);b.onclick=()=>select(i)});
new ResizeObserver(queue).observe(surface);
new IntersectionObserver(entries=>{visible=entries.at(-1).isIntersecting;sync()}).observe(surface);
document.addEventListener('visibilitychange',sync);
reduced.addEventListener('change',()=>{if(reduced.matches)pause()});
pose(sample(0));controls();
select(['1','2','3'].includes(params.get('card'))?Number(params.get('card'))-1:0)
})();
