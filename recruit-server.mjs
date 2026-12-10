import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { mkdir, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const site = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.env.RECRUIT_PORT ?? 8001);
const host = '127.0.0.1';
const dataDir = resolve(process.env.RECRUIT_DATA_DIR ?? join(homedir(), '.caotai-recruit'));
await mkdir(dataDir, { recursive: true, mode: 0o700 });
const db = new DatabaseSync(join(dataDir, 'applications.sqlite'));
db.exec(`
  CREATE TABLE IF NOT EXISTS applications (
    id TEXT PRIMARY KEY, received_at TEXT NOT NULL, name TEXT NOT NULL,
    email TEXT NOT NULL, role TEXT NOT NULL, availability TEXT NOT NULL,
    intro TEXT NOT NULL, consent INTEGER NOT NULL CHECK (consent = 1)
  )
`);

if (process.argv.includes('--list')) {
  console.log(JSON.stringify(db.prepare('SELECT * FROM applications ORDER BY received_at DESC').all(), null, 2));
  db.close();
  process.exit(0);
}

const storeApplication = db.prepare('INSERT INTO applications VALUES (?, ?, ?, ?, ?, ?, ?, 1)');
const roles = new Set(['僕人／外場', '甜點／飲品', '兩者皆可']);
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.ttf': 'font/ttf', '.mp4': 'video/mp4',
};

function json(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(body));
}

async function receiveApplication(request, response) {
  if (request.headers.origin !== `http://${request.headers.host}` ||
      request.headers['content-type'] !== 'application/json') {
    return json(response, 403, { message: '請從招募頁送出應徵。' });
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size <= 8192) chunks.push(chunk);
  }
  if (size > 8192) return json(response, 413, { message: '應徵內容太長，請縮短後再送出。' });

  let fields;
  try {
    fields = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return json(response, 400, { message: '表單格式有誤，請重新送出。' });
  }
  const clean = key => typeof fields?.[key] === 'string' ? fields[key].trim() : '';
  const [name, email, role, availability, intro] = ['name', 'email', 'role', 'availability', 'intro'].map(clean);
  if (!name || name.length > 60 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !roles.has(role) || availability.length > 120 || intro.length > 1000 || fields?.consent !== 'yes') {
    return json(response, 422, { message: '請確認姓名、Email、應徵工作及同意欄位。' });
  }
  const id = randomUUID();
  storeApplication.run(id, new Date().toISOString(), name, email, role, availability, intro);
  return json(response, 201, { id });
}

createServer({ requestTimeout: 15000 }, async (request, response) => {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  try {
    if (![`${host}:${port}`, `localhost:${port}`].includes(request.headers.host)) {
      return json(response, 403, { message: '請使用本機網址。' });
    }
    const pathname = decodeURIComponent(new URL(request.url, `http://${host}`).pathname);
    if (pathname === '/api/applications') {
      if (request.method === 'GET') return json(response, 200, { accepting: true });
      if (request.method === 'POST') return await receiveApplication(request, response);
      return json(response, 405, { message: '不支援這個方法。' });
    }
    const urlPath = pathname === '/' ? '/index.html' : pathname;
    const file = resolve(site, '.' + urlPath);
    const type = types[extname(file).toLowerCase()];
    if (request.method !== 'GET' || !file.startsWith(resolve(site) + sep) || !type ||
        !/^\/(?:assets\/|(?:index|menu|staff|visit|recruit)\.html$)/.test(urlPath)) {
      return json(response, 404, { message: '找不到頁面。' });
    }
    const info = await stat(file).catch(() => null);
    if (!info?.isFile()) return json(response, 404, { message: '找不到檔案。' });
    response.writeHead(200, { 'Content-Type': type, 'Content-Length': info.size });
    createReadStream(file).on('error', () => response.destroy()).pipe(response);
  } catch {
    if (!response.headersSent) json(response, 500, { message: '目前無法儲存，請稍後再試。' });
    else response.destroy();
  }
}).listen(port, host, () => console.log(`店員招募：http://${host}:${port}/recruit.html#apply`));
