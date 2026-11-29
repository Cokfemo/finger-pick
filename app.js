(function(){
'use strict';
var cv=document.getElementById('c'),ctx=cv.getContext('2d');
var hint=document.getElementById('hint'),resultEl=document.getElementById('result');
var W=0,H=0,DPR=1;
function resize(){DPR=Math.min(window.devicePixelRatio||1,3);W=innerWidth;H=innerHeight;cv.width=W*DPR;cv.height=H*DPR;ctx.setTransform(DPR,0,0,DPR,0,0);}
addEventListener('resize',resize);resize();

var COLORS=['#ff595e','#ffca3a','#8ac926','#1982c4','#6a4c93','#ff924c','#4cc9f0','#f72585','#06d6a0','#b5179e'];
var touches={}; // id -> {x,y,color,born,pulse}
var state='idle'; // idle | counting | done
var lastChange=0, COUNT_MS=3000;
var winners=[], doneAt=0, winCount=1, soundOn=true;
var usedColors=[];
var audio=null;

function ac(){
  try{
    if(!audio){audio=new (window.AudioContext||window.webkitAudioContext)();}
    if(audio.state!=='running'&&audio.resume)audio.resume();
  }catch(e){}
  return audio;
}
// iOS Safari يفتح الصوت بس بعد touchend/click، فنفتحه هنا بنغمة صامتة
function unlock(){
  var c=ac();if(!c||unlock.done)return;
  try{var b=c.createBuffer(1,1,22050),s=c.createBufferSource();s.buffer=b;s.connect(c.destination);s.start(0);
    if(c.state==='running')unlock.done=true;}catch(e){}
}
['touchend','pointerup','click'].forEach(function(n){document.addEventListener(n,unlock,true)});
function tone(f,d,v,type,when,f2){
  if(!soundOn)return;var c=ac();if(!c)return;
  try{
    var o=c.createOscillator(),g=c.createGain(),t=c.currentTime+(when||0);
    o.type=type||'sine';o.frequency.setValueAtTime(f,t);
    if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(v||.1,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);
    o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+d+.02);
  }catch(e){}
}
function beep(f,d,v){tone(f,d,v,'triangle');}
// صوت لمس: نقرة خشبية قصيرة، النغمة بتعلى مع عدد الصوابع
function sndTouch(n){tone(380+n*60,.09,.14,'triangle',0,260+n*40);}
// تك كل ثانية في العد التنازلي، النغمة بتعلى كل ثانية
function sndTick(left){var f=left===3?520:left===2?660:820;tone(f,.12,.12,'square',0,f*.92);tone(f*2,.05,.03,'sine');}
// شيم الفوز: ٤ نغمات صاعدة + رنة
function sndWin(){[523.25,659.25,783.99,1046.5].forEach(function(f,i){tone(f,.55,.12,'sine',i*.09);tone(f*2,.4,.03,'sine',i*.09);});tone(1318.5,.8,.08,'sine',.4);}
// صوت خروج للي اتشالوا
function sndOut(){tone(300,.25,.08,'sine',0,120);}
function buzz(p){try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}}
function pickColor(){
  for(var i=0;i<COLORS.length;i++){if(usedColors.indexOf(COLORS[i])<0){usedColors.push(COLORS[i]);return COLORS[i];}}
  return COLORS[Math.floor(Math.random()*COLORS.length)];
}
function count(){return Object.keys(touches).length;}
function changed(){
  lastChange=performance.now();
  if(state==='done')return;
  state=count()>=2?'counting':'idle';
  hint.classList.toggle('hide',count()>0||state==='done');
}
function reset(){
  state='idle';winners=[];resultEl.hidden=true;
  hint.classList.toggle('hide',count()>0);
}
function pointer(e){
  var r=cv.getBoundingClientRect();
  return {x:e.clientX-r.left,y:e.clientY-r.top};
}
cv.addEventListener('pointerdown',function(e){
  e.preventDefault();
  try{cv.setPointerCapture(e.pointerId);}catch(_){}
  ac();
  if(state==='done'){
    // new round starts as soon as a new finger lands after result and all are lifted
    if(count()===0||performance.now()-doneAt>900){touches={};usedColors=[];reset();}
    else return;
  }
  var p=pointer(e);
  touches[e.pointerId]={x:p.x,y:p.y,color:pickColor(),born:performance.now()};
  sndTouch(count());buzz(15);changed();
});
cv.addEventListener('pointermove',function(e){
  var t=touches[e.pointerId];if(!t)return;var p=pointer(e);t.x=p.x;t.y=p.y;
});
function up(e){
  var t=touches[e.pointerId];if(!t)return;
  if(state==='done'){
    delete touches[e.pointerId];
    if(count()===0){/* keep result on screen until next touch */}
    return;
  }
  var i=usedColors.indexOf(t.color);if(i>=0)usedColors.splice(i,1);
  delete touches[e.pointerId];changed();
}
cv.addEventListener('pointerup',up);
cv.addEventListener('pointercancel',up);
cv.addEventListener('contextmenu',function(e){e.preventDefault()});
['gesturestart','gesturechange','touchmove'].forEach(function(n){document.addEventListener(n,function(e){e.preventDefault()},{passive:false})});

function choose(){
  var ids=Object.keys(touches);
  var n=Math.min(winCount,ids.length-1);if(n<1)n=1;
  // unbiased shuffle using crypto when available
  var arr=ids.slice();
  for(var i=arr.length-1;i>0;i--){var j=rnd(i+1);var t=arr[i];arr[i]=arr[j];arr[j]=t;}
  winners=arr.slice(0,n);
  state='done';doneAt=performance.now();
  buzz([60,40,120]);sndOut();sndWin();
  resultEl.hidden=false;
  resultEl.innerHTML=(n>1?'تم اختيار '+toAr(n)+' فائزين':'تم الاختيار!')+'<span>ارفع صوابعك وحط تاني لجولة جديدة</span>';
}
function rnd(n){
  if(window.crypto&&crypto.getRandomValues){var a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%n;}
  return Math.floor(Math.random()*n);
}
function toAr(n){return String(n).replace(/\d/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[d]});}

var chips=document.querySelectorAll('.chip[data-n]');
Array.prototype.forEach.call(chips,function(b){
  b.addEventListener('click',function(){
    winCount=+b.dataset.n;
    Array.prototype.forEach.call(chips,function(x){x.classList.toggle('on',x===b)});
    beep(440,.08);
  });
});
document.getElementById('snd').addEventListener('click',function(e){
  soundOn=!soundOn;e.target.textContent=soundOn?'🔊':'🔇';if(soundOn)sndTouch(1);
});

function frame(now){
  ctx.clearRect(0,0,W,H);
  var ids=Object.keys(touches);
  var prog=0;
  if(state==='counting'){
    prog=(now-lastChange)/COUNT_MS;
    if(prog>=1){choose();prog=1;}
  }
  var done=state==='done';
  var since=done?(now-doneAt):0;
  ids.forEach(function(id){
    var t=touches[id];
    var isWin=winners.indexOf(id)>=0;
    var age=Math.min((now-t.born)/250,1);
    var base=44+ (1-Math.pow(1-age,3))*16;
    var pulse=Math.sin(now/180+ +id)*3;
    var r=base+pulse,alpha=1;
    if(done){
      if(isWin){r=base+Math.min(since/350,1)*Math.min(W,H)*0.16+Math.sin(since/150)*4;}
      else{r=Math.max(base*(1-Math.min(since/500,1)),0);alpha=1-Math.min(since/500,1);}
    }
    if(r<=0)return;
    ctx.globalAlpha=alpha;
    // glow
    var g=ctx.createRadialGradient(t.x,t.y,r*.2,t.x,t.y,r*1.9);
    g.addColorStop(0,t.color+'cc');g.addColorStop(1,t.color+'00');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(t.x,t.y,r*1.9,0,7);ctx.fill();
    // body
    ctx.fillStyle=t.color;ctx.beginPath();ctx.arc(t.x,t.y,r,0,7);ctx.fill();
    ctx.lineWidth=5;ctx.strokeStyle='rgba(255,255,255,.9)';ctx.beginPath();ctx.arc(t.x,t.y,r+9,0,7);ctx.stroke();
    if(state==='counting'){
      ctx.lineWidth=7;ctx.strokeStyle='#fff';ctx.lineCap='round';
      ctx.beginPath();ctx.arc(t.x,t.y,r+22,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(prog,1));ctx.stroke();
    }
    if(done&&isWin){
      ctx.lineWidth=4;ctx.strokeStyle='#fff';
      ctx.beginPath();ctx.arc(t.x,t.y,r+18+((since/6)%40),0,7);ctx.globalAlpha=alpha*(1-((since/6)%40)/40);ctx.stroke();
    }
    ctx.globalAlpha=1;
  });
  // countdown number in center
  if(state==='counting'){
    var left=Math.ceil(3-prog*3);if(left<1)left=1;
    if(left!==frame.last){frame.last=left;sndTick(left);buzz(8);}
    ctx.fillStyle='rgba(255,255,255,.9)';ctx.font='800 64px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(toAr(left),W/2,H-110);
  } else frame.last=0;
  if(count()===1&&state==='idle'){
    ctx.fillStyle='rgba(255,255,255,.75)';ctx.font='700 18px sans-serif';ctx.textAlign='center';
    ctx.fillText('محتاج صبع تاني على الأقل',W/2,H-110);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})();
