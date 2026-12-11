/* Central FP · inicialização e ligações globais */
(function(){
const {$}=C;
document.addEventListener('click',e=>{
  const t=e.target;
  if(t.classList&&t.classList.contains('ov')){C.hide(t.id);return}
  if(t.closest('[data-close]')){const o=t.closest('.ov');if(o)C.hide(o.id);return}
  const ch=t.closest('[data-choice]');if(ch){C.pick(ch.dataset.choice);return}
  if(t.closest('[data-act=menu]')){document.body.classList.toggle('nav-open');return}
  const a=t.closest('a[data-area]');if(a){e.preventDefault();C.go(a.dataset.area);return}
  if(document.body.classList.contains('nav-open')&&!t.closest('#nav'))document.body.classList.remove('nav-open');
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){const top=C.top();if(top){C.hide(top);e.preventDefault();return}if(document.body.classList.contains('nav-open'))document.body.classList.remove('nav-open')}
});
const fromHash=()=>{const h=location.hash.slice(1);return C.AREAS[h]?h:null};
window.addEventListener('hashchange',()=>{const h=fromHash();if(h&&h!==C.cur)C.go(h)});
const onMq=()=>{document.body.classList.remove('nav-open');const cur=C.cur;C.cur=null;C.go(cur)};
if(C.mq.addEventListener)C.mq.addEventListener('change',onMq);else if(C.mq.addListener)C.mq.addListener(onMq);

function counts(){
  const t=C.today();
  const set=(id,n)=>{const el=$('n-'+id);if(el)el.textContent=n?String(n):''};
  try{set('agenda',C.A.itemsFor(t).length)}catch(e){}
  set('editorial',C.S.posts.all().filter(p=>p.date>=t&&p.status!=='Publicado').length);
  set('referencias',C.S.refs.map.size);
  set('stories',C.S.stories.all().filter(x=>!x.posted).length);
  set('briefings',C.S.meetings.all().filter(m=>m.date>=t&&m.status!=='Arquivada'&&m.status!=='Concluída').length);
  set('pauta',C.S.tasks.all().filter(x=>!x.done).length);
  set('hoteis',(C.D.hoteis.data&&C.D.hoteis.data.rows||[]).length);
  set('agencias',(C.D.agencias.data&&C.D.agencias.data.rows||[]).length);
  const cl=$('clientList');if(cl&&C.A.allClients)cl.innerHTML=C.A.allClients().map(c=>'<option value="'+C.esc(c)+'">').join('');
}
C.on('data',keys=>{
  counts();
  if(C.anyOpen()&&C.top()==='ovGen'&&C.cur!=='agenda'){/* janela aberta: atualiza a área por baixo sem perder o formulário */}
  C.rerender();
  if(C.A&&C.A.refreshOpenDetail)C.A.refreshOpenDetail();
});
let lastDay=C.today();
setInterval(()=>{if(C.today()!==lastDay){lastDay=C.today();counts();C.rerender()}},60000);

C.go(fromHash()||'inicio');
counts();
C.connect();
})();
/* guia de instalação como app (Chrome, Android, iPhone) */
(function(){const ov=document.getElementById('ovInstall');if(!ov)return;
  const pick=k=>{for(const b of ov.querySelectorAll('[data-ins]'))b.setAttribute('aria-selected',String(b.dataset.ins===k));for(const el of ov.querySelectorAll('[data-insp]'))el.hidden=el.dataset.insp!==k};
  const ua=navigator.userAgent;pick(/iPhone|iPad|iPod/.test(ua)?'ios':/Android/.test(ua)?'and':'pc');
  ov.addEventListener('click',e=>{const b=e.target.closest('[data-ins]');if(b){pick(b.dataset.ins);return}if(e.target.closest('#insCopy'))C.copy(document.getElementById('insUrl').textContent)});
})();
document.addEventListener('click',e=>{const a=e.target.closest('[data-install-app]');if(!a)return;e.preventDefault();C.show('ovInstall')});
