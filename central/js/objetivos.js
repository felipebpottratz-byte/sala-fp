/* Central FP · Objetivos pessoais: nome e mês para finalizar */
(function(){
const {$,esc,ic,today}=C;
const OB=C.S.objetivos=new C.Store('objetivos',{valid:x=>!!(x&&x.nome)});
const AREAS=[['Pessoal','#bba0e1'],['Carreira','#8db8ee'],['Financeiro','#8fd19e'],['Saúde','#7ccbc4'],['Estudos','#e6c86e'],['Família','#e89aa6'],['Viagem','#f0a875'],['Outro','#c9b89c']];
const aColor=a=>(AREAS.find(x=>x[0]===a)||AREAS[7])[1];
const curM=()=>today().slice(0,7);
const isM=s=>typeof s==='string'&&/^\d{4}-\d\d$/.test(s);
const mLabel=m=>{if(!isM(m))return'Sem mês';const[y,mo]=m.split('-').map(Number);return C.cap(C.MO[mo-1])+' de '+y};
const prog=o=>{if(o.done)return 100;const ps=o.passos||[];if(ps.length)return Math.round(ps.filter(p=>p.done).length/ps.length*100);return Math.max(0,Math.min(100,+o.prog||0))};
const late=o=>!o.done&&isM(o.mes)&&o.mes<curM();
const V={f:'abertos'};let root=null;

function mount(v){
  root=v;
  v.innerHTML='<div class="page"><div class="ph"><div><h1>Objetivos <em>pessoais</em></h1><p>O que você quer conquistar e o mês em que quer finalizar.</p></div><div class="acts"><button class="btn primary big" data-act="new">'+ic('plus')+'Novo objetivo</button></div></div>'+
    '<div class="stats" id="oStats"></div><div class="tools"><span class="seg" role="tablist"><button role="tab" data-f="abertos">Em andamento</button><button role="tab" data-f="mes">Este mês</button><button role="tab" data-f="late">Atrasados</button><button role="tab" data-f="done">Conquistados</button><button role="tab" data-f="all">Todos</button></span></div><div id="oBody"></div></div>'+
    '<button class="fab" data-act="new" aria-label="Novo objetivo">'+ic('plus')+'</button>';
  v.onclick=e=>{
    const f=e.target.closest('[data-f]');if(f){V.f=f.dataset.f;render();return}
    const st=e.target.closest('[data-step]');if(st){const[id,i]=st.dataset.step.split('|');const o=C.clean(OB.get(id));if(o&&o.passos&&o.passos[+i]){o.passos[+i].done=st.checked;OB.put(o)}return}
    const dn=e.target.closest('[data-done]');if(dn){const o=OB.get(dn.dataset.done);if(o){OB.put({...o,done:!o.done,doneAt:o.done?null:Date.now()});C.toast(o.done?'Objetivo reaberto':'Objetivo conquistado! 🎉')}return}
    const c=e.target.closest('[data-ob]');if(c&&!e.target.closest('input,label')){open(OB.get(c.dataset.ob));return}
    const a=e.target.closest('[data-act]');if(a&&a.dataset.act==='new')open(null);
  };
  render();
}
function render(){
  if(C.cur!=='objetivos'||!root)return;
  for(const b of root.querySelectorAll('[data-f]'))b.setAttribute('aria-selected',String(b.dataset.f===V.f));
  const all=OB.all();const ab=all.filter(o=>!o.done);const m=curM();
  $('oStats').innerHTML='<div class="card stat"><small>Em andamento</small><b>'+ab.length+'</b><span>'+all.length+' objetivos no total</span></div>'+
    '<div class="card stat"><small>Para este mês</small><b>'+ab.filter(o=>o.mes===m).length+'</b><span>'+esc(mLabel(m))+'</span></div>'+
    '<div class="card stat"><small>Atrasados</small><b class="'+(ab.some(late)?'neg':'')+'">'+ab.filter(late).length+'</b><span>passaram do mês</span></div>'+
    '<div class="card stat"><small>Conquistados</small><b class="pos">'+all.filter(o=>o.done).length+'</b><span>'+(all.filter(o=>o.done&&o.doneAt&&new Date(o.doneAt).getFullYear()===new Date().getFullYear()).length)+' neste ano</span></div>';
  const inF=o=>V.f==='all'||(V.f==='done'?o.done:V.f==='late'?late(o):V.f==='mes'?!o.done&&o.mes===m:!o.done);
  const list=all.filter(inF).sort((a,b)=>String(a.mes||'9999').localeCompare(String(b.mes||'9999'))||String(a.nome).localeCompare(String(b.nome)));
  if(!list.length){$('oBody').innerHTML='<div class="card empty"><h3>'+(all.length?'Nada neste filtro':'Qual é o próximo objetivo?')+'</h3><span>'+(all.length?'Escolha outro filtro acima.':'Dê um nome, escolha o mês para finalizar e, se quiser, divida em passos.')+'</span><button class="btn primary" data-act="new">'+ic('plus')+'Novo objetivo</button></div>';return}
  const groups=new Map();for(const o of list){const k=isM(o.mes)?o.mes:'';if(!groups.has(k))groups.set(k,[]);groups.get(k).push(o)}
  $('oBody').innerHTML=[...groups].map(([mes,os])=>'<div class="ogroup"><h3 class="'+(mes&&mes<m?'late':mes===m?'cur':'')+'">'+esc(mLabel(mes))+(mes===m?' <small>este mês</small>':mes&&mes<m?' <small>atrasado</small>':'')+'</h3><div class="ogrid">'+os.map(o=>{const p=prog(o);const ps=o.passos||[];
    return '<div class="card oc'+(o.done?' done':'')+(late(o)?' late':'')+'" data-ob="'+esc(o.id)+'" style="--c:'+aColor(o.area)+'"><div class="oc-h"><span class="pill" style="--c:'+aColor(o.area)+'"><i></i>'+esc(o.area||'Pessoal')+'</span><button class="ocheck" data-done="'+esc(o.id)+'" aria-pressed="'+!!o.done+'" aria-label="'+(o.done?'Reabrir':'Marcar como conquistado')+'">'+ic('check')+'</button></div>'+
      '<b class="oc-n">'+esc(o.nome)+'</b>'+(o.porque?'<p class="oc-w">'+esc(o.porque)+'</p>':'')+
      '<div class="obar"><i style="width:'+p+'%"></i></div><small class="oc-p">'+p+'%'+(ps.length?' · '+ps.filter(x=>x.done).length+' de '+ps.length+' passos':'')+'</small>'+
      (ps.length&&!o.done?'<div class="osteps">'+ps.map((s,i)=>'<label class="check"><input type="checkbox" data-step="'+esc(o.id)+'|'+i+'"'+(s.done?' checked':'')+'> <span'+(s.done?' class="done"':'')+'>'+esc(s.t)+'</span></label>').join('')+'</div>':'')+'</div>'}).join('')+'</div></div>').join('');
}
function open(x){
  const v=x||{mes:curM(),area:'Pessoal',passos:[]};
  C.modal({title:x?'Editar objetivo':'Novo objetivo',sub:'Um nome claro e o mês em que você quer finalizar.',body:
    '<label class="f">Nome do objetivo<input class="inp" id="oN" value="'+esc(v.nome||'')+'" placeholder="Ex.: Tirar a carteira de motorista"></label>'+
    '<div class="row2"><label class="f">Mês para finalizar<input class="inp" type="month" id="oM" value="'+esc(isM(v.mes)?v.mes:curM())+'"></label><label class="f">Área<select class="inp" id="oA">'+AREAS.map(a=>'<option'+(a[0]===(v.area||'Pessoal')?' selected':'')+'>'+a[0]+'</option>').join('')+'</select></label></div>'+
    '<label class="f">Por que é importante <span class="note" style="font-weight:500">(opcional)</span><input class="inp" id="oW" value="'+esc(v.porque||'')+'"></label>'+
    '<label class="f">Passos <span class="note" style="font-weight:500">(um por linha; o progresso é calculado por eles)</span><textarea class="inp" id="oS" rows="4" placeholder="Pesquisar autoescola\nFazer exame médico\nProva teórica">'+esc((v.passos||[]).map(p=>(p.done?'[x] ':'')+p.t).join('\n'))+'</textarea></label>'+
    '<label class="f" id="oPW">Progresso sem passos: <b id="oPV">'+(+v.prog||0)+'%</b><input type="range" id="oP" min="0" max="100" step="5" value="'+(+v.prog||0)+'"></label>'+
    '<label class="check"><input type="checkbox" id="oD"'+(v.done?' checked':'')+'> Objetivo conquistado</label>',
    foot:(x?'<button class="btn danger" id="oDel" style="margin-right:auto">Excluir</button>':'')+'<button class="btn" data-close>Cancelar</button><button class="btn primary" id="oSave">Salvar</button>'});
  const sync=()=>{$('oPW').hidden=!!$('oS').value.trim()};$('oS').oninput=sync;sync();$('oP').oninput=()=>{$('oPV').textContent=$('oP').value+'%'};
  $('oSave').onclick=()=>{const nome=$('oN').value.trim();if(!nome){C.toast('Dê um nome ao objetivo');return}
    const passos=$('oS').value.split('\n').map(l=>l.trim()).filter(Boolean).map(l=>({t:l.replace(/^\[x\]\s*/i,''),done:/^\[x\]/i.test(l)}));
    const done=$('oD').checked;
    const d={nome,mes:isM($('oM').value)?$('oM').value:curM(),area:$('oA').value,porque:$('oW').value.trim(),passos,prog:+$('oP').value||0,done,doneAt:done?(x&&x.doneAt)||Date.now():null};
    const prev=x?C.clean(x):null;const n=OB.put(x?{...x,...d}:{id:C.newId('ob'),...d,created:Date.now()});C.hide('ovGen');C.toast(x?'Objetivo salvo':'Objetivo criado para '+mLabel(d.mes).toLowerCase(),'Desfazer',()=>{if(prev)OB.put(prev);else OB.del(n.id)})};
  if(x)$('oDel').onclick=()=>C.confirmDel('este objetivo',()=>{const prev=C.clean(x);OB.del(x.id);C.hide('ovGen');C.toast('Objetivo excluído','Desfazer',()=>OB.put(prev))});
}
const css=document.createElement('style');css.textContent=`
.ogroup{margin-bottom:22px}.ogroup h3{margin:0 0 10px;font-size:16px}.ogroup h3 small{font-size:12px;color:var(--muted);font-weight:600}.ogroup h3.cur small{color:var(--accent)}.ogroup h3.late small{color:var(--red)}
.ogrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px}
.card.oc{padding:14px;display:grid;gap:8px;align-content:start;cursor:pointer;border-top:3px solid var(--c)}
.card.oc.late{border-color:var(--border);border-top-color:var(--red)}.card.oc.done{opacity:.7}
.oc-h{display:flex;justify-content:space-between;align-items:center}
.oc-n{font-size:16px;line-height:1.3}.oc.done .oc-n{text-decoration:line-through}
.oc-w{margin:0;color:var(--muted);font-size:13px}
.obar{height:7px;border-radius:99px;background:var(--raised);overflow:hidden}.obar i{display:block;height:100%;background:var(--c)}
.oc-p{color:var(--muted);font-size:12px}
.osteps{display:grid;gap:0}.osteps .check{min-height:30px;font-size:13px}.osteps .done{text-decoration:line-through;color:var(--muted)}
.ocheck{width:32px;height:32px;border-radius:50%;border:2px solid var(--border);display:grid;place-items:center;color:transparent}
.ocheck:hover{border-color:var(--green)}.ocheck[aria-pressed=true]{background:var(--green);border-color:var(--green);color:#10301a}
.ocheck svg{width:16px;height:16px;stroke-width:3}`;
document.head.appendChild(css);
C.ICON.objetivos=C.ICON.target;
C.area('objetivos',{title:'Objetivos pessoais',mount,render,leave(){root=null}});
C.on('data',()=>{const el=$('n-objetivos');if(el){const n=OB.all().filter(o=>!o.done&&o.mes===curM()).length;el.textContent=n?String(n):''}});
})();
