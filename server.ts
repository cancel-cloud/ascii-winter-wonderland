import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFile, mkdir, open, rename, unlink } from 'node:fs/promises';
import { resolve, sep, extname } from 'node:path';
import { randomUUID } from 'node:crypto';
import { createAttractions } from './attractions.js';
import { createWinterMcp } from './mcp.js';
import { defaults, normalizeSettings, validatePatch, schemaVersion, type SettingsDocument } from './src/settings.js';

const root = resolve(process.env.STATIC_DIR || 'dist');
const dataDir = resolve(process.env.DATA_DIR || '.data');
const file = resolve(dataDir, 'settings.json');
const initial = { ...defaults };
for (const [key, env] of Object.entries({ brightness: 'WINTER_BRIGHTNESS', snow: 'WINTER_SNOW', christmasLights: 'WINTER_CHRISTMAS_LIGHTS', scene: 'WINTER_SCENE' })) {
  const value = process.env[env];
  if (value !== undefined) Object.assign(initial, validatePatch({ [key]: key === 'scene' ? value : Number(value) }));
}
let document: SettingsDocument = { schemaVersion, revision: 0, initialized: false, settings: initial };
let extraFields: Record<string, unknown> = {};
await mkdir(dataDir, { recursive: true });
try {
  const saved = JSON.parse(await readFile(file, 'utf8'));
  if (!Number.isSafeInteger(saved.schemaVersion) || saved.schemaVersion < 1) throw new Error('Invalid settings schema; restore a backup before starting.');
  if (saved.schemaVersion > schemaVersion) throw new Error('Settings were written by a newer version; refusing to downgrade them.');
  if (!saved.settings || typeof saved.settings !== 'object' || !Number.isSafeInteger(saved.revision) || saved.revision < 0) throw new Error('Invalid settings file; restore a backup before starting.');
  extraFields = saved.settings;
  document = { schemaVersion, revision: saved.revision, initialized: true, settings: normalizeSettings(saved.settings, initial) };
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
}
let writes: Promise<void> = Promise.resolve();
class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }
async function persist(next: SettingsDocument) {
  const temporary = resolve(dataDir, `.settings-${randomUUID()}.tmp`);
  try {
    const handle = await open(temporary, 'wx', 0o600);
    try { await handle.writeFile(JSON.stringify({ ...next, settings: { ...extraFields, ...next.settings } }, null, 2) + '\n'); await handle.sync(); }
    finally { await handle.close(); }
    await rename(temporary, file);
    const directory = await open(dataDir, 'r');
    try { await directory.sync(); } finally { await directory.close(); }
  } catch (error) { await unlink(temporary).catch(() => {}); throw error; }
}
function json(res: ServerResponse, status: number, value: unknown) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'ETag': `"${document.revision}"` });
  res.end(JSON.stringify(value));
}
async function body(req: IncomingMessage): Promise<unknown> {
  let size = 0; const chunks: Buffer[] = [];
  for await (const chunk of req) { size += chunk.length; if (size > 16_384) throw new HttpError(413, 'Settings request is too large.'); chunks.push(chunk); }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw new HttpError(400, 'Invalid JSON.'); }
}
async function updateSettings(patch: Partial<import('./src/settings.js').Settings>) {
 patch = validatePatch(patch);
 let result: SettingsDocument;
 const write = writes.then(async () => { const next = { schemaVersion, revision: document.revision + 1, initialized: true, settings: { ...document.settings, ...patch } }; await persist(next); document = next; result = next; });
 writes = write.catch(() => {}); await write; return result!;
}
const attractions = await createAttractions(dataDir,()=>document.settings);
const mcp = await createWinterMcp({ read: () => document, update: updateSettings, attractions });
const server = createServer({ requestTimeout: 15_000, headersTimeout: 10_000 }, async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'self'");
  try {
    const url = new URL(req.url || '/', 'http://localhost');
    if(mcp.enabled && !mcp.allowBrowserRequest(req)) throw new HttpError(403, 'Host or origin not allowed.');
    if (url.pathname === '/mcp') { await mcp.handle(req, res); return; }
    if (url.pathname === '/api/control-token') { if (!mcp.enabled) throw new HttpError(404, 'Not found.'); if (req.method !== 'GET') throw new HttpError(405, 'Use GET.'); json(res, 200, { token: mcp.connectionToken() }); return; }
    if (url.pathname === '/api/control-info' && req.method === 'GET') { json(res, 200, mcp.info()); return; }
    if (url.pathname === '/api/events') { if (req.method !== 'GET') throw new HttpError(405, 'Use GET.'); json(res, 200, mcp.events()); return; }
    if (url.pathname === '/api/attractions') {
      if(req.method!=='POST')throw new HttpError(405,'Use POST.');
      if(req.headers.origin&&req.headers.origin!==`http://${req.headers.host}`&&req.headers.origin!==`https://${req.headers.host}`)throw new HttpError(403,'Use this installation.');
      if(!req.headers['content-type']?.startsWith('application/json'))throw new HttpError(415,'Use application/json.');
      const input=await body(req) as Record<string,unknown>;
      if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!['attraction','grand','variant'].includes(k))||!['train','gift','villagers','yeti','fireworks','clear'].includes(input.attraction as string)||('grand'in input&&typeof input.grand!=='boolean')||('variant'in input&&(!Number.isInteger(input.variant)||Number(input.variant)<0||Number(input.variant)>4)))throw new HttpError(400,'Unknown attraction.');
      if(input.attraction==='clear'){attractions.clear();json(res,200,{cleared:true});return;}
      json(res,200,{event:attractions.trigger(input.attraction as 'train',input.grand===true,input.variant as number|undefined)});return;
    }
    if (url.pathname === '/connect' && !mcp.enabled) throw new HttpError(404, 'Not found.');
    if (url.pathname === '/health') { json(res, 200, { status: 'ok' }); return; }
    if (url.pathname === '/api/settings') {
      if (req.method === 'GET') { json(res, 200, document); return; }
      if (req.method !== 'PATCH') throw new HttpError(405, 'Use GET or PATCH.');
      const origin = req.headers.origin;
      if (origin && origin !== `http://${req.headers.host}` && origin !== `https://${req.headers.host}`) throw new HttpError(403, 'Settings must be changed from this installation.');
      if (!req.headers['content-type']?.startsWith('application/json')) throw new HttpError(415, 'Use application/json.');
      let patch;
      try { patch = validatePatch(await body(req)); } catch (error) { if (error instanceof HttpError) throw error; throw new HttpError(400, (error as Error).message); }
      const write = writes.then(async () => {
        if (req.headers['if-match'] !== `"${document.revision}"`) { json(res, 409, { error: 'Settings changed. Reload and retry.', ...document }); return; }
        const next = { schemaVersion, revision: document.revision + 1, initialized: true, settings: { ...document.settings, ...patch } };
        await persist(next); document = next;
        json(res, 200, document);
      });
      writes = write.catch(() => {});
      await write; return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, 'Method not allowed.');
    const pathname = decodeURIComponent(url.pathname);
    const path = resolve(root, '.' + (pathname === '/' || pathname === '/settings' ? '/index.html' : pathname === '/connect' ? '/connect.html' : pathname));
    if (!path.startsWith(root + sep)) throw new HttpError(404, 'Not found.');
    let bytes: Buffer;
    try { bytes = await readFile(path); } catch { throw new HttpError(404, 'Not found.'); }
    const mime: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' };
    res.writeHead(200, { 'Content-Type': mime[extname(path)] || 'application/octet-stream', 'Content-Length': bytes.length, 'Cache-Control': pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache' });
    res.end(req.method === 'HEAD' ? undefined : bytes);
  } catch (error) {
    const status = error instanceof HttpError ? error.status : 500;
    if (status === 500) console.error('Request failed:', (error as Error).message);
    if (!res.headersSent && !res.destroyed) json(res, status, { error: status === 500 ? 'Could not save settings. Check the data volume.' : (error as Error).message });
  }
});
server.listen(Number(process.env.PORT || 8080), '0.0.0.0', () => { const address = server.address(); console.log(`Winter Wonderland listening on ${address && typeof address === 'object' ? address.port : process.env.PORT}`); });
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => { void attractions.close().then(()=>server.close(() => process.exit(0))); });
