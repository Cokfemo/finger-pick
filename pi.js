// تكامل Pi SDK. بيشتغل بس جوه Pi Browser، وبره كده التطبيق يشتغل عادي من غير أي حاجة.
(function(){
'use strict';
var cfg=window.APP_CONFIG||{};
var inPi=/PiBrowser/i.test(navigator.userAgent);
var bar=document.getElementById('pibar'),loginBtn=document.getElementById('pilogin'),
    tipBtn=document.getElementById('pitip'),who=document.getElementById('piwho'),msg=document.getElementById('pimsg');
if(!inPi||!bar)return;
bar.hidden=false;
var user=null,ready=false;
function say(t){msg.textContent=t;msg.hidden=!t;}
function load(cb){
  var s=document.createElement('script');s.src='https://sdk.minepi.com/pi-sdk.js';
  s.onload=function(){try{Pi.init({version:'2.0',sandbox:!!cfg.PI_SANDBOX});ready=true;cb();}catch(e){say('تعذر تشغيل Pi SDK')}};
  s.onerror=function(){say('تعذر تحميل Pi SDK')};
  document.head.appendChild(s);
}
function onIncomplete(payment){
  // دفعة قديمة ما اتكملتش: نبلغ السيرفر يكملها
  if(!cfg.SERVER_URL)return;
  var txid=payment.transaction&&payment.transaction.txid;
  if(txid)post('/complete',{paymentId:payment.identifier,txid:txid});
}
function post(path,body){
  return fetch(cfg.SERVER_URL+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
    .then(function(r){if(!r.ok)throw new Error('server '+r.status);return r.json();});
}
function login(){
  say('جاري تسجيل الدخول...');
  Pi.authenticate(['username','payments'],onIncomplete).then(function(auth){
    user=auth.user;who.textContent='أهلاً '+user.username;who.hidden=false;
    loginBtn.hidden=true;tipBtn.hidden=!cfg.SERVER_URL;say('');
  }).catch(function(){say('تسجيل الدخول اتلغى')});
}
function tip(){
  if(!cfg.SERVER_URL){say('الدفع لسه متفعلش (محتاج سيرفر)');return;}
  say('');
  Pi.createPayment({amount:1,memo:'دعم مطور التطبيق (اختبار)',metadata:{kind:'tip'}},{
    onReadyForServerApproval:function(id){post('/approve',{paymentId:id}).catch(function(){say('السيرفر رفض الدفعة')});},
    onReadyForServerCompletion:function(id,txid){post('/complete',{paymentId:id,txid:txid}).then(function(){say('شكراً! الدفعة اتأكدت')}).catch(function(){say('تعذر تأكيد الدفعة')});},
    onCancel:function(){say('الدفع اتلغى')},
    onError:function(e){say('خطأ في الدفع')}
  });
}
loginBtn.addEventListener('click',function(){ready?login():load(login)});
tipBtn.addEventListener('click',tip);
})();
