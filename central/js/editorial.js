/* Central FP · Calendário editorial + Referências */
(function(){
const {$,esc,ymd,parse,add,today,cap,isDate,mob,longDate,addMonth,LS,ic}=C;
const NETS=['Instagram','TikTok','Facebook','WhatsApp','Google','Outras'];
const NETS2={Instagram:'IG',TikTok:'TT',Facebook:'FB',WhatsApp:'WA',Google:'GO',Outras:'+'};
const FORMATS=['Post','Carrossel','Reels','Story','Vídeo','Outro'];
const STATUS=['Ideia','Em produção','Em aprovação','Aprovado','Publicado'];
const stCls=s=>'st st-'+({'Ideia':'ideia','Em produção':'producao','Em aprovação':'aprovacao','Aprovado':'aprovado','Publicado':'publicado'}[s]||'ideia');
const P=C.S.posts,R=C.S.refs;
const E={month:C.monthStart(today()),client:LS.get('fped.client',''),status:'',q:'',mode:LS.get('fped.mode','month')};
const opt=(list,sel,first)=>(first!=null?'<option value="">'+esc(first)+'</option>':'')+list.map(v=>'<option'+(v===sel?' selected':'')+'>'+esc(v)+'</option>').join('');
const clientOpts=(sel,first)=>opt(C.CLIENTS.map(c=>c[0]),sel,first);

function tabs(cur){return '<div class="tabs" role="tablist"><button role="tab" aria-selected="'+(cur==='editorial')+'" data-goto="editorial">'+ic('editorial')+'Calendário</button><button role="tab" aria-selected="'+(cur==='referencias')+'" data-goto="referencias">'+ic('referencias')+'Referências <span class="n">'+R.map.size+'</span></button></div>'}
function filtered(){const q=C.norm(E.q);return P.all().filter(p=>(!E.client||p.client===E.client)&&(!E.status||p.status===E.status)&&(!q||C.norm([p.title,p.caption,p.client,p.net,p.format].join(' ')).includes(q)))}

/* ---------- Calendário editorial ---------- */
let root=null;
function mount(v){
  v.innerHTML='<div class="page"><div class="ph"><div><h1>Calendário editorial<em>.</em></h1><p>Cada ideia com seu dia. Cada cliente com sua identidade.</p></div><div class="acts"><button class="btn pink big keep" data-act="newpost">'+ic('plus')+'Novo post</button></div></div>'+tabs('editorial')+
  '<div class="tools"><span style="display:flex;gap:6px;align-items:center"><button class="icon" data-act="prev" aria-label="Mês anterior">'+ic('left')+'</button><b id="edMonth" style="min-width:150px;text-align:center;font-size:16px"></b><button class="icon" data-act="next" aria-label="Próximo mês">'+ic('right')+'</button></span><button class="btn" data-act="today">Hoje</button>'+
  '<select class="inp" id="edClient" aria-label="Cliente">'+clientOpts(E.client,'Todos os clientes')+'</select><select class="inp" id="edStatus" aria-label="Status">'+opt(STATUS,E.status,'Todos os status')+'</select>'+
  '<label class="search">'+ic('search')+'<input class="inp" id="edQ" type="search" placeholder="Buscar post..." autocomplete="off"></label>'+
  '<span class="seg" role="tablist"><button role="tab" data-mode="month">Mês</button><button role="tab" data-mode="list">Lista</button></span><button class="btn" data-act="approval">'+ic('copy')+'Aprovação</button></div>'+
  '<div class="ed"><div class="card ecal" id="edCal"></div><aside class="eside" id="edSide"></aside></div></div><button class="fab pk" data-act="newpost" aria-label="Novo post">'+ic('plus')+'</button>';
  root=v;v.onclick=onClick;
  $('edClient').onchange=e=>{E.client=e.target.value;LS.set('fped.client',E.client);render()};
  $('edStatus').onchange=e=>{E.status=e.target.value;render()};
  $('edQ').value=E.q;$('edQ').oninput=e=>{E.q=e.target.value;render()};
  render();
}
function render(){
  if(C.cur!=='editorial'||!root)return;
  const m=parse(E.month);$('edMonth').textContent=cap(C.MO[m.getMonth()])+' '+m.getFullYear();
  for(const b of root.querySelectorAll('[data-mode]'))b.setAttribute('aria-selected',String(b.dataset.mode===E.mode));
  const posts=filtered();const t=today();
  if(E.mode==='month'){
    const first=new Date(m.getFullYear(),m.getMonth(),1,12);const gs=add(ymd(first),-first.getDay());const dim=new Date(m.getFullYear(),m.getMonth()+1,0).getDate();const rows=Math.ceil((first.getDay()+dim)/7);
    const by={};for(const p of posts)(by[p.date]=by[p.date]||[]).push(p);
    let h='<div class="emg">'+C.WDS.map(x=>'<span>'+(mob()?x.charAt(0):cap(x.toLowerCase()))+'</span>').join('');
    for(let i=0;i<rows*7;i++){const d=add(gs,i),D=parse(d);const ps=(by[d]||[]).sort((a,b)=>String(a.time).localeCompare(String(b.time)));const lim=mob()?2:4;
      h+='<div class="ec'+(D.getMonth()!==m.getMonth()?' out':'')+(d===t?' is-today':'')+'" data-day="'+d+'" role="button" tabindex="0" aria-label="Criar post em '+esc(C.brDate(d))+'"><span class="en">'+D.getDate()+'</span>'+
        ps.slice(0,lim).map(p=>'<button class="pc st-'+(p.status==='Publicado'?'publicado':'')+'" data-post="'+esc(p.id)+'" style="--c:'+C.clientColor(p.client)+'"><span class="net">'+esc(NETS2[p.net]||'')+'</span><span>'+esc(p.title||'(Sem título)')+'</span></button>').join('')+
        (ps.length>lim?'<span class="more">+'+(ps.length-lim)+'</span>':'')+'</div>'}
    h+='</div>';
    $('edCal').innerHTML=(posts.length?'':'<div class="ehd"><span class="note">Teu mês está livre. Clica em qualquer dia para começar.</span></div>')+h;
  }else{
    const mo=E.month.slice(0,7);const ps=posts.filter(p=>p.date.slice(0,7)===mo).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
    $('edCal').innerHTML=ps.length?'<div class="plist">'+ps.map(p=>'<button class="pr" data-post="'+esc(p.id)+'"><span><b style="display:block">'+esc(C.brDate(p.date).slice(0,5))+' · '+esc(p.time||'')+'</b><span class="note">'+esc(C.WD[parse(p.date).getDay()])+'</span></span><span style="min-width:0"><b style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(p.title||'(Sem título)')+'</b><span class="pill" style="--c:'+C.clientColor(p.client)+'"><i></i>'+esc(p.client||'')+'</span> <span class="note">'+esc([p.net,p.format].filter(Boolean).join(' · '))+'</span></span><span class="'+stCls(p.status)+'">'+esc(p.status||'Ideia')+'</span></button>').join('')+'</div>'
      :'<div class="empty"><h3>Nenhum post neste mês</h3><span>Quando tu agendar um post, ele aparece nesta lista.</span><button class="btn pink" data-act="newpost">Novo post</button></div>';
  }
  /* lateral */
  const up=P.all().filter(p=>p.date>=t&&(!E.client||p.client===E.client)&&p.status!=='Publicado').sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).slice(0,6);
  const mo=E.month.slice(0,7);const inM=P.all().filter(p=>p.date.slice(0,7)===mo&&(!E.client||p.client===E.client));
  const used=[...new Set(P.all().map(p=>p.client).filter(Boolean))];
  $('edSide').innerHTML='<div class="card"><h3>Próximos posts</h3>'+(up.length?up.map(p=>{const D=parse(p.date);return '<button class="up" data-post="'+esc(p.id)+'"><span class="dd" style="color:'+C.clientColor(p.client)+'">'+D.getDate()+'<small>'+C.MOS[D.getMonth()].toUpperCase()+'</small></span><span><b>'+esc(p.title||'(Sem título)')+'</b><span>'+esc([p.time,p.client,p.net].filter(Boolean).join(' · '))+'</span></span></button>'}).join(''):'<p class="note">Quando tu agendar um post, ele aparece nesta lista.</p>')+'</div>'+
    '<div class="card"><h3>Resumo do mês</h3><div class="sum"><div><b>'+inM.length+'</b><small>planejados</small></div><div><b>'+inM.filter(p=>p.status==='Publicado').length+'</b><small>publicados</small></div><div><b>'+inM.filter(p=>p.status==='Em aprovação').length+'</b><small>em aprovação</small></div></div></div>'+
    '<div class="card"><h3>Legenda</h3><div class="legend">'+(used.length?used:C.CLIENTS.slice(0,6).map(c=>c[0])).map(c=>'<span class="pill" style="--c:'+C.clientColor(c)+'"><i></i>'+esc(c)+'</span>').join('')+'</div><p class="note" style="margin-top:10px">IG Instagram · TT TikTok · FB Facebook · WA WhatsApp · GO Google</p></div>';
}
function onClick(e){
  const g=e.target.closest('[data-goto]');if(g){C.go(g.dataset.goto);return}
  const pb=e.target.closest('[data-post]');if(pb){openPost(P.get(pb.dataset.post));return}
  const md=e.target.closest('[data-mode]');if(md){E.mode=md.dataset.mode;LS.set('fped.mode',E.mode);render();return}
  const day=e.target.closest('[data-day]');if(day&&!e.target.closest('button')){openPost(null,{date:day.dataset.day});return}
  const a=e.target.closest('[data-act]');if(!a)return;
  switch(a.dataset.act){
    case 'newpost':openPost(null,{date:E.month.slice(0,7)===today().slice(0,7)?today():E.month});break;
    case 'prev':E.month=C.monthStart(addMonth(E.month,-1));render();break;
    case 'next':E.month=C.monthStart(addMonth(E.month,1));render();break;
    case 'today':E.month=C.monthStart(today());render();break;
    case 'approval':approval();break;
  }
}
function approval(){
  const mo=E.month.slice(0,7);const m=parse(E.month);
  const ps=P.all().filter(p=>p.date.slice(0,7)===mo&&(!E.client||p.client===E.client)&&(p.status==='Em aprovação'||p.status==='Aprovado'||p.status==='Em produção')).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  if(!ps.length){C.toast('Nenhum post em produção ou aprovação neste mês'+(E.client?' para '+E.client:'')+'.');return}
  const head='Aprovação de conteúdo'+(E.client?' · '+E.client:'')+' · '+cap(C.MO[m.getMonth()])+' de '+m.getFullYear();
  const txt=head+'\n\n'+ps.map(p=>C.brDate(p.date).slice(0,5)+' '+(p.time||'')+' · '+[p.net,p.format].filter(Boolean).join(' ')+(E.client?'':' · '+p.client)+'\n'+(p.title||'')+(p.caption?'\n\n'+p.caption:'')+(p.link?'\n'+p.link:'')).join('\n\n———\n\n');
  C.modal({title:'Texto para aprovação',sub:ps.length+' posts. Copie e envie para o cliente.',body:'<textarea class="inp" id="apTxt" rows="14">'+esc(txt)+'</textarea>',foot:'<button class="btn" data-close>Fechar</button><button class="btn pink" id="apCopy">'+ic('copy')+'Copiar</button>',focus:false});
  $('apCopy').onclick=()=>C.copy($('apTxt').value);
}

/* ---------- formulário de post ---------- */
let PF=null;
function openPost(p,o){
  o=o||{};PF={p,img:p?p.img||'':o.img||''};
  const v=p||{};
  const body='<div class="row2" style="align-items:start"><div style="display:grid;gap:14px">'+
    '<label class="f">Título do post<input class="inp" id="pTitle" placeholder="Qual é a ideia dessa publicação?" value="'+esc(v.title||o.title||'')+'"></label>'+
    '<label class="f">Cliente<select class="inp" id="pClient">'+clientOpts(v.client||o.client||E.client||C.CLIENTS[0][0])+'</select></label>'+
    '<div class="row2"><label class="f">Data<input type="date" class="inp" id="pDate" value="'+esc(v.date||o.date||today())+'"></label><label class="f">Horário<input type="time" class="inp" id="pTime" value="'+esc(v.time||'18:00')+'"></label></div>'+
    '<div class="row2"><label class="f">Rede<select class="inp" id="pNet">'+opt(NETS,v.net||'Instagram')+'</select></label><label class="f">Formato<select class="inp" id="pFormat">'+opt(FORMATS,v.format||'Post')+'</select></label></div>'+
    '<label class="f">Status<select class="inp" id="pStatus">'+opt(STATUS,v.status||'Ideia')+'</select></label>'+
    '<label class="f">Legenda<textarea class="inp" id="pCaption" rows="6" placeholder="Escreve a legenda, os detalhes e a chamada...">'+esc(v.caption||o.caption||'')+'</textarea></label></div>'+
    '<div style="display:grid;gap:10px"><label class="f">Link da imagem ou da arte<input class="inp" id="pLink" type="url" placeholder="https://..." value="'+esc(v.link||o.link||'')+'"></label>'+
    '<span class="note">Pode ser Canva, Drive ou outro link. Para ver a prévia aqui, envie a imagem.</span>'+
    '<div class="prev" id="pPrev"></div><div style="display:flex;gap:8px;flex-wrap:wrap"><label class="btn">'+ic('img')+'Enviar imagem<input type="file" id="pFile" accept="image/*" hidden></label><button type="button" class="btn" id="pRm">Remover imagem</button></div></div></div>';
  const foot=(p?'<button class="btn danger" id="pDel" style="margin-right:auto">Excluir</button><button class="btn" id="pDup">Duplicar</button>':'')+'<button class="btn" data-close>Cancelar</button><button class="btn pink" id="pSave">'+ic('check')+'Salvar post</button>';
  C.modal({title:p?'Editar publicação':'Nova publicação',sub:'Uma ideia, um dia e tudo o que precisa para publicar.',body,foot,wide:true});
  paintPrev();
  $('pFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{PF.img=await C.readImage(f,900);paintPrev()}catch(err){C.toast('Não consegui ler essa imagem.')}};
  $('pRm').onclick=()=>{PF.img='';paintPrev()};
  $('pLink').oninput=paintPrev;
  $('pSave').onclick=savePost;
  if(p){$('pDel').onclick=()=>C.confirmDel('este post',()=>{const prev=C.clean(p);P.del(p.id);C.hide('ovGen');C.toast('Post excluído','Desfazer',()=>P.put(prev))});
    $('pDup').onclick=()=>{const n={...C.clean(p),id:C.newId('p'),title:(p.title||'')+' (cópia)',status:'Ideia'};P.put(n);C.hide('ovGen');C.toast('Post duplicado');openPost(n)}}
}
function paintPrev(){
  const el=$('pPrev');if(!el)return;const link=C.safeUrl($('pLink').value);
  if(C.isImgData(PF.img))el.innerHTML='<img alt="Prévia da arte" src="'+PF.img+'">';
  else if(link)el.innerHTML='<div>'+ic('link')+'<p>Arte no link</p><a class="btn" href="'+esc(link)+'" target="_blank" rel="noopener">Abrir arte</a></div>';
  else el.innerHTML='<div>'+ic('img')+'<p>Tua próxima ideia começa aqui</p></div>';
  $('pRm').hidden=!PF.img;
}
function savePost(){
  const p=PF.p;const date=$('pDate').value;if(!isDate(date)){C.toast('Escolha a data do post.');return}
  const data={title:$('pTitle').value.trim(),client:$('pClient').value,date,time:$('pTime').value||'',net:$('pNet').value,format:$('pFormat').value,status:$('pStatus').value,caption:$('pCaption').value.trim(),link:$('pLink').value.trim(),img:C.isImgData(PF.img)?PF.img:''};
  const prev=p?C.clean(p):null;
  const n=P.put(p?{...p,...data}:{id:C.newId('p'),...data,created:Date.now()});
  C.hide('ovGen');
  if(C.cur==='editorial'&&n.date.slice(0,7)!==E.month.slice(0,7)){E.month=C.monthStart(n.date);render()}
  C.toast(p?'Post atualizado':'Post criado','Desfazer',()=>{if(prev)P.put(prev);else P.del(n.id)});
}
C.EDIT=C.EDIT||{};C.EDIT.post=id=>{const p=P.get(id);if(p)openPost(p)};
C.newPost=o=>openPost(null,o);
C.area('editorial',{title:'Calendário editorial',mount,render,leave(){root=null}});

/* ---------- Referências ---------- */
const RF={client:'',q:'',kind:''};let rroot=null;
function rmount(v){
  v.innerHTML='<div class="page"><div class="ph"><div><h1>Mural de referências<em>.</em></h1><p>Salva a inspiração de hoje. Cria o conteúdo de amanhã.</p></div><div class="acts"><button class="btn pink big keep" data-act="newref">'+ic('plus')+'Nova referência</button></div></div>'+tabs('referencias')+
  '<div class="tools"><select class="inp" id="rfClient" aria-label="Cliente">'+clientOpts(RF.client,'Todos os clientes')+'</select><span class="seg" role="tablist"><button role="tab" data-kind="">Todas</button><button role="tab" data-kind="img">Imagens</button><button role="tab" data-kind="link">Links</button><button role="tab" data-kind="idea">Ideias</button></span>'+
  '<label class="search">'+ic('search')+'<input class="inp" id="rfQ" type="search" placeholder="Buscar referência..." autocomplete="off"></label></div><div id="rfBody"></div></div><button class="fab pk" data-act="newref" aria-label="Nova referência">'+ic('plus')+'</button>';
  rroot=v;
  v.onclick=e=>{
    const g=e.target.closest('[data-goto]');if(g){C.go(g.dataset.goto);return}
    const k=e.target.closest('[data-kind]');if(k){RF.kind=k.dataset.kind;rrender();return}
    const r=e.target.closest('[data-ref]');if(r){openRef(R.get(r.dataset.ref));return}
    const a=e.target.closest('[data-act]');if(a&&a.dataset.act==='newref')openRef(null);
  };
  $('rfClient').onchange=e=>{RF.client=e.target.value;rrender()};
  $('rfQ').value=RF.q;$('rfQ').oninput=e=>{RF.q=e.target.value;rrender()};
  rrender();
}
const kindOf=r=>C.isImgData(r.img)?'img':(C.safeUrl(r.link)?'link':'idea');
const domain=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch(e){return''}};
function rrender(){
  if(C.cur!=='referencias'||!rroot)return;
  for(const b of rroot.querySelectorAll('[data-kind]'))b.setAttribute('aria-selected',String(b.dataset.kind===RF.kind));
  const q=C.norm(RF.q);
  const list=R.all().filter(r=>(!RF.client||r.client===RF.client)&&(!RF.kind||kindOf(r)===RF.kind)&&(!q||C.norm([r.title,r.notes,r.client,r.link,r.tags].join(' ')).includes(q))).sort((a,b)=>(b.created||0)-(a.created||0));
  $('rfBody').innerHTML=list.length?'<div class="mural">'+list.map(r=>{const col=r.client?C.clientColor(r.client):'#bba0e1';const link=C.safeUrl(r.link);
    return '<button class="rc" data-ref="'+esc(r.id)+'" style="--c:'+col+'">'+(C.isImgData(r.img)?'<img alt="" src="'+r.img+'">':'<div class="rph">'+ic(link?'link':'img')+'</div>')+
      '<div class="rb"><b>'+esc(r.title||'(Sem título)')+'</b>'+(r.client?'<span><span class="pill" style="--c:'+col+'"><i></i>'+esc(r.client)+'</span></span>':'')+(r.notes?'<p>'+esc(r.notes)+'</p>':'')+(link?'<span class="dom">'+esc(domain(link))+'</span>':'')+'</div></button>'}).join('')+'</div>'
    :(R.map.size?'<div class="empty">Nada encontrado com esses filtros.</div>':'<div class="empty"><h3>Um lugar para as tuas boas ideias</h3><span>Guarda imagens, inspirações e links. Depois, transforma a ideia em publicação.</span><button class="btn pink" data-act="newref">Adicionar referência</button></div>');
}
let RFm=null;
function openRef(r){
  RFm={r,img:r?r.img||'':''};const v=r||{};
  const body='<label class="f">Título<input class="inp" id="rTitle" placeholder="O que chamou tua atenção?" value="'+esc(v.title||'')+'"></label>'+
    '<div class="row2"><label class="f">Cliente<select class="inp" id="rClient">'+clientOpts(v.client||RF.client||'','Sem cliente')+'</select></label><label class="f">Tags<input class="inp" id="rTags" placeholder="natal, vídeo, promo" value="'+esc(v.tags||'')+'"></label></div>'+
    '<label class="f">Link<input class="inp" id="rLink" type="url" placeholder="https://..." value="'+esc(v.link||'')+'"></label>'+
    '<div class="prev" id="rPrev" style="min-height:140px"></div><div style="display:flex;gap:8px;flex-wrap:wrap"><label class="btn">'+ic('img')+'Enviar imagem<input type="file" id="rFile" accept="image/*" hidden></label><button type="button" class="btn" id="rRm">Remover imagem</button></div>'+
    '<label class="f">Notas<textarea class="inp" id="rNotes" placeholder="Por que guardar? Como usar?">'+esc(v.notes||'')+'</textarea></label>';
  const foot=(r?'<button class="btn danger" id="rDel" style="margin-right:auto">Excluir</button>':'')+'<button class="btn" id="rToPost">Criar post</button><button class="btn pink" id="rSave">Salvar</button>';
  C.modal({title:r?'Editar referência':'Nova referência',sub:'Imagens, links e ideias que merecem ser guardados.',body,foot});
  const paint=()=>{const el=$('rPrev');const link=C.safeUrl($('rLink').value);el.innerHTML=C.isImgData(RFm.img)?'<img alt="" src="'+RFm.img+'">':(link?'<div>'+ic('link')+'<p>'+esc(domain(link))+'</p><a class="btn" href="'+esc(link)+'" target="_blank" rel="noopener">Abrir link</a></div>':'<div>'+ic('img')+'<p>Envie uma imagem ou cole um link</p></div>');$('rRm').hidden=!RFm.img};
  paint();$('rLink').oninput=paint;
  $('rFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{RFm.img=await C.readImage(f,900);paint()}catch(err){C.toast('Não consegui ler essa imagem.')}};
  $('rRm').onclick=()=>{RFm.img='';paint()};
  const read=()=>({title:$('rTitle').value.trim(),client:$('rClient').value,tags:$('rTags').value.trim(),link:$('rLink').value.trim(),notes:$('rNotes').value.trim(),img:C.isImgData(RFm.img)?RFm.img:''});
  $('rSave').onclick=()=>{const d=read();const prev=r?C.clean(r):null;const n=R.put(r?{...r,...d}:{id:C.newId('r'),...d,created:Date.now()});C.hide('ovGen');C.toast(r?'Referência atualizada':'Referência guardada','Desfazer',()=>{if(prev)R.put(prev);else R.del(n.id)})};
  $('rToPost').onclick=()=>{const d=read();if(!r&&(d.title||d.link||d.img))R.put({id:C.newId('r'),...d,created:Date.now()});C.hide('ovGen');openPost(null,{title:d.title,client:d.client||C.CLIENTS[0][0],link:d.link,img:d.img,caption:d.notes,date:today()})};
  if(r)$('rDel').onclick=()=>C.confirmDel('esta referência',()=>{const prev=C.clean(r);R.del(r.id);C.hide('ovGen');C.toast('Referência excluída','Desfazer',()=>R.put(prev))});
}
C.area('referencias',{title:'Referências',mount:rmount,render:rrender,leave(){rroot=null}});
})();
