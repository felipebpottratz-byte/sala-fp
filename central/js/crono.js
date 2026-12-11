/* Central FP · Cronogramas semanais por cliente (texto pronto para o grupo de WhatsApp) */
(function(){
const {$,esc,ic}=C;
const ST=C.S.crono;

const SECS=[
  ['social','💡 SOCIAL MEDIA','A atualizar.'],
  ['acomp','📌 ACOMPANHAMENTO','A atualizar.'],
  ['aprov','📝 EM APROVAÇÃO','A atualizar.'],
  ['orc','💰 EM ORÇAMENTO','A atualizar.'],
  ['aguard','⏳ AGUARDANDO CLIENTE','A atualizar.'],
  ['prod','🎨 EM PRODUÇÃO','A atualizar.'],
  ['fin','✅ FINALIZADOS','A atualizar conforme entregas.']
];
const SECNAME={social:'Social Media',acomp:'Acompanhamento',aprov:'Em aprovação',orc:'Em orçamento',aguard:'Aguardando cliente',prod:'Em produção',fin:'Finalizados'};
const DIAS=['DOMINGO','SEGUNDA','TERÇA','QUARTA','QUINTA','SEXTA','SÁBADO'];

/* modelo do O Suíço (exemplo enviado), usado só enquanto a ficha não foi salva */
const it=t=>({id:C.newId('c'),t});
const SEED={
  'o suico':{title:'O SUÍÇO RESTAURANTE',social:'09h às 11h',traf:'11h às 12h',meta:'01 post + 05 stories/dia',
    sec:{social:['Divulgação do restaurante no novo endereço.','Fortalecimento da identidade visual.','Apresentação do ambiente e gastronomia.','Conteúdos institucionais.','Google Meu Negócio: conferir dados e informações.'].map(it),
      acomp:['Materiais de reabertura.','Comunicação do novo endereço.'].map(it),aprov:[],orc:[],aguard:[],prod:[it('Campanha de lançamento.')],fin:[]}}
};

const LS=C.LS;
const CR={client:LS.get('fpc.cr.client',''),week:null,compact:LS.get('fpc.cr.compact',false)};
let root=null;

const slug=s=>C.norm(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'geral';
const clients=()=>C.CLIENTS.map(c=>c[0]);
function monday(s){const d=C.parse(s);const w=(d.getDay()+6)%7;return C.add(s,-w)}
/* no sábado e no domingo o cronograma já mostra a semana que vai começar */
function curWeek(){const t=C.today();const g=C.parse(t).getDay();return g===6||g===0?C.add(monday(t),7):monday(t)}
function blank(client){
  const s=SEED[C.norm(client)];
  if(s)return C.clean({id:slug(client),client,...s});
  return{id:slug(client),client,title:String(client).toUpperCase(),social:'',traf:'',meta:'',sec:Object.fromEntries(SECS.map(x=>[x[0],[]]))};
}
function fichaOf(client){
  const f=ST.get(slug(client));
  const b=f?C.clean(f):blank(client);
  b.sec=b.sec||{};for(const[k]of SECS)if(!Array.isArray(b.sec[k]))b.sec[k]=[];
  b.sent=b.sent||{};
  return b;
}
function save(f){ST.put(f)}

/* pautas da semana a partir da agenda (compromissos, reuniões, tarefas e Google) */
const hh=t=>{const m=C.toMin(t);const h=Math.floor(m/60),mm=m%60;return C.pad(h)+'h'+(mm?C.pad(mm):'')};
function pautas(client,ws){
  const n=C.norm(client);const days=[];
  for(let i=0;i<7;i++){
    const d=C.add(ws,i);let items=[];
    try{items=C.A.itemsFor(d)}catch(e){items=[]}
    const seen=new Set();const list=[];
    for(const x of items){
      const ev=x.ev;if(!ev||ev.src==='post')continue;
      if(ev.sec)continue;
      const match=C.clientsOf(ev).some(c=>C.norm(c)===n)||C.norm(ev.title).includes(n);
      if(!match)continue;
      const key=(ev.id||'')+'|'+x.occ;if(seen.has(key))continue;seen.add(key);
      let title=String(ev.title||'').trim()||'(sem título)';if(!/[.!?…]$/.test(title))title+='.';
      const timed=!ev.allDay&&x.len===0&&ev.start;
      list.push({t:timed?hh(ev.start)+(ev.end&&C.toMin(ev.end)>C.toMin(ev.start)?' às '+hh(ev.end):'')+': '+title:title,m:timed?C.toMin(ev.start):-1});
    }
    list.sort((a,b)=>a.m-b.m);
    if(list.length)days.push({d,list});
  }
  return days;
}
/* tarefas e compromissos da agenda marcados com uma seção do cronograma */
function taskSec(client,k,ws){const n=C.norm(client);const out=[];
  for(const ev of C.S.agenda.all()){if(!ev.sec)continue;if(!(C.clientsOf(ev).some(c=>C.norm(c)===n)||C.norm(ev.title).includes(n)))continue;
    const done=!ev.rr&&ev.done;const sk=done?'fin':ev.sec;if(sk!==k)continue;
    if(sk==='fin'&&ws&&C.isDate(ev.date)&&ev.date<C.add(ws,-7))continue;
    let x=String(ev.title||'').trim();if(!x)continue;if(!/[.!?…]$/.test(x))x+='.';
    if(!ev.rr&&C.isDate(ev.date)&&sk!=='fin')x+=' ('+ev.date.slice(8)+'/'+ev.date.slice(5,7)+(ev.allDay?'':' '+hh(ev.start))+')';out.push({id:ev.id,t:x,ag:1,occ:ev.date})}
  for(const t of C.S.tasks.all()){if(!t.sec)continue;if(!C.clientsOf(t).some(c=>C.norm(c)===n))continue;const sk=t.done?'fin':t.sec;if(sk!==k)continue;
    let x=String(t.title||'').trim();if(!x)continue;if(!/[.!?…]$/.test(x))x+='.';if(!t.done&&C.isDate(t.due))x+=' (prazo '+t.due.slice(8)+'/'+t.due.slice(5,7)+')';out.push({id:t.id,t:x})}
  return out}
function weekLabel(ws){
  const we=C.add(ws,6);
  const a=ws.slice(8),b=we.slice(8)+'/'+we.slice(5,7);
  return ws.slice(5,7)===we.slice(5,7)?a+' A '+b:a+'/'+ws.slice(5,7)+' A '+b;
}
function buildText(f,ws){
  const L=[];
  L.push('📌 MARKETING | '+(f.title||String(f.client).toUpperCase()));
  L.push('📅 CRONOGRAMA | '+weekLabel(ws));
  if(f.social)L.push('📱 Social Media: '+f.social);
  if(f.traf)L.push('📢 Tráfego: '+f.traf);
  if(f.meta)L.push('📸 Meta geral: '+f.meta);
  L.push('📋 PAUTAS DA SEMANA');
  const pd=pautas(f.client,ws);
  if(!pd.length)L.push('• A atualizar.');
  for(const day of pd){L.push(DIAS[C.parse(day.d).getDay()]+' | '+day.d.slice(8)+'/'+day.d.slice(5,7));for(const p of day.list)L.push('• '+p.t)}
  for(const[k,h,empty]of SECS){
    L.push(h);
    const items=(f.sec[k]||[]).map(x=>String(x.t||'').trim()).filter(Boolean).concat(taskSec(f.client,k,ws).map(x=>x.t));
    if(!items.length)L.push('• '+empty);
    for(const t of items)L.push('• '+t);
  }
  return L.join(CR.compact?'\n':'\n\n');
}

/* ---------- tela ---------- */
const CSS=`
.cr{display:grid;grid-template-columns:210px minmax(0,1fr) minmax(0,380px);gap:16px;align-items:start}
.cr-list{padding:8px;display:grid;gap:2px;position:sticky;top:0}
.cr-list button{display:flex;align-items:center;gap:10px;min-height:40px;padding:0 10px;border-radius:10px;text-align:left;font-size:14px}
.cr-list button:hover{background:var(--raised)}
.cr-list button[aria-current=true]{background:#2b2333;font-weight:600}
.cr-list i{flex:none;width:9px;height:9px;border-radius:50%;background:var(--c)}
.cr-list small{margin-left:auto;font-size:11px;font-weight:700;color:var(--muted)}
.cr-list small.ok{color:var(--green)}.cr-list small.chg{color:#e6c86e}
.cr-ed{display:grid;gap:14px}
.cr-ed .card{padding:16px}
.cr-ed h3{margin:0 0 10px;font-size:15px;display:flex;justify-content:space-between;align-items:center;gap:8px}
.cr-ed h3 small{color:var(--muted);font-weight:500;font-size:12px}
.cr-it{display:grid;grid-template-columns:minmax(0,1fr) 128px 36px;gap:6px;align-items:center;margin-bottom:6px}
.cr-it .inp{min-height:38px}
.cr-add{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px}
.cr-add .inp{min-height:38px}
.cr-pv{position:sticky;top:0;display:grid;gap:10px}
.cr-pv pre{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;background:#0f1a14;border:1px solid #23362a;border-radius:14px;padding:14px 16px;max-height:calc(100dvh - 280px);overflow-y:auto}
.cr-pv .acts{display:flex;gap:8px;flex-wrap:wrap}
.cr-pv .acts .btn{flex:1}
.wa,.btn.wa{background:#25d366;color:#08240f;border-color:transparent}.wa:hover,.btn.wa:hover{background:#3ee07c;border-color:transparent}
.cr-st{font-size:12px;color:var(--muted)}.cr-st b{color:var(--green)}.cr-st em{font-style:normal;color:#e6c86e;font-weight:700}
.cr-wk{display:flex;align-items:center;gap:6px}
.cr-wk b{min-width:150px;text-align:center;font-variant-numeric:tabular-nums}
.cr-pa{display:grid;gap:4px;font-size:14px}
.cr-pa .d{font-weight:700;color:var(--accent);font-size:12px;margin-top:6px}
.cr-sel{display:none}
.cr-tk{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:6px 10px;margin-bottom:6px;border:1px dashed var(--border);border-radius:10px;font-size:14px}.cr-tk span{display:flex;gap:8px;align-items:center}.cr-tk .i{width:15px;height:15px;color:var(--muted)}
@media (max-width:1100px){.cr{grid-template-columns:200px minmax(0,1fr)}.cr-pv{grid-column:1/-1;position:static}.cr-pv pre{max-height:none}}
@media (max-width:820px){.cr{grid-template-columns:minmax(0,1fr)}.cr-pv{order:-1}.cr-pv pre{max-height:45dvh}.cr-list{display:none}.cr-sel{display:block}.cr-it{grid-template-columns:minmax(0,1fr) 36px}.cr-it select{grid-column:1}.cr-wk b{min-width:0}}
`;
if(!document.getElementById('cr-css')){const s=document.createElement('style');s.id='cr-css';s.textContent=CSS;document.head.appendChild(s)}

function mount(v){
  if(!CR.week||!CR.manual)CR.week=curWeek();
  if(!CR.client||!clients().includes(CR.client))CR.client=clients()[0];
  v.innerHTML='<div class="page" style="max-width:1500px"><div class="ph"><div><h1>Cronogramas <em>da semana</em></h1><p>O texto de cada cliente, pronto para o grupo de marketing no WhatsApp.</p></div>'+
    '<div class="cr-wk"><button class="icon" data-cr="prev" aria-label="Semana anterior">'+ic('left')+'</button><b id="crWk"></b><button class="icon" data-cr="next" aria-label="Próxima semana">'+ic('right')+'</button><button class="btn" data-cr="today">Esta semana</button></div></div>'+
    '<select class="inp cr-sel" id="crSel" aria-label="Cliente" style="margin-bottom:14px"></select>'+
    '<div class="cr"><nav class="card cr-list" id="crList" aria-label="Clientes"></nav><div class="cr-ed" id="crEd"></div><aside class="cr-pv" id="crPv"></aside></div></div>';
  root=v;
  v.addEventListener('click',onClick);
  v.addEventListener('change',onChange);
  v.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('[data-add-in]')){e.preventDefault();addItem(e.target.dataset.addIn)}});
  render();
}
let editing=false;
function render(){
  if(C.cur!=='cronogramas'||!root)return;
  const ae=document.activeElement;
  if(ae&&root.contains(ae)&&ae.matches('input,textarea')&&ae.closest('#crEd')){editing=true;renderSide();return}
  editing=false;
  renderSide();renderEditor();
}
function renderSide(){
  const ws=CR.week;
  $('crWk').textContent=weekLabel(ws).toLowerCase().replace(' a ',' a ');
  const opts=clients();
  $('crList').innerHTML=opts.map(c=>{const f=ST.get(slug(c));const s=f&&f.sent&&f.sent[ws];let tag='';
    if(s){tag=s.text===buildText(fichaOf(c),ws)?'<small class="ok">enviado</small>':'<small class="chg">mudou</small>'}
    return'<button data-cr-c="'+esc(c)+'" aria-current="'+(c===CR.client)+'"><i style="--c:'+C.clientColor(c)+'"></i>'+esc(c)+tag+'</button>'}).join('');
  $('crSel').innerHTML=opts.map(c=>'<option'+(c===CR.client?' selected':'')+'>'+esc(c)+'</option>').join('');
  renderPreview();
}
function renderPreview(){
  const f=fichaOf(CR.client);const ws=CR.week;const text=buildText(f,ws);const s=f.sent[ws];
  let st='Ainda não enviado nesta semana.';
  if(s){const d=new Date(s.at);st='Enviado em '+C.pad(d.getDate())+'/'+C.pad(d.getMonth()+1)+' às '+C.pad(d.getHours())+':'+C.pad(d.getMinutes())+(s.text===text?' <b>✓ igual ao atual</b>':' · <em>mudou desde o envio</em>')}
  $('crPv').innerHTML='<div class="acts"><button class="btn big wa" data-cr="wa">'+ic('wa')+'Enviar no WhatsApp</button><button class="btn big" data-cr="copy">'+ic('copy')+'Copiar</button><button class="btn big" data-cr="paste">'+ic('edit')+'Colar cronograma pronto</button></div>'+
    '<p class="cr-st">'+st+'</p><pre id="crTxt">'+esc(text)+'</pre>'+
    '<label class="check" style="font-size:13px"><input type="checkbox" id="crCompact"'+(CR.compact?' checked':'')+'> Sem linha em branco entre os itens</label>'+
    '<p class="note">"Enviar no WhatsApp" abre o WhatsApp com o texto pronto: escolha o grupo do cliente e toque em enviar.</p>';
}
function renderEditor(){
  const f=fichaOf(CR.client);const ws=CR.week;
  const pd=pautas(f.client,ws);
  const secOpts=cur=>SECS.map(([k])=>'<option value="'+k+'"'+(k===cur?' selected':'')+'>'+SECNAME[k]+'</option>').join('');
  let h='<div class="card"><h3>Cabeçalho <small>vale para todas as semanas</small></h3>'+
    '<label class="f">Nome no título<input class="inp" data-h="title" value="'+esc(f.title||'')+'"></label>'+
    '<div class="row3" style="margin-top:10px"><label class="f">Social Media<input class="inp" data-h="social" value="'+esc(f.social||'')+'" placeholder="09h às 11h"></label>'+
    '<label class="f">Tráfego<input class="inp" data-h="traf" value="'+esc(f.traf||'')+'" placeholder="11h às 12h"></label>'+
    '<label class="f">Meta geral<input class="inp" data-h="meta" value="'+esc(f.meta||'')+'" placeholder="01 post + 05 stories/dia"></label></div></div>';
  h+='<div class="card"><h3>📋 Pautas da semana <small>vêm da Agenda</small></h3><div class="cr-pa">'+
    (pd.length?pd.map(d=>'<div class="d">'+DIAS[C.parse(d.d).getDay()]+' | '+d.d.slice(8)+'/'+d.d.slice(5,7)+'</div>'+d.list.map(p=>'<div>• '+esc(p.t)+'</div>').join('')).join(''):
      '<span class="note">Nenhum compromisso de '+esc(f.client)+' nesta semana. Na Agenda, escolha o cliente no compromisso (ou coloque o nome dele no título) que ele aparece aqui.</span>')+
    '</div><p class="note" style="margin-top:10px"><a href="#agenda" data-area="agenda" class="linkbtn">Abrir a Agenda</a></p></div>';
  for(const[k,head]of SECS){
    const list=f.sec[k]||[];
    h+='<div class="card"><h3>'+esc(head)+(k==='fin'&&list.length?'<button class="linkbtn" data-cr="clearfin">Limpar finalizados</button>':'')+'</h3>'+
      taskSec(f.client,k,ws).map(x=>'<div class="cr-tk"><span>'+ic(x.ag?'agenda':'pauta')+esc(x.t)+'</span><button class="linkbtn" '+(x.ag?'data-cr-ag="'+esc(x.id)+'" data-occ="'+esc(x.occ||'')+'">da Agenda · abrir':'data-cr-tk="'+esc(x.id)+'">da aba Tarefas · abrir')+'</button></div>').join('')+
      list.map(x=>'<div class="cr-it"><input class="inp" data-it="'+esc(x.id)+'" data-sec="'+k+'" value="'+esc(x.t||'')+'" aria-label="Item"><select class="inp" data-mv="'+esc(x.id)+'" data-sec="'+k+'" aria-label="Mover para">'+secOpts(k)+'</select><button class="icon sm" data-del="'+esc(x.id)+'" data-sec="'+k+'" aria-label="Excluir item">'+ic('trash')+'</button></div>').join('')+
      '<div class="cr-add"><input class="inp" data-add-in="'+k+'" placeholder="Adicionar em '+esc(SECNAME[k])+'"><button class="btn" data-add="'+k+'">'+ic('plus')+'Adicionar</button></div></div>';
  }
  $('crEd').innerHTML=h;
}
function addItem(k){
  const inp=root.querySelector('[data-add-in="'+k+'"]');const t=inp&&inp.value.trim();if(!t)return;
  const f=fichaOf(CR.client);f.sec[k].push({id:C.newId('c'),t});save(f);inp.value='';editing=false;renderEditor();renderSide();
  const n=root.querySelector('[data-add-in="'+k+'"]');if(n&&!C.mob())n.focus();
}
/* colar um cronograma já pronto (do WhatsApp ou de outro lugar) e preencher as seções */
function parsePasted(txt){const out={sec:{},head:{},pautas:0};let cur=null;
  const SECK=[[/social\s*media/,'social'],[/acompanhamento/,'acomp'],[/aprova/,'aprov'],[/orcamento/,'orc'],[/aguardando/,'aguard'],[/producao/,'prod'],[/finalizad|entregue/,'fin'],[/pautas?/,'pautas']];
  for(let raw of String(txt).replace(/\r/g,'').split('\n')){const line=raw.replace(/\*/g,'').trim();if(!line)continue;
    const n=C.norm(line).replace(/[^a-z0-9|:%/ ]+/g,' ').replace(/\s+/g,' ').trim();
    let m=line.match(/^[^A-Za-zÀ-ú0-9]*marketing\s*\|\s*(.+)$/i);if(m){out.head.title=m[1].trim();cur=null;continue}
    if(/^cronograma\b/.test(n)||/^cronograma \|/.test(n)){cur=null;continue}
    m=line.match(/^[^A-Za-zÀ-ú0-9]*social\s*media\s*:\s*(.+)$/i);if(m){out.head.social=m[1].trim();continue}
    m=line.match(/^[^A-Za-zÀ-ú0-9]*tr[aá]fego\s*:\s*(.+)$/i);if(m){out.head.traf=m[1].trim();continue}
    m=line.match(/^[^A-Za-zÀ-ú0-9]*meta(\s*geral)?\s*:\s*(.+)$/i);if(m){out.head.meta=m[2].trim();continue}
    const bullet=/^\s*([•·\-–—*▪◦●]|\d+[.)])\s*/.test(raw.trim());
    if(!bullet&&n.length<40){const hit=SECK.find(([re])=>re.test(n));if(hit){cur=hit[1];continue}}
    if(cur==='pautas'){if(bullet)out.pautas++;continue}
    if(!cur)continue;
    if(!bullet&&/^(domingo|segunda|terca|quarta|quinta|sexta|sabado)\b/.test(n))continue;
    const t=line.replace(/^([•·\-–—*▪◦●]|\d+[.)])\s*/,'').trim();
    if(!t||/^a atualizar/i.test(t))continue;
    (out.sec[cur]=out.sec[cur]||[]).push(t)}
  return out}
function openPaste(){const c=CR.client;
  C.modal({wide:true,title:'Colar cronograma pronto · '+c,sub:'Cole o texto inteiro (por exemplo, o último cronograma mandado no grupo). A Central separa os itens pelas seções: Social Media, Acompanhamento, Em aprovação, Em orçamento, Aguardando cliente, Em produção e Finalizados.',body:
    '<textarea class="inp" id="cpT" rows="12" placeholder="Cole aqui o cronograma…"></textarea>'+
    '<div class="seg" id="cpM" style="margin-top:10px"><button data-m="rep" aria-selected="true">Substituir as seções</button><button data-m="add" aria-selected="false">Adicionar ao que já tem</button></div>'+
    '<div id="cpR" class="cp-r note" style="margin-top:10px">Cole o texto para ver o que vai entrar.</div>',
    foot:'<button class="btn" data-close>Cancelar</button><button class="btn primary" id="cpOk" disabled>Aplicar no cronograma</button>'});
  let mode='rep',res=null;
  const show=()=>{res=parsePasted($('cpT').value);const n=Object.values(res.sec).reduce((a,l)=>a+l.length,0);$('cpOk').disabled=!n&&!Object.keys(res.head).length;
    $('cpR').innerHTML=(n||Object.keys(res.head).length?'<b>Vai entrar:</b> '+SECS.map(([k])=>res.sec[k]&&res.sec[k].length?SECNAME[k]+' ('+res.sec[k].length+')':'').filter(Boolean).join(' · ')+
      (res.head.social||res.head.traf||res.head.meta?' · cabeçalho (Social Media, Tráfego, Meta)':''):'Nenhum item reconhecido ainda.')+
      (res.pautas?'<br>'+(res.pautas>1?'As '+res.pautas+' pautas':'A pauta')+' da semana não '+(res.pautas>1?'entram: elas vêm':'entra: ela vem')+' da Agenda.':'')};
  $('cpT').oninput=show;
  $('cpM').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;mode=b.dataset.m;for(const x of $('cpM').children)x.setAttribute('aria-selected',String(x===b))};
  setTimeout(()=>$('cpT').focus(),60);
  $('cpOk').onclick=()=>{if(!res)return;const f=fichaOf(c);const prev=C.clean(f);
    for(const[k]of SECS){const items=(res.sec[k]||[]).map(t=>({id:C.newId('c'),t}));if(mode==='rep'){if(res.sec[k])f.sec[k]=items}else f.sec[k]=f.sec[k].concat(items)}
    for(const k of['social','traf','meta'])if(res.head[k])f[k]=res.head[k];
    save(f);C.hide('ovGen');renderEditor();renderSide();renderPreview();
    C.toast('Cronograma de '+c+' preenchido','Desfazer',()=>{save(prev);renderEditor();renderSide();renderPreview()})};
}
function markSent(){const f=fichaOf(CR.client);f.sent[CR.week]={at:Date.now(),text:buildText(f,CR.week)};
  const ks=Object.keys(f.sent).sort();while(ks.length>12)delete f.sent[ks.shift()];save(f)}
function onClick(e){
  const t=e.target;
  const c=t.closest('[data-cr-c]');if(c){CR.client=c.dataset.crC;LS.set('fpc.cr.client',CR.client);render();return}
  const a=t.closest('[data-cr]');
  if(a){const k=a.dataset.cr;
    if(k==='prev'){CR.week=C.add(CR.week,-7);CR.manual=true;render()}
    else if(k==='next'){CR.week=C.add(CR.week,7);CR.manual=true;render()}
    else if(k==='today'){CR.week=curWeek();CR.manual=false;render()}
    else if(k==='paste'){openPaste()}
    else if(k==='copy'){C.copy(buildText(fichaOf(CR.client),CR.week));markSent()}
    else if(k==='wa'){const txt=buildText(fichaOf(CR.client),CR.week);window.open('https://wa.me/?text='+encodeURIComponent(txt),'_blank','noopener');markSent();C.toast('Escolha o grupo de '+CR.client+' no WhatsApp')}
    else if(k==='clearfin'){const f=fichaOf(CR.client);const prev=C.clean(f.sec.fin);f.sec.fin=[];save(f);C.toast('Finalizados limpos','Desfazer',()=>{const g=fichaOf(CR.client);g.sec.fin=prev.concat(g.sec.fin);save(g)})}
    return}
  const ag=t.closest('[data-cr-ag]');if(ag){if(C.A&&C.A.openDetail)C.A.openDetail(ag.dataset.crAg,ag.dataset.occ||C.today());return}
  const tk=t.closest('[data-cr-tk]');if(tk){if(C.EDIT&&C.EDIT.task)C.EDIT.task(tk.dataset.crTk);return}
  const ad=t.closest('[data-add]');if(ad){addItem(ad.dataset.add);return}
  const dl=t.closest('[data-del]');if(dl){const f=fichaOf(CR.client);const k=dl.dataset.sec;const i=f.sec[k].findIndex(x=>x.id===dl.dataset.del);if(i<0)return;const[rm]=f.sec[k].splice(i,1);save(f);
    C.toast('Item excluído','Desfazer',()=>{const g=fichaOf(CR.client);g.sec[k].splice(Math.min(i,g.sec[k].length),0,rm);save(g)});return}
}
function onChange(e){
  const t=e.target;
  if(t.id==='crSel'){CR.client=t.value;LS.set('fpc.cr.client',CR.client);render();return}
  if(t.id==='crCompact'){CR.compact=t.checked;LS.set('fpc.cr.compact',CR.compact);renderSide();return}
  const f=fichaOf(CR.client);
  if(t.dataset.h){f[t.dataset.h]=t.value.trim();save(f);editing=false;renderSide();return}
  if(t.dataset.it){const x=f.sec[t.dataset.sec].find(y=>y.id===t.dataset.it);if(!x)return;const v=t.value.trim();
    if(!v){f.sec[t.dataset.sec]=f.sec[t.dataset.sec].filter(y=>y.id!==x.id)}else x.t=v;save(f);editing=false;renderSide();return}
  if(t.dataset.mv){const from=t.dataset.sec,to=t.value;if(from===to)return;const i=f.sec[from].findIndex(y=>y.id===t.dataset.mv);if(i<0)return;
    const[x]=f.sec[from].splice(i,1);f.sec[to].push(x);save(f);C.toast('Movido para '+SECNAME[to]);editing=false;renderEditor();renderSide();return}
}
document.addEventListener('focusout',()=>{if(editing&&C.cur==='cronogramas')setTimeout(()=>{const ae=document.activeElement;if(!(ae&&root&&root.contains(ae)&&ae.matches('input,textarea')))render()},0)});

C.CRONO={buildText,fichaOf,pautas,monday,SECS,SECNAME};
C.area('cronogramas',{title:'Cronogramas',mount,render,leave(){root=null}});
})();
