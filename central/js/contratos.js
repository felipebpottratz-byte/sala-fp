/* Central FP · Contratos: gerador com logotipo, salvos na nuvem (banco da Central)
   e espelhados numa pasta do PC, que o servidor local também lê. */
(function(){
const {$,esc,ic,money,num,today,isDate}=C;
const ST=C.S.contratos=new C.Store('contratos',{valid:c=>!!(c&&c.cliente)});
const CFG=C.D.contratosCfg=new C.DocStore('contratosCfg','config/contratos');

const STATUS=[['Rascunho','#aa9d8b'],['Enviado','#e6c86e'],['Assinado','#8fd19e'],['Encerrado','#8a8072']];
const stColor=s=>(STATUS.find(x=>x[0]===s)||STATUS[0])[1];
const LOGO_SVG='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180"><rect width="180" height="180" fill="#2e0f2f"/><g fill="#ffffff"><rect x="29" y="39" width="6.5" height="76.5"/><rect x="29" y="39" width="48.5" height="6.5"/><rect x="29" y="68" width="40" height="6.5"/><rect x="104" y="64" width="6.8" height="76.5"/></g><ellipse cx="127.6" cy="90" rx="20.6" ry="22" fill="none" stroke="#ffffff" stroke-width="6.8"/><circle cx="91" cy="52" r="5.6" fill="#f6871f"/></svg>';
const LOGO_DEFAULT='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(LOGO_SVG);
const DEF_CFG={razao:'FP Head Comunica',cnpj:'',endereco:'',cidade:'',rep:'Felipe Pottratz',email:'',tel:'',pasta:'~/Documents/FP Head/Contratos',logo:''};
const cfg=()=>({...DEF_CFG,...(CFG.data||{})});
const logoOf=g=>C.isImgData(g.logo)||/^data:image\/svg\+xml/.test(g.logo||'')?g.logo:LOGO_DEFAULT;

const SV=[
  ['redes','Gestão de redes sociais','Planejamento, publicação e acompanhamento dos perfis no Instagram e no Facebook, com 12 publicações por mês no feed.'],
  ['stories','Stories','Produção e publicação de 3 stories por semana.'],
  ['conteudo','Criação de conteúdo','Criação de artes, legendas e textos para as publicações previstas.'],
  ['trafego','Gestão de tráfego pago','Criação, gestão e otimização de campanhas de anúncios (Meta Ads e/ou Google Ads). A verba de mídia não está inclusa neste contrato e é paga pela CONTRATANTE diretamente às plataformas.'],
  ['foto','Produção de fotos e vídeos','1 sessão de captação de fotos e vídeos por mês, no estabelecimento da CONTRATANTE.'],
  ['estrategia','Planejamento estratégico','Calendário editorial mensal e uma reunião de alinhamento por mês.'],
  ['relatorio','Relatório de resultados','Relatório mensal com os principais indicadores das redes e das campanhas.']
];
const MULTAS=['uma mensalidade','20% do valor restante do contrato','Sem multa'];
const REAJ=['IPCA','IGP-M','Nenhum'];
const FORMAS=['PIX','boleto bancário','transferência bancária'];

/* ---------- números e datas por extenso ---------- */
const U=['','um','dois','três','quatro','cinco','seis','sete','oito','nove','dez','onze','doze','treze','quatorze','quinze','dezesseis','dezessete','dezoito','dezenove'];
const T=['','','vinte','trinta','quarenta','cinquenta','sessenta','setenta','oitenta','noventa'];
const H=['','cento','duzentos','trezentos','quatrocentos','quinhentos','seiscentos','setecentos','oitocentos','novecentos'];
function f999(n){if(n===100)return'cem';const h=Math.floor(n/100),r=n%100,a=[];if(h)a.push(H[h]);
  if(r){if(r<20)a.push(U[r]);else{const t=Math.floor(r/10),u=r%10;a.push(u?T[t]+' e '+U[u]:T[t])}}return a.join(' e ')}
function inteiro(n){
  n=Math.floor(n);if(!n)return'zero';const m=Math.floor(n/1e6),k=Math.floor(n/1000)%1000,r=n%1000,g=[];
  if(m)g.push(m===1?'um milhão':f999(m)+' milhões');if(k)g.push(k===1?'mil':f999(k)+' mil');
  if(r)g.push(f999(r));
  if(g.length>1&&r&&(r<100||r%100===0))return g.slice(0,-1).join(' ')+' e '+g[g.length-1];
  return g.join(' ');
}
function extenso(v){
  v=Math.round(Math.max(0,v)*100);const re=Math.floor(v/100),ce=v%100,p=[];
  if(re)p.push(inteiro(re)+(re%1e6===0?' de reais':re===1?' real':' reais'));
  if(ce)p.push(inteiro(ce)+(ce===1?' centavo':' centavos'));
  return p.join(' e ')||'zero reais';
}
const dataExt=s=>{if(!isDate(s))return'';const d=C.parse(s);return d.getDate()+' de '+C.MO[d.getMonth()]+' de '+d.getFullYear()};
const fimDe=c=>C.add(C.addMonth(c.inicio,Math.max(1,+c.meses||12)),-1);
const reais=v=>money(+v||0).replace('−','-');

/* ---------- documento ---------- */
const CT_CSS=`.ctdoc{background:#fff;color:#1d1a1f;font:12pt/1.6 Georgia,"Times New Roman",serif;padding:56px 64px;max-width:820px;margin:0 auto;border-radius:4px;text-align:left}
.ctdoc *{box-sizing:border-box}
.ctdoc .ct-h{display:flex;align-items:center;gap:18px;border-bottom:2px solid #2e0f2f;padding-bottom:16px;margin-bottom:28px}
.ctdoc .ct-h img{width:66px;height:66px;border-radius:8px;flex:none;object-fit:contain}
.ctdoc .ct-ag{font:9.5pt/1.45 Arial,Helvetica,sans-serif;color:#5b5460}
.ctdoc .ct-ag b{display:block;font-size:13pt;color:#2e0f2f}
.ctdoc .ct-n{margin-left:auto;text-align:right;font:9.5pt/1.45 Arial,Helvetica,sans-serif;color:#5b5460;white-space:nowrap}
.ctdoc .ct-n b{display:block;color:#c8640e;font-size:12pt}
.ctdoc h1{font:700 14pt/1.35 Arial,Helvetica,sans-serif;text-align:center;letter-spacing:.03em;color:#2e0f2f;margin:0 0 24px}
.ctdoc h2{font:700 10.5pt/1.4 Arial,Helvetica,sans-serif;color:#2e0f2f;margin:22px 0 8px;letter-spacing:.04em;text-transform:uppercase}
.ctdoc p{margin:0 0 9px;text-align:justify}
.ctdoc ol{margin:2px 0 10px;padding-left:26px;list-style:lower-alpha}
.ctdoc li{margin:0 0 5px;text-align:justify}
.ctdoc .blank{color:#b3261e;letter-spacing:.05em}
.ctdoc .ct-local{margin:30px 0 0;text-align:right}
.ctdoc .ct-sig{display:grid;grid-template-columns:1fr 1fr;gap:54px 44px;margin-top:64px;break-inside:avoid}
.ctdoc .ct-sig div{border-top:1px solid #333;padding-top:6px;font:9.5pt/1.45 Arial,Helvetica,sans-serif;text-align:center;color:#333}
.ctdoc .ct-sig b{display:block;color:#1d1a1f}
.ctdoc .ct-sig>div{position:relative}
.ctdoc .ct-si{position:absolute;left:50%;bottom:100%;transform:translate(-50%,4px);max-width:230px;max-height:70px;object-fit:contain}
.ctdoc .ct-sw{display:block;font-size:8pt;color:#5b5460;margin-top:3px}
.ctdoc .ct-reg{margin-top:34px;border:1px solid #d9d3dc;border-radius:6px;padding:10px 12px;font:8.5pt/1.5 Arial,Helvetica,sans-serif;color:#5b5460;display:grid;gap:2px;break-inside:avoid}
.ctdoc .ct-reg b{color:#2e0f2f}
@media (max-width:640px){.ctdoc{padding:26px 20px;font-size:11pt}.ctdoc .ct-h{flex-wrap:wrap}.ctdoc .ct-n{margin-left:0;text-align:left}.ctdoc .ct-sig{grid-template-columns:1fr;gap:44px}}
@media print{.ctdoc{padding:0;max-width:none;border-radius:0}}`;

const BLANK='<span class="blank">________________</span>';
const val=x=>x&&String(x).trim()?esc(String(x).trim()):BLANK;
function docHTML(c,g,noSig){
  const k=c.cliente||{};const pj=k.tipo!=='PF';
  const sv=(c.servicos||[]).filter(s=>s.on&&(s.t||s.d));
  const extras=String(c.extras||'').split('\n').map(s=>s.trim()).filter(Boolean);
  const temTrafego=sv.some(s=>s.k==='trafego');
  const cl=[];let n=0;
  const clause=(titulo,itens)=>{n++;cl.push('<h2>Cláusula '+n+'ª – '+titulo+'</h2>'+itens.filter(Boolean).map((t,i)=>'<p>'+n+'.'+(i+1)+'. '+t+'</p>').join(''))};
  const svList=sv.map(s=>'<li><b>'+esc(s.t)+'</b>'+(s.d?': '+esc(s.d):'')+'</li>').concat(extras.map(e=>'<li>'+esc(e)+'</li>')).join('');
  clause('Do objeto',[
    'O presente contrato tem por objeto a prestação, pela CONTRATADA, dos seguintes serviços de comunicação e marketing digital:'+(svList?'<ol>'+svList+'</ol>':' '+BLANK),
    'Serviços não descritos acima, quando solicitados, serão orçados e contratados à parte.'
  ]);
  clause('Das obrigações da CONTRATADA',[
    'Executar os serviços com qualidade técnica e dentro do cronograma combinado com a CONTRATANTE.',
    'Submeter os conteúdos à aprovação da CONTRATANTE antes da publicação.',
    'Manter sigilo sobre as informações, acessos e dados da CONTRATANTE a que tiver acesso em razão deste contrato.'
  ]);
  clause('Das obrigações da CONTRATANTE',[
    'Fornecer as informações, materiais, acessos às contas e demais recursos necessários à execução dos serviços.',
    'Aprovar os conteúdos ou solicitar ajustes em até '+(+c.aprov||2)+' ('+inteiro(+c.aprov||2)+') dias úteis após o envio. Sem retorno nesse prazo, a CONTRATADA poderá seguir com a programação prevista.',
    'Efetuar os pagamentos nas datas e condições previstas neste contrato.',
    temTrafego?'Arcar com o investimento em mídia (verba de anúncios), pago diretamente às plataformas.':''
  ]);
  const valor=+c.valor||0,impl=+c.implantacao||0;
  clause('Do valor e da forma de pagamento',[
    'Pelos serviços descritos na Cláusula 1ª, a CONTRATANTE pagará à CONTRATADA o valor mensal de <b>'+reais(valor)+'</b> ('+extenso(valor)+'), com vencimento no dia '+(+c.dia||10)+' de cada mês, por meio de '+esc(c.forma||'PIX')+'.',
    impl>0?'Será cobrada ainda uma taxa única de implantação de <b>'+reais(impl)+'</b> ('+extenso(impl)+'), paga junto com a primeira mensalidade.':'',
    'O atraso no pagamento implicará multa de 2% (dois por cento) sobre o valor devido, acrescida de juros de 1% (um por cento) ao mês, calculados dia a dia.',
    c.reajuste&&c.reajuste!=='Nenhum'?'O valor mensal será reajustado a cada 12 (doze) meses pela variação acumulada do '+esc(c.reajuste)+' no período.':''
  ]);
  const meses=+c.meses||12,aviso=+c.aviso||30;
  clause('Do prazo e da rescisão',[
    'Este contrato vigora por '+meses+' ('+inteiro(meses)+') '+(meses===1?'mês':'meses')+', de '+(isDate(c.inicio)?C.brDate(c.inicio):BLANK)+' a '+(isDate(c.inicio)?C.brDate(fimDe(c)):BLANK)+', renovando-se automaticamente por iguais períodos, salvo manifestação em contrário de qualquer das partes, por escrito, com '+aviso+' ('+inteiro(aviso)+') dias de antecedência do término.',
    'Qualquer das partes poderá rescindir este contrato a qualquer tempo, mediante aviso prévio por escrito de '+aviso+' ('+inteiro(aviso)+') dias, período em que os serviços e os pagamentos seguem normalmente.',
    c.multa&&c.multa!=='Sem multa'?'A rescisão sem o cumprimento do aviso prévio sujeita a parte que lhe der causa ao pagamento de multa equivalente a '+esc(c.multa)+'.':'',
    'O atraso no pagamento por mais de 30 (trinta) dias autoriza a CONTRATADA a suspender os serviços até a regularização, ou a rescindir este contrato.'
  ]);
  clause('Da propriedade intelectual e do portfólio',[
    'Após a quitação dos valores devidos, os direitos patrimoniais sobre as peças criadas ficam cedidos à CONTRATANTE para uso em seus canais. Arquivos abertos (editáveis) não fazem parte da entrega, salvo acordo por escrito.',
    'A CONTRATADA poderá mencionar a CONTRATANTE como cliente e exibir os trabalhos realizados em seu portfólio.'
  ]);
  clause('Da confidencialidade e da proteção de dados',[
    'As partes tratarão os dados pessoais a que tiverem acesso em conformidade com a Lei nº 13.709/2018 (Lei Geral de Proteção de Dados), exclusivamente para a execução deste contrato.'
  ]);
  clause('Das disposições gerais',[
    'A CONTRATADA se compromete com a boa execução dos serviços, mas não garante resultados específicos de alcance, engajamento ou vendas, que dependem também de fatores externos, como os algoritmos das plataformas.',
    'Este contrato não gera vínculo empregatício entre as partes, seus sócios ou colaboradores.',
    c.obs&&c.obs.trim()?esc(c.obs.trim()).replace(/\n/g,'<br>'):''
  ]);
  clause('Do foro',['Fica eleito o foro da comarca de '+val(g.cidade)+' para dirimir quaisquer questões oriundas deste contrato, com renúncia a qualquer outro, por mais privilegiado que seja.']);

  const contato=[g.cnpj&&'CNPJ '+esc(g.cnpj),g.email&&esc(g.email),g.tel&&esc(g.tel)].filter(Boolean).join(' · ');
  return '<div class="ctdoc">'+
    '<div class="ct-h"><img src="'+esc(logoOf(g))+'" alt=""><div class="ct-ag"><b>'+esc(g.razao||'FP Head Comunica')+'</b>'+(contato||'')+(g.endereco?'<br>'+esc(g.endereco):'')+'</div>'+
    '<div class="ct-n">Contrato nº<b>'+esc(c.numero||'')+'</b>'+esc(C.brDate(c.date||today()))+'</div></div>'+
    '<h1>CONTRATO DE PRESTAÇÃO DE SERVIÇOS<br>DE COMUNICAÇÃO E MARKETING DIGITAL</h1>'+
    '<p>Pelo presente instrumento particular, de um lado, <b>'+val(g.razao)+'</b>, pessoa jurídica de direito privado, inscrita no CNPJ sob o nº '+val(g.cnpj)+', com sede em '+val(g.endereco)+', neste ato representada por '+val(g.rep)+', doravante denominada <b>CONTRATADA</b>; e, de outro lado, '+
    (pj?'<b>'+val(k.nome)+'</b>, pessoa jurídica de direito privado, inscrita no CNPJ sob o nº '+val(k.doc)+', com sede em '+val(k.endereco)+', neste ato representada por '+val(k.rep)+', doravante denominada <b>CONTRATANTE</b>;'
      :'<b>'+val(k.nome)+'</b>, inscrito(a) no CPF sob o nº '+val(k.doc)+', residente e domiciliado(a) em '+val(k.endereco)+', doravante denominado(a) <b>CONTRATANTE</b>;')+
    ' têm entre si, justo e contratado, o que segue.</p>'+
    cl.join('')+
    '<p style="margin-top:22px">E, por estarem assim justas e contratadas, as partes assinam o presente instrumento em 2 (duas) vias de igual teor e forma, na presença das testemunhas abaixo.</p>'+
    '<p class="ct-local">'+val(g.cidade)+', '+esc(dataExt(c.date||today()))+'.</p>'+
    sigBlock(c,g,k,pj,noSig)+'</div>';
}
const SIGS=c=>noS=>noS?{}:(c.sigs||{});
function sigImg(x){return x&&C.isSig(x.img)?'<img class="ct-si" src="'+x.img+'" alt="Assinatura">':''}
function sigWho(x){return x&&x.at?'<small class="ct-sw">Assinado eletronicamente por '+esc(x.nome||'')+(x.doc?' · '+esc(x.doc):'')+'<br>em '+esc(C.stamp(x.at))+'</small>':''}
function sigBlock(c,g,k,pj,noSig){
  const S=SIGS(c)(noSig);const a=S.agencia,b=S.cliente,t1=S.test1,t2=S.test2;
  let h='<div class="ct-sig"><div>'+sigImg(a)+'<b>'+esc(g.razao||'CONTRATADA')+'</b>CONTRATADA'+(g.rep?' · '+esc(g.rep):'')+sigWho(a)+'</div><div>'+sigImg(b)+'<b>'+(k.nome?esc(k.nome):'CONTRATANTE')+'</b>CONTRATANTE'+(pj&&k.rep?' · '+esc(k.rep):'')+sigWho(b)+'</div>'+
    '<div>'+sigImg(t1)+'Testemunha 1<br>Nome: '+esc(t1&&t1.nome||'')+'<br>CPF: '+esc(t1&&t1.doc||'')+'</div><div>'+sigImg(t2)+'Testemunha 2<br>Nome: '+esc(t2&&t2.nome||'')+'<br>CPF: '+esc(t2&&t2.doc||'')+'</div></div>';
  if(!noSig&&(a||b)){
    h+='<div class="ct-reg"><b>Registro de assinatura eletrônica</b>'+[['CONTRATADA',a],['CONTRATANTE',b],['Testemunha 1',t1],['Testemunha 2',t2]].filter(x=>x[1]).map(([r,x])=>'<span>'+r+': '+esc(x.nome||'')+(x.doc?' ('+esc(x.doc)+')':'')+' · '+esc(C.stamp(x.at))+'</span>').join('')+
      (c.hash?'<span>Código do documento: '+esc(c.hash.slice(0,16).toUpperCase())+'</span>':'')+'<span>Assinado na Central FP Head Comunica. As partes reconhecem a validade da assinatura eletrônica deste instrumento (MP 2.200-2/2001, art. 10, § 2º).</span></div>'}
  return h;
}
async function docHash(c,g){try{const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(docHTML(c,g,true)));return[...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('')}catch(e){return''}}
function fileHTML(c,g){
  return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Contrato '+esc(c.numero)+' – '+esc((c.cliente||{}).nome||'')+'</title><style>body{margin:0;background:#ece8ef;padding:28px 12px}'+CT_CSS+'@media print{body{background:#fff;padding:0}}@page{margin:18mm}</style></head><body>'+docHTML(c,g)+'</body></html>';
}
const fileName=c=>safe(c.numero+' - '+((c.cliente||{}).nome||'contrato'))+'.html';
function safe(s){return String(s||'').normalize('NFC').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'').replace(/\s+/g,' ').trim().slice(0,80)||'sem nome'}

/* ---------- contratos ---------- */
function nextNumero(){
  const y=today().slice(0,4);let max=0;
  for(const c of ST.all()){const m=/^FP-(\d{4})-(\d+)$/.exec(c.numero||'');if(m&&m[1]===y)max=Math.max(max,+m[2])}
  return 'FP-'+y+'-'+String(max+1).padStart(3,'0');
}
function blankContract(){
  return{id:C.newId('ct'),numero:nextNumero(),status:'Rascunho',date:today(),
    cliente:{nome:'',tipo:'PJ',doc:'',endereco:'',rep:'',email:'',tel:''},
    servicos:SV.map(([k,t,d],i)=>({k,t,d,on:i<3})),extras:'',valor:0,implantacao:0,dia:10,forma:'PIX',
    inicio:today(),meses:12,aviso:30,multa:MULTAS[0],reajuste:'IPCA',aprov:2,obs:'',agenda:true,evs:[]};
}
C.contratosAtivos=()=>ST.all().filter(c=>c.status==='Assinado').length;

/* lembretes na agenda: início e prazo para avisar sobre a renovação */
function syncAgenda(c){
  const AG=C.S.agenda;const old=Array.isArray(c.evs)?c.evs:[];
  if(!c.agenda||c.status==='Encerrado'||!isDate(c.inicio)){for(const id of old)if(AG.get(id))AG.del(id);c.evs=[];return}
  const nome=(c.cliente||{}).nome||'Cliente';const color=C.clientColor(nome);
  const aviso=C.add(fimDe(c),-(+c.aviso||30));
  const mk=(i,title,date,notes)=>{const id=old[i]||C.newId('ct');const prev=AG.get(id)||{};
    AG.put({ex:[],dd:[],done:false,created:Date.now(),...prev,id,title,client:nome,color,date,endDate:date,allDay:true,start:'09:00',end:'10:00',loc:'',notes,rr:null});return id};
  c.evs=[mk(0,'Início do contrato '+c.numero,c.inicio,'Contrato '+c.numero+' com '+nome+'.'),
    mk(1,'Avisar renovação · contrato '+c.numero,aviso,'Último dia para avisar sobre a renovação do contrato '+c.numero+' com '+nome+' (vence em '+C.brDate(fimDe(c))+').')];
}
function save(c){syncAgenda(c);const o=ST.put(c);schedulePC();return o}

/* ---------- área ---------- */
const F={q:'',st:''};let root=null;
function mount(v){
  root=v;
  v.innerHTML='<div class="page"><div class="ph"><div><h1>Contratos<em>.</em></h1><p>Gere contratos com teu logotipo e assine dentro da própria Central. Ficam salvos na nuvem e numa pasta do teu PC.</p></div>'+
    '<div class="acts"><button class="btn" data-act="cfg">'+ic('edit')+'Dados da agência</button><button class="btn primary big" data-act="new">'+ic('plus')+'Novo contrato</button></div></div>'+
    '<div class="ct-link card" id="ctLink"></div><div class="stats" id="ctStats"></div>'+
    '<div class="tools"><label class="search">'+ic('search')+'<input class="inp" id="ctQ" type="search" placeholder="Buscar por cliente ou número…" autocomplete="off"></label>'+
    '<select class="inp" id="ctSt" aria-label="Status"><option value="">Todos os status</option>'+STATUS.map(s=>'<option>'+s[0]+'</option>').join('')+'</select></div><div id="ctBody"></div></div>'+
    '<button class="fab" data-act="new" aria-label="Novo contrato">'+ic('plus')+'</button>';
  $('ctQ').value=F.q;$('ctQ').oninput=e=>{F.q=e.target.value;render()};
  $('ctSt').value=F.st;$('ctSt').onchange=e=>{F.st=e.target.value;render()};
  v.onclick=e=>{
    const r=e.target.closest('[data-ct]');if(r){openView(r.dataset.ct);return}
    const a=e.target.closest('[data-act]');if(!a)return;const act=a.dataset.act;
    if(act==='new')openEdit(null);else if(act==='cfg')openCfg();
    else if(act==='pc-link')linkPC();else if(act==='pc-sync')syncPC(true);else if(act==='pc-open')openFolder();
    else if(act==='pc-install')installApp();else if(act==='pc-manage')PC.desk.permissions.manage().catch(()=>{});
  };
  render();
}
function render(){
  if(C.cur!=='contratos'||!root)return;
  renderLink();
  const all=ST.all();const ass=all.filter(c=>c.status==='Assinado');
  const mrr=ass.reduce((s,c)=>s+(+c.valor||0),0);
  const t=today(),lim=C.add(t,60);const vence=ass.filter(c=>isDate(c.inicio)&&fimDe(c)>=t&&fimDe(c)<=lim).length;
  $('ctStats').innerHTML=
    '<div class="card stat"><small>Assinados</small><b>'+ass.length+'</b><span>'+all.length+' contratos no total</span></div>'+
    '<div class="card stat"><small>Receita mensal contratada</small><b>'+money(mrr)+'</b><span>soma dos contratos assinados</span></div>'+
    '<div class="card stat"><small>Em andamento</small><b>'+all.filter(c=>c.status==='Rascunho'||c.status==='Enviado').length+'</b><span>rascunhos e enviados</span></div>'+
    '<div class="card stat"><small>Vencem em 60 dias</small><b class="'+(vence?'neg':'')+'">'+vence+'</b><span>hora de falar de renovação</span></div>';
  const q=C.norm(F.q);
  const list=all.filter(c=>(!F.st||c.status===F.st)&&(!q||C.norm([c.numero,(c.cliente||{}).nome,(c.cliente||{}).doc].join(' ')).includes(q)))
    .sort((a,b)=>String(b.numero).localeCompare(String(a.numero)));
  if(!all.length){$('ctBody').innerHTML='<div class="card empty"><h3>Nenhum contrato ainda</h3><span>'+(C.sync==='connecting'?'Carregando da nuvem…':'Preencha os dados do cliente e a Central monta o contrato com teu logotipo.')+'</span><button class="btn primary" data-act="new">'+ic('plus')+'Criar o primeiro contrato</button></div>';return}
  $('ctBody').innerHTML='<div class="tbl-wrap"><div class="tbl-head"><b>'+ic('contratos')+'Contratos</b><small>'+list.length+' registros</small></div><table><thead><tr><th>Nº</th><th>Cliente</th><th class="num">Mensal</th><th class="hide-m">Vigência</th><th>Status</th><th></th></tr></thead><tbody>'+
    list.map(c=>'<tr data-ct="'+esc(c.id)+'" style="cursor:pointer"><td class="nowrap">'+esc(c.numero)+'</td><td class="strong">'+esc((c.cliente||{}).nome||'(sem cliente)')+'</td><td class="num">'+money(+c.valor||0)+'</td>'+
      '<td class="hide-m nowrap">'+(isDate(c.inicio)?esc(C.brDate(c.inicio))+' a '+esc(C.brDate(fimDe(c))):'—')+'</td>'+
      '<td><span class="pill" style="--c:'+stColor(c.status)+'"><i></i>'+esc(c.status||'Rascunho')+'</span></td><td><button class="rowbtn" aria-label="Abrir">'+ic('right')+'</button></td></tr>').join('')+
    '</tbody></table>'+(list.length?'':'<div class="empty">Nenhum contrato encontrado.</div>')+'</div>';
}
C.area('contratos',{title:'Contratos',mount,render,leave(){root=null}});
/* compartilhado com Propostas: dados da agência, logotipo, salvar arquivo e imprimir */
C.CTX={cfg,logoOf,safe,
  async saveFile(name,html){try{if(!dlApi&&window.claude&&window.claude.use)dlApi=await window.claude.use('downloads');
      if(dlApi){const r=await dlApi.save({filename:name,data:new Blob([html],{type:'text/html'})});if(r&&r.status==='saved')C.toast('Arquivo salvo. Abra no navegador e use Imprimir para gerar o PDF.');return}}catch(e){if(e&&e.code==='declined')return}
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([html],{type:'text/html'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)},
  print(html){let box=$('ctPrint');if(!box){box=document.createElement('div');box.id='ctPrint';document.body.appendChild(box)}
    box.innerHTML=html;document.body.classList.add('ct-printing');const done=()=>document.body.classList.remove('ct-printing');
    try{window.print();setTimeout(done,500)}catch(e){done();C.toast('A impressão não abriu aqui. Use Baixar e imprima o arquivo pelo navegador.')}}};

/* ---------- formulário ---------- */
const opt=(list,sel)=>list.map(v=>'<option'+(v===sel?' selected':'')+'>'+esc(v)+'</option>').join('');
function knownClients(){
  const s=new Map();for(const[c]of C.CLIENTS)s.set(C.norm(c),c);
  for(const c of ST.all()){const n=(c.cliente||{}).nome;if(n)s.set(C.norm(n),n)}
  return[...s.values()].sort((a,b)=>a.localeCompare(b,'pt-BR'));
}
function openEdit(id,copyFrom){
  const ex=id?ST.get(id):null;
  const c=ex?C.clean(ex):copyFrom?{...C.clean(copyFrom),id:C.newId('ct'),numero:nextNumero(),status:'Rascunho',date:today(),evs:[]}:blankContract();
  const k=c.cliente||{};
  const sv=SV.map(([key,t,d])=>{const s=(c.servicos||[]).find(x=>x.k===key);return s||{k:key,t,d,on:false}});
  C.modal({wide:true,title:ex?'Editar contrato '+c.numero:'Novo contrato',sub:ex?'Alterações ficam salvas na nuvem e na pasta do PC.':'Preencha e a Central monta o contrato com teu logotipo.',body:
    '<div class="lbl2">Cliente (CONTRATANTE)</div>'+
    '<div class="row2"><label class="f">Nome ou razão social<input class="inp" id="kNome" list="ctClients" value="'+esc(k.nome||'')+'" autocomplete="off"><datalist id="ctClients">'+knownClients().map(n=>'<option value="'+esc(n)+'">').join('')+'</datalist></label>'+
    '<div class="row2"><label class="f">Tipo<select class="inp" id="kTipo"><option value="PJ"'+(k.tipo!=='PF'?' selected':'')+'>Empresa (CNPJ)</option><option value="PF"'+(k.tipo==='PF'?' selected':'')+'>Pessoa (CPF)</option></select></label><label class="f"><span id="kDocL">'+(k.tipo==='PF'?'CPF':'CNPJ')+'</span><input class="inp" id="kDoc" inputmode="numeric" value="'+esc(k.doc||'')+'"></label></div></div>'+
    '<label class="f">Endereço completo<input class="inp" id="kEnd" value="'+esc(k.endereco||'')+'" placeholder="Rua, número, bairro, cidade/UF, CEP"></label>'+
    '<div class="row3"><label class="f" id="kRepW"'+(k.tipo==='PF'?' hidden':'')+'>Representante legal<input class="inp" id="kRep" value="'+esc(k.rep||'')+'"></label><label class="f">E-mail<input class="inp" id="kEmail" type="email" value="'+esc(k.email||'')+'"></label><label class="f">Telefone<input class="inp" id="kTel" inputmode="tel" value="'+esc(k.tel||'')+'"></label></div>'+
    '<div class="lbl2" style="margin-top:6px">Serviços <span class="note" style="font-weight:500">(marque e ajuste o texto)</span></div><div class="ct-sv">'+
    sv.map((s,i)=>'<div class="ct-svr"><label class="check"><input type="checkbox" data-sv="'+i+'"'+(s.on?' checked':'')+'> <b>'+esc(s.t)+'</b></label><textarea class="inp" data-svd="'+i+'" rows="2"'+(s.on?'':' hidden')+'>'+esc(s.d||'')+'</textarea></div>').join('')+
    '<label class="f">Outros serviços <span class="note" style="font-weight:500">(um por linha)</span><textarea class="inp" id="kExtras" rows="2">'+esc(c.extras||'')+'</textarea></label></div>'+
    '<div class="lbl2" style="margin-top:6px">Valores e prazos</div>'+
    '<div class="row3"><label class="f">Valor mensal (R$)<input class="inp" id="kValor" inputmode="decimal" value="'+(c.valor?esc(String(c.valor).replace('.',',')):'')+'" placeholder="1.500,00"></label><label class="f">Taxa de implantação (R$)<input class="inp" id="kImpl" inputmode="decimal" value="'+(c.implantacao?esc(String(c.implantacao).replace('.',',')):'')+'" placeholder="opcional"></label><label class="f">Vencimento (dia)<input class="inp" id="kDia" type="number" min="1" max="31" value="'+esc(c.dia||10)+'"></label></div>'+
    '<div class="row3"><label class="f">Forma de pagamento<select class="inp" id="kForma">'+opt(FORMAS,c.forma)+'</select></label><label class="f">Início<input class="inp" type="date" id="kIni" value="'+esc(c.inicio||today())+'"></label><label class="f">Vigência (meses)<input class="inp" id="kMeses" type="number" min="1" max="60" value="'+esc(c.meses||12)+'"></label></div>'+
    '<div class="row3"><label class="f">Aviso prévio (dias)<input class="inp" id="kAviso" type="number" min="0" max="180" value="'+esc(c.aviso??30)+'"></label><label class="f">Multa por rescisão sem aviso<select class="inp" id="kMulta">'+opt(MULTAS,c.multa)+'</select></label><label class="f">Reajuste anual<select class="inp" id="kReaj">'+opt(REAJ,c.reajuste)+'</select></label></div>'+
    '<div class="row3"><label class="f">Prazo de aprovação (dias úteis)<input class="inp" id="kAprov" type="number" min="1" max="15" value="'+esc(c.aprov||2)+'"></label><label class="f">Data do contrato<input class="inp" type="date" id="kData" value="'+esc(c.date||today())+'"></label><label class="f">Status<select class="inp" id="kSt">'+opt(STATUS.map(s=>s[0]),c.status)+'</select></label></div>'+
    '<label class="f">Observações e cláusulas extras<textarea class="inp" id="kObs" rows="3">'+esc(c.obs||'')+'</textarea></label>'+
    '<label class="check"><input type="checkbox" id="kAg"'+(c.agenda!==false?' checked':'')+'> Colocar na agenda o início e o prazo para avisar sobre a renovação</label>'+
    '<p class="note">Modelo-base de contrato. Para casos específicos, vale uma revisão jurídica.</p>',
    foot:(ex?'<button class="btn danger" id="kDel" style="margin-right:auto">Excluir</button>':'')+'<button class="btn" data-close>Cancelar</button><button class="btn primary" id="kSave">Salvar e ver contrato</button>'});
  const setTipo=()=>{const pf=$('kTipo').value==='PF';$('kDocL').textContent=pf?'CPF':'CNPJ';$('kRepW').hidden=pf};
  $('kTipo').onchange=setTipo;
  $('gen').querySelectorAll('[data-sv]').forEach(cb=>cb.onchange=()=>{$('gen').querySelector('[data-svd="'+cb.dataset.sv+'"]').hidden=!cb.checked});
  $('kNome').onchange=()=>{const n=C.norm($('kNome').value);if(!n)return;
    const prev=ST.all().filter(x=>C.norm((x.cliente||{}).nome)===n&&x.id!==c.id).sort((a,b)=>(b.updated||0)-(a.updated||0))[0];if(!prev)return;
    const p=prev.cliente;const fill=(id,v)=>{if(v&&!$(id).value.trim())$(id).value=v};
    $('kTipo').value=p.tipo==='PF'?'PF':'PJ';setTipo();fill('kDoc',p.doc);fill('kEnd',p.endereco);fill('kRep',p.rep);fill('kEmail',p.email);fill('kTel',p.tel);
    C.toast('Dados de '+p.nome+' preenchidos do último contrato')};
  $('kSave').onclick=()=>{
    const nome=$('kNome').value.trim();if(!nome){C.toast('Informe o nome do cliente');$('kNome').focus();return}
    const ini=isDate($('kIni').value)?$('kIni').value:today();
    const o={...c,date:isDate($('kData').value)?$('kData').value:today(),status:$('kSt').value,
      cliente:{nome,tipo:$('kTipo').value,doc:$('kDoc').value.trim(),endereco:$('kEnd').value.trim(),rep:$('kTipo').value==='PF'?'':$('kRep').value.trim(),email:$('kEmail').value.trim(),tel:$('kTel').value.trim()},
      servicos:sv.map((s,i)=>({k:s.k,t:s.t,d:$('gen').querySelector('[data-svd="'+i+'"]').value.trim(),on:$('gen').querySelector('[data-sv="'+i+'"]').checked})),
      extras:$('kExtras').value.trim(),valor:num($('kValor').value),implantacao:num($('kImpl').value),
      dia:Math.min(31,Math.max(1,parseInt($('kDia').value,10)||10)),forma:$('kForma').value,inicio:ini,
      meses:Math.min(60,Math.max(1,parseInt($('kMeses').value,10)||12)),aviso:Math.min(180,Math.max(0,parseInt($('kAviso').value,10)||0)),
      multa:$('kMulta').value,reajuste:$('kReaj').value,aprov:Math.min(15,Math.max(1,parseInt($('kAprov').value,10)||2)),obs:$('kObs').value.trim(),agenda:$('kAg').checked};
    let note='';
    if(ex&&ex.sigs&&Object.keys(ex.sigs).length){const before=docHTML(ex,cfg(),true),after=docHTML(o,cfg(),true);if(before!==after){o.sigs={};o.hash='';o.signedAt=null;if(o.status==='Assinado')o.status='Enviado';note=' · assinaturas removidas porque o texto mudou'}}
    save(o);C.hide('ovGen');C.toast((ex?'Contrato atualizado':'Contrato '+o.numero+' criado')+note);openView(o.id);
  };
  if(ex)$('kDel').onclick=()=>C.confirmDel('o contrato '+c.numero,()=>{const evs=c.evs||[];for(const i of evs)if(C.S.agenda.get(i))C.S.agenda.del(i);ST.del(c.id);schedulePC();C.hide('ovGen');C.toast('Contrato excluído. No PC, o arquivo vai para a pasta _excluidos.')});
}

/* ---------- visualizar, baixar, imprimir ---------- */
let viewId=null;
function openView(id){
  const c=ST.get(id);if(!c)return;viewId=id;const g=cfg();
  C.modal({wide:true,focus:false,title:'Contrato '+c.numero,sub:((c.cliente||{}).nome||'')+' · '+money(+c.valor||0)+' por mês',
    body:'<div class="ct-paper">'+docHTML(c,g)+'</div>',
    foot:'<select class="inp" id="vSt" style="width:auto;margin-right:auto" aria-label="Status">'+opt(STATUS.map(s=>s[0]),c.status)+'</select>'+
      '<button class="btn primary" id="vSign">'+ic('sign')+(c.sigs&&c.sigs.agencia&&c.sigs.cliente?'Assinaturas':'Assinar')+'</button><button class="btn" id="vDup">'+ic('copy')+'Duplicar</button><button class="btn" id="vEdit">'+ic('edit')+'Editar</button>'+
      '<button class="btn" id="vPrint">'+ic('print')+'Imprimir / PDF</button><button class="btn" id="vDl">'+ic('dl')+'Baixar</button>'});
  $('vSign').onclick=()=>openSign(id);
  $('vSt').onchange=e=>{const o=C.clean(ST.get(id));o.status=e.target.value;save(o);C.toast('Status: '+o.status)};
  $('vEdit').onclick=()=>openEdit(id);
  $('vDup').onclick=()=>openEdit(null,ST.get(id));
  $('vDl').onclick=()=>download(ST.get(id));
  $('vPrint').onclick=()=>printDoc(ST.get(id));
}
let dlApi=null;
async function download(c){
  const html=fileHTML(c,cfg());
  try{
    if(!dlApi&&window.claude&&window.claude.use)dlApi=await window.claude.use('downloads');
    if(dlApi){const r=await dlApi.save({filename:fileName(c),data:new Blob([html],{type:'text/html'})});if(r&&r.status==='saved')C.toast('Arquivo salvo. Abra no navegador e use Imprimir para gerar o PDF.');return}
  }catch(e){if(e&&e.code==='declined')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([html],{type:'text/html'}));a.download=fileName(c);document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);
}
async function printDoc(c){
  let box=$('ctPrint');if(!box){box=document.createElement('div');box.id='ctPrint';document.body.appendChild(box)}
  box.innerHTML=docHTML(c,cfg());document.body.classList.add('ct-printing');
  const done=()=>document.body.classList.remove('ct-printing');
  try{
    if(PC.desk&&PC.desk.window&&PC.desk.fs){await PC.desk.window.print();done();return}
    window.print();setTimeout(done,500);
  }catch(e){done();C.toast('A impressão não abriu aqui. Use Baixar e imprima o arquivo pelo navegador.')}
}

/* ---------- assinatura dentro da Central ---------- */
const ROLES=[['agencia','CONTRATADA'],['cliente','CONTRATANTE'],['test1','Testemunha 1 (opcional)'],['test2','Testemunha 2 (opcional)']];
function openSign(id){
  const c=ST.get(id);if(!c)return;const g=cfg();const k=c.cliente||{};const S=c.sigs||{};
  const defName={agencia:g.rep||g.razao,cliente:k.tipo==='PF'?k.nome:(k.rep||k.nome),test1:'',test2:''};
  const defDoc={agencia:'',cliente:k.tipo==='PF'?k.doc:'',test1:'',test2:''};
  const box=([r,l])=>{const x=S[r];
    if(x&&x.at)return '<div class="sg done"><div class="sg-h"><b>'+l+'</b><span class="pill" style="--c:#8fd19e"><i></i>Assinado</span></div>'+(C.isSig(x.img)?'<img src="'+x.img+'" alt="">':'')+'<small>'+esc(x.nome)+(x.doc?' · '+esc(x.doc):'')+' · '+esc(C.stamp(x.at))+'</small><button class="linkbtn danger" data-unsign="'+r+'">Refazer esta assinatura</button></div>';
    return '<div class="sg"><div class="sg-h"><b>'+l+'</b></div><div class="row2"><label class="f">Nome completo<input class="inp" data-sn="'+r+'" value="'+esc(defName[r]||'')+'"></label><label class="f">CPF<input class="inp" data-sd="'+r+'" inputmode="numeric" value="'+esc(defDoc[r]||'')+'"></label></div>'+
      '<div class="sg-pad"><canvas data-sc="'+r+'"></canvas><span>Assine aqui com o dedo, a caneta ou o mouse</span></div>'+
      '<label class="check"><input type="checkbox" data-sk="'+r+'"> Li o contrato e concordo com todas as cláusulas</label>'+
      '<div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" data-sclr="'+r+'">Limpar</button><button class="btn primary" data-sok="'+r+'">'+ic('sign')+'Assinar como '+l.replace(' (opcional)','')+'</button></div></div>'};
  const el=C.modal({wide:true,focus:false,title:'Assinar contrato '+c.numero,sub:'As partes assinam aqui na tela: passe o celular ou o tablet para o cliente assinar.',
    body:'<details class="sg-doc"><summary>Ler o contrato antes de assinar</summary><div class="ct-paper">'+docHTML(c,g,true)+'</div></details>'+ROLES.map(box).join('')+
      '<p class="note">Cada assinatura guarda nome, CPF, data e hora e um código do texto do contrato. Se o contrato for editado depois, as assinaturas são removidas e precisam ser feitas de novo.</p>',
    foot:'<button class="btn" id="sgBack">Voltar ao contrato</button>'});
  const pads={};for(const cv of el.querySelectorAll('[data-sc]'))pads[cv.dataset.sc]=C.sigPad(cv);
  $('sgBack').onclick=()=>openView(id);
  el.querySelector('.sh-b').onclick=async e=>{
    const cl=e.target.closest('[data-sclr]');if(cl){pads[cl.dataset.sclr].clear();return}
    const un=e.target.closest('[data-unsign]');if(un){const o=C.clean(ST.get(id));const r=un.dataset.unsign;if(o.sigs)delete o.sigs[r];if(o.status==='Assinado'&&!(o.sigs&&o.sigs.agencia&&o.sigs.cliente))o.status='Enviado';save(o);openSign(id);return}
    const ok=e.target.closest('[data-sok]');if(!ok)return;const r=ok.dataset.sok;
    const nome=el.querySelector('[data-sn="'+r+'"]').value.trim(),doc=el.querySelector('[data-sd="'+r+'"]').value.trim();
    if(!nome){C.toast('Informe o nome de quem assina');return}
    if(pads[r].isEmpty()){C.toast('Faça a assinatura no quadro');return}
    if(!el.querySelector('[data-sk="'+r+'"]').checked){C.toast('Marque que leu e concorda com o contrato');return}
    ok.disabled=true;
    const o=C.clean(ST.get(id));o.sigs=o.sigs||{};
    const h=await docHash(o,g);if(!o.hash||Object.keys(o.sigs).length===0)o.hash=h;
    o.sigs[r]={nome,doc,img:pads[r].data(),at:Date.now(),disp:String(navigator.userAgent||'').slice(0,120)};
    let msg='Assinatura registrada';
    if(o.sigs.agencia&&o.sigs.cliente){o.status='Assinado';o.signedAt=Date.now();msg='Contrato assinado pelas duas partes ✓'}
    else if(o.status==='Rascunho')o.status='Enviado';
    save(o);C.toast(msg);openSign(id);
  };
}

/* ---------- dados da agência ---------- */
function openCfg(){
  const g=cfg();let logo=g.logo||'';
  C.modal({title:'Dados da agência',sub:'Aparecem como CONTRATADA em todos os contratos.',body:
    '<div class="ct-logo"><img id="gLogoImg" src="'+esc(logoOf({logo}))+'" alt="Logotipo"><div style="display:grid;gap:8px"><b>Logotipo</b><div style="display:flex;gap:8px;flex-wrap:wrap"><label class="btn">Trocar imagem<input type="file" id="gLogo" accept="image/png,image/jpeg,image/svg+xml,image/webp" hidden></label><button class="btn" id="gLogoReset" type="button">Usar o padrão</button></div></div></div>'+
    '<div class="row2"><label class="f">Razão social<input class="inp" id="gRazao" value="'+esc(g.razao)+'"></label><label class="f">CNPJ<input class="inp" id="gCnpj" inputmode="numeric" value="'+esc(g.cnpj)+'"></label></div>'+
    '<label class="f">Endereço da sede<input class="inp" id="gEnd" value="'+esc(g.endereco)+'"></label>'+
    '<div class="row2"><label class="f">Cidade do foro<input class="inp" id="gCid" value="'+esc(g.cidade)+'" placeholder="ex.: Gramado/RS"></label><label class="f">Representante<input class="inp" id="gRep" value="'+esc(g.rep)+'"></label></div>'+
    '<div class="row2"><label class="f">E-mail<input class="inp" id="gEmail" type="email" value="'+esc(g.email)+'"></label><label class="f">Telefone<input class="inp" id="gTel" value="'+esc(g.tel)+'"></label></div>'+
    '<label class="f">Pasta no PC <span class="note" style="font-weight:500">(onde a Central instalada guarda as cópias)</span><input class="inp" id="gPasta" value="'+esc(g.pasta)+'"></label>',
    foot:'<button class="btn" data-close>Cancelar</button><button class="btn primary" id="gSave">Salvar</button>'});
  $('gLogo').onchange=async e=>{const f=e.target.files[0];if(!f)return;
    try{if(f.size<150000&&/png|svg|webp/.test(f.type))logo=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(f)});
      else logo=await C.readImage(f,400);$('gLogoImg').src=logo}catch(err){C.toast('Não consegui ler essa imagem')}};
  $('gLogoReset').onclick=()=>{logo='';$('gLogoImg').src=LOGO_DEFAULT};
  $('gSave').onclick=()=>{CFG.set({razao:$('gRazao').value.trim(),cnpj:$('gCnpj').value.trim(),endereco:$('gEnd').value.trim(),cidade:$('gCid').value.trim(),rep:$('gRep').value.trim(),email:$('gEmail').value.trim(),tel:$('gTel').value.trim(),pasta:$('gPasta').value.trim()||DEF_CFG.pasta,logo});
    C.hide('ovGen');C.toast('Dados da agência salvos');PC.dir='';schedulePC()};
}

/* ---------- ligação com o PC (Central instalada como app no Claude) ---------- */
const PC={desk:null,mode:'checking',busy:false,last:LS0('fpc.ct.last',0),err:'',dir:'',count:0};
function LS0(k,d){return C.LS.get(k,d)}
async function initPC(){
  try{if(window.claude&&window.claude.use)PC.desk=await window.claude.use('desktop')}catch(e){PC.desk=null}
  await refreshMode();
  if(PC.mode==='linked')schedulePC(800);
}
async function refreshMode(){
  const d=PC.desk;
  if(d&&d.fs){let st='unavailable';try{st=await d.permissions.state('full-access')}catch(e){}
    PC.mode=st==='granted'?'linked':st==='prompt'?'ask':st==='denied'?'denied':'blocked'}
  else{let st='unavailable';try{st=d&&d.install?await d.install.state():'unavailable'}catch(e){}
    PC.mode=st==='available'?'install':st==='installed'?'installed':'web'}
  renderLink();
}
function renderLink(){
  const el=$('ctLink');if(!el)return;const g=cfg();
  const cloud='<span class="sync" data-sync data-s="'+esc(C.sync)+'"><i></i>Nuvem:&nbsp;<span class="stxt">'+esc(C.syncText())+'</span></span>';
  let pc='',btn='';
  const when=PC.last?new Date(PC.last).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
  if(PC.mode==='linked'){pc='<span class="sync" data-s="'+(PC.err?'error':PC.busy?'connecting':'cloud')+'"><i></i>PC: '+(PC.err?esc(PC.err):PC.busy?'sincronizando…':'ligado'+(when?' · última cópia '+esc(when):''))+'</span>';
    btn='<button class="btn" data-act="pc-sync">'+ic('refresh')+'Sincronizar agora</button><button class="btn" data-act="pc-open">'+ic('folder')+'Abrir pasta</button>'}
  else if(PC.mode==='ask'){pc='<span class="sync"><i></i>PC: ainda não ligado</span>';btn='<button class="btn primary" data-act="pc-link">'+ic('folder')+'Ligar à pasta do PC</button>'}
  else if(PC.mode==='denied'){pc='<span class="sync" data-s="error"><i></i>PC: acesso negado</span>';btn='<button class="btn" data-act="pc-manage">Permitir acesso</button>'}
  else if(PC.mode==='install'){pc='<span class="sync"><i></i>PC: disponível na Central instalada</span>';btn='<button class="btn" data-act="pc-install">Instalar como app</button>'}
  else if(PC.mode==='installed'){pc='<span class="sync"><i></i>PC: abra a Central pelo app instalado para copiar para a pasta</span>'}
  else if(PC.mode==='blocked'){pc='<span class="sync" data-s="error"><i></i>PC: o acesso a arquivos não está liberado nesta conta</span>'}
  else if(PC.mode==='web'){pc='<span class="sync"><i></i>PC: liga quando a Central estiver instalada como app no Claude para computador</span>'}
  el.innerHTML='<div class="ct-lk"><div class="ct-lkt"><b>Onde os contratos ficam</b><small>Nuvem da Central (todos os aparelhos) e a pasta <code>'+esc(g.pasta)+'</code> no PC, que o servidor local também lê.</small><div class="ct-lks">'+cloud+pc+'</div></div><div class="ct-lkb">'+btn+'</div></div>';
}
async function installApp(){try{const r=await PC.desk.install.request();if(r==='installed')C.toast('Instalando. Depois abra a Central pelo app e clique em Ligar à pasta do PC.')}catch(e){C.toast('Não deu para instalar daqui. Use Instalar como app no menu do artifact.')}}
async function linkPC(){
  try{const r=await PC.desk.permissions.request(['full-access']);if(r['full-access']!=='granted'){await refreshMode();return}}catch(e){C.toast('Não consegui pedir o acesso agora. Tente de novo.');return}
  await refreshMode();syncPC(true);
}
async function absDir(){
  if(PC.dir)return PC.dir;let p=cfg().pasta||DEF_CFG.pasta;
  if(p.startsWith('~')){const h=await PC.desk.os.homedir();p=h.replace(/[\\/]+$/,'')+p.slice(1)}
  return PC.dir=p.replace(/\\/g,'/').replace(/\/+$/,'');
}
const winPath=p=>/^[a-z]:\//i.test(p)?p.replace(/\//g,'\\'):p;
async function openFolder(){try{const d=await absDir();await PC.desk.fs.mkdir(d,{recursive:true});await PC.desk.shell.openPath(winPath(d))}catch(e){C.toast('Não consegui abrir a pasta: '+e.message)}}
let pcT=null;
function schedulePC(ms){if(PC.mode!=='linked')return;clearTimeout(pcT);pcT=setTimeout(()=>syncPC(false),ms||1500)}
/* Nuvem é a fonte da verdade. Contratos criados no servidor local (origem "local",
   sincronizado:false) sobem para a nuvem; o resto é espelhado da nuvem para a pasta. */
async function syncPC(manual){
  if(PC.mode!=='linked'||!PC.desk||!PC.desk.fs)return;
  if(PC.busy){schedulePC(2000);return}
  if(!ST.live){if(manual)C.toast('Esperando a nuvem conectar para copiar com segurança.');schedulePC(5000);return}
  PC.busy=true;PC.err='';renderLink();
  const fs=PC.desk.fs;
  try{
    const dir=await absDir();await fs.mkdir(dir,{recursive:true});
    const idx=dir+'/contratos.json';let local=[];
    try{const j=JSON.parse(await fs.readFile(idx,'utf8'));local=Array.isArray(j)?j:Array.isArray(j.contratos)?j.contratos:[]}
    catch(e){if(!/^ENOENT/.test(e.message||''))throw new Error('não consegui ler contratos.json ('+(e.message||e)+')')}
    let subiram=0;
    for(const l of local){if(!l||!l.id||l.sincronizado!==false||ST.get(l.id))continue;
      const o={...blankContract(),...l,id:l.id};delete o.sincronizado;delete o.origem;delete o.arquivo;
      if(!o.numero||ST.all().some(x=>x.numero===o.numero&&x.id!==o.id))o.numero=nextNumero();
      ST.put(o);subiram++}
    const g=cfg();const prev=new Map(local.filter(l=>l&&l.id).map(l=>[l.id,l]));const out=[];
    for(const c of ST.all()){
      const pasta=safe((c.cliente||{}).nome||'Sem cliente'),rel=pasta+'/'+fileName(c),p=dir+'/'+rel;const old=prev.get(c.id);
      await fs.mkdir(dir+'/'+pasta,{recursive:true});
      if(old&&old.arquivo&&old.arquivo!==rel&&await fs.exists(dir+'/'+old.arquivo).catch(()=>false)){try{await fs.rename(dir+'/'+old.arquivo,p)}catch(e){}}
      if(!old||old.updated!==c.updated||old.arquivo!==rel||!(await fs.exists(p)))await fs.writeFile(p,fileHTML(c,g),'utf8');
      const{evs,...rest}=c;out.push({...rest,arquivo:rel,sincronizado:true});
    }
    const cloudIds=new Set(ST.all().map(c=>c.id));
    for(const l of local){if(!l||!l.id||cloudIds.has(l.id)||l.sincronizado===false||!l.arquivo)continue;
      const from=dir+'/'+l.arquivo;if(!(await fs.exists(from).catch(()=>false)))continue;
      await fs.mkdir(dir+'/_excluidos',{recursive:true});
      try{await fs.rename(from,dir+'/_excluidos/'+l.arquivo.split('/').pop())}catch(e){}}
    /* rascunhos que o servidor local gravou enquanto copiávamos: preserva para a próxima rodada */
    try{const j=JSON.parse(await fs.readFile(idx,'utf8'));const now=Array.isArray(j)?j:j.contratos||[];
      for(const l of now)if(l&&l.id&&l.sincronizado===false&&!ST.get(l.id))out.push(l)}catch(e){}
    await fs.writeFile(idx,JSON.stringify({atualizado:new Date().toISOString(),agencia:{razao:g.razao,cnpj:g.cnpj,cidade:g.cidade},contratos:out},null,2),'utf8');
    PC.last=Date.now();C.LS.set('fpc.ct.last',PC.last);PC.count=out.length;
    if(manual||subiram)C.toast(subiram?subiram+' contrato(s) do servidor local foram para a nuvem':'Pasta do PC atualizada · '+out.length+' contrato(s)');
  }catch(e){PC.err='erro ao copiar ('+String(e.message||e).slice(0,80)+')';if(/^EPERM/.test(e.message||''))await refreshMode()}
  finally{PC.busy=false;renderLink()}
}

/* estilos da área */
const st=document.createElement('style');
st.textContent=CT_CSS+`
.ct-link{padding:14px 16px;margin-bottom:16px}
.ct-lk{display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.ct-lkt{display:grid;gap:4px}.ct-lkt small{color:var(--muted);font-size:13px}.ct-lkt code{font-size:12px;background:var(--raised);padding:1px 6px;border-radius:5px}
.ct-lks{display:flex;gap:16px;flex-wrap:wrap;margin-top:4px}
.ct-lkb{display:flex;gap:8px;flex-wrap:wrap}
.ct-paper{background:#2a2520;border-radius:12px;padding:18px;margin:-4px -6px}
.ct-sv{display:grid;gap:6px;border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:#171512}
.ct-svr textarea{min-height:52px;margin:0 0 6px 30px;width:calc(100% - 30px)}
.ct-logo{display:flex;gap:14px;align-items:center}
.sg{border:1px solid var(--border);border-radius:14px;padding:14px;display:grid;gap:10px;background:#171512}
.sg.done{border-color:#2f4a36}.sg-h{display:flex;justify-content:space-between;align-items:center;gap:8px}
.sg.done img{background:#fff;border-radius:8px;max-height:90px;width:auto;max-width:280px;padding:4px}
.sg.done small{color:var(--muted)}
.sg-pad{position:relative;background:#fff;border-radius:10px;height:170px}
.sg-pad canvas{position:absolute;inset:0;width:100%;height:100%;border-radius:10px;cursor:crosshair}
.sg-pad span{position:absolute;left:14px;right:14px;bottom:30px;border-top:1px solid #b9b2bd;color:#9a93a0;font-size:12px;padding-top:4px;pointer-events:none;text-align:center}
.sg-doc summary{cursor:pointer;font-weight:600;color:var(--accent);padding:4px 0}
.sg-doc .ct-paper{margin-top:10px;max-height:50dvh;overflow:auto}
.ct-logo img{width:72px;height:72px;border-radius:12px;object-fit:contain;background:#fff;flex:none}
#ctPrint{display:none}
@media print{
  html,body.ct-printing{height:auto!important;overflow:visible!important;background:#fff!important}
  body.ct-printing>*:not(#ctPrint){display:none!important}
  body.ct-printing #ctPrint{display:block!important}
  @page{margin:18mm}
}
@media (max-width:820px){.ct-paper{padding:8px;margin:0 -8px}.ct-svr textarea{margin-left:0;width:100%}}`;
document.head.appendChild(st);

C.on('data',keys=>{
  const el=$('n-contratos');if(el){const n=C.contratosAtivos();el.textContent=n?String(n):''}
  if(keys.includes('contratos')||keys.includes('contratosCfg')){schedulePC();if(C.top()==='ovGen'&&viewId&&$('vDl')&&keys.includes('contratos')){/* visualização aberta: mantém */}}
  if(C.cur==='contratos')renderLink();
});
initPC();
})();
