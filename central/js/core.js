/* Central FP · núcleo: utilidades, dados, sincronização, rotas, janelas */
(function(){
const C=window.C={};

/* ---------- utilidades ---------- */
C.WD=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
C.WDS=['DOM','SEG','TER','QUA','QUI','SEX','SÁB'];
C.WD1=['D','S','T','Q','Q','S','S'];
C.MO=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
C.MOS=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
C.COLORS=['#bba0e1','#e89aa6','#f0a875','#e6c86e','#9fcf9a','#7ccbc4','#8db8ee','#c9b89c'];
C.CLIENTS=[
  ['Alta Monte Fondue','#e89aa6'],['Reino da Boêmia','#c79be0'],['Riviera Restaurante','#7ccbc4'],['DMontreux Restaurant','#f0a875'],
  ['DMontreux Turismo','#e6c86e'],['Chateau São Francisco','#d58c8c'],['Blend Restaurant','#9fcf9a'],['Castelo Landelom','#8db8ee'],
  ['Santos Barbearia','#c9b89c'],['O Suíço','#ef8f6f'],['RF Store','#b5a2f0'],['Alpha Dantas','#86d0b0'],['FP Head Comunica','#bba0e1'],['Felipe Pottratz','#f6b26b'],['Gramado Tour Receptivo','#a9c97a']
];
/* clientes sempre em ordem alfabética (A→Z, sem ligar para acento ou maiúscula) */
C.byName=(a,b)=>String(a).localeCompare(String(b),'pt-BR',{sensitivity:'base',numeric:true});
C.sortNames=l=>l.sort(C.byName);
C.CLIENTS.sort((a,b)=>C.byName(a[0],b[0]));
const pad=C.pad=n=>String(n).padStart(2,'0');
C.ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
C.parse=s=>{const p=String(s).split('-').map(Number);return new Date(p[0],p[1]-1,p[2],12)};
C.add=(s,n)=>{const d=C.parse(s);d.setDate(d.getDate()+n);return C.ymd(d)};
C.diff=(a,b)=>Math.round((C.parse(b)-C.parse(a))/864e5);
C.today=()=>C.ymd(new Date());
C.toMin=t=>{if(!t||!/^\d\d:\d\d/.test(t))return 0;return(+t.slice(0,2))*60+(+t.slice(3,5))};
C.fmtT=m=>{m=Math.max(0,Math.min(1439,Math.round(m)));return pad(Math.floor(m/60))+':'+pad(m%60)};
C.nowMin=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
C.esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
C.cap=s=>s?s.charAt(0).toUpperCase()+s.slice(1):s;
C.title=s=>String(s||'').toLowerCase().replace(/(^|[\s(\-/])(\p{L})/gu,(m,a,b)=>a+b.toUpperCase());
C.newId=p=>(p||'e')+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
C.isDate=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s);
C.colorOf=c=>/^#[0-9a-f]{6}$/i.test(c||'')?c:C.COLORS[0];
C.mq=matchMedia('(max-width:820px)');
C.mob=()=>C.mq.matches;
C.longDate=(s,withYear)=>{const d=C.parse(s);let t=C.WD[d.getDay()]+', '+d.getDate()+' de '+C.MO[d.getMonth()];if(withYear||d.getFullYear()!==new Date().getFullYear())t+=' de '+d.getFullYear();return t};
C.shortDate=s=>{if(!C.isDate(s))return'';const d=C.parse(s);return d.getDate()+' '+C.MOS[d.getMonth()]+(d.getFullYear()!==new Date().getFullYear()?' '+d.getFullYear():'')};
C.brDate=s=>C.isDate(s)?s.slice(8)+'/'+s.slice(5,7)+'/'+s.slice(0,4):'';
C.addMonth=(s,n)=>{const d=C.parse(s),day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+n);const max=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(day,max));return C.ymd(d)};
C.monthStart=s=>s.slice(0,8)+'01';
C.money=n=>(n<0?'−':'')+'R$ '+Math.abs(n).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
C.num=s=>{if(typeof s==='number')return s;s=String(s||'').trim();if(!s)return 0;if(/,/.test(s))s=s.replace(/\./g,'').replace(',','.');const v=parseFloat(s.replace(/[^\d.\-]/g,''));return isFinite(v)?v:0};
C.clean=o=>JSON.parse(JSON.stringify(o));
C.norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
C.clientColor=name=>{const n=C.norm(name);for(const[c,col]of C.CLIENTS)if(C.norm(c)===n)return col;let h=0;for(const ch of n)h=(h*31+ch.charCodeAt(0))>>>0;return C.COLORS[h%C.COLORS.length]};
C.waLink=phone=>{let d=String(phone||'').replace(/\D/g,'');if(d.length<8)return'';if(d.startsWith('0'))d=d.replace(/^0+/,'');if(!d.startsWith('55'))d='55'+d;return'https://wa.me/'+d};
C.clientsOf=o=>{if(!o)return['Geral'];const l=(Array.isArray(o.clients)?o.clients:[]).map(x=>String(x||'').trim()).filter(Boolean);if(l.length)return[...new Set(l)];return[o.client?String(o.client):'Geral']};
C.clientsTxt=o=>C.clientsOf(o).join(', ');
C.safeUrl=u=>/^https:\/\//i.test(String(u||'').trim())?String(u).trim():'';
C.ICON={
  inicio:'<path d="M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z"/>',
  agenda:'<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  editorial:'<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4M8 14h3M8 17h6"/>',
  referencias:'<rect x="3" y="5" width="13" height="13" rx="2"/><path d="M8 21h11a2 2 0 0 0 2-2V8M7 14l3-3 3 3 2-2"/>',
  stories:'<rect x="6" y="2" width="12" height="20" rx="3"/><circle cx="12" cy="11" r="3.2"/><path d="M10 18h4"/>',
  briefings:'<path d="M5 5h14v11H9l-4 4z"/><path d="M9 9h6M9 12h4"/>',
  pauta:'<path d="M4 7l2 2 3-3M4 15l2 2 3-3M12 8h8M12 16h8"/>',
  caixa:'<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M16 15h2"/>',
  hoteis:'<path d="M4 20V5h10v15M14 9h6v11M7 9h2M7 13h2M7 17h2M17 13h1M17 17h1"/>',
  agencias:'<rect x="4" y="3" width="16" height="18" rx="3"/><circle cx="12" cy="10" r="3"/><path d="M8 17c1-2 2.5-3 4-3s3 1 4 3"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',x:'<path d="M6 6l12 12M18 6 6 18"/>',
  left:'<path d="m15 18-6-6 6-6"/>',right:'<path d="m9 18 6-6-6-6"/>',down:'<path d="m6 9 6 6 6-6"/>',
  search:'<circle cx="11" cy="11" r="6"/><path d="m20 20-4-4"/>',edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  trash:'<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',check:'<path d="M5 12l5 5L20 7"/>',
  menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  link:'<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
  wa:'<path d="M4 20l1.5-4A8 8 0 1 1 9 19z"/><path d="M9 9c0 3 3 6 6 6l1-1.5-2-1-1 1c-1-.5-2-1.5-2.5-2.5l1-1-1-2z"/>',
  rep:'<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  img:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
  g:'<path d="M20 12.2c0-.6 0-1.1-.1-1.7H12v3.3h4.5a3.9 3.9 0 0 1-1.7 2.5v2h2.7c1.6-1.5 2.5-3.7 2.5-6.1z"/><path d="M12 20.5c2.3 0 4.2-.8 5.5-2.1l-2.7-2a5 5 0 0 1-7.5-2.7H4.5v2.1A8.5 8.5 0 0 0 12 20.5z"/><path d="M7.3 13.7a5 5 0 0 1 0-3.4V8.2H4.5a8.5 8.5 0 0 0 0 7.6z"/><path d="M12 6.9c1.3 0 2.4.4 3.3 1.3l2.4-2.4A8.5 8.5 0 0 0 4.5 8.2l2.8 2.1A5 5 0 0 1 12 6.9z"/>',
  refresh:'<path d="M20 11a8 8 0 1 0-2 5.5M20 5v6h-6"/>',
  contratos:'<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 12h6M10 16h6M10 8h2"/>',
  folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  dl:'<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".5"/>',
  send:'<path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/>',
  sign:'<path d="M3 17c3-1 4-6 6-6s1 5 3 5 2-3 4-3 2 2 5 2"/><path d="M3 21h18"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.3-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5c2 .6 3.2 2.4 3.6 5.5"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
  funnel:'<path d="M3 4h18l-7 9v6l-4 2v-8z"/>',
  proposta:'<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h7M9 16h4"/><circle cx="16.5" cy="16.5" r="0"/><path d="M9 8h3"/>',
  chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  print:'<path d="M7 9V4h10v5M7 17H5a1 1 0 0 1-1-1v-5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v5a1 1 0 0 1-1 1h-2M7 14h10v6H7z"/>'
};
C.ic=(n,cls)=>'<svg class="'+(cls||'i')+'" viewBox="0 0 24 24" aria-hidden="true">'+(C.ICON[n]||'')+'</svg>';

const LS=C.LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
C.$=id=>document.getElementById(id);

/* ---------- eventos internos ---------- */
const subs={};
C.on=(k,fn)=>{(subs[k]=subs[k]||[]).push(fn)};
let changeT=null;const changedKeys=new Set();
C.changed=k=>{changedKeys.add(k);clearTimeout(changeT);changeT=setTimeout(()=>{const ks=[...changedKeys];changedKeys.clear();for(const fn of subs.data||[])fn(ks)},16)};

/* ---------- dados ---------- */
C.sync='connecting';
const syncTxt={cloud:'Sincronizado entre aparelhos',connecting:'Conectando…',local:'Salvo só neste aparelho',error:'Sem conexão. Salvo neste aparelho'};
C.setSync=s=>{C.sync=s;for(const el of document.querySelectorAll('[data-sync]')){el.dataset.s=s;el.title=syncTxt[s];const sp=el.querySelector('.stxt');if(sp)sp.textContent=syncTxt[s]}};
C.syncText=()=>syncTxt[C.sync];
function writeFailed(err){if(err&&err.code==='quota_exceeded')C.toast('O espaço do banco encheu. Apague registros antigos para continuar salvando.');else C.toast('Não consegui salvar na nuvem agora. Ficou guardado neste aparelho.')}

class Store{
  constructor(key,opt){opt=opt||{};this.key=key;this.lsKey=opt.lsKey||'fpc.'+key;this.pKey=opt.pKey||'fpc.p.'+key;this.valid=opt.valid||(o=>!!o);this.map=new Map();
    for(const e of LS.get(this.lsKey,[]))if(e&&e.id&&this.valid(e))this.map.set(e.id,e);
    this.pending=LS.get(this.pKey,{});this.col=null;this.live=false;this.q={};this.ready=false}
  all(){return[...this.map.values()]}
  get(id){return this.map.get(id)}
  persist(){LS.set(this.lsKey,this.all())}
  savePending(){LS.set(this.pKey,this.pending)}
  write(id,fn){this.q[id]=(this.q[id]||Promise.resolve()).then(fn).catch(err=>{this.pending[id]=this.map.has(id)?this.map.get(id):null;this.savePending();if(err&&err.code==='invalid_argument'){this.live=false}writeFailed(err)})}
  put(o){o=C.clean(o);o.updated=Date.now();this.map.set(o.id,o);this.persist();
    if(this.live)this.write(o.id,()=>this.col.doc(o.id).set(o));else{this.pending[o.id]=o;this.savePending()}
    C.changed(this.key);return o}
  del(id){this.map.delete(id);this.persist();
    if(this.live)this.write(id,()=>this.col.doc(id).delete());else{this.pending[id]=null;this.savePending()}
    C.changed(this.key)}
  attach(col){
    this.col=col;let pushed=false;
    col.onSnapshot(snap=>{
      const m=new Map();
      for(const d of snap.docs){const v=d.data();if(v){const o={...v,id:d.id};if(this.valid(o))m.set(d.id,o)}}
      for(const[id,v]of Object.entries(this.pending)){if(v)m.set(id,v);else m.delete(id)}
      this.map=m;this.persist();this.ready=true;
      if(!snap.metadata.fromCache){this.live=true;C.gotCloud();
        if(!pushed){pushed=true;const ids=Object.keys(this.pending);
          for(const id of ids){const v=this.pending[id];delete this.pending[id];this.write(id,()=>v?col.doc(id).set(C.clean(v)):col.doc(id).delete())}
          this.savePending()}}
      C.changed(this.key);
    },err=>{this.live=false;C.cloudErr(err)});
  }
}
class DocStore{
  constructor(key,path){this.key=key;this.path=path;this.data=LS.get('fpc.d.'+key,null);this.dirty=LS.get('fpc.dd.'+key,false);this.ref=null;this.live=false;this.q=Promise.resolve();this.ready=false}
  save(){LS.set('fpc.d.'+this.key,this.data);LS.set('fpc.dd.'+this.key,this.dirty)}
  set(data){data=C.clean(data);data.updated=Date.now();this.data=data;
    if(this.live){this.dirty=false;this.q=this.q.then(()=>this.ref.set(data)).catch(err=>{this.dirty=true;this.save();writeFailed(err)})}else this.dirty=true;
    this.save();C.changed(this.key)}
  attach(ref){this.ref=ref;let first=true;
    ref.onSnapshot(s=>{
      if(!s.metadata.fromCache&&first){first=false;this.live=true;C.gotCloud();
        if(this.dirty&&this.data){this.dirty=false;this.save();const d=this.data;this.q=this.q.then(()=>ref.set(d)).catch(err=>{this.dirty=true;this.save();writeFailed(err)});C.changed(this.key);this.ready=true;return}}
      if(s.exists&&!(this.dirty&&s.metadata.fromCache)){this.data=s.data()||null;this.save()}
      this.ready=!s.metadata.fromCache||this.ready;
      C.changed(this.key);
    },err=>{this.live=false;C.cloudErr(err)});
  }
}
C.Store=Store;C.DocStore=DocStore;
C.S={
  agenda:new Store('agenda',{lsKey:'fpag.events',pKey:'fpag.pending',valid:e=>C.isDate(e.date)}),
  posts:new Store('posts',{valid:e=>C.isDate(e.date)}),
  refs:new Store('refs'),
  meetings:new Store('meetings',{valid:e=>C.isDate(e.date)}),
  tasks:new Store('tasks'),
  stories:new Store('stories'),
  crono:new Store('crono')
};
C.D={caixa:new DocStore('caixa','sheets/caixa'),hoteis:new DocStore('hoteis','sheets/hoteis'),agencias:new DocStore('agencias','sheets/agencias')};

let gotCloudOnce=false,connTimer=null;
C.gotCloud=()=>{if(!gotCloudOnce){gotCloudOnce=true;clearTimeout(connTimer)}C.setSync('cloud')};
C.cloudErr=err=>{clearTimeout(connTimer);C.setSync(err&&err.code==='revoked'?'local':'error')};
C.connect=async function(){
  C.setSync('connecting');
  connTimer=setTimeout(()=>{if(C.sync==='connecting')C.setSync('local')},10000);
  try{
    if(!window.claude||typeof window.claude.use!=='function'){clearTimeout(connTimer);C.setSync('local');return}
    const[db,user]=await Promise.all([window.claude.use('db'),window.claude.use('user')]);
    if(!db){clearTimeout(connTimer);C.setSync('local');return}
    C.db=db;
    for(const k of Object.keys(C.S))if(k!=='agenda')C.S[k].attach(db.collection(k));
    for(const k of Object.keys(C.D))C.D[k].attach(db.doc(C.D[k].path));
    const uid=user?await user.id():null;
    if(uid)C.S.agenda.attach(db.doc('data/users/'+uid+'/agenda').collection('events'));
  }catch(e){clearTimeout(connTimer);C.setSync('local')}
};

/* ---------- Google Agenda (conector) ---------- */
C.mcp=null;C.mcpReady=(async()=>{try{if(window.claude&&window.claude.use)C.mcp=await window.claude.use('mcp')}catch(e){C.mcp=null}return C.mcp})();

/* ---------- janelas ---------- */
const stack=[];
C.show=id=>{const el=C.$(id);el.hidden=false;const i=stack.indexOf(id);if(i>=0)stack.splice(i,1);stack.push(id)};
C.hide=id=>{const el=C.$(id);if(!el)return;el.hidden=true;const i=stack.indexOf(id);if(i>=0)stack.splice(i,1);for(const fn of subs.hide||[])fn(id)};
C.top=()=>stack[stack.length-1];
C.anyOpen=()=>stack.length>0;
/* janela genérica */
C.modal=function(o){
  const el=C.$('gen');
  el.className='sheet'+(o.wide?' wide':'')+(o.sm?' sm':'');
  el.innerHTML='<div class="sh-h"><div><h2>'+C.esc(o.title)+'</h2>'+(o.sub?'<p>'+C.esc(o.sub)+'</p>':'')+'</div><button type="button" class="icon sm" data-close aria-label="Fechar">'+C.ic('x')+'</button></div><div class="sh-b">'+o.body+'</div>'+(o.foot?'<div class="sh-f">'+o.foot+'</div>':'');
  C.show('ovGen');
  const f=el.querySelector('input:not([type=checkbox]):not([type=radio]):not([type=hidden]),textarea');if(f&&!C.mob()&&o.focus!==false)setTimeout(()=>f.focus(),30);
  return el;
};
let chooseCb=null;
C.choose=function(title,opts,cb){
  C.$('chH').textContent=title;chooseCb=cb;
  C.$('chO').innerHTML=opts.map(([v,l,dg])=>'<button class="opt'+(dg?' danger':'')+'" data-choice="'+C.esc(v)+'">'+C.esc(l)+'</button>').join('');
  C.show('ovChoice');
};
C.pick=v=>{const cb=chooseCb;C.hide('ovChoice');chooseCb=null;if(cb)cb(v)};
C.confirmDel=(what,fn)=>C.choose('Excluir '+what+'?',[['ok','Excluir',true]],()=>fn());
let tt=null;
C.toast=function(msg,label,fn){
  const el=C.$('toast');C.$('toastT').textContent=msg;const b=C.$('toastB');
  if(label){b.hidden=false;b.textContent=label;b.onclick=()=>{el.hidden=true;fn()}}else{b.hidden=true;b.onclick=null}
  el.hidden=false;clearTimeout(tt);tt=setTimeout(()=>{el.hidden=true},6000);
};
C.copy=async function(text){try{await navigator.clipboard.writeText(text);C.toast('Copiado')}catch(e){C.modal({title:'Copiar texto',sub:'Selecione e copie.',body:'<textarea class="inp" rows="12" readonly>'+C.esc(text)+'</textarea>',focus:false})}};

/* imagem local → miniatura em data: URL (cabe no banco) */
C.readImage=(file,max)=>new Promise((res,rej)=>{
  if(!file||!/^image\//.test(file.type))return rej(new Error('tipo'));
  const fr=new FileReader();fr.onerror=rej;fr.onload=()=>{const img=new Image();img.onerror=rej;img.onload=()=>{
    const s=Math.min(1,(max||720)/Math.max(img.width,img.height));const cv=document.createElement('canvas');cv.width=Math.round(img.width*s);cv.height=Math.round(img.height*s);
    cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);let q=.82,out=cv.toDataURL('image/jpeg',q);while(out.length>170000&&q>.4){q-=.1;out=cv.toDataURL('image/jpeg',q)}res(out)};img.src=fr.result};fr.readAsDataURL(file);
});
C.isImgData=s=>typeof s==='string'&&/^data:image\/(jpeg|png|webp|gif);base64,[a-z0-9+/=]+$/i.test(s);

/* escolher um ou vários clientes (botões) */
C.chipsHTML=(id,sel)=>{const s=new Set((sel||[]).map(C.norm));const names=C.CLIENTS.map(c=>c[0]);for(const x of sel||[])if(x&&!names.some(n=>C.norm(n)===C.norm(x)))names.push(x);C.sortNames(names);
  return '<div class="cgrid" id="'+id+'">'+names.map(n=>'<button type="button" data-cg="'+C.esc(n)+'" aria-pressed="'+s.has(C.norm(n))+'" style="--c:'+C.clientColor(n)+'"><i></i>'+C.esc(n)+'</button>').join('')+'</div>'};
C.chipsBind=id=>{const el=C.$(id);if(el)el.onclick=e=>{const b=e.target.closest('[data-cg]');if(b)b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'))}};
C.chipsRead=id=>[...C.$(id).querySelectorAll('[data-cg][aria-pressed=true]')].map(b=>b.dataset.cg);

/* assinatura na tela (mouse, dedo ou caneta) */
C.sigPad=function(cv){
  const ctx=cv.getContext('2d');let drawing=false,empty=true,last=null;
  const fit=()=>{const r=cv.getBoundingClientRect();const k=window.devicePixelRatio||1;const w=Math.max(1,Math.round(r.width*k)),h=Math.max(1,Math.round(r.height*k));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;empty=true}ctx.setTransform(k,0,0,k,0,0);ctx.lineWidth=2.4;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#14233f'};
  const pt=e=>{const r=cv.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};
  cv.style.touchAction='none';
  cv.addEventListener('pointerdown',e=>{fit0();drawing=true;last=pt(e);cv.setPointerCapture&&cv.setPointerCapture(e.pointerId);ctx.beginPath();ctx.arc(last.x,last.y,1.1,0,7);ctx.fillStyle='#14233f';ctx.fill();empty=false;e.preventDefault()});
  cv.addEventListener('pointermove',e=>{if(!drawing)return;const p=pt(e);ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.lineTo(p.x,p.y);ctx.stroke();last=p;empty=false});
  const up=()=>{drawing=false;last=null};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('pointerleave',up);
  let fitted=false;const fit0=()=>{if(!fitted){fitted=true;fit()}};
  setTimeout(()=>{fitted=true;fit()},60);
  return{clear(){ctx.clearRect(0,0,cv.width,cv.height);empty=true},isEmpty:()=>empty,
    data(){if(empty)return'';const o=document.createElement('canvas');o.width=Math.min(cv.width,700);o.height=Math.round(cv.height*o.width/cv.width);const c2=o.getContext('2d');c2.drawImage(cv,0,0,o.width,o.height);return o.toDataURL('image/png')}};
};
C.isSig=s=>typeof s==='string'&&/^data:image\/png;base64,[a-z0-9+/=]+$/i.test(s)&&s.length<400000;
C.stamp=t=>{const d=new Date(t);return C.pad(d.getDate())+'/'+C.pad(d.getMonth()+1)+'/'+d.getFullYear()+' às '+C.pad(d.getHours())+':'+C.pad(d.getMinutes())};

/* ---------- rotas ---------- */
C.AREAS={};
C.ORDER=['inicio','agenda','pauta','lembretes','captacao','propostas','contratos','editorial','referencias','stories','briefings','cronogramas','objetivos','disparos','influenciadores','caixa','hoteis','agencias'];
C.area=(id,def)=>{C.AREAS[id]=def};
C.cur=null;
C.go=function(id,opts){
  if(!C.AREAS[id])id='inicio';
  const prev=C.cur;C.cur=id;
  if(prev&&prev!==id&&C.AREAS[prev].leave)C.AREAS[prev].leave();
  try{if(location.hash.slice(1)!==id)history.replaceState(null,'','#'+id)}catch(e){try{location.hash=id}catch(_){}}
  document.body.dataset.area=id;
  for(const a of document.querySelectorAll('[data-area]'))a.setAttribute('aria-current',a.dataset.area===id?'page':'false');
  C.$('crumb').textContent=C.AREAS[id].title;
  document.title=C.AREAS[id].title+' | FP Head Comunica';
  const v=C.$('view');
  if(prev!==id){v.innerHTML='';v.className='view v-'+id;C.AREAS[id].mount(v,opts||{});v.scrollTop=0}
  else if(C.AREAS[id].render)C.AREAS[id].render(opts||{});
  document.body.classList.remove('nav-open');
};
C.rerender=()=>{const a=C.AREAS[C.cur];if(a&&a.render)a.render({})};
})();
