import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';

const source = readFileSync(new URL('./dist/server/index.js', import.meta.url));
const { default: site } = await import('data:text/javascript;base64,' + source.toString('base64'));
mkdirSync('dati', { recursive: true });
const sqlite = new DatabaseSync('dati/bericita.sqlite');
sqlite.exec('PRAGMA foreign_keys=ON; CREATE TABLE IF NOT EXISTS applied (name TEXT PRIMARY KEY);');
for (const name of ['0000_community.sql', '0001_profile.sql']) {
  if (sqlite.prepare('SELECT name FROM applied WHERE name=?').get(name)) continue;
  sqlite.exec('BEGIN');
  try {
    sqlite.exec(readFileSync('drizzle/' + name, 'utf8'));
    sqlite.prepare('INSERT INTO applied VALUES (?)').run(name);
    sqlite.exec('COMMIT');
  } catch (error) {
    sqlite.exec('ROLLBACK');
    throw error;
  }
}
function statement(sql, values = []) {
  const query = sqlite.prepare(sql);
  return {
    bind: (...args) => statement(sql, args),
    all: () => ({ results: query.all(...values) }),
    first: () => query.get(...values),
    run: () => ({ meta: query.run(...values) })
  };
}
const DB = {
  prepare: statement,
  batch(queries) {
    sqlite.exec('BEGIN');
    try {
      const results = queries.map(query => query.run());
      sqlite.exec('COMMIT');
      return results;
    } catch (error) {
      sqlite.exec('ROLLBACK');
      throw error;
    }
  }
};
sqlite.exec('CREATE TABLE IF NOT EXISTS local_session (id TEXT PRIMARY KEY)');
const port = Number(process.env.PORT || 8080);
const origin = 'http://localhost:' + port;
http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, origin);
    const headers = new Headers(req.headers);
    headers.delete('oai-authenticated-user-id');
    const session = (headers.get('cookie') || '').match(/(?:^|; *)berici_locale=([a-f0-9-]{36})(?:;|$)/)?.[1];
    if (url.pathname === '/signin-with-chatgpt' || url.pathname === '/signout-with-chatgpt') {
      const signingIn = url.pathname.startsWith('/signin');
      if (session) sqlite.prepare('DELETE FROM local_session WHERE id=?').run(session);
      const id = signingIn ? randomUUID() : '';
      if (signingIn) sqlite.prepare('INSERT INTO local_session VALUES (?)').run(id);
      const target = new URL(url.searchParams.get('return_to') || '/profilo', origin);
      res.writeHead(303, {
        Location: target.origin === origin ? target.pathname + target.search + target.hash : '/profilo',
        'Set-Cookie': 'berici_locale=' + id + '; Path=/; HttpOnly; SameSite=Lax' + (signingIn ? '' : '; Max-Age=0')
      }).end();
      return;
    }
    if (session && sqlite.prepare('SELECT id FROM local_session WHERE id=?').get(session)) {
      headers.set('oai-authenticated-user-id', session);
    }
    const request = new Request(url, {
      method: req.method,
      headers,
      ...(req.method === 'GET' || req.method === 'HEAD' ? {} : {body: Readable.toWeb(req), duplex: 'half'})
    });
    let response = await site.fetch(request, { DB });
    if (req.method !== 'HEAD' && (response.headers.get('content-type')?.startsWith('text/html') || url.pathname === '/profilo.js')) {
      const body = (await response.text()).replaceAll('Accedi con ChatGPT', 'Avvia un profilo locale');
      response = new Response(body, {headers:response.headers,status:response.status});
    }
    res.writeHead(response.status, Object.fromEntries(response.headers));
    if (response.body) Readable.fromWeb(response.body).pipe(res);
    else res.end();
  } catch (error) {
    console.error(error);
    res.writeHead(500).end('Errore del server locale');
  }
}).listen(port, 'localhost', () => console.log('Berici.tà: ' + origin));
