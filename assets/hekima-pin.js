/* HEKIMA — PIN ya usalama: Balance, Combine, Updates (dashboard) na menu "Usalama" */
(function(){
if(window.HkPin)return;
var P=location.pathname.split('/').pop(), GATED=['balance.html','combine.html','dashboard.html'].indexOf(P)>=0;
var box,busy=false,open='',passed=false;
/* alama ya mara moja: PIN imekubaliwa kabla ya ukurasa kujipakia upya */
try{var mark=sessionStorage.getItem('hk_pin_ok');sessionStorage.removeItem('hk_pin_ok');if(mark&&mark.split('|')[0]===P&&Date.now()-mark.split('|')[1]<20000)passed=true}catch(e){}
function client(){try{return sb}catch(e){return null}}
function close(){if(box)box.remove();box=null;open=''}
function show(kind,title,fields,btn,submit,links){
  close();open=kind;
  box=document.createElement('div');
  box.style.cssText='position:fixed;inset:0;z-index:2147483640;background:#001030;display:flex;align-items:center;justify-content:center;padding:20px;overflow:auto';
  var h='<form style="background:#fff;color:#001848;border-radius:16px;padding:22px;width:100%;max-width:320px;font-family:system-ui,sans-serif"><h3 style="margin:0 0 12px">'+title+'</h3>';
  fields.forEach(function(f){var pin=f[0]!='pw';h+='<input name="'+f[0]+'" placeholder="'+f[1]+'" '+(pin?'type="tel" inputmode="numeric" maxlength="4" autocomplete="off"':'type="password" autocomplete="current-password"')+' required style="display:block;width:100%;box-sizing:border-box;margin:0 0 10px;padding:12px;font-size:16px;border:1px solid #ccd;border-radius:10px;background:#fff;color:#001848'+(pin?';-webkit-text-security:disc':'')+'">'});
  h+='<div data-msg style="color:#c0392b;font-size:14px;min-height:20px"></div><button style="width:100%;padding:12px;border:0;border-radius:10px;background:#1565e8;color:#fff;font-size:16px">'+btn+'</button>';
  (links||[]).forEach(function(l,i){h+='<a href="#" data-l="'+i+'" style="display:block;text-align:center;margin-top:12px;color:#1565e8">'+l[0]+'</a>'});
  box.innerHTML=h+'</form>';document.body.appendChild(box);
  var form=box.querySelector('form'),msg=box.querySelector('[data-msg]');
  form.onsubmit=function(e){e.preventDefault();if(busy)return;busy=true;msg.textContent='';
    var v={};fields.forEach(function(f){v[f[0]]=form.elements[f[0]].value});
    Promise.resolve(submit(v)).then(function(err){busy=false;if(err)msg.textContent=err},function(){busy=false;msg.textContent='Imeshindikana. Angalia mtandao'})};
  if(kind=='gate'){ /* inaingia yenyewe tarakimu ya 4 */
    var inp=form.elements.pin;form.querySelector('button').style.display='none';
    inp.oninput=function(){inp.value=inp.value.replace(/\D/g,'');if(inp.value.length==4&&!busy)form.requestSubmit()};inp.focus()}
  box.querySelectorAll('[data-l]').forEach(function(a){a.onclick=function(e){e.preventDefault();links[a.dataset.l][1]()}});
}
function rpc(n,a){return client().rpc(n,a).then(function(r){if(r.error)throw r.error;return r.data})}
function home(){location.href='portal.html'}
function back(){return GATED?['Rudi Home',home]:['Funga',close]}
function done(){close();passed=true;if(GATED){try{sessionStorage.setItem('hk_pin_ok',P+'|'+Date.now())}catch(e){}location.reload()}}
function ask(){
  show('gate','Weka PIN',[['pin','PIN ya tarakimu 4']],'Fungua',function(v){
    return rpc('hk_pin_verify',{p_pin:v.pin}).then(function(d){if(!d.ok){box.querySelector('input').value='';return d.msg}done()})},
    [['Nimesahau PIN',function(){setPin(false)}],back()]);
}
/* hasOld=true: kubadili kwa PIN ya zamani. false: kuweka mpya kwa password */
function setPin(hasOld){
  show('set',hasOld?'Badili PIN':'Weka PIN mpya',[hasOld?['old','PIN ya zamani']:['pw','Password ya account yako'],['a','PIN mpya (tarakimu 4)'],['b','Rudia PIN mpya']],'Hifadhi',function(v){
    if(!/^\d{4}$/.test(v.a))return 'PIN iwe tarakimu 4';
    if(v.a!==v.b)return 'PIN hazilingani';
    var first=hasOld?Promise.resolve(null):client().auth.getSession().then(function(r){
      return client().auth.signInWithPassword({email:r.data.session.user.email,password:v.pw})});
    return first.then(function(r){
      if(r&&r.error)return 'Password si sahihi';
      return rpc('hk_pin_set',{p_new:v.a,p_old:hasOld?v.old:null}).then(function(d){
        if(!d.ok)return d.msg;
        return rpc('hk_pin_verify',{p_pin:v.a}).then(done)})})},
    (hasOld?[['Nimesahau PIN',function(){setPin(false)}]]:[]).concat([back()]));
}
function check(){
  var c=client();if(!c||!c.auth)return;
  c.auth.getSession().then(function(r){
    var s=r.data&&r.data.session;if(!s){if(open)close();return}
    c.from('mikopo_profiles').select('role').eq('id',s.user.id).maybeSingle().then(function(p){
      if(p.data&&p.data.role==='agent')return;
      c.rpc('hk_pin_status').then(function(x){
        if(x.error){
          if(x.error.code==='PGRST202'){if(open=='wait')close();return} /* SQL bado haijawekwa */
          show('wait','Imeshindikana kukagua PIN',[],'Jaribu tena',function(){location.reload()},[back()]);return}
        if(x.data.unlocked&&passed){if(open=='gate'||open=='wait')close();return}
        if(open=='set'||open=='gate')return;
        if(x.data.has_pin)ask();else setPin(false);
      });
    });
  });
}
window.HkPin={open:function(){rpc('hk_pin_status').then(function(d){setPin(d.has_pin)}).catch(function(){alert('PIN bado haijawashwa kwenye database')})}};
function start(){
  if(!GATED)return;
  try{if(Object.keys(localStorage).some(function(k){return /^sb-.+-auth-token$/.test(k)}))show('wait','Inakagua usalama…',[],'Subiri',function(){},[['Rudi Home',home]])}catch(e){}
  var n=0,t=setInterval(function(){var c=client();
    if(c&&c.auth){clearInterval(t);check();
      c.auth.onAuthStateChange(function(ev){if(ev=='SIGNED_IN'||ev=='SIGNED_OUT')setTimeout(function(){check()},0)});
      setInterval(function(){check()},30000)}
    else if(++n>80)clearInterval(t)},100);
}
if(document.body)start();else document.addEventListener('DOMContentLoaded',start);
})();
