/* HEKIMA — PIN ya usalama: Balance, Combine, Updates (dashboard) na menu "Usalama" */
(function(){
if(window.HkPin)return;
var P=location.pathname.split('/').pop(), GATED=['balance.html','combine.html','dashboard.html'].indexOf(P)>=0;
var box,busy=false,open='',passed=false;
/* alama ya mara moja: PIN imekubaliwa kabla ya ukurasa kujipakia upya */
try{var mark=sessionStorage.getItem('hk_pin_ok');sessionStorage.removeItem('hk_pin_ok');if(mark&&mark.split('|')[0]===P&&Date.now()-mark.split('|')[1]<20000)passed=true}catch(e){}
function client(){try{return sb}catch(e){return null}}
function close(){if(box)box.remove();box=null;open=''}
/* Skrini ya PIN: kichwa juu, dots 4 na keypad chini */
var press=null;
function frame(kind,title,body,links){
  close();open=kind;
  if(!document.getElementById('hkPinCss')){var st=document.createElement('style');st.id='hkPinCss';st.textContent=
    '#hkPin{position:fixed;inset:0;z-index:2147483640;display:flex;flex-direction:column;overflow:auto;background:linear-gradient(180deg,#001030 0%,#0b2a5b 30%,#3d6fd0 60%,#9bb8ee 100%);font-family:system-ui,sans-serif;-webkit-user-select:none;user-select:none;touch-action:manipulation}'+
    '#hkPin .top{flex:1 0 auto;min-height:170px;display:flex;flex-direction:column;align-items:center;color:#fff;padding:calc(16px + env(safe-area-inset-top,0px)) 20px 20px;text-align:center}'+
    '#hkPin .brand{display:flex;align-items:center;gap:8px;font-weight:700;font-size:15px}#hkPin .brand img{width:26px;height:26px}'+
    '#hkPin h3{margin:auto;font-size:23px;color:#fff}'+
    '#hkPin .sheet{flex:0 0 auto;background:#fff;color:#001848;border-radius:32px 32px 0 0;padding:24px 24px calc(14px + env(safe-area-inset-bottom,0px));text-align:center}'+
    '#hkPin .dots{display:flex;justify-content:center;gap:28px}#hkPin .dots i{width:14px;height:14px;border-radius:50%;background:#e9ebef;border:2px solid #e9ebef;box-sizing:border-box}'+
    '#hkPin .dots i.next{background:#fff;border-color:#cc9c24}#hkPin .dots i.on{background:#cc9c24;border-color:#cc9c24}'+
    '#hkPin [data-msg]{color:#c0392b;font-size:13px;min-height:19px;margin-top:8px}'+
    '#hkPin a{display:inline-block;margin:4px 12px;color:#1565e8;font-size:14px;text-decoration:none}'+
    '#hkPin .keys{display:grid;grid-template-columns:repeat(3,1fr);justify-items:center;gap:6px 0;max-width:330px;margin:10px auto 0}'+
    '#hkPin .keys button{width:66px;height:66px;border:0;border-radius:50%;background:transparent;color:#001848;font:600 23px system-ui,sans-serif;-webkit-tap-highlight-color:transparent}'+
    '#hkPin .keys button:active{background:#fbefd6}#hkPin .keys button[data-k=del]{color:#cc9c24}'+
    '#hkPin form{max-width:320px;margin:0 auto}#hkPin form input,#hkPin form button{display:block;width:100%;box-sizing:border-box;padding:13px;border-radius:12px;font-size:16px;margin-bottom:8px}'+
    '#hkPin form input{border:1px solid #ccd;background:#fff;color:#001848}#hkPin form button{border:0;background:#1565e8;color:#fff}';
    document.head.appendChild(st)}
  box=document.createElement('div');box.id='hkPin';
  var h='<div class="top"><div class="brand"><img src="assets/hekima-emblem.png" alt="">HEKIMA FINANCE</div><h3>'+title+'</h3></div><div class="sheet">'+body+'<div>';
  (links||[]).forEach(function(l,i){h+='<a href="#" data-l="'+i+'">'+l[0]+'</a>'});
  box.innerHTML=h+'</div></div>';document.body.appendChild(box);
  box.querySelectorAll('[data-l]').forEach(function(a){a.onclick=function(e){e.preventDefault();links[a.dataset.l][1]()}});
}
/* onPin(pin) inaitwa yenyewe tarakimu ya 4; ikirudisha ujumbe, dots zinafutwa */
function pad(kind,title,onPin,links){
  var keys='';['1','2','3','4','5','6','7','8','9','','0','del'].forEach(function(k){
    keys+=k===''?'<span></span>':'<button type="button" data-k="'+k+'"'+(k=='del'?' aria-label="Futa"':'')+'>'+(k=='del'?'⌫':k)+'</button>'});
  frame(kind,title,'<div class="dots"><i></i><i></i><i></i><i></i></div><div data-msg></div>',links);
  box.querySelector('.sheet').insertAdjacentHTML('beforeend','<div class="keys">'+keys+'</div>');
  var val='',me=box,msg=box.querySelector('[data-msg]');busy=false;
  function paint(){me.querySelectorAll('.dots i').forEach(function(d,i){d.className=i<val.length?'on':i==val.length?'next':''})}
  press=function(k){
    if(busy)return;
    if(k=='del')val=val.slice(0,-1);else if(val.length<4){val+=k;msg.textContent=''}
    paint();if(val.length<4)return;
    busy=true;
    Promise.resolve(onPin(val)).then(function(err){busy=false;if(err&&box===me){val='';paint();msg.textContent=err}},
      function(){busy=false;val='';paint();msg.textContent='Imeshindikana. Angalia mtandao'});
  };
  box.querySelectorAll('[data-k]').forEach(function(b){b.onclick=function(){press(b.dataset.k)}});
  paint();
}
document.addEventListener('keydown',function(e){
  if(!box||!box.querySelector('.keys'))return;
  if(/^\d$/.test(e.key)){e.preventDefault();press(e.key)}else if(e.key=='Backspace'){e.preventDefault();press('del')}});
function rpc(n,a){return client().rpc(n,a).then(function(r){if(r.error)throw r.error;return r.data})}
function home(){location.href='portal.html'}
function back(){return GATED?['Rudi Home',home]:['Funga',close]}
var guard=true;
function done(){close();passed=true;if(GATED&&guard){try{sessionStorage.setItem('hk_pin_ok',P+'|'+Date.now())}catch(e){}location.reload()}}
function ask(){
  pad('gate','Ingiza PIN',function(pin){
    return rpc('hk_pin_verify',{p_pin:pin}).then(function(d){if(!d.ok)return d.msg;guard=d.guard!==false;done()})},
    [['Nimesahau PIN',function(){setPin(false)}],back()]);
}
/* hasOld=true: PIN ya zamani kwanza. false: password kwanza */
function setPin(hasOld){
  var links=(hasOld?[['Nimesahau PIN',function(){setPin(false)}]]:[]).concat([back()]);
  function newPin(old,note){
    pad('set','Weka PIN mpya',function(a){
      pad('set','Rudia PIN mpya',function(b2){
        if(a!==b2){newPin(old,'PIN hazilingani');return}
        return rpc('hk_pin_set',{p_new:a,p_old:old}).then(function(d){
          if(!d.ok)return d.msg;
          return rpc('hk_pin_verify',{p_pin:a}).then(function(k){guard=!k||k.guard!==false;done()})})},[back()])},links);
    if(note)box.querySelector('[data-msg]').textContent=note;
  }
  if(hasOld){
    pad('set','PIN ya zamani',function(old){
      return rpc('hk_pin_verify',{p_pin:old}).then(function(d){if(!d.ok)return d.msg;newPin(old)})},links);
    return}
  frame('set','Thibitisha kwa password','<form><input name="pw" type="password" placeholder="Password ya account yako" autocomplete="current-password" required><button>Endelea</button></form><div data-msg></div>',links);
  var form=box.querySelector('form'),msg=box.querySelector('[data-msg]'),sending=false;
  form.onsubmit=function(e){e.preventDefault();if(sending)return;sending=true;msg.textContent='';
    var c=client();c.auth.getSession().then(function(r){return c.auth.signInWithPassword({email:r.data.session.user.email,password:form.elements.pw.value})})
    .then(function(r){sending=false;if(r.error){msg.textContent='Password si sahihi';return}newPin(null)},function(){sending=false;msg.textContent='Imeshindikana. Angalia mtandao'})};
}
function check(){
  var c=client();if(!c||!c.auth)return;
  c.auth.getSession().then(function(r){
    var s=r.data&&r.data.session;if(!s){if(open)close();return}
    c.from('mikopo_profiles').select('role').eq('id',s.user.id).maybeSingle().then(function(p){
      if(p.data&&p.data.role==='agent'){if(open=='gate')close();return}
      c.rpc('hk_pin_status').then(function(x){
        if(x.error){
          if(x.error.code==='PGRST202'){if(open=='gate')close();return} /* SQL bado haijawekwa */
          if(!passed&&!open)ask();return}
        if(x.data.unlocked&&passed){if(open=='gate')close();return}
        if(open=='set')return;
        if(!x.data.has_pin)setPin(false);else if(open!='gate')ask();
      });
    });
  });
}
window.HkPin={open:function(){rpc('hk_pin_status').then(function(d){setPin(d.has_pin)}).catch(function(){alert('PIN bado haijawashwa kwenye database')})}};
function start(){
  if(!GATED)return;
  /* Box ya PIN inatokea mara moja; ukaguzi wa seva unaendelea nyuma yake */
  try{if(!passed&&!localStorage.getItem('hk_agent')&&Object.keys(localStorage).some(function(k){return /^sb-.+-auth-token$/.test(k)}))ask()}catch(e){}
  var n=0,t=setInterval(function(){var c=client();
    if(c&&c.auth){clearInterval(t);check();
      c.auth.onAuthStateChange(function(ev){if(ev=='SIGNED_IN'||ev=='SIGNED_OUT')setTimeout(function(){check()},0)});
      setInterval(function(){check()},30000)}
    else if(++n>80)clearInterval(t)},100);
}
if(document.body)start();else document.addEventListener('DOMContentLoaded',start);
})();
