/* Central FP · Lembretes Xará: lembretes com data, hora, repetição e envio pelo WhatsApp */
(function(){
const {$,esc,ic,today}=C;
const LB=C.S.lembretes=new C.Store('lembretes',{valid:x=>!!(x&&x.title)});
const CFG=C.D.lembretesCfg=new C.DocStore('lembretesCfg','config/lembretes');
const REP=[['','Não repete'],['daily','Todo dia'],['weekdays','Dias úteis (seg a sex)'],['weekly','Toda semana'],['monthly','Todo mês'],['yearly','Todo ano']];
const REPN=Object.fromEntries(REP);
const V={q:'',showDone:false};let root=null;
const cfg=()=>CFG.data||{};
const isDate=C.isDate;
function nextDate(d,rep){const t=new Date(d+'T12:00:00');
  if(rep==='daily')t.setDate(t.getDate()+1);
  else if(rep==='weekdays'){do t.setDate(t.getDate()+1);while(t.getDay()===0||t.getDay()===6)}
  else if(rep==='weekly')t.setDate(t.getDate()+7);
  else if(rep==='monthly'){const day=t.getDate();t.setDate(1);t.setMonth(t.getMonth()+1);const last=new Date(t.getFullYear(),t.getMonth()+1,0).getDate();t.setDate(Math.min(day,last))}
  else if(rep==='yearly')t.setFullYear(t.getFullYear()+1);
  return t.getFullYear()+'-'+C.pad(t.getMonth()+1)+'-'+C.pad(t.getDate())}
const nowHM=()=>{const n=new Date();return C.pad(n.getHours())+':'+C.pad(n.getMinutes())};
const isLate=l=>!l.done&&isDate(l.date)&&(l.date<today()||(l.date===today()&&l.time&&l.time<nowHM()));
const dayLabel=d=>{if(!isDate(d))return'Sem data';const t=today();if(d===t)return'Hoje';if(d===C.add(t,1))return'Amanhã';if(d===C.add(t,-1))return'Ontem';
  const dt=new Date(d+'T12:00:00');const w=dt.toLocaleDateString('pt-BR',{weekday:'short'}).replace('.','');return w.charAt(0).toUpperCase()+w.slice(1)+', '+C.brDate(d).slice(0,5)+(d.slice(0,4)!==t.slice(0,4)?'/'+d.slice(0,4):'')};
function waText(l){return'⏰ *Lembrete'+(l.prio?' importante':'')+'*: '+l.title+(isDate(l.date)?'\n📅 '+dayLabel(l.date)+(l.time?' às '+l.time:''):'')+(l.notes?'\n'+l.notes:'')}
function waHref(l){const tel=C.waLink(cfg().tel);return tel?tel+'?text='+encodeURIComponent(waText(l)):''}

function mount(v){
  root=v;
  v.innerHTML='<div class="page"><div class="ph"><div><h1>Lembretes <em>Xará</em></h1><p>Escreva o lembrete, escolha o dia e a hora. Os que repetem voltam sozinhos quando você conclui.</p></div><div class="acts"><button class="btn" data-act="cfg">'+ic('wa')+'WhatsApp do Xará</button><button class="btn primary big" data-act="new">'+ic('plus')+'Novo lembrete</button></div></div>'+
    '<form class="card lb-quick" id="lbQ" autocomplete="off"><input class="inp" id="lbT" placeholder="Lembrar de… (Enter para salvar)" aria-label="Novo lembrete"><input class="inp" type="date" id="lbD" aria-label="Dia"><input class="inp" type="time" id="lbH" aria-label="Hora"><select class="inp" id="lbR" aria-label="Repetir">'+REP.map(([k,l])=>'<option value="'+k+'">'+l+'</option>').join('')+'</select><button class="btn primary" type="submit">'+ic('plus')+'Adicionar</button></form>'+
    '<div class="stats" id="lbStats"></div>'+
    '<div class="tools"><label class="search">'+ic('search')+'<input class="inp" id="lbS" type="search" placeholder="Buscar lembrete…" autocomplete="off"></label><label class="lb-tg"><input type="checkbox" id="lbDone"'+(V.showDone?' checked':'')+'> Mostrar concluídos</label></div>'+
    '<div id="lbBody"></div></div><button class="fab" data-act="new" aria-label="Novo lembrete">'+ic('plus')+'</button>';
  $('lbD').value=today();$('lbS').value=V.q;
  $('lbS').oninput=()=>{V.q=$('lbS').value;render()};
  $('lbDone').onchange=()=>{V.showDone=$('lbDone').checked;render()};
  $('lbQ').onsubmit=e=>{e.preventDefault();const t=$('lbT').value.trim();if(!t){$('lbT').focus();return}
    const n=LB.put({id:C.newId('lb'),title:t,date:isDate($('lbD').value)?$('lbD').value:'',time:/^\d\d:\d\d$/.test($('lbH').value)?$('lbH').value:'',rep:$('lbR').value,prio:0,done:false,created:Date.now()});
    $('lbT').value='';$('lbH').value='';$('lbR').value='';$('lbT').focus();C.toast('Lembrete salvo'+(n.date?' para '+dayLabel(n.date).toLowerCase()+(n.time?' às '+n.time:''):''),'Desfazer',()=>LB.del(n.id))};
  v.onclick=onClick;
  render();
}
function onClick(e){
  if(C.cur!=='lembretes')return;
  if(e.target.closest('a[href]'))return;
  const a=e.target.closest('[data-act]');
  if(a){const k=a.dataset.act;if(k==='new'){openEdit(null);return}if(k==='cfg'){openCfg();return}}
  const ck=e.target.closest('[data-done]');if(ck){toggleDone(ck.dataset.done);return}
  const st=e.target.closest('[data-star]');if(st){const l=LB.get(st.dataset.star);if(l)LB.put({...l,prio:l.prio?0:1});return}
  const cp=e.target.closest('[data-copy]');if(cp){const l=LB.get(cp.dataset.copy);if(l)C.copy(waText(l));return}
  const it=e.target.closest('[data-lb]');if(it)openEdit(it.dataset.lb);
}
function toggleDone(id){const l=LB.get(id);if(!l)return;const prev=C.clean(l);
  if(!l.done&&l.rep&&isDate(l.date)){let nd=nextDate(l.date,l.rep);while(nd<today()&&l.rep!=='yearly')nd=nextDate(nd,l.rep);LB.put({...l,date:nd,lastDone:today()});C.toast('Feito! Próximo: '+dayLabel(nd).toLowerCase()+(l.time?' às '+l.time:''),'Desfazer',()=>LB.put(prev));return}
  LB.put({...l,done:!l.done,doneAt:l.done?'':today()});if(!l.done)C.toast('Lembrete concluído','Desfazer',()=>LB.put(prev))}
function render(){
  if(C.cur!=='lembretes'||!root)return;
  const all=LB.all();const t=today();const q=C.norm(V.q);
  const open=all.filter(l=>!l.done);
  const late=open.filter(isLate),hoje=open.filter(l=>l.date===t),semana=open.filter(l=>isDate(l.date)&&l.date>t&&l.date<=C.add(t,7));
  $('lbStats').innerHTML='<div class="card stat"><small>Atrasados</small><b class="'+(late.length?'neg':'')+'">'+late.length+'</b><span>passaram do dia ou da hora</span></div>'+
    '<div class="card stat"><small>Hoje</small><b>'+hoje.length+'</b><span>'+(hoje.filter(l=>l.time).length)+' com hora marcada</span></div>'+
    '<div class="card stat"><small>Próximos 7 dias</small><b>'+semana.length+'</b><span>a partir de amanhã</span></div>'+
    '<div class="card stat"><small>Repetem</small><b>'+open.filter(l=>l.rep).length+'</b><span>'+(cfg().tel?'WhatsApp do Xará: '+esc(cfg().tel):'WhatsApp do Xará não informado')+'</span></div>';
  const list=all.filter(l=>(V.showDone||!l.done)&&(!q||C.norm([l.title,l.notes].join(' ')).includes(q)));
  const key=l=>(isDate(l.date)?l.date:'9999-99-99')+' '+(l.time||'99:99');
  const groups=[['late','Atrasados',l=>!l.done&&isLate(l)],['hoje','Hoje',l=>!l.done&&l.date===t&&!isLate(l)],['amanha','Amanhã',l=>!l.done&&l.date===C.add(t,1)],
    ['semana','Nos próximos dias',l=>!l.done&&isDate(l.date)&&l.date>C.add(t,1)&&l.date<=C.add(t,7)],['depois','Mais para frente',l=>!l.done&&isDate(l.date)&&l.date>C.add(t,7)],['sem','Sem data',l=>!l.done&&!isDate(l.date)],['feitos','Concluídos',l=>l.done]];
  const used=new Set();let h='';
  for(const[k,lab,f]of groups){const ls=list.filter(l=>!used.has(l.id)&&f(l));ls.forEach(l=>used.add(l.id));if(!ls.length)continue;
    ls.sort(k==='feitos'?(a,b)=>String(b.doneAt||'').localeCompare(String(a.doneAt||'')):(a,b)=>(b.prio||0)-(a.prio||0)||key(a).localeCompare(key(b)));
    h+='<section class="lb-g lb-'+k+'"><h2>'+lab+' <span class="kn">'+ls.length+'</span></h2><div class="card lb-list">'+ls.slice(0,k==='feitos'?40:500).map(item).join('')+'</div></section>'}
  $('lbBody').innerHTML=h||'<div class="card empty"><h3>'+(all.length?'Nada por aqui':'Nenhum lembrete ainda')+'</h3><span>'+(all.length?'Tente outra busca ou mostre os concluídos.':'Escreva acima o que o Xará precisa lembrar e tecle Enter.')+'</span></div>';
}
function item(l){const wa=waHref(l);const lt=isLate(l);
  return '<div class="lb-it'+(l.done?' done':'')+(lt?' late':'')+'" data-lb="'+esc(l.id)+'"><button class="lb-ck" data-done="'+esc(l.id)+'" aria-label="'+(l.done?'Reabrir':'Concluir')+'">'+(l.done?ic('check'):'')+'</button>'+
    '<div class="lb-tx"><b>'+esc(l.title)+'</b>'+(l.notes?'<small>'+esc(l.notes)+'</small>':'')+'<div class="lb-meta">'+
    (isDate(l.date)?'<span class="lb-when">'+ic('clock')+esc(dayLabel(l.date))+(l.time?' · '+esc(l.time):'')+'</span>':'')+(l.rep?'<span class="lb-rep">↻ '+esc(REPN[l.rep]||'')+'</span>':'')+(l.done&&l.doneAt?'<span>Concluído em '+esc(C.brDate(l.doneAt))+'</span>':'')+'</div></div>'+
    '<div class="lb-ac"><button class="icon sm lb-star'+(l.prio?' on':'')+'" data-star="'+esc(l.id)+'" title="Importante" aria-label="Importante">'+ic('star')+'</button>'+
    (wa?'<a class="icon sm" href="'+esc(wa)+'" target="_blank" rel="noopener" title="Mandar para o Xará no WhatsApp" aria-label="Mandar no WhatsApp">'+ic('wa')+'</a>':'<button class="icon sm" data-copy="'+esc(l.id)+'" title="Copiar texto para o WhatsApp" aria-label="Copiar texto">'+ic('copy')+'</button>')+'</div></div>'}

function openEdit(id){const x=id?LB.get(id):null;const v=x||{date:today(),time:'',rep:'',prio:0};
  C.modal({title:x?'Editar lembrete':'Novo lembrete',sub:x&&x.done?'Concluído em '+C.brDate(x.doneAt||today()):'Lembretes Xará',body:
    '<label class="f">Lembrar de<input class="inp" id="leT" value="'+esc(v.title||'')+'" placeholder="Ex.: Pagar o DAS"></label>'+
    '<label class="f">Detalhes <span class="note" style="font-weight:500">(opcional)</span><textarea class="inp" id="leN" rows="3">'+esc(v.notes||'')+'</textarea></label>'+
    '<div class="row3"><label class="f">Dia<input class="inp" type="date" id="leD" value="'+esc(v.date||'')+'"></label><label class="f">Hora<input class="inp" type="time" id="leH" value="'+esc(v.time||'')+'"></label><label class="f">Repetir<select class="inp" id="leR">'+REP.map(([k,l])=>'<option value="'+k+'"'+(k===(v.rep||'')?' selected':'')+'>'+l+'</option>').join('')+'</select></label></div>'+
    '<label class="lb-tg"><input type="checkbox" id="leP"'+(v.prio?' checked':'')+'> Marcar como importante ★</label>',
    foot:(x?'<button class="btn danger" id="leDel" style="margin-right:auto">Excluir</button>':'')+(x&&waHref(x)?'<a class="btn" href="'+esc(waHref(x))+'" target="_blank" rel="noopener">'+ic('wa')+'WhatsApp</a>':'')+'<button class="btn" data-close>Cancelar</button><button class="btn primary" id="leS">Salvar</button>'});
  $('leS').onclick=()=>{const title=$('leT').value.trim();if(!title){C.toast('Escreva o lembrete');$('leT').focus();return}
    const d={title,notes:$('leN').value.trim(),date:isDate($('leD').value)?$('leD').value:'',time:/^\d\d:\d\d$/.test($('leH').value)?$('leH').value:'',rep:$('leR').value,prio:$('leP').checked?1:0};
    if(d.rep&&!d.date)d.date=today();
    const prev=x?C.clean(x):null;const n=LB.put(x?{...x,...d}:{id:C.newId('lb'),...d,done:false,created:Date.now()});C.hide('ovGen');
    C.toast(x?'Lembrete atualizado':'Lembrete salvo','Desfazer',()=>{if(prev)LB.put(prev);else LB.del(n.id)})};
  if(x)$('leDel').onclick=()=>C.confirmDel('este lembrete',()=>{const prev=C.clean(x);LB.del(x.id);C.hide('ovGen');C.toast('Lembrete excluído','Desfazer',()=>LB.put(prev))});
}
function openCfg(){const g=cfg();
  C.modal({title:'WhatsApp do Xará',sub:'Com o número salvo, cada lembrete ganha um botão que abre o WhatsApp com o texto pronto para ele.',body:
    '<label class="f">WhatsApp<input class="inp" id="lcT" inputmode="tel" value="'+esc(g.tel||'')+'" placeholder="(54) 99999-9999"></label>',
    foot:'<button class="btn" data-close>Cancelar</button><button class="btn primary" id="lcS">Salvar</button>'});
  $('lcS').onclick=()=>{CFG.set({...g,tel:$('lcT').value.trim()});C.hide('ovGen');C.toast('WhatsApp do Xará salvo');render()}}

/* aviso na tela quando chega a hora (com a Central aberta) */
const warned=new Set();
function tick(){const t=today(),hm=nowHM();for(const l of LB.all()){if(l.done||l.date!==t||!l.time||l.time>hm)continue;const k=l.id+'|'+l.date+'|'+l.time;if(warned.has(k))continue;warned.add(k);
  if(l.time<C.pad(Math.max(0,new Date().getHours()-1))+':'+C.pad(new Date().getMinutes()))continue;
  C.toast('⏰ '+l.title,'Concluir',()=>toggleDone(l.id))}
  badge()}
setInterval(tick,30000);setTimeout(tick,4000);
function badge(){const el=$('n-lembretes');if(el){const t=today();const n=LB.all().filter(l=>!l.done&&isDate(l.date)&&l.date<=t).length;el.textContent=n?String(n):''}}

/* aparece na Agenda e na Visão geral */
C.lembItems=()=>LB.all().filter(l=>!l.done&&isDate(l.date)).map(l=>({id:'l:'+l.id,ref:l.id,src:'lemb',title:'⏰ '+l.title,client:'',date:l.date,endDate:l.date,allDay:!l.time,start:l.time||'09:00',end:l.time?C.pad(Math.min(23,+l.time.slice(0,2)+(+l.time.slice(3)>=30?1:0)))+':'+(+l.time.slice(3)>=30?'00':'30'):'09:30',color:'#f6871f',tag:'LEMB',done:false}));
C.EDIT=C.EDIT||{};C.EDIT.lemb=id=>openEdit(id);
C.lembResumo=()=>{const t=today();const o=LB.all().filter(l=>!l.done);return{late:o.filter(isLate).length,hoje:o.filter(l=>l.date===t).length,total:o.length}};

const css=document.createElement('style');css.textContent=`
.lb-quick{display:grid;grid-template-columns:minmax(0,1fr) 150px 110px 170px auto;gap:8px;padding:10px;margin-bottom:14px;align-items:center}
.lb-tg{display:inline-flex;align-items:center;gap:8px;font-size:14px;color:var(--muted);cursor:pointer;white-space:nowrap}
.lb-g{margin-top:18px}.lb-g h2{font-size:15px;margin:0 0 8px;display:flex;align-items:center;gap:8px}.lb-g h2 .kn{font-size:12px;color:var(--muted);background:var(--raised);border-radius:99px;padding:1px 8px}
.lb-late h2{color:var(--red)}.lb-hoje h2{color:var(--accent)}
.lb-list{padding:4px 0}
.lb-it{display:flex;align-items:flex-start;gap:12px;padding:10px 14px;border-bottom:1px solid var(--line);cursor:pointer}.lb-it:last-child{border-bottom:0}.lb-it:hover{background:var(--raised)}
.lb-ck{flex:none;width:24px;height:24px;border-radius:50%;border:2px solid var(--muted);display:grid;place-items:center;margin-top:1px;color:#fff}
.lb-ck:hover{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 18%,transparent)}.lb-ck svg{width:14px;height:14px;stroke-width:3}
.lb-it.done .lb-ck{background:var(--green);border-color:var(--green)}.lb-it.done .lb-tx b{text-decoration:line-through;color:var(--muted)}
.lb-tx{flex:1;min-width:0;display:grid;gap:3px}.lb-tx b{font-size:15px;font-weight:600;line-height:1.35}.lb-tx small{color:var(--muted);font-size:13px;white-space:pre-line}
.lb-meta{display:flex;gap:10px;flex-wrap:wrap;font-size:12px;color:var(--muted)}.lb-when{display:inline-flex;align-items:center;gap:4px}.lb-when svg{width:13px;height:13px}
.lb-it.late .lb-when{color:var(--red);font-weight:600}.lb-rep{color:#f6871f}
.lb-ac{display:flex;gap:2px;flex:none}.lb-star svg{width:17px;height:17px}.lb-star.on{color:#f6b73c}.lb-star.on svg{fill:currentColor}
@media (max-width:820px){.lb-quick{grid-template-columns:1fr 1fr}.lb-quick #lbT{grid-column:1/-1}.lb-quick button{grid-column:1/-1}}`;
document.head.appendChild(css);
C.ICON.lembretes=C.ICON.clock;
C.area('lembretes',{title:'Lembretes Xará',mount,render,leave(){root=null}});
C.on('data',badge);
})();
