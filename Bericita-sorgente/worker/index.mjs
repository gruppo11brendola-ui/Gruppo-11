const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.jpg':'image/jpeg','.png':'image/png'};
const json = (body, status = 200) => Response.json(body, {status, headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const kinds = ['Esperienza','Recensione','Percorso','Cerco compagnia'];
const towns = ['Brendola','Val Liona','Colli Berici'];
const clean = (data, key, max) => typeof data[key] === 'string' ? data[key].trim().slice(0,max) : '';
const uuid = '[0-9a-f-]{36}';

async function input(request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error('Dati mancanti.');
  const decoder = new TextDecoder();
  let length = 0, body = '';
  for (;;) {
    const {value, done} = await reader.read();
    if (done) break;
    length += value.length;
    if (length > 420000) {
      await reader.cancel();
      throw new Error('La foto è troppo grande.');
    }
    body += decoder.decode(value,{stream:true});
  }
  return JSON.parse(body + decoder.decode());
}

const stopAnswers = new Map([
  ['centro', [1,'Brendola']], ['incompiuta',[0,'Brendola']], ['rocca',[0,'Brendola']],
  ['acque',[1,'Val Liona']], ['grancona',[0,'Val Liona']], ['pederiva',[0,'Val Liona']]
]);
const missionIds = new Set(['quiz','care','audio','tutela','comunita','filiera']);
const profileId = request => request.headers.get('oai-authenticated-user-id');

function completion(db, user, activity) {
  return db.prepare('INSERT OR IGNORE INTO profile_completion (user_id, activity) VALUES (?,?)').bind(user, activity);
}

async function profile(request, db, url) {
  const user = profileId(request);
  if (!user) return json({signedIn:false}, request.method === 'GET' ? 200 : 401);
  if (request.method === 'POST') {
    if (request.headers.get('Origin') !== url.origin) return json({error:'Richiesta non valida.'},403);
    const data = await input(request);
    if (!missionIds.has(data?.activity)) return json({error:'Missione non valida.'},400);
    await completion(db, user, data.activity).run();
  } else if (request.method !== 'GET') return json({error:'Metodo non disponibile.'},405);
  const {results} = await db.prepare('SELECT activity FROM profile_completion WHERE user_id = ?').bind(user).all();
  return json({signedIn:true, done:results.map(row => row.activity)});
}

async function community(request, env, url) {
  const path = url.pathname;
  const method = request.method;
  const db = env.DB;
  const replyPath = path.match(new RegExp('^/api/community/('+uuid+')/replies$'));
  const removal = path.match(new RegExp('^/api/community/(posts|replies)/('+uuid+')/remove$'));
  if (method === 'GET' && path === '/api/community') {
    const onlyRoutes = url.searchParams.get('kind') === 'Percorso';
    const {results} = await db.prepare('SELECT id, created, author, town, kind, title, body, rating, route, photo IS NOT NULL AS hasPhoto, (SELECT count(*) FROM community_reply WHERE post_id=community_post.id) AS replies FROM community_post WHERE (? = 0 OR kind = ?) ORDER BY created DESC LIMIT 60').bind(onlyRoutes ? 1 : 0,'Percorso').all();
    return json(results);
  }
  if (method === 'GET' && replyPath) {
    const {results} = await db.prepare('SELECT id,created,author,body FROM community_reply WHERE post_id=? ORDER BY created DESC LIMIT 40').bind(replyPath[1]).all();
    return json(results);
  }
  const image = path.match(new RegExp('^/api/community/('+uuid+')/photo$'));
  if (method === 'GET' && image) {
    const row = await db.prepare('SELECT photo FROM community_post WHERE id=?').bind(image[1]).first();
    if (!row?.photo) return new Response(null,{status:404});
    return new Response(Uint8Array.from(atob(row.photo), c=>c.charCodeAt(0)),{headers:{'Content-Type':'image/jpeg','X-Content-Type-Options':'nosniff','Cache-Control':'no-store'}});
  }
  if (method !== 'POST' || request.headers.get('Origin') !== url.origin || !request.headers.get('Content-Type')?.startsWith('application/json')) return json({error:'Richiesta non valida.'},403);
  let data;
  try { data = await input(request); } catch { return json({error:'Dati non validi o foto troppo grande.'},400); }
  if (!data || typeof data !== 'object') return json({error:'Dati mancanti.'},400);
  if (removal) {
    const query = removal[1] === 'posts' ? 'DELETE FROM community_post WHERE id=? AND secret=?' : 'DELETE FROM community_reply WHERE id=? AND secret=?';
    const result = await db.prepare(query).bind(removal[2],clean(data,'secret',36)).run();
    return result.meta.changes ? json({ok:true}) : json({error:'Impossibile rimuovere il contributo.'},404);
  }
  const author = clean(data,'author',40);
  const body = clean(data,'body',replyPath ? 600 : 1500);
  if (!author || !body) return json({error:'Inserisci un nome e un testo.'},400);
  const id = crypto.randomUUID(), secret = crypto.randomUUID(), now = Date.now();
  if (replyPath) {
    const parent = await db.prepare('SELECT id FROM community_post WHERE id=?').bind(replyPath[1]).first();
    if (!parent) return json({error:'Il post è stato rimosso.'},404);
    await db.prepare('INSERT INTO community_reply VALUES (?,?,?,?,?,?)').bind(id,replyPath[1],now,author,body,secret).run();
    return json({id,secret},201);
  }
  if (path !== '/api/community') return json({error:'Pagina inesistente.'},404);
  const title = clean(data,'title',100), town = clean(data,'town',30), kind = clean(data,'kind',30);
  const route = clean(data,'route',500);
  const rating = kind === 'Recensione' ? Number(data.rating) : null;
  const photo = data.photo || null;
  if (!title || !towns.includes(town) || !kinds.includes(kind) || (kind === 'Percorso' && !route) || (kind === 'Recensione' && (!Number.isInteger(rating) || rating < 1 || rating > 5))) return json({error:'Completa i campi richiesti.'},400);
  if (photo && (typeof photo !== 'string' || photo.length > 390000 || !/^\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(photo))) return json({error:'Foto non valida.'},400);
  const insert = db.prepare('INSERT INTO community_post VALUES (?,?,?,?,?,?,?,?,?,?,?)').bind(id,now,author,town,kind,title,body,rating,route,photo,secret);
  if (data.stop) {
    const user = profileId(request);
    if (!user) return json({error:'Accedi al tuo profilo per completare la tappa.'},401);
    const stop = stopAnswers.get(data.stop);
    if (!stop || data.answer !== stop[0] || town !== stop[1] || !photo || kind !== 'Esperienza') return json({error:'Completa la tappa con la risposta corretta e una foto.'},400);
    // Insert the photo only if this account has not already completed the stop.
    const addPhoto = db.prepare('INSERT INTO community_post SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM profile_completion WHERE user_id=? AND activity=?)').bind(id,now,author,town,kind,title,body,rating,route,photo,secret,user,data.stop);
    const [post] = await db.batch([addPhoto,completion(db,user,data.stop)]);
    if (!post.meta.changes) return json({alreadyCompleted:true});
  } else {
    await insert.run();
  }
  return json({id,secret},201);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/profile') {
      try { return await profile(request,env.DB,url); }
      catch (error) {
        console.error(error);
        return json({error:'Profilo temporaneamente non disponibile.'},503);
      }
    }
    if (url.pathname.startsWith('/api/community')) {
      try { return await community(request,env,url); }
      catch (error) {
        console.error(error);
        return json({error:'Community temporaneamente non disponibile.'},503);
      }
    }
    const path = url.pathname === '/' ? '/index.html' : url.pathname === '/community' || url.pathname === '/community/' ? '/community.html' : /^\/mappe\/?$/.test(url.pathname) ? '/mappe.html' : /^\/mappe-condivise\/?$/.test(url.pathname) ? '/mappe-condivise.html' : url.pathname.replace(/\/$/, '');
    const asset = Object.hasOwn(assets,path) && assets[path];
    if (!asset) return new Response('Pagina non trovata',{status:404});
    const body = Uint8Array.from(atob(asset), c=>c.charCodeAt(0));
    return new Response(request.method === 'HEAD' ? null : body,{headers:{'Content-Type':types[path.slice(path.lastIndexOf('.'))] || types['.html'],'X-Content-Type-Options':'nosniff','Cache-Control':'public, max-age=0, must-revalidate'}});
  }
};
