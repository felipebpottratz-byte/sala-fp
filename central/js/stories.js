/* Central FP · Stories por cliente: enviar, ver em sequência e compartilhar no Instagram */
(function(){
const {$,esc,ic,LS}=C;
const ST=C.S.stories;
const OK_TYPES=['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm'];
const S={ch:LS.get('fpst.ch',''),filter:'all'};
let root=null,assetsNs=null,dlNs=null,viewer=null,uploading=0;
(async()=>{try{if(window.claude&&window.claude.use){assetsNs=await window.claude.use('assets');dlNs=await window.claude.use('downloads')}}catch(e){}if(C.cur==='stories')render()})();
const chans=()=>C.CLIENTS.map(c=>c[0]);
const slug=s=>C.norm(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const src=s=>s.asset&&/^[a-z0-9]{8,64}$/i.test(s.asset)?'/_blob/'+s.asset:(C.isImgData(s.img)?s.img:'');
const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const extOf=s=>{const t=s.type||'';return t.includes('png')?'png':t.includes('webp')?'webp':t.includes('gif')?'gif':t.includes('mp4')?'mp4':t.includes('webm')?'webm':'jpg'};
const isVid=s=>/^video\//.test(s.type||'');
function list(ch){return ST.all().filter(s=>(!ch||s.client===ch)&&(S.filter==='all'||(S.filter==='todo'?!s.posted:s.posted))).sort((a,b)=>(b.created||0)-(a.created||0)||(a.order||0)-(b.order||0))}
function groups(items){const m=new Map();for(const s of items){const k=s.group||s.id;if(!m.has(k))m.set(k,[]);m.get(k).push(s)}const out=[...m.values()];for(const g of out)g.sort((a,b)=>(a.order||0)-(b.order||0));return out}
const when=t=>{const d=new Date(t||0);return C.pad(d.getDate())+'/'+C.pad(d.getMonth()+1)+' às '+C.pad(d.getHours())+':'+C.pad(d.getMinutes())};

function mount(v){
  v.innerHTML='<div class="sty"><aside class="sty-ch" id="styCh"></aside><section class="sty-main"><header class="sty-h"><div><h1 id="styT"></h1><p id="styP"></p></div><div class="sty-acts"><span class="seg" role="tablist"><button role="tab" data-f="all">Todos</button><button role="tab" data-f="todo">A postar</button><button role="tab" data-f="done">Postados</button></span>'+
  '<label class="btn pink big keep" id="styUp">'+ic('plus')+'<span>Enviar stories</span><input type="file" id="styFile" accept="image/*,video/mp4,video/webm" multiple hidden></label></div></header><div class="sty-feed" id="styFeed"></div></section></div>'+
  '<label class="fab pk" aria-label="Enviar stories">'+ic('plus')+'<input type="file" class="styFile2" accept="image/*,video/mp4,video/webm" multiple hidden></label>';
  root=v;
  v.onclick=e=>{const ch=e.target.closest('[data-ch]');if(ch){S.ch=ch.dataset.ch;LS.set('fpst.ch',S.ch);render();return}
    const f=e.target.closest('[data-f]');if(f){S.filter=f.dataset.f;render();return}
    const it=e.target.closest('[data-story]');if(it){openViewer(it.dataset.story);return}};
  for(const inp of v.querySelectorAll('#styFile,.styFile2'))inp.onchange=e=>{const fs=[...e.target.files];e.target.value='';if(fs.length)upload(fs)};
  render();
}
function render(){
  if(C.cur!=='stories'||!root)return;
  const all=ST.all();const cnt={};for(const s of all)if(!s.posted)cnt[s.client]=(cnt[s.client]||0)+1;
  $('styCh').innerHTML='<div class="sty-cht">Clientes</div><button data-ch="" aria-current="'+(!S.ch)+'"><span class="hash">#</span>todos<small>'+(all.filter(s=>!s.posted).length||'')+'</small></button>'+
    chans().map(c=>'<button data-ch="'+esc(c)+'" aria-current="'+(S.ch===c)+'"><span class="hash" style="color:'+C.clientColor(c)+'">#</span>'+esc(slug(c))+'<small>'+(cnt[c]||'')+'</small></button>').join('');
  $('styT').textContent=S.ch?'# '+slug(S.ch):'# todos os clientes';
  $('styP').textContent=S.ch?'Stories de '+S.ch+'. Toque num story para compartilhar no Instagram.':'Escolha um cliente para enviar e organizar os stories dele.';
  for(const b of root.querySelectorAll('[data-f]'))b.setAttribute('aria-selected',String(b.dataset.f===S.filter));
  const up=$('styUp');up.classList.toggle('dis',!S.ch||!assetsNs);up.querySelector('span').textContent=uploading?'Enviando '+uploading+'…':'Enviar stories';
  const items=list(S.ch);
  let h='';
  if(uploading)h+='<div class="sty-note">Enviando '+uploading+(uploading>1?' arquivos…':' arquivo…')+'</div>';
  if(!items.length)h+='<div class="empty"><h3>'+(S.ch?'Nenhum story em #'+esc(slug(S.ch)):'Nenhum story ainda')+'</h3><span>'+(!assetsNs?'Entre na sua conta da Central para enviar.':(S.ch?'Envie as artes desta campanha. Elas ficam em sequência, prontas para postar.':'Escolha um cliente à esquerda e envie as artes.'))+'</span></div>';
  for(const g of groups(items)){const f=g[0];
    h+='<div class="sty-g"><div class="sty-gh"><span class="mono">FP</span><b>FP Felipe</b><small>'+esc(when(f.created))+(S.ch?'':' · '+esc(f.client))+' · '+g.length+(g.length>1?' stories':' story')+'</small></div><div class="sty-row">'+
      g.map((s,i)=>{const u=src(s);return '<button class="sty-card'+(s.posted?' posted':'')+'" data-story="'+esc(s.id)+'" aria-label="Abrir story '+(i+1)+' de '+g.length+'">'+(u?(isVid(s)?'<video src="'+esc(u)+'" muted playsinline preload="metadata"></video>':'<img alt="" loading="lazy" src="'+esc(u)+'">'):'<span class="sty-miss">Arquivo indisponível</span>')+
        '<span class="sty-n">'+C.pad(i+1)+'/'+C.pad(g.length)+'</span>'+(s.posted?'<span class="sty-ok">'+ic('check')+'Postado</span>':'')+(isVid(s)?'<span class="sty-v">Vídeo</span>':'')+'</button>'}).join('')+'</div></div>'}
  $('styFeed').innerHTML=h;
}
async function upload(files){
  if(!S.ch){C.toast('Escolha primeiro o cliente à esquerda.');return}
  if(!assetsNs){C.toast('Entre na sua conta da Central para enviar arquivos.');return}
  const bad=files.filter(f=>!OK_TYPES.includes(f.type));const good=files.filter(f=>OK_TYPES.includes(f.type));
  if(bad.length)C.toast(bad.length+(bad.length>1?' arquivos não aceitos':' arquivo não aceito')+'. Use JPG, PNG ou vídeo MP4.');
  if(!good.length)return;
  const group=C.newId('g'),now=Date.now(),client=S.ch;uploading=good.length;render();let ok=0;
  for(let i=0;i<good.length;i++){const f=good[i];
    try{const r=await assetsNs.upload(f);ST.put({id:C.newId('s'),client,asset:r.id,img:r.img||undefined,type:r.contentType||f.type,name:f.name||'',group,order:i,created:now,posted:false});ok++}
    catch(err){const c=err&&err.code;C.toast(c==='too_large'?'“'+f.name+'” passa de 20 MB.':c==='quota_or_state'?'O espaço de arquivos da Central encheu.':'Não consegui enviar “'+f.name+'”.')}
    uploading=good.length-i-1;render()}
  uploading=0;render();if(ok)C.toast(ok+(ok>1?' stories enviados':' story enviado')+' para #'+slug(client));
}

/* ---------- visualizador ---------- */
let blobCache=new Map();
async function getBlob(s){const u=src(s);if(!u)throw new Error('sem arquivo');if(blobCache.has(u))return blobCache.get(u);const b=await (await fetch(u)).blob();blobCache.set(u,b);return b}
function openViewer(id){
  const s=ST.get(id);if(!s)return;const g=list(S.ch).filter(x=>(x.group||x.id)===(s.group||s.id)).sort((a,b)=>(a.order||0)-(b.order||0));
  viewer={g,i:Math.max(0,g.findIndex(x=>x.id===id))};paint();C.show('ovStory');
}
function paint(){
  const s=viewer.g[viewer.i];const u=src(s);const n=viewer.g.length;
  getBlob(s).catch(()=>{});
  $('storyBox').innerHTML='<div class="sv-top"><span>'+esc(s.client)+' · '+C.pad(viewer.i+1)+'/'+C.pad(n)+'</span><button class="icon sm" data-close aria-label="Fechar">'+ic('x')+'</button></div>'+
  '<div class="sv-stage">'+(n>1?'<button class="sv-nav l" data-sv="prev" aria-label="Anterior"'+(viewer.i?'':' disabled')+'>'+ic('left')+'</button>':'')+
  (u?(isVid(s)?'<video src="'+esc(u)+'" controls playsinline></video>':'<img alt="Story" src="'+esc(u)+'">'):'<span class="sty-miss">Arquivo indisponível</span>')+
  (n>1?'<button class="sv-nav r" data-sv="next" aria-label="Próximo"'+(viewer.i<n-1?'':' disabled')+'>'+ic('right')+'</button>':'')+'</div>'+
  '<div class="sv-acts"><button class="btn pink big" data-sv="share">'+ic('copy')+'Compartilhar no Instagram</button>'+
  (s.asset&&/^[a-z0-9]{8,64}$/i.test(s.asset)?'<a class="btn" href="share.html#'+esc(s.asset)+'.'+extOf(s)+'" target="_blank" rel="noopener">'+ic('img')+'Abrir em tela cheia para compartilhar</a>':'')+'<button class="btn" data-sv="posted">'+(s.posted?'Marcar como não postado':ic('check')+'Marcar como postado')+'</button>'+
  '<select class="inp" data-sv="move" aria-label="Mover para outro cliente">'+chans().map(c=>'<option'+(c===s.client?' selected':'')+'>'+esc(c)+'</option>').join('')+'</select>'+
  '<button class="btn danger" data-sv="del">'+ic('trash')+'Excluir</button></div>'+
  '<p class="sv-tip">'+(IOS?'Pelo app do Claude o botão rosa já abre a tela de compartilhar: escolha <b>Instagram › Stories</b>. No Safari, toque em <b>Abrir em tela cheia para compartilhar</b> e depois no botão rosa: vale para imagens e vídeos.':'No computador o arquivo é baixado. No iPhone, a tela de compartilhar abre direto no Instagram.')+'</p>';
  $('storyBox').querySelector('[data-sv=move]').onchange=e=>{const t=e.target.value;ST.put({...s,client:t});C.toast('Movido para #'+slug(t));C.hide('ovStory')};
}
async function share(btn){
  const s=viewer.g[viewer.i];
  if(!dlNs){C.toast('Abra a Central pelo app do Claude para compartilhar. No Safari, toque e segure a imagem › Compartilhar.');return}
  btn.disabled=true;const lbl=btn.innerHTML;btn.textContent='Preparando…';
  try{const b=await getBlob(s);const ext=(s.type||'').includes('png')?'png':(s.type||'').includes('webp')?'webp':(s.type||'').includes('gif')?'gif':(s.type||'').includes('mp4')?'mp4':(s.type||'').includes('webm')?'webm':'jpg';
    const r=await dlNs.save({filename:slug(s.client)+'-story-'+C.pad(viewer.i+1)+'.'+ext,data:b});
    if(r&&r.status==='saved')C.toast('Pronto. Depois de postar, marque como postado.','Marcar',()=>{const cur=ST.get(s.id);if(cur)ST.put({...cur,posted:true,postedAt:Date.now()})});
  }catch(err){const c=err&&err.code;if(c!=='declined')C.toast(c==='host_unavailable'?'Este app não salva arquivos. Abra no navegador ou no iPhone.':c==='rate_limited'?'Já tem uma tela de compartilhar aberta.':'Não consegui preparar o arquivo agora.')}
  finally{btn.disabled=false;btn.innerHTML=lbl}
}
document.addEventListener('click',e=>{
  if(!viewer||$('ovStory').hidden)return;const b=e.target.closest('[data-sv]');if(!b||b.tagName==='SELECT')return;const s=viewer.g[viewer.i];
  const k=b.dataset.sv;
  if(k==='prev'&&viewer.i>0){viewer.i--;paint()}
  else if(k==='next'&&viewer.i<viewer.g.length-1){viewer.i++;paint()}
  else if(k==='share')share(b);
  else if(k==='posted'){ST.put({...s,posted:!s.posted,postedAt:Date.now()});viewer.g[viewer.i]=ST.get(s.id);paint()}
  else if(k==='del')C.confirmDel('este story',async()=>{C.hide('ovStory');ST.del(s.id);if(assetsNs&&s.asset){try{await assetsNs.delete(s.asset)}catch(err){}}C.toast('Story excluído')});
});
document.addEventListener('keydown',e=>{if(!viewer||$('ovStory').hidden)return;if(e.key==='ArrowLeft'&&viewer.i>0){viewer.i--;paint()}if(e.key==='ArrowRight'&&viewer.i<viewer.g.length-1){viewer.i++;paint()}});
let sx=null;document.addEventListener('touchstart',e=>{if(viewer&&!$('ovStory').hidden&&e.target.closest('.sv-stage'))sx=e.touches[0].clientX},{passive:true});
document.addEventListener('touchend',e=>{if(sx==null)return;const dx=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(dx)>60){if(dx<0&&viewer.i<viewer.g.length-1)viewer.i++;else if(dx>0&&viewer.i>0)viewer.i--;else return;paint()}},{passive:true});
C.area('stories',{title:'Stories',mount,render,leave(){root=null}});
C.storiesTodo=()=>ST.all().filter(s=>!s.posted).length;
})();
