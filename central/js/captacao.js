/* Central FP · Captação de clientes: funil em kanban (arrastar entre etapas) */
(function(){
const {$,esc,ic,today}=C;
const LD=C.S.leads=new C.Store('leads',{valid:x=>!!(x&&x.nome)});
const ETAPAS=[['novo','Novo lead','#8db8ee'],['contato','Primeiro contato','#bba0e1'],['reuniao','Reunião marcada','#e6c86e'],['proposta','Proposta enviada','#f0a875'],['negoc','Negociação','#e89aa6'],['ganho','Fechado','#8fd19e'],['perdido','Perdido','#9a928b']];
const EN=Object.fromEntries(ETAPAS.map(e=>[e[0],e]));
const ORIGENS=['Indicação','Instagram','Prospecção ativa','WhatsApp','Site','Evento','Outro'];
const V={q:'',origem:''};let root=null;
const etapaOf=l=>EN[l.etapa]?l.etapa:'novo';
const late=l=>l.proxData&&l.proxData<today()&&!['ganho','perdido'].includes(etapaOf(l));
const val=l=>C.num(l.valor)||0;

function mount(v){
  root=v;
  v.innerHTML='<div class="page wide-page"><div class="ph"><div><h1>Captação <em>de clientes</em></h1><p>Teu funil de possíveis clientes. Arraste o cartão para a próxima etapa.</p></div><div class="acts"><button class="btn primary big" data-act="new">'+ic('plus')+'Novo lead</button></div></div>'+
    '<div class="stats" id="lStats"></div>'+
    '<div class="tools"><label class="search">'+ic('search')+'<input class="inp" id="lQ" type="search" placeholder="Buscar lead, contato, segmento…" autocomplete="off"></label>'+
    '<select class="inp" id="lO" style="width:auto"><option value="">Todas as origens</option>'+ORIGENS.map(o=>'<option>'+o+'</option>').join('')+'</select></div>'+
    '<div class="kb" id="kb"></div></div>'+
    '<button class="fab" data-act="new" aria-label="Novo lead">'+ic('plus')+'</button>';
  $('lQ').value=V.q;$('lO').value=V.origem;
  $('lQ').oninput=()=>{V.q=$('lQ').value;render()};
  $('lO').onchange=()=>{V.origem=$('lO').value;render()};
  v.onclick=onClick;
  const kb=$('kb');kb.addEventListener('pointerdown',dragStart);
  render();
}
function onClick(e){
  if(C.cur!=='captacao'||Date.now()-justDragged<300)return;
  const a=e.target.closest('[data-act]');if(a&&a.dataset.act==='new'){open(null,{etapa:a.dataset.etapa||'novo'});return}
  if(e.target.closest('a[href]'))return;
  const mv=e.target.closest('[data-mv]');if(mv){const l=LD.get(mv.dataset.mv);if(l)C.choose('Mover “'+l.nome+'” para…',ETAPAS.filter(x=>x[0]!==etapaOf(l)).map(x=>[x[0],x[1]]),k=>moveTo(l.id,k));return}
  const c=e.target.closest('[data-ld]');if(c)open(LD.get(c.dataset.ld));
}
function render(){
  if(C.cur!=='captacao'||!root)return;
  const all=LD.all();const q=C.norm(V.q);
  const ativos=all.filter(l=>!['ganho','perdido'].includes(etapaOf(l)));
  const mes=today().slice(0,7);const ganhosMes=all.filter(l=>etapaOf(l)==='ganho'&&String(l.fechadoEm||'').slice(0,7)===mes);
  const fech=all.filter(l=>['ganho','perdido'].includes(etapaOf(l)));const taxa=fech.length?Math.round(fech.filter(l=>etapaOf(l)==='ganho').length/fech.length*100):0;
  $('lStats').innerHTML='<div class="card stat"><small>No funil</small><b>'+ativos.length+'</b><span>leads em andamento</span></div>'+
    '<div class="card stat"><small>Valor em negociação</small><b>'+C.money(ativos.reduce((s,l)=>s+val(l),0))+'</b><span>soma dos valores estimados</span></div>'+
    '<div class="card stat"><small>Fechados no mês</small><b class="pos">'+ganhosMes.length+'</b><span>'+C.money(ganhosMes.reduce((s,l)=>s+val(l),0))+'</span></div>'+
    '<div class="card stat"><small>Retornos atrasados</small><b class="'+(ativos.some(late)?'neg':'')+'">'+ativos.filter(late).length+'</b><span>conversão '+taxa+'% dos fechados</span></div>';
  const list=all.filter(l=>(!V.origem||l.origem===V.origem)&&(!q||C.norm([l.nome,l.contato,l.segmento,l.notes,l.prox,l.insta].join(' ')).includes(q)));
  $('kb').innerHTML=ETAPAS.map(([k,lab,cor])=>{
    const ls=list.filter(l=>etapaOf(l)===k).sort((a,b)=>(late(b)-late(a))||String(a.proxData||'9999').localeCompare(String(b.proxData||'9999'))||(b.moved||b.created||0)-(a.moved||a.created||0));
    const tot=ls.reduce((s,l)=>s+val(l),0);
    return '<section class="kcol" data-etapa="'+k+'" style="--c:'+cor+'"><header><i></i><b>'+lab+'</b><span class="kn">'+ls.length+'</span>'+(tot?'<small>'+C.money(tot)+'</small>':'')+'</header>'+
      '<div class="klist">'+ls.map(card).join('')+'</div><button class="kadd" data-act="new" data-etapa="'+k+'">'+ic('plus')+'Adicionar</button></section>'}).join('');
}
function card(l){
  const wa=C.waLink(l.tel);
  return '<article class="kc'+(late(l)?' late':'')+'" data-ld="'+esc(l.id)+'"><div class="kc-t"><b>'+esc(l.nome)+'</b>'+(val(l)?'<span class="kc-v">'+C.money(val(l))+'</span>':'')+'</div>'+
    ((l.contato||l.segmento)?'<small class="kc-s">'+esc([l.contato,l.segmento].filter(Boolean).join(' · '))+'</small>':'')+
    (l.prox||l.proxData?'<div class="kc-p">'+ic('clock')+'<span>'+(l.proxData?'<b>'+esc(C.brDate(l.proxData).slice(0,5))+'</b> ':'')+esc(l.prox||'Retornar')+'</span></div>':'')+
    '<div class="kc-f">'+(l.origem?'<span class="pill sm">'+esc(l.origem)+'</span>':'<span></span>')+'<span class="kc-a">'+
    (wa?'<a class="icon sm" href="'+esc(wa)+'" target="_blank" rel="noopener" title="WhatsApp" aria-label="WhatsApp">'+ic('wa')+'</a>':'')+
    '<button class="icon sm" data-mv="'+esc(l.id)+'" title="Mover de etapa" aria-label="Mover de etapa">'+ic('arrow')+'</button></span></div></article>';
}
function moveTo(id,k){const l=LD.get(id);if(!l||etapaOf(l)===k)return;const prev=C.clean(l);
  const n={...l,etapa:k,moved:Date.now()};if(k==='ganho'&&!l.fechadoEm)n.fechadoEm=today();if(k!=='ganho')delete n.fechadoEm;
  LD.put(n);C.toast('“'+l.nome+'” → '+EN[k][1]+(k==='ganho'?' 🎉':''),'Desfazer',()=>LD.put(prev));
  if(k==='proposta'&&C.newProposta&&!(C.S.propostas&&C.S.propostas.all().some(p=>p.leadId===l.id)))setTimeout(()=>C.choose('Criar a proposta para '+l.nome+' agora?',[['ok','Criar proposta']],()=>C.newProposta({lead:LD.get(id)})),350);
}

/* ---------- arrastar (mouse direto; no celular, segurar o dedo) ---------- */
let dg=null,justDragged=0;
function dragStart(e){
  const c=e.target.closest('.kc');if(!c||e.target.closest('a,button')||e.button>0)return;
  const id=c.dataset.ld;const x0=e.clientX,y0=e.clientY;const touch=e.pointerType!=='mouse';
  dg={id,c,x0,y0,on:false,touch,timer:null,ghost:null,over:null};
  if(touch)dg.timer=setTimeout(()=>{if(dg&&!dg.on)begin(x0,y0)},350);
  window.addEventListener('pointermove',dragMove,{passive:false});window.addEventListener('pointerup',dragEnd);window.addEventListener('pointercancel',dragCancel);
  if(touch)c.addEventListener('touchmove',blockScroll,{passive:false});
}
function blockScroll(e){if(dg&&dg.on)e.preventDefault()}
function begin(x,y){const r=dg.c.getBoundingClientRect();dg.on=true;dg.dx=x-r.left;dg.dy=y-r.top;
  const g=dg.c.cloneNode(true);g.className='kc kghost';g.style.width=r.width+'px';document.body.appendChild(g);dg.ghost=g;dg.c.classList.add('kdrag');
  if(navigator.vibrate)try{navigator.vibrate(10)}catch(_){}place(x,y)}
function place(x,y){if(!dg.ghost)return;dg.ghost.style.transform='translate('+(x-dg.dx)+'px,'+(y-dg.dy)+'px) rotate(2deg)';
  dg.ghost.style.display='none';const el=document.elementFromPoint(x,y);dg.ghost.style.display='';
  const col=el&&el.closest&&el.closest('.kcol');if(dg.over&&dg.over!==col)dg.over.classList.remove('kover');if(col)col.classList.add('kover');dg.over=col;
  const kb=$('kb');if(kb){const r=kb.getBoundingClientRect();if(x<r.left+40)kb.scrollLeft-=14;else if(x>r.right-40)kb.scrollLeft+=14}}
function dragMove(e){if(!dg)return;
  if(!dg.on){const d=Math.hypot(e.clientX-dg.x0,e.clientY-dg.y0);if(dg.touch){if(d>10){clearTimeout(dg.timer);cleanup()}return}if(d>6)begin(e.clientX,e.clientY);else return}
  e.preventDefault();place(e.clientX,e.clientY)}
function dragEnd(){if(!dg)return;const d=dg;if(d.on){justDragged=Date.now();const k=d.over&&d.over.dataset.etapa;cleanup();if(k)moveTo(d.id,k)}else cleanup()}
function dragCancel(){cleanup()}
function cleanup(){if(!dg)return;clearTimeout(dg.timer);if(dg.ghost)dg.ghost.remove();dg.c.classList.remove('kdrag');if(dg.over)dg.over.classList.remove('kover');dg.c.removeEventListener('touchmove',blockScroll);dg=null;
  window.removeEventListener('pointermove',dragMove);window.removeEventListener('pointerup',dragEnd);window.removeEventListener('pointercancel',dragCancel)}

/* ---------- cadastro ---------- */
function open(x,pre){
  const v=x||{etapa:'novo',origem:'',...(pre||{})};
  const props=x&&C.S.propostas?C.S.propostas.all().filter(p=>p.leadId===x.id):[];
  C.modal({title:x?x.nome:'Novo lead',sub:x?'Etapa: '+EN[etapaOf(x)][1]+(x.created?' · cadastrado em '+new Date(x.created).toLocaleDateString('pt-BR'):''):'Um possível cliente para acompanhar no funil.',body:
    '<div class="row2"><label class="f">Empresa ou nome<input class="inp" id="lN" value="'+esc(v.nome||'')+'" placeholder="Ex.: Hotel Serra Azul"></label><label class="f">Pessoa de contato<input class="inp" id="lC" value="'+esc(v.contato||'')+'"></label></div>'+
    '<div class="row2"><label class="f">WhatsApp<input class="inp" id="lT" inputmode="tel" value="'+esc(v.tel||'')+'" placeholder="(54) 99999-9999"></label><label class="f">Instagram<input class="inp" id="lI" value="'+esc(v.insta||'')+'" placeholder="@perfil"></label></div>'+
    '<div class="row3"><label class="f">Segmento<input class="inp" id="lS" value="'+esc(v.segmento||'')+'" placeholder="Restaurante, hotel…"></label><label class="f">Origem<select class="inp" id="lO2"><option value="">—</option>'+ORIGENS.map(o=>'<option'+(o===v.origem?' selected':'')+'>'+o+'</option>').join('')+'</select></label><label class="f">Valor estimado (mês)<input class="inp" id="lV" inputmode="decimal" value="'+esc(v.valor?String(v.valor).replace('.',','):'')+'" placeholder="0,00"></label></div>'+
    '<div class="row2"><label class="f">Etapa<select class="inp" id="lE">'+ETAPAS.map(e=>'<option value="'+e[0]+'"'+(e[0]===etapaOf(v)?' selected':'')+'>'+e[1]+'</option>').join('')+'</select></label><label class="f">Data do próximo passo<input class="inp" type="date" id="lD" value="'+esc(v.proxData||'')+'"></label></div>'+
    '<label class="f">Próximo passo<input class="inp" id="lP" value="'+esc(v.prox||'')+'" placeholder="Ex.: Ligar para marcar reunião"></label>'+
    '<label class="f">Observações<textarea class="inp" id="lNo" rows="3">'+esc(v.notes||'')+'</textarea></label>'+
    (etapaOf(v)==='perdido'||x?'<label class="f">Motivo se perdido <span class="note" style="font-weight:500">(opcional)</span><input class="inp" id="lM" value="'+esc(v.motivo||'')+'" placeholder="Preço, timing, escolheu outra agência…"></label>':'')+
    (props.length?'<div class="f"><span>Propostas</span>'+props.map(p=>'<button type="button" class="linkbtn" data-openprop="'+esc(p.id)+'">'+esc(p.numero+' · '+(p.titulo||'Proposta')+' · '+p.status)+'</button>').join('')+'</div>':''),
    foot:(x?'<button class="btn danger" id="lDel" style="margin-right:auto">Excluir</button>':'')+(x&&C.newProposta?'<button class="btn" id="lProp">'+ic('contratos')+'Criar proposta</button>':'')+'<button class="btn" data-close>Cancelar</button><button class="btn primary" id="lSave">Salvar</button>'});
  const read=()=>{const nome=$('lN').value.trim();if(!nome){C.toast('Escreva o nome do lead');$('lN').focus();return null}
    const etapa=$('lE').value;const d={nome,contato:$('lC').value.trim(),tel:$('lT').value.trim(),insta:$('lI').value.trim(),segmento:$('lS').value.trim(),origem:$('lO2').value,valor:C.num($('lV').value)||0,etapa,proxData:C.isDate($('lD').value)?$('lD').value:'',prox:$('lP').value.trim(),notes:$('lNo').value.trim(),motivo:$('lM')?$('lM').value.trim():''};
    if(!x||etapaOf(x)!==etapa){d.moved=Date.now();if(etapa==='ganho')d.fechadoEm=(x&&x.fechadoEm)||today()}
    if(etapa!=='ganho')d.fechadoEm='';
    const prev=x?C.clean(x):null;const n=LD.put(x?{...x,...d}:{id:C.newId('ld'),...d,created:Date.now()});return{n,prev}};
  $('lSave').onclick=()=>{const r=read();if(!r)return;C.hide('ovGen');C.toast(x?'Lead atualizado':'Lead adicionado em '+EN[r.n.etapa][1],'Desfazer',()=>{if(r.prev)LD.put(r.prev);else LD.del(r.n.id)})};
  if($('lProp'))$('lProp').onclick=()=>{const r=read();if(!r)return;C.hide('ovGen');C.newProposta({lead:r.n})};
  for(const b of document.querySelectorAll('[data-openprop]'))b.onclick=()=>{C.hide('ovGen');C.openProposta&&C.openProposta(b.dataset.openprop)};
  if(x)$('lDel').onclick=()=>C.confirmDel('este lead',()=>{const prev=C.clean(x);LD.del(x.id);C.hide('ovGen');C.toast('Lead excluído','Desfazer',()=>LD.put(prev))});
}
C.leadSetEtapa=(id,k)=>{const l=LD.get(id);if(l&&etapaOf(l)!==k&&!['ganho','perdido'].includes(etapaOf(l))){const n={...l,etapa:k,moved:Date.now()};if(k==='ganho')n.fechadoEm=today();LD.put(n)}};

const css=document.createElement('style');css.textContent=`
.kb{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(250px,1fr);gap:12px;overflow-x:auto;padding-bottom:12px;align-items:start;scroll-snap-type:x proximity;min-height:50vh}
.kcol{background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:10px;display:grid;gap:8px;align-content:start;scroll-snap-align:start;transition:background .12s,border-color .12s}
.kcol.kover{border-color:var(--c);background:color-mix(in srgb,var(--c) 14%,var(--raised))}
.kcol header{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:2px 2px 4px}
.kcol header i{width:10px;height:10px;border-radius:50%;background:var(--c);flex:none}
.kcol header b{font-size:14px}.kcol header .kn{font-size:12px;font-weight:700;color:var(--muted);background:var(--bg);border-radius:99px;padding:1px 8px}
.kcol header small{margin-left:auto;font-size:12px;color:var(--muted);font-weight:600}
.klist{display:grid;gap:8px;min-height:20px}
.kc{background:var(--bg);border:1px solid var(--border);border-left:3px solid var(--c);border-radius:10px;padding:10px 10px 8px;display:grid;gap:5px;cursor:grab;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:pan-x pan-y}
.kc:hover{border-color:color-mix(in srgb,var(--c) 60%,var(--border))}
.kc.late{border-left-color:var(--red)}.kc.kdrag{opacity:.35}
.kghost{position:fixed;left:0;top:0;z-index:999;pointer-events:none;box-shadow:0 14px 30px rgba(0,0,0,.35);cursor:grabbing;--c:var(--accent)}
.kc-t{display:flex;gap:8px;align-items:baseline;justify-content:space-between}.kc-t b{font-size:14px;line-height:1.3}
.kc-v{font-size:12px;font-weight:700;color:var(--green);white-space:nowrap}
.kc-s{color:var(--muted);font-size:12px}
.kc-p{display:flex;gap:6px;align-items:flex-start;font-size:12px;color:var(--muted)}.kc-p svg{width:14px;height:14px;flex:none;margin-top:1px}
.kc.late .kc-p{color:var(--red)}.kc-p b{color:var(--text)}.kc.late .kc-p b{color:var(--red)}
.kc-f{display:flex;align-items:center;justify-content:space-between;gap:6px}.kc-a{display:flex;gap:2px}
.kc-a .icon.sm{width:30px;height:30px}
.pill.sm{font-size:11px;padding:2px 8px}
.kadd{display:flex;align-items:center;gap:6px;justify-content:center;min-height:36px;border-radius:10px;color:var(--muted);font-size:13px;font-weight:600;border:1px dashed var(--border)}
.kadd:hover{color:var(--text);border-color:var(--c)}.kadd svg{width:16px;height:16px}
@media (max-width:820px){.kb{grid-auto-columns:80vw}}`;
document.head.appendChild(css);
C.ICON.captacao=C.ICON.funnel;
C.leadsAtivos=()=>LD.all().filter(l=>!['ganho','perdido'].includes(etapaOf(l))).length;
C.leadsAtrasados=()=>LD.all().filter(late).length;
C.area('captacao',{title:'Captação de clientes',mount,render,leave(){cleanup();root=null}});
C.on('data',()=>{const el=$('n-captacao');if(el){const n=C.leadsAtivos();el.textContent=n?String(n):''}});
})();
