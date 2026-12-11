/* Central FP · Propostas comerciais com teu logotipo (ligadas à Captação) */
(function(){
const {$,esc,ic,today}=C;
const PR=C.S.propostas=new C.Store('propostas',{valid:x=>!!(x&&x.numero)});
const STATUS=[['Rascunho','#9a928b'],['Enviada','#8db8ee'],['Aprovada','#8fd19e'],['Recusada','#e89aa6']];
const SC=Object.fromEntries(STATUS);
const TIPOS=[['mensal','Mensal'],['unico','Valor único']];
const V={f:'abertas',q:''};let root=null;
const n2=v=>C.num(v)||0;
const itTot=it=>n2(it.q||1)*n2(it.v);
function totals(p){const t={mensal:0,unico:0};for(const it of p.itens||[])t[it.tipo==='unico'?'unico':'mensal']+=itTot(it);
  const d=n2(p.desconto);const dm=Math.min(d,t.mensal);t.mensalLiq=t.mensal-dm;t.unicoLiq=t.unico-Math.min(d-dm,t.unico);return t}
const resumo=p=>{const t=totals(p);return[t.mensalLiq?C.money(t.mensalLiq)+'/mês':'',t.unicoLiq?C.money(t.unicoLiq)+(t.mensalLiq?' + ':'')+(t.mensalLiq?'único':''):''].filter(Boolean).join(' ')||C.money(0)};
const vencida=p=>p.status==='Enviada'&&C.isDate(p.validade)&&p.validade<today();
function nextNumero(){const y=new Date().getFullYear();let m=0;for(const p of PR.all()){const r=String(p.numero).match(/^PR-(\d{4})-(\d+)$/);if(r&&+r[1]===y)m=Math.max(m,+r[2])}return'PR-'+y+'-'+String(m+1).padStart(3,'0')}
const DEF_INTRO='Obrigado pela oportunidade! Preparamos esta proposta com as soluções de comunicação e marketing que vão ajudar a sua marca a crescer, com estratégia, conteúdo e acompanhamento próximo.';

function mount(v){
  root=v;
  v.innerHTML='<div class="page"><div class="ph"><div><h1>Propostas<em>.</em></h1><p>Monte propostas com teu logotipo, envie e acompanhe a resposta de cada cliente.</p></div><div class="acts"><button class="btn primary big" data-act="new">'+ic('plus')+'Nova proposta</button></div></div>'+
    '<div class="stats" id="prStats"></div>'+
    '<div class="tools"><span class="seg" role="tablist"><button role="tab" data-f="abertas">Em aberto</button><button role="tab" data-f="Aprovada">Aprovadas</button><button role="tab" data-f="Recusada">Recusadas</button><button role="tab" data-f="all">Todas</button></span>'+
    '<label class="search">'+ic('search')+'<input class="inp" id="prQ" type="search" placeholder="Buscar cliente ou serviço…" autocomplete="off"></label></div><div id="prBody"></div></div>'+
    '<button class="fab" data-act="new" aria-label="Nova proposta">'+ic('plus')+'</button>';
  $('prQ').value=V.q;$('prQ').oninput=()=>{V.q=$('prQ').value;render()};
  v.onclick=e=>{const f=e.target.closest('[data-f]');if(f){V.f=f.dataset.f;render();return}
    const a=e.target.closest('[data-act]');if(a&&a.dataset.act==='new'){openEdit(null);return}
    const r=e.target.closest('[data-pr]');if(r)openView(r.dataset.pr)};
  render();
}
function render(){
  if(C.cur!=='propostas'||!root)return;
  for(const b of root.querySelectorAll('[data-f]'))b.setAttribute('aria-selected',String(b.dataset.f===V.f));
  const all=PR.all();const ab=all.filter(p=>p.status==='Rascunho'||p.status==='Enviada');const q=C.norm(V.q);
  const ano=String(new Date().getFullYear());const resp=all.filter(p=>(p.status==='Aprovada'||p.status==='Recusada')&&String(p.data||'').startsWith(ano));
  const aprov=all.filter(p=>p.status==='Aprovada'&&String(p.respondida||p.data||'').slice(0,7)===today().slice(0,7));
  const sumM=l=>l.reduce((s,p)=>s+totals(p).mensalLiq,0);
  $('prStats').innerHTML='<div class="card stat"><small>Em aberto</small><b>'+ab.length+'</b><span>'+ab.filter(p=>p.status==='Enviada').length+' enviadas aguardando resposta</span></div>'+
    '<div class="card stat"><small>Valor em aberto</small><b>'+C.money(sumM(ab))+'</b><span>por mês, se todas fecharem</span></div>'+
    '<div class="card stat"><small>Aprovadas no mês</small><b class="pos">'+aprov.length+'</b><span>'+C.money(sumM(aprov))+'/mês</span></div>'+
    '<div class="card stat"><small>Taxa de aprovação</small><b>'+(resp.length?Math.round(resp.filter(p=>p.status==='Aprovada').length/resp.length*100):0)+'%</b><span>'+resp.length+' respondidas em '+ano+'</span></div>';
  const inF=p=>V.f==='all'||(V.f==='abertas'?(p.status==='Rascunho'||p.status==='Enviada'):p.status===V.f);
  const list=all.filter(p=>inF(p)&&(!q||C.norm([p.numero,p.cliente,p.titulo,(p.itens||[]).map(i=>i.d).join(' ')].join(' ')).includes(q))).sort((a,b)=>String(b.data||'').localeCompare(String(a.data||''))||String(b.numero).localeCompare(String(a.numero)));
  $('prBody').innerHTML=list.length?'<div class="tbl-wrap"><table class="stack"><thead><tr><th>Nº</th><th>Cliente</th><th>Proposta</th><th>Valor</th><th>Validade</th><th>Situação</th></tr></thead><tbody>'+list.map(p=>
    '<tr data-pr="'+esc(p.id)+'" style="cursor:pointer"><td class="nowrap">'+esc(p.numero)+'</td><td class="strong">'+esc(p.cliente||'—')+'</td><td>'+esc(p.titulo||'Proposta comercial')+'</td><td class="nowrap">'+esc(resumo(p))+'</td>'+
    '<td class="nowrap'+(vencida(p)?' late':'')+'">'+(C.isDate(p.validade)?esc(C.brDate(p.validade)):'—')+'</td><td><span class="pill" style="--c:'+SC[p.status]+'"><i></i>'+esc(p.status)+(vencida(p)?' · vencida':'')+'</span></td></tr>').join('')+'</tbody></table></div>'
    :'<div class="card empty"><h3>'+(all.length?'Nada neste filtro':'Nenhuma proposta ainda')+'</h3><span>'+(all.length?'Escolha outro filtro acima.':'Crie a primeira proposta ou gere uma a partir de um lead na Captação.')+'</span><button class="btn primary" data-act="new">'+ic('plus')+'Nova proposta</button></div>';
}

/* ---------- documento ---------- */
function docHTML(p){
  const X=C.CTX;const g=X?X.cfg():{razao:'FP Head Comunica',rep:'Felipe Pottratz'};const t=totals(p);
  const contato=[g.tel,g.email].filter(Boolean).map(esc).join(' · ');
  const rows=(p.itens||[]).map(it=>'<tr><td><b>'+esc(it.d||'')+'</b>'+(it.det?'<div class="pr-det">'+esc(it.det).replace(/\n/g,'<br>')+'</div>':'')+'</td><td class="c">'+esc(String(n2(it.q||1)).replace('.',','))+'</td><td class="r">'+C.money(n2(it.v))+'</td><td class="c">'+(it.tipo==='unico'?'Único':'Mensal')+'</td><td class="r">'+C.money(itTot(it))+'</td></tr>').join('');
  const tl=(l,v,b)=>'<tr'+(b?' class="tt"':'')+'><td>'+l+'</td><td class="r">'+v+'</td></tr>';
  return '<div class="prdoc"><div class="pr-h">'+(X?'<img src="'+esc(X.logoOf(g))+'" alt="">':'')+'<div class="pr-ag"><b>'+esc(g.razao||'FP Head Comunica')+'</b>'+(contato?'<br>'+contato:'')+(g.cidade?'<br>'+esc(g.cidade):'')+'</div></div>'+
    '<div class="pr-tit"><small>Proposta comercial · '+esc(p.numero)+'</small><h1>'+esc(p.titulo||'Proposta de serviços de marketing')+'</h1></div>'+
    '<div class="pr-meta"><div><small>Para</small><b>'+esc(p.cliente||'')+'</b>'+(p.contato?'<span>A/C '+esc(p.contato)+'</span>':'')+'</div><div><small>Data</small><b>'+esc(C.brDate(p.data)||'')+'</b></div><div><small>Válida até</small><b>'+esc(C.brDate(p.validade)||'—')+'</b></div></div>'+
    (p.intro?'<p class="pr-intro">'+esc(p.intro).replace(/\n/g,'<br>')+'</p>':'')+
    '<h2>Serviços</h2><table class="pr-it"><thead><tr><th>Serviço</th><th class="c">Qtd.</th><th class="r">Valor</th><th class="c">Cobrança</th><th class="r">Total</th></tr></thead><tbody>'+rows+'</tbody></table>'+
    '<table class="pr-tot">'+(t.mensal?tl('Total mensal',C.money(t.mensal)):'')+(t.unico?tl('Total valor único',C.money(t.unico)):'')+(n2(p.desconto)?tl('Desconto','− '+C.money(n2(p.desconto))):'')+
      (t.mensal?tl('Investimento mensal',C.money(t.mensalLiq),1):'')+(t.unico?tl('Investimento único',C.money(t.unicoLiq),1):'')+'</table>'+
    ((p.pagamento||p.prazo)?'<h2>Condições</h2><dl class="pr-cond">'+(p.pagamento?'<dt>Pagamento</dt><dd>'+esc(p.pagamento)+'</dd>':'')+(p.prazo?'<dt>Prazo e início</dt><dd>'+esc(p.prazo)+'</dd>':'')+(p.contratoMin?'<dt>Período mínimo</dt><dd>'+esc(p.contratoMin)+'</dd>':'')+'</dl>':'')+
    (p.obs?'<h2>Observações</h2><p>'+esc(p.obs).replace(/\n/g,'<br>')+'</p>':'')+
    '<div class="pr-sig"><div><b>'+esc(g.rep||'Felipe Pottratz')+'</b>'+esc(g.razao||'FP Head Comunica')+'</div><div><b>De acordo</b>'+esc(p.cliente||'Cliente')+'</div></div></div>';
}
const PR_CSS=`.prdoc{background:#fff;color:#1d1a20;font:10.5pt/1.55 Arial,Helvetica,sans-serif;max-width:780px;margin:0 auto;padding:44px 52px;border-radius:8px}
.prdoc .pr-h{display:flex;align-items:center;gap:16px;border-bottom:3px solid #2e0f2f;padding-bottom:14px}.prdoc .pr-h img{width:64px;height:64px;object-fit:contain;border-radius:8px}
.prdoc .pr-ag{font-size:9pt;color:#5b5460}.prdoc .pr-ag b{font-size:12pt;color:#2e0f2f}
.prdoc .pr-tit{margin:26px 0 14px}.prdoc .pr-tit small{color:#f6871f;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-size:8.5pt}.prdoc h1{margin:4px 0 0;font-size:20pt;line-height:1.2;color:#2e0f2f}
.prdoc .pr-meta{display:grid;grid-template-columns:2fr 1fr 1fr;gap:12px;background:#f5f1f6;border-radius:8px;padding:12px 14px;margin-bottom:16px}.prdoc .pr-meta small{display:block;font-size:8pt;color:#7a7180;text-transform:uppercase;letter-spacing:.05em}.prdoc .pr-meta b{display:block;color:#2e0f2f}.prdoc .pr-meta span{font-size:9pt;color:#5b5460}
.prdoc h2{font-size:12pt;color:#2e0f2f;margin:22px 0 8px;border-bottom:1px solid #e3dde6;padding-bottom:4px}
.prdoc table{width:100%;border-collapse:collapse;background:transparent}.prdoc th,.prdoc td{background:transparent!important;color:inherit;position:static;font-family:inherit}.prdoc tr{background:transparent!important}.prdoc .pr-it th{font-size:8.5pt;text-transform:uppercase;letter-spacing:.04em;color:#7a7180;text-align:left;border-bottom:1px solid #d9d3dc;padding:6px}
.prdoc .pr-it td{padding:8px 6px;border-bottom:1px solid #eee8f0;vertical-align:top}.prdoc .c{text-align:center}.prdoc .r{text-align:right;white-space:nowrap}.prdoc .pr-det{font-size:9pt;color:#5b5460;margin-top:2px}
.prdoc .pr-tot{width:auto;margin:10px 0 0 auto;min-width:300px}.prdoc .pr-tot td{padding:4px 6px}.prdoc .pr-tot .tt td{font-weight:700;color:#2e0f2f;font-size:12pt;border-top:2px solid #2e0f2f}
.prdoc .pr-cond{display:grid;grid-template-columns:140px 1fr;gap:4px 12px;margin:0}.prdoc dt{font-weight:700;color:#2e0f2f}.prdoc dd{margin:0}
.prdoc .pr-sig{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:64px;break-inside:avoid}.prdoc .pr-sig div{border-top:1px solid #2e0f2f;padding-top:6px;font-size:9pt;color:#5b5460;text-align:center}.prdoc .pr-sig b{display:block;color:#1d1a20;font-size:10pt}
@media (max-width:700px){.prdoc{padding:22px 18px}.prdoc .pr-meta{grid-template-columns:1fr 1fr}.prdoc .pr-meta div:first-child{grid-column:1/-1}.prdoc .pr-tot{min-width:0;width:100%}}
@media print{.prdoc{padding:0;max-width:none;border-radius:0}}`;
const fileName=p=>(C.CTX?C.CTX.safe:(s=>s))('Proposta '+p.numero+' - '+(p.cliente||'cliente'))+'.html';
const fileHTML=p=>'<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Proposta '+esc(p.numero)+' – '+esc(p.cliente||'')+'</title><style>body{margin:0;background:#ece8ef;padding:28px 12px}'+PR_CSS+'@media print{body{background:#fff;padding:0}}@page{margin:16mm}</style></head><body>'+docHTML(p)+'</body></html>';
function waText(p){const t=totals(p);const L=['*Proposta '+p.numero+' – '+(p.titulo||'Serviços de marketing')+'*','Para: '+(p.cliente||''),''];
  for(const it of p.itens||[])L.push('• '+it.d+(n2(it.q||1)!==1?' ('+String(n2(it.q)).replace('.',',')+'x)':'')+' – '+C.money(itTot(it))+(it.tipo==='unico'?' (único)':'/mês'));
  L.push('');if(n2(p.desconto))L.push('Desconto: '+C.money(n2(p.desconto)));if(t.mensal)L.push('*Investimento mensal: '+C.money(t.mensalLiq)+'*');if(t.unico)L.push('*Investimento único: '+C.money(t.unicoLiq)+'*');
  if(p.pagamento)L.push('Pagamento: '+p.pagamento);if(C.isDate(p.validade))L.push('Válida até '+C.brDate(p.validade));
  return L.join('\n')}

/* ---------- ver ---------- */
function openView(id){const p=PR.get(id);if(!p)return;
  const lead=p.leadId&&C.S.leads?C.S.leads.get(p.leadId):null;const wa=C.waLink(p.tel||(lead&&lead.tel));
  const el=C.modal({wide:true,title:p.numero+' · '+(p.cliente||''),sub:'Situação: '+p.status+(vencida(p)?' (validade passou)':'')+(lead?' · lead da Captação':''),body:
    '<div class="pr-stbar">'+STATUS.map(([s,c])=>'<button class="prchip" data-st="'+s+'" aria-pressed="'+(p.status===s)+'" style="--c:'+c+'"><i></i>'+s+'</button>').join('')+'</div><div class="pr-paper">'+docHTML(p)+'</div>',
    foot:'<button class="btn danger" id="pvDel" style="margin-right:auto">Excluir</button><button class="btn" id="pvDup">'+ic('copy')+'Duplicar</button><button class="btn" id="pvEdit">'+ic('edit')+'Editar</button>'+
      '<button class="btn" id="pvWa">'+ic('wa')+'Texto p/ WhatsApp</button><button class="btn" id="pvPrint">'+ic('print')+'Imprimir / PDF</button><button class="btn primary" id="pvDl">'+ic('dl')+'Baixar</button>'});
  el.querySelector('.pr-stbar').onclick=e=>{const b=e.target.closest('[data-st]');if(!b)return;setStatus(id,b.dataset.st);openView(id)};
  $('pvEdit').onclick=()=>openEdit(id);
  $('pvDup').onclick=()=>{const c=C.clean(p);delete c.id;openEdit(null,{...c,numero:'',status:'Rascunho',data:today(),validade:C.add(today(),15),respondida:''})};
  $('pvWa').onclick=()=>{const t=waText(p);C.copy(t);if(wa){const a=document.createElement('a');a.href=wa+'?text='+encodeURIComponent(t);a.target='_blank';a.rel='noopener';document.body.appendChild(a);a.click();a.remove();C.toast('Texto copiado e WhatsApp aberto')}else C.toast('Texto copiado. Cole no WhatsApp do cliente.')};
  $('pvDl').onclick=()=>C.CTX?C.CTX.saveFile(fileName(p),fileHTML(p)):C.toast('Baixar indisponível');
  $('pvPrint').onclick=()=>C.CTX?C.CTX.print(docHTML(p)):window.print();
  $('pvDel').onclick=()=>C.confirmDel('a proposta '+p.numero,()=>{const prev=C.clean(p);PR.del(id);C.hide('ovGen');C.toast('Proposta excluída','Desfazer',()=>PR.put(prev))});
}
function setStatus(id,s){const p=PR.get(id);if(!p||p.status===s)return;const prev=C.clean(p);
  PR.put({...p,status:s,respondida:(s==='Aprovada'||s==='Recusada')?today():'',enviadaEm:s==='Enviada'&&!p.enviadaEm?today():p.enviadaEm||''});
  if(p.leadId&&C.leadSetEtapa){if(s==='Enviada')C.leadSetEtapa(p.leadId,'proposta');else if(s==='Aprovada')C.leadSetEtapa(p.leadId,'ganho')}
  C.toast('Proposta '+p.numero+': '+s+(s==='Aprovada'&&p.leadId?' · lead marcado como Fechado':''),'Desfazer',()=>PR.put(prev))}

/* ---------- editar ---------- */
let IT=[];
function itemRow(it,i){return '<div class="pr-row" data-i="'+i+'"><input class="inp" data-k="d" placeholder="Serviço (ex.: Gestão de redes sociais)" value="'+esc(it.d||'')+'">'+
  '<input class="inp" data-k="q" inputmode="decimal" title="Quantidade" value="'+esc(String(it.q??1).replace('.',','))+'"><input class="inp" data-k="v" inputmode="decimal" placeholder="Valor" value="'+esc(it.v?String(it.v).replace('.',','):'')+'">'+
  '<select class="inp" data-k="tipo">'+TIPOS.map(([k,l])=>'<option value="'+k+'"'+((it.tipo||'mensal')===k?' selected':'')+'>'+l+'</option>').join('')+'</select>'+
  '<button type="button" class="icon sm" data-rmit="'+i+'" aria-label="Tirar item">'+ic('trash')+'</button>'+
  '<textarea class="inp" data-k="det" rows="1" placeholder="Detalhes do que está incluso (opcional)">'+esc(it.det||'')+'</textarea></div>'}
function paintItems(){$('pIt').innerHTML=IT.map(itemRow).join('');paintTot()}
function readItems(){for(const r of document.querySelectorAll('#pIt .pr-row')){const it=IT[+r.dataset.i];for(const el of r.querySelectorAll('[data-k]')){const k=el.dataset.k;it[k]=k==='q'||k==='v'?(C.num(el.value)||(k==='q'?(el.value.trim()?0:1):0)):el.value}}}
function paintTot(){readItems();const t=totals({itens:IT,desconto:C.num($('pDc').value)||0});$('pTot').textContent=[t.mensal?'Mensal '+C.money(t.mensalLiq):'',t.unico?'Único '+C.money(t.unicoLiq):''].filter(Boolean).join(' · ')||'Sem valores ainda'}
function openEdit(id,pre){
  const x=id?PR.get(id):null;const lead=pre&&pre.lead;
  const v=x?C.clean(x):{numero:'',status:'Rascunho',data:today(),validade:C.add(today(),15),intro:DEF_INTRO,pagamento:'Mensalidade via PIX ou boleto, com vencimento todo dia 10.',prazo:'Início em até 7 dias após o aceite.',contratoMin:'',itens:[{d:'',q:1,v:0,tipo:'mensal'}],...(pre&&!lead?pre:{})};
  if(lead){v.cliente=lead.nome;v.contato=lead.contato||'';v.tel=lead.tel||'';v.leadId=lead.id;if(lead.valor&&!(v.itens||[]).some(i=>i.v))v.itens=[{d:lead.segmento?'Gestão de marketing – '+lead.segmento:'Gestão de marketing',q:1,v:lead.valor,tipo:'mensal'}]}
  IT=(v.itens&&v.itens.length?v.itens:[{d:'',q:1,v:0,tipo:'mensal'}]).map(i=>({...i}));
  const leads=C.S.leads?C.S.leads.all().filter(l=>!['ganho','perdido'].includes(l.etapa)).sort((a,b)=>C.byName(a.nome,b.nome)):[];
  C.modal({wide:true,title:x?'Editar '+x.numero:'Nova proposta',sub:lead?'Para o lead '+lead.nome+' da Captação.':'Preencha e a Central monta a proposta com teu logotipo.',body:
    '<div class="row2"><label class="f">Cliente<input class="inp" id="pCl" list="clientList" value="'+esc(v.cliente||'')+'" placeholder="Empresa ou nome"></label><label class="f">A/C (contato)<input class="inp" id="pCo" value="'+esc(v.contato||'')+'"></label></div>'+
    (leads.length&&!lead?'<label class="f">Ligar a um lead da Captação <span class="note" style="font-weight:500">(opcional: move o cartão no funil)</span><select class="inp" id="pLd"><option value="">—</option>'+leads.map(l=>'<option value="'+esc(l.id)+'"'+(l.id===v.leadId?' selected':'')+'>'+esc(l.nome)+'</option>').join('')+'</select></label>':'')+
    '<label class="f">Título<input class="inp" id="pTi" value="'+esc(v.titulo||'')+'" placeholder="Ex.: Gestão de redes sociais e tráfego pago"></label>'+
    '<div class="row3"><label class="f">Data<input class="inp" type="date" id="pDa" value="'+esc(v.data||today())+'"></label><label class="f">Válida até<input class="inp" type="date" id="pVa" value="'+esc(v.validade||'')+'"></label><label class="f">WhatsApp do cliente<input class="inp" id="pTe" inputmode="tel" value="'+esc(v.tel||'')+'"></label></div>'+
    '<label class="f">Apresentação<textarea class="inp" id="pIn" rows="3">'+esc(v.intro||'')+'</textarea></label>'+
    '<div class="f"><span>Serviços <small class="note" style="font-weight:500">(serviço · qtd. · valor · cobrança)</small></span><div id="pIt" class="pr-items"></div><button type="button" class="btn" id="pAdd" style="justify-self:start">'+ic('plus')+'Adicionar serviço</button></div>'+
    '<div class="row2"><label class="f">Desconto (R$)<input class="inp" id="pDc" inputmode="decimal" value="'+esc(v.desconto?String(v.desconto).replace('.',','):'')+'" placeholder="0,00"></label><div class="f"><span>Total</span><b id="pTot" class="pr-totv"></b></div></div>'+
    '<div class="row2"><label class="f">Pagamento<input class="inp" id="pPg" value="'+esc(v.pagamento||'')+'"></label><label class="f">Prazo e início<input class="inp" id="pPz" value="'+esc(v.prazo||'')+'"></label></div>'+
    '<label class="f">Período mínimo <span class="note" style="font-weight:500">(opcional)</span><input class="inp" id="pMi" value="'+esc(v.contratoMin||'')+'" placeholder="Ex.: 6 meses"></label>'+
    '<label class="f">Observações<textarea class="inp" id="pOb" rows="2">'+esc(v.obs||'')+'</textarea></label>',
    foot:'<button class="btn" data-close>Cancelar</button><button class="btn primary" id="pSave">Salvar e ver</button>'});
  paintItems();
  const box=$('pIt');box.oninput=paintTot;box.onchange=paintTot;$('pDc').oninput=paintTot;
  box.onclick=e=>{const b=e.target.closest('[data-rmit]');if(!b)return;readItems();IT.splice(+b.dataset.rmit,1);if(!IT.length)IT.push({d:'',q:1,v:0,tipo:'mensal'});paintItems()};
  $('pAdd').onclick=()=>{readItems();IT.push({d:'',q:1,v:0,tipo:'mensal'});paintItems();const rs=box.querySelectorAll('.pr-row');rs[rs.length-1].querySelector('input').focus()};
  $('pSave').onclick=()=>{readItems();const cliente=$('pCl').value.trim();if(!cliente){C.toast('Escreva o nome do cliente');$('pCl').focus();return}
    const itens=IT.filter(i=>String(i.d||'').trim()||i.v).map(i=>({d:String(i.d||'').trim(),det:String(i.det||'').trim(),q:i.q===0?0:(i.q||1),v:i.v||0,tipo:i.tipo==='unico'?'unico':'mensal'}));
    if(!itens.length){C.toast('Adicione pelo menos um serviço');return}
    const leadId=lead?lead.id:($('pLd')?$('pLd').value:v.leadId||'');
    const d={cliente,contato:$('pCo').value.trim(),tel:$('pTe').value.trim(),titulo:$('pTi').value.trim(),data:C.isDate($('pDa').value)?$('pDa').value:today(),validade:C.isDate($('pVa').value)?$('pVa').value:'',intro:$('pIn').value.trim(),itens,desconto:C.num($('pDc').value)||0,
      pagamento:$('pPg').value.trim(),prazo:$('pPz').value.trim(),contratoMin:$('pMi').value.trim(),obs:$('pOb').value.trim(),leadId};
    const prev=x?C.clean(x):null;const n=PR.put(x?{...x,...d}:{id:C.newId('pr'),numero:nextNumero(),status:'Rascunho',...d,created:Date.now()});
    C.hide('ovGen');C.toast(x?'Proposta atualizada':'Proposta '+n.numero+' criada','Desfazer',()=>{if(prev)PR.put(prev);else PR.del(n.id)});
    if(C.cur!=='propostas')C.go('propostas');setTimeout(()=>openView(n.id),60)};
}
C.newProposta=o=>openEdit(null,o||{});
C.openProposta=id=>{if(C.cur!=='propostas')C.go('propostas');setTimeout(()=>openView(id),60)};

const css=document.createElement('style');css.textContent=PR_CSS+`
.pr-paper{background:#ece8ef;border-radius:12px;padding:16px;margin:0 -4px}
.pr-stbar{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}
.prchip{display:inline-flex;align-items:center;gap:7px;min-height:34px;padding:0 12px;border-radius:99px;border:1px solid var(--border);background:var(--bg);font-size:13px;font-weight:600;color:var(--muted)}
.prchip i{width:8px;height:8px;border-radius:50%;background:var(--c)}.prchip[aria-pressed=true]{background:color-mix(in srgb,var(--c) 24%,var(--raised));border-color:var(--c);color:var(--text)}
.pr-items{display:grid;gap:10px}
.pr-row{display:grid;grid-template-columns:minmax(0,1fr) 64px 110px 120px 36px;gap:6px;align-items:center;padding:8px;border:1px solid var(--border);border-radius:10px;background:var(--bg)}
.pr-row textarea{grid-column:1/-1;min-height:36px;resize:vertical;font-size:13px}
.pr-totv{font-size:16px;align-self:center;min-height:44px;display:flex;align-items:center}
@media (max-width:820px){.pr-row{grid-template-columns:1fr 1fr 36px}.pr-row [data-k=d]{grid-column:1/-1}.pr-row [data-k=tipo]{grid-column:1/3}.pr-row [data-rmit]{grid-column:3;grid-row:3}.pr-paper{padding:6px;margin:0 -10px}}`;
document.head.appendChild(css);
C.ICON.propostas=C.ICON.proposta;
C.propostasAbertas=()=>PR.all().filter(p=>p.status==='Rascunho'||p.status==='Enviada').length;
C.area('propostas',{title:'Propostas',mount,render,leave(){root=null}});
C.on('data',()=>{const el=$('n-propostas');if(el){const n=PR.all().filter(p=>p.status==='Enviada').length;el.textContent=n?String(n):''}});
})();
