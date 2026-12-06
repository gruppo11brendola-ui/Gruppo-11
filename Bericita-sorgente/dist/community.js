const $ = selector => document.querySelector(selector);
const form = $('#post-form');
const compose = $('#compose');
const thread = $('#thread');
const feed = $('#feed');
let posts = [], selected;
const controls = new Map();
try { for (const [id,secret] of JSON.parse(localStorage.getItem('berici-contributi') || '[]')) controls.set(id,secret); } catch {}
function remember({id,secret}) {
  controls.set(id,secret);
  try { localStorage.setItem('berici-contributi',JSON.stringify([...controls])); } catch {}
}
async function request(path='', data) {
  const response = await fetch('/api/community'+path,data ? {
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)
  } : {});
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Operazione non riuscita.');
  return result;
}
function add(parent,tag,value,className) {
  const node = document.createElement(tag);
  node.textContent = value;
  if (className) node.className = className;
  parent.append(node);
  return node;
}
function action(parent,label,callback) {
  const button = add(parent,'button',label,'button');
  button.type = 'button';
  button.onclick = callback;
}
function removable(card,item,type,refresh) {
  if (!controls.has(item.id)) return;
  action(card,'Rimuovi il tuo contributo',async () => {
    if (!confirm('Rimuovere questo contributo pubblico?')) return;
    try {
      await request('/'+type+'/'+item.id+'/remove',{secret:controls.get(item.id)});
      controls.delete(item.id);
      try { localStorage.setItem('berici-contributi',JSON.stringify([...controls])); } catch {}
      await refresh();
    } catch (error) { add(card,'p',error.message); }
  });
}
function postCard(parent,post,isThread=false) {
  const card = add(parent,'article','','community-post');
  add(card,'p',post.kind+' · '+post.town+(post.comments ? ' · Esempio' : ''),'eyebrow');
  add(card,'h3',post.title);
  add(card,'p',post.comments ? post.author : post.author+' · '+new Date(post.created).toLocaleDateString('it-IT'));
  if (post.rating) add(card,'p',post.rating+' su 5');
  add(card,'p',post.body);
  if (post.route) {
    const stages = routeStages(post.route);
    if (post.kind === 'Percorso' && stages.length > 1) {
      const link = add(card,'a','Vedi la mappa del percorso','button');
      link.href = '/mappe-condivise#percorso-' + encodeURIComponent(post.id);
    }
    else add(card,'p','Tappe: '+post.route);
  }
  if (post.photo || post.hasPhoto) {
    const photo=add(card,'img','');
    photo.src=post.photo || '/api/community/'+post.id+'/photo';
    photo.alt='Foto allegata a '+post.title;
    photo.loading='lazy';
  }
  if (!isThread) {
    action(card,'Conversazione ('+(post.comments?.length ?? post.replies)+')',() => openThread(post));
    removable(card,post,'posts',loadFeed);
  }
}
function renderFeed() {
  const filter = $('#feed-filter').value;
  const filtered = [...posts, ...examples].filter(post => filter === 'Tutti' || post.kind === filter);
  feed.replaceChildren();
  $('#feed-status').textContent = filtered.length ? '' : 'Qui compariranno i contributi pubblicati. Puoi aggiungere il primo.';
  filtered.forEach(post => postCard(feed,post));
}
async function loadFeed() {
  try { posts=await request(); renderFeed(); }
  catch { $('#feed-status').textContent='La community non è raggiungibile. Ricarica la pagina per riprovare.'; }
}
async function loadReplies() {
  const parent = $('#replies');
  parent.replaceChildren();
  try {
    const replies=await request('/'+selected.id+'/replies');
    if (!replies.length) add(parent,'p','Sii la prima persona a rispondere.');
    for (const reply of replies) {
      const card=add(parent,'article','','community-reply');
      add(card,'strong',reply.author);
      add(card,'p',reply.body);
      removable(card,reply,'replies',async () => { await loadReplies(); await loadFeed(); });
    }
  } catch (error) { add(parent,'p',error.message); }
}
async function openThread(post) {
  selected=post;
  $('#thread-post').replaceChildren();
  postCard($('#thread-post'),post,true);
  $('#reply-status').textContent='';
  const replyForm = $('#reply-form');
  replyForm.hidden = Boolean(post.comments);
  thread.showModal();
  if (post.comments) {
    const parent = $('#replies');
    parent.replaceChildren();
    for (const [author, text] of post.comments) {
      const card = add(parent,'article','','community-reply');
      add(card,'strong',author+' · commento di esempio');
      add(card,'p',text);
    }
    return;
  }
  await loadReplies();
}
function renderRoutePreview() {
  const preview = $('#route-preview');
  preview.replaceChildren();
  const stages = routeStages(form.elements.route.value);
  if (form.elements.kind.value === 'Percorso' && stages.length > 1) {
    add(preview,'strong','Anteprima del percorso');
    preview.append(createRouteDiagram(stages));
  }
}

function updateForm() {
  const route=form.elements.kind.value==='Percorso';
  $('#rating-field').hidden=form.elements.kind.value!=='Recensione';
  form.elements.route.required=route;
  $('#route-optional').hidden=route;
  renderRoutePreview();
}
async function submit(event, status, callback) {
  event.preventDefault();
  const button=event.currentTarget.querySelector('[type=submit]');
  button.disabled=true;
  status.textContent='Pubblicazione…';
  try { await callback(new FormData(event.currentTarget)); status.textContent=''; }
  catch (error) { status.textContent=error.message || 'Pubblicazione non riuscita.'; }
  finally { button.disabled=false; }
}
form.onsubmit=event=>submit(event,$('#post-status'),async data=>{
  if (data.get('kind') === 'Percorso' && routeStages(data.get('route')).length < 2) {
    throw new Error('Inserisci almeno due tappe, separate da una freccia o da un punto e virgola.');
  }
  const photo=await photoData(data.get('photo'));
  remember(await request('',{...Object.fromEntries(data),photo}));
  form.reset();
  updateForm();
  compose.close();
  $('#feed-filter').value='Tutti';
  await loadFeed();
});
$('#reply-form').onsubmit=event=>submit(event,$('#reply-status'),async data=>{
  remember(await request('/'+selected.id+'/replies',Object.fromEntries(data)));
  $('#reply-form').elements.body.value='';
  await loadReplies();
  await loadFeed();
});
$('#new-post').onclick=()=>compose.showModal();
$('#feed-filter').onchange=renderFeed;
form.elements.kind.onchange=updateForm;
form.elements.route.oninput=renderRoutePreview;
for (const dialog of [compose,thread]) dialog.querySelector('.close').onclick=()=>dialog.close();
updateForm();
loadFeed();
