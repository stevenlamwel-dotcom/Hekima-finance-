/* BALANCE KUU - CEO pekee. Inasoma tu (rpc balance_kuu). */
(async()=>{
const c=await sb.rpc('org_is_ceo'); if(c.error||c.data!==true) return;
const K='balancekuu', now=new Date(), MZ='Januari Februari Machi Aprili Mei Juni Julai Agosti Septemba Oktoba Novemba Desemba'.split(' ');
BX_TABS.splice(1,0,[K,'Balance Kuu']); BX_PRIMARY.splice(BX_PRIMARY.indexOf('mikoa')+1,0,K); BX_DOCK_LBL[K]='Balance Kuu'; BX_SVG[K]=BX_SVG.pl;
const S={region:'',p:0,m:now.getMonth(),y:now.getFullYear(),cmp:false}; let seq=0;
const box=document.createElement('div'); box.dataset.bxtab=K; box.className='bx-off'; document.querySelector('.wrap').appendChild(box);
const rg=(await sb.from('regions').select('code,name').eq('active',true).order('name')).data||[];
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const range=back=>{ if(!S.p) return ['2000-01-01',iso(now)]; const end=S.m+1-back*S.p; return [iso(new Date(S.y,end-S.p,1)),iso(new Date(S.y,end,0))]; };
const card=(t,h)=>`<div class="card"><h3 style="margin:0 0 8px">${t}</h3>${h||'<div class="empty">Hakuna data</div>'}</div>`;
const calc=j=>{const g=k=>Number(j[k]||0);const o={ada:g('ada'),riba:g('riba'),mtaji:g('mtaji'),rej:g('rejesho'),mkopo:g('mkopo'),mat:g('matumizi')+g('mishahara')};o.faida=o.riba+o.ada;o.halisi=o.faida-o.mat;o.in=o.mtaji+o.rej+o.riba+o.ada;o.out=o.mkopo+o.mat;return o;};
const btn=(on,attr,t)=>`<button type="button" ${attr} style="min-height:44px;padding:0 12px;border-radius:10px;border:1px solid #93a7ba;font-weight:600;background:${on?'#001848':'transparent'};color:${on?'#fff':'inherit'}">${t}</button>`;
const sel=(id,opts,cur)=>`<select id="${id}" style="min-height:44px;width:100%">${opts.map(([v,t])=>`<option value="${v}"${v==cur?' selected':''}>${bxEsc(t)}</option>`).join('')}</select>`;
async function draw(){
  const n=++seq, ask=r=>sb.rpc('balance_kuu',{p_region:S.region||null,p_from:r[0],p_to:r[1]});
  const [res,prev]=await Promise.all([ask(range(0)),S.cmp&&S.p?ask(range(1)):null]); if(n!==seq) return;
  const wrapRow='<div style="display:flex;flex-wrap:wrap;gap:6px">';
  let h=card('Eneo',wrapRow+btn(!S.region,'data-r=""','Mikoa yote')+rg.map(r=>btn(S.region===r.code,`data-r="${bxEsc(r.code)}"`,bxEsc(r.name))).join('')+'</div>')
   +card('Kipindi',wrapRow+[[1,'Mwezi mmoja'],[6,'Miezi 6'],[12,'Mwaka mmoja'],[36,'Miaka kadhaa'],[0,'Tangu mwanzo']].map(([v,t])=>btn(v===36?S.p>12:S.p===v,`data-p="${v}"`,t)).join('')+'</div>'
    +`<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">${sel('bkM',MZ.map((t,i)=>[i,t]),S.m)}${sel('bkY',Array.from({length:Math.max(2,now.getFullYear()-2025)},(_,i)=>[2026+i,2026+i]),S.y)}</div>`
    +(S.p>12?`<div style="margin-top:8px">${sel('bkN',[2,3,5,10].map(v=>[v*12,'Miaka '+v]),S.p)}</div>`:'')
    +(S.p?`<div style="margin-top:8px">${btn(S.cmp,'data-c="1"','Linganisha vipindi')}</div>`:''));
  if(res.error) h+=bxErr(res.error);
  else{
    const d=res.data,a=calc(d.jumla),t=calc(d.mpaka_mwisho),b=prev&&!prev.error?calc(prev.data.jumla):null,all=!S.region;
    const kp=(l,k)=>bxKpi(l,bxN(a[k])+(b?`<div style="font-size:12px">kabla: ${bxN(b[k])}</div>`:''));
    h+=`<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${bxKpi(all?'Pesa kwa miamala':'Pesa (bila cash ya mkoa)',bxN(t.in-t.out))}${bxKpi('Mtaji uliopo',bxN(t.mtaji+t.halisi))}${kp('Pesa zilizoingia','in')}${kp('Pesa zilizotoka','out')}${kp('Mikopo iliyotolewa','mkopo')}${kp('Marejesho (principal)','rej')}${kp('Riba iliyopokelewa','riba')}${kp('Ada zilizokusanywa','ada')}${kp('Faida iliyozalishwa','faida')}${kp('Matumizi yote','mat')}</div>`;
    const M={}; d.miezi.forEach(x=>(M[x.m]=M[x.m]||{})[x.k]=x.v);
    const months=Object.keys(M).map(m=>[m,calc(M[m])]), max=Math.max(1,...months.map(([,v])=>Math.max(v.faida,v.mat)));
    const bar=(v,col)=>`<div style="width:14px;height:${Math.round(v/max*96)}px;background:${col}"></div>`;
    h+=card('Mwenendo wa mwezi',months.length?`<div style="display:flex;gap:10px;overflow-x:auto;align-items:flex-end">${months.map(([m,v])=>`<div style="text-align:center;font-size:11px"><div style="height:96px;display:flex;align-items:flex-end;gap:3px;justify-content:center">${bar(v.faida,'#008454')}${bar(v.mat,'#cc9c24')}</div>${MZ[+m.slice(5)-1].slice(0,3)} ${m.slice(2,4)}<br><b>${bxN(v.halisi)}</b></div>`).join('')}</div><div style="font-size:12px">Kijani: faida · Dhahabu: matumizi · Namba: faida halisi</div>`:'');
    h+=card('Uchambuzi wa kila mwezi',months.map(([m,v])=>`<details><summary style="padding:10px 0">${MZ[+m.slice(5)-1]} ${m.slice(0,4)}</summary>${bxRow('Zilizoingia',bxN(v.in))+bxRow('Zilizotoka',bxN(v.out))+bxRow('Ada',bxN(v.ada))+bxRow('Riba',bxN(v.riba))+bxRow('Matumizi',bxN(v.mat))+bxRow('Faida halisi',bxN(v.halisi))}</details>`).join(''));
    h+=card('Mtaji',bxRow('Ulioongezwa',bxN(a.mtaji))+bxRow('Faida halisi ya kipindi',bxN(a.halisi))+bxRow('Ongezeko/upungufu',bxN(a.mtaji+a.halisi)));
    h+=card('Faida',bxRow('Riba + ada',bxN(a.faida))+bxRow('Toa matumizi na mishahara',bxN(a.mat))+bxRow('Faida halisi',bxN(a.halisi)));
    if(all){
      const L=d.mikopo||[], deni=L.reduce((s,l)=>s+Math.max(0,l.jumla-l.lipwa),0);
      h+=card('Mikopo',bxRow('Riba inayotarajiwa (mikopo ya kipindi)',bxN(d.riba_tarajiwa))+bxRow('Deni lililobaki',bxN(deni))
       +L.map(l=>bxRow(`${bxEsc(l.n||'Mteja')} · ${bxN(l.mkopo)}`,`faida ${bxN(l.jumla?Math.min(l.lipwa,l.jumla)*l.riba/l.jumla:0)} / ${bxN(l.riba)}`)).join(''));
    } else h+=card('Mikopo','<div class="empty">Mikopo ya Client List haina mkoa. Ione kwenye "Mikoa yote".</div>');
    h+=card('Matumizi',d.matumizi.map(x=>bxRow(`${bxEsc(x.d)} · ${bxEsc(x.n)}`,bxN(x.v))).join(''));
  }
  box.innerHTML=h;
}
box.addEventListener('click',e=>{const b=e.target.closest('button'); if(!b) return; const q=b.dataset; if('r' in q) S.region=q.r; else if('p' in q) S.p=+q.p; else if('c' in q) S.cmp=!S.cmp; draw();});
box.addEventListener('change',e=>{const v=+e.target.value; if(e.target.id==='bkM') S.m=v; if(e.target.id==='bkY') S.y=v; if(e.target.id==='bkN') S.p=v; draw();});
const old=window.bxShow; window.bxShow=(t,s)=>{old(t,s); if(t===K) draw();};
bxTabsRender();
})();
