/* Central FP · Influenciadores: cadastro, parcerias por cliente e termo de aceite padrão */
(function(){
const {$,esc,ic,money,num,today,isDate}=C;
const INF=C.S.influ=new C.Store('influ',{valid:x=>!!(x&&x.nome)});
const PAR=C.S.parcerias=new C.Store('parcerias',{valid:x=>!!(x&&x.inf)});
const CFG=C.D.influCfg=new C.DocStore('influCfg','config/influ');
const DEF={uso:90,diaPag:10,aprovH:24,extras:''};
const cfg=()=>({...DEF,...(CFG.data||{})});
const ag=()=>({razao:'FP Head Comunica',cnpj:'',rep:'Felipe Pottratz',cidade:'',...((C.D.contratosCfg&&C.D.contratosCfg.data)||{})});

const PST=[['Proposta','#aa9d8b'],['Termo enviado','#e6c86e'],['Termo aceito','#8db8ee'],['Conteúdo publicado','#bba0e1'],['Comissão paga','#8fd19e'],['Cancelada','#6f665a']];
const pColor=s=>(PST.find(x=>x[0]===s)||PST[0])[1];
const IST=['Ativo','Em contato','Pausado'];
const NICHOS=['Gastronomia','Turismo','Lifestyle','Moda','Família','Fitness','Humor','Local / cidade','Outro'];
const UNI=['','um','dois','três','quatro','cinco','seis','sete','oito','nove','dez','onze','doze','treze','quatorze','quinze','dezesseis','dezessete','dezoito','dezenove','vinte'];
const ext=n=>UNI[n]||String(n);
const two=n=>String(n).padStart(2,'0');
const at=s=>{s=String(s||'').trim();return s?(s.startsWith('@')?s:'@'+s):''};
const parOf=infId=>PAR.all().filter(p=>p.inf===infId);
const clientsOfInf=inf=>[...new Set(parOf(inf.id).filter(p=>p.status!=='Cancelada').map(p=>p.client).filter(Boolean))];
const comissao=p=>(+p.vendas||0)*(+p.comissao||0)/100;
C.influCount=()=>INF.map.size;

/* ---------- termo de aceite ---------- */
function nextNum(){const y=today().slice(0,4);let m=0;for(const p of PAR.all()){const r=/^TA-(\d{4})-(\d+)$/.exec(p.numero||'');if(r&&r[1]===y)m=Math.max(m,+r[2])}return'TA-'+y+'-'+String(m+1).padStart(3,'0')}
function termoParts(p,inf){
  const g=ag(),k=cfg();const reels=Math.max(1,+p.reels||1),st=Math.max(5,+p.stories||5),feed=Math.max(0,+p.feed||0);
  const ent=[two(reels)+' ('+ext(reels)+') '+(reels>1?'Reels':'Reels'),two(st)+' ('+ext(st)+') Stories'].concat(feed?[two(feed)+' ('+ext(feed)+') '+(feed>1?'posts':'post')+' no feed']:[]);
  const cl=[
    ['Do objeto','Divulgação de '+(p.client||'____')+(p.perfil?' ('+at(p.perfil)+')':'')+' nas redes sociais do(a) INFLUENCIADOR(A), em parceria intermediada pela AGÊNCIA.'],
    ['Das entregas mínimas','O(A) INFLUENCIADOR(A) publicará, no mínimo, '+ent.join(', ').replace(/, ([^,]*)$/,' e $1')+', marcando '+(p.perfil?at(p.perfil):'o perfil do cliente')+' e divulgando o cupom em todos os conteúdos'+(isDate(p.prazo)?', até '+C.brDate(p.prazo):'')+'.'],
    ['Do cupom de desconto','Será usado o cupom '+(p.cupom?'"'+String(p.cupom).toUpperCase()+'"':'________')+', que garante '+(+p.desconto||0)+'% de desconto aos seguidores'+(p.validade?', válido '+p.validade:'')+'.'],
    ['Da comissão','O(A) INFLUENCIADOR(A) receberá comissão de '+(+p.comissao||0)+'% sobre o valor das vendas feitas com o cupom, apurado mensalmente e pago até o dia '+k.diaPag+' do mês seguinte'+(inf.pix?', via PIX ('+inf.pix+')':', via PIX')+'.'],
    p.permuta?['Da contrapartida',p.permuta]:null,
    ['Da aprovação e da identificação','Os conteúdos serão enviados à AGÊNCIA para aprovação com pelo menos '+k.aprovH+' horas de antecedência e identificados como publicidade (#publi ou ferramenta de parceria paga), conforme o Guia de Publicidade por Influenciadores do CONAR.'],
    ['Do uso de imagem','O cliente e a AGÊNCIA poderão repostar e impulsionar os conteúdos da parceria por '+k.uso+' dias, sempre com os créditos ao(à) INFLUENCIADOR(A).'],
    ['Da conduta e do cancelamento','As partes se comprometem a manter conduta respeitosa e a não publicar conteúdo que prejudique a imagem da outra. A parceria pode ser cancelada por qualquer das partes com aviso por escrito; comissões de vendas já feitas continuam devidas.'],
    String(k.extras||'').trim()?['Disposições adicionais',String(k.extras).trim()]:null,
    ['Do aceite','Ao assinar este termo, ou ao responder "ACEITO" pelo WhatsApp, o(a) INFLUENCIADOR(A) declara que leu e concorda com todas as condições acima.']
  ].filter(Boolean);
  return{g,cl,reels,st};
}
function termoText(p,inf){
  const{g,cl}=termoParts(p,inf);const L=[];
  L.push('📝 *TERMO DE ACEITE · PARCERIA COM INFLUENCIADOR(A)*');L.push('Nº '+(p.numero||'')+' · '+C.brDate(p.date||today()));L.push('');
  L.push('*AGÊNCIA:* '+(g.razao||'FP Head Comunica')+(g.cnpj?' · CNPJ '+g.cnpj:'')+', em nome do cliente *'+(p.client||'')+'*');
  L.push('*INFLUENCIADOR(A):* '+inf.nome+(inf.insta?' · '+at(inf.insta):'')+(inf.doc?' · CPF '+inf.doc:''));L.push('');
  cl.forEach(([t,x],i)=>{L.push('*'+(i+1)+'. '+t+'*');L.push(x);L.push('')});
  L.push('Para aceitar, responda esta mensagem com: *ACEITO*');
  return L.join('\n');
}
function termoHTML(p,inf,noSig){
  const{g,cl}=termoParts(p,inf);const s=!noSig&&p.termo&&p.termo.sig;const a=!noSig&&p.termo&&p.termo.agencia;
  const logo=(C.D.contratosCfg&&C.D.contratosCfg.data&&C.D.contratosCfg.data.logo)||'';
  return '<div class="ctdoc"><div class="ct-h">'+(C.isImgData(logo)||/^data:image\/svg\+xml/.test(logo)?'<img src="'+esc(logo)+'" alt="">':'')+'<div class="ct-ag"><b>'+esc(g.razao||'FP Head Comunica')+'</b>'+(g.cnpj?'CNPJ '+esc(g.cnpj):'')+'</div><div class="ct-n">Termo nº<b>'+esc(p.numero||'')+'</b>'+esc(C.brDate(p.date||today()))+'</div></div>'+
    '<h1>TERMO DE ACEITE<br>PARCERIA COM INFLUENCIADOR(A)</h1>'+
    '<p><b>AGÊNCIA:</b> '+esc(g.razao||'FP Head Comunica')+(g.cnpj?', CNPJ '+esc(g.cnpj):'')+', representada por '+esc(g.rep||'')+', em nome do cliente <b>'+esc(p.client||'')+'</b>.</p>'+
    '<p><b>INFLUENCIADOR(A):</b> '+esc(inf.nome)+(inf.insta?' ('+esc(at(inf.insta))+')':'')+(inf.doc?', CPF '+esc(inf.doc):'')+(inf.cidade?', '+esc(inf.cidade):'')+'.</p>'+
    cl.map(([t,x],i)=>'<h2>'+(i+1)+'. '+esc(t)+'</h2><p>'+esc(x)+'</p>').join('')+
    '<div class="ct-sig"><div>'+(a&&C.isSig(a.img)?'<img class="ct-si" src="'+a.img+'" alt="">':'')+'<b>'+esc(g.razao||'AGÊNCIA')+'</b>AGÊNCIA'+(a?'<small class="ct-sw">'+esc(a.nome)+' · '+esc(C.stamp(a.at))+'</small>':'')+'</div>'+
    '<div>'+(s&&C.isSig(s.img)?'<img class="ct-si" src="'+s.img+'" alt="">':'')+'<b>'+esc(inf.nome)+'</b>INFLUENCIADOR(A)'+(s?'<small class="ct-sw">'+esc(s.nome)+(s.doc?' · '+esc(s.doc):'')+' · '+esc(C.stamp(s.at))+'</small>':'')+'</div></div>'+
    (p.termo&&p.termo.wa&&!noSig?'<div class="ct-reg"><b>Aceite pelo WhatsApp</b><span>Respondido "ACEITO" e registrado em '+esc(C.stamp(p.termo.wa))+'.</span></div>':'')+
    (s&&!noSig?'<div class="ct-reg"><b>Registro de assinatura eletrônica</b><span>'+esc(s.nome)+(s.doc?' ('+esc(s.doc)+')':'')+' · '+esc(C.stamp(s.at))+'</span><span>Assinado na Central FP Head Comunica.</span></div>':'')+'</div>';
}

/* ---------- área ---------- */
const V={tab:C.LS.get('fpc.inf.tab','inf'),client:C.LS.get('fpc.inf.client',''),q:''};let root=null;
function mount(v){
  root=v;
  v.innerHTML='<div class="page" style="max-width:1400px"><div class="ph"><div><h1>Influenciadores<em>.</em></h1><p>Quem são, para quais clientes já fizeram parceria e o termo de aceite de cada uma.</p></div>'+
    '<div class="acts"><button class="btn" data-act="newpar">'+ic('plus')+'Nova parceria</button><button class="btn primary big" data-act="newinf">'+ic('plus')+'Novo influenciador</button></div></div>'+
    '<div class="tabs" role="tablist"><button role="tab" data-tab="inf">Influenciadores <span class="n" id="infN"></span></button><button role="tab" data-tab="par">Parceiros por cliente <span class="n" id="parN"></span></button><button role="tab" data-tab="termo">Termo de aceite padrão</button></div>'+
    '<div id="infBody"></div></div><button class="fab pk" data-act="newinf" aria-label="Novo influenciador">'+ic('plus')+'</button>';
  v.onclick=onClick;
  v.oninput=e=>{if(e.target.id==='infQ'){V.q=e.target.value;renderBody(true)}};
  v.onchange=e=>{if(e.target.id==='parCl'){V.client=e.target.value;C.LS.set('fpc.inf.client',V.client);renderBody()}};
  render();
}
function render(){
  if(C.cur!=='influenciadores'||!root)return;
  for(const b of root.querySelectorAll('[data-tab]'))b.setAttribute('aria-selected',String(b.dataset.tab===V.tab));
  $('infN').textContent=INF.map.size||'';$('parN').textContent=PAR.all().filter(p=>p.status!=='Cancelada').length||'';
  renderBody();
}
function renderBody(keepQ){
  const el=$('infBody');if(!el)return;
  if(V.tab==='inf'){
    const q=C.norm(V.q);
    const list=INF.all().filter(x=>!q||C.norm([x.nome,x.insta,x.cidade,x.nicho,x.livre,x.notas,clientsOfInf(x).join(' ')].join(' ')).includes(q)).sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
    const grid=list.length?'<div class="infgrid">'+list.map(x=>{const cs=clientsOfInf(x);const ps=parOf(x.id);
      return '<button class="card infc" data-inf="'+esc(x.id)+'"><div class="infc-h"><span class="av">'+esc((x.nome||'?').trim().charAt(0).toUpperCase())+'</span><div><b>'+esc(x.nome)+'</b><small>'+esc([at(x.insta),x.seguidores?x.seguidores+' seguidores':''].filter(Boolean).join(' · '))+'</small></div>'+(x.status&&x.status!=='Ativo'?'<span class="pill" style="margin-left:auto">'+esc(x.status)+'</span>':'')+'</div>'+
        '<small class="infc-m">'+esc([x.nicho,x.cidade].filter(Boolean).join(' · ')||'—')+'</small>'+
        (cs.length?'<div class="infc-c">'+cs.map(c=>'<span class="pill" style="--c:'+C.clientColor(c)+'"><i></i>'+esc(c)+'</span>').join('')+'</div>':'')+
        (x.livre?'<p class="infc-l">'+esc(String(x.livre).slice(0,160))+'</p>':'<p class="infc-l note">Sem anotações de clientes ainda.</p>')+
        '<small class="infc-f">'+ps.length+(ps.length===1?' parceria':' parcerias')+'</small></button>'}).join('')+'</div>'
      :'<div class="card empty"><h3>'+(INF.map.size?'Ninguém encontrado':'Nenhum influenciador ainda')+'</h3><span>'+(INF.map.size?'Tente outra busca.':'Cadastre os influenciadores e anote os clientes para quem eles já fizeram conteúdo.')+'</span>'+(INF.map.size?'':'<button class="btn primary" data-act="newinf">'+ic('plus')+'Cadastrar o primeiro</button>')+'</div>';
    if(keepQ&&$('infGrid')){$('infGrid').innerHTML=grid;return}
    el.innerHTML='<div class="tools"><label class="search">'+ic('search')+'<input class="inp" id="infQ" type="search" placeholder="Buscar por nome, @, cidade, nicho ou cliente…" autocomplete="off" value="'+esc(V.q)+'"></label><button class="btn" data-act="towa">'+ic('wa')+'Mandar para o disparador</button></div><div id="infGrid">'+grid+'</div>';
    return;
  }
  if(V.tab==='par'){
    const all=PAR.all();const names=C.CLIENTS.map(c=>c[0]);for(const p of all)if(p.client&&!names.includes(p.client))names.push(p.client);C.sortNames(names);
    if(V.client&&!names.includes(V.client))V.client='';
    const cnt=n=>all.filter(p=>p.client===n&&p.status!=='Cancelada').length;
    const list=all.filter(p=>!V.client||p.client===V.client).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
    const act=list.filter(p=>p.status!=='Cancelada');const vend=act.reduce((s,p)=>s+(+p.vendas||0),0),com=act.reduce((s,p)=>s+comissao(p),0);
    const pend=act.filter(p=>p.status!=='Comissão paga'&&comissao(p)>0).reduce((s,p)=>s+comissao(p),0);
    el.innerHTML='<div class="pcl" role="tablist" aria-label="Cliente"><button data-pcl="" aria-pressed="'+(!V.client)+'">Todos <small>'+all.filter(p=>p.status!=='Cancelada').length+'</small></button>'+names.map(n=>'<button data-pcl="'+esc(n)+'" aria-pressed="'+(V.client===n)+'" style="--c:'+C.clientColor(n)+'"><i></i>'+esc(n)+(cnt(n)?' <small>'+cnt(n)+'</small>':'')+'</button>').join('')+'</div>'+
      '<div class="stats"><div class="card stat"><small>Parceiros '+(V.client?'de '+esc(V.client):'ativos')+'</small><b>'+new Set(act.map(p=>p.inf)).size+'</b><span>'+act.length+' parcerias</span></div>'+
      '<div class="card stat"><small>Vendas com cupom</small><b>'+money(vend)+'</b><span>informadas nas parcerias</span></div>'+
      '<div class="card stat"><small>Comissões</small><b>'+money(com)+'</b><span>'+money(pend)+' a pagar</span></div>'+
      '<div class="card stat"><small>Termos aceitos</small><b>'+act.filter(p=>p.termo&&(p.termo.sig||p.termo.wa)).length+'</b><span>de '+act.length+'</span></div></div>'+
      (list.length?'<div class="tbl-wrap"><div class="tbl-head"><b>'+ic('users')+(V.client?'Parceiros de '+esc(V.client):'Todas as parcerias')+'</b><button class="btn" data-act="newpar">'+ic('plus')+'Nova parceria'+(V.client?' para '+esc(V.client):'')+'</button></div><table><thead><tr><th>Influenciador</th>'+(V.client?'':'<th>Cliente</th>')+'<th>Entregas</th><th>Cupom</th><th class="num">Comissão</th><th class="num hide-m">Vendas</th><th>Status</th><th>Termo</th></tr></thead><tbody>'+
        list.map(p=>{const inf=INF.get(p.inf)||{nome:'(excluído)'};const tm=p.termo&&(p.termo.sig?'Assinado':p.termo.wa?'Aceito no WhatsApp':'');
          return '<tr data-par="'+esc(p.id)+'" style="cursor:pointer"><td class="strong">'+esc(inf.nome)+(inf.insta?'<div class="note" style="font-weight:400">'+esc(at(inf.insta))+'</div>':'')+'</td>'+(V.client?'':'<td><span class="pill" style="--c:'+C.clientColor(p.client)+'"><i></i>'+esc(p.client||'—')+'</span></td>')+
          '<td class="nowrap">'+Math.max(1,+p.reels||1)+' reels + '+Math.max(5,+p.stories||5)+' stories'+(+p.feed?' + '+p.feed+' feed':'')+'</td><td class="nowrap">'+esc(String(p.cupom||'—').toUpperCase())+(p.desconto?' · '+(+p.desconto)+'%':'')+'</td>'+
          '<td class="num">'+(+p.comissao||0)+'%'+(comissao(p)?'<div class="note">'+money(comissao(p))+'</div>':'')+'</td><td class="num hide-m">'+money(+p.vendas||0)+'</td>'+
          '<td><span class="pill" style="--c:'+pColor(p.status)+'"><i></i>'+esc(p.status||'Proposta')+'</span></td><td>'+(tm?'<span class="pill" style="--c:#8fd19e"><i></i>'+tm+'</span>':'<button class="linkbtn" data-termo="'+esc(p.id)+'">Enviar termo</button>')+'</td></tr>'}).join('')+'</tbody></table></div>'
      :'<div class="card empty"><h3>Nenhuma parceria '+(V.client?'com '+esc(V.client):'ainda')+'</h3><span>Ligue um influenciador a um cliente com entregas, cupom e comissão. A Central monta o termo de aceite.</span><button class="btn primary" data-act="newpar">'+ic('plus')+'Nova parceria</button></div>');
    return;
  }
  const k=cfg();const demo={numero:'TA-'+today().slice(0,4)+'-000',date:today(),client:V.client||'Nome do cliente',perfil:'@perfildocliente',reels:1,stories:5,cupom:'NOME10',desconto:10,comissao:10,prazo:C.add(today(),15)};
  el.innerHTML='<div class="termo-g"><div class="card" style="padding:16px;display:grid;gap:12px;align-content:start"><h3 style="margin:0">Regras do termo padrão</h3>'+
    '<p class="note">Todo termo sai com no mínimo <b>01 Reels + 05 Stories + cupom de desconto comissionado</b>. Em cada parceria você ajusta quantidades (só para mais), cupom, desconto e comissão.</p>'+
    '<div class="row3"><label class="f">Uso de imagem (dias)<input class="inp" id="kUso" type="number" min="0" max="730" value="'+esc(k.uso)+'"></label><label class="f">Dia do pagamento<input class="inp" id="kDia" type="number" min="1" max="28" value="'+esc(k.diaPag)+'"></label><label class="f">Aprovação (horas antes)<input class="inp" id="kAprov" type="number" min="0" max="240" value="'+esc(k.aprovH)+'"></label></div>'+
    '<label class="f">Cláusulas adicionais <span class="note" style="font-weight:500">(opcional, entram em todos os termos)</span><textarea class="inp" id="kExtras" rows="4">'+esc(k.extras||'')+'</textarea></label>'+
    '<button class="btn primary" data-act="savecfg">Salvar regras</button><p class="note">Os dados da agência (nome, CNPJ, logotipo) vêm de Contratos › Dados da agência.</p></div>'+
    '<div><div class="lbl2" style="margin-bottom:8px">Prévia com dados de exemplo</div><div class="ct-paper">'+termoHTML(demo,{nome:'Nome do Influenciador',insta:'@influenciador',doc:'000.000.000-00',pix:'chave PIX'},true)+'</div></div></div>';
}
function onClick(e){
  const t=e.target;
  const tb=t.closest('[data-tab]');if(tb){V.tab=tb.dataset.tab;C.LS.set('fpc.inf.tab',V.tab);render();return}
  const pc=t.closest('[data-pcl]');if(pc){V.client=pc.dataset.pcl;C.LS.set('fpc.inf.client',V.client);renderBody();return}
  const tm=t.closest('[data-termo]');if(tm){openTermo(tm.dataset.termo);return}
  const pr=t.closest('[data-par]');if(pr){openPar(PAR.get(pr.dataset.par));return}
  const ic_=t.closest('[data-inf]');if(ic_){openInf(INF.get(ic_.dataset.inf));return}
  const a=t.closest('[data-act]');if(!a)return;
  switch(a.dataset.act){
    case 'newinf':openInf(null);break;
    case 'newpar':openPar(null,{client:V.tab==='par'?V.client:''});break;
    case 'towa':if(C.DISP)C.DISP.importInflu();break;
    case 'savecfg':CFG.set({uso:Math.max(0,parseInt($('kUso').value,10)||0),diaPag:Math.min(28,Math.max(1,parseInt($('kDia').value,10)||10)),aprovH:Math.max(0,parseInt($('kAprov').value,10)||0),extras:$('kExtras').value.trim()});C.toast('Regras do termo salvas');break;
  }
}

/* ---------- influenciador ---------- */
function openInf(x,after){
  const v=x||{};const ps=x?parOf(x.id):[];
  C.modal({wide:true,title:x?v.nome:'Novo influenciador',sub:x?[at(v.insta),v.cidade].filter(Boolean).join(' · '):'Dados de contato e um espaço livre para anotar clientes e ideias.',body:
    '<div class="row2"><label class="f">Nome<input class="inp" id="iNome" value="'+esc(v.nome||'')+'"></label><label class="f">Instagram<input class="inp" id="iInsta" value="'+esc(v.insta||'')+'" placeholder="@perfil"></label></div>'+
    '<div class="row3"><label class="f">WhatsApp<input class="inp" id="iTel" inputmode="tel" value="'+esc(v.tel||'')+'" placeholder="(54) 99999-9999"></label><label class="f">Seguidores<input class="inp" id="iSeg" value="'+esc(v.seguidores||'')+'" placeholder="25 mil"></label><label class="f">Cidade<input class="inp" id="iCid" value="'+esc(v.cidade||'')+'"></label></div>'+
    '<div class="row3"><label class="f">Nicho<input class="inp" id="iNicho" list="infNichos" value="'+esc(v.nicho||'')+'"><datalist id="infNichos">'+NICHOS.map(n=>'<option value="'+n+'">').join('')+'</datalist></label><label class="f">CPF<input class="inp" id="iDoc" inputmode="numeric" value="'+esc(v.doc||'')+'"></label><label class="f">Chave PIX<input class="inp" id="iPix" value="'+esc(v.pix||'')+'"></label></div>'+
    '<div class="row2"><label class="f">E-mail<input class="inp" id="iEmail" type="email" value="'+esc(v.email||'')+'"></label><label class="f">Status<select class="inp" id="iSt">'+IST.map(s=>'<option'+(s===(v.status||'Ativo')?' selected':'')+'>'+s+'</option>').join('')+'</select></label></div>'+
    '<label class="f">Clientes que já atendeu e anotações livres <span class="note" style="font-weight:500">(escreva como achar melhor)</span><textarea class="inp blank" id="iLivre" rows="7" placeholder="Ex.: Reino da Boêmia (out/2026, reels de natal) · Riviera (stories) · Bom para público família · Cobra permuta…">'+esc(v.livre||'')+'</textarea></label>'+
    (ps.length?'<div class="f"><span>Parcerias registradas</span><div class="plist2">'+ps.map(p=>'<button type="button" class="pl2" data-gopar="'+esc(p.id)+'"><span class="pill" style="--c:'+C.clientColor(p.client)+'"><i></i>'+esc(p.client)+'</span><span>'+esc(C.brDate(p.date)||'')+'</span><span class="pill" style="--c:'+pColor(p.status)+'"><i></i>'+esc(p.status)+'</span></button>').join('')+'</div></div>':''),
    foot:(x?'<button class="btn danger" id="iDel" style="margin-right:auto">Excluir</button>':'')+(x&&C.waLink(v.tel)?'<a class="btn wa" href="'+esc(C.waLink(v.tel))+'" target="_blank" rel="noopener">'+ic('wa')+'WhatsApp</a>':'')+(x?'<button class="btn" id="iPar">'+ic('plus')+'Parceria</button>':'')+'<button class="btn" data-close>Cancelar</button><button class="btn primary" id="iSave">Salvar</button>'});
  $('gen').querySelectorAll('[data-gopar]').forEach(b=>b.onclick=()=>openPar(PAR.get(b.dataset.gopar)));
  const read=()=>({nome:$('iNome').value.trim(),insta:$('iInsta').value.trim().replace(/^@?/,'@').replace(/^@$/,''),tel:$('iTel').value.trim(),seguidores:$('iSeg').value.trim(),cidade:$('iCid').value.trim(),nicho:$('iNicho').value.trim(),doc:$('iDoc').value.trim(),pix:$('iPix').value.trim(),email:$('iEmail').value.trim(),status:$('iSt').value,livre:$('iLivre').value.trim()});
  $('iSave').onclick=()=>{const d=read();if(!d.nome){C.toast('Informe o nome');return}const n=INF.put(x?{...x,...d}:{id:C.newId('in'),...d,created:Date.now()});C.hide('ovGen');C.toast(x?'Influenciador atualizado':'Influenciador cadastrado');if(after)after(n)};
  if(x){$('iPar').onclick=()=>{const d=read();if(d.nome)INF.put({...x,...d});openPar(null,{inf:x.id})};
    $('iDel').onclick=()=>C.confirmDel(x.nome+(ps.length?' e '+ps.length+' parceria(s)':''),()=>{const prev=C.clean(x),pp=ps.map(C.clean);for(const p of ps)PAR.del(p.id);INF.del(x.id);C.hide('ovGen');C.toast('Influenciador excluído','Desfazer',()=>{INF.put(prev);for(const p of pp)PAR.put(p)})})}
}

/* ---------- parceria ---------- */
function openPar(x,pre){
  const v=x||{reels:1,stories:5,feed:0,desconto:10,comissao:10,status:'Proposta',date:today(),prazo:C.add(today(),15),...(pre||{})};
  const infs=INF.all().sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
  if(!infs.length){C.toast('Cadastre um influenciador primeiro');openInf(null,n=>openPar(null,{...(pre||{}),inf:n.id}));return}
  const clients=C.CLIENTS.map(c=>c[0]);if(v.client&&!clients.includes(v.client))clients.push(v.client);C.sortNames(clients);
  C.modal({wide:true,title:x?'Parceria '+(x.numero||''):'Nova parceria',sub:'Mínimo do termo: 01 Reels + 05 Stories + cupom de desconto comissionado.',body:
    '<div class="row2"><label class="f">Influenciador<select class="inp" id="pInf">'+infs.map(i=>'<option value="'+esc(i.id)+'"'+(i.id===v.inf?' selected':'')+'>'+esc(i.nome)+(i.insta?' · '+esc(at(i.insta)):'')+'</option>').join('')+'</select></label>'+
    '<label class="f">Cliente<select class="inp" id="pCl"><option value="">Escolha o cliente</option>'+clients.map(c=>'<option'+(c===v.client?' selected':'')+'>'+esc(c)+'</option>').join('')+'</select></label></div>'+
    '<div class="row3"><label class="f">@ do cliente para marcar<input class="inp" id="pPerf" value="'+esc(v.perfil||'')+'" placeholder="@cliente"></label><label class="f">Data do acordo<input class="inp" type="date" id="pDate" value="'+esc(v.date||today())+'"></label><label class="f">Publicar até<input class="inp" type="date" id="pPrazo" value="'+esc(v.prazo||'')+'"></label></div>'+
    '<div class="lbl2">Entregas</div><div class="row3"><label class="f">Reels (mín. 1)<input class="inp" type="number" min="1" id="pReels" value="'+esc(Math.max(1,+v.reels||1))+'"></label><label class="f">Stories (mín. 5)<input class="inp" type="number" min="5" id="pSt" value="'+esc(Math.max(5,+v.stories||5))+'"></label><label class="f">Posts no feed<input class="inp" type="number" min="0" id="pFeed" value="'+esc(+v.feed||0)+'"></label></div>'+
    '<div class="lbl2">Cupom comissionado</div><div class="row3"><label class="f">Código do cupom<input class="inp" id="pCup" value="'+esc(v.cupom||'')+'" placeholder="NOME10" style="text-transform:uppercase"></label><label class="f">Desconto ao seguidor (%)<input class="inp" inputmode="decimal" id="pDesc" value="'+esc(v.desconto??10)+'"></label><label class="f">Comissão do influenciador (%)<input class="inp" inputmode="decimal" id="pCom" value="'+esc(v.comissao??10)+'"></label></div>'+
    '<div class="row2"><label class="f">Validade do cupom <span class="note" style="font-weight:500">(texto livre)</span><input class="inp" id="pVal" value="'+esc(v.validade||'')+'" placeholder="até 31/12/2026"></label><label class="f">Permuta ou cachê <span class="note" style="font-weight:500">(opcional)</span><input class="inp" id="pPerm" value="'+esc(v.permuta||'')+'" placeholder="Jantar para 2 pessoas"></label></div>'+
    '<div class="row3"><label class="f">Vendas com o cupom (R$)<input class="inp" inputmode="decimal" id="pVend" value="'+(v.vendas?esc(String(v.vendas).replace('.',',')):'')+'"></label><label class="f">Status<select class="inp" id="pSt2">'+PST.map(s=>'<option'+(s[0]===(v.status||'Proposta')?' selected':'')+'>'+s[0]+'</option>').join('')+'</select></label><div class="f"><span>Comissão a pagar</span><b id="pComV" style="font-size:20px;padding-top:8px">'+money(comissao(v))+'</b></div></div>'+
    '<label class="f">Observações<textarea class="inp" id="pObs" rows="2">'+esc(v.obs||'')+'</textarea></label>'+
    '<label class="check"><input type="checkbox" id="pAg"'+(v.agenda!==false?' checked':'')+'> Colocar na agenda o prazo de publicação (aparece no cronograma do cliente)</label>',
    foot:(x?'<button class="btn danger" id="pDel" style="margin-right:auto">Excluir</button>':'')+'<button class="btn" data-close>Cancelar</button><button class="btn primary" id="pSave">'+ic('contratos')+'Salvar e ver termo</button>'});
  const upd=()=>{$('pComV').textContent=money(num($('pVend').value)*num($('pCom').value)/100)};$('pVend').oninput=upd;$('pCom').oninput=upd;
  $('pSave').onclick=()=>{
    const client=$('pCl').value;if(!client){C.toast('Escolha o cliente');return}
    const d={inf:$('pInf').value,client,perfil:$('pPerf').value.trim(),date:isDate($('pDate').value)?$('pDate').value:today(),prazo:isDate($('pPrazo').value)?$('pPrazo').value:'',
      reels:Math.max(1,parseInt($('pReels').value,10)||1),stories:Math.max(5,parseInt($('pSt').value,10)||5),feed:Math.max(0,parseInt($('pFeed').value,10)||0),
      cupom:$('pCup').value.trim().toUpperCase(),desconto:num($('pDesc').value),comissao:num($('pCom').value),validade:$('pVal').value.trim(),permuta:$('pPerm').value.trim(),
      vendas:num($('pVend').value),status:$('pSt2').value,obs:$('pObs').value.trim(),agenda:$('pAg').checked};
    if(!d.cupom){C.toast('O termo pede um cupom de desconto comissionado');$('pCup').focus();return}
    const o=x?{...x,...d}:{id:C.newId('pa'),numero:nextNum(),...d,created:Date.now()};
    if(x&&x.termo&&x.termo.sig&&termoHTML(x,INF.get(x.inf)||{nome:''},true)!==termoHTML(o,INF.get(o.inf)||{nome:''},true)){o.termo={};C.toast('O termo mudou: a assinatura anterior foi removida')}
    syncAg(o);const n=PAR.put(o);C.hide('ovGen');openTermo(n.id);
  };
  if(x)$('pDel').onclick=()=>C.confirmDel('esta parceria',()=>{const prev=C.clean(x);if(x.ev&&C.S.agenda.get(x.ev))C.S.agenda.del(x.ev);PAR.del(x.id);C.hide('ovGen');C.toast('Parceria excluída','Desfazer',()=>PAR.put(prev))});
}
function syncAg(p){
  const AG=C.S.agenda;const inf=INF.get(p.inf)||{nome:''};
  if(!p.agenda||!isDate(p.prazo)||p.status==='Cancelada'){if(p.ev&&AG.get(p.ev))AG.del(p.ev);p.ev='';return}
  const id=p.ev||C.newId('pa');const prev=AG.get(id)||{};
  AG.put({ex:[],dd:[],done:false,created:Date.now(),...prev,id,title:'Publicação de '+inf.nome+' (influenciador)',client:p.client,clients:[p.client],color:C.clientColor(p.client),date:p.prazo,endDate:p.prazo,allDay:true,start:'09:00',end:'10:00',loc:'',
    notes:'Prazo do termo '+(p.numero||'')+': '+Math.max(1,+p.reels||1)+' reels + '+Math.max(5,+p.stories||5)+' stories com o cupom '+(p.cupom||'')+'.',rr:null});
  p.ev=id;
}

/* ---------- termo: ver, enviar, assinar ---------- */
function openTermo(id){
  const p=PAR.get(id);if(!p)return;const inf=INF.get(p.inf)||{nome:'(influenciador excluído)'};const T=p.termo||{};
  const el=C.modal({wide:true,focus:false,title:'Termo de aceite '+(p.numero||''),sub:inf.nome+' · '+p.client,body:
    '<div class="tm-st">'+(T.sig?'<span class="pill" style="--c:#8fd19e"><i></i>Assinado em '+esc(C.stamp(T.sig.at))+'</span>':T.wa?'<span class="pill" style="--c:#8fd19e"><i></i>Aceito pelo WhatsApp em '+esc(C.stamp(T.wa))+'</span>':T.sent?'<span class="pill" style="--c:#e6c86e"><i></i>Enviado em '+esc(C.stamp(T.sent))+', aguardando aceite</span>':'<span class="pill"><i></i>Ainda não enviado</span>')+'</div>'+
    '<div class="ct-paper">'+termoHTML(p,inf)+'</div>'+
    '<div class="sg" id="tmSign" hidden><div class="sg-h"><b>Assinatura do(a) influenciador(a)</b></div><div class="row2"><label class="f">Nome completo<input class="inp" id="tsN" value="'+esc(inf.nome||'')+'"></label><label class="f">CPF<input class="inp" id="tsD" value="'+esc(inf.doc||'')+'" inputmode="numeric"></label></div>'+
    '<div class="sg-pad"><canvas id="tsC"></canvas><span>Assine aqui</span></div><label class="check"><input type="checkbox" id="tsK"> Li e aceito as condições do termo</label><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" id="tsClr">Limpar</button><button class="btn primary" id="tsOk">'+ic('sign')+'Assinar</button></div></div>',
    foot:'<button class="btn" id="tmEdit" style="margin-right:auto">'+ic('edit')+'Editar parceria</button><button class="btn" id="tmCopy">'+ic('copy')+'Copiar texto</button><button class="btn" id="tmPrint">'+ic('print')+'Imprimir / PDF</button>'+
      (T.sig||T.wa?'':'<button class="btn" id="tmAcc">'+ic('check')+'Respondeu ACEITO</button>')+(T.sig?'':'<button class="btn" id="tmSig">'+ic('sign')+'Assinar na tela</button>')+'<button class="btn wa" id="tmWa">'+ic('wa')+'Enviar no WhatsApp</button>'});
  const upd=f=>{const o=C.clean(PAR.get(id));o.termo={...(o.termo||{}),...f};if((o.termo.sig||o.termo.wa)&&(o.status==='Proposta'||o.status==='Termo enviado'))o.status='Termo aceito';else if(!o.termo.sig&&!o.termo.wa&&o.status==='Proposta'&&o.termo.sent)o.status='Termo enviado';PAR.put(o)};
  $('tmEdit').onclick=()=>openPar(PAR.get(id));
  $('tmCopy').onclick=()=>{C.copy(termoText(p,inf));if(!T.sent)upd({sent:Date.now()})};
  $('tmWa').onclick=()=>{const txt=termoText(p,inf);const base=C.waLink(inf.tel);window.open((base||'https://wa.me/')+'?text='+encodeURIComponent(txt),'_blank','noopener');upd({sent:Date.now()});C.toast(base?'Termo aberto no WhatsApp de '+inf.nome:'Escolha o contato no WhatsApp');setTimeout(()=>openTermo(id),300)};
  $('tmPrint').onclick=()=>{let box=$('ctPrint');if(!box){box=document.createElement('div');box.id='ctPrint';document.body.appendChild(box)}box.innerHTML=termoHTML(PAR.get(id),inf);document.body.classList.add('ct-printing');try{window.print()}catch(e){}setTimeout(()=>document.body.classList.remove('ct-printing'),500)};
  if($('tmAcc'))$('tmAcc').onclick=()=>C.choose(inf.nome+' respondeu "ACEITO" no WhatsApp?',[['ok','Sim, registrar o aceite']],()=>{upd({wa:Date.now()});C.toast('Aceite registrado');openTermo(id)});
  let pad=null;
  if($('tmSig'))$('tmSig').onclick=()=>{$('tmSign').hidden=false;if(!pad)pad=C.sigPad($('tsC'));$('tmSign').scrollIntoView({behavior:'smooth',block:'center'})};
  $('tsClr').onclick=()=>pad&&pad.clear();
  $('tsOk').onclick=()=>{if(!pad||pad.isEmpty()){C.toast('Faça a assinatura no quadro');return}if(!$('tsK').checked){C.toast('Marque que leu e aceita o termo');return}
    const nome=$('tsN').value.trim();if(!nome){C.toast('Informe o nome');return}
    upd({sig:{nome,doc:$('tsD').value.trim(),img:pad.data(),at:Date.now()}});C.toast('Termo assinado ✓');openTermo(id)};
}

const css=document.createElement('style');css.textContent=`
.infgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px}
.infc{display:grid;gap:8px;padding:14px;text-align:left;align-content:start}
.infc:hover{border-color:#4d443a}
.infc-h{display:flex;gap:10px;align-items:center}.infc-h b{display:block}.infc-h small{display:block;color:var(--muted);font-size:12px}
.av{flex:none;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font-weight:700;background:var(--pi);color:var(--pink)}
.infc-m{color:var(--muted);font-size:12px}.infc-c{display:flex;gap:4px;flex-wrap:wrap}
.infc-l{margin:0;font-size:13px;color:#ded4c6;white-space:pre-wrap;overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}
.infc-f{color:var(--muted);font-size:12px;border-top:1px solid var(--line);padding-top:8px}
textarea.inp.blank{background:#fbf8f3;color:#1d1a1f;border-color:#d9d0c3;line-height:1.7;background-image:repeating-linear-gradient(#fbf8f3 0 26px,#e8e0d4 26px 27px);background-attachment:local}
.pcl{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:16px}
.pcl button{display:flex;gap:6px;align-items:center;min-height:36px;padding:0 12px;border-radius:99px;border:1px solid var(--border);background:var(--surface);font-size:13px;font-weight:600}
.pcl button i{width:8px;height:8px;border-radius:50%;background:var(--c,var(--muted))}
.pcl button small{color:var(--muted)}
.pcl button[aria-pressed=true]{background:#2b2333;border-color:var(--accent)}
.plist2{display:grid;gap:4px}.pl2{display:flex;gap:10px;align-items:center;padding:6px 8px;border-radius:10px;text-align:left}.pl2:hover{background:var(--raised)}
.termo-g{display:grid;grid-template-columns:minmax(0,420px) minmax(0,1fr);gap:16px;align-items:start}
.tm-st{display:flex;gap:8px}
@media (max-width:1000px){.termo-g{grid-template-columns:minmax(0,1fr)}}`;
document.head.appendChild(css);
C.ICON.influenciadores=C.ICON.users;
C.area('influenciadores',{title:'Influenciadores',mount,render,leave(){root=null}});
C.INFLU={all:()=>INF.all(),get:id=>INF.get(id)};
C.on('data',()=>{const el=$('n-influenciadores');if(el)el.textContent=INF.map.size?String(INF.map.size):''});
})();
