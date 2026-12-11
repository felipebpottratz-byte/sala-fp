/* Central FP · Agenda (dia, semana, mês, lista, repetição) + Google Agenda + itens das outras áreas */
(function(){
const {$,esc,pad,ymd,parse,add,diff,today,toMin,fmtT,nowMin,cap,isDate,colorOf,mob,longDate,shortDate,addMonth,monthStart,LS,ic}=C;
const WD=C.WD,WDS=C.WDS,WD1=C.WD1,MO=C.MO,MOS=C.MOS,COLORS=C.COLORS;
const IC_REP='<svg class="ic" viewBox="0 0 24 24"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/></svg>';
const VIEWS=['day','week','month','list'];
const HR=()=>mob()?56:52;
const ST=C.S.agenda;
const A=C.A={};

/* ---------- Google Agenda ---------- */
const GCOL={'1':'#9fa8e0','2':'#6fcf97','3':'#b072c9','4':'#ee9a93','5':'#f3cf5e','6':'#f2855f','7':'#5bbcef','8':'#9e9e9e','9':'#7b8be0','10':'#4fae7a','11':'#f06b6b'};
const G=C.G={on:LS.get('fpag.g',true),months:{},state:'idle',msg:'',loading:new Set(),force:false};
const hm=d=>pad(d.getHours())+':'+pad(d.getMinutes());
function stripHtml(h){if(!h)return'';try{const s=String(h).replace(/<br\s*\/?>/gi,'\n').replace(/<\/(p|div|tr|li|h\d)>/gi,'\n');const t=new DOMParser().parseFromString(s,'text/html').body.textContent||'';return t.replace(/\n{3,}/g,'\n\n').trim()}catch(e){return String(h)}}
function gnorm(e){
  if(!e||e.status==='cancelled')return null;const s=e.start||{},en=e.end||{};let date,endDate,start='',end='',allDay=false;
  if(s.date){allDay=true;date=s.date;endDate=en.date?add(en.date,-1):date;if(endDate<date)endDate=date}
  else if(s.dateTime){const a=new Date(s.dateTime),b=new Date(en.dateTime||s.dateTime);if(isNaN(a))return null;date=ymd(a);start=hm(a);end=hm(b);
    endDate=b>a?ymd(new Date(b.getTime()-1)):date;if(endDate<date)endDate=date;if(endDate!==date&&end==='00:00'&&b-a<=864e5){endDate=date;end='23:59'}}
  else return null;
  if(!isDate(date))return null;
  return{id:'g:'+e.id,gid:String(e.id||''),rec:String(e.recurringEventId||''),src:'google',title:e.summary||'(Sem título)',date,endDate,allDay,start,end,loc:e.location||'',notes:stripHtml(e.description),link:C.safeUrl(e.htmlLink),color:GCOL[e.colorId]||'#8db8ee',tag:'G'};
}
const ym=s=>s.slice(0,7);
const nextYm=m=>{const d=parse(m+'-01');d.setMonth(d.getMonth()+1);return ymd(d).slice(0,7)};
function gMsg(err){
  const c=err&&err.code;
  if(c==='server_not_connected'||c==='server_not_found')return'Conecte o Google Agenda em claude.ai → Configurações → Conectores.';
  if(c==='needs_reauth')return'Reconecte o Google Agenda em claude.ai → Configurações → Conectores.';
  if(c==='approval_required'||c==='not_in_manifest')return'A Central precisa da sua permissão para ler o Google Agenda.';
  if(c==='selection_required')return'Escolha qual conexão do Google Agenda usar no aviso do Claude.';
  if(c==='blocked_by_policy')return'Sua organização bloqueou o Google Agenda aqui.';
  if(c==='server_unavailable'||c==='upstream_error')return'O Google Agenda não respondeu agora. Tente de novo em instantes.';
  return'Não foi possível ler o Google Agenda agora.';
}
G.ensure=function(from,to){
  if(!G.on)return;let m=ym(from);const last=ym(to);let guard=0;
  while(m<=last&&guard++<14){const rec=G.months[m];if(!G.loading.has(m)&&(!rec||Date.now()-rec.at>5*60e3))G.fetch(m);m=nextYm(m)}
};
G.fetch=async function(m,gesture){
  const mcp=await C.mcpReady;
  if(!mcp){G.state='off';G.msg='O Google Agenda aparece aqui quando a Central é aberta pelo Claude.';G.months[m]={at:Date.now(),items:[]};C.changed('google');return}
  G.loading.add(m);G.state=G.state==='ok'?'ok':'loading';C.changed('google');
  const refresh=G.force||gesture;let token=null;const all=[];
  try{
    for(let i=0;i<6;i++){
      const input={startTime:m+'-01T00:00:00',endTime:nextYm(m)+'-01T00:00:00',pageSize:250,orderBy:'startTime'};if(token)input.pageToken=token;
      const r=await mcp.callTool('Google Calendar','list_events',input,{cache:refresh?{refresh:true,staleTime:120000,gcTime:600000}:{staleTime:120000,gcTime:600000}});
      const p=r&&r.payload&&typeof r.payload==='object'?r.payload:{};
      if(Array.isArray(p.events))all.push(...p.events);token=p.nextPageToken;if(!token)break;
    }
    G.months[m]={at:Date.now(),items:all.map(gnorm).filter(Boolean)};G.state='ok';G.msg='';
  }catch(err){
    G.months[m]={at:Date.now(),items:(G.months[m]&&G.months[m].items)||[]};G.state=err&&err.code||'error';G.msg=gMsg(err);
  }finally{G.loading.delete(m);if(!G.loading.size)G.force=false;C.changed('google')}
};
G.retry=()=>{const ms=Object.keys(G.months);G.months={};G.force=true;const[a,b]=range();G.ensure(a,b);for(const m of ms)if(!G.months[m])G.fetch(m,true)};
G.items=function(){const own=new Set();for(const e of ST.map.values())if(e.gid)own.add(e.gid);const out=[];
  for(const rec of Object.values(G.months))for(const it of rec.items)if(!own.has(it.gid)&&!own.has(it.rec))out.push(it);return out};
G.send=async function(ev,silent){
  const mcp=await C.mcpReady;if(!mcp){if(!silent)C.toast('Abra a Central pelo Claude para enviar ao Google Agenda.');return null}
  const len=spanOf(ev);const endD=add(ev.date,len);
  const input={summary:ev.title||'(Sem título)'};
  if(ev.allDay){input.allDay=true;input.startTime=ev.date+'T00:00:00';input.endTime=add(endD,1)+'T00:00:00'}
  else{input.startTime=ev.date+'T'+(ev.start||'09:00')+':00';input.endTime=endD+'T'+(ev.end||'10:00')+':00'}
  if(ev.loc)input.location=ev.loc;
  const desc=[(C.clientsOf(ev).filter(c=>c!=='Geral').length?(C.clientsOf(ev).length>1?'Clientes: ':'Cliente: ')+C.clientsOf(ev).filter(c=>c!=='Geral').join(', '):''),ev.notes||''].filter(Boolean).join('\n\n');if(desc)input.description=desc;
  const rr=rrule(ev);if(rr)input.recurrenceData=[rr];
  try{
    const r=await mcp.callTool('Google Calendar','create_event',input);
    const p=r&&r.payload&&typeof r.payload==='object'?r.payload:{};const gid=String(p.id||(p.event&&p.event.id)||'');
    const cur=ST.get(ev.id)||ev;ST.put({...cur,gid:gid||'sent'});
    G.months={};G.force=true;const[a,b]=range();G.ensure(a,b);
    if(!silent)C.toast('Enviado para o Google Agenda');return gid;
  }catch(err){
    const c=err&&err.code;
    C.toast(c==='tool_error'?'O Google recusou: '+String(err.message||'').slice(0,90):(c==='approval_required'||c==='not_in_manifest')?'Permita o acesso ao Google Agenda e tente de novo.':(c==='upstream_error'||c==='server_unavailable')?'O Google não confirmou. Confira no Google Agenda antes de enviar de novo.':gMsg(err));
    return null;
  }
};

G.del=async function(eventId,alsoRec){
  const mcp=await C.mcpReady;if(!mcp){C.toast('Abra a Central pelo Claude para mexer no Google Agenda.');return false}
  try{await mcp.callTool('Google Calendar','delete_event',{eventId});
    for(const rec of Object.values(G.months))rec.items=rec.items.filter(it=>it.gid!==eventId&&!(alsoRec&&it.rec===eventId));
    C.changed('google');setTimeout(()=>{G.months={};G.force=true;const[a,b]=range();G.ensure(a,b)},1500);return true}
  catch(err){const c=err&&err.code;
    C.toast(c==='tool_error'?'O Google não deixou excluir: '+String(err.message||'').slice(0,90):(c==='approval_required'||c==='not_in_manifest')?'Permita que a Central exclua no Google Agenda e tente de novo.':(c==='upstream_error'||c==='server_unavailable')?'O Google não confirmou. Atualize a agenda para ver se saiu.':gMsg(err));return false}
};

/* ---------- recorrência ---------- */
function occursOn(ev,d){
  const r=ev.rr;
  if(!r)return d===ev.date;
  if(d<ev.date)return false;
  if(r.until&&d>r.until)return false;
  if(ev.ex&&ev.ex.includes(d))return false;
  const D=parse(d),Sd=parse(ev.date),df=diff(ev.date,d),iv=Math.max(1,r.interval||1);
  switch(r.freq){
    case 'daily':return df%iv===0;
    case 'weekdays':{const w=D.getDay();return w>0&&w<6}
    case 'weekly':{const days=r.days&&r.days.length?r.days:[Sd.getDay()];if(!days.includes(D.getDay()))return false;return Math.floor((df+Sd.getDay())/7)%iv===0}
    case 'monthly':{if(D.getDate()!==Sd.getDate())return false;const m=(D.getFullYear()-Sd.getFullYear())*12+D.getMonth()-Sd.getMonth();return m%iv===0}
    case 'yearly':return D.getDate()===Sd.getDate()&&D.getMonth()===Sd.getMonth()&&(D.getFullYear()-Sd.getFullYear())%iv===0;
  }
  return false;
}
function untilForCount(ev,n){
  const t={...ev,ex:[],rr:{...ev.rr,until:null}};let c=0,d=ev.date;
  for(let i=0;i<40000;i++){if(occursOn(t,d)){c++;if(c>=n)return d}d=add(d,1)}
  return d;
}
const spanOf=ev=>Math.max(0,Math.min(366,diff(ev.date,isDate(ev.endDate)?ev.endDate:ev.date)));
const isTimed=it=>!it.ev.allDay&&it.len===0;
const isDone=it=>it.ev.src?!!it.ev.done:(it.ev.rr?(it.ev.dd||[]).includes(it.occ):!!it.ev.done);
const stM=it=>toMin(it.ev.start);
const enM=it=>Math.max(toMin(it.ev.end),stM(it)+15);

/* ---------- itens das outras áreas ---------- */
const SRC=[['own','Compromissos','#bba0e1'],['google','Google Agenda','#8db8ee'],['post','Publicações','#ee6fa8'],['meeting','Reuniões','#7ccbc4'],['task','Tarefas','#c9b89c'],['lemb','Lembretes Xará','#f6871f']];
const NET={Instagram:'IG',TikTok:'TT',Facebook:'FB',WhatsApp:'WA',Google:'GO',Outras:'+'};
function extItems(){
  const out=[];const sh=S.show;
  if(sh.post)for(const p of C.S.posts.map.values()){const st=p.time||'09:00';out.push({id:'p:'+p.id,ref:p.id,src:'post',title:p.title||'(Post sem título)',client:p.client,date:p.date,endDate:p.date,allDay:false,start:st,end:fmtT(toMin(st)+30),color:C.clientColor(p.client),tag:NET[p.net]||'POST',done:p.status==='Publicado'})}
  if(sh.meeting)for(const m of C.S.meetings.map.values()){if(m.status==='Arquivada')continue;const st=m.start||'';out.push({id:'m:'+m.id,ref:m.id,src:'meeting',title:m.title||'(Reunião)',client:m.client,date:m.date,endDate:m.date,allDay:!st,start:st||'09:00',end:m.end&&toMin(m.end)>toMin(st)?m.end:fmtT(toMin(st||'09:00')+60),color:'#7ccbc4',tag:'REUN',done:m.status==='Concluída'})}
  if(sh.task)for(const t of C.S.tasks.map.values()){if(!isDate(t.date))continue;const tm=/^\d\d:\d\d$/.test(t.time||'');const cs=C.clientsOf(t).filter(c=>c!=='Geral');out.push({id:'t:'+t.id,ref:t.id,src:'task',title:t.title||'(Tarefa)',client:cs[0]||t.client||'',clients:cs,sec:t.sec||'',date:t.date,endDate:t.date,allDay:!tm,start:tm?t.time:'09:00',end:tm?fmtT(toMin(t.time)+(+t.dur||60)):'10:00',color:'#c9b89c',tag:'TAREFA',done:!!t.done})}
  if(sh.lemb!==false&&C.lembItems)out.push(...C.lembItems());
  if(sh.google&&G.on)out.push(...G.items());
  return out;
}
let extCache=null;
function itemsFor(d,all){
  const out=[];
  if(S.show.own)for(const ev of ST.map.values()){
    if(!all&&C.clientsOf(ev).every(c=>S.hidden.has(c)))continue;
    const len=spanOf(ev);
    for(let k=0;k<=len;k++){const o=k?add(d,-k):d;if(occursOn(ev,o)){out.push({ev,occ:o,k,len});break}}
  }
  for(const ev of extCache||(extCache=extItems())){
    if(!all&&ev.client&&C.clientsOf(ev).every(c=>S.hidden.has(c)))continue;
    const len=spanOf(ev);if(d<ev.date||d>add(ev.date,len))continue;
    out.push({ev,occ:ev.date,k:diff(ev.date,d),len});
  }
  out.sort((a,b)=>(isTimed(a)-isTimed(b))||(stM(a)-stM(b))||String(a.ev.title).localeCompare(String(b.ev.title)));
  return out;
}
A.itemsFor=d=>{extCache=null;const r=itemsFor(d,true);extCache=null;return r};
function rrText(ev){
  const r=ev.rr;if(!r)return'';const iv=Math.max(1,r.interval||1);const Sd=parse(ev.date);let s='';
  switch(r.freq){
    case 'daily':s=iv===1?'Todos os dias':'A cada '+iv+' dias';break;
    case 'weekdays':s='Todos os dias úteis (seg. a sex.)';break;
    case 'weekly':{const ds=(r.days&&r.days.length?r.days:[Sd.getDay()]).slice().sort();const names=ds.map(i=>WD[i].toLowerCase());
      const list=names.length===1?names[0]:names.slice(0,-1).join(', ')+' e '+names[names.length-1];
      s=ds.length===7&&iv===1?'Todos os dias':(iv===1?'Toda semana':'A cada '+iv+' semanas')+': '+list;break}
    case 'monthly':s=(iv===1?'Todo mês':'A cada '+iv+' meses')+', no dia '+Sd.getDate();break;
    case 'yearly':s=(iv===1?'Todo ano':'A cada '+iv+' anos')+', em '+Sd.getDate()+' de '+MO[Sd.getMonth()];break;
  }
  if(r.count)s+=', '+r.count+' vezes';else if(r.until)s+=', até '+shortDate(r.until);
  return s;
}
const BYDAY=['SU','MO','TU','WE','TH','FR','SA'];
function rrule(ev){
  const r=ev.rr;if(!r)return'';const iv=Math.max(1,r.interval||1);let p;
  switch(r.freq){
    case 'daily':p=['FREQ=DAILY'];break;
    case 'weekdays':p=['FREQ=WEEKLY','BYDAY=MO,TU,WE,TH,FR'];break;
    case 'weekly':p=['FREQ=WEEKLY','BYDAY='+(r.days&&r.days.length?r.days:[parse(ev.date).getDay()]).map(i=>BYDAY[i]).join(',')];break;
    case 'monthly':p=['FREQ=MONTHLY'];break;
    case 'yearly':p=['FREQ=YEARLY'];break;
    default:return'';
  }
  if(iv>1)p.push('INTERVAL='+iv);
  if(r.count)p.push('COUNT='+r.count);else if(r.until)p.push('UNTIL='+r.until.replace(/-/g,'')+'T235959Z');
  return 'RRULE:'+p.join(';');
}
function gcalUrl(ev,occ){
  const start=ev.rr?ev.date:(occ||ev.date);const len=spanOf(ev);const c=s=>s.replace(/-/g,'');
  const dates=ev.allDay?c(start)+'/'+c(add(start,len+1)):c(start)+'T'+String(ev.start||'09:00').replace(':','')+'00/'+c(add(start,len))+'T'+String(ev.end||'10:00').replace(':','')+'00';
  const details=[(C.clientsOf(ev).filter(c=>c!=='Geral').length?(C.clientsOf(ev).length>1?'Clientes: ':'Cliente: ')+C.clientsOf(ev).filter(c=>c!=='Geral').join(', '):''),ev.notes||''].filter(Boolean).join('\n\n');
  const q=['action=TEMPLATE','text='+encodeURIComponent(ev.title||'(Sem título)'),'dates='+dates,'ctz=America/Sao_Paulo'];
  if(details)q.push('details='+encodeURIComponent(details));
  if(ev.loc)q.push('location='+encodeURIComponent(ev.loc));
  const rr=rrule(ev);if(rr)q.push('recur='+encodeURIComponent(rr));
  return 'https://calendar.google.com/calendar/render?'+q.join('&');
}

/* ---------- estado ---------- */
const S={view:LS.get('fpag.view',null)||(mob()?'day':'week'),cursor:today(),mini:monthStart(today()),hidden:new Set(LS.get('fpag.hidden',[])),q:'',listDays:60,scroll:null,auto:true,pop:false,
  show:Object.assign({own:true,google:true,post:true,meeting:true,task:true,lemb:true},LS.get('fpag.show',{})),panel:LS.get('fpag.panel',true),tk:LS.get('fpag.tk',true),tkOpen:false};
if(!VIEWS.includes(S.view))S.view='week';
function setCursor(d){S.cursor=d;S.mini=monthStart(d)}
function setView(v){if(!VIEWS.includes(v))return;S.view=v;S.auto=true;S.pop=false;LS.set('fpag.view',v);render()}
const nDays=()=>S.view==='day'?1:(mob()?3:7);
function range(){
  const c=S.cursor;
  if(S.view==='day')return[c,c];
  if(S.view==='week'){const n=nDays();const s=n===7?add(c,-parse(c).getDay()):c;return[s,add(s,n-1)]}
  if(S.view==='month'){const d=parse(c);const f=new Date(d.getFullYear(),d.getMonth(),1,12);return[add(ymd(f),-f.getDay()),add(ymd(f),-f.getDay()+41)]}
  return[c,add(c,S.listDays-1)];
}
function nav(dir){
  const v=S.view;
  if(v==='day')setCursor(add(S.cursor,dir));
  else if(v==='week')setCursor(add(S.cursor,dir*nDays()));
  else if(v==='month')setCursor(addMonth(S.cursor,dir));
  else setCursor(add(S.cursor,dir*7));
  S.auto=true;render();
}

/* ---------- montagem ---------- */
let root=null,cal=null;
function mount(v,opts){
  v.innerHTML='<div class="ag'+(S.panel?'':' nopanel')+'" id="ag">'+
  '<aside class="ag-side"><button class="btn primary big" data-act="new">'+ic('plus')+'Criar compromisso</button><div id="sideMini"></div>'+
  '<div><div class="lbl2" style="margin-bottom:6px">Mostrar na agenda</div><div class="flt" id="srcFlt"></div></div><div id="gbox"></div>'+
  '<div><div class="lbl2" style="margin-bottom:6px">Clientes</div><div class="flt" id="filters"></div></div>'+
  '<button class="linkbtn" data-act="install">Instalar como app</button></aside>'+
  '<div class="ag-main"><header class="ag-bar"><div class="bar-l"><button class="icon ptog" data-act="panel" aria-label="Mostrar ou esconder painel">'+ic('menu')+'</button><button class="btn" data-act="today">Hoje</button>'+
  '<span class="nav2"><button class="icon" data-act="prev" aria-label="Anterior">'+ic('left')+'</button><button class="icon" data-act="next" aria-label="Próximo">'+ic('right')+'</button></span>'+
  '<button class="ag-title" data-act="title" aria-expanded="false"><span id="agTitle"></span><svg class="caret" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg><i class="mstat" data-sync data-s="'+C.sync+'"></i></button></div>'+
  '<div class="bar-r"><button class="icon tk-tog" data-act="tkpanel" aria-label="Tarefas do dia" title="Tarefas do dia">'+ic('check')+'<i id="tkBadge"></i></button><button class="icon" data-act="search" aria-label="Buscar compromissos" title="Buscar compromissos (/)">'+ic('search')+'</button><div class="seg views" role="tablist" aria-label="Visualização"><button role="tab" data-v="day">Dia</button><button role="tab" data-v="week">Semana</button><button role="tab" data-v="month">Mês</button><button role="tab" data-v="list">Lista</button></div></div></header>'+
  '<div class="minipop" id="minipop" hidden></div><div class="strip" id="strip" hidden></div><div class="ag-body"><section class="cal" id="cal" aria-live="polite"></section><aside class="ag-tk" id="agTk" aria-label="Tarefas do dia"></aside></div></div></div>'+
  '<nav class="tabbar" role="tablist" aria-label="Visualização">'+
  '<button role="tab" data-v="day">'+ic('agenda')+'Dia</button><button role="tab" data-v="week"><svg class="i" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="15" rx="3"/><path d="M9 5v15M15 5v15"/></svg>3 dias</button>'+
  '<button role="tab" data-v="month"><svg class="i" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 10h18M3 15.5h18M9 10v11M15 10v11"/></svg>Mês</button><button role="tab" data-v="list"><svg class="i" viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>Lista</button></nav>'+
  '<button class="fab" data-act="new" aria-label="Criar compromisso">'+ic('plus')+'</button>';
  root=v;cal=$('cal');
  v.onclick=onClick;
  cal.addEventListener('pointerdown',evDown);
  cal.addEventListener('pointerdown',onPointerDown);
  cal.addEventListener('touchmove',e=>{if(mv&&mv.on)e.preventDefault()},{passive:false});
  cal.addEventListener('touchstart',onTouchStart,{passive:true});
  cal.addEventListener('touchend',onTouchEnd,{passive:true});
  cal.addEventListener('touchstart',lpStart,{passive:true});
  cal.addEventListener('touchmove',lpMove,{passive:false});
  cal.addEventListener('touchend',lpEnd);cal.addEventListener('touchcancel',lpEnd);
  if(opts&&opts.date){setCursor(opts.date);S.view='day'}
  S.auto=true;render();
}
function render(){
  if(C.cur!=='agenda'||!cal)return;
  extCache=null;
  const ag=$('ag');ag.classList.toggle('nopanel',!S.panel);
  document.documentElement.style.setProperty('--hour',HR()+'px');
  const[a,b]=range();G.ensure(a,b);
  renderTitle();
  for(const bt of root.querySelectorAll('[data-v]'))bt.setAttribute('aria-selected',String(bt.dataset.v===S.view));
  $('sideMini').innerHTML=miniHTML();
  renderFilters();renderStrip();renderTasks();
  const mp=$('minipop');mp.hidden=!(S.pop&&mob());
  if(!mp.hidden)mp.innerHTML=miniHTML()+'<div class="flt">'+srcHTML()+'</div>'+gboxHTML()+'<div class="sync" data-sync data-s="'+C.sync+'"><i></i><span class="stxt">'+esc(C.syncText())+'</span></div><button class="linkbtn" data-act="install">Instalar como app</button>';
  root.querySelector('.ag-title').setAttribute('aria-expanded',String(!mp.hidden));
  if(S.view==='month')renderMonth();
  else if(S.view==='list')renderList();
  else renderGrid();
  extCache=null;
}
A.render=render;

/* ---------- tarefas do dia (na própria Agenda) ---------- */
const TPR={alta:0,media:1,baixa:2};const TPRN={alta:['Alta','#ff9f9f'],media:['Média','#e6c86e'],baixa:['Baixa','#8fd19e']};
function dayTasks(d){const all=C.S.tasks.all();
  const list=all.filter(t=>t.date===d);
  const late=d===today()?all.filter(t=>!t.done&&isDate(t.date)&&t.date<d):[];
  const ord=(a,b)=>(a.done-b.done)||((TPR[a.prio]??3)-(TPR[b.prio]??3))||String(a.time||'99').localeCompare(String(b.time||'99'))||(a.created||0)-(b.created||0);
  return{list:list.sort(ord),late:late.sort((a,b)=>String(a.date).localeCompare(String(b.date)))}}
function tkRowHTML(t,showDate){const cs=C.clientsOf(t).filter(c=>c!=='Geral');const pr=TPRN[t.prio];
  const meta=[showDate&&isDate(t.date)?'📅 '+t.date.slice(8)+'/'+t.date.slice(5,7):'',t.time?'🕒 '+t.time:'',cs.join(', '),C.CRSEC&&t.sec?(C.CRSEC.find(x=>x[0]===t.sec)||['',''])[1]:''].filter(Boolean);
  return '<div class="tkd'+(t.done?' done':'')+'"><button class="tkd-ck" data-tkck="'+esc(t.id)+'" aria-label="'+(t.done?'Marcar como pendente':'Concluir')+'">'+(t.done?ic('check'):'')+'</button>'+
    '<button class="tkd-tx" data-tkopen="'+esc(t.id)+'"><b>'+esc(t.title||'(tarefa)')+'</b>'+(meta.length?'<small>'+esc(meta.join(' · '))+'</small>':'')+'</button>'+
    (pr&&!t.done?'<i class="tkd-pr" style="--c:'+pr[1]+'" title="Prioridade '+pr[0]+'"></i>':'')+'</div>'}
function renderTasks(){
  const el=$('agTk');if(!el)return;const d=S.cursor;const{list,late}=dayTasks(d);const done=list.filter(t=>t.done).length;
  const on=mob()?S.tkOpen:S.tk;el.classList.toggle('on',on);$('ag').classList.toggle('tk-on',!mob()&&S.tk);
  const bd=$('tkBadge');const pend=list.length-done+late.length;if(bd)bd.textContent=pend?String(pend):'';
  const tb=root&&root.querySelector('.tk-tog');if(tb)tb.setAttribute('aria-pressed',String(on));
  const lab=d===today()?'Hoje':d===add(today(),1)?'Amanhã':d===add(today(),-1)?'Ontem':WD[parse(d).getDay()].slice(0,3)+', '+d.slice(8)+'/'+d.slice(5,7);
  el.innerHTML='<div class="tk-h"><button class="tk-hb" data-tkhead><b>Tarefas · '+esc(lab)+'</b><small>'+(list.length?done+' de '+list.length+' feitas':'nenhuma ainda')+(late.length?' · '+late.length+' atrasada'+(late.length>1?'s':''):'')+'</small></button>'+
    '<span class="tk-nav"><button class="icon sm" data-tkday="-1" aria-label="Dia anterior">'+ic('left')+'</button><button class="icon sm" data-tkday="1" aria-label="Próximo dia">'+ic('right')+'</button></span></div>'+
    (list.length?'<div class="tk-bar"><i style="width:'+Math.round(done/list.length*100)+'%"></i></div>':'')+
    '<div class="tk-body"><form class="tk-add" id="tkAdd" autocomplete="off"><input class="inp" id="tkNew" placeholder="Nova tarefa para '+esc(lab.toLowerCase())+'… (Enter)"><button class="icon sm" type="submit" aria-label="Adicionar">'+ic('plus')+'</button></form>'+
    (late.length?'<div class="tk-g late"><div class="lbl2">Atrasadas</div>'+late.map(t=>tkRowHTML(t,true)).join('')+'</div>':'')+
    '<div class="tk-g">'+(list.length?list.map(t=>tkRowHTML(t,false)).join(''):'<p class="note tk-empty">Sem tarefas neste dia. Escreva acima e tecle Enter.</p>')+'</div>'+
    '<button class="linkbtn tk-more" data-tkfull>Mais detalhes (horário, clientes, prioridade)…</button></div>';
  $('tkAdd').onsubmit=e=>{e.preventDefault();const v=$('tkNew').value.trim();if(!v)return;const n=C.S.tasks.put({id:C.newId('t'),title:v,date:d,time:'',due:'',clients:[],client:'',sec:'',prio:'',notes:'',done:false,ok:false,created:Date.now()});
    C.toast('Tarefa adicionada','Desfazer',()=>C.S.tasks.del(n.id));setTimeout(()=>{const i=$('tkNew');if(i)i.focus()},30)};
}
function onTkClick(e){
  const ck=e.target.closest('[data-tkck]');if(ck){const t=C.S.tasks.get(ck.dataset.tkck);if(!t)return;const prev=C.clean(t);C.S.tasks.put({...t,done:!t.done});if(!t.done)C.toast('Tarefa feita','Desfazer',()=>C.S.tasks.put(prev));return}
  const op=e.target.closest('[data-tkopen]');if(op){C.EDIT&&C.EDIT.task&&C.EDIT.task(op.dataset.tkopen);return}
  const dy=e.target.closest('[data-tkday]');if(dy){setCursor(add(S.cursor,+dy.dataset.tkday));S.auto=true;render();return}
  if(e.target.closest('[data-tkfull]')){C.newTask&&C.newTask({date:S.cursor});return}
  if(e.target.closest('[data-tkhead]')&&mob()){S.tkOpen=!S.tkOpen;renderTasks()}
}
function renderTitle(){
  const[a,b]=range();const A0=parse(a),B=parse(b);let t;
  if(S.view==='day'&&!mob())t=longDate(a,true);
  else if(S.view==='list')t=mob()?'Próximos dias':'A partir de '+longDate(a);
  else if(S.view==='week'&&A0.getMonth()!==B.getMonth())t=cap(MOS[A0.getMonth()])+' – '+cap(MOS[B.getMonth()])+(mob()?'':' de')+' '+B.getFullYear();
  else{const ref=S.view==='month'||S.view==='day'?parse(S.cursor):A0;t=cap(MO[ref.getMonth()])+(mob()?' ':' de ')+ref.getFullYear()}
  $('agTitle').textContent=t;
}
function miniHTML(){
  const m=parse(S.mini);const first=new Date(m.getFullYear(),m.getMonth(),1,12);const gs=add(ymd(first),-first.getDay());
  const t=today();const[rf,rt]=range();
  let cells='';
  for(let i=0;i<42;i++){
    const d=add(gs,i),D=parse(d);
    const cls=['md'];if(D.getMonth()!==m.getMonth())cls.push('out');if(d===t)cls.push('td');
    if(S.view==='week'&&d>=rf&&d<=rt)cls.push('inr');if(d===S.cursor&&S.view==='day')cls.push('cur');
    if(itemsFor(d).length)cls.push('has');
    cells+='<button class="'+cls.join(' ')+'" data-open="'+d+'" aria-label="Abrir '+esc(longDate(d,true))+'">'+D.getDate()+'</button>';
  }
  return '<div class="mini"><div class="mh"><b>'+cap(MO[m.getMonth()])+' '+m.getFullYear()+'</b><span><button class="icon sm" data-mini="-1" aria-label="Mês anterior">'+ic('left')+'</button><button class="icon sm" data-mini="1" aria-label="Próximo mês">'+ic('right')+'</button></span></div><div class="mg7">'+WD1.map(x=>'<span>'+x+'</span>').join('')+cells+'</div></div>';
}
function allClients(){const s=new Set(['Geral',...C.CLIENTS.map(c=>c[0])]);for(const e of ST.map.values())for(const c of C.clientsOf(e))s.add(String(c));s.delete('Geral');return[...C.sortNames([...s]),'Geral']}
A.allClients=allClients;
function srcHTML(){return SRC.map(([k,l,c])=>'<button data-src="'+k+'" aria-pressed="'+!!S.show[k]+'" style="--c:'+c+'"><i>'+ic('check')+'</i><span>'+l+'</span></button>').join('')}
function gboxHTML(){
  if(!S.show.google)return'';
  const busy=G.loading.size>0;
  if(G.state==='ok'||G.state==='idle'||(G.state==='loading'&&!G.msg))return '<div class="gstat"><span>'+(busy?'Atualizando o Google Agenda…':'Google Agenda conectado.')+'</span><button class="btn" data-act="grefresh">'+ic('refresh')+'Atualizar</button></div>';
  return '<div class="gstat"><span>'+esc(G.msg||'Google Agenda indisponível.')+'</span>'+(G.state==='off'?'':'<button class="btn" data-act="grefresh">'+(G.state==='approval_required'||G.state==='not_in_manifest'?'Permitir acesso':'Tentar de novo')+'</button>')+'</div>';
}
function renderFilters(){
  if(mob())return;
  $('srcFlt').innerHTML=srcHTML();$('gbox').innerHTML=gboxHTML();
  const counts={};for(const e of ST.map.values())for(const c of C.clientsOf(e))counts[c]=(counts[c]||0)+1;
  $('filters').innerHTML=allClients().map(c=>'<button data-flt="'+esc(c)+'" aria-pressed="'+(!S.hidden.has(c))+'" style="--c:'+(c==='Geral'?'#bba0e1':C.clientColor(c))+'"><i>'+ic('check')+'</i><span>'+esc(c.toUpperCase()===c?C.title(c):c)+'</span><small>'+(counts[c]||'')+'</small></button>').join('');
}
function renderStrip(){
  const el=$('strip');const show=mob()&&(S.view==='day'||S.view==='week');el.hidden=!show;if(!show)return;
  const s=add(S.cursor,-parse(S.cursor).getDay());const t=today();const[rf,rt]=range();
  let h='';for(let i=0;i<7;i++){const d=add(s,i),D=parse(d);const cls=[];if(d===t)cls.push('td');if(d===S.cursor)cls.push('cur');else if(d>=rf&&d<=rt)cls.push('inr');if(itemsFor(d).length)cls.push('has');
    h+='<button class="'+cls.join(' ')+'" data-pick="'+d+'" aria-label="'+esc(longDate(d))+'"><span>'+WD1[i]+'</span><b>'+D.getDate()+'</b><i></i></button>'}
  el.innerHTML=h;
}
const tagHTML=e=>e.tag?'<em class="tag" style="font-style:normal">'+esc(e.tag)+'</em>':'';
function chip(it){
  const e=it.ev;const tm=!e.allDay?esc(e.start)+' ':'';
  return '<button class="chip'+(e.src?' ext':'')+(isDone(it)?' done':'')+(it.k>0?' cl':'')+(it.k<it.len?' cr':'')+'" data-id="'+esc(e.id)+'" data-occ="'+it.occ+'" style="--c:'+colorOf(e.color)+'">'+(it.k===0?tm:'')+esc(e.title||'(Sem título)')+'</button>';
}
function layout(its){
  its.sort((a,b)=>stM(a)-stM(b)||enM(b)-enM(a));
  let cluster=[],ends=[],cEnd=-1;
  const flush=()=>{for(const it of cluster)it.cols=ends.length;cluster=[];ends=[];cEnd=-1};
  for(const it of its){
    const s=stM(it),e=enM(it);
    if(cluster.length&&s>=cEnd)flush();
    let c=ends.findIndex(x=>x<=s);if(c<0){c=ends.length;ends.push(e)}else ends[c]=e;
    it.col=c;cluster.push(it);cEnd=Math.max(cEnd,e);
  }
  flush();
}
function evBox(it,hr){
  const e=it.ev,s=stM(it),en=enM(it);const top=s*hr/60,h=Math.max((en-s)*hr/60-2,20);
  const short=(en-s)<45;const w=100/it.cols;
  const dg=!e.src||(e.src==='task'&&e.ref)||(e.src==='lemb'&&e.ref);
  return '<button class="ev'+(e.src?' ext':'')+(short?' short':'')+(isDone(it)?' done':'')+(dg?' dg':'')+'" data-id="'+esc(e.id)+'" data-occ="'+it.occ+'" style="--c:'+colorOf(e.color)+';top:'+top+'px;height:'+h+'px;left:calc('+(it.col*w)+'% + 2px);width:calc('+w+'% - 4px)"><b>'+esc(e.title||'(Sem título)')+'</b><span>'+tagHTML(e)+fmtT(s)+(short?'':' – '+fmtT(Math.min(en,1439)))+(e.rr?IC_REP:'')+'</span>'+(dg?'<i class="ev-rz" aria-hidden="true"></i>':'')+'</button>';
}
function renderGrid(){
  const n=nDays();const[s]=range();const days=[...Array(n)].map((_,i)=>add(s,i));const t=today();const hr=HR();
  const head='<div class="gh"><div class="gmt">GMT−3</div>'+days.map(d=>{const D=parse(d);
    return '<button class="dh'+(d===t?' is-today':'')+(n===1?' solo':'')+'" '+(n===1?'tabindex="-1"':'data-open="'+d+'" title="Abrir só este dia"')+'><span>'+WDS[D.getDay()]+'</span><b>'+D.getDate()+'</b></button>'}).join('')+'</div>';
  const all='<div class="ga"><div class="lbl">Dia inteiro</div>'+days.map(d=>'<div class="gac" data-allday="'+d+'">'+itemsFor(d).filter(it=>!isTimed(it)).map(chip).join('')+'</div>').join('')+'</div>';
  const hours=[...Array(24)].map((_,h)=>'<div class="hl"><span>'+(h?pad(h)+':00':'')+'</span></div>').join('');
  let first=1440;
  const cols=days.map(d=>{const its=itemsFor(d).filter(isTimed);for(const it of its)first=Math.min(first,stM(it));layout(its);
    return '<div class="col'+(d===t?' is-today':'')+'" data-date="'+d+'">'+its.map(it=>evBox(it,hr)).join('')+(d===t?'<div class="now" style="top:'+(nowMin()*hr/60)+'px"></div>':'')+'</div>'}).join('');
  cal.innerHTML='<div class="tg'+(n===1?' one':'')+'" id="tg" style="--n:'+n+'">'+head+all+'<div class="gb" id="gb"><div class="gi"><div class="hrs">'+hours+'</div>'+cols+'</div></div></div>';
  const gb=$('gb');
  $('tg').style.setProperty('--sb',(gb.offsetWidth-gb.clientWidth)+'px');
  if(S.auto||S.scroll==null){const has=days.includes(t);let target=has?nowMin()-90:7*60;if(first<1440)target=Math.min(target,first-30);gb.scrollTop=Math.max(0,target*hr/60);S.auto=false}
  else gb.scrollTop=S.scroll;
  S.scroll=gb.scrollTop;
  gb.addEventListener('scroll',()=>{S.scroll=gb.scrollTop},{passive:true});
}
function mchip(it){
  const e=it.ev;const timed=isTimed(it);
  return '<button class="mch'+(timed?'':' ad')+(isDone(it)?' done':'')+'" data-id="'+esc(e.id)+'" data-occ="'+it.occ+'" style="--c:'+colorOf(e.color)+'">'+(timed?'<i></i><span class="tm">'+esc(e.start)+'</span>':'')+'<span class="tx">'+esc(e.title||'(Sem título)')+'</span></button>';
}
function renderMonth(){
  const c=parse(S.cursor);const first=new Date(c.getFullYear(),c.getMonth(),1,12);const dim=new Date(c.getFullYear(),c.getMonth()+1,0).getDate();
  const rows=Math.ceil((first.getDay()+dim)/7);const gs=add(ymd(first),-first.getDay());const t=today();
  const max=mob()?3:(rows>5?3:4);
  let h='';
  for(let i=0;i<rows*7;i++){const d=add(gs,i),D=parse(d);const its=itemsFor(d);const lim=its.length>max?max-1:max;
    h+='<div class="mc'+(D.getMonth()!==c.getMonth()?' out':'')+(d===t?' is-today':'')+'" data-mdate="'+d+'"><button class="mn" data-open="'+d+'" aria-label="Abrir '+esc(longDate(d,true))+'">'+D.getDate()+'</button><div class="mcl">'+its.slice(0,lim).map(mchip).join('')+(its.length>lim?'<button class="more" data-open="'+d+'">+'+(its.length-lim)+(mob()?'':' mais')+'</button>':'')+'</div></div>'}
  cal.innerHTML='<div class="mv"><div class="mhd">'+WDS.map(x=>'<span>'+(mob()?x.charAt(0):x)+'</span>').join('')+'</div><div class="mgr" style="grid-template-rows:repeat('+rows+',minmax(0,1fr))">'+h+'</div></div>';
}
function renderList(){
  if(!$('lbody')){cal.innerHTML='<div class="lv" id="lv"><div class="lsearch"><input type="search" id="q" placeholder="Buscar compromisso, cliente ou observação" autocomplete="off" aria-label="Buscar"></div><div id="lbody"></div></div>';
    $('q').value=S.q;$('q').addEventListener('input',e=>{S.q=e.target.value;extCache=null;renderListBody();extCache=null})}
  renderListBody();
}
function renderListBody(){
  const q=C.norm(S.q.trim());const t=today();let h='';
  for(let i=0;i<S.listDays;i++){const d=add(S.cursor,i);let its=itemsFor(d);
    if(q)its=its.filter(it=>C.norm([it.ev.title,C.clientsTxt(it.ev),it.ev.notes,it.ev.loc].join(' ')).includes(q));
    if(!its.length)continue;const D=parse(d);
    h+='<div class="lday'+(d===t?' is-today':'')+'"><h3><button data-open="'+d+'"><b>'+D.getDate()+'</b><span>'+(d===t?'Hoje · ':'')+WD[D.getDay()]+', '+MOS[D.getMonth()]+'</span></button></h3><div>'+its.map(it=>{const e=it.ev;const timed=isTimed(it);
      const when=timed?fmtT(stM(it)):(it.len?(it.k===0?'Começa':'Continua'):'Dia todo');
      const sub=[{google:'Google Agenda',post:'Publicação',meeting:'Reunião',task:'Tarefa'}[e.src]||'',e.src&&!e.client?'':C.clientsTxt(e),timed?fmtT(stM(it))+' – '+fmtT(Math.min(enM(it),1439)):'',e.loc].filter(Boolean).map(esc).join(' · ');
      return '<button class="lr'+(isDone(it)?' done':'')+'" data-id="'+esc(e.id)+'" data-occ="'+it.occ+'" style="--c:'+colorOf(e.color)+'"><span class="lt">'+when+'</span><i></i><span class="lx"><b>'+esc(e.title||'(Sem título)')+'</b><small>'+sub+'</small></span>'+(e.rr?IC_REP:'<span></span>')+'</button>'}).join('')+'</div></div>'}
  if(!h)h='<div class="empty">'+(q?'Nada encontrado para essa busca.':'Nada marcado nos próximos '+S.listDays+' dias.')+(q?'':'<button class="btn primary" data-act="new">Criar compromisso</button>')+'</div>';
  else h+='<div class="lmore"><button class="btn" data-act="listmore">Mostrar mais 60 dias</button></div>';
  $('lbody').innerHTML=h;
}

/* ---------- detalhe ---------- */
let D=null;
function findItem(id){if(id.startsWith('g:')){for(const it of G.items())if(it.id===id)return it;return null}return null}
function openDetail(id,occ){
  if(/^[pmtl]:/.test(id)){const ref=id.slice(2);const k={p:'post',m:'meeting',t:'task',l:'lemb'}[id[0]];if(C.EDIT&&C.EDIT[k])C.EDIT[k](ref);return}
  if(id.startsWith('g:')){const it=findItem(id);if(it)openGDetail(it);return}
  const ev=ST.get(id);if(!ev)return;D={id,occ};fillDetail();C.show('ovDetail');
}
A.openDetail=openDetail;
function openGDetail(e){
  let when=longDate(e.date,true);if(e.endDate!==e.date)when+=' até '+longDate(e.endDate,true);when+=e.allDay?' · dia inteiro':' · '+e.start+' – '+e.end;
  const loc=String(e.loc||'');const locH=C.safeUrl(loc)?'<a href="'+esc(loc)+'" target="_blank" rel="noopener">'+esc(loc)+'</a>':esc(loc);
  C.modal({title:e.title,sub:'Do seu Google Agenda',body:'<p class="dt-when">'+esc(when)+'</p><dl class="dl">'+(loc?'<dt>Local</dt><dd>'+locH+'</dd>':'')+(e.notes?'<dt>Descrição</dt><dd>'+esc(e.notes)+'</dd>':'')+'</dl>',
    foot:'<button class="btn danger" id="gDel" style="margin-right:auto">'+ic('trash')+'Excluir</button>'+(e.link?'<a class="btn primary" href="'+esc(e.link)+'" target="_blank" rel="noopener">'+ic('g')+'Abrir no Google Agenda</a>':'')+'<button class="btn" data-close>Fechar</button>',focus:false});
  $('gDel').onclick=()=>{const run=async v=>{C.hide('ovGen');const id=v==='serie'?e.rec:e.gid;if(await G.del(id,v==='serie'))C.toast(v==='serie'?'Série excluída do Google Agenda':'Evento excluído do Google Agenda')};
    if(e.rec)C.choose('Excluir evento recorrente do Google Agenda',[['one','Somente este evento',true],['serie','Todos os eventos da série',true]],run);
    else C.choose('Excluir “'+e.title+'” do Google Agenda?',[['one','Excluir do Google Agenda',true]],run)};
}
function refreshOpenDetail(){if(D&&!$('ovDetail').hidden){if(!ST.get(D.id)){C.hide('ovDetail');D=null}else fillDetail()}}
A.refreshOpenDetail=refreshOpenDetail;
const CRSEC=[['','📋 Pautas da semana'],['social','💡 Social Media'],['acomp','📌 Acompanhamento'],['aprov','📝 Em aprovação'],['orc','💰 Em orçamento'],['aguard','⏳ Aguardando cliente'],['prod','🎨 Em produção'],['fin','✅ Finalizados']];
C.CRSEC=CRSEC;
function fillDetail(){
  const ev=ST.get(D.id);const it={ev,occ:D.occ,k:0,len:spanOf(ev)};const done=isDone(it);
  let when=longDate(D.occ,true);
  if(it.len)when+=' até '+longDate(add(D.occ,it.len),true);
  if(!ev.allDay)when+=' · '+ev.start+' – '+ev.end;else when+=' · dia inteiro';
  const loc=String(ev.loc||'');const locH=C.safeUrl(loc)?'<a href="'+esc(loc)+'" target="_blank" rel="noopener">'+esc(loc)+'</a>':esc(loc);
  const gBtn=ev.gid?'<span class="pill" style="--c:#8db8ee"><i></i>No Google Agenda</span>':(C.mcp?'<button class="btn" data-act="gsend">'+ic('g')+(ev.rr?'Enviar a série ao Google Agenda':'Enviar ao Google Agenda')+'</button>':'<a class="btn" href="'+esc(gcalUrl(ev,D.occ))+'" target="_blank" rel="noopener">'+ic('g')+'Adicionar ao Google Agenda</a>');
  $('detail').innerHTML='<div class="sh-h"><div class="dhh"><span class="dsw" style="--c:'+colorOf(ev.color)+'"></span><div><h2>'+esc(ev.title||'(Sem título)')+'</h2>'+(done?'<span class="badge">Concluído</span>':'')+'</div></div><button class="icon sm" data-close aria-label="Fechar">'+ic('x')+'</button></div>'+
    '<div class="sh-b"><p class="dt-when">'+esc(when)+'</p>'+(ev.rr?'<p class="dt-rep">'+IC_REP+esc(rrText(ev))+'</p>':'')+
    '<dl class="dl"><dt>'+(C.clientsOf(ev).length>1?'Clientes':'Cliente')+'</dt><dd>'+esc(C.clientsTxt(ev))+'</dd>'+(loc?'<dt>Local</dt><dd>'+locH+'</dd>':'')+(ev.notes?'<dt>Observações</dt><dd>'+esc(ev.notes)+'</dd>':'')+'</dl>'+
    '<div class="dt-sec"><span class="lbl2">No cronograma'+(C.clientsOf(ev).some(c=>c!=='Geral')?'':' <small class="note">(escolha um cliente para aparecer)</small>')+'</span><div class="dt-chips">'+CRSEC.map(([k,l])=>'<button type="button" class="dt-chip" data-sec="'+k+'" aria-pressed="'+((ev.sec||'')===k)+'">'+esc(l)+'</button>').join('')+'</div></div>'+
    '<div class="gcal">'+gBtn+'</div></div>'+
    '<div class="sh-f"><button class="btn danger" data-act="delete" style="margin-right:auto">Excluir</button><button class="btn" data-act="toggle">'+(done?'Marcar como pendente':'Concluir')+'</button><button class="btn primary" data-act="edit">Editar</button></div>';
}

/* ---------- formulário ---------- */
const F={mode:'new',ev:null,occ:null,color:COLORS[0],days:new Set(),clients:[]};
function paintClients(){$('fClientChips').innerHTML=F.clients.map((c,i)=>'<span class="cchip" style="--c:'+C.clientColor(c)+'"><i></i>'+esc(c)+'<button type="button" data-rmcl="'+i+'" aria-label="Tirar '+esc(c)+'">×</button></span>').join('')+(F.clients.length?'':'<span class="note">Geral (sem cliente)</span>')}
function addClient(v){v=String(v||'').trim();if(!v||C.norm(v)==='geral')return;const known=allClients().find(c=>C.norm(c)===C.norm(v));v=known||v;if(!F.clients.some(c=>C.norm(c)===C.norm(v)))F.clients.push(v);paintClients()}
function paintColors(){for(const b of $('fColors').children)b.setAttribute('aria-pressed',String(b.dataset.color===F.color))}
function paintDays(){for(const b of $('fDays').children)b.setAttribute('aria-pressed',String(F.days.has(+b.dataset.wd)))}
function fillRepOptions(sel){
  const d=$('fDate').value||today();const Dd=parse(d);
  const o=[['','Não se repete'],['daily','Todos os dias'],['weekdays','Todos os dias úteis (seg. a sex.)'],['weekly','Toda semana: '+WD[Dd.getDay()].toLowerCase()],['monthly','Todo mês, no dia '+Dd.getDate()],['yearly','Todo ano, em '+Dd.getDate()+' de '+MO[Dd.getMonth()]],['custom','Personalizar…']];
  const v=sel!==undefined?sel:$('fRep').value;
  $('fRep').innerHTML=o.map(([k,l])=>'<option value="'+k+'">'+esc(l)+'</option>').join('');$('fRep').value=v;
}
function syncRepUI(){
  const v=$('fRep').value;$('customBox').hidden=v!=='custom';$('endBox').hidden=!v;
  $('daysRow').hidden=$('fUnit').value!=='weekly';
  $('timeRow').hidden=$('fAll').checked;
  $('fDoneL').textContent=v&&F.mode==='edit'&&F.ev&&F.ev.rr?'Concluído (só nesta data)':'Compromisso concluído';
}
function openForm(o){
  C.hide('ovDetail');
  const ev=o.ev||null;F.mode=ev?'edit':'new';F.ev=ev;F.occ=o.occ||null;
  $('fH').textContent=ev?'Editar compromisso':'Novo compromisso';
  $('fDel').hidden=!ev;
  const date=ev?(o.occ||ev.date):(o.date||S.cursor);const len=ev?spanOf(ev):0;
  $('fTitle').value=ev?ev.title||'':(o.title||'');
  F.clients=ev?C.clientsOf(ev).filter(c=>c!=='Geral'):(o.client&&o.client!=='Geral'?[o.client]:[]);$('fClient').value='';paintClients();
  F.color=ev?colorOf(ev.color):COLORS[0];paintColors();
  $('fDate').value=date;$('fEnd').value=!ev&&isDate(o.endDate)&&o.endDate>date?o.endDate:add(date,len);
  $('fAll').checked=ev?!!ev.allDay:!!o.allDay;
  const sm=o.start!=null?o.start:9*60;
  $('fStart').value=ev?ev.start||'09:00':fmtT(sm);$('fEndT').value=ev?ev.end||'10:00':fmtT(o.end!=null?o.end:sm+60);
  const r=ev&&ev.rr;let rep='';
  F.days=new Set(r&&r.days&&r.days.length?r.days:[parse(date).getDay()]);
  if(r){const plain=(r.interval||1)===1&&!(r.freq==='weekly'&&r.days&&(r.days.length!==1||r.days[0]!==parse(ev.date).getDay()));rep=plain?r.freq:'custom'}
  fillRepOptions(rep);
  $('fIv').value=r?r.interval||1:1;$('fUnit').value=r&&['daily','weekly','monthly','yearly'].includes(r.freq)?r.freq:'weekly';
  paintDays();
  const ends=r?(r.count?'count':(r.until?'until':'never')):'never';
  for(const x of document.querySelectorAll('input[name=ends]'))x.checked=x.value===ends;
  $('fUntil').value=r&&r.until?r.until:addMonth(date,1);$('fCount').value=r&&r.count?r.count:10;
  $('fLoc').value=ev?ev.loc||'':'';$('fSec').value=ev?ev.sec||'':(o.sec||'');$('fNotes').value=ev?ev.notes||'':(o.notes||'');
  $('fDone').checked=ev?isDone({ev,occ:F.occ||ev.date}):false;
  $('fGRow').hidden=!!ev||!C.mcp;$('fG').checked=LS.get('fpag.gnew',false);
  syncRepUI();C.show('ovForm');
  if(!ev&&!mob())setTimeout(()=>$('fTitle').focus(),30);
}
A.openForm=openForm;
function readForm(){
  let date=$('fDate').value||S.cursor;let end=$('fEnd').value||date;if(end<date)end=date;
  const allDay=$('fAll').checked;let st=$('fStart').value||'09:00',en=$('fEndT').value||'10:00';
  if(!allDay&&end===date&&toMin(en)<=toMin(st))en=fmtT(Math.min(toMin(st)+60,1439));
  const rep=$('fRep').value;let rr=null;
  if(rep){
    let freq=rep,iv=1,days=null;
    if(rep==='custom'){freq=$('fUnit').value;iv=Math.max(1,Math.min(99,parseInt($('fIv').value,10)||1));if(freq==='weekly'){days=[...F.days].sort();if(!days.length)days=[parse(date).getDay()]}}
    else if(rep==='weekly')days=[parse(date).getDay()];
    rr={freq,interval:iv};if(days)rr.days=days;
    const ends=(document.querySelector('input[name=ends]:checked')||{}).value;
    if(ends==='until'&&isDate($('fUntil').value))rr.until=$('fUntil').value<date?date:$('fUntil').value;
    if(ends==='count'){rr.count=Math.max(1,Math.min(999,parseInt($('fCount').value,10)||1));rr.until=untilForCount({date,rr},rr.count)}
  }
  if($('fClient').value.trim()){addClient($('fClient').value);$('fClient').value=''}
  return{data:{title:$('fTitle').value.trim(),client:F.clients[0]||'Geral',clients:F.clients.slice(),color:F.color,date,endDate:end,allDay,start:st,end:en,loc:$('fLoc').value.trim(),notes:$('fNotes').value.trim(),sec:$('fSec').value,rr},done:$('fDone').checked};
}
function ensureVisible(d){if(C.cur!=='agenda')return;const[a,b]=range();if(d<a||d>b){setCursor(d);S.auto=true}}
function saveForm(){
  const{data,done}=readForm();const before=F.ev?{...F.ev}:null;
  if(F.mode==='new'){
    const ev={id:C.newId(),...data,ex:[],dd:data.rr&&done?[data.date]:[],done:!data.rr&&done,created:Date.now()};
    C.hide('ovForm');ensureVisible(data.date);ST.put(ev);
    const toG=!$('fGRow').hidden&&$('fG').checked;LS.set('fpag.gnew',$('fG').checked);
    C.toast(data.rr?'Criado · '+rrText(ev).split(':')[0].replace(' (seg. a sex.)','').toLowerCase():'Compromisso criado','Desfazer',()=>ST.del(ev.id));
    if(toG)G.send(ev,false);
    return;
  }
  const ev=F.ev,occ=F.occ||ev.date;
  if(!ev.rr){
    const n={...ev,...data,done:!data.rr&&done,dd:data.rr&&done?[data.date]:[],ex:[]};
    C.hide('ovForm');ensureVisible(data.date);ST.put(n);C.toast('Alterações salvas','Desfazer',()=>ST.put(before));return;
  }
  C.choose('Editar evento recorrente',[['one','Somente este evento'],['following','Este e os seguintes'],['all','Todos os eventos']],scope=>{
    applyEdit(scope,ev,occ,data,done);C.hide('ovForm');ensureVisible(data.date);
  });
}
function applyEdit(scope,ev,occ,data,done){
  if(scope==='following'&&occ===ev.date)scope='all';
  const prev=C.clean(ev);const created=[];
  if(scope==='one'){
    ST.put({...ev,ex:[...(ev.ex||[]),occ],dd:(ev.dd||[]).filter(x=>x!==occ)});
    const n={id:C.newId(),...data,rr:null,ex:[],dd:[],done,created:Date.now(),from:ev.id};ST.put(n);created.push(n.id);
  }else if(scope==='following'){
    const rr={...ev.rr,until:add(occ,-1)};delete rr.count;
    ST.put({...ev,rr,dd:(ev.dd||[]).filter(x=>x<occ),ex:(ev.ex||[]).filter(x=>x<occ)});
    const n={id:C.newId(),...data,ex:data.rr?(ev.ex||[]).filter(x=>x>occ):[],dd:[],done:false,created:Date.now()};
    if(n.rr){n.dd=(ev.dd||[]).filter(x=>x>occ);if(done)n.dd.push(data.date)}else n.done=done;
    ST.put(n);created.push(n.id);
  }else{
    const shift=diff(occ,data.date);const ns=add(ev.date,shift);const len=diff(data.date,data.endDate);
    const n={...ev,...data,date:ns,endDate:add(ns,len)};
    if(n.rr){if(n.rr.count)n.rr={...n.rr,until:untilForCount(n,n.rr.count)};const dd=new Set((ev.dd||[]).filter(x=>x!==occ));if(done)dd.add(add(occ,shift));n.dd=[...dd];n.ex=ev.ex||[]}
    else{n.done=done;n.dd=[];n.ex=[]}
    ST.put(n);
  }
  C.toast('Alterações salvas','Desfazer',()=>{for(const id of created)ST.del(id);ST.put(prev)});
}
function askDelete(ev,occ){
  const run=scope=>{
    const prev=C.clean(ev);if(scope==='following'&&occ===ev.date)scope='all';
    C.hide('ovForm');C.hide('ovDetail');D=null;
    if(scope==='all')ST.del(ev.id);
    else if(scope==='one')ST.put({...ev,ex:[...(ev.ex||[]),occ]});
    else{const rr={...ev.rr,until:add(occ,-1)};delete rr.count;ST.put({...ev,rr})}
    C.toast(scope==='all'?'Compromisso excluído':'Data removida da repetição','Desfazer',()=>ST.put(prev));
  };
  const hasG=ev.gid&&ev.gid!=='sent';
  const runG=async scope=>{if(scope==='allg'){run('all');if(await G.del(ev.gid,true))C.toast('Excluído da Central e do Google Agenda')}else run(scope)};
  if(!ev.rr)C.choose('Excluir “'+(ev.title||'(Sem título)')+'”?',hasG?[['all','Excluir só da Central'],['allg','Excluir da Central e do Google Agenda',true]]:[['all','Excluir compromisso',true]],runG);
  else C.choose('Excluir evento recorrente',[['one','Somente este evento'],['following','Este e os seguintes'],['all','Todos os eventos',true]].concat(hasG?[['allg','Todos, também no Google Agenda',true]]:[]),runG);
}
function toggleDone(){
  const ev=ST.get(D.id);if(!ev)return;
  if(ev.rr){const dd=new Set(ev.dd||[]);dd.has(D.occ)?dd.delete(D.occ):dd.add(D.occ);ST.put({...ev,dd:[...dd]})}
  else ST.put({...ev,done:!ev.done});
}

/* ---------- ligações de eventos ---------- */
$('fColors').innerHTML=COLORS.map(c=>'<button type="button" class="swb" data-color="'+c+'" style="--c:'+c+'" aria-label="Cor '+c+'"></button>').join('');
$('fDays').innerHTML=WD1.map((x,i)=>'<button type="button" data-wd="'+i+'" aria-label="'+WD[i]+'">'+x+'</button>').join('');
$('fClient').addEventListener('change',()=>{const v=$('fClient').value;if(allClients().some(c=>C.norm(c)===C.norm(v))){addClient(v);$('fClient').value=''}});
$('fClient').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===','){e.preventDefault();addClient($('fClient').value);$('fClient').value=''}else if(e.key==='Backspace'&&!$('fClient').value&&F.clients.length){F.clients.pop();paintClients()}});
$('ovForm').addEventListener('click',e=>{
  const rm=e.target.closest('[data-rmcl]');if(rm){F.clients.splice(+rm.dataset.rmcl,1);paintClients();return}
  const col=e.target.closest('[data-color]');if(col){F.color=col.dataset.color;paintColors();return}
  const wd=e.target.closest('[data-wd]');if(wd){const i=+wd.dataset.wd;if(F.days.has(i)){if(F.days.size>1)F.days.delete(i)}else F.days.add(i);paintDays()}
});
$('ovDetail').addEventListener('click',e=>{
  const sb=e.target.closest('[data-sec]');if(sb&&D){const ev=ST.get(D.id);if(!ev)return;const k=sb.dataset.sec;if((ev.sec||'')===k)return;const prev=C.clean(ev);
    ST.put({...ev,sec:k});fillDetail();C.toast('No cronograma: '+(CRSEC.find(x=>x[0]===k)||['',''])[1].replace(/^\S+\s/,''),'Desfazer',()=>{ST.put(prev);if(D)fillDetail()});return}
  const a=e.target.closest('[data-act]');if(!a||!D)return;
  const ev=ST.get(D.id);if(!ev)return;
  if(a.dataset.act==='edit')openForm({ev,occ:D.occ});
  else if(a.dataset.act==='delete')askDelete(ev,D.occ);
  else if(a.dataset.act==='toggle')toggleDone();
  else if(a.dataset.act==='gsend'){a.disabled=true;a.textContent='Enviando…';G.send(ev).finally(()=>refreshOpenDetail())}
});
C.on('hide',id=>{if(id==='ovDetail')D=null});
$('form').addEventListener('submit',e=>{e.preventDefault();saveForm()});
$('fDel').addEventListener('click',()=>{if(F.ev)askDelete(F.ev,F.occ||F.ev.date)});
let lastDate=null;
$('fDate').addEventListener('focus',()=>{lastDate=$('fDate').value});
$('fDate').addEventListener('change',()=>{
  const d=$('fDate').value;if(!isDate(d))return;const len=lastDate&&isDate(lastDate)?Math.max(0,diff(lastDate,$('fEnd').value||lastDate)):0;
  if(!$('fEnd').value||$('fEnd').value<d||lastDate)$('fEnd').value=add(d,len);lastDate=d;
  if($('fRep').value!=='custom'){F.days=new Set([parse(d).getDay()]);paintDays()}
  fillRepOptions();syncRepUI();
});
$('fEnd').addEventListener('change',()=>{if($('fEnd').value<$('fDate').value)$('fEnd').value=$('fDate').value});
let lastStart=null;
$('fStart').addEventListener('focus',()=>{lastStart=$('fStart').value});
$('fStart').addEventListener('change',()=>{const ns=toMin($('fStart').value);const dur=lastStart?toMin($('fEndT').value)-toMin(lastStart):60;$('fEndT').value=fmtT(Math.min(ns+Math.max(dur,15),1439));lastStart=$('fStart').value});
for(const id of['fRep','fUnit','fAll'])$(id).addEventListener('change',syncRepUI);

function onClick(e){
  if(Date.now()-noClick<400)return;
  if(e.target.closest('#agTk')){onTkClick(e);return}
  const evb=e.target.closest('[data-id]');if(evb){openDetail(evb.dataset.id,evb.dataset.occ);return}
  const op=e.target.closest('[data-open]');if(op){setCursor(op.dataset.open);S.pop=false;setView('day');return}
  const pk=e.target.closest('[data-pick]');if(pk){setCursor(pk.dataset.pick);S.auto=true;render();return}
  const v=e.target.closest('[data-v]');if(v){setView(v.dataset.v);return}
  const mi=e.target.closest('[data-mini]');if(mi){S.mini=monthStart(addMonth(S.mini,+mi.dataset.mini));render();return}
  const fl=e.target.closest('[data-flt]');if(fl){const c=fl.dataset.flt;S.hidden.has(c)?S.hidden.delete(c):S.hidden.add(c);LS.set('fpag.hidden',[...S.hidden]);render();return}
  const sr=e.target.closest('[data-src]');if(sr){const k=sr.dataset.src;S.show[k]=!S.show[k];LS.set('fpag.show',S.show);if(k==='google'){G.on=S.show.google;LS.set('fpag.g',G.on)}render();return}
  const ad=e.target.closest('[data-allday]');if(ad){openForm({date:ad.dataset.allday,allDay:true});return}
  const mc=e.target.closest('[data-mdate]');if(mc){if(mob()){setCursor(mc.dataset.mdate);setView('day')}else openForm({date:mc.dataset.mdate});return}
  const a=e.target.closest('[data-act]');if(!a){if(S.pop&&!e.target.closest('#minipop')){S.pop=false;render()}return}
  switch(a.dataset.act){
    case 'new':{const[r0,r1]=range();const t=today();const nm=Math.min(Math.ceil((nowMin()+1)/30)*30,1380);
      const d=S.view==='day'||S.view==='list'?S.cursor:(r0<=t&&t<=r1?t:(mob()?S.cursor:r0));openForm({date:d,start:nm,end:nm+60});break}
    case 'today':setCursor(today());S.auto=true;render();break;
    case 'prev':nav(-1);break;
    case 'next':nav(1);break;
    case 'panel':S.panel=!S.panel;LS.set('fpag.panel',S.panel);render();break;
    case 'tkpanel':if(mob()){S.tkOpen=!S.tkOpen}else{S.tk=!S.tk;LS.set('fpag.tk',S.tk)}renderTasks();break;
    case 'title':if(mob()){S.pop=!S.pop;S.mini=monthStart(S.cursor);render()}break;
    case 'install':S.pop=false;render();C.show('ovInstall');break;
    case 'listmore':S.listDays+=60;renderListBody();break;
    case 'grefresh':G.retry();render();break;
    case 'search':openSearch();break;
  }
}
/* ---------- lupa: buscar em toda a agenda ---------- */
let SQ='';
function nextOcc(ev){const t=today();if(!ev.rr)return ev.date;let d=ev.date<t?t:ev.date;for(let i=0;i<800;i++){if(occursOn(ev,d))return d;d=add(d,1)}let b=add(t,-1);for(let i=0;i<800&&b>=ev.date;i++){if(occursOn(ev,b))return b;b=add(b,-1)}return ev.date}
function searchAll(q){
  const n=C.norm(q.trim());if(!n)return[];const words=n.split(/\s+/);const hit=txt=>{const h=C.norm(txt);return words.every(w=>h.includes(w))};const out=[];
  for(const ev of ST.map.values()){if(!hit([ev.title,C.clientsTxt(ev),ev.notes,ev.loc].join(' ')))continue;out.push({id:ev.id,occ:nextOcc(ev),title:ev.title||'(Sem título)',sub:C.clientsTxt(ev),color:colorOf(ev.color),rep:!!ev.rr,time:ev.allDay?'':ev.start,kind:'Compromisso'})}
  const sv=S.show;S.show={own:false,google:true,post:true,meeting:true,task:true};let ext=[];try{ext=extItems()}finally{S.show=sv}
  const K={google:'Google Agenda',post:'Publicação',meeting:'Reunião',task:'Tarefa'};
  for(const e of ext){if(!hit([e.title,C.clientsTxt(e),e.notes,e.loc].join(' ')))continue;out.push({id:e.id,occ:e.date,title:e.title,sub:e.client?C.clientsTxt(e):'',color:colorOf(e.color),time:e.allDay?'':e.start,kind:K[e.src]||''})}
  const t=today();out.sort((a,b)=>{const fa=a.occ>=t,fb=b.occ>=t;if(fa!==fb)return fa?-1:1;return fa?a.occ.localeCompare(b.occ):b.occ.localeCompare(a.occ)});
  return out.slice(0,120);
}
function openSearch(){
  const el=C.modal({title:'Buscar na agenda',sub:'Procure por título, cliente, local ou observação. Mostra o próximo dia de cada compromisso.',body:
    '<label class="search" style="max-width:none">'+ic('search')+'<input class="inp" id="agSQ" type="search" placeholder="Ex.: Reino, reunião, fotos…" autocomplete="off" value="'+esc(SQ)+'"></label><div id="agSR" class="sres"></div>'});
  const inp=$('agSQ');const draw=()=>{SQ=inp.value;const r=searchAll(SQ);const t=today();
    $('agSR').innerHTML=!SQ.trim()?'<p class="note">Digite para buscar em todos os compromissos, tarefas, reuniões e publicações.</p>':r.length?r.map(x=>{const D=parse(x.occ);
      return '<button class="sr" data-sr="'+esc(x.id)+'" data-occ="'+x.occ+'" style="--c:'+x.color+'"><span class="sr-d'+(x.occ<t?' past':'')+'"><b>'+D.getDate()+'</b>'+MOS[D.getMonth()]+(D.getFullYear()!==new Date().getFullYear()?' '+D.getFullYear():'')+'</span><i></i><span class="sr-x"><b>'+esc(x.title)+'</b><small>'+[x.kind,x.time,x.sub,x.rep?'repete':''].filter(Boolean).map(esc).join(' · ')+'</small></span></button>'}).join(''):'<p class="note">Nada encontrado para “'+esc(SQ)+'”.</p>'};
  inp.oninput=draw;draw();setTimeout(()=>{inp.focus();inp.select()},40);
  el.querySelector('#agSR').onclick=e=>{const b=e.target.closest('[data-sr]');if(!b)return;const id=b.dataset.sr,occ=b.dataset.occ;C.hide('ovGen');
    if(C.cur==='agenda'){setCursor(occ);S.auto=true;render()}openDetail(id,occ)};
}
A.openSearch=openSearch;

/* criar arrastando / tocando na grade */
let drag=null;
const snap=m=>Math.max(0,Math.min(1410,Math.floor(m/30)*30));
let dsel=null,noClick=0;
/* ---------- arrastar compromissos para mudar dia e horário (como no Google Agenda) ---------- */
let mv=null;const snap15=m=>Math.max(0,Math.min(1440,Math.round(m/15)*15));
function evDown(e){
  const b=e.target.closest('.ev.dg');if(!b||e.button>0)return;
  const id=b.dataset.id,occ=b.dataset.occ;const col=b.closest('.col');if(!col)return;
  const it=findAny(id,occ);if(!it)return;
  const s0=toMin(it.start),e0=Math.max(toMin(it.end),s0+15);
  mv={b,id,occ,it,col,date:col.dataset.date,s0,e0,s:s0,en:e0,x:e.clientX,y:e.clientY,rz:!!e.target.closest('.ev-rz'),on:false,touch:e.pointerType!=='mouse',g:null,timer:null,dy0:null};
  const r=col.getBoundingClientRect();mv.grab=(e.clientY-r.top)/HR()*60-s0;
  if(mv.touch)mv.timer=setTimeout(()=>{if(mv&&!mv.on)mvBegin()},420);
}
function findAny(id,occ){
  if(id.startsWith('t:')){const t=C.S.tasks.get(id.slice(2));if(!t||!t.time)return null;return{kind:'task',ref:t,title:t.title,start:t.time,end:fmtT(toMin(t.time)+(+t.dur||60)),color:'#c9b89c'}}
  if(id.startsWith('l:')){const l=C.S.lembretes&&C.S.lembretes.get(id.slice(2));if(!l||!l.time)return null;return{kind:'lemb',ref:l,title:l.title,start:l.time,end:fmtT(toMin(l.time)+30),color:'#f6871f'}}
  if(/^[a-z]:/.test(id))return null;
  const ev=ST.get(id);if(!ev||ev.allDay||spanOf(ev))return null;return{kind:'own',ref:ev,title:ev.title,start:ev.start,end:ev.end,color:colorOf(ev.color)};
}
function mvBegin(){mv.on=true;mv.b.classList.add('ev-moving');if(mv.touch&&navigator.vibrate)try{navigator.vibrate(12)}catch(_){}
  const g=document.createElement('div');g.className='ghost evg';g.style.setProperty('--c',mv.it.color);mv.g=g;mv.col.appendChild(g);mvPaint()}
function mvPaint(){if(!mv||!mv.g)return;const hr=HR();if(mv.g.parentNode!==mv.col)mv.col.appendChild(mv.g);
  mv.g.style.top=(mv.s*hr/60)+'px';mv.g.style.height=Math.max((mv.en-mv.s)*hr/60-2,18)+'px';
  mv.g.innerHTML='<b>'+esc(mv.it.title||'')+'</b><span>'+fmtT(mv.s)+' – '+fmtT(Math.min(mv.en,1439))+(mv.date!==mv.occ?' · '+WDS[parse(mv.date).getDay()]+' '+mv.date.slice(8):'')+'</span>'}
window.addEventListener('pointermove',e=>{if(!mv)return;
  if(!mv.on){const d=Math.hypot(e.clientX-mv.x,e.clientY-mv.y);if(mv.touch){if(d>8){clearTimeout(mv.timer);mv=null}return}if(d<5)return;mvBegin()}
  e.preventDefault();
  const el=document.elementFromPoint(e.clientX,e.clientY);const c=el&&el.closest&&el.closest('.col');
  if(c&&!mv.rz&&c!==mv.col){mv.col=c;mv.date=c.dataset.date}
  const r=mv.col.getBoundingClientRect();const m=(e.clientY-r.top)/HR()*60;
  if(mv.rz){mv.en=Math.max(mv.s+15,snap15(m))}
  else{const dur=mv.e0-mv.s0;let ns=snap15(m-mv.grab);ns=Math.max(0,Math.min(1440-dur,ns));mv.s=ns;mv.en=ns+dur}
  const gb=$('gb');if(gb){const gr=gb.getBoundingClientRect();if(e.clientY>gr.bottom-30)gb.scrollTop+=10;else if(e.clientY<gr.top+30)gb.scrollTop-=10}
  mvPaint();
},{passive:false});
window.addEventListener('pointerup',()=>{if(!mv)return;const m=mv;mv=null;clearTimeout(m.timer);if(m.g)m.g.remove();m.b.classList.remove('ev-moving');
  if(!m.on)return;noClick=Date.now();
  if(m.s===m.s0&&m.en===m.e0&&m.date===m.occ)return;
  mvApply(m)});
window.addEventListener('pointercancel',()=>{if(!mv)return;clearTimeout(mv.timer);if(mv.g)mv.g.remove();mv.b.classList.remove('ev-moving');mv=null});
function mvApply(m){const st=fmtT(m.s),en=fmtT(Math.min(m.en,1439));const lab=(m.date!==m.occ?WD[parse(m.date).getDay()].toLowerCase()+', '+m.date.slice(8)+'/'+m.date.slice(5,7)+', ':'')+st+' – '+en;
  if(m.it.kind==='task'){const t=m.it.ref;const prev=C.clean(t);C.S.tasks.put({...t,date:m.date,time:st,dur:m.en-m.s});C.toast('Tarefa movida para '+lab,'Desfazer',()=>C.S.tasks.put(prev));return}
  if(m.it.kind==='lemb'){const l=m.it.ref;const prev=C.clean(l);C.S.lembretes.put({...l,date:m.date,time:st});C.toast('Lembrete movido para '+lab,'Desfazer',()=>C.S.lembretes.put(prev));return}
  const ev=m.it.ref;
  const data={title:ev.title,client:ev.client||'Geral',clients:ev.clients||[],color:ev.color,date:m.date,endDate:m.date,allDay:false,start:st,end:en,loc:ev.loc||'',notes:ev.notes||'',sec:ev.sec||'',rr:ev.rr||null};
  if(!ev.rr){const prev=C.clean(ev);ST.put({...ev,date:m.date,endDate:m.date,start:st,end:en});C.toast('Movido para '+lab+(ev.gid?' · no Google Agenda continua o horário antigo':''),'Desfazer',()=>ST.put(prev));return}
  const done=(ev.dd||[]).includes(m.occ);
  C.choose('Mudar evento recorrente',[['one','Somente este evento'],['following','Este e os seguintes'],['all','Todos os eventos']],scope=>applyEdit(scope,ev,m.occ,data,done));
}
function paintSel(){for(const c of cal.querySelectorAll('.dsel'))c.classList.remove('dsel');if(!dsel||dsel.a===dsel.b)return;const[a,b]=dsel.a<dsel.b?[dsel.a,dsel.b]:[dsel.b,dsel.a];
  for(const c of cal.querySelectorAll(dsel.sel)){const d=c.dataset.mdate||c.dataset.allday;if(d>=a&&d<=b)c.classList.add('dsel')}}
function onPointerDown(e){
  const dc=e.target.closest('[data-mdate],[data-allday]');
  if(dc&&e.pointerType==='mouse'&&e.button===0&&!e.target.closest('[data-id],[data-open]')){const d=dc.dataset.mdate||dc.dataset.allday;dsel={a:d,b:d,sel:dc.dataset.mdate?'[data-mdate]':'[data-allday]'};e.preventDefault();return}
  const col=e.target.closest('.col');if(!col||e.target.closest('.ev')||e.button!==0)return;
  const r=col.getBoundingClientRect();const m=snap((e.clientY-r.top)/HR()*60);
  drag={col,date:col.dataset.date,m0:m,s:m,e:m+60,x:e.clientX,y:e.clientY,type:e.pointerType,t:Date.now(),moved:false,g:null};
  if(e.pointerType==='mouse'){e.preventDefault();const g=document.createElement('div');g.className='ghost';col.appendChild(g);drag.g=g;paintGhost()}
}
function paintGhost(){if(!drag||!drag.g)return;const hr=HR();drag.g.style.top=(drag.s*hr/60)+'px';drag.g.style.height=Math.max((drag.e-drag.s)*hr/60-2,20)+'px';drag.g.textContent=fmtT(drag.s)+' – '+fmtT(Math.min(drag.e,1439))}
window.addEventListener('pointermove',e=>{
  if(dsel){const el=document.elementFromPoint(e.clientX,e.clientY);const c=el&&el.closest&&el.closest(dsel.sel);if(c){const d=c.dataset.mdate||c.dataset.allday;if(d!==dsel.b){dsel.b=d;paintSel()}}return}
  if(!drag||drag.type!=='mouse')return;
  if(Math.abs(e.clientY-drag.y)>6)drag.moved=true;
  if(drag.moved){const r=drag.col.getBoundingClientRect();const m=snap((e.clientY-r.top)/HR()*60);drag.s=Math.min(drag.m0,m);drag.e=Math.max(drag.m0,m)+30;paintGhost()}
});
window.addEventListener('pointerup',e=>{
  if(dsel){const s=dsel;dsel=null;paintSel();if(s.a!==s.b){const[a,b]=s.a<s.b?[s.a,s.b]:[s.b,s.a];noClick=Date.now();openForm({date:a,endDate:b,allDay:true})}return}
  if(!drag)return;const d=drag;drag=null;if(d.g)d.g.remove();
  if(d.type!=='mouse'&&lp&&lp.armed)return;
  if(d.type!=='mouse'&&(Math.hypot(e.clientX-d.x,e.clientY-d.y)>10||Date.now()-d.t>700))return;
  const s=d.moved?d.s:d.m0,en=d.moved?d.e:d.m0+60;
  openForm({date:d.date,start:s,end:Math.min(en,1439)});
});
window.addEventListener('pointercancel',()=>{if(drag&&drag.g)drag.g.remove();drag=null;if(dsel){dsel=null;paintSel()}});
/* no celular: segure o dedo na grade e arraste para escolher o horário */
let lp=null;
function lpStart(e){
  const col=e.target.closest('.col');if(!col||e.target.closest('.ev')||e.touches.length!==1){lp=null;return}
  const t=e.touches[0];const r=col.getBoundingClientRect();const m=snap((t.clientY-r.top)/HR()*60);
  lp={col,date:col.dataset.date,m0:m,s:m,e:m+30,x:t.clientX,y:t.clientY,armed:false,g:null};
  lp.timer=setTimeout(()=>{if(!lp)return;lp.armed=true;if(navigator.vibrate)try{navigator.vibrate(12)}catch(_){}const g=document.createElement('div');g.className='ghost';col.appendChild(g);lp.g=g;lpPaint()},380);
}
function lpPaint(){if(!lp||!lp.g)return;const hr=HR();lp.g.style.top=(lp.s*hr/60)+'px';lp.g.style.height=Math.max((lp.e-lp.s)*hr/60-2,20)+'px';lp.g.textContent=fmtT(lp.s)+' – '+fmtT(Math.min(lp.e,1439))}
function lpMove(e){if(!lp)return;const t=e.touches[0];
  if(!lp.armed){if(Math.hypot(t.clientX-lp.x,t.clientY-lp.y)>8){clearTimeout(lp.timer);lp=null}return}
  e.preventDefault();const r=lp.col.getBoundingClientRect();const m=snap((t.clientY-r.top)/HR()*60);lp.s=Math.min(lp.m0,m);lp.e=Math.max(lp.m0,m)+30;lpPaint()}
function lpEnd(){if(!lp)return;const l=lp;clearTimeout(l.timer);if(l.g)l.g.remove();if(l.armed){setTimeout(()=>{lp=null},50);openForm({date:l.date,start:l.s,end:Math.min(l.e,1439)})}else lp=null}
let tx=null;
function onTouchStart(e){const t=e.touches[0];tx={x:t.clientX,y:t.clientY,t:Date.now()}}
function onTouchEnd(e){if(!tx)return;if((lp&&lp.armed)||Date.now()-noClick<500){tx=null;return}const t=e.changedTouches[0];const dx=t.clientX-tx.x,dy=t.clientY-tx.y;const fast=Date.now()-tx.t<600;tx=null;
  if(fast&&Math.abs(dx)>70&&Math.abs(dx)>2*Math.abs(dy)&&S.view!=='list'){if(drag){if(drag.g)drag.g.remove();drag=null}nav(dx<0?1:-1)}}
document.addEventListener('keydown',e=>{
  if(C.cur!=='agenda'||C.anyOpen()||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.target.closest('input,textarea,select'))return;
  const k=e.key.toLowerCase();
  const map={d:'day',s:'week',w:'week',m:'month',l:'list'};
  if(map[k]){setView(map[k]);e.preventDefault()}
  else if(k==='t'||k==='h'){setCursor(today());S.auto=true;render()}
  else if(k==='n'||k==='c'){e.preventDefault();openForm({date:S.cursor,start:9*60,end:10*60})}
  else if(e.key==='/'){e.preventDefault();openSearch()}
  else if(e.key==='ArrowLeft'||k==='j')nav(-1);
  else if(e.key==='ArrowRight'||k==='k')nav(1);
});
setInterval(()=>{if(C.cur!=='agenda')return;const hr=HR();for(const n of document.querySelectorAll('.now'))n.style.top=(nowMin()*hr/60)+'px'},60000);
setInterval(()=>{if(C.cur!=='agenda'||document.hidden||!G.on)return;const[a,b]=range();G.ensure(a,b)},60000);
window.addEventListener('resize',()=>{const gb=$('gb'),tg=$('tg');if(gb&&tg)tg.style.setProperty('--sb',(gb.offsetWidth-gb.clientWidth)+'px')});

C.area('agenda',{title:'Agenda',mount,render:o=>{if(o&&o.date){setCursor(o.date);S.view='day';S.auto=true}render()},leave(){S.pop=false;cal=null}});
A.count=()=>{const t=today();return A.itemsFor(t).length};
})();
