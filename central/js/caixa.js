/* Central FP · Caixa como planilha com os comandos do Google Planilhas */
(function(){
const {$,esc}=C;
const BASE_NC=8;
let NC=BASE_NC;const MC=()=>NC-1;
const colName=c=>{let s='';c++;while(c>0){const m=(c-1)%26;s=String.fromCharCode(65+m)+s;c=Math.floor((c-1)/26)}return s};
const colIdx=s=>{let n=0;for(const ch of s)n=n*26+ch.charCodeAt(0)-64;return n-1};
const CONTAS={'FP':'#d9d2e9','Felipe':'#fce8b2'};
const conta=t=>{const n=C.norm(t).trim();return!n?'':/^(fp|a)/.test(n)?'FP':/^f/.test(n)?'Felipe':String(t).trim()};
/* coluna H: categoria do gasto */
const DEF_CATS=['Equipe e freelas','Fornecedores e gráfica','Ferramentas e assinaturas','Anúncios e impulsionamento','Impostos e contabilidade','Telefone e internet','Transporte','Alimentação','Empréstimos e parcelas','Bancos e tarifas','Pessoal','Retirada Felipe','Outros'];
const CAT_RULES=[[/impost|contabil|advogad|\bdas\b|simples nac|inss|iss\b/,'Impostos e contabilidade'],[/capcut|wix|canva|spotify|chat ?gpt|\bchat\b|assinatur|adobe|google|icloud|netflix|figma|notion|envato|freepik/,'Ferramentas e assinaturas'],
  [/anunci|\bads\b|impulsion|trafego|meta ads|facebook ads/,'Anúncios e impulsionamento'],[/vivo|telefon|internet|\bclaro\b|\btim\b|\boi\b|dinocell/,'Telefone e internet'],[/uber|99 ?pop|combust|gasolin|estacion|pedagio|onibus/,'Transporte'],
  [/emprestim|parcela|nubank|santander|iphone|financiam/,'Empréstimos e parcelas'],[/tarifa|\biof\b|juros|anuidade/,'Bancos e tarifas'],[/nodergraf|grafica|folder|impress|banner|adesivo|havan/,'Fornecedores e gráfica'],
  [/almoc|jantar|lanche|restaurante|mercado|ifood/,'Alimentação'],[/foto|video|freela|edicao|social media|designer|salari|comissa/,'Equipe e freelas'],[/\bmae\b|tabacaria|pessoal/,'Pessoal']];
const guessCat=t=>{const n=C.norm(t);for(const[re,c]of CAT_RULES)if(re.test(n))return c;return''};
function cats(){const s=new Set(DEF_CATS);if(W)for(const row of W.rows)if(row.v[7]&&!isF(row.v[7]))s.add(String(row.v[7]));return[...s]}
const cat=t=>{const v=String(t||'').trim();if(!v)return'';return cats().find(c=>C.norm(c)===C.norm(v))||v};
const FILL=['#ffffff','#00ffff','#ffff00','#b7e1cd','#fce8b2','#f4c7c3','#c9daf8','#d9d2e9','#ead1dc','#efefef','#cccccc','#741b47','#a4c2f4','#93c47d','#f6b26b','#e06666','#6fa8dc','#8e7cc3','#c27ba0','#ffd966','#38761d','#0b5394','#990000','#000000'];
const TXT=['#000000','#434343','#666666','#999999','#ffffff','#1a3438','#741b47','#cc0000','#e69138','#f1c232','#38761d','#1155cc','#0b5394','#674ea7','#a61c00','#b45f06'];
const FONTS=['Arial','Calibri','Georgia','Times New Roman','Courier New','Verdana','Trebuchet MS','Roboto','Comic Sans MS'];
const SIZES=[6,7,8,9,10,11,12,14,18,24,36];
let W=null,root=null,grid=null,sel={r:2,c:0,r2:2,c2:0},editing=null,undo=[],redo=[],saveT=null,dirty=false,drag=false,menu=null,touchWas=false,clip=null,fillDrag=null,refDrag=false,statK='sum',findUI=null,acList=null;

/* ---------- números e datas ---------- */
const isNum=v=>typeof v==='number'&&isFinite(v);
const nv=v=>isNum(v)?v:(C.num(v)||0);
const isF=v=>typeof v==='string'&&v.length>1&&v[0]==='=';
const fmtDE=v=>isNum(v)?v.toLocaleString('pt-BR',{useGrouping:false,maximumFractionDigits:10}):String(v??'');
const fmtF=v=>v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
function parseNum(t){t=String(t).trim();if(!t)return'';const s=t.replace(/^R\$\s*/,'');if(!/^-?[\d.,\s]+%?$/.test(s))return t;const pct=s.endsWith('%');
  let x=s.replace(/[\s%]/g,'');if(/,/.test(x))x=x.replace(/\./g,'').replace(',','.');else if((x.match(/\./g)||[]).length>1||/\.\d{3}$/.test(x))x=x.replace(/\./g,'');const n=parseFloat(x);return isFinite(n)?Math.round((pct?n/100:n)*1e10)/1e10:t}
function parseDate(t){t=String(t).trim();let m=t.match(/^(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?$/);if(!m)return t;let y=m[3]?(m[3].length===2?'20'+m[3]:m[3]):String(new Date().getFullYear());return C.pad(+m[1])+'/'+C.pad(+m[2])+'/'+y}
const dmy=s=>{const m=String(s||'').match(/^(\d\d)\/(\d\d)\/(\d{4})$/);return m?{d:+m[1],m:+m[2],y:+m[3],iso:m[3]+'-'+m[2]+'-'+m[1]}:null};
const toDMY=iso=>iso.slice(8)+'/'+iso.slice(5,7)+'/'+iso.slice(0,4);
const todayDMY=()=>toDMY(C.today());

/* ---------- documento ---------- */
const BASE_STYLES={0:{bg:'#741b47',fc:'#ffffff',b:1,al:'center',fs:12},1:{bg:'#741b47',fc:'#ffffff',al:'left'},2:{bg:'#741b47',fc:'#ffffff',b:1,al:'center',fs:12,ff:'Calibri'},3:{bg:'#ffff00',al:'left'},4:{bg:'#ffff00',b:1,al:'center'},5:{bg:'#ffff00',al:'center'},6:{bg:'#00ffff',al:'center'},9:{bg:'#ffffff',al:'center'}};
function convert(d){/* formato antigo da Central → planilha */
  const rows=[{id:C.newId('r'),v:['','SALDO INICIAL','','',''],fx:nv(d.inicial),s:[3,4,3,5,5,4]}];const t=C.today();
  for(const r of d.rows||[]){const iso=r.d||'';rows.push({id:r.id||C.newId('r'),v:[iso?toDMY(iso):'',r.h||'',r.o||'',r.c||'',r.v||''],s:r.m?[3,4,3,5,5,4]:(iso&&iso<=t?[6,6,6,6,6,6]:[9,9,9,9,9,9])})}
  return{fmt:'grid1',title:'Caixa',cols:[100,362,100,100,100,100],head:[{v:['CAIXA','','','','',''],s:[0,0,1,1,1,1],merge:2},{v:['Data','Histórico','Observações','Crédito','Débito','Saldo'],s:[2,2,2,2,2,2]}],styles:{...BASE_STYLES},rows};
}
function normalize(d){
  const w=d.fmt==='grid1'?C.clean(d):convert(d);if(!w.styles)w.styles={...BASE_STYLES};if(!w.cols)w.cols=[100,362,100,100,100,100];
  const nc=Math.max(BASE_NC,+w.nc||0);w.nc=nc;
  while(w.cols.length<nc)w.cols.push(100);
  w.head.forEach((h,i)=>{while(h.v.length<nc)h.v.push(i===1?({6:'Conta',7:'Categoria'}[h.v.length]||''):'');if(h.s)while(h.s.length<nc)h.s.push(h.s[h.s.length-1])});
  for(const row of w.rows){while(row.v.length<nc)row.v.push('');if(row.s)while(row.s.length<nc)row.s.push(row.s[4]??9);if(row.v[6]==='Agência')row.v[6]='FP'}
  if(w.cols[7]<150)w.cols[7]=170;
  if(!Array.isArray(w.merges)){w.merges=[];if(w.head[0]&&w.head[0].merge>1)w.merges.push({r:0,c:0,rs:1,cs:w.head[0].merge})}
  if(w.fr==null)w.fr=2;if(w.fc==null)w.fc=0;if(!w.zoom)w.zoom=100;if(w.grid==null)w.grid=true;
  return w;
}
function load(){const d=C.D.caixa.data;if(!d){W=null;return}W=normalize(d);NC=W.nc;calcReset()}
const nRows=()=>2+W.rows.length;
const rowAt=r=>r<2?W.head[r]:W.rows[r-2];
const st=id=>(W.styles&&W.styles[id])||{};
const sid=(r,c)=>{const row=rowAt(r);return row&&row.s?row.s[c]:null};
const sOf=(r,c)=>st(sid(r,c));
function mergeAt(r,c){for(const m of W.merges||[])if(r>=m.r&&r<m.r+m.rs&&c>=m.c&&c<m.c+m.cs)return m;return null}

/* ---------- fórmulas (como no Google Planilhas em português) ---------- */
class E{constructor(c){this.c=c}toString(){return this.c}}
const ERR=c=>new E(c);const isE=v=>v instanceof E;
let cache=null,stack=null;
function calcReset(){cache=null}
function calc(){if(cache)return;cache=new Map();stack=new Set();for(let r=2;r<nRows();r++)val(r,5)}
function rawStored(r,c){const row=rowAt(r);if(!row)return'';if(r>=2&&c===5)return row.fx;return row.v[c]}
function val(r,c){
  if(!W||r<0||c<0||r>=nRows()||c>=NC)return'';
  if(!cache){cache=new Map();stack=new Set()}
  const k=r*4096+c;if(cache.has(k))return cache.get(k);
  if(stack.has(k))return ERR('#REF!');
  stack.add(k);let v;const row=rowAt(r);
  try{
    if(r>=2&&c===5){const fx=row.fx;if(fx!==undefined&&fx!==null&&fx!=='')v=isF(fx)?evalF(fx,r,c):(isNum(fx)?fx:nv(fx));else{const p=r===2?0:val(r-1,5);v=(isE(p)?0:num(p))+num0(val(r,3))-num0(val(r,4))}}
    else{const x=row.v[c];v=isF(x)?evalF(x,r,c):(x??'')}
  }catch(e){v=isE(e)?e:ERR('#ERRO!')}
  stack.delete(k);cache.set(k,v);return v;
}
function num(v){if(isE(v))throw v;if(isNum(v))return v;if(typeof v==='boolean')return v?1:0;if(v===''||v==null)return 0;const p=parseNum(v);if(isNum(p))return p;const d=dmy(v);if(d)return Date.UTC(d.y,d.m-1,d.d)/864e5+25569;return 0}
const num0=v=>{if(isE(v))return 0;return num(v)};
const txt=v=>{if(isE(v))throw v;if(typeof v==='boolean')return v?'VERDADEIRO':'FALSO';if(isNum(v))return fmtDE(v);return String(v??'')};
const truthy=v=>{if(isE(v))throw v;if(typeof v==='boolean')return v;if(isNum(v))return v!==0;const s=String(v||'').toUpperCase();if(s==='VERDADEIRO'||s==='TRUE')return true;if(s===''||s==='FALSO'||s==='FALSE')return false;return!!num(v)};
const AST=new Map();
function tokenize(f){
  const out=[];let i=1;const s=f;const semi=/;/.test(s.replace(/"(?:[^"]|"")*"/g,''));const hasFn=/[A-Za-zÀ-ú.]\s*\(/.test(s);const commaDec=semi||!hasFn;
  while(i<s.length){const ch=s[i];
    if(/\s/.test(ch)){i++;continue}
    if(ch==='"'){let j=i+1,t='';while(j<s.length){if(s[j]==='"'){if(s[j+1]==='"'){t+='"';j+=2;continue}break}t+=s[j++]}if(j>=s.length)throw ERR('#ERRO!');out.push({t:'str',v:t});i=j+1;continue}
    let m=s.slice(i).match(commaDec?/^\d+(?:[.,]\d+)?(?:[eE][+-]?\d+)?/:/^\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/);
    if(m&&!/[A-Za-z]/.test(s[i-1]||'')){out.push({t:'num',v:parseFloat(m[0].replace(',','.'))});i+=m[0].length;continue}
    m=s.slice(i).match(/^(\$?[A-Za-z]{1,3}\$?\d+)(?::(\$?[A-Za-z]{1,3}\$?\d+))?(?![A-Za-z0-9_.(])/);
    if(m){const a=refOf(m[1]);if(m[2]){const b=refOf(m[2]);out.push({t:'rng',v:[Math.min(a.r,b.r),Math.min(a.c,b.c),Math.max(a.r,b.r),Math.max(a.c,b.c)]})}else out.push({t:'ref',v:a});i+=m[0].length;continue}
    m=s.slice(i).match(/^\$?([A-Za-z]{1,3}):\$?([A-Za-z]{1,3})(?![A-Za-z0-9_.(])/);
    if(m){const a=colIdx(m[1].toUpperCase()),b=colIdx(m[2].toUpperCase());out.push({t:'rng',v:[0,Math.min(a,b),1e6,Math.max(a,b)]});i+=m[0].length;continue}
    m=s.slice(i).match(/^([A-Za-zÀ-ú_][A-Za-zÀ-ú0-9_.]*)\s*\(/);
    if(m){out.push({t:'fn',v:C.norm(m[1]).toUpperCase()});i+=m[0].length;continue}
    m=s.slice(i).match(/^(VERDADEIRO|FALSO|TRUE|FALSE)(?![A-Za-z0-9_.(])/i);
    if(m){out.push({t:'bool',v:/^(VERDADEIRO|TRUE)$/i.test(m[1])});i+=m[0].length;continue}
    m=s.slice(i).match(/^(<=|>=|<>|[-+*\/^&=<>%(),;:])/);
    if(m){out.push({t:'op',v:m[1]===','?';':m[1]});i+=m[1].length;continue}
    throw ERR('#NOME?');
  }
  return out;
}
function refOf(s){const m=s.toUpperCase().match(/^\$?([A-Z]{1,3})\$?(\d+)$/);return{r:+m[2]-1,c:colIdx(m[1])}}
function parse(f){
  if(AST.has(f))return AST.get(f);
  const tk=tokenize(f);let p=0;
  const peek=()=>tk[p],isOp=v=>tk[p]&&tk[p].t==='op'&&tk[p].v===v;
  const eat=v=>{if(!isOp(v))throw ERR('#ERRO!');p++};
  function cmp(){let a=cat2();while(tk[p]&&tk[p].t==='op'&&['=','<>','<','>','<=','>='].includes(tk[p].v)){const o=tk[p++].v;a={k:'bin',o,a,b:cat2()}}return a}
  function cat2(){let a=add();while(isOp('&')){p++;a={k:'bin',o:'&',a,b:add()}}return a}
  function add(){let a=mul();while(isOp('+')||isOp('-')){const o=tk[p++].v;a={k:'bin',o,a,b:mul()}}return a}
  function mul(){let a=pow();while(isOp('*')||isOp('/')){const o=tk[p++].v;a={k:'bin',o,a,b:pow()}}return a}
  function pow(){let a=un();while(isOp('^')){p++;a={k:'bin',o:'^',a,b:un()}}return a}
  function un(){if(isOp('-')){p++;return{k:'neg',a:un()}}if(isOp('+')){p++;return un()}return post()}
  function post(){let a=prim();while(isOp('%')){p++;a={k:'pct',a}}return a}
  function prim(){const t=peek();if(!t)throw ERR('#ERRO!');p++;
    if(t.t==='num')return{k:'v',v:t.v};if(t.t==='str')return{k:'v',v:t.v};if(t.t==='bool')return{k:'v',v:t.v};
    if(t.t==='ref')return{k:'ref',r:t.v.r,c:t.v.c};if(t.t==='rng')return{k:'rng',g:t.v};
    if(t.t==='fn'){const args=[];if(isOp(')')){p++;return{k:'fn',n:t.v,args}}
      for(;;){if(isOp(';')||isOp(')'))args.push({k:'v',v:''});else args.push(cmp());if(isOp(';')){p++;continue}eat(')');break}return{k:'fn',n:t.v,args}}
    if(t.t==='op'&&t.v==='('){const e=cmp();eat(')');return e}
    throw ERR('#ERRO!')}
  let ast;try{ast=cmp();if(p<tk.length)throw ERR('#ERRO!')}catch(e){ast={k:'err',e:isE(e)?e:ERR('#ERRO!')}}
  if(AST.size>2000)AST.clear();AST.set(f,ast);return ast;
}
function evalF(f,r0,c0){return ev(parse(f))}
function rngVals(g){const out=[];const r2=Math.min(g[2],nRows()-1),c2=Math.min(g[3],NC-1);for(let r=g[0];r<=r2;r++)for(let c=g[1];c<=c2;c++)out.push(val(r,c));return out}
function ev(n){
  switch(n.k){
    case 'v':return n.v;case 'err':throw n.e;
    case 'ref':{if(n.r>=nRows()||n.c>=NC)return'';const v=val(n.r,n.c);if(isE(v))throw v;return v}
    case 'rng':{const v=val(n.g[0],n.g[1]);if(isE(v))throw v;return v}
    case 'neg':return-num(ev(n.a));case 'pct':return num(ev(n.a))/100;
    case 'bin':{const a=ev(n.a),b=ev(n.b);switch(n.o){
      case '+':return num(a)+num(b);case '-':return num(a)-num(b);case '*':return num(a)*num(b);
      case '/':{const d=num(b);if(d===0)throw ERR('#DIV/0!');return num(a)/d}
      case '^':return Math.pow(num(a),num(b));case '&':return txt(a)+txt(b);
      default:{const c=compare(a,b);return n.o==='='?c===0:n.o==='<>'?c!==0:n.o==='<'?c<0:n.o==='>'?c>0:n.o==='<='?c<=0:c>=0}}}
    case 'fn':{const F=FN[n.n];if(!F)throw ERR('#NOME?');return F(n.args)}
  }
}
function compare(a,b){if(isE(a))throw a;if(isE(b))throw b;const da=dmy(a),db=dmy(b);if(da&&db)return da.iso<db.iso?-1:da.iso>db.iso?1:0;
  const na=isNum(a)||typeof a==='boolean',nb=isNum(b)||typeof b==='boolean';if(na&&nb){const x=num(a),y=num(b);return x<y?-1:x>y?1:0}
  if(a===''&&nb){const y=num(b);return 0<y?-1:0>y?1:0}if(b===''&&na){const x=num(a);return x<0?-1:x>0?1:0}
  const sa=C.norm(txt(a)),sb=C.norm(txt(b));return sa<sb?-1:sa>sb?1:0}
function flat(args){const out=[];for(const a of args){if(a.k==='rng')for(const v of rngVals(a.g))out.push({v,fromR:true});else out.push({v:ev(a),fromR:false})}return out}
const nums=args=>{const out=[];for(const x of flat(args)){if(isE(x.v))throw x.v;if(x.fromR){if(isNum(x.v))out.push(x.v);else if(typeof x.v==='string'&&x.v!==''){const p=parseNum(x.v);if(isNum(p))out.push(p)}}else if(x.v!=='')out.push(num(x.v))}return out};
function crit(c){if(isNum(c)||typeof c==='boolean')return v=>compare(v,c)===0;const s=String(c);const m=s.match(/^(<=|>=|<>|=|<|>)?(.*)$/);const o=m[1]||'=';const raw=m[2];const p=parseNum(raw);const t=isNum(p)?p:(dmy(raw)?raw:raw);
  if(o==='='&&typeof t==='string'&&/[*?]/.test(t)){const re=new RegExp('^'+C.norm(t).replace(/[.+^${}()|[\]\\]/g,'\\$&').replace(/\*/g,'.*').replace(/\?/g,'.')+'$');return v=>re.test(C.norm(txt(v)))}
  return v=>{if(t===''&&o==='=')return v===''||v==null;if(isNum(t)&&!isNum(v)&&!(typeof v==='string'&&isNum(parseNum(v))))return o==='<>';const vv=isNum(t)&&typeof v==='string'?parseNum(v):v;const c=compare(vv,t);return o==='='?c===0:o==='<>'?c!==0:o==='<'?c<0:o==='>'?c>0:o==='<='?c<=0:c>=0}}
const rnd=(x,d,mode)=>{const k=Math.pow(10,d);const y=x*k;const r=mode==='up'?(y<0?Math.floor(y):Math.ceil(y)):mode==='down'?(y<0?Math.ceil(y):Math.floor(y)):Math.round(Math.abs(y)+1e-9)*Math.sign(y);return r/k};
const dpart=(a,k)=>{const v=ev(a);const d=dmy(v);if(d)return d[k];if(isNum(v)){const t=new Date((v-25569)*864e5);return k==='d'?t.getUTCDate():k==='m'?t.getUTCMonth()+1:t.getUTCFullYear()}throw ERR('#VALOR!')};
const FN={};const def=(names,f)=>{for(const n of names.split(' '))FN[n]=f};
def('SOMA SUM',a=>nums(a).reduce((s,x)=>s+x,0));
def('MEDIA AVERAGE',a=>{const l=nums(a);if(!l.length)throw ERR('#DIV/0!');return l.reduce((s,x)=>s+x,0)/l.length});
def('MINIMO MIN',a=>{const l=nums(a);return l.length?Math.min(...l):0});
def('MAXIMO MAX',a=>{const l=nums(a);return l.length?Math.max(...l):0});
def('CONT.NUM COUNT',a=>nums(a).length);
def('CONT.VALORES COUNTA',a=>flat(a).filter(x=>x.v!==''&&x.v!=null).length);
def('CONTAR.VAZIO COUNTBLANK',a=>flat(a).filter(x=>x.v===''||x.v==null).length);
def('SE IF',a=>truthy(ev(a[0]))?(a[1]?ev(a[1]):true):(a[2]?ev(a[2]):false));
def('SEERRO IFERROR',a=>{try{const v=ev(a[0]);if(isE(v))throw v;return v}catch(e){return a[1]?ev(a[1]):''}});
def('E AND',a=>flat(a).every(x=>truthy(x.v)));
def('OU OR',a=>flat(a).some(x=>truthy(x.v)));
def('NAO NOT',a=>!truthy(ev(a[0])));
def('ARRED ROUND',a=>rnd(num(ev(a[0])),a[1]?num(ev(a[1])):0));
def('ARREDONDAR.PARA.CIMA ROUNDUP',a=>rnd(num(ev(a[0])),a[1]?num(ev(a[1])):0,'up'));
def('ARREDONDAR.PARA.BAIXO ROUNDDOWN',a=>rnd(num(ev(a[0])),a[1]?num(ev(a[1])):0,'down'));
def('ABS',a=>Math.abs(num(ev(a[0]))));
def('HOJE TODAY',()=>todayDMY());
def('SOMASE SUMIF',a=>{if(!a[0]||a[0].k!=='rng')throw ERR('#VALOR!');const f=crit(ev(a[1]));const rg=a[0].g;const sg=a[2]&&a[2].k==='rng'?a[2].g:rg;let s=0;const r2=Math.min(rg[2],nRows()-1),c2=Math.min(rg[3],NC-1);
  for(let r=rg[0];r<=r2;r++)for(let c=rg[1];c<=c2;c++)if(f(val(r,c))){const v=val(sg[0]+(r-rg[0]),sg[1]+(c-rg[1]));if(isNum(v))s+=v;else if(typeof v==='string'&&isNum(parseNum(v)))s+=parseNum(v)}return s});
def('CONT.SE COUNTIF',a=>{if(!a[0]||a[0].k!=='rng')throw ERR('#VALOR!');const f=crit(ev(a[1]));return rngVals(a[0].g).filter(f).length});
def('MEDIASE AVERAGEIF',a=>{const s=FN.SOMASE(a),n=FN['CONT.SE']([a[0],a[1]]);if(!n)throw ERR('#DIV/0!');return s/n});
def('CONCATENAR CONCAT',a=>flat(a).map(x=>txt(x.v)).join(''));
def('MAIUSCULA UPPER',a=>txt(ev(a[0])).toUpperCase());
def('MINUSCULA LOWER',a=>txt(ev(a[0])).toLowerCase());
def('ARRUMAR TRIM',a=>txt(ev(a[0])).replace(/\s+/g,' ').trim());
def('NUM.CARACT LEN',a=>txt(ev(a[0])).length);
def('DIA DAY',a=>dpart(a[0],'d'));def('MES MONTH',a=>dpart(a[0],'m'));def('ANO YEAR',a=>dpart(a[0],'y'));
def('PROCV VLOOKUP',a=>{const key=ev(a[0]);if(!a[1]||a[1].k!=='rng')throw ERR('#VALOR!');const g=a[1].g;const idx=num(ev(a[2]))-1;const exact=a[3]?!truthy(ev(a[3])):false;
  const r2=Math.min(g[2],nRows()-1);let best=null;for(let r=g[0];r<=r2;r++){const v=val(r,g[1]);const c=compare(v,key);if(c===0)return val(r,g[1]+idx);if(!exact&&c<0)best=r}
  if(!exact&&best!=null)return val(best,g[1]+idx);throw ERR('#N/D')});
def('PI',()=>Math.PI);
const FNHELP=[['SOMA','SOMA(valor1; [valor2; …])','Soma os números'],['MÉDIA','MÉDIA(valor1; [valor2; …])','Média dos números'],['MÍNIMO','MÍNIMO(valor1; …)','Menor valor'],['MÁXIMO','MÁXIMO(valor1; …)','Maior valor'],
  ['CONT.NÚM','CONT.NÚM(valor1; …)','Conta células com número'],['CONT.VALORES','CONT.VALORES(valor1; …)','Conta células preenchidas'],['SE','SE(condição; se_verdadeiro; se_falso)','Escolhe conforme a condição'],
  ['SOMASE','SOMASE(intervalo; critério; [intervalo_soma])','Soma o que atende ao critério'],['CONT.SE','CONT.SE(intervalo; critério)','Conta o que atende ao critério'],['MÉDIASE','MÉDIASE(intervalo; critério; [intervalo_média])','Média do que atende ao critério'],
  ['PROCV','PROCV(chave; intervalo; índice; [é_classificado])','Busca vertical'],['SEERRO','SEERRO(valor; valor_se_erro)','Troca erro por outro valor'],['ARRED','ARRED(valor; casas)','Arredonda'],
  ['ARREDONDAR.PARA.CIMA','ARREDONDAR.PARA.CIMA(valor; casas)','Arredonda para cima'],['ARREDONDAR.PARA.BAIXO','ARREDONDAR.PARA.BAIXO(valor; casas)','Arredonda para baixo'],['ABS','ABS(valor)','Valor absoluto'],
  ['HOJE','HOJE()','Data de hoje'],['DIA','DIA(data)','Dia da data'],['MÊS','MÊS(data)','Mês da data'],['ANO','ANO(data)','Ano da data'],['E','E(cond1; cond2; …)','Todas verdadeiras'],['OU','OU(cond1; cond2; …)','Alguma verdadeira'],['NÃO','NÃO(condição)','Inverte'],
  ['CONCATENAR','CONCATENAR(texto1; texto2; …)','Junta textos'],['MAIÚSCULA','MAIÚSCULA(texto)','Texto em maiúsculas'],['MINÚSCULA','MINÚSCULA(texto)','Texto em minúsculas'],['ARRUMAR','ARRUMAR(texto)','Tira espaços extras'],['NÚM.CARACT','NÚM.CARACT(texto)','Quantidade de letras'],['CONTAR.VAZIO','CONTAR.VAZIO(intervalo)','Conta células vazias']];

/* ajustar referências ao inserir/excluir/copiar */
function mapRefs(f,fn){return f.split(/("(?:[^"]|"")*")/).map((part,i)=>i%2?part:part.replace(/(\$?)([A-Za-z]{1,3})(\$?)(\d+)(?::(\$?)([A-Za-z]{1,3})(\$?)(\d+))?(?![A-Za-z0-9_.(])/g,(all,ac,a,ar,an,bc,b,br,bn,off,str)=>{
  if(off>0&&/[A-Za-z0-9_.]/.test(str[off-1]))return all;
  const A=fn({r:+an-1,c:colIdx(a.toUpperCase()),ar:!!ar,ac:!!ac},b?'start':'one');if(!A)return'#REF!';
  const fa=(ac?'$':'')+colName(A.c)+(ar?'$':'')+(A.r+1);if(!b)return fa;
  const B=fn({r:+bn-1,c:colIdx(b.toUpperCase()),ar:!!br,ac:!!bc},'end');if(!B)return'#REF!';return fa+':'+(bc?'$':'')+colName(B.c)+(br?'$':'')+(B.r+1)})).join('')}
const shiftF=(f,dr,dc)=>mapRefs(f,x=>{const r=x.ar?x.r:x.r+dr,c=x.ac?x.c:x.c+dc;return r<0||c<0?null:{r,c}});
function eachFormula(fn){for(let r=0;r<nRows();r++){const row=rowAt(r);for(let c=0;c<row.v.length;c++)if(isF(row.v[c]))row.v[c]=fn(row.v[c]);if(r>=2&&isF(row.fx))row.fx=fn(row.fx)}}
function rowsInserted(at,n){eachFormula(f=>mapRefs(f,x=>({r:x.r>=at?x.r+n:x.r,c:x.c})));for(const m of W.merges)if(m.r>=at)m.r+=n;else if(m.r+m.rs>at)m.rs+=n}
function rowsDeleted(a,b){const n=b-a+1;eachFormula(f=>mapRefs(f,(x,k)=>{if(x.r<a)return x;if(x.r>b)return{r:x.r-n,c:x.c};if(k==='start')return{r:a,c:x.c};if(k==='end')return a>0?{r:a-1,c:x.c}:null;return null}));
  W.merges=W.merges.filter(m=>!(m.r>=a&&m.r+m.rs-1<=b)).map(m=>{if(m.r>b)return{...m,r:m.r-n};const lo=Math.max(m.r,a),hi=Math.min(m.r+m.rs-1,b);return hi>=lo?{...m,rs:m.rs-(hi-lo+1),r:Math.min(m.r,a)}:m}).filter(m=>m.rs>0)}
function colsInserted(at,n){eachFormula(f=>mapRefs(f,x=>({r:x.r,c:x.c>=at?x.c+n:x.c})))}
function colsDeleted(a,b){const n=b-a+1;eachFormula(f=>mapRefs(f,(x,k)=>{if(x.c<a)return x;if(x.c>b)return{r:x.r,c:x.c-n};if(k==='start')return{r:x.r,c:a};if(k==='end')return{r:x.r,c:a-1};return null}));W.merges=W.merges.filter(m=>m.c+m.cs-1<a||m.c>b).map(m=>m.c>b?{...m,c:m.c-n}:m)}

/* ---------- exibição ---------- */
function shown(r,c){
  if(r<2&&!isF(rowAt(r).v[c]))return String(rowAt(r).v[c]??'');
  const v=val(r,c);if(isE(v))return v.c;if(typeof v==='boolean')return v?'VERDADEIRO':'FALSO';
  if(isNum(v))return fmtNum(v,sOf(r,c),r,c);return String(v??'');
}
function fmtNum(v,s,r,c){const nf=s.nf,d=s.dec;const L=(x,dd,g)=>x.toLocaleString('pt-BR',{minimumFractionDigits:dd,maximumFractionDigits:dd,useGrouping:g!==false});
  if(nf==='cur')return(v<0?'-':'')+'R$ '+L(Math.abs(v),d??2);
  if(nf==='pct')return L(v*100,d??2)+'%';
  if(nf==='num')return L(v,d??2);
  if(nf==='sci')return v.toExponential(d??2).replace('.',',');
  if(nf==='date'){const t=new Date((v-25569)*864e5);return C.pad(t.getUTCDate())+'/'+C.pad(t.getUTCMonth()+1)+'/'+t.getUTCFullYear()}
  if(nf==='text')return fmtDE(v);
  if(r>=2&&c===5)return d!=null?L(v,d):fmtF(v);
  if(d!=null)return L(v,d,false);
  return fmtDE(Math.round(v*1e10)/1e10)}
function raw(r,c){const row=rowAt(r);if(r<2)return String(row.v[c]??'');
  if(c===5){if(row.fx!==undefined&&row.fx!==null&&row.fx!=='')return isF(row.fx)?row.fx:fmtDE(nv(row.fx));const n=r+1;return r===2?'=D'+n+'-E'+n:'=F'+(n-1)+'+D'+n+'-E'+n}
  const v=row.v[c];return isNum(v)?fmtDE(v):String(v??'')}
function css(s,v,r,c){const a=[];if(s.bg)a.push('background:'+s.bg);if(s.fc)a.push('color:'+s.fc);if(s.b)a.push('font-weight:700');if(s.i)a.push('font-style:italic');
  const dec=[s.u?'underline':'',s.k?'line-through':''].filter(Boolean).join(' ');if(dec)a.push('text-decoration:'+dec);
  a.push('text-align:'+(s.al||(isNum(v)&&r>=2?'right':'left')));if(s.va)a.push('vertical-align:'+s.va);
  if(s.ff)a.push('font-family:'+(s.ff==='Calibri'?'Calibri,Carlito,Arial,sans-serif':'"'+s.ff+'",Arial,sans-serif'));if(s.fs)a.push('font-size:'+s.fs+'pt');
  if(s.wr==='wrap')a.push('white-space:pre-wrap;word-break:break-word;height:auto');else if(s.wr==='clip')a.push('text-overflow:clip');
  if(s.bd==='none')a.push('border-right-color:#e2e3e3;border-bottom-color:#e2e3e3');else if(s.bd==='thick')a.push('border-right-width:2px;border-bottom-width:2px');else if(s.bd==='bottom')a.push('border-bottom-width:3px');
  return a.join(';')}
function styleWith(id,patch){const base={...st(id),...patch};for(const k of Object.keys(base))if(base[k]===undefined||base[k]===null||base[k]===0||base[k]==='')delete base[k];
  const key=JSON.stringify(Object.keys(base).sort().map(k=>[k,base[k]]));for(const[sk,s]of Object.entries(W.styles))if(JSON.stringify(Object.keys(s).sort().map(k=>[k,s[k]]))===key)return isNaN(+sk)?sk:+sk;
  let n=0;for(const k of Object.keys(W.styles))n=Math.max(n,+k||0);W.styles[n+1]=base;return n+1}

/* ---------- alterações, desfazer, salvar ---------- */
const snap=()=>JSON.stringify({rows:W.rows,styles:W.styles,head:W.head,cols:W.cols,merges:W.merges,nc:W.nc,fr:W.fr,fc:W.fc,filt:W.filt||null});
function restore(s){const o=JSON.parse(s);Object.assign(W,o);NC=W.nc;calcReset()}
function change(fn,keepSel){undo.push(snap());if(undo.length>80)undo.shift();redo=[];fn(W);NC=W.nc;calcReset();save();draw()}
function doUndo(){if(!undo.length){C.toast('Nada para desfazer');return}redo.push(snap());restore(undo.pop());clampSel();save();draw()}
function doRedo(){if(!redo.length)return;undo.push(snap());restore(redo.pop());clampSel();save();draw()}
function save(){dirty=true;status();clearTimeout(saveT);saveT=setTimeout(()=>{C.D.caixa.set(W);dirty=false;status()},500)}
function saveView(){save()}
function status(){const el=$('ssStatus');if(el)el.textContent=dirty?'Salvando…':(C.D.caixa.live?'Todas as alterações foram salvas':'Salvo neste aparelho')}

/* ---------- seleção ---------- */
const rng=()=>({r1:Math.min(sel.r,sel.r2),r2:Math.max(sel.r,sel.r2),c1:Math.min(sel.c,sel.c2),c2:Math.max(sel.c,sel.c2)});
function clampSel(){const m=nRows()-1;for(const k of['r','r2'])sel[k]=Math.max(0,Math.min(m,sel[k]));for(const k of['c','c2'])sel[k]=Math.max(0,Math.min(MC(),sel[k]))}
function setSel(r,c,extend){if(!extend){const m=mergeAt(r,c);if(m){r=m.r;c=m.c}}if(extend){sel.r2=r;sel.c2=c}else sel={r,c,r2:r,c2:c};clampSel();paintSel()}
const cellEl=(r,c)=>{let td=grid&&grid.querySelector('td[data-r="'+r+'"][data-c="'+c+'"]');if(!td){const m=mergeAt(r,c);if(m)td=grid.querySelector('td[data-r="'+m.r+'"][data-c="'+m.c+'"]')}return td};
const rowHidden=r=>{if(r<2)return false;const row=rowAt(r);if(row.h)return true;if(W.filt&&W.filt.on&&r>=2){for(const[c,ex]of Object.entries(W.filt.ex||{}))if(ex.length&&ex.includes(shown(r,+c)))return true}return false};
function paintSel(){
  if(!grid)return;for(const el of grid.querySelectorAll('.sel-r,.sel-a,.sel-h'))el.classList.remove('sel-r','sel-a','sel-h');
  const g=rng();
  for(let r=g.r1;r<=g.r2;r++){const h=grid.querySelector('th[data-row="'+r+'"]');if(h)h.classList.add('sel-h');for(let c=g.c1;c<=g.c2;c++){const td=grid.querySelector('td[data-r="'+r+'"][data-c="'+c+'"]');if(td)td.classList.add('sel-r')}}
  for(let c=g.c1;c<=g.c2;c++){const h=grid.querySelector('th[data-col="'+c+'"]');if(h)h.classList.add('sel-h')}
  const a=cellEl(sel.r,sel.c);if(a)a.classList.add('sel-a');
  const nb=$('ssName');if(nb)nb.textContent=(g.r1===g.r2&&g.c1===g.c2)?colName(sel.c)+(sel.r+1):colName(g.c1)+(g.r1+1)+':'+colName(g.c2)+(g.r2+1);
  const fx=$('ssFx');if(fx&&document.activeElement!==fx)fx.value=raw(sel.r,sel.c);
  const s=sOf(sel.r,sel.c);
  const P=(k,on)=>{const b=root&&root.querySelector('[data-cmd="'+k+'"]');if(b)b.setAttribute('aria-pressed',String(!!on))};
  P('bold',s.b);P('italic',s.i);P('strike',s.k);P('underline',s.u);
  const ff=root&&root.querySelector('#ssFont');if(ff)ff.textContent=s.ff||'Arial';const fsz=root&&root.querySelector('#ssSize');if(fsz&&document.activeElement!==fsz)fsz.value=s.fs||10;
  const tc=root&&root.querySelector('#tbTC');if(tc)tc.style.background=s.fc||'#000';const fc=root&&root.querySelector('#tbFC');if(fc)fc.style.background=s.bg&&s.bg!=='#ffffff'?s.bg:'transparent';
  placeHandle();statBar();
}
function placeHandle(){let h=grid.querySelector('.ss-fh');if(!h){h=document.createElement('div');h.className='ss-fh';grid.appendChild(h)}
  const g=rng();const td=cellEl(g.r2,g.c2);if(!td||editing){h.style.display='none';return}
  const gr=grid.getBoundingClientRect(),tr=td.getBoundingClientRect();h.style.display='block';h.style.left=(tr.right-gr.left+grid.scrollLeft-4)+'px';h.style.top=(tr.bottom-gr.top+grid.scrollTop-4)+'px'}
function reveal(){const td=cellEl(sel.r2,sel.c2);if(!td)return;const gr=grid.getBoundingClientRect(),tr=td.getBoundingClientRect();
  const top=gr.top+(sel.r2>=W.fr?(+grid.dataset.fz||68):24),left=gr.left+(sel.c2>=W.fc?(+grid.dataset.fzl||46):46);
  if(tr.top<top)grid.scrollTop-=top-tr.top;else if(tr.bottom>gr.bottom-14)grid.scrollTop+=tr.bottom-gr.bottom+14;
  if(tr.left<left)grid.scrollLeft-=left-tr.left;else if(tr.right>gr.right-14)grid.scrollLeft+=tr.right-gr.right+14}

/* ---------- barra de status (soma da seleção) ---------- */
const STATS=[['sum','Soma'],['avg','Média'],['min','Mínimo'],['max','Máximo'],['count','Contagem'],['countn','Contagem numérica']];
function selStats(){const g=rng();if(g.r1===g.r2&&g.c1===g.c2)return null;const ns=[];let cnt=0;
  for(let r=Math.max(g.r1,0);r<=g.r2;r++){if(rowHidden(r))continue;for(let c=g.c1;c<=g.c2;c++){const v=r<2?rowAt(r).v[c]:val(r,c);if(v!==''&&v!=null)cnt++;if(isNum(v))ns.push(v)}}
  if(!cnt)return null;const s=ns.reduce((a,b)=>a+b,0);return{sum:s,avg:ns.length?s/ns.length:0,min:ns.length?Math.min(...ns):0,max:ns.length?Math.max(...ns):0,count:cnt,countn:ns.length,hasN:ns.length>0}}
function statBar(){const el=$('ssStat');if(!el)return;const s=selStats();if(!s){el.hidden=true;return}el.hidden=false;
  const k=s.hasN?statK:'count';const lab=STATS.find(x=>x[0]===k)[1];el.textContent=lab+': '+(k==='count'||k==='countn'?s[k]:fmtF(s[k]))+' ▾'}

/* ---------- desenho ---------- */
const svg=p=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+p+'</svg>';
const I={undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',redo:'<path d="m15 14 5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>',
  print:'<path d="M7 9V4h10v5M7 17H5a1 1 0 0 1-1-1v-5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v5a1 1 0 0 1-1 1h-2M7 14h10v6H7z"/>',
  fill:'<path d="m5 13 7-7 6 6-7 7z"/><path d="M19 15s2 2.2 2 3.5a2 2 0 0 1-4 0c0-1.3 2-3.5 2-3.5z"/>',
  border:'<path d="M4 4h16v16H4zM12 4v16M4 12h16" stroke-dasharray="2 2"/><path d="M4 4h16v16H4z"/>',merge:'<path d="M4 6v12M20 6v12M8 12h8M13 9l3 3-3 3M11 9l-3 3 3 3"/>',
  alL:'<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>',alC:'<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>',alR:'<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>',
  vaT:'<path d="M4 4h16M12 8v12M8 12l4-4 4 4"/>',vaM:'<path d="M4 12h16M12 3v6M9 6l3 3 3-3M12 21v-6M9 18l3-3 3 3"/>',vaB:'<path d="M4 20h16M12 4v12M8 12l4 4 4-4"/>',
  wrap:'<path d="M4 6h16M4 12h13a3 3 0 0 1 0 6h-4M15 16l-2 2 2 2M4 18h5"/>',link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  note:'<path d="M5 4h14v11l-5 5H5z"/><path d="M14 20v-5h5"/>',filter:'<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',sigma:'<path d="M18 5H6l6 7-6 7h12"/>',
  ins:'<path d="M4 14h16v6H4zM12 3v8M8 7h8"/>',insb:'<path d="M4 4h16v6H4zM12 13v8M8 17h8"/>',del:'<path d="M4 8h16v6H4zM9 18l6-6M15 18l-6-6" transform="translate(0 -1)"/>',
  search:'<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',clear:'<path d="M5 5l14 14M9 5h10l-3 9M5 19h8"/>'};
const tb=(k,t,ic)=>'<button data-cmd="'+k+'" title="'+t+'" aria-label="'+t+'">'+svg(I[ic||k])+'</button>';
const dd=(k,t,inner,cls)=>'<button data-dd="'+k+'" title="'+t+'" aria-label="'+t+'" class="tb-dd'+(cls?' '+cls:'')+'">'+inner+'<i class="car">▾</i></button>';
const MENUS=[['arquivo','Arquivo'],['editar','Editar'],['ver','Ver'],['inserir','Inserir'],['formatar','Formatar'],['dados','Dados'],['ajuda','Ajuda']];
function mount(v){
  v.innerHTML='<div class="ssx">'+
  '<div class="ssx-top"><svg class="ssx-logo" viewBox="0 0 24 24" aria-hidden="true"><path fill="#0f9d58" stroke="none" d="M6 2h9l5 5v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z"/><path fill="#87ceac" stroke="none" d="M15 2v5h5z"/><path fill="#fff" stroke="none" d="M8 11h9v7H8zm1 1v2h3v-2zm4 0v2h3v-2zm-4 3v2h3v-2zm4 0v2h3v-2z"/></svg>'+
  '<div class="ssx-doc"><b>FP Head Comunicação · Caixa</b><div class="ssx-menus" role="menubar">'+MENUS.map(([k,l])=>'<button data-menu="'+k+'" role="menuitem">'+l+'</button>').join('')+'</div></div>'+
  '<span class="ssx-st" id="ssStatus"></span><a class="ssx-src" href="https://docs.google.com/spreadsheets/d/10w04i3UKLSZ-4FbquSZ3Bnt7dcsnfXC5ywIk-GFIF88/edit" target="_blank" rel="noopener">Planilha de origem</a></div>'+
  '<div class="ssx-tb" role="toolbar" aria-label="Ferramentas">'+
  tb('find','Pesquisar (Ctrl+F)','search')+tb('undo','Desfazer (Ctrl+Z)')+tb('redo','Refazer (Ctrl+Y)')+tb('print','Imprimir (Ctrl+P)')+
  dd('zoom','Zoom','<span id="ssZoom">100%</span>')+'<span class="sep"></span>'+
  '<button data-cmd="nf:cur" title="Formatar como moeda (R$)" class="tb-txt">R$</button><button data-cmd="nf:pct" title="Formatar como porcentagem" class="tb-txt">%</button>'+
  '<button data-cmd="dec-" title="Diminuir casas decimais" class="tb-txt sm">.0<sub>←</sub></button><button data-cmd="dec+" title="Aumentar casas decimais" class="tb-txt sm">.00<sub>→</sub></button>'+
  dd('nf','Mais formatos','<span class="tb-txt">123</span>')+'<span class="sep"></span>'+
  dd('font','Fonte','<span id="ssFont" class="tb-font">Arial</span>')+'<span class="sep"></span>'+
  '<button data-cmd="fs-" title="Diminuir tamanho da fonte" class="tb-txt">−</button><input id="ssSize" class="tb-size" inputmode="numeric" aria-label="Tamanho da fonte" value="10"><button data-cmd="fs+" title="Aumentar tamanho da fonte" class="tb-txt">+</button><span class="sep"></span>'+
  '<button data-cmd="bold" title="Negrito (Ctrl+B)" class="tb-b">B</button><button data-cmd="italic" title="Itálico (Ctrl+I)" class="tb-i">I</button><button data-cmd="strike" title="Tachado (Alt+Shift+5)" class="tb-s">S</button><button data-cmd="underline" title="Sublinhado (Ctrl+U)" class="tb-u">U</button>'+
  '<button data-dd="tcolor" title="Cor do texto" class="tb-a">A<i id="tbTC"></i></button><button data-dd="fill" title="Cor de preenchimento" class="tb-fill">'+svg(I.fill)+'<i id="tbFC"></i></button><span class="sep"></span>'+
  dd('border','Bordas',svg(I.border))+dd('merge','Mesclar células',svg(I.merge))+'<span class="sep"></span>'+
  dd('align','Alinhamento horizontal',svg(I.alL))+dd('valign','Alinhamento vertical',svg(I.vaB))+dd('wrap','Quebra de texto',svg(I.wrap))+'<span class="sep"></span>'+
  tb('link','Inserir link (Ctrl+K)')+tb('note','Inserir nota (Shift+F2)')+tb('filter','Criar um filtro')+dd('fn','Funções',svg(I.sigma))+'<span class="sep"></span>'+
  '<button data-cmd="ins-above" title="Inserir linha acima" class="tb-t">'+svg(I.ins)+'<span>Linha acima</span></button>'+
  '<button data-cmd="ins-below" title="Inserir linha abaixo" class="tb-t">'+svg(I.insb)+'<span>Linha abaixo</span></button>'+
  '<button data-cmd="del-rows" title="Excluir linha" class="tb-t">'+svg(I.del)+'<span>Excluir linha</span></button>'+
  '</div>'+
  '<div class="ssx-fx" id="ssFxBar"><span class="nb" id="ssName">A3</span><span class="fx">fx</span><input id="ssFx" aria-label="Conteúdo da célula" autocomplete="off" spellcheck="false"></div>'+
  '<div class="ssx-sum" id="ssSum"></div><div class="ssx-grid" id="ssGrid" tabindex="0" aria-label="Planilha Caixa"></div>'+
  '<div class="ssx-tabs"><button class="add" data-cmd="addrow" title="Adicionar linha no fim">+</button><span class="tab">Caixa</span><button class="ss-stat" id="ssStat" hidden></button></div></div>';
  root=v;grid=$('ssGrid');
  load();undo=[];redo=[];dirty=false;closeFind();
  if(W&&sel.r>=nRows())sel={r:2,c:0,r2:2,c2:0};
  bind();draw();status();
  if(W)setTimeout(()=>{const t=C.today();let last=0;W.rows.forEach((row,i)=>{const d=dmy(row.v[0]);if(d&&d.iso<=t)last=i});sel={r:last+2,c:0,r2:last+2,c2:0};paintSel();const td=cellEl(last+2,0);if(td){grid.scrollTop=Math.max(0,td.offsetTop*(W.zoom/100)-grid.clientHeight/2)}grid.scrollLeft=0;grid.focus({preventScroll:true})},30);
}
function draw(){
  if(C.cur!=='caixa'||!grid)return;
  if(!W){grid.innerHTML='<div class="ssx-wait">'+(C.sync==='connecting'?'Carregando a planilha…':'A planilha ainda não está aqui. Abra a Central pelo Claude para carregar os dados.')+'</div>';return}
  if(editing)return;
  calc();
  const z=$('ssZoom');if(z)z.textContent=W.zoom+'%';
  grid.classList.toggle('nogrid',!W.grid);
  const lefts=[];let L0=46;for(let c=0;c<NC;c++){lefts.push(L0);L0+=W.cols[c]||100}
  const fcCls=c=>c<W.fc?' ss-fc'+(c===W.fc-1?' ss-fcl':''):'';const fcSt=c=>c<W.fc?'left:'+lefts[c]+'px;':'';
  const filtOn=W.filt&&W.filt.on;
  let h='<table class="ss" style="zoom:'+(W.zoom/100)+'"><colgroup><col style="width:46px">'+W.cols.slice(0,NC).map(w=>'<col style="width:'+w+'px">').join('')+'</colgroup><thead><tr><th class="ss-corner"></th>'+
    Array.from({length:NC},(_,c)=>'<th data-col="'+c+'" class="'+fcCls(c)+'" style="'+fcSt(c)+'">'+colName(c)+'<span class="ss-rz" data-rz="'+c+'"></span></th>').join('')+'</tr></thead><tbody>';
  const n=nRows();let hid=0,hidFrom=-1;
  for(let r=0;r<n;r++){
    if(rowHidden(r)){if(!hid)hidFrom=r;hid++;continue}
    if(hid){h+='<tr class="ss-hid"><th></th><td colspan="'+NC+'"><button data-unhide="'+hidFrom+'-'+(r-1)+'">'+(rowAt(hidFrom).h||!filtOn?'▸ '+hid+(hid>1?' linhas ocultas':' linha oculta')+' · mostrar':'▸ '+hid+(hid>1?' linhas filtradas':' linha filtrada'))+'</button></td></tr>';hid=0}
    const row=rowAt(r);const s=row.s||[];const fz=r<W.fr;
    h+='<tr'+(fz?' class="ss-f'+(r===W.fr-1?' ss-fl':'')+'"':'')+'><th data-row="'+r+'">'+(r+1)+'</th>';
    for(let c=0;c<NC;c++){const m=mergeAt(r,c);if(m&&(m.r!==r||m.c!==c))continue;
      const v=r<2?row.v[c]:val(r,c);const text=shown(r,c);const sty=st(s[c]);
      let extra='';if(r>=2&&c===6&&CONTAS[row.v[6]])extra=';background:'+CONTAS[row.v[6]]+';font-weight:700;text-align:center';
      const note=row.nt&&row.nt[c];const isLink=/^https?:\/\/\S+$/i.test(text);
      const fb=filtOn&&r===1?'<button class="ss-fbtn'+(W.filt.ex&&W.filt.ex[c]&&W.filt.ex[c].length?' on':'')+'" data-fbtn="'+c+'" aria-label="Filtrar coluna '+colName(c)+'">'+svg(I.filter)+'</button>':'';
      h+='<td data-r="'+r+'" data-c="'+c+'"'+(m?' colspan="'+m.cs+'" rowspan="'+m.rs+'"':'')+' class="'+(note?'ss-nt ':'')+(isE(v)?'ss-err ':'')+fcCls(c)+'"'+(note?' title="'+esc(note)+'"':'')+' style="'+fcSt(c)+css(sty,v,r,c)+extra+'">'+
        (isLink?'<span class="ss-link">'+esc(text)+'</span>':esc(text))+fb+'</td>'}
    h+='</tr>'}
  if(hid)h+='<tr class="ss-hid"><th></th><td colspan="'+NC+'"><button data-unhide="'+hidFrom+'-'+(n-1)+'">▸ '+hid+(hid>1?' linhas ocultas':' linha oculta')+' · mostrar</button></td></tr>';
  h+='</tbody></table><div class="ss-more"><button data-cmd="addrows">Adicionar mais 10 linhas na parte inferior</button></div>';
  const sx=grid.scrollLeft,sy=grid.scrollTop;grid.innerHTML=h;grid.scrollLeft=sx;grid.scrollTop=sy;
  const hd=grid.querySelector('thead tr');let top=hd?hd.offsetHeight:24;
  for(const tr of grid.querySelectorAll('tr.ss-f')){tr.style.setProperty('--top',top+'px');top+=tr.offsetHeight}
  const zf=W.zoom/100;grid.dataset.fz=String(top*zf);grid.dataset.fzl=String((W.fc?lefts[W.fc-1]+(W.cols[W.fc-1]||100):46)*zf);
  paintSel();summary();
  if(findUI)findRun(false);
}
let sumMonth='';
function summary(){const el=$('ssSum');if(!el||!W)return;calc();const tot={'FP':[0,0],'Felipe':[0,0],'':[0,0]};const months=new Set();let sem=0;
  W.rows.forEach((row,i)=>{const r=i+2;const d=dmy(val(r,0));const ym=d?d.iso.slice(0,7):'';if(ym)months.add(ym);if(sumMonth&&ym!==sumMonth)return;
    const cr=num0(val(r,3)),db=num0(val(r,4));if(!cr&&!db)return;const k=CONTAS[row.v[6]]?row.v[6]:'';if(!k)sem++;tot[k][0]+=cr;tot[k][1]+=db});
  const ms=[...months].sort().reverse();const box=(k,lab,bg)=>'<span class="sum-b" style="background:'+bg+'"><b>'+lab+'</b> Entradas '+fmtF(tot[k][0])+' · Saídas '+fmtF(tot[k][1])+' · <b>Resultado '+fmtF(tot[k][0]-tot[k][1])+'</b></span>';
  el.innerHTML='<select id="ssMonth" aria-label="Período"><option value="">Todos os meses</option>'+ms.map(m=>'<option value="'+m+'"'+(m===sumMonth?' selected':'')+'>'+C.MOS[+m.slice(5)-1]+'/'+m.slice(0,4)+'</option>').join('')+'</select>'+
    box('FP','FP',CONTAS['FP'])+box('Felipe','Felipe',CONTAS['Felipe'])+(sem?'<span class="sum-b" style="background:#f4c7c3"><b>Sem marcar:</b> '+sem+' lançamento(s) · escolha FP ou Felipe na coluna G</span>':'')+
    '<button class="sum-btn" data-rep>📊 Gastos por categoria</button>';
  $('ssMonth').onchange=e=>{sumMonth=e.target.value;summary()};el.querySelector('[data-rep]').onclick=()=>openReport()}

/* ---------- edição ---------- */
const edInput=()=>grid&&grid.querySelector('.ss-edit');
function startEdit(text,typed){
  if(!W)return;closeMenu();const r=sel.r,c=sel.c;const td=cellEl(r,c);if(!td)return;
  sel.r2=r;sel.c2=c;paintSel();
  editing={r,c,typed,ri:null};const inp=document.createElement('input');inp.className='ss-edit';inp.value=typed?text:raw(r,c);inp.spellcheck=false;inp.autocomplete='off';
  td.textContent='';td.classList.add('ss-ed');td.appendChild(inp);inp.focus();const L2=inp.value.length;try{inp.setSelectionRange(L2,L2)}catch(e){}
  const fit=()=>{inp.style.width=Math.max(td.clientWidth,Math.min(700,inp.value.length*7.4+16))+'px'};fit();
  $('ssFx').value=inp.value;const fh=grid.querySelector('.ss-fh');if(fh)fh.style.display='none';
  inp.addEventListener('input',()=>{$('ssFx').value=inp.value;fit();if(editing)editing.ri=null;acShow(inp)});
  inp.addEventListener('keydown',e=>{
    if(acList&&acKey(e,inp))return;
    if(e.key==='Enter'){e.preventDefault();commit(inp.value);move(e.shiftKey?-1:1,0)}
    else if(e.key==='Tab'){e.preventDefault();commit(inp.value);move(0,e.shiftKey?-1:1)}
    else if(e.key==='Escape'){e.preventDefault();cancel()}
    else if(e.key==='F4'&&isF(inp.value)){e.preventDefault();toggleAbs(inp)}
    else if(editing&&editing.typed&&!isF(inp.value)&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();commit(inp.value);move(e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0,e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0)}
    e.stopPropagation();
  });
  inp.addEventListener('blur',()=>{setTimeout(()=>{if(editing&&editing.r===r&&editing.c===c&&document.activeElement!==inp)commit(inp.value,true)},0)});
}
function toggleAbs(inp){const p=inp.selectionStart;const s=inp.value;const re=/\$?[A-Za-z]{1,3}\$?\d+/g;let m;while((m=re.exec(s))){if(p>=m.index&&p<=m.index+m[0].length){const b=m[0].replace(/\$/g,'');const mm=b.match(/^([A-Za-z]+)(\d+)$/);const cur=m[0];
  const states=['$'+mm[1]+'$'+mm[2],mm[1]+'$'+mm[2],'$'+mm[1]+mm[2],b];const i=states.indexOf(cur);const nx=states[(i+1)%4];inp.value=s.slice(0,m.index)+nx+s.slice(m.index+cur.length);inp.setSelectionRange(m.index+nx.length,m.index+nx.length);$('ssFx').value=inp.value;return}}}
const insertable=inp=>{const p=inp.selectionStart;if(editing&&editing.ri&&editing.ri.end===p)return true;const before=inp.value.slice(0,p).replace(/\s+$/,'');return isF(inp.value+'x')&&/[=(;,+\-*\/^&<>:]$/.test(before)};
function cancel(){editing=null;acHide();draw();grid.focus({preventScroll:true})}
function commit(text,fromBlur){
  if(!editing)return;const{r,c}=editing;editing=null;acHide();refDrag=false;
  if(isF(text)){const o=(text.match(/\(/g)||[]).length-(text.match(/\)/g)||[]).length;if(o>0)text+=')'.repeat(o)}
  if(text!==raw(r,c))setCells([[r,c,text]]);else draw();
  if(!fromBlur)grid.focus({preventScroll:true});
}
function applyCell(d,r,c,text){
  if(r<2){d.head[r].v[c]=String(text);return}
  const row=d.rows[r-2];if(!row)return;
  if(c===5){const t=String(text).trim();if(!t||(t.startsWith('=')&&/^=\s*F\d+\s*\+\s*D\d+\s*-\s*E\d+\s*$|^=\s*D\d+\s*-\s*E\d+\s*$/i.test(t)&&t.toUpperCase().replace(/\s/g,'')===raw(r,5).toUpperCase()))delete row.fx;else if(isF(t))row.fx=t;else{const n=parseNum(t);row.fx=isNum(n)?n:t}return}
  const t=String(text);
  if(isF(t)){row.v[c]=t;return}
  row.v[c]=c===7?cat(t):c===6?conta(t):c===0?parseDate(t):(c===3||c===4)?parseNum(t):(/^-?[\d.,]+%?$|^R\$\s*-?[\d.,]+$/.test(t.trim())?parseNum(t):t);
}
function setCells(list){change(d=>{for(const[r,c,t]of list)applyCell(d,r,c,t)})}
function move(dr,dc){let r=sel.r+dr,c=sel.c+dc;const m=mergeAt(sel.r,sel.c);if(m){if(dr>0)r=m.r+m.rs;if(dc>0)c=m.c+m.cs}
  while(dr&&r>=0&&r<nRows()&&rowHidden(r))r+=dr;setSel(Math.max(0,Math.min(nRows()-1,r)),Math.max(0,Math.min(MC(),c)));reveal()}

/* autocompletar funções */
function acShow(inp){acHide();if(!isF(inp.value))return;const p=inp.selectionStart;const m=inp.value.slice(0,p).match(/(^=|[(;,+\-*\/^&<>=\s])([A-Za-zÀ-ú.]{1,})$/);if(!m)return;
  const t=C.norm(m[2]).toUpperCase();const list=FNHELP.filter(f=>C.norm(f[0]).toUpperCase().startsWith(t)).slice(0,7);if(!list.length)return;
  const r=inp.getBoundingClientRect();acList={el:document.createElement('div'),list,i:0,tok:m[2]};acList.el.className='ss-ac';
  acList.el.innerHTML=list.map((f,i)=>'<button data-ac="'+i+'"'+(i===0?' class="on"':'')+'><b>'+f[0]+'</b><small>'+esc(f[1])+'</small><small class="d">'+esc(f[2])+'</small></button>').join('')+'<div class="h">Tab para completar</div>';
  document.body.appendChild(acList.el);acList.el.style.left=Math.min(r.left,innerWidth-330)+'px';acList.el.style.top=(r.bottom+2)+'px';
  acList.el.addEventListener('mousedown',e=>{e.preventDefault();const b=e.target.closest('[data-ac]');if(b){acList.i=+b.dataset.ac;acPick(inp)}})}
function acHide(){if(acList){acList.el.remove();acList=null}}
function acPick(inp){const f=acList.list[acList.i];const p=inp.selectionStart;const s=inp.value;const a=p-acList.tok.length;inp.value=s.slice(0,a)+f[0]+'('+s.slice(p);const np=a+f[0].length+1;inp.setSelectionRange(np,np);acHide();$('ssFx').value=inp.value;inp.dispatchEvent(new Event('input'))}
function acKey(e,inp){if(e.key==='Tab'||(e.key==='Enter'&&acList)){e.preventDefault();e.stopPropagation();acPick(inp);return true}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();e.stopPropagation();acList.i=(acList.i+(e.key==='ArrowDown'?1:-1)+acList.list.length)%acList.list.length;[...acList.el.querySelectorAll('[data-ac]')].forEach((b,i)=>b.classList.toggle('on',i===acList.i));return true}
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();acHide();return true}return false}

/* ---------- operações de linhas e colunas ---------- */
const blankRow=src=>({id:C.newId('r'),v:Array(NC).fill(''),s:(src&&src.s?src.s.slice():Array(NC).fill(9))});
function insertRows(below,count){const g=rng();const cnt=count||Math.max(1,Math.min(g.r2,nRows()-1)-Math.max(g.r1,2)+1);
  change(d=>{let at,src;if(g.r2<2){at=0;src=d.rows[0]}else if(below){at=g.r2-2+1;src=d.rows[g.r2-2]}else{at=Math.max(g.r1,2)-2;src=d.rows[at]}
    const add=[];for(let i=0;i<cnt;i++)add.push(blankRow(src&&{s:src.s?src.s.map(id=>styleWith(id,{b:0})):null}));d.rows.splice(at,0,...add);rowsInserted(at+2,cnt);sel={r:at+2,c:sel.c,r2:at+2+cnt-1,c2:sel.c}});
  C.toast(cnt+(cnt>1?' linhas inseridas':' linha inserida'))}
function deleteRows(){const g=rng();const a=Math.max(g.r1,2)-2,b=g.r2-2;if(b<a){C.toast('As linhas 1 e 2 são o cabeçalho e não podem ser excluídas.');return}
  if(W.rows.length-(b-a+1)<1){C.toast('A planilha precisa de pelo menos uma linha.');return}
  change(d=>{d.rows.splice(a,b-a+1);rowsDeleted(a+2,b+2)});sel={r:Math.min(a+2,nRows()-1),c:sel.c,r2:Math.min(a+2,nRows()-1),c2:sel.c};paintSel();
  C.toast((b-a+1)+((b-a+1)>1?' linhas excluídas':' linha excluída'),'Desfazer',doUndo)}
function insertCols(right){const g=rng();let at=right?g.c2+1:g.c1;const cnt=g.c2-g.c1+1;
  if(at<BASE_NC){at=BASE_NC;C.toast('As colunas A a H formam o Caixa (o saldo depende delas). A nova coluna entrou depois da H.')}
  change(d=>{for(const row of[...d.head,...d.rows]){row.v.splice(at,0,...Array(cnt).fill(''));if(row.s)row.s.splice(at,0,...Array(cnt).fill(row.s[Math.min(at-1,row.s.length-1)]??9))}
    d.cols.splice(at,0,...Array(cnt).fill(100));d.nc=(d.nc||BASE_NC)+cnt;NC=d.nc;colsInserted(at,cnt);sel={r:sel.r,c:at,r2:sel.r,c2:at+cnt-1}})}
function deleteCols(){const g=rng();if(g.c1<BASE_NC){C.toast('As colunas A a H formam o Caixa e não podem ser excluídas. Use “Excluir valores” para limpar.');return}
  change(d=>{const n=g.c2-g.c1+1;for(const row of[...d.head,...d.rows]){row.v.splice(g.c1,n);if(row.s)row.s.splice(g.c1,n);if(row.nt)for(let c=g.c1;c<=g.c2;c++)delete row.nt[c]}d.cols.splice(g.c1,n);d.nc-=n;NC=d.nc;colsDeleted(g.c1,g.c2);sel={r:sel.r,c:g.c1-1,r2:sel.r,c2:g.c1-1}})}
function clearRange(){const g=rng();change(d=>{for(let r=g.r1;r<=g.r2;r++)for(let c=g.c1;c<=g.c2;c++){if(r>=2&&c===5){delete rowAt(r).fx;continue}if(raw(r,c)!=='')applyCell(d,r,c,'')}})}
function styleRange(fnPatch){const g=rng();change(d=>{for(let r=g.r1;r<=g.r2;r++){const row=r<2?d.head[r]:d.rows[r-2];if(!row.s)row.s=Array(NC).fill(9);for(let c=g.c1;c<=g.c2;c++)row.s[c]=styleWith(row.s[c],fnPatch(st(row.s[c])))}})}
const toggleStyle=k=>{const on=!sOf(sel.r,sel.c)[k];styleRange(()=>({[k]:on?1:0}))};
function clearFormat(){const g=rng();change(d=>{for(let r=g.r1;r<=g.r2;r++){const row=r<2?d.head[r]:d.rows[r-2];if(!row.s)row.s=Array(NC).fill(9);for(let c=g.c1;c<=g.c2;c++)row.s[c]=styleWith(null,{bg:'#ffffff'})}})}
function addRows(n){change(d=>{const src=d.rows[d.rows.length-1];for(let i=0;i<n;i++)d.rows.push(blankRow({s:src?src.s.map(id=>styleWith(id,{b:0})):null}))})}
function decimals(delta){const g=rng();styleRange(s=>{let d=s.dec;if(d==null){let mx=0;for(let r=g.r1;r<=g.r2;r++)for(let c=g.c1;c<=g.c2;c++){const v=r<2?0:val(r,c);if(isNum(v)){const t=String(v).split('.')[1];mx=Math.max(mx,t?t.length:0)}}d=(s.nf==='cur'||s.nf==='num'||s.nf==='pct'||(sel.c===5))?2:mx}return{dec:Math.max(0,Math.min(10,d+delta))}})}
function fontSize(delta,abs){styleRange(s=>{let cur=s.fs||10;let n;if(abs)n=abs;else{const i=SIZES.findIndex(x=>x>=cur);n=delta>0?(SIZES.find(x=>x>cur)||cur+2):([...SIZES].reverse().find(x=>x<cur)||Math.max(6,cur-1))}return{fs:n===10?0:n}})}
function merge(kind){const g=rng();if(kind==='un'){change(d=>{d.merges=d.merges.filter(m=>!(m.r<=g.r2&&m.r+m.rs-1>=g.r1&&m.c<=g.c2&&m.c+m.cs-1>=g.c1))});return}
  if(g.r1===g.r2&&g.c1===g.c2){C.toast('Selecione mais de uma célula para mesclar.');return}
  change(d=>{d.merges=d.merges.filter(m=>!(m.r<=g.r2&&m.r+m.rs-1>=g.r1&&m.c<=g.c2&&m.c+m.cs-1>=g.c1));
    if(kind==='all')d.merges.push({r:g.r1,c:g.c1,rs:g.r2-g.r1+1,cs:g.c2-g.c1+1});
    else if(kind==='h'){for(let r=g.r1;r<=g.r2;r++)if(g.c2>g.c1)d.merges.push({r,c:g.c1,rs:1,cs:g.c2-g.c1+1})}
    else if(kind==='v'){for(let c=g.c1;c<=g.c2;c++)if(g.r2>g.r1)d.merges.push({r:g.r1,c,rs:g.r2-g.r1+1,cs:1})}});
  sel={r:g.r1,c:g.c1,r2:g.r2,c2:g.c2};paintSel()}

/* classificar e filtrar */
function sortKey(v){if(isE(v))return[3,''];if(v===''||v==null)return[4,''];const d=dmy(v);if(d)return[0,d.iso];if(isNum(v))return[1,v];if(typeof v==='boolean')return[1,v?1:0];return[2,C.norm(v)]}
function cmpKeys(a,b){if(a[0]!==b[0])return a[0]-b[0];return a[1]<b[1]?-1:a[1]>b[1]?1:0}
function sortRows(col,asc,onlySel){const g=rng();const a=onlySel?Math.max(g.r1,Math.max(2,W.fr))-2:Math.max(2,W.fr)-2;const b=onlySel?g.r2-2:W.rows.length-1;if(b<=a){C.toast('Selecione mais de uma linha para classificar.');return}
  calc();const keyed=W.rows.slice(a,b+1).map((row,i)=>({row,k:sortKey(val(a+i+2,col))}));
  keyed.sort((x,y)=>{if(x.k[0]>=4&&y.k[0]<4)return 1;if(y.k[0]>=4&&x.k[0]<4)return-1;const c=cmpKeys(x.k,y.k);return asc?c:-c});
  change(d=>{d.rows.splice(a,b-a+1,...keyed.map(x=>x.row))});C.toast('Classificado por '+colName(col)+(asc?' (A → Z)':' (Z → A)'),'Desfazer',doUndo)}
function toggleFilter(){change(d=>{if(d.filt&&d.filt.on)d.filt=null;else d.filt={on:true,ex:{}}});C.toast(W.filt?'Filtro criado: use os botões na linha 2':'Filtro removido')}
function filterMenu(c,btn){calc();const vals=new Map();for(let r=2;r<nRows();r++){const t=shown(r,c);vals.set(t,(vals.get(t)||0)+1)}
  const ex=new Set((W.filt.ex&&W.filt.ex[c])||[]);const list=[...vals.keys()].sort((a,b)=>cmpKeys(sortKey(a),sortKey(b)));const b=btn.getBoundingClientRect();
  openMenu(b.left,b.bottom+2,'<button data-m="sortaz:'+c+'"><span>Classificar de A a Z</span></button><button data-m="sortza:'+c+'"><span>Classificar de Z a A</span></button><hr>'+
    '<div class="ss-flt"><b>Filtrar por valores</b><div class="ss-flt-a"><a href="#" data-fa="all">Selecionar tudo</a> · <a href="#" data-fa="none">Limpar</a></div><input class="ss-flt-q" placeholder="Pesquisar"><div class="ss-flt-l">'+
    list.map(v=>'<label><input type="checkbox" value="'+esc(v)+'"'+(ex.has(v)?'':' checked')+'> <span>'+(v===''?'(Vazias)':esc(v))+'</span><small>'+vals.get(v)+'</small></label>').join('')+'</div>'+
    '<div class="ss-flt-b"><button class="ok" data-fok="'+c+'">OK</button><button data-fcancel>Cancelar</button></div></div>');
  const box=menu.querySelector('.ss-flt');box.querySelector('.ss-flt-q').oninput=e=>{const q=C.norm(e.target.value);for(const l of box.querySelectorAll('label'))l.hidden=q&&!C.norm(l.textContent).includes(q)};
  box.onclick=e=>{const fa=e.target.closest('[data-fa]');if(fa){e.preventDefault();for(const i of box.querySelectorAll('label:not([hidden]) input'))i.checked=fa.dataset.fa==='all';return}
    if(e.target.closest('[data-fcancel]')){closeMenu();return}
    const ok=e.target.closest('[data-fok]');if(ok){const exc=[...box.querySelectorAll('input[type=checkbox]')].filter(i=>!i.checked).map(i=>i.value);closeMenu();change(d=>{d.filt.ex={...(d.filt.ex||{}),[c]:exc}})}};
  box.addEventListener('click',e=>e.stopPropagation(),true)}

/* copiar, colar, preencher */
function tsv(){const g=rng();calc();const out=[];for(let r=g.r1;r<=g.r2;r++){if(rowHidden(r))continue;const line=[];for(let c=g.c1;c<=g.c2;c++)line.push(shown(r,c));out.push(line.join('\t'))}return out.join('\n')}
function copySel(cut){const g=rng();const cells=[];for(let r=g.r1;r<=g.r2;r++){const line=[];for(let c=g.c1;c<=g.c2;c++){const row=rowAt(r);line.push({raw:r>=2&&c===5?(row.fx??''):row.v[c],s:row.s?row.s[c]:null,note:row.nt&&row.nt[c]})}cells.push(line)}
  clip={g,cells,text:tsv(),cut:!!cut};return clip.text}
function pasteClip(valuesOnly){if(!clip)return;const dr=sel.r-clip.g.r1,dc=sel.c-clip.g.c1;const src=clip;
  change(d=>{const need=sel.r+src.cells.length-nRows();const last=d.rows[d.rows.length-1];for(let i=0;i<need;i++)d.rows.push(blankRow(last));
    if(src.cut){for(let r=src.g.r1;r<=src.g.r2;r++)for(let c=src.g.c1;c<=src.g.c2;c++){if(r<2)continue;const row=rowAt(r);if(c===5)delete row.fx;else row.v[c]='';if(row.nt)delete row.nt[c]}}
    src.cells.forEach((line,i)=>line.forEach((x,j)=>{const r=sel.r+i,c=sel.c+j;if(c>MC()||r<0)return;const row=rowAt(r);
      if(valuesOnly){applyCell(d,r,c,src.cut?String(x.raw??''):shown(src.g.r1+i,src.g.c1+j));return}
      let v=x.raw;if(isF(v)&&!src.cut)v=shiftF(v,dr,dc);
      if(r>=2&&c===5){if(v===''||v==null)delete row.fx;else row.fx=v}else if(r<2)row.v[c]=String(v??'');else row.v[c]=v??'';
      if(x.s!=null){if(!row.s)row.s=Array(NC).fill(9);row.s[c]=x.s}if(x.note){row.nt=row.nt||{};row.nt[c]=x.note}}));
    sel.r2=Math.min(nRows()-1,sel.r+src.cells.length-1);sel.c2=Math.min(MC(),sel.c+src.cells[0].length-1)});
  if(src.cut)clip=null}
function pasteText(text){
  const lines=text.replace(/\r/g,'').split('\n');if(lines.length>1&&lines[lines.length-1]==='')lines.pop();if(!lines.length)return;
  const need=sel.r+lines.length-nRows();
  change(d=>{const src=d.rows[d.rows.length-1];for(let i=0;i<need;i++)d.rows.push(blankRow(src));
    lines.forEach((ln,i)=>ln.split('\t').forEach((t,j)=>{const r=sel.r+i,c=sel.c+j;if(c<=MC())applyCell(d,r,c,t)}));
    sel.r2=Math.min(nRows()-1,sel.r+lines.length-1);sel.c2=Math.min(MC(),sel.c+Math.max(...lines.map(l=>l.split('\t').length))-1)});
}
function seriesFill(src,n,dir){/* src: valores crus; devolve n novos valores continuando a série */
  const out=[];const L=src.length;
  const nums=src.every(v=>isNum(v)||(typeof v==='string'&&v!==''&&isNum(parseNum(v))&&!isF(v)));
  const dates=src.every(v=>dmy(v));
  if(dates){const ds=src.map(v=>Date.parse(dmy(v).iso));const step=L>1?(ds[L-1]-ds[0])/(L-1):864e5;for(let i=1;i<=n;i++){const t=new Date((dir>0?ds[L-1]:ds[0])+(dir>0?1:-1)*step*i);out.push(toDMY(t.toISOString().slice(0,10)))}return dir>0?out:out.reverse()}
  if(nums&&L>1){const ns=src.map(v=>isNum(v)?v:parseNum(v));const step=(ns[L-1]-ns[0])/(L-1);for(let i=1;i<=n;i++)out.push(Math.round(((dir>0?ns[L-1]:ns[0])+(dir>0?1:-1)*step*i)*1e10)/1e10);return dir>0?out:out.reverse()}
  return null}
function fillTo(target){/* target: {r1,r2,c1,c2} já incluindo a seleção */
  const g=rng();if(target.r1===g.r1&&target.r2===g.r2&&target.c1===g.c1&&target.c2===g.c2)return;
  change(d=>{const need=target.r2-(nRows()-1);const last=d.rows[d.rows.length-1];for(let i=0;i<need;i++)d.rows.push(blankRow(last));
    const vert=target.r1!==g.r1||target.r2!==g.r2;
    if(vert){const down=target.r2>g.r2;const n=down?target.r2-g.r2:g.r1-target.r1;
      for(let c=g.c1;c<=g.c2;c++){const srcRows=[];for(let r=g.r1;r<=g.r2;r++)srcRows.push(r);const raws=srcRows.map(r=>r>=2&&c===5?rowAt(r).fx:rowAt(r).v[c]);
        const ser=raws.every(v=>!isF(v))?seriesFill(raws,n,down?1:-1):null;
        for(let i=0;i<n;i++){const r=down?g.r2+1+i:target.r1+i;const k=down?i%srcRows.length:((srcRows.length-(n-i)%srcRows.length)%srcRows.length);const sr=srcRows[k];if(r<2)continue;
          const row=rowAt(r),srow=rowAt(sr);let v=ser?ser[i]:(isF(raws[k])?shiftF(raws[k],r-sr,0):raws[k]);
          if(c===5){if(v===''||v==null)delete row.fx;else row.fx=v}else row.v[c]=v??'';if(srow.s){if(!row.s)row.s=Array(NC).fill(9);row.s[c]=srow.s[c]}}}}
    else{const right=target.c2>g.c2;const n=right?target.c2-g.c2:g.c1-target.c1;
      for(let r=Math.max(g.r1,2);r<=g.r2;r++){const row=rowAt(r);const srcC=[];for(let c=g.c1;c<=g.c2;c++)srcC.push(c);const raws=srcC.map(c=>c===5?row.fx:row.v[c]);const ser=raws.every(v=>!isF(v))?seriesFill(raws,n,right?1:-1):null;
        for(let i=0;i<n;i++){const c=right?g.c2+1+i:target.c1+i;if(c===5||c>MC())continue;const k=right?i%srcC.length:((srcC.length-(n-i)%srcC.length)%srcC.length);const sc=srcC[k];let v=ser?ser[i]:(isF(raws[k])?shiftF(raws[k],0,c-sc):raws[k]);row.v[c]=v??'';if(row.s)row.s[c]=row.s[sc]}}}
    sel={r:g.r1===target.r1?g.r1:target.r1,c:target.c1,r2:target.r2,c2:target.c2};sel.r=target.r1;sel.c=target.c1});
}
function fillDown(right){const g=rng();if(right){if(g.c1===g.c2){C.toast('Selecione a célula de origem e as da direita.');return}
  change(d=>{for(let r=Math.max(g.r1,2);r<=g.r2;r++){const row=rowAt(r);const v=g.c1===5?row.fx:row.v[g.c1];for(let c=g.c1+1;c<=g.c2;c++){if(c===5)continue;row.v[c]=isF(v)?shiftF(v,0,c-g.c1):v;if(row.s)row.s[c]=row.s[g.c1]}}});return}
  if(g.r1===g.r2){C.toast('Selecione a célula de origem e as de baixo.');return}
  change(d=>{const srow=rowAt(g.r1);for(let r=Math.max(g.r1+1,2);r<=g.r2;r++){const row=rowAt(r);for(let c=g.c1;c<=g.c2;c++){const v=c===5?srow.fx:srow.v[c];const nv2=isF(v)?shiftF(v,r-g.r1,0):v;if(c===5){if(nv2===''||nv2==null)delete row.fx;else row.fx=nv2}else row.v[c]=nv2??'';if(srow.s){if(!row.s)row.s=Array(NC).fill(9);row.s[c]=srow.s[c]}}}})}

/* notas e links */
function editNote(){const row=rowAt(sel.r);const cur=(row.nt&&row.nt[sel.c])||'';
  C.modal({title:'Nota em '+colName(sel.c)+(sel.r+1),sub:'A nota aparece ao parar o mouse sobre a célula (marcada com um triângulo no canto).',body:'<textarea class="inp" id="ssNote" rows="4">'+esc(cur)+'</textarea>',
    foot:(cur?'<button class="btn danger" id="ssNoteDel" style="margin-right:auto">Excluir nota</button>':'')+'<button class="btn" data-close>Cancelar</button><button class="btn primary" id="ssNoteOk">Salvar</button>'});
  const r=sel.r,c=sel.c;const setN=t=>{C.hide('ovGen');change(d=>{const rw=rowAt(r);if(t){rw.nt=rw.nt||{};rw.nt[c]=t}else if(rw.nt){delete rw.nt[c];if(!Object.keys(rw.nt).length)delete rw.nt}})};
  $('ssNoteOk').onclick=()=>setN($('ssNote').value.trim());if($('ssNoteDel'))$('ssNoteDel').onclick=()=>setN('')}
function editLink(){const cur=raw(sel.r,sel.c);
  C.modal({title:'Inserir link em '+colName(sel.c)+(sel.r+1),body:'<label class="f">Link<input class="inp" id="ssLink" placeholder="https://…" value="'+esc(/^https?:/i.test(cur)?cur:'')+'"></label>',foot:'<button class="btn" data-close>Cancelar</button><button class="btn primary" id="ssLinkOk">Aplicar</button>'});
  const r=sel.r,c=sel.c;$('ssLinkOk').onclick=()=>{let u=$('ssLink').value.trim();if(u&&!/^https?:\/\//i.test(u))u='https://'+u;C.hide('ovGen');setCells([[r,c,u]])}}
function openLinkAt(r,c){const t=shown(r,c);if(/^https?:\/\/\S+$/i.test(t)){const a=document.createElement('a');a.href=t;a.target='_blank';a.rel='noopener';document.body.appendChild(a);a.click();a.remove()}}

/* localizar e substituir */
function openFind(replace){if(!root)return;closeFind();const box=document.createElement('div');box.className='ss-find';
  box.innerHTML='<div class="row"><input id="fdQ" placeholder="Localizar na planilha" autocomplete="off"><span id="fdN"></span><button data-fd="prev" title="Anterior">▲</button><button data-fd="next" title="Próximo">▼</button><button data-fd="more" title="Substituir e opções">⋮</button><button data-fd="close" title="Fechar">✕</button></div>'+
    '<div class="more"'+(replace?'':' hidden')+'><input id="fdR" placeholder="Substituir por" autocomplete="off"><label><input type="checkbox" id="fdCase"> Diferenciar maiúsculas</label><label><input type="checkbox" id="fdWhole"> Célula inteira</label><label><input type="checkbox" id="fdF"> Pesquisar também nas fórmulas</label>'+
    '<div class="btns"><button data-fd="rep">Substituir</button><button data-fd="repall">Substituir tudo</button></div></div>';
  root.querySelector('.ssx').appendChild(box);findUI={box,hits:[],i:-1};
  const q=box.querySelector('#fdQ');q.value=findUI.q||'';q.focus();q.oninput=()=>findRun(true);
  q.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();findStep(e.shiftKey?-1:1)}else if(e.key==='Escape'){closeFind();grid.focus()}};
  for(const id of['fdCase','fdWhole','fdF'])box.querySelector('#'+id).onchange=()=>findRun(true);
  box.onclick=e=>{const b=e.target.closest('[data-fd]');if(!b)return;const k=b.dataset.fd;if(k==='close'){closeFind();grid.focus();return}if(k==='more'){box.querySelector('.more').hidden=!box.querySelector('.more').hidden;return}
    if(k==='next')findStep(1);else if(k==='prev')findStep(-1);else if(k==='rep')replaceOne();else if(k==='repall')replaceAll()}}
function closeFind(){if(findUI){findUI.box.remove();findUI=null}if(grid)for(const td of grid.querySelectorAll('.ss-hit'))td.classList.remove('ss-hit')}
function findOpts(){const b=findUI.box;return{q:b.querySelector('#fdQ').value,cs:b.querySelector('#fdCase').checked,whole:b.querySelector('#fdWhole').checked,f:b.querySelector('#fdF').checked}}
function matches(text,o){if(!o.q)return false;const a=o.cs?text:C.norm(text),b=o.cs?o.q:C.norm(o.q);return o.whole?a===b:a.includes(b)}
function findRun(jump){if(!findUI)return;const o=findOpts();calc();const hits=[];if(o.q)for(let r=0;r<nRows();r++){if(rowHidden(r))continue;for(let c=0;c<NC;c++){const t=shown(r,c);const rw=o.f?raw(r,c):'';if(matches(t,o)||(o.f&&isF(rw)&&matches(rw,o)))hits.push([r,c])}}
  findUI.hits=hits;for(const td of grid.querySelectorAll('.ss-hit'))td.classList.remove('ss-hit');for(const[r,c]of hits){const td=cellEl(r,c);if(td)td.classList.add('ss-hit')}
  if(jump){findUI.i=-1;if(hits.length)findStep(1)}else findLabel()}
function findLabel(){const n=findUI.box.querySelector('#fdN');n.textContent=findUI.hits.length?(findUI.i+1)+' de '+findUI.hits.length:(findOpts().q?'0 de 0':'')}
function findStep(d){if(!findUI||!findUI.hits.length){findLabel();return}const L=findUI.hits.length;let i=findUI.i;
  if(i<0){i=findUI.hits.findIndex(([r,c])=>r>sel.r||(r===sel.r&&c>=sel.c));if(i<0)i=0;if(d<0)i=(i-1+L)%L}else i=(i+d+L)%L;findUI.i=i;const[r,c]=findUI.hits[i];setSel(r,c);reveal();findLabel()}
function replIn(text,o,rep){if(o.whole)return rep;const re=new RegExp(o.q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),o.cs?'g':'gi');return text.replace(re,()=>rep)}
function replaceOne(){if(!findUI)return;const o=findOpts();if(!o.q)return;const rep=findUI.box.querySelector('#fdR').value;if(findUI.i<0)findStep(1);if(findUI.i<0)return;const[r,c]=findUI.hits[findUI.i];
  const cur=raw(r,c);const base=isF(cur)&&!o.f?shown(r,c):cur;if(!matches(base,o)&&!matches(cur,o))return;setCells([[r,c,replIn(isF(cur)&&o.f?cur:base,o,rep)]]);findRun(false);findStep(0)}
function replaceAll(){if(!findUI)return;const o=findOpts();if(!o.q)return;const rep=findUI.box.querySelector('#fdR').value;findRun(false);const list=[];
  for(const[r,c]of findUI.hits){const cur=raw(r,c);if(r>=2&&c===5&&!isF(rowAt(r).fx))continue;const base=isF(cur)?(o.f?cur:null):cur;if(base==null||!matches(base,o)&&!(o.whole?false:C.norm(base).includes(C.norm(o.q))))continue;list.push([r,c,replIn(base,o,rep)])}
  if(list.length){setCells(list);C.toast(list.length+(list.length>1?' ocorrências substituídas':' ocorrência substituída'),'Desfazer',doUndo)}else C.toast('Nada para substituir');findRun(false)}

/* imprimir e baixar */
function sheetHTML(){calc();let h='<table style="border-collapse:collapse;font:10pt Arial,sans-serif">';
  for(let r=0;r<nRows();r++){if(rowHidden(r))continue;const row=rowAt(r);h+='<tr>';for(let c=0;c<NC;c++){const m=mergeAt(r,c);if(m&&(m.r!==r||m.c!==c))continue;
    const v=r<2?row.v[c]:val(r,c);h+='<td'+(m?' colspan="'+m.cs+'" rowspan="'+m.rs+'"':'')+' style="border:1px solid #000;padding:2px 4px;white-space:nowrap;'+css(st(row.s?row.s[c]:null),v,r,c)+(r>=2&&c===6&&CONTAS[row.v[6]]?';background:'+CONTAS[row.v[6]]:'')+'">'+esc(shown(r,c))+'</td>'}h+='</tr>'}
  return h+'</table>'}
function printSheet(){const html='<div style="background:#fff;color:#000;padding:0"><h2 style="font:700 14pt Arial;margin:0 0 8px">FP Head Comunicação · Caixa</h2>'+sheetHTML()+'</div><style>@page{size:landscape;margin:10mm}</style>';
  if(C.CTX)C.CTX.print(html);else window.print()}
let dlApi=null;
async function saveBlob(name,blob){try{if(!dlApi&&window.claude&&window.claude.use)dlApi=await window.claude.use('downloads');if(dlApi){const r=await dlApi.save({filename:name,data:blob});if(r&&r.status==='saved')C.toast('Arquivo salvo: '+name);return}}catch(e){if(e&&e.code==='declined')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}
function downloadCSV(){calc();const q=s=>/[;"\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;const lines=[];for(let r=0;r<nRows();r++){const line=[];for(let c=0;c<NC;c++)line.push(q(shown(r,c)));lines.push(line.join(';'))}
  saveBlob('Caixa FP Head - '+C.today()+'.csv',new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/csv'}))}
function downloadXLS(){/* planilha que o Excel e o Google Planilhas abrem, com cores e negrito */
  saveBlob('Caixa FP Head - '+C.today()+'.xls',new Blob(['<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"><!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>Caixa</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]--></head><body>'+sheetHTML()+'</body></html>'],{type:'application/vnd.ms-excel'}))}

/* ---------- menus ---------- */
function closeMenu(){if(menu){menu.remove();menu=null}if(root)for(const b of root.querySelectorAll('[data-menu][aria-expanded=true],[data-dd][aria-expanded=true]'))b.setAttribute('aria-expanded','false')}
function openMenu(x,y,html,kind){closeMenu();menu=document.createElement('div');menu.className='ss-menu';menu.innerHTML=html;if(kind)menu.dataset.kind=kind;document.body.appendChild(menu);
  const w=menu.offsetWidth,h=menu.offsetHeight;menu.style.left=Math.max(6,Math.min(x,innerWidth-w-6))+'px';menu.style.top=Math.max(6,Math.min(y,innerHeight-h-6))+'px';
  menu.addEventListener('click',onMenu)}
const mi=(cmd,label,kbd,dis)=>'<button data-m="'+cmd+'"'+(dis?' disabled':'')+'><span>'+label+'</span>'+(kbd?'<kbd>'+kbd+'</kbd>':'')+'</button>';
const HR='<hr>';
function menuHTML(k){const g=rng();const nr=Math.max(1,g.r2-Math.max(g.r1,2)+1);const nc=g.c2-g.c1+1;const s=sOf(sel.r,sel.c);
  switch(k){
    case 'arquivo':return mi('print','Imprimir / salvar PDF','Ctrl+P')+mi('xls','Baixar como Excel (.xls)')+mi('csv','Baixar como CSV (.csv)')+HR+mi('origem','Abrir a planilha de origem no Google');
    case 'editar':return mi('undo','Desfazer','Ctrl+Z',!undo.length)+mi('redo','Refazer','Ctrl+Y',!redo.length)+HR+mi('cut','Recortar','Ctrl+X')+mi('copy','Copiar','Ctrl+C')+mi('paste','Colar','Ctrl+V')+mi('pastevals','Colar somente valores','Ctrl+Shift+V')+HR+
      mi('selall','Selecionar tudo','Ctrl+A')+mi('filldown','Preencher para baixo','Ctrl+D')+mi('fillright','Preencher à direita','Ctrl+R')+HR+mi('find','Localizar','Ctrl+F')+mi('replace','Localizar e substituir','Ctrl+H')+HR+
      mi('clear','Excluir valores','Delete')+mi('del-rows','Excluir '+(nr>1?nr+' linhas':'linha '+(Math.max(g.r1,2)+1)))+mi('del-cols','Excluir '+(nc>1?'colunas '+colName(g.c1)+'–'+colName(g.c2):'coluna '+colName(g.c1)),'',g.c1<BASE_NC)+mi('delnote','Excluir nota','',!(rowAt(sel.r).nt&&rowAt(sel.r).nt[sel.c]));
    case 'ver':return '<div class="ss-sub">Congelar linhas</div>'+[0,1,2].map(n=>mi('frr:'+n,(W.fr===n?'✓ ':'')+(n===0?'Nenhuma linha':n===1?'1 linha':'2 linhas'))).join('')+mi('frr:'+(sel.r+1),(W.fr===sel.r+1&&sel.r>1?'✓ ':'')+'Até a linha atual ('+(sel.r+1)+')')+
      '<div class="ss-sub">Congelar colunas</div>'+[0,1,2].map(n=>mi('frc:'+n,(W.fc===n?'✓ ':'')+(n===0?'Nenhuma coluna':n===1?'1 coluna':'2 colunas'))).join('')+mi('frc:'+(sel.c+1),(W.fc===sel.c+1&&sel.c>1?'✓ ':'')+'Até a coluna atual ('+colName(sel.c)+')')+HR+
      mi('grid',(W.grid?'✓ ':'')+'Linhas de grade')+mi('fxbar',(root.querySelector('#ssFxBar').hidden?'':'✓ ')+'Barra de fórmulas')+HR+[50,75,90,100,125,150,200].map(z=>mi('zoom:'+z,(W.zoom===z?'✓ ':'')+'Zoom '+z+'%')).join('')+HR+mi('unhideall','Mostrar todas as linhas ocultas');
    case 'inserir':return mi('ins-above','Inserir '+nr+(nr>1?' linhas':' linha')+' acima')+mi('ins-below','Inserir '+nr+(nr>1?' linhas':' linha')+' abaixo')+mi('ins-left','Inserir '+nc+(nc>1?' colunas':' coluna')+' à esquerda')+mi('ins-right','Inserir '+nc+(nc>1?' colunas':' coluna')+' à direita')+HR+
      mi('today','Data de hoje','Ctrl+;')+mi('fnmenu','Função…')+mi('link','Link','Ctrl+K')+mi('note','Nota','Shift+F2')+HR+mi('addrows','10 linhas no fim');
    case 'formatar':return '<div class="ss-sub">Número</div>'+mi('nf:auto','Automático')+mi('nf:num','Número  1.000,12')+mi('nf:cur','Moeda  R$ 1.000,12','Ctrl+Shift+4')+mi('nf:pct','Porcentagem  10,12%','Ctrl+Shift+5')+mi('nf:sci','Científico  1,01E+03')+mi('nf:date','Data  26/11/2026')+mi('nf:text','Texto simples')+
      mi('dec+','Aumentar casas decimais')+mi('dec-','Diminuir casas decimais')+HR+'<div class="ss-sub">Texto</div>'+mi('bold',(s.b?'✓ ':'')+'Negrito','Ctrl+B')+mi('italic',(s.i?'✓ ':'')+'Itálico','Ctrl+I')+mi('underline',(s.u?'✓ ':'')+'Sublinhado','Ctrl+U')+mi('strike',(s.k?'✓ ':'')+'Tachado','Alt+Shift+5')+
      mi('fs+','Aumentar tamanho da fonte','Ctrl+Shift+.')+mi('fs-','Diminuir tamanho da fonte','Ctrl+Shift+,')+HR+'<div class="ss-sub">Alinhamento</div>'+mi('al-left','Esquerda','Ctrl+Shift+L')+mi('al-center','Centro','Ctrl+Shift+E')+mi('al-right','Direita','Ctrl+Shift+R')+
      mi('va-top','Em cima')+mi('va-middle','No meio')+mi('va-bottom','Embaixo')+HR+mi('wr:overflow','Quebra: transbordar')+mi('wr:wrap','Quebra: quebrar texto')+mi('wr:clip','Quebra: cortar')+HR+
      mi('merge:all','Mesclar tudo')+mi('merge:h','Mesclar horizontalmente')+mi('merge:v','Mesclar verticalmente')+mi('merge:un','Desfazer mesclagem')+HR+mi('bd:all','Bordas: todas (pretas)')+mi('bd:thick','Bordas: grossas')+mi('bd:bottom','Borda inferior grossa')+mi('bd:none','Sem bordas (só a grade)')+HR+mi('clearfmt','Limpar formatação','Ctrl+\\');
    case 'dados':return mi('sortaz:'+sel.c,'Classificar planilha pela coluna '+colName(sel.c)+' (A → Z)')+mi('sortza:'+sel.c,'Classificar planilha pela coluna '+colName(sel.c)+' (Z → A)')+HR+
      mi('sortselaz:'+sel.c,'Classificar intervalo selecionado (A → Z)','',g.r2-g.r1<1)+mi('sortselza:'+sel.c,'Classificar intervalo selecionado (Z → A)','',g.r2-g.r1<1)+HR+mi('filter',(W.filt?'Remover filtro':'Criar um filtro'))+mi('clearfilt','Mostrar tudo (limpar filtros)','',!(W.filt&&W.filt.on))+HR+
      mi('hiderows','Ocultar '+(nr>1?nr+' linhas':'linha '+(Math.max(g.r1,2)+1)))+mi('unhideall','Mostrar linhas ocultas')+HR+mi('report','📊 Gastos por mês e categoria');
    case 'ajuda':return mi('keys','Atalhos do teclado','Ctrl+/')+mi('fnlist','Lista de funções');
  }}
function ddHTML(k){const s=sOf(sel.r,sel.c);
  switch(k){
    case 'zoom':return[50,75,90,100,125,150,200].map(z=>mi('zoom:'+z,(W.zoom===z?'✓ ':'')+z+'%')).join('');
    case 'nf':return menuHTML('formatar').split('<hr>')[0];
    case 'font':return FONTS.map(f=>'<button data-m="font:'+f+'" style="font-family:\''+f+'\'"><span>'+((s.ff||'Arial')===f?'✓ ':'')+f+'</span></button>').join('');
    case 'tcolor':return '<div class="ss-pal">'+TXT.map(c=>'<button class="sw" data-m="fc:'+c+'" style="background:'+c+'" aria-label="'+c+'"></button>').join('')+'</div><div class="ss-cust"><label>Personalizada <input type="color" data-cc="fc" value="'+(s.fc||'#000000')+'"></label></div>';
    case 'fill':return '<div class="ss-pal"><button class="ss-none" data-m="bg:#ffffff">Nenhum</button>'+FILL.map(c=>'<button class="sw" data-m="bg:'+c+'" style="background:'+c+'" aria-label="'+c+'"></button>').join('')+'</div><div class="ss-cust"><label>Personalizada <input type="color" data-cc="bg" value="'+(s.bg||'#ffffff')+'"></label></div>';
    case 'border':return mi('bd:all','Todas as bordas (pretas)')+mi('bd:thick','Bordas grossas')+mi('bd:bottom','Borda inferior grossa')+mi('bd:none','Sem bordas');
    case 'merge':return mi('merge:all','Mesclar tudo')+mi('merge:h','Mesclar horizontalmente')+mi('merge:v','Mesclar verticalmente')+mi('merge:un','Desfazer mesclagem');
    case 'align':return mi('al-left','Esquerda','Ctrl+Shift+L')+mi('al-center','Centro','Ctrl+Shift+E')+mi('al-right','Direita','Ctrl+Shift+R');
    case 'valign':return mi('va-top','Em cima')+mi('va-middle','No meio')+mi('va-bottom','Embaixo');
    case 'wrap':return mi('wr:overflow','Transbordar')+mi('wr:wrap','Quebrar texto')+mi('wr:clip','Cortar');
    case 'fn':return mi('autosum','Σ Soma automática da seleção','Alt+=')+HR+FNHELP.slice(0,12).map(f=>mi('fn:'+f[0],f[0]+' <small>'+esc(f[2])+'</small>')).join('')+mi('fnlist','Mais funções…');
  }}
function ctxMenu(x,y,kind){const g=rng();const nr=Math.max(1,g.r2-Math.max(g.r1,2)+1);const nc=g.c2-g.c1+1;const t=shown(sel.r,sel.c);
  if(kind==='col')return openMenu(x,y,mi('cut','Recortar','Ctrl+X')+mi('copy','Copiar','Ctrl+C')+mi('paste','Colar','Ctrl+V')+HR+mi('ins-left','Inserir '+nc+(nc>1?' colunas':' coluna')+' à esquerda')+mi('ins-right','Inserir '+nc+(nc>1?' colunas':' coluna')+' à direita')+
    mi('del-cols','Excluir '+(nc>1?'colunas':'coluna'),'',g.c1<BASE_NC)+mi('clear','Limpar coluna')+HR+mi('sortaz:'+g.c1,'Classificar planilha de A a Z')+mi('sortza:'+g.c1,'Classificar planilha de Z a A')+HR+mi('frc:'+(g.c1+1),'Congelar até a coluna '+colName(g.c1)));
  if(kind==='row')return openMenu(x,y,mi('cut','Recortar','Ctrl+X')+mi('copy','Copiar','Ctrl+C')+mi('paste','Colar','Ctrl+V')+HR+mi('ins-above','Inserir '+nr+(nr>1?' linhas':' linha')+' acima')+mi('ins-below','Inserir '+nr+(nr>1?' linhas':' linha')+' abaixo')+
    mi('del-rows','Excluir '+(nr>1?nr+' linhas':'linha'))+mi('clear','Limpar linha')+mi('hiderows','Ocultar '+(nr>1?'linhas':'linha'))+HR+mi('frr:'+(g.r2+1),'Congelar até a linha '+(g.r2+1)));
  openMenu(x,y,mi('cut','Recortar','Ctrl+X')+mi('copy','Copiar','Ctrl+C')+mi('paste','Colar','Ctrl+V')+mi('pastevals','Colar somente valores','Ctrl+Shift+V')+HR+
    mi('ins-above','Inserir '+nr+(nr>1?' linhas':' linha')+' acima')+mi('ins-below','Inserir '+nr+(nr>1?' linhas':' linha')+' abaixo')+mi('ins-right','Inserir coluna à direita')+mi('del-rows','Excluir '+(nr>1?'linhas '+(Math.max(g.r1,2)+1)+' – '+(g.r2+1):'linha '+(g.r1+1)))+HR+
    mi('clear','Excluir valores','Delete')+mi('clearfmt','Limpar formatação','Ctrl+\\')+HR+(/^https?:\/\//i.test(t)?mi('openlink','Abrir link'):'')+mi('link','Inserir link','Ctrl+K')+mi('note',(rowAt(sel.r).nt&&rowAt(sel.r).nt[sel.c]?'Editar nota':'Inserir nota'),'Shift+F2')+HR+mi('bold','Negrito','Ctrl+B')+mi('filldown','Preencher para baixo','Ctrl+D'))}
function onMenu(e){const b=e.target.closest('button');if(!b||b.disabled)return;
  if(b.dataset.cat!==undefined){const v=b.dataset.cat;closeMenu();if(v==='__new'){startEdit('',false);return}const g=rng();const list=[];for(let r=Math.max(g.r1,2);r<=g.r2;r++)list.push([r,7,v]);if(list.length)setCells(list);grid.focus({preventScroll:true});return}
  if(b.dataset.conta!==undefined){const v=b.dataset.conta;closeMenu();const g=rng();const list=[];for(let r=Math.max(g.r1,2);r<=g.r2;r++)list.push([r,6,v]);if(list.length)setCells(list);grid.focus({preventScroll:true});return}
  const m=b.dataset.m;if(!m)return;closeMenu();cmd(m);
}
async function readClip(){try{if(navigator.clipboard&&navigator.clipboard.readText)return await navigator.clipboard.readText()}catch(e){}return null}
function cmd(m){if(!W)return;const[k,arg]=m.includes(':')?[m.slice(0,m.indexOf(':')),m.slice(m.indexOf(':')+1)]:[m,''];
  if(editing){const ed=edInput();commit(ed?ed.value:'',true)}
  switch(k){
    case 'undo':doUndo();break;case 'redo':doRedo();break;case 'print':printSheet();break;case 'csv':downloadCSV();break;case 'xls':downloadXLS();break;
    case 'origem':{const a=root.querySelector('.ssx-src');if(a)a.click();break}
    case 'copy':case 'cut':{const t=copySel(k==='cut');(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>C.toast(k==='cut'?'Recortado. Cole onde quiser.':'Copiado')).catch(()=>C.toast(k==='cut'?'Recortado. Use Ctrl+V para colar.':'Copiado na Central. Use Ctrl+V para colar aqui.'));break}
    case 'paste':case 'pastevals':readClip().then(t=>{if(t!=null&&clip&&t===clip.text)pasteClip(k==='pastevals');else if(t!=null&&t!=='')pasteText(t);else if(clip)pasteClip(k==='pastevals');else C.toast('Use Ctrl+V para colar')});break;
    case 'selall':sel={r:0,c:0,r2:nRows()-1,c2:MC()};paintSel();break;
    case 'filldown':fillDown(false);break;case 'fillright':fillDown(true);break;
    case 'find':openFind(false);return;case 'replace':openFind(true);return;
    case 'clear':clearRange();break;case 'del-rows':deleteRows();break;case 'del-cols':deleteCols();break;
    case 'ins-above':insertRows(false);break;case 'ins-below':insertRows(true);break;case 'ins-left':insertCols(false);break;case 'ins-right':insertCols(true);break;
    case 'addrows':addRows(10);break;case 'addrow':addRows(1);setSel(nRows()-1,0);reveal();break;
    case 'note':editNote();return;case 'delnote':change(d=>{const rw=rowAt(sel.r);if(rw.nt)delete rw.nt[sel.c]});break;
    case 'link':editLink();return;case 'openlink':openLinkAt(sel.r,sel.c);break;
    case 'today':setCells([[sel.r,sel.c,todayDMY()]]);break;
    case 'bold':toggleStyle('b');break;case 'italic':toggleStyle('i');break;case 'underline':toggleStyle('u');break;case 'strike':toggleStyle('k');break;
    case 'fs+':fontSize(1);break;case 'fs-':fontSize(-1);break;case 'size':fontSize(0,+arg);break;
    case 'font':styleRange(()=>({ff:arg==='Arial'?'':arg}));break;
    case 'fc':styleRange(()=>({fc:arg}));break;case 'bg':styleRange(()=>({bg:arg||'#ffffff'}));break;
    case 'al-left':case 'al-center':case 'al-right':styleRange(()=>({al:k.slice(3)}));break;
    case 'va-top':case 'va-middle':case 'va-bottom':styleRange(()=>({va:k==='va-middle'?'':k.slice(3)}));break;
    case 'wr':styleRange(()=>({wr:arg==='overflow'?'':arg}));break;
    case 'nf':styleRange(()=>({nf:arg==='auto'?'':arg,dec:arg==='auto'?'':undefined}));break;
    case 'dec+':decimals(1);break;case 'dec-':decimals(-1);break;
    case 'merge':merge(arg);break;case 'bd':styleRange(()=>({bd:arg==='all'?'':arg}));break;
    case 'clearfmt':clearFormat();break;
    case 'sortaz':sortRows(+arg,true,false);break;case 'sortza':sortRows(+arg,false,false);break;
    case 'sortselaz':sortRows(+arg,true,true);break;case 'sortselza':sortRows(+arg,false,true);break;
    case 'filter':toggleFilter();break;case 'clearfilt':change(d=>{d.filt.ex={}});break;
    case 'hiderows':{const g=rng();if(g.r2<2){C.toast('O cabeçalho não pode ser ocultado.');break}change(d=>{for(let r=Math.max(g.r1,2);r<=g.r2;r++)rowAt(r).h=1});break}
    case 'unhideall':change(d=>{for(const row of d.rows)delete row.h});break;
    case 'frr':change(d=>{d.fr=Math.max(0,Math.min(+arg,10))});break;
    case 'frc':change(d=>{d.fc=Math.max(0,Math.min(+arg,6))});break;
    case 'grid':W.grid=!W.grid;saveView();draw();break;
    case 'fxbar':{const b=root.querySelector('#ssFxBar');b.hidden=!b.hidden;break}
    case 'zoom':W.zoom=+arg||100;saveView();draw();break;
    case 'autosum':autoSum();break;
    case 'fn':insertFn(arg);return;case 'fnmenu':case 'fnlist':fnList();return;
    case 'keys':keysHelp();return;case 'report':openReport();return;
  }
  if(grid)grid.focus({preventScroll:true});
}
function autoSum(){const g=rng();if(g.r1===g.r2&&g.c1===g.c2){/* procura números acima */let r=sel.r-1;while(r>=2&&isNum(val(r,sel.c)))r--;if(r<sel.r-1){setCells([[sel.r,sel.c,'=SOMA('+colName(sel.c)+(r+2)+':'+colName(sel.c)+sel.r+')']]);return}startEdit('=SOMA(',true);return}
  const list=[];if(g.r2>g.r1){for(let c=g.c1;c<=g.c2;c++)list.push([g.r2+1,c,'=SOMA('+colName(c)+(g.r1+1)+':'+colName(c)+(g.r2+1)+')'])}else for(let r=g.r1;r<=g.r2;r++)list.push([r,g.c2+1,'=SOMA('+colName(g.c1)+(r+1)+':'+colName(g.c2)+(r+1)+')']);
  if(g.r2+1>=nRows())addRows(1);setCells(list.filter(x=>x[1]<NC&&x[1]!==5))}
function insertFn(name){const g=rng();if(!(g.r1===g.r2&&g.c1===g.c2)){startEdit('='+name+'('+colName(g.c1)+(g.r1+1)+':'+colName(g.c2)+(g.r2+1)+')',true);return}startEdit('='+name+'(',true)}
function fnList(){C.modal({wide:true,title:'Funções',sub:'Escreva = na célula e o nome da função. Separe os argumentos com ponto e vírgula, como no Google Planilhas em português.',body:
  '<div class="ss-fnl">'+FNHELP.map(f=>'<button data-fni="'+f[0]+'"><b>'+f[0]+'</b><code>'+esc(f[1])+'</code><span>'+esc(f[2])+'</span></button>').join('')+'</div><p class="note">Também funciona: + − * / ^ (potência), & (juntar textos), comparações = &lt;&gt; &lt; &gt; &lt;= &gt;=, referências como D5, $D$5, D3:D20 e colunas inteiras D:D. F4 alterna entre referência fixa e relativa.</p>'});
  $('gen').querySelector('.ss-fnl').onclick=e=>{const b=e.target.closest('[data-fni]');if(!b)return;C.hide('ovGen');setTimeout(()=>insertFn(b.dataset.fni),50)}}
function keysHelp(){const K=[['Ctrl+Z / Ctrl+Y','Desfazer / refazer'],['Ctrl+C / X / V','Copiar / recortar / colar'],['Ctrl+Shift+V','Colar somente valores'],['Ctrl+F / Ctrl+H','Localizar / substituir'],['Ctrl+B / I / U','Negrito / itálico / sublinhado'],['Alt+Shift+5','Tachado'],
  ['Ctrl+Shift+4 / 5 / 1','Moeda / porcentagem / número'],['Ctrl+Shift+L / E / R','Alinhar à esquerda / centro / direita'],['Ctrl+\\','Limpar formatação'],['Ctrl+D / Ctrl+R','Preencher para baixo / à direita'],['Ctrl+;','Data de hoje'],
  ['Ctrl+K','Inserir link'],['Shift+F2','Inserir nota'],['Alt+=','Soma automática'],['F2 ou Enter','Editar a célula'],['F4 (editando)','Fixar referência ($)'],['Ctrl+setas','Ir até o fim dos dados'],['Ctrl+Home / End','Início / fim da planilha'],
  ['Shift+Espaço / Ctrl+Espaço','Selecionar linha / coluna'],['Ctrl+A','Selecionar tudo'],['PageUp / PageDown','Rolar a tela'],['Ctrl+P','Imprimir'],['Ctrl+Alt+= / Ctrl+Alt+−','Inserir / excluir linhas'],['Ctrl+/','Esta lista']];
  C.modal({title:'Atalhos do teclado',body:'<div class="ss-keys">'+K.map(([a,b])=>'<kbd>'+esc(a)+'</kbd><span>'+esc(b)+'</span>').join('')+'</div><p class="note">No Mac use ⌘ no lugar de Ctrl. Arraste o quadradinho azul no canto da seleção para preencher séries (datas, números e fórmulas).</p>'})}

/* ---------- eventos ---------- */
function bind(){
  const tbar=root.querySelector('.ssx-tb');
  tbar.addEventListener('click',e=>{const b=e.target.closest('[data-cmd],[data-dd]');if(!b)return;if(b.dataset.cmd){cmd(b.dataset.cmd);return}
    const k=b.dataset.dd;if(menu&&menu.dataset.kind===k){closeMenu();return}const r=b.getBoundingClientRect();openMenu(r.left,r.bottom+4,ddHTML(k),k);b.setAttribute('aria-expanded','true');bindCustom()});
  const fsz=$('ssSize');fsz.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const n=Math.max(6,Math.min(72,parseInt(fsz.value)||10));cmd('size:'+n)}});
  fsz.addEventListener('focus',()=>{const r=fsz.getBoundingClientRect();openMenu(r.left,r.bottom+4,SIZES.map(n=>mi('size:'+n,String(n))).join(''),'size')});
  root.querySelector('.ssx-menus').addEventListener('click',e=>{const b=e.target.closest('[data-menu]');if(!b)return;const k=b.dataset.menu;if(menu&&menu.dataset.kind==='m-'+k){closeMenu();return}const r=b.getBoundingClientRect();openMenu(r.left,r.bottom+2,menuHTML(k),'m-'+k);b.setAttribute('aria-expanded','true')});
  root.querySelector('.ssx-menus').addEventListener('mouseover',e=>{const b=e.target.closest('[data-menu]');if(!b||!menu||!/^m-/.test(menu.dataset.kind||'')||menu.dataset.kind==='m-'+b.dataset.menu)return;const r=b.getBoundingClientRect();const k=b.dataset.menu;openMenu(r.left,r.bottom+2,menuHTML(k),'m-'+k);b.setAttribute('aria-expanded','true')});
  root.querySelector('.ssx-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-cmd]');if(b){cmd(b.dataset.cmd);return}
    if(e.target.closest('#ssStat')){const s=selStats();if(!s)return;const r=e.target.getBoundingClientRect();openMenu(r.left,r.top-10-STATS.length*36,STATS.map(([k,l])=>'<button data-st="'+k+'"><span>'+(k===statK?'<b>':'')+l+': '+(k.startsWith('count')?s[k]:fmtF(s[k]))+(k===statK?'</b>':'')+'</span></button>').join(''),'stat');
      menu.onclick=ev=>{const x=ev.target.closest('[data-st]');if(x){statK=x.dataset.st;closeMenu();statBar()}}}});
  grid.addEventListener('click',e=>{const b=e.target.closest('[data-cmd]');if(b){cmd(b.dataset.cmd);return}const u=e.target.closest('[data-unhide]');if(u){const[a,z]=u.dataset.unhide.split('-').map(Number);
    if(W.filt&&W.filt.on&&!rowAt(a).h){change(d=>{d.filt.ex={}});return}change(d=>{for(let r=a;r<=z;r++)if(r>=2)delete rowAt(r).h});return}
    const fb=e.target.closest('[data-fbtn]');if(fb){e.stopPropagation();filterMenu(+fb.dataset.fbtn,fb);return}});
  grid.addEventListener('mousedown',e=>{if(!editing)return;const td=e.target.closest('td[data-r]');const ed=edInput();if(td&&ed&&!td.contains(ed)&&insertable(ed))e.preventDefault()});
  grid.addEventListener('pointerdown',e=>{
    if(e.target.closest('.ss-fh')){startFill(e);return}
    if(e.target.closest('[data-fbtn],[data-unhide],[data-cmd]'))return;
    const rz=e.target.closest('[data-rz]');if(rz){startResize(e,+rz.dataset.rz);return}
    if(editing&&e.target.closest('.ss-edit'))return;
    const td=e.target.closest('td[data-r]');const rh=e.target.closest('th[data-row]');const ch=e.target.closest('th[data-col]');
    if(!td&&!rh&&!ch)return;if(e.button===2&&td&&inRange(+td.dataset.r,+td.dataset.c))return;
    if(editing&&td&&e.pointerType==='mouse'){const ed=edInput();if(ed&&insertable(ed)){const r=+td.dataset.r,c=+td.dataset.c;insertRef(ed,r,c,r,c);editing.ri.r0=r;editing.ri.c0=c;refDrag=true;return}}
    if(editing){const ed=edInput();commit(ed?ed.value:'',true)}
    closeMenu();
    if(td){const r=+td.dataset.r,c=+td.dataset.c;if((e.ctrlKey||e.metaKey)&&/^https?:\/\//i.test(shown(r,c))){openLinkAt(r,c);return}touchWas=e.pointerType!=='mouse'&&sel.r===r&&sel.c===c&&sel.r2===r&&sel.c2===c;setSel(r,c,e.shiftKey);drag=e.pointerType==='mouse'}
    else if(rh){const r=+rh.dataset.row;if(e.shiftKey){sel.r2=r;sel.c=0;sel.c2=MC()}else if(e.button===2&&r>=Math.min(sel.r,sel.r2)&&r<=Math.max(sel.r,sel.r2)&&sel.c===0&&sel.c2===MC()){}else sel={r,c:0,r2:r,c2:MC()};paintSel();drag=false}
    else if(ch){const c=+ch.dataset.col;if(e.shiftKey){sel.c2=c}else if(e.button===2&&c>=Math.min(sel.c,sel.c2)&&c<=Math.max(sel.c,sel.c2)&&sel.r===0){}else sel={r:0,c,r2:nRows()-1,c2:c};paintSel()}
    if(e.pointerType==='mouse'){e.preventDefault();grid.focus({preventScroll:true})}
  });
  grid.addEventListener('pointerover',e=>{const td=e.target.closest('td[data-r]');if(!td)return;
    if(refDrag&&editing&&editing.ri){const ed=edInput();if(ed)insertRef(ed,editing.ri.r0,editing.ri.c0,+td.dataset.r,+td.dataset.c,true);return}
    if(drag)setSel(+td.dataset.r,+td.dataset.c,true)});
  if(!bind.win){bind.win=1;window.addEventListener('pointerup',()=>{drag=false;refDrag=false;if(fillDrag)endFill()});
  window.addEventListener('pointermove',e=>{if(!fillDrag||!grid)return;const el=document.elementFromPoint(e.clientX,e.clientY);const td=el&&el.closest&&el.closest('td[data-r]');if(td&&grid.contains(td))fillOver(+td.dataset.r,+td.dataset.c);
    const gr=grid.getBoundingClientRect();if(e.clientY>gr.bottom-20)grid.scrollTop+=12;else if(e.clientY<gr.top+40)grid.scrollTop-=12});}
  grid.addEventListener('scroll',()=>{if(menu&&menu.dataset.kind&&/^(cat|conta)$/.test(menu.dataset.kind))closeMenu()},{passive:true});
  grid.addEventListener('click',e=>{const td=e.target.closest('td[data-r]');if(td&&touchWas&&!editing){touchWas=false;startEdit('',false)}});
  grid.addEventListener('dblclick',e=>{const td=e.target.closest('td[data-r]');if(td&&!editing)startEdit('',false)});
  grid.addEventListener('click',e=>{const td=e.target.closest('td[data-r][data-c="6"]');if(!td||editing||+td.dataset.r<2||e.shiftKey)return;const b=td.getBoundingClientRect();touchWas=false;
    openMenu(b.left,b.bottom+2,'<button data-conta="FP"><span>FP</span></button><button data-conta="Felipe"><span>Felipe</span></button><hr><button data-conta=""><span>Limpar</span></button>','conta')});
  grid.addEventListener('click',e=>{const td=e.target.closest('td[data-r][data-c="7"]');if(!td||editing||+td.dataset.r<2||e.shiftKey)return;const b=td.getBoundingClientRect();touchWas=false;const cur=rowAt(+td.dataset.r).v[7];
    const sug=cur?'':guessCat(rowAt(+td.dataset.r).v[1]);
    openMenu(b.left,b.bottom+2,'<div class="ss-cats">'+(sug?'<button data-cat="'+esc(sug)+'"><span>✨ '+esc(sug)+'</span><kbd>sugerida</kbd></button><hr>':'')+cats().map(c=>'<button data-cat="'+esc(c)+'"'+(c===cur?' class="on"':'')+'><span>'+esc(c)+'</span></button>').join('')+'</div><hr><button data-cat="__new"><span>Outra categoria… (digitar)</span></button><button data-cat=""><span>Limpar</span></button>','cat')});
  grid.addEventListener('contextmenu',e=>{const ch=e.target.closest('th[data-col]');const rh=e.target.closest('th[data-row]');const td=e.target.closest('td[data-r]');if(!ch&&!rh&&!td)return;e.preventDefault();ctxMenu(e.clientX,e.clientY,ch?'col':rh?'row':'cell')});
  grid.addEventListener('keydown',onKey);
  const fx=$('ssFx');
  fx.addEventListener('focus',()=>{if(editing)return;fx.value=raw(sel.r,sel.c);fx.dataset.orig=fx.value});
  fx.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const v=fx.value;fx.dataset.orig=v;if(v!==raw(sel.r,sel.c))setCells([[sel.r,sel.c,v]]);move(1,0);grid.focus({preventScroll:true})}
    else if(e.key==='Escape'){fx.value=fx.dataset.orig||'';grid.focus({preventScroll:true})}});
  fx.addEventListener('blur',()=>{if(editing)return;const v=fx.value;if(fx.dataset.orig!==undefined&&v!==fx.dataset.orig&&v!==raw(sel.r,sel.c))setCells([[sel.r,sel.c,v]]);delete fx.dataset.orig});
}
function bindCustom(){if(!menu)return;for(const inp of menu.querySelectorAll('[data-cc]')){inp.addEventListener('click',e=>e.stopPropagation());inp.addEventListener('change',()=>{const k=inp.dataset.cc,v=inp.value;closeMenu();cmd(k+':'+v)})}}
function insertRef(ed,r0,c0,r1,c1,update){const ref=(r0===r1&&c0===c1)?colName(c0)+(r0+1):colName(Math.min(c0,c1))+(Math.min(r0,r1)+1)+':'+colName(Math.max(c0,c1))+(Math.max(r0,r1)+1);
  const p=ed.selectionStart;let s0=p,e0=p;if(editing.ri&&(update||editing.ri.end===p)){s0=editing.ri.start;e0=editing.ri.end}
  ed.value=ed.value.slice(0,s0)+ref+ed.value.slice(e0);const np=s0+ref.length;ed.setSelectionRange(np,np);editing.ri={start:s0,end:np,r0,c0};$('ssFx').value=ed.value;ed.focus();
  for(const t of grid.querySelectorAll('.ss-refh'))t.classList.remove('ss-refh');for(let r=Math.min(r0,r1);r<=Math.max(r0,r1);r++)for(let c=Math.min(c0,c1);c<=Math.max(c0,c1);c++){const td=cellEl(r,c);if(td)td.classList.add('ss-refh')}}
function startFill(e){e.preventDefault();e.stopPropagation();const g=rng();fillDrag={g,t:{...g}};grid.setPointerCapture&&0}
function fillOver(r,c){const g=fillDrag.g;let t;const dr=r>g.r2?r-g.r2:r<g.r1?r-g.r1:0,dc=c>g.c2?c-g.c2:c<g.c1?c-g.c1:0;
  if(Math.abs(dr)>=Math.abs(dc)&&dr)t={r1:Math.min(g.r1,r),r2:Math.max(g.r2,r),c1:g.c1,c2:g.c2};else if(dc)t={r1:g.r1,r2:g.r2,c1:Math.min(g.c1,c),c2:Math.max(g.c2,c)};else t={...g};
  fillDrag.t=t;for(const td of grid.querySelectorAll('.ss-fill'))td.classList.remove('ss-fill');for(let rr=t.r1;rr<=t.r2;rr++)for(let cc=t.c1;cc<=t.c2;cc++){const td=grid.querySelector('td[data-r="'+rr+'"][data-c="'+cc+'"]');if(td)td.classList.add('ss-fill')}}
function endFill(){const f=fillDrag;fillDrag=null;for(const td of grid.querySelectorAll('.ss-fill'))td.classList.remove('ss-fill');fillTo({r1:f.t.r1,r2:f.t.r2,c1:f.t.c1,c2:f.t.c2})}
const inRange=(r,c)=>{const g=rng();return r>=g.r1&&r<=g.r2&&c>=g.c1&&c<=g.c2};
function edge(r,c,dr,dc){/* Ctrl+seta: vai até o fim do bloco de dados */const filled=(rr,cc)=>{const v=rr<2?rowAt(rr).v[cc]:val(rr,cc);return v!==''&&v!=null};
  let rr=r,cc=c;const inb=(a,b)=>a>=0&&a<nRows()&&b>=0&&b<NC;const startF=filled(rr,cc)&&inb(rr+dr,cc+dc)&&filled(rr+dr,cc+dc);
  if(startF){while(inb(rr+dr,cc+dc)&&filled(rr+dr,cc+dc)){rr+=dr;cc+=dc}}else{rr+=dr;cc+=dc;while(inb(rr,cc)&&!filled(rr,cc)){rr+=dr;cc+=dc}if(!inb(rr,cc)){rr-=dr;cc-=dc}}
  return[Math.max(0,Math.min(nRows()-1,rr)),Math.max(0,Math.min(MC(),cc))]}
function onKey(e){
  if(editing||!W)return;const k=e.key,mod=e.ctrlKey||e.metaKey,lk=k.toLowerCase();
  if(mod&&e.altKey&&(k==='='||k==='+')){e.preventDefault();cmd('ins-above');return}
  if(mod&&e.altKey&&(k==='-'||k==='_')){e.preventDefault();cmd('del-rows');return}
  if(e.altKey&&e.shiftKey&&(k==='5'||k==='%'||e.code==='Digit5')){e.preventDefault();cmd('strike');return}
  if(e.altKey&&!mod&&(k==='='||e.code==='Equal')){e.preventDefault();cmd('autosum');return}
  if(mod){
    if(lk==='z'){e.preventDefault();e.shiftKey?doRedo():doUndo();return}
    if(lk==='y'){e.preventDefault();doRedo();return}
    if(lk==='b'){e.preventDefault();cmd('bold');return}if(lk==='i'){e.preventDefault();cmd('italic');return}if(lk==='u'){e.preventDefault();cmd('underline');return}
    if(lk==='a'){e.preventDefault();cmd('selall');return}if(lk==='f'){e.preventDefault();cmd('find');return}if(lk==='h'){e.preventDefault();cmd('replace');return}
    if(lk==='p'){e.preventDefault();cmd('print');return}if(lk==='k'){e.preventDefault();cmd('link');return}if(lk==='d'){e.preventDefault();cmd('filldown');return}if(lk==='r'&&!e.shiftKey){e.preventDefault();cmd('fillright');return}
    if(k===';'){e.preventDefault();cmd('today');return}if(k==='\\'){e.preventDefault();cmd('clearfmt');return}if(k==='/'){e.preventDefault();cmd('keys');return}
    if(e.shiftKey&&(e.code==='Digit4'||k==='$')){e.preventDefault();cmd('nf:cur');return}if(e.shiftKey&&(e.code==='Digit5'||k==='%')){e.preventDefault();cmd('nf:pct');return}if(e.shiftKey&&(e.code==='Digit1'||k==='!')){e.preventDefault();cmd('nf:num');return}
    if(e.shiftKey&&lk==='l'){e.preventDefault();cmd('al-left');return}if(e.shiftKey&&lk==='e'){e.preventDefault();cmd('al-center');return}if(e.shiftKey&&lk==='r'){e.preventDefault();cmd('al-right');return}
    if(e.shiftKey&&(k==='>'||e.code==='Period')){e.preventDefault();cmd('fs+');return}if(e.shiftKey&&(k==='<'||e.code==='Comma')){e.preventDefault();cmd('fs-');return}
    if(k===' '){e.preventDefault();sel={r:0,c:sel.c,r2:nRows()-1,c2:sel.c2};paintSel();return}
    if(k==='Home'){e.preventDefault();setSel(e.shiftKey?sel.r2:0,0,e.shiftKey);if(!e.shiftKey)setSel(2,0);reveal();return}
    if(k==='End'){e.preventDefault();setSel(nRows()-1,MC(),e.shiftKey);reveal();return}
    const ar={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}[k];
    if(ar){e.preventDefault();const[r,c]=edge(e.shiftKey?sel.r2:sel.r,e.shiftKey?sel.c2:sel.c,ar[0],ar[1]);setSel(r,c,e.shiftKey);reveal();return}
    return}
  if(e.shiftKey&&k===' '){e.preventDefault();sel={r:sel.r,c:0,r2:sel.r2,c2:MC()};paintSel();return}
  if(e.shiftKey&&k==='F2'){e.preventDefault();cmd('note');return}
  const arrows={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]};
  if(arrows[k]){e.preventDefault();const[dr,dc]=arrows[k];if(e.shiftKey){let r2=sel.r2+dr;while(dr&&r2>=0&&r2<nRows()&&rowHidden(r2))r2+=dr;sel.r2=Math.max(0,Math.min(nRows()-1,r2));sel.c2=Math.max(0,Math.min(MC(),sel.c2+dc));paintSel();reveal()}else move(dr,dc);return}
  if(k==='PageDown'||k==='PageUp'){e.preventDefault();const n=Math.max(5,Math.floor(grid.clientHeight/22)-3);move(k==='PageDown'?n:-n,0);return}
  if(k==='Home'){e.preventDefault();setSel(sel.r,0,e.shiftKey);reveal();return}
  if(k==='End'){e.preventDefault();setSel(sel.r,MC(),e.shiftKey);reveal();return}
  if(k==='Tab'){e.preventDefault();move(0,e.shiftKey?-1:1);return}
  if(k==='Enter'||k==='F2'){e.preventDefault();startEdit('',false);return}
  if(k==='Delete'||k==='Backspace'){e.preventDefault();clearRange();return}
  if(k==='Escape'){closeMenu();if(clip&&clip.cut)clip=null;return}
  if(k.length===1&&!e.altKey){e.preventDefault();startEdit(k,true)}
}
document.addEventListener('copy',e=>{if(C.cur!=='caixa'||editing||!W||document.activeElement!==grid)return;e.clipboardData.setData('text/plain',copySel(false));e.preventDefault()});
document.addEventListener('cut',e=>{if(C.cur!=='caixa'||editing||!W||document.activeElement!==grid)return;e.clipboardData.setData('text/plain',copySel(true));e.preventDefault()});
let shiftV=false;document.addEventListener('keydown',e=>{shiftV=(e.ctrlKey||e.metaKey)&&e.shiftKey&&e.key.toLowerCase()==='v'},true);
document.addEventListener('paste',e=>{if(C.cur!=='caixa'||editing||!W||document.activeElement!==grid)return;const t=e.clipboardData.getData('text/plain');e.preventDefault();
  if(clip&&t===clip.text)pasteClip(shiftV);else if(t)pasteText(t);shiftV=false});
document.addEventListener('pointerdown',e=>{if(menu&&!e.target.closest('.ss-menu')&&!e.target.closest('[data-dd],[data-menu],#ssSize,#ssStat'))closeMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu)closeMenu()});
function startResize(e,c){e.preventDefault();e.stopPropagation();const x0=e.clientX,w0=W.cols[c];const col=grid.querySelectorAll('col')[c+1];let w=w0;const z=W.zoom/100;
  const mv=ev=>{w=Math.max(30,Math.min(800,w0+(ev.clientX-x0)/z));if(col)col.style.width=w+'px'};
  const up=()=>{window.removeEventListener('pointermove',mv);window.removeEventListener('pointerup',up);if(w!==w0)change(d=>{d.cols[c]=Math.round(w)})};
  window.addEventListener('pointermove',mv);window.addEventListener('pointerup',up)}
C.caixaSaldo=()=>{const d=C.D.caixa.data;if(!d)return null;if(editing)return null;const sW=W,sN=NC,sc=cache,ss=stack;try{W=normalize(d);NC=W.nc;cache=null;calc();return num0(val(nRows()-1,5))}catch(e){return null}finally{W=sW;NC=sN;cache=sc;stack=ss}};

/* ---------- gastos por mês e categoria ---------- */
const RP={conta:'',tipo:'saida'};
function rpData(){calc();const months=new Set(),tab=new Map();let semCat=0;
  W.rows.forEach((row,i)=>{const r=i+2;const d=dmy(val(r,0));if(!d)return;const ym=d.iso.slice(0,7);
    const v=num0(val(r,RP.tipo==='saida'?4:3));if(!v)return;if(RP.conta&&row.v[6]!==RP.conta)return;months.add(ym);
    const ct=val(r,7);const c=ct&&!isE(ct)?String(ct):'Sem categoria';if(c==='Sem categoria')semCat++;
    if(!tab.has(c))tab.set(c,{});const o=tab.get(c);o[ym]=(o[ym]||0)+v});
  return{months:[...months].sort(),tab,semCat}}
function openReport(){if(!W)return;
  C.modal({wide:true,title:'Gastos por mês e categoria',sub:'Somado a partir da planilha (colunas D/E, G e H). Toque numa célula da coluna H para escolher a categoria de cada lançamento.',body:'<div id="rpBox"></div>',foot:'<button class="btn" data-close>Fechar</button>'});
  const draw2=()=>{const{months,tab,semCat}=rpData();const fm=v=>v?fmtF(v):'–';
    const tot=c=>months.reduce((s,m)=>s+(tab.get(c)[m]||0),0);
    const rows=[...tab.keys()].sort((a,b)=>(a==='Sem categoria')-(b==='Sem categoria')||tot(b)-tot(a));
    const colT=m=>rows.reduce((s,c)=>s+(tab.get(c)[m]||0),0);const all=months.reduce((s,m)=>s+colT(m),0);
    const mx=Math.max(1,...rows.flatMap(c=>months.map(m=>tab.get(c)[m]||0)));
    const pend=RP.tipo==='saida'?W.rows.filter((r,i)=>!r.v[7]&&num0(val(i+2,4))&&(!RP.conta||r.v[6]===RP.conta)&&guessCat(r.v[1])).length:0;
    $('rpBox').innerHTML='<div class="rp-tools"><span class="seg">'+[['','Todas as contas'],['FP','FP'],['Felipe','Felipe']].map(([k,l])=>'<button data-rc="'+k+'" aria-selected="'+(RP.conta===k)+'">'+l+'</button>').join('')+'</span>'+
      '<span class="seg">'+[['saida','Saídas'],['entrada','Entradas']].map(([k,l])=>'<button data-rt="'+k+'" aria-selected="'+(RP.tipo===k)+'">'+l+'</button>').join('')+'</span></div>'+
      (semCat?'<p class="rp-note">'+semCat+' lançamento(s) ainda sem categoria.'+(pend?' <button class="btn" id="rpAuto">✨ Preencher '+pend+' automaticamente</button>':'')+'</p>':'')+
      (rows.length?'<div class="rp-wrap"><table class="rp"><thead><tr><th>Categoria</th>'+months.map(m=>'<th>'+C.MOS[+m.slice(5)-1]+'/'+m.slice(2,4)+'</th>').join('')+'<th>Total</th><th>Média/mês</th></tr></thead><tbody>'+
        rows.map(c=>'<tr'+(c==='Sem categoria'?' class="rp-sem"':'')+'><th>'+esc(c)+'</th>'+months.map(m=>{const v=tab.get(c)[m]||0;return'<td style="--h:'+(v/mx*.55).toFixed(3)+'">'+fm(v)+'</td>'}).join('')+'<td class="rp-t">'+fmtF(tot(c))+'</td><td>'+fmtF(tot(c)/Math.max(1,months.length))+'</td></tr>').join('')+
        '</tbody><tfoot><tr><th>Total do mês</th>'+months.map(m=>'<td>'+fmtF(colT(m))+'</td>').join('')+'<td class="rp-t">'+fmtF(all)+'</td><td>'+fmtF(all/Math.max(1,months.length))+'</td></tr></tfoot></table></div>'
        :'<p class="note">Nenhum lançamento '+(RP.tipo==='saida'?'de saída':'de entrada')+(RP.conta?' em '+RP.conta:'')+' com data.</p>');
    $('rpBox').onclick=e=>{const a=e.target.closest('[data-rc]');if(a){RP.conta=a.dataset.rc;draw2();return}const t=e.target.closest('[data-rt]');if(t){RP.tipo=t.dataset.rt;draw2();return}
      if(e.target.closest('#rpAuto')){const list=[];W.rows.forEach((r,i)=>{if(!r.v[7]&&num0(val(i+2,4))&&(!RP.conta||r.v[6]===RP.conta)){const g=guessCat(r.v[1]);if(g)list.push([i+2,7,g])}});
        if(list.length){setCells(list);C.toast(list.length+' categorias preenchidas. Confira na coluna H.','Desfazer',()=>{doUndo();if($('rpBox'))draw2()});draw2()}}}};
  draw2();
}

const css2=document.createElement('style');css2.textContent=`
.ssx-doc{gap:2px}.ssx-menus{display:flex;gap:0;margin-left:-6px;overflow-x:auto;scrollbar-width:none}
.ssx-menus button{font:14px Arial,sans-serif;color:#1f1f1f;padding:2px 7px;border-radius:4px;white-space:nowrap}.ssx-menus button:hover,.ssx-menus button[aria-expanded=true]{background:#e1e5ea}
.ssx-st{font-size:12px;color:#5f6368;white-space:nowrap}
.ssx-tb .tb-txt{font:600 13px Arial;color:#444746}.ssx-tb .tb-txt.sm{font-size:12px}.ssx-tb .tb-txt sub{font-size:9px;vertical-align:baseline}
.ssx-tb .tb-dd{gap:2px}.ssx-tb .tb-dd .car{font-style:normal;font-size:9px;color:#5f6368}.ssx-tb .tb-font{font:13px Arial;color:#1f1f1f;min-width:70px;text-align:left}
.ssx-tb .tb-i{font:italic 700 15px Georgia,serif}.ssx-tb .tb-s{text-decoration:line-through}.ssx-tb .tb-u{text-decoration:underline}
.ssx-tb .tb-size{width:34px;height:26px;border:1px solid #747775;border-radius:4px;text-align:center;font:13px Arial;color:#1f1f1f;background:transparent;flex:none}
.ssx-tb .tb-a{display:inline-flex;flex-direction:column;align-items:center;gap:1px;text-decoration:none;font:700 14px Georgia,serif}
.ssx-tb .tb-a i,.ssx-tb .tb-fill i{display:block;width:18px;height:4px;border-radius:1px;background:#000}.ssx-tb .tb-fill{display:inline-flex;flex-direction:column;gap:1px}.ssx-tb .tb-fill svg{height:15px}
.ssx-tb .tb-fill i{background:transparent;box-shadow:inset 0 0 0 1px #c7c7c7}
.ss td.ss-ed{overflow:visible;z-index:9}.ss-edit{right:auto!important}
.ss td.ss-err{color:#c5221f!important}
.ss td.ss-nt::after{content:"";position:absolute;right:0;top:0;border:4px solid transparent;border-top-color:#e37400;border-right-color:#e37400}
.ss .ss-link{color:#1155cc;text-decoration:underline}
.ss td.ss-hit{box-shadow:inset 0 0 0 9999px rgba(251,188,4,.35)}
.ss td.ss-refh{outline:2px dashed #e8710a;outline-offset:-2px}
.ss td.ss-fill{outline:1px dashed #5f6368;outline-offset:-1px}
.ss tr.ss-f>td,.ss tr.ss-f>th{position:sticky;top:var(--top,24px);z-index:2}.ss tr.ss-f>th{z-index:4}
.ss tr.ss-fl>td,.ss tr.ss-fl>th{box-shadow:0 3px 0 #c7c7c7}
.ss td.ss-fc{position:sticky;z-index:1}.ss tr.ss-f>td.ss-fc{z-index:3}.ss thead th.ss-fc{z-index:6}.ss .ss-fcl{box-shadow:3px 0 0 #c7c7c7}
.ss tr.ss-hid td{height:16px;padding:0 6px;background:#f8f9fa;border-color:#e2e3e3;font:11px Arial}.ss tr.ss-hid th{height:16px}.ss tr.ss-hid button{color:#1a73e8;font:11px Arial}
.ssx-grid.nogrid .ss td{border-right-color:transparent;border-bottom-color:transparent}
.ss-fh{position:absolute;width:8px;height:8px;background:#1a73e8;border:1px solid #fff;z-index:8;cursor:crosshair;display:none;touch-action:none}
.ss-fbtn{position:absolute;right:2px;top:50%;transform:translateY(-50%);width:18px;height:18px;border-radius:3px;background:#fff;display:grid;place-items:center;color:#188038;box-shadow:0 0 0 1px #c7c7c7}
.ss-fbtn svg{width:12px;height:12px;stroke-width:2}.ss-fbtn.on{background:#188038;color:#fff}
.ss-menu{max-height:min(80vh,640px);overflow-y:auto}.ss-menu .ss-sub{padding:6px 18px 2px;font:700 11px Arial;color:#5f6368;text-transform:uppercase;letter-spacing:.04em}
.ss-menu small{color:#5f6368;font-size:12px;margin-left:6px}.ss-cust{padding:4px 14px 6px;font:13px Arial;color:#1f1f1f}.ss-cust input{vertical-align:middle;width:36px;height:24px;border:0;padding:0;background:none}
.ss-flt{padding:6px 14px;display:grid;gap:6px;width:270px;font:13px Arial;color:#1f1f1f}.ss-flt-a a{color:#1a73e8}.ss-flt-q{border:1px solid #c7c7c7;border-radius:4px;padding:6px;font:13px Arial}
.ss-flt-l{max-height:220px;overflow-y:auto;display:grid}.ss-flt-l label{display:flex;gap:8px;align-items:center;padding:3px 0}.ss-flt-l small{margin-left:auto;color:#80868b}.ss-flt-l span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:170px}
.ss-flt-b{display:flex;gap:8px;justify-content:flex-end;padding-top:4px}.ss-flt-b button{padding:6px 14px;border-radius:4px;border:1px solid #c7c7c7;font:13px Arial;color:#1f1f1f}.ss-flt-b .ok{background:#0b57d0;color:#fff;border-color:#0b57d0}
.ss-find{position:absolute;right:16px;top:150px;z-index:20;background:#fff;color:#1f1f1f;border-radius:8px;box-shadow:0 2px 8px rgba(60,64,67,.3);padding:8px 10px;display:grid;gap:8px;font:13px Arial;width:min(440px,calc(100vw - 32px))}
.ssx{position:relative}.ss-find .row{display:flex;gap:4px;align-items:center}.ss-find input:not([type]){flex:1;border:1px solid #c7c7c7;border-radius:4px;padding:6px 8px;font:14px Arial;min-width:0;color:#1f1f1f;background:#fff}
.ss-find .row button,.ss-find .btns button{min-width:28px;height:28px;border-radius:4px;color:#444746;padding:0 8px}.ss-find .row button:hover{background:#f1f3f4}#fdN{color:#5f6368;font-size:12px;white-space:nowrap}
.ss-find .more{display:grid;gap:6px}.ss-find .more label{display:flex;gap:6px;align-items:center}.ss-find .btns{display:flex;gap:8px;justify-content:flex-end}.ss-find .btns button{border:1px solid #c7c7c7;color:#1f1f1f}
.ss-ac{position:fixed;z-index:80;background:#fff;color:#1f1f1f;border-radius:6px;box-shadow:0 2px 8px rgba(60,64,67,.35);padding:4px 0;width:320px;font:13px Arial}
.ss-ac button{display:grid;width:100%;text-align:left;padding:5px 12px;gap:1px}.ss-ac button.on,.ss-ac button:hover{background:#e8f0fe}.ss-ac small{color:#5f6368;font-size:12px}.ss-ac .d{display:none}.ss-ac button.on .d{display:block}.ss-ac .h{padding:4px 12px;color:#80868b;font-size:11px;border-top:1px solid #eee}
.ss-stat{margin-left:auto;padding:6px 12px;border-radius:6px;font:13px Arial;color:#1f1f1f;background:#fff;box-shadow:0 0 0 1px #dadce0}
.ss-fnl{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:6px}.ss-fnl button{display:grid;gap:2px;text-align:left;padding:8px 10px;border-radius:8px;border:1px solid var(--border)}.ss-fnl button:hover{border-color:var(--accent)}
.ss-fnl code{font-size:12px;color:var(--accent)}.ss-fnl span{font-size:12px;color:var(--muted)}
.ss-keys{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;align-items:center}.ss-keys kbd{font:12px ui-monospace,Menlo,monospace;background:var(--raised);border:1px solid var(--border);border-radius:5px;padding:2px 6px;white-space:nowrap;justify-self:start}
@media (min-width:821px){.ssx-tb .tb-t span{display:none}}
@media (max-width:820px){.ssx-sum{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.ssx-sum>*{flex:none}.sum-btn{margin-left:0}.ssx-st{display:none}.ssx-menus button{font-size:13px;padding:2px 5px}.ss-find{top:auto;bottom:56px;right:8px}}`;
document.head.appendChild(css2);

C.area('caixa',{title:'Caixa',mount,render(){if(!dirty&&!editing)load();draw();status()},leave(){if(editing){const ed=edInput();if(ed)commit(ed.value,true)}if(dirty){clearTimeout(saveT);C.D.caixa.set(W);dirty=false}closeMenu();closeFind();acHide();root=null;grid=null}});
})();
