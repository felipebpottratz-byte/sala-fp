/* Central FP · Visão geral, Briefings, Pauta, Hotéis, Agências */
(function(){
const {$,esc,parse,add,today,cap,isDate,mob,LS,ic,money,num}=C;
const SHEET_URL='https://docs.google.com/spreadsheets/d/10w04i3UKLSZ-4FbquSZ3Bnt7dcsnfXC5ywIk-GFIF88/edit';
const opt=(list,sel,first)=>(first!=null?'<option value="">'+esc(first)+'</option>':'')+list.map(v=>'<option'+(v===sel?' selected':'')+'>'+esc(v)+'</option>').join('');
const clientOpts=(sel,first)=>opt(C.CLIENTS.map(c=>c[0]),sel,first);
const MT=C.S.meetings,TK=C.S.tasks;

/* ---------- Visão geral ---------- */
function imount(v){
  const t=today();const its=C.A?C.A.itemsFor(t):[];
  const mo=t.slice(0,7);
  const postsM=C.S.posts.all().filter(p=>p.date.slice(0,7)===mo).length;
  const pend=TK.all().filter(x=>!x.done).length;
  const hot=(C.D.hoteis.data&&C.D.hoteis.data.rows||[]).length,ag=(C.D.agencias.data&&C.D.agencias.data.rows||[]).length;
  let week=0;for(let i=0;i<7;i++)week+=C.A.itemsFor(add(t,i)).length;
  const fut=MT.all().filter(m=>m.date>=t&&m.status!=='Arquivada').length;
  const todayH=its.length?its.slice(0,8).map(it=>{const e=it.ev;const timed=!e.allDay&&it.len===0;
    return '<button class="trow" data-id="'+esc(e.id)+'" data-occ="'+it.occ+'" style="--c:'+C.colorOf(e.color)+'"><span class="t">'+(timed?esc(e.start):'Dia')+'</span><i></i><b>'+esc(e.title||'(Sem título)')+'</b></button>'}).join('')+(its.length>8?'<span class="note">+'+(its.length-8)+' na agenda</span>':'')
    :'<p class="note">Nada marcado para hoje. Bom dia para criar.</p>';
  const card=(id,title,desc,k,pk)=>'<a class="acard'+(pk?' pk':'')+'" href="#'+id+'"><span class="ai">'+ic(id)+'</span><b>'+title+'</b><p>'+desc+'</p><span class="k"><span>'+k+'</span>'+ic('right')+'</span></a>';
  v.innerHTML='<div class="page"><section class="hero"><div><h1>Uma central.<br><span>Todos os próximos passos.</span></h1><p>Do planejamento à entrega. Das reuniões às parcerias. Tudo organizado para o teu dia render.</p>'+
    '<div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn primary big" href="#agenda">'+ic('agenda')+'Abrir minha agenda</a><button class="btn big" data-act="newev">'+ic('plus')+'Novo compromisso</button></div></div>'+
    '<div class="today"><h2>Hoje <small>'+esc(C.longDate(t))+'</small></h2>'+todayH+'</div></section>'+
    '<div class="sech"><h2>Teu espaço de trabalho</h2><small>Escolhe por onde começar</small></div><div class="areas">'+
    card('agenda','Agenda','Compromissos e horários, com o Google Agenda junto. Visões de dia, semana, mês e lista.',its.length+' hoje · '+week+' nos próximos 7 dias')+
    card('captacao','Captação de clientes','Funil em kanban dos possíveis clientes, do primeiro contato ao fechamento.',(C.leadsAtivos?C.leadsAtivos():0)+' no funil'+(C.leadsAtrasados&&C.leadsAtrasados()?' · '+C.leadsAtrasados()+' retornos atrasados':''),1)+
    card('propostas','Propostas','Propostas comerciais com teu logotipo, enviadas e acompanhadas.',(C.propostasAbertas?C.propostasAbertas():0)+' em aberto')+
    card('contratos','Contratos','Contratos de prestação de serviço com teu logotipo, salvos na nuvem.',(C.contratosAtivos?C.contratosAtivos():0)+' assinados')+
    card('editorial','Calendário editorial','Planejamento de posts, artes, legendas e aprovações por cliente.',postsM+(postsM===1?' publicação':' publicações')+' este mês',1)+
    card('stories','Stories','As artes de stories de cada cliente, prontas para compartilhar no Instagram.',(C.storiesTodo?C.storiesTodo():0)+' a postar',1)+
    card('briefings','Briefings de reuniões','Pautas, decisões e tarefas com responsáveis e prazos.',MT.map.size+' reuniões · '+fut+' a partir de hoje')+
    card('pauta','Tarefas','Entregas com dia na agenda e seção no cronograma.',pend+(pend===1?' tarefa pendente':' tarefas pendentes'))+
    card('influenciadores','Influenciadores','Cadastro, parceiros por cliente e termo de aceite com cupom comissionado.',(C.influCount?C.influCount():0)+' cadastrados',1)+
    card('disparos','Disparos WhatsApp','Mensagens prontas abertas com um clique, até 30 por dia.','Abrir fila')+
    card('lembretes','Lembretes Xará','Lembretes com dia, hora e repetição, com envio pelo WhatsApp.',(()=>{const r=C.lembResumo?C.lembResumo():{late:0,hoje:0,total:0};return r.hoje+' para hoje'+(r.late?' · '+r.late+' atrasados':'')})())+
    card('objetivos','Objetivos pessoais','Metas com nome e mês para finalizar, divididas em passos.',(C.S.objetivos?C.S.objetivos.all().filter(o=>!o.done).length:0)+' em andamento')+
    card('referencias','Referências','Inspirações, links e imagens para os próximos conteúdos.',C.S.refs.map.size+' referências',1)+
    card('caixa','Financeiro (Caixa)','A planilha de entradas e saídas, separada entre FP e Felipe, com gastos por categoria.',C.caixaSaldo&&C.caixaSaldo()!=null?'Saldo da planilha '+money(C.caixaSaldo()):'Abrir planilha')+
    card('hoteis','Hotéis','Parceiros de hospedagem separados por região e contato.',hot+' registros')+
    card('agencias','Agências','Contatos de guias e agências para manter as parcerias por perto.',ag+' contatos')+
    '</div><p class="foot-note">Dados da planilha importados para edição nesta central. <a class="mlink" href="'+SHEET_URL+'" target="_blank" rel="noopener">'+ic('link')+'Abrir planilha de origem</a> <button class="linkbtn" data-act="install">Instalar como app</button></p></div>';
  v.onclick=e=>{const b=e.target.closest('[data-id]');if(b){C.A.openDetail(b.dataset.id,b.dataset.occ);return}
    const a=e.target.closest('[data-act]');if(!a)return;if(a.dataset.act==='newev'){const nm=Math.min(Math.ceil((C.nowMin()+1)/30)*30,1380);C.A.openForm({date:today(),start:nm,end:nm+60})}else if(a.dataset.act==='install')C.show('ovInstall')};
}
C.area('inicio',{title:'Visão geral',mount:imount,render(){if(C.cur==='inicio')imount($('view'))}});

/* ---------- Briefings de reuniões ---------- */
const MST=['Rascunho','Agendada','Em andamento','Concluída','Arquivada'];
const BF={tab:'mtg',client:'',status:'',q:''};let broot=null;
function allTasks(){const out=[];for(const m of MT.all())(m.tasks||[]).forEach((t,i)=>out.push({...t,i,m}));return out}
function bmount(v){
  v.innerHTML='<div class="page"><div class="ph"><div><h1>Briefings de reuniões<em>.</em></h1><p>Um lugar para ouvir, planejar e definir os próximos passos.</p></div><div class="acts"><button class="btn primary big keep" data-act="newmtg">'+ic('plus')+'Nova reunião</button></div></div>'+
  '<div class="stats" id="bStats"></div><div class="tabs" role="tablist"><button role="tab" data-tab="mtg">Reuniões</button><button role="tab" data-tab="tasks">Tarefas das reuniões</button></div>'+
  '<div class="tools"><select class="inp" id="bClient" aria-label="Cliente">'+clientOpts(BF.client,'Todos os clientes')+'</select><select class="inp" id="bStatus" aria-label="Status">'+opt(MST,BF.status,'Todos os status')+'</select><label class="search">'+ic('search')+'<input class="inp" id="bQ" type="search" placeholder="Buscar reunião ou tarefa..." autocomplete="off"></label></div><div id="bBody"></div></div>'+
  '<button class="fab" data-act="newmtg" aria-label="Nova reunião">'+ic('plus')+'</button>';
  broot=v;
  v.onclick=e=>{
    const tb=e.target.closest('[data-tab]');if(tb){BF.tab=tb.dataset.tab;brender();return}
    const tk=e.target.closest('[data-tk]');if(tk&&e.target.matches('input[type=checkbox]')){const[mid,i]=tk.dataset.tk.split('|');const m=MT.get(mid);if(m){const ts=C.clean(m.tasks||[]);if(ts[+i]){ts[+i].done=e.target.checked;MT.put({...m,tasks:ts})}}return}
    const mb=e.target.closest('[data-mtg]');if(mb){openMtg(MT.get(mb.dataset.mtg));return}
    const a=e.target.closest('[data-act]');if(a&&a.dataset.act==='newmtg')openMtg(null);
  };
  $('bClient').onchange=e=>{BF.client=e.target.value;brender()};$('bStatus').onchange=e=>{BF.status=e.target.value;brender()};
  $('bQ').value=BF.q;$('bQ').oninput=e=>{BF.q=e.target.value;brender()};
  brender();
}
function brender(){
  if(C.cur!=='briefings'||!broot)return;const t=today();
  for(const b of broot.querySelectorAll('[data-tab]'))b.setAttribute('aria-selected',String(b.dataset.tab===BF.tab));
  const tasks=allTasks();const pend=tasks.filter(x=>!x.done);const late=pend.filter(x=>isDate(x.due)&&x.due<t);
  const fut=MT.all().filter(m=>m.date>=t&&m.status!=='Arquivada'&&m.status!=='Concluída').sort((a,b)=>(a.date+(a.start||'')).localeCompare(b.date+(b.start||'')));
  $('bStats').innerHTML='<div class="card stat"><small>Reuniões registradas</small><b>'+MT.map.size+'</b><span>Histórico organizado</span></div><div class="card stat"><small>Tarefas pendentes</small><b>'+pend.length+'</b><span class="'+(late.length?'late':'')+'">'+late.length+' com prazo vencido</span></div><div class="card stat"><small>Reuniões a partir de hoje</small><b>'+fut.length+'</b><span>'+(fut[0]?'Próxima: '+esc(C.shortDate(fut[0].date))+(fut[0].start?' às '+esc(fut[0].start):''):'Agenda livre')+'</span></div>';
  const q=C.norm(BF.q);
  if(BF.tab==='mtg'){
    const list=MT.all().filter(m=>(!BF.client||m.client===BF.client)&&(!BF.status||m.status===BF.status)&&(!q||C.norm([m.title,m.client,m.agenda,m.decisions,m.notes,m.people].join(' ')).includes(q))).sort((a,b)=>(b.date+(b.start||'')).localeCompare(a.date+(a.start||'')));
    $('bBody').innerHTML=list.length?'<div class="mtg">'+list.map(m=>{const D=parse(m.date);const nt=(m.tasks||[]).length,nd=(m.tasks||[]).filter(x=>x.done).length;
      return '<button class="card mi" data-mtg="'+esc(m.id)+'"><span class="dd"><b>'+D.getDate()+'</b><small>'+C.MOS[D.getMonth()].toUpperCase()+' '+D.getFullYear()+'</small></span><span><h3>'+esc(m.title||'(Reunião sem título)')+'</h3><p>'+esc([m.client,m.start?m.start+(m.end?' – '+m.end:''):'',m.place].filter(Boolean).join(' · '))+(nt?' · '+nd+'/'+nt+' tarefas':'')+'</p></span><span class="pill">'+esc(m.status||'Rascunho')+'</span></button>'}).join('')+'</div>'
      :(MT.map.size?'<div class="empty">Nada encontrado com esses filtros.</div>':'<div class="empty"><h3>A próxima boa ideia começa aqui</h3><span>Escolhe o cliente, prepara as pautas e registra o que ficou combinado. Tudo pronto para consultar depois.</span><button class="btn primary" data-act="newmtg">Criar briefing de reunião</button><div class="agsteps"><span class="pill">1 · Define a pauta</span><span class="pill">2 · Registra as decisões</span><span class="pill">3 · Acompanha as tarefas</span></div></div>');
  }else{
    const list=tasks.filter(x=>(!BF.client||x.m.client===BF.client)&&(!q||C.norm([x.text,x.who,x.m.title,x.m.client].join(' ')).includes(q))).sort((a,b)=>(a.done-b.done)||String(a.due||'9999').localeCompare(String(b.due||'9999')));
    $('bBody').innerHTML=list.length?'<div class="card tasklist">'+list.map(x=>'<div class="trw" data-tk="'+esc(x.m.id)+'|'+x.i+'"><input type="checkbox" aria-label="Concluída"'+(x.done?' checked':'')+'><span'+(x.done?' class="done"':'')+'><b>'+esc(x.text||'(Tarefa)')+'</b><small>'+esc([x.m.title,x.m.client,x.who?'Resp.: '+x.who:''].filter(Boolean).join(' · '))+'</small></span><span class="note'+(!x.done&&isDate(x.due)&&x.due<t?' late':'')+'">'+(isDate(x.due)?esc(C.shortDate(x.due)):'Sem prazo')+'</span></div>').join('')+'</div>'
      :'<div class="empty">As tarefas combinadas nas reuniões aparecem aqui.</div>';
  }
}
let MF=null;
function tkRow(t,i){return '<div class="tk" data-i="'+i+'"><input type="checkbox" class="tk-done" aria-label="Feita"'+(t.done?' checked':'')+'><input class="inp tk-text" placeholder="O que precisa ser feito" value="'+esc(t.text||'')+'"><input class="inp tk-who" placeholder="Responsável" value="'+esc(t.who||'')+'"><input type="date" class="inp tk-due" value="'+esc(t.due||'')+'" aria-label="Prazo"><button type="button" class="rowbtn tk-rm" aria-label="Remover">'+ic('x')+'</button></div>'}
function openMtg(m){
  MF={m};const v=m||{};
  const body='<label class="f">Título<input class="inp" id="mTitle" placeholder="Ex.: Alinhamento de dezembro" value="'+esc(v.title||'')+'"></label>'+
  '<div class="row3"><label class="f">Cliente<select class="inp" id="mClient">'+clientOpts(v.client||BF.client||'','Sem cliente')+'</select></label><label class="f">Status<select class="inp" id="mStatus">'+opt(MST,v.status||'Agendada')+'</select></label><label class="f">Data<input type="date" class="inp" id="mDate" value="'+esc(v.date||today())+'"></label></div>'+
  '<div class="row3"><label class="f">Início<input type="time" class="inp" id="mStart" value="'+esc(v.start||'10:00')+'"></label><label class="f">Fim<input type="time" class="inp" id="mEnd" value="'+esc(v.end||'11:00')+'"></label><label class="f">Local ou link<input class="inp" id="mPlace" value="'+esc(v.place||'')+'"></label></div>'+
  '<label class="f">Participantes<input class="inp" id="mPeople" placeholder="Quem participa" value="'+esc(v.people||'')+'"></label>'+
  '<label class="f">Pauta<textarea class="inp" id="mAgenda" rows="4" placeholder="Um assunto por linha">'+esc(v.agenda||'')+'</textarea></label>'+
  '<label class="f">Decisões<textarea class="inp" id="mDec" rows="4" placeholder="O que ficou combinado">'+esc(v.decisions||'')+'</textarea></label>'+
  '<div class="f"><span>Tarefas</span><div class="tklist" id="mTasks">'+(v.tasks||[]).map(tkRow).join('')+'</div><button type="button" class="btn" id="mAddTk" style="justify-self:start">'+ic('plus')+'Adicionar tarefa</button></div>'+
  '<label class="f">Observações<textarea class="inp" id="mNotes" rows="3">'+esc(v.notes||'')+'</textarea></label>';
  const foot=(m?'<button class="btn danger" id="mDel" style="margin-right:auto">Excluir</button>':'')+'<button class="btn" id="mCopy">'+ic('copy')+'Copiar resumo</button><button class="btn" data-close>Cancelar</button><button class="btn primary" id="mSave">Salvar</button>';
  C.modal({title:m?'Briefing da reunião':'Nova reunião',sub:'Pauta, decisões e próximos passos.',body,foot,wide:true});
  if(!(v.tasks||[]).length)$('mTasks').insertAdjacentHTML('beforeend',tkRow({},0));
  $('mAddTk').onclick=()=>{$('mTasks').insertAdjacentHTML('beforeend',tkRow({},$('mTasks').children.length));$('mTasks').lastElementChild.querySelector('.tk-text').focus()};
  $('mTasks').onclick=e=>{const rm=e.target.closest('.tk-rm');if(rm)rm.closest('.tk').remove()};
  const read=()=>({title:$('mTitle').value.trim(),client:$('mClient').value,status:$('mStatus').value,date:isDate($('mDate').value)?$('mDate').value:today(),start:$('mStart').value,end:$('mEnd').value,place:$('mPlace').value.trim(),people:$('mPeople').value.trim(),agenda:$('mAgenda').value.trim(),decisions:$('mDec').value.trim(),notes:$('mNotes').value.trim(),
    tasks:[...$('mTasks').children].map(r=>({text:r.querySelector('.tk-text').value.trim(),who:r.querySelector('.tk-who').value.trim(),due:r.querySelector('.tk-due').value,done:r.querySelector('.tk-done').checked})).filter(x=>x.text)});
  $('mSave').onclick=()=>{const d=read();const prev=m?C.clean(m):null;const n=MT.put(m?{...m,...d}:{id:C.newId('m'),...d,created:Date.now()});C.hide('ovGen');C.toast(m?'Reunião atualizada':'Reunião criada','Desfazer',()=>{if(prev)MT.put(prev);else MT.del(n.id)})};
  $('mCopy').onclick=()=>{const d=read();const lines=['Reunião: '+(d.title||'(sem título)'),[d.client,C.brDate(d.date),d.start&&d.start+(d.end?'–'+d.end:''),d.place].filter(Boolean).join(' · ')];
    if(d.people)lines.push('Participantes: '+d.people);if(d.agenda)lines.push('','Pauta:',...d.agenda.split('\n').map(x=>'• '+x));if(d.decisions)lines.push('','Decisões:',d.decisions);
    if(d.tasks.length)lines.push('','Tarefas:',...d.tasks.map(x=>(x.done?'✓ ':'• ')+x.text+(x.who?' ('+x.who+')':'')+(x.due?' até '+C.brDate(x.due):'')));C.copy(lines.join('\n'))};
  if(m)$('mDel').onclick=()=>C.confirmDel('esta reunião',()=>{const prev=C.clean(m);MT.del(m.id);C.hide('ovGen');C.toast('Reunião excluída','Desfazer',()=>MT.put(prev))});
}
C.EDIT=C.EDIT||{};C.EDIT.meeting=id=>{const m=MT.get(id);if(m)openMtg(m)};
C.area('briefings',{title:'Briefings de reuniões',mount:bmount,render:brender,leave(){broot=null}});

/* ---------- Tarefas (antiga Pauta): datas na Agenda, clientes e seção nos Cronogramas ---------- */
const TSEC=[['','Não entra no cronograma'],['acomp','📌 Acompanhamento'],['aprov','📝 Em aprovação'],['orc','💰 Em orçamento'],['aguard','⏳ Aguardando cliente'],['prod','🎨 Em produção'],['fin','✅ Finalizados']];
const TSECN=Object.fromEntries(TSEC);
const PRIO=[['alta','Alta','#ff9f9f'],['media','Média','#e6c86e'],['baixa','Baixa','#8fd19e']];
const PA={f:'pend',client:'',q:''};let proot=null;
function pmount(v){
  v.innerHTML='<div class="page"><div class="ph"><div><h1>Tarefas<em>.</em></h1><p>Cada tarefa com data vai para a Agenda; com cliente e seção, entra sozinha no Cronograma da semana.</p></div><div class="acts"><button class="btn" data-act="csv">'+ic('copy')+'Copiar CSV</button><button class="btn primary big keep" data-act="newtask">'+ic('plus')+'Nova tarefa</button></div></div>'+
  '<div class="stats" id="paStats"></div>'+
  '<div class="tools"><span class="seg" role="tablist"><button role="tab" data-f="pend">Pendentes</button><button role="tab" data-f="today">Hoje</button><button role="tab" data-f="week">7 dias</button><button role="tab" data-f="late">Atrasadas</button><button role="tab" data-f="done">Concluídas</button><button role="tab" data-f="all">Todas</button></span><select class="inp" id="paClient" aria-label="Cliente">'+clientOpts(PA.client,'Todos os clientes')+'</select><label class="search">'+ic('search')+'<input class="inp" id="paQ" type="search" placeholder="Buscar tarefa..." autocomplete="off"></label></div><div id="paBody"></div></div>'+
  '<button class="fab" data-act="newtask" aria-label="Nova tarefa">'+ic('plus')+'</button>';
  proot=v;
  v.onclick=e=>{
    const f=e.target.closest('[data-f]');if(f){PA.f=f.dataset.f;prender();return}
    const ck=e.target.closest('[data-tck]');if(ck){const t=TK.get(ck.dataset.tck);if(t){const k=ck.dataset.k;TK.put({...t,[k]:ck.checked,...(k==='done'&&ck.checked?{doneAt:Date.now()}:{})})}return}
    const ag=e.target.closest('[data-tag]');if(ag){const t=TK.get(ag.dataset.tag);if(t&&isDate(t.date))C.go('agenda',{date:t.date});return}
    const r=e.target.closest('[data-task]');if(r&&!e.target.closest('input')){openTask(TK.get(r.dataset.task));return}
    const a=e.target.closest('[data-act]');if(!a)return;
    if(a.dataset.act==='newtask')openTask(null);
    if(a.dataset.act==='csv'){const rows=[['DIA','HORA','TAREFA','CLIENTES','PRAZO','CRONOGRAMA','PRIORIDADE','FEITO','OBSERVAÇÕES','OK!'],...sortTasks(TK.all()).map(t=>[C.brDate(t.date),t.time||'',t.title,C.clientsOf(t).filter(c=>c!=='Geral').join(' / '),C.brDate(t.due),t.sec?TSECN[t.sec]:'',(PRIO.find(p=>p[0]===t.prio)||['','',''])[1],t.done?'Sim':'',t.notes,t.ok?'Sim':''])];C.copy(rows.map(r=>r.map(x=>'"'+String(x||'').replace(/"/g,'""')+'"').join(',')).join('\n'))}
  };
  $('paClient').onchange=e=>{PA.client=e.target.value;prender()};$('paQ').value=PA.q;$('paQ').oninput=e=>{PA.q=e.target.value;prender()};
  prender();
}
const lim=t=>isDate(t.due)?t.due:(isDate(t.date)?t.date:'');
const isLate=(t,d)=>!t.done&&lim(t)&&lim(t)<d;
const sortTasks=l=>l.sort((a,b)=>(!!a.done-!!b.done)||String(lim(a)||'9999').localeCompare(String(lim(b)||'9999'))||String(a.time||'99').localeCompare(String(b.time||'99'))||(a.created||0)-(b.created||0));
function prender(){
  if(C.cur!=='pauta'||!proot)return;
  for(const b of proot.querySelectorAll('[data-f]'))b.setAttribute('aria-selected',String(b.dataset.f===PA.f));
  const q=C.norm(PA.q);const t=today(),w=add(t,6);const all=TK.all();
  const pend=all.filter(x=>!x.done);
  $('paStats').innerHTML='<div class="card stat"><small>Pendentes</small><b>'+pend.length+'</b><span>'+all.length+' no total</span></div>'+
    '<div class="card stat"><small>Para hoje</small><b>'+pend.filter(x=>x.date===t||x.due===t).length+'</b><span>no dia ou com prazo hoje</span></div>'+
    '<div class="card stat"><small>Atrasadas</small><b class="'+(pend.some(x=>isLate(x,t))?'neg':'')+'">'+pend.filter(x=>isLate(x,t)).length+'</b><span>passaram do prazo</span></div>'+
    '<div class="card stat"><small>No cronograma</small><b>'+pend.filter(x=>x.sec).length+'</b><span>aparecem no texto do cliente</span></div>';
  const inF=x=>{switch(PA.f){case 'pend':return!x.done;case 'done':return!!x.done;case 'late':return isLate(x,t);case 'today':return!x.done&&(x.date===t||x.due===t);case 'week':return!x.done&&((x.date>=t&&x.date<=w)||(x.due>=t&&x.due<=w)||isLate(x,t));default:return true}};
  const list=sortTasks(all.filter(x=>inF(x)&&(!PA.client||C.clientsOf(x).includes(PA.client))&&(!q||C.norm([x.title,C.clientsTxt(x),x.notes].join(' ')).includes(q))));
  const pr=x=>{const p=PRIO.find(y=>y[0]===x.prio);return p?'<span class="pill" style="--c:'+p[2]+'"><i></i>'+p[1]+'</span>':''};
  $('paBody').innerHTML='<div class="tbl-wrap"><div class="tbl-head"><b>'+ic('pauta')+'Tarefas</b><small>'+list.length+' registros</small></div>'+(list.length?'<table class="stack"><thead><tr><th>Dia</th><th>Tarefa</th><th>Clientes</th><th>Prazo</th><th class="hide-m">Cronograma</th><th>Feito</th><th>OK!</th><th></th></tr></thead><tbody>'+
    list.map(x=>{const cs=C.clientsOf(x).filter(c=>c!=='Geral');return '<tr data-task="'+esc(x.id)+'"><td class="nowrap">'+(isDate(x.date)?'<button class="linkbtn" data-tag="'+esc(x.id)+'" title="Abrir na Agenda">'+esc(C.brDate(x.date).slice(0,5))+(x.time?' · '+esc(x.time):'')+'</button>':'—')+'</td>'+
      '<td class="strong'+(x.done?' done':'')+'">'+esc(x.title||'—')+(x.notes?'<div class="note" style="font-weight:400">'+esc(String(x.notes).slice(0,90))+'</div>':'')+'</td>'+
      '<td>'+(cs.length?cs.map(c=>'<span class="pill" style="--c:'+C.clientColor(c)+';margin:1px 2px 1px 0"><i></i>'+esc(c)+'</span>').join(''):'—')+'</td>'+
      '<td class="nowrap'+(isLate(x,t)?' late':'')+'">'+(isDate(x.due)?esc(C.brDate(x.due).slice(0,5)):'—')+' '+pr(x)+'</td>'+
      '<td class="hide-m">'+(x.sec?esc(TSECN[x.done?'fin':x.sec]):'—')+'</td>'+
      '<td><input type="checkbox" data-tck="'+esc(x.id)+'" data-k="done" aria-label="Feito"'+(x.done?' checked':'')+' style="width:20px;height:20px;accent-color:var(--accent)"></td><td><input type="checkbox" data-tck="'+esc(x.id)+'" data-k="ok" aria-label="OK"'+(x.ok?' checked':'')+' style="width:20px;height:20px;accent-color:var(--green)"></td><td><button class="rowbtn" aria-label="Editar">'+ic('edit')+'</button></td></tr>'}).join('')+'</tbody></table>'
    :'<div class="empty"><h3>'+(all.length?'Nada por aqui':'Tudo pronto para começar')+'</h3><span>'+(all.length?'Nenhuma tarefa neste filtro.':'Crie uma tarefa com dia, cliente e seção do cronograma.')+'</span><button class="btn primary" data-act="newtask">Adicionar tarefa</button></div>')+'</div>'+
    '<p class="foot-note">Tarefas com dia aparecem na Agenda (com horário, no horário certo). Com cliente e seção, entram no Cronograma do cliente; quando marcadas como feitas, vão para ✅ Finalizados.</p>';
}
function openTask(x,pre){
  const v=x||pre||{};
  C.modal({title:x?'Editar tarefa':'Nova tarefa',sub:'Dia na Agenda, clientes e seção do Cronograma.',body:
    '<label class="f">Tarefa<input class="inp" id="tTitle" value="'+esc(v.title||'')+'" placeholder="O que precisa ser entregue"></label>'+
    '<div class="row3"><label class="f">Dia na agenda<input type="date" class="inp" id="tDate" value="'+esc(v.date!=null?v.date:today())+'"></label><label class="f">Horário <small class="note">(opcional)</small><input type="time" class="inp" id="tTime" value="'+esc(v.time||'')+'"></label><label class="f">Prazo final<input type="date" class="inp" id="tDue" value="'+esc(v.due||'')+'"></label></div>'+
    '<div class="f"><span>Clientes <small class="note" style="font-weight:500">(toque para marcar um ou vários)</small></span>'+C.chipsHTML('tClients',C.clientsOf(v).filter(c=>c!=='Geral'&&c))+'</div>'+
    '<div class="row2"><label class="f">Seção no cronograma<select class="inp" id="tSec">'+TSEC.map(([k,l])=>'<option value="'+k+'"'+((v.sec||'')===k?' selected':'')+'>'+esc(l)+'</option>').join('')+'</select></label><label class="f">Prioridade<select class="inp" id="tPrio"><option value="">—</option>'+PRIO.map(p=>'<option value="'+p[0]+'"'+(v.prio===p[0]?' selected':'')+'>'+p[1]+'</option>').join('')+'</select></label></div>'+
    '<label class="f">Observações<textarea class="inp" id="tNotes">'+esc(v.notes||'')+'</textarea></label>'+
    '<div style="display:flex;gap:18px"><label class="check"><input type="checkbox" id="tDone"'+(v.done?' checked':'')+'> Feito</label><label class="check"><input type="checkbox" id="tOk"'+(v.ok?' checked':'')+'> OK!</label></div>',
    foot:(x?'<button class="btn danger" id="tDel" style="margin-right:auto">Excluir</button>':'')+'<button class="btn" data-close>Cancelar</button><button class="btn primary" id="tSave">Salvar</button>',sm:false});
  C.chipsBind('tClients');
  $('tSave').onclick=()=>{const title=$('tTitle').value.trim();if(!title){C.toast('Escreva a tarefa');$('tTitle').focus();return}
    const cs=C.chipsRead('tClients');
    const d={title,date:isDate($('tDate').value)?$('tDate').value:'',time:$('tTime').value||'',due:isDate($('tDue').value)?$('tDue').value:'',clients:cs,client:cs[0]||'',sec:$('tSec').value,prio:$('tPrio').value,notes:$('tNotes').value.trim(),done:$('tDone').checked,ok:$('tOk').checked};
    const prev=x?C.clean(x):null;const n=TK.put(x?{...x,...d}:{id:C.newId('t'),...d,created:Date.now()});C.hide('ovGen');C.toast(x?'Tarefa atualizada':'Tarefa criada'+(d.date?' · está na Agenda':''),'Desfazer',()=>{if(prev)TK.put(prev);else TK.del(n.id)})};
  if(x)$('tDel').onclick=()=>C.confirmDel('esta tarefa',()=>{const prev=C.clean(x);TK.del(x.id);C.hide('ovGen');C.toast('Tarefa excluída','Desfazer',()=>TK.put(prev))});
}
C.EDIT.task=id=>{const t=TK.get(id);if(t)openTask(t)};
C.newTask=pre=>openTask(null,pre);
C.area('pauta',{title:'Tarefas',mount:pmount,render:prender,leave(){proot=null}});

/* ---------- planilhas: utilidades ---------- */
const waitData=k=>'<div class="empty"><h3>'+(C.sync==='connecting'?'Carregando a planilha…':'A planilha ainda não está aqui')+'</h3><span>'+(C.sync==='cloud'||C.sync==='connecting'?'Os dados importados aparecem assim que a Central sincronizar.':'Os dados ficam no banco da Central. Abra pelo Claude para carregar.')+'</span></div>';
function updDoc(k,fn){const cur=C.clean(C.D[k].data||{rows:[]});if(!Array.isArray(cur.rows))cur.rows=[];const prev=C.clean(cur);fn(cur);C.D[k].set(cur);return prev}

/* ---------- Hotéis ---------- */
const HO={region:'',q:''};let hroot=null;
function hmount(v){
  v.innerHTML='<div class="page"><div class="ph"><div><h1>Hotéis<em>.</em></h1><p>Teus parceiros de hospedagem, organizados por região.</p></div><div class="acts"><button class="btn" data-act="csv">'+ic('copy')+'Copiar CSV</button><button class="btn primary big keep" data-act="newhotel">'+ic('plus')+'Novo hotel</button></div></div>'+
  '<div class="tools"><label class="search">'+ic('search')+'<input class="inp" id="hoQ" type="search" placeholder="Buscar por nome, endereço ou referência..." autocomplete="off"></label><select class="inp" id="hoRegion" aria-label="Região"></select></div><div id="hoBody"></div></div>'+
  '<button class="fab" data-act="newhotel" aria-label="Novo hotel">'+ic('plus')+'</button>';
  hroot=v;
  v.onclick=e=>{if(e.target.closest('a'))return;const r=e.target.closest('[data-hotel]');if(r){openHotel(r.dataset.hotel);return}
    const a=e.target.closest('[data-act]');if(!a)return;if(a.dataset.act==='newhotel')openHotel(null);
    if(a.dataset.act==='csv'){const d=C.D.hoteis.data;if(!d)return;C.copy([['Hotel','Região','Endereço','Referência','Telefone','Responsável','Cupom'],...d.rows.map(h=>[h.n,h.r,h.e,h.ref,h.t,h.resp,h.cup])].map(r=>r.map(x=>'"'+String(x||'').replace(/"/g,'""')+'"').join(',')).join('\n'))}};
  $('hoRegion').onchange=e=>{HO.region=e.target.value;hrender()};$('hoQ').value=HO.q;$('hoQ').oninput=e=>{HO.q=e.target.value;hrender()};
  hrender();
}
function regionsOf(d){const s=[...(d.regions||[])];for(const h of d.rows)if(h.r&&!s.includes(h.r))s.push(h.r);return s}
const telCell=t=>{const w=C.waLink(t);return t?(w?'<a class="mlink" href="'+esc(w)+'" target="_blank" rel="noopener" title="Abrir no WhatsApp">'+ic('wa')+esc(t)+'</a>':esc(t)):'—'};
function hrender(){
  if(C.cur!=='hoteis'||!hroot)return;const d=C.D.hoteis.data;
  if(!d||!Array.isArray(d.rows)){$('hoBody').innerHTML=waitData('hoteis');$('hoRegion').innerHTML='<option value="">Todas as regiões</option>';return}
  const regs=regionsOf(d).slice().sort((a,b)=>a.localeCompare(b,'pt-BR'));
  $('hoRegion').innerHTML='<option value="">Todas as regiões</option>'+regs.map(r=>'<option'+(r===HO.region?' selected':'')+'>'+esc(r)+'</option>').join('');
  const q=C.norm(HO.q);const list=d.rows.filter(h=>(!HO.region||h.r===HO.region)&&(!q||C.norm([h.n,h.e,h.ref,h.t,h.resp,h.cup,h.r].join(' ')).includes(q)));
  $('hoBody').innerHTML='<div class="tbl-wrap"><div class="tbl-head"><b>'+ic('hoteis')+'Hotéis</b><small>'+list.length+' registros</small></div><table><thead><tr><th>Hotel</th><th>Região</th><th class="hide-m">Endereço</th><th class="hide-m">Referência</th><th>Telefone</th><th class="hide-m">Responsável</th><th class="hide-m">Cupom</th><th></th></tr></thead><tbody>'+
    list.map(h=>'<tr data-hotel="'+esc(h.id)+'"><td class="strong">'+esc(h.n||'—')+'</td><td class="nowrap">'+esc(C.title(h.r||''))+'</td><td class="hide-m">'+esc(h.e||'—')+'</td><td class="hide-m">'+esc(h.ref||'—')+'</td><td>'+telCell(h.t)+'</td><td class="hide-m">'+esc(h.resp||'—')+'</td><td class="hide-m">'+esc(h.cup||'—')+'</td><td><button class="rowbtn" aria-label="Editar">'+ic('edit')+'</button></td></tr>').join('')+
    '</tbody></table>'+(list.length?'':'<div class="empty">Nenhum hotel encontrado.</div>')+'</div>';
}
function openHotel(id){
  const d=C.D.hoteis.data||{rows:[],regions:[]};const h=id?d.rows.find(x=>x.id===id):null;const v=h||{};
  C.modal({title:h?'Editar hotel':'Novo hotel',sub:'Parceiro de hospedagem.',body:
    '<div class="row2"><label class="f">Hotel<input class="inp" id="hN" value="'+esc(v.n||'')+'"></label><label class="f">Região<input class="inp" id="hR" list="regList" value="'+esc(v.r||HO.region||'')+'"><datalist id="regList">'+regionsOf(d).map(r=>'<option value="'+esc(r)+'">').join('')+'</datalist></label></div>'+
    '<div class="row2"><label class="f">Endereço<input class="inp" id="hE" value="'+esc(v.e||'')+'"></label><label class="f">Referência<input class="inp" id="hRef" value="'+esc(v.ref||'')+'"></label></div>'+
    '<div class="row3"><label class="f">Telefone<input class="inp" id="hT" inputmode="tel" value="'+esc(v.t||'')+'"></label><label class="f">Responsável<input class="inp" id="hResp" value="'+esc(v.resp||'')+'"></label><label class="f">Cupom<input class="inp" id="hCup" value="'+esc(v.cup||'')+'"></label></div>',
    foot:(h?'<button class="btn danger" id="hDel" style="margin-right:auto">Excluir</button>':'')+'<button class="btn" data-close>Cancelar</button><button class="btn primary" id="hSave">Salvar</button>'});
  $('hSave').onclick=()=>{const row={n:$('hN').value.trim().toUpperCase(),r:$('hR').value.trim().toUpperCase(),e:$('hE').value.trim(),ref:$('hRef').value.trim(),t:$('hT').value.trim(),resp:$('hResp').value.trim(),cup:$('hCup').value.trim()};
    for(const k of Object.keys(row))if(!row[k])delete row[k];
    const prev=updDoc('hoteis',doc=>{if(!doc.regions)doc.regions=[];if(row.r&&!doc.regions.includes(row.r))doc.regions.push(row.r);const i=h?doc.rows.findIndex(x=>x.id===h.id):-1;
      if(i>=0)doc.rows[i]={id:h.id,...row};else{let at=-1;for(let j=0;j<doc.rows.length;j++)if(doc.rows[j].r===row.r)at=j;const n={id:C.newId('h'),...row};if(at>=0)doc.rows.splice(at+1,0,n);else doc.rows.push(n)}});
    C.hide('ovGen');C.toast(h?'Hotel atualizado':'Hotel adicionado','Desfazer',()=>C.D.hoteis.set(prev))};
  if(h)$('hDel').onclick=()=>C.confirmDel('este hotel',()=>{const prev=updDoc('hoteis',doc=>{doc.rows=doc.rows.filter(x=>x.id!==h.id)});C.hide('ovGen');C.toast('Hotel excluído','Desfazer',()=>C.D.hoteis.set(prev))});
}
C.area('hoteis',{title:'Hotéis',mount:hmount,render:hrender,leave(){hroot=null}});

/* ---------- Agências ---------- */
const AG={q:'',kind:''};let aroot=null;
const kindOfAg=n=>/GUIA/.test(n)?'guia':(/GRUPO/.test(n)?'grupo':(/TUR|TURISMO|VIAGE|AG[EÊ]NCIA/.test(n)?'agencia':'contato'));
function amount(v){
  v.innerHTML='<div class="page"><div class="ph"><div><h1>Agências<em>.</em></h1><p>Contatos de guias e agências para manter as parcerias por perto.</p></div><div class="acts"><button class="btn" data-act="csv">'+ic('copy')+'Copiar CSV</button><button class="btn primary big keep" data-act="newag">'+ic('plus')+'Novo contato</button></div></div>'+
  '<div class="tools"><label class="search">'+ic('search')+'<input class="inp" id="agQ" type="search" placeholder="Buscar nome ou telefone..." autocomplete="off"></label><span class="seg" role="tablist"><button role="tab" data-k="">Todos</button><button role="tab" data-k="guia">Guias</button><button role="tab" data-k="grupo">Grupos</button><button role="tab" data-k="agencia">Agências</button></span></div><div id="agBody"></div></div>'+
  '<button class="fab" data-act="newag" aria-label="Novo contato">'+ic('plus')+'</button>';
  aroot=v;
  v.onclick=e=>{if(e.target.closest('a'))return;const k=e.target.closest('[data-k]');if(k){AG.kind=k.dataset.k;arender();return}
    const r=e.target.closest('[data-ag]');if(r){openAg(r.dataset.ag);return}
    const a=e.target.closest('[data-act]');if(!a)return;if(a.dataset.act==='newag')openAg(null);
    if(a.dataset.act==='csv'){const d=C.D.agencias.data;if(!d)return;C.copy([['NOME','TELEFONE CELULAR'],...d.rows.map(x=>[x.n,x.t])].map(r=>r.map(x=>'"'+String(x||'').replace(/"/g,'""')+'"').join(',')).join('\n'))}};
  $('agQ').value=AG.q;$('agQ').oninput=e=>{AG.q=e.target.value;arender()};
  arender();
}
function arender(){
  if(C.cur!=='agencias'||!aroot)return;const d=C.D.agencias.data;
  for(const b of aroot.querySelectorAll('[data-k]'))b.setAttribute('aria-selected',String(b.dataset.k===AG.kind));
  if(!d||!Array.isArray(d.rows)){$('agBody').innerHTML=waitData('agencias');return}
  const q=C.norm(AG.q),qd=AG.q.replace(/\D/g,'');
  const list=d.rows.filter(x=>(!AG.kind||kindOfAg(x.n||'')===AG.kind)&&(!q||C.norm(x.n).includes(q)||(qd.length>=3&&String(x.t||'').replace(/\D/g,'').includes(qd))));
  $('agBody').innerHTML='<div class="tbl-wrap"><div class="tbl-head"><b>'+ic('agencias')+'Agências</b><small>'+list.length+' contatos</small></div><table><thead><tr><th>Nome</th><th>Telefone celular</th><th class="hide-m">Observações</th><th></th></tr></thead><tbody>'+
    list.map(x=>'<tr data-ag="'+esc(x.id)+'"><td class="strong">'+esc(x.n||'—')+'</td><td>'+telCell(x.t)+'</td><td class="hide-m">'+esc(x.o||'')+'</td><td><button class="rowbtn" aria-label="Editar">'+ic('edit')+'</button></td></tr>').join('')+
    '</tbody></table>'+(list.length?'':'<div class="empty">Nenhum contato encontrado.</div>')+'</div><p class="foot-note">Toque no telefone para abrir a conversa no WhatsApp.</p>';
}
function openAg(id){
  const d=C.D.agencias.data||{rows:[]};const x=id?d.rows.find(r=>r.id===id):null;const v=x||{};
  C.modal({title:x?'Editar contato':'Novo contato',sub:'Guia, grupo ou agência.',sm:true,body:
    '<label class="f">Nome<input class="inp" id="aN" value="'+esc(v.n||'')+'"></label><label class="f">Telefone celular<input class="inp" id="aT" inputmode="tel" value="'+esc(v.t||'')+'" placeholder="54 99999-9999"></label><label class="f">Observações<input class="inp" id="aO" value="'+esc(v.o||'')+'"></label>',
    foot:(x?'<button class="btn danger" id="aDel" style="margin-right:auto">Excluir</button>':'')+'<button class="btn" data-close>Cancelar</button><button class="btn primary" id="aSave">Salvar</button>'});
  $('aSave').onclick=()=>{const row={n:$('aN').value.trim().toUpperCase(),t:$('aT').value.trim(),o:$('aO').value.trim()};if(!row.o)delete row.o;
    const prev=updDoc('agencias',doc=>{const i=x?doc.rows.findIndex(r=>r.id===x.id):-1;if(i>=0)doc.rows[i]={id:x.id,...row};else doc.rows.push({id:C.newId('a'),...row})});
    C.hide('ovGen');C.toast(x?'Contato atualizado':'Contato adicionado','Desfazer',()=>C.D.agencias.set(prev))};
  if(x)$('aDel').onclick=()=>C.confirmDel('este contato',()=>{const prev=updDoc('agencias',doc=>{doc.rows=doc.rows.filter(r=>r.id!==x.id)});C.hide('ovGen');C.toast('Contato excluído','Desfazer',()=>C.D.agencias.set(prev))});
}
C.area('agencias',{title:'Agências',mount:amount,render:arender,leave(){aroot=null}});
})();
