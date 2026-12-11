/* Central FP · Disparador de WhatsApp: fila com 1 clique, até 30 mensagens por dia */
(function(){
const {$,esc,ic,today}=C;
const CT=C.S.wacontatos=new C.Store('wacontatos',{valid:x=>!!(x&&x.tel)});
const CFG=C.D.disparosCfg=new C.DocStore('disparosCfg','config/disparos');
const DEF={limit:30,camp:'',campName:'',msg:'Oi, {primeiro_nome}! Tudo bem? 😊\n\n',lista:'',daily:{}};
const cfg=()=>{const d={...DEF,...(CFG.data||{})};d.daily=d.daily||{};return d};
const setCfg=patch=>CFG.set({...cfg(),...patch});
const digits=s=>String(s||'').replace(/\D/g,'');
const first=n=>String(n||'').trim().split(/\s+/)[0]||'';
const fill=(msg,c)=>String(msg||'').replace(/\{primeiro_nome\}/gi,first(c.nome)).replace(/\{nome\}/gi,String(c.nome||'').trim()).replace(/\{lista\}/gi,c.lista||'').trim();
const sentToday=()=>{const d=cfg().daily;return +d[today()]||0};
const limit=()=>Math.max(1,Math.min(200,+cfg().limit||30));
const left=()=>Math.max(0,limit()-sentToday());
const listas=()=>[...new Set(CT.all().map(c=>c.lista).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
function queue(){const k=cfg();if(!k.camp)return[];return CT.all().filter(c=>!c.optout&&!(c.sent&&c.sent[k.camp])&&(!k.lista||c.lista===k.lista)&&C.waLink(c.tel)).sort((a,b)=>(a.created||0)-(b.created||0)||String(a.nome).localeCompare(String(b.nome)))}
function sentIn(camp){return CT.all().filter(c=>c.sent&&c.sent[camp]>0)}

const V={tab:'fila'};let root=null;
function mount(v){
  root=v;
  v.innerHTML='<div class="page" style="max-width:1300px"><div class="ph"><div><h1>Disparos <em>WhatsApp</em></h1><p>Uma mensagem pronta por contato, aberta no WhatsApp com um clique. No máximo <b id="dLim">30</b> por dia.</p></div>'+
    '<div class="acts"><button class="btn" data-act="import">'+ic('plus')+'Colar contatos</button><button class="btn primary big" data-act="newct">'+ic('plus')+'Novo contato</button></div></div>'+
    '<div class="stats" id="dStats"></div><div class="tabs" role="tablist"><button role="tab" data-tab="fila">Campanha e fila</button><button role="tab" data-tab="ct">Contatos <span class="n" id="dN"></span></button></div><div id="dBody"></div></div>';
  v.onclick=onClick;
  v.oninput=e=>{if(e.target.id==='dMsg'){const p=$('dPrev');if(p){const q=queue()[0]||{nome:'Maria Silva',lista:'Clientes'};p.textContent=fill(e.target.value,q)}}if(e.target.id==='dQ'){V.q=e.target.value;renderBody()}};
  v.onchange=e=>{if(e.target.id==='dMsg')setCfg({msg:e.target.value});if(e.target.id==='dLista'){setCfg({lista:e.target.value})}if(e.target.id==='dLimit'){setCfg({limit:Math.max(1,Math.min(200,parseInt(e.target.value,10)||30))})}};
  render();
}
function render(){
  if(C.cur!=='disparos'||!root)return;
  const ae=document.activeElement;if(ae&&ae.id==='dMsg'){renderStats();return}
  for(const b of root.querySelectorAll('[data-tab]'))b.setAttribute('aria-selected',String(b.dataset.tab===V.tab));
  $('dN').textContent=CT.map.size||'';$('dLim').textContent=limit();
  renderStats();renderBody();
}
function renderStats(){
  const k=cfg();const q=queue();const n=sentToday(),L=limit();
  $('dStats').innerHTML='<div class="card stat"><small>Enviadas hoje</small><b class="'+(n>=L?'neg':'')+'">'+n+' / '+L+'</b><div class="dbar"><i style="width:'+Math.min(100,n/L*100)+'%"></i></div></div>'+
    '<div class="card stat"><small>Na fila da campanha</small><b>'+q.length+'</b><span>'+(k.camp?(q.length?'~'+Math.ceil(q.length/L)+' dia(s) para terminar':'campanha concluída'):'crie uma campanha')+'</span></div>'+
    '<div class="card stat"><small>Enviadas na campanha</small><b>'+(k.camp?sentIn(k.camp).length:0)+'</b><span>'+esc(k.campName||'—')+'</span></div>'+
    '<div class="card stat"><small>Contatos</small><b>'+CT.map.size+'</b><span>'+CT.all().filter(c=>c.optout).length+' não querem receber</span></div>';
}
function renderBody(){
  const el=$('dBody');const k=cfg();
  if(V.tab==='fila'){
    const q=queue();const L=left();
    const head=!k.camp?'<div class="card empty"><h3>Comece uma campanha</h3><span>Dê um nome, escreva a mensagem e a Central monta a fila com os seus contatos.</span><button class="btn primary" data-act="newcamp">'+ic('send')+'Nova campanha</button></div>':
      '<div class="dgrid"><div class="card" style="padding:16px;display:grid;gap:12px;align-content:start">'+
      '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><h3 style="margin:0">'+esc(k.campName||'Campanha')+'</h3><button class="linkbtn" data-act="newcamp">Nova campanha</button></div>'+
      '<label class="f">Mensagem <span class="note" style="font-weight:500">use {primeiro_nome} ou {nome}</span><textarea class="inp" id="dMsg" rows="7">'+esc(k.msg||'')+'</textarea></label>'+
      '<div class="row2"><label class="f">Enviar para<select class="inp" id="dLista"><option value="">Todos os contatos</option>'+listas().map(l=>'<option'+(l===k.lista?' selected':'')+'>'+esc(l)+'</option>').join('')+'</select></label><label class="f">Limite por dia<input class="inp" id="dLimit" type="number" min="1" max="200" value="'+limit()+'"></label></div>'+
      '<div class="f"><span>Prévia para '+esc(q[0]?q[0].nome:'o próximo contato')+'</span><pre class="dprev" id="dPrev">'+esc(fill(k.msg,q[0]||{nome:'Maria Silva'}))+'</pre></div>'+
      '<p class="note">Mande só para quem conhece você ou a agência. Muitas mensagens para desconhecidos podem fazer o WhatsApp bloquear o número.</p></div>'+
      '<div style="display:grid;gap:12px;align-content:start">'+
      (q.length?(L?'<button class="btn big wa dnext" data-act="next">'+ic('wa')+'Enviar para '+esc(q[0].nome)+' <small>'+L+' restantes hoje</small></button>':'<div class="card dlimit"><b>Limite de '+limit()+' mensagens de hoje atingido.</b><span>A fila continua amanhã de onde parou.</span></div>'):'<div class="card dlimit"><b>Fila vazia.</b><span>Todos os contatos desta campanha já receberam.</span></div>')+
      '<div class="tbl-wrap"><div class="tbl-head"><b>'+ic('send')+'Próximos da fila</b><small>'+q.length+' na fila</small></div>'+(q.length?'<table><tbody>'+q.slice(0,40).map((c,i)=>'<tr><td class="nowrap note">'+(i+1)+'</td><td class="strong">'+esc(c.nome||'(sem nome)')+(c.lista?'<div class="note" style="font-weight:400">'+esc(c.lista)+'</div>':'')+'</td><td class="nowrap">'+esc(c.tel)+'</td><td style="text-align:right;white-space:nowrap"><button class="linkbtn" data-skip="'+esc(c.id)+'">Pular</button> <button class="btn wa" data-send="'+esc(c.id)+'"'+(L?'':' disabled')+'>'+ic('wa')+'Enviar</button></td></tr>').join('')+'</tbody></table>':'<div class="empty">Ninguém na fila.</div>')+'</div>'+
      (sentIn(k.camp).length?'<details class="card" style="padding:12px 16px"><summary style="cursor:pointer;font-weight:600">Já enviados nesta campanha ('+sentIn(k.camp).length+')</summary><div class="dsent">'+sentIn(k.camp).sort((a,b)=>b.sent[k.camp]-a.sent[k.camp]).map(c=>'<span>'+esc(c.nome)+' · '+esc(C.stamp(c.sent[k.camp]))+' <button class="linkbtn" data-unsend="'+esc(c.id)+'">voltar à fila</button></span>').join('')+'</div></details>':'')+
      '</div></div>';
    el.innerHTML=head;return;
  }
  const qq=C.norm(V.q||'');
  const list=CT.all().filter(c=>!qq||C.norm([c.nome,c.tel,c.lista,c.obs].join(' ')).includes(qq)).sort((a,b)=>String(a.nome).localeCompare(String(b.nome),'pt-BR'));
  el.innerHTML='<div class="tools"><label class="search">'+ic('search')+'<input class="inp" id="dQ" type="search" placeholder="Buscar contato…" autocomplete="off" value="'+esc(V.q||'')+'"></label><button class="btn" data-act="import">'+ic('plus')+'Colar lista</button><button class="btn" data-act="influ">'+ic('users')+'Trazer influenciadores</button></div>'+
    (list.length?'<div class="tbl-wrap"><table><thead><tr><th>Nome</th><th>WhatsApp</th><th class="hide-m">Lista</th><th>Recebe?</th><th></th></tr></thead><tbody>'+list.map(c=>'<tr data-ct="'+esc(c.id)+'" style="cursor:pointer"><td class="strong">'+esc(c.nome||'(sem nome)')+'</td><td class="nowrap">'+esc(c.tel)+(C.waLink(c.tel)?'':' <span class="pill" style="--c:#ff9f9f"><i></i>número inválido</span>')+'</td><td class="hide-m">'+esc(c.lista||'—')+'</td><td>'+(c.optout?'<span class="pill" style="--c:#ff9f9f"><i></i>Não</span>':'<span class="pill" style="--c:#8fd19e"><i></i>Sim</span>')+'</td><td><button class="rowbtn" aria-label="Editar">'+ic('edit')+'</button></td></tr>').join('')+'</tbody></table></div>'
      :'<div class="card empty"><h3>Nenhum contato'+(qq?' encontrado':'')+'</h3><span>Cole uma lista no formato <b>Nome; telefone; lista</b> (uma pessoa por linha) ou traga os influenciadores.</span><button class="btn primary" data-act="import">Colar contatos</button></div>');
}
function bump(){const k=cfg();const d={};const t=today();for(const[day,n]of Object.entries(k.daily))if(day>=C.add(t,-30))d[day]=n;d[t]=(+d[t]||0)+1;setCfg({daily:d})}
function send(c){
  if(!c)return;if(!left()){C.toast('Limite de '+limit()+' mensagens de hoje atingido');return}
  const k=cfg();const base=C.waLink(c.tel);if(!base){C.toast('Número inválido: '+c.tel);return}
  window.open(base+'?text='+encodeURIComponent(fill(k.msg,c)),'_blank','noopener');
  CT.put({...c,sent:{...(c.sent||{}),[k.camp]:Date.now()}});bump();
  C.toast('Aberto no WhatsApp de '+(c.nome||c.tel)+'. Toque em enviar lá.','Não enviei',()=>{const x=C.clean(CT.get(c.id));if(x&&x.sent){delete x.sent[k.camp];CT.put(x);const kk=cfg();const d={...kk.daily};d[today()]=Math.max(0,(+d[today()]||0)-1);setCfg({daily:d})}});
}
function onClick(e){
  const t=e.target;
  const tb=t.closest('[data-tab]');if(tb){V.tab=tb.dataset.tab;render();return}
  const sd=t.closest('[data-send]');if(sd){send(CT.get(sd.dataset.send));return}
  const sk=t.closest('[data-skip]');if(sk){const c=CT.get(sk.dataset.skip);const k=cfg();if(c)CT.put({...c,sent:{...(c.sent||{}),[k.camp]:-1}});C.toast('Pulado nesta campanha');return}
  const us=t.closest('[data-unsend]');if(us){const c=C.clean(CT.get(us.dataset.unsend));if(c&&c.sent){delete c.sent[cfg().camp];CT.put(c)}return}
  const r=t.closest('[data-ct]');if(r){openCt(CT.get(r.dataset.ct));return}
  const a=t.closest('[data-act]');if(!a)return;
  switch(a.dataset.act){
    case 'next':send(queue()[0]);break;
    case 'newct':openCt(null);break;
    case 'import':openImport();break;
    case 'influ':importInflu();break;
    case 'newcamp':openCamp();break;
  }
}
function openCamp(){
  const k=cfg();
  C.modal({title:'Nova campanha',sub:'A fila recomeça com todos os contatos da lista escolhida.',body:
    '<label class="f">Nome da campanha<input class="inp" id="cName" placeholder="Ex.: Convite cardápio de Natal"></label>'+
    '<label class="f">Mensagem <span class="note" style="font-weight:500">use {primeiro_nome} ou {nome}</span><textarea class="inp" id="cMsg" rows="7">'+esc(k.msg||DEF.msg)+'</textarea></label>'+
    '<label class="f">Enviar para<select class="inp" id="cLista"><option value="">Todos os contatos</option>'+listas().map(l=>'<option>'+esc(l)+'</option>').join('')+'</select></label>',
    foot:'<button class="btn" data-close>Cancelar</button><button class="btn primary" id="cGo">'+ic('send')+'Criar fila</button>'});
  $('cGo').onclick=()=>{const name=$('cName').value.trim()||'Campanha de '+C.brDate(today());const msg=$('cMsg').value;if(!msg.trim()){C.toast('Escreva a mensagem');return}
    setCfg({camp:C.newId('cp'),campName:name,msg,lista:$('cLista').value});C.hide('ovGen');V.tab='fila';C.toast('Campanha criada · '+queue().length+' na fila');render()};
}
function openCt(x){
  const v=x||{};
  C.modal({sm:true,title:x?'Editar contato':'Novo contato',body:
    '<label class="f">Nome<input class="inp" id="kN" value="'+esc(v.nome||'')+'"></label><label class="f">WhatsApp (com DDD)<input class="inp" id="kT" inputmode="tel" value="'+esc(v.tel||'')+'" placeholder="(54) 99999-9999"></label>'+
    '<label class="f">Lista<input class="inp" id="kL" list="dListas" value="'+esc(v.lista||'')+'" placeholder="Ex.: Clientes, Influenciadores, Hotéis"><datalist id="dListas">'+listas().map(l=>'<option value="'+esc(l)+'">').join('')+'</datalist></label>'+
    '<label class="f">Observação<input class="inp" id="kO" value="'+esc(v.obs||'')+'"></label><label class="check"><input type="checkbox" id="kX"'+(v.optout?' checked':'')+'> Pediu para não receber mensagens</label>',
    foot:(x?'<button class="btn danger" id="kDel" style="margin-right:auto">Excluir</button>':'')+'<button class="btn" data-close>Cancelar</button><button class="btn primary" id="kSave">Salvar</button>'});
  $('kSave').onclick=()=>{const tel=$('kT').value.trim();if(!C.waLink(tel)){C.toast('Confira o número com DDD');return}
    const dup=CT.all().find(c=>c.id!==v.id&&digits(c.tel).slice(-11)===digits(tel).slice(-11));if(dup){C.toast('Esse número já está com '+(dup.nome||'outro contato'));return}
    CT.put({...(x||{id:C.newId('w'),created:Date.now(),sent:{}}),nome:$('kN').value.trim(),tel,lista:$('kL').value.trim(),obs:$('kO').value.trim(),optout:$('kX').checked});C.hide('ovGen');C.toast(x?'Contato salvo':'Contato adicionado')};
  if(x)$('kDel').onclick=()=>C.confirmDel('o contato '+(x.nome||x.tel),()=>{const prev=C.clean(x);CT.del(x.id);C.hide('ovGen');C.toast('Contato excluído','Desfazer',()=>CT.put(prev))});
}
function addMany(rows,lista){
  const have=new Set(CT.all().map(c=>digits(c.tel).slice(-11)));let n=0,dup=0,bad=0;const base=Date.now();
  rows.forEach((r,i)=>{if(!C.waLink(r.tel)){bad++;return}const key=digits(r.tel).slice(-11);if(have.has(key)){dup++;return}have.add(key);
    CT.put({id:C.newId('w'),nome:r.nome||'',tel:r.tel,lista:r.lista||lista||'',obs:r.obs||'',sent:{},optout:false,created:base+i});n++});
  return{n,dup,bad};
}
function openImport(){
  C.modal({title:'Colar contatos',sub:'Uma pessoa por linha: Nome; telefone; lista (a lista é opcional). Também aceita colar colunas de uma planilha.',body:
    '<textarea class="inp" id="iTxt" rows="10" placeholder="Maria Silva; 54 99999-1111; Clientes\nJoão Souza; (54) 98888-2222"></textarea><label class="f">Lista para quem vier sem lista<input class="inp" id="iL" list="dListas2" placeholder="Ex.: Clientes"><datalist id="dListas2">'+listas().map(l=>'<option value="'+esc(l)+'">').join('')+'</datalist></label>',
    foot:'<button class="btn" data-close>Cancelar</button><button class="btn primary" id="iGo">Adicionar</button>'});
  $('iGo').onclick=()=>{const rows=$('iTxt').value.split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{const p=l.split(/\t|;|,(?=\s*[\d(+])/).map(x=>x.trim());
      let tel=p.find(x=>digits(x).length>=10)||'';const rest=p.filter(x=>x!==tel);return{nome:rest[0]||'',tel,lista:rest[1]||''}});
    const r=addMany(rows,$('iL').value.trim());C.hide('ovGen');C.toast(r.n+' contato(s) adicionado(s)'+(r.dup?' · '+r.dup+' repetido(s)':'')+(r.bad?' · '+r.bad+' sem número válido':''))};
}
function importInflu(){
  const infs=C.INFLU?C.INFLU.all():[];const rows=infs.filter(i=>C.waLink(i.tel)).map(i=>({nome:i.nome,tel:i.tel,lista:'Influenciadores'}));
  if(!rows.length){C.toast('Nenhum influenciador com WhatsApp cadastrado');return}
  const r=addMany(rows,'Influenciadores');C.toast(r.n?r.n+' influenciador(es) na lista "Influenciadores"':'Os influenciadores já estão nos contatos');if(C.cur!=='disparos'){V.tab='ct';C.go('disparos')}
}
C.DISP={importInflu};
const css=document.createElement('style');css.textContent=`
.dgrid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:16px;align-items:start}
.dprev{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;background:#0f1a14;border:1px solid #23362a;border-radius:12px;padding:12px 14px;color:var(--text)}
.dnext{min-height:58px;font-size:16px;display:flex;gap:10px;justify-content:center}.dnext small{font-weight:500;opacity:.75}
.dlimit{padding:16px;display:grid;gap:4px}.dlimit span{color:var(--muted);font-size:13px}
.dbar{height:6px;border-radius:99px;background:var(--raised);margin-top:8px;overflow:hidden}.dbar i{display:block;height:100%;background:#25d366}
.dsent{display:grid;gap:4px;margin-top:10px;font-size:13px;color:var(--muted)}
.btn.wa[disabled]{opacity:.45;cursor:not-allowed}
@media (max-width:900px){.dgrid{grid-template-columns:minmax(0,1fr)}}`;
document.head.appendChild(css);
C.ICON.disparos=C.ICON.wa;
C.area('disparos',{title:'Disparos WhatsApp',mount,render,leave(){root=null}});
C.on('data',()=>{const el=$('n-disparos');if(el){const n=cfg().camp?queue().length:0;el.textContent=n?String(n):''}});
})();
