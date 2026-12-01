import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, writeFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

async function start(directory, environment = {}) {
  const process = spawn(globalThis.process.execPath, ['dist-server/server.js'], {
    env: { ...globalThis.process.env, ...environment, PORT: '0', DATA_DIR: directory }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  let errors = ''; process.stderr.on('data', chunk => { errors += chunk; });
  const port = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => { process.kill(); reject(new Error('Server startup timed out: ' + errors)); }, 5000);
    process.stdout.on('data', data => { const match = /listening on (\d+)/.exec(String(data)); if (match) { clearTimeout(timer); resolve(Number(match[1])); } });
    process.once('exit', () => { clearTimeout(timer); reject(new Error('Server exited: ' + errors)); });
  });
  return { url: `http://127.0.0.1:${port}`, async stop() { const done = once(process, 'exit'); process.kill('SIGTERM'); await done; } };
}
async function patch(server, revision, settings, headers = {}) {
  return fetch(server.url + '/api/settings', { method: 'PATCH', headers: { 'Content-Type': 'application/json', 'If-Match': `"${revision}"`, ...headers }, body: JSON.stringify(settings) });
}

test('sliders persist across process/image restarts and do not get replaced by new stack defaults', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'winter-persist-')); let server;
  try {
    server = await start(directory);
    const initial = await (await fetch(server.url + '/api/settings')).json();
    assert.equal(initial.revision, 0);
    const response = await patch(server, 0, { brightness: 65, snow: 1.45, christmasLights: 1.65, scene: 'overlook', trainMinutes: 5, yetiEnabled: false, scheduleTimezone: 'Pacific/Auckland', fireworksEnabled: false });
    assert.equal(response.status, 200);
    const stored = await response.json(); assert.equal(stored.revision, 1);
    assert.equal((await readdir(directory)).filter(f => f.endsWith('.tmp')).length, 0);
    await server.stop(); server = await start(directory, { WINTER_BRIGHTNESS: '20', WINTER_SNOW: '0', WINTER_SCENE: 'alpine' });
    const restored = await (await fetch(server.url + '/api/settings')).json();
    assert.deepEqual(restored, stored);
    assert.equal(JSON.parse(await readFile(join(directory, 'settings.json'), 'utf8')).settings.christmasLights, 1.65);
  } finally { if (server) await server.stop(); await rm(directory, { recursive: true, force: true }); }
});

test('older settings gain new defaults while preserving their values and unknown future fields', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'winter-upgrade-')); let server;
  try {
    await writeFile(join(directory, 'settings.json'), JSON.stringify({ schemaVersion: 1, revision: 7, settings: { brightness: 55, snow: .85, seed: 'my-valley', futureDecoration: 'keep-me' } }));
    server = await start(directory);
    const doc = await (await fetch(server.url + '/api/settings')).json();
    assert.equal(doc.settings.brightness, 55); assert.equal(doc.settings.scene, 'alpine'); assert.equal(doc.settings.christmasLights, .6);
    assert.equal((await patch(server, 7, { scene: 'christmas' })).status, 200);
    assert.equal(JSON.parse(await readFile(join(directory, 'settings.json'), 'utf8')).settings.futureDecoration, 'keep-me');
  } finally { if (server) await server.stop(); await rm(directory, { recursive: true, force: true }); }
});

test('concurrent controllers cannot overwrite each other silently; invalid and cross-origin writes fail', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'winter-concurrent-')); let server;
  try {
    server = await start(directory);
    const responses = await Promise.all([patch(server, 0, { snow: .7 }), patch(server, 0, { brightness: 80 })]);
    assert.deepEqual(responses.map(r => r.status).sort(), [200, 409]);
    const current = await (await fetch(server.url + '/api/settings')).json(); assert.equal(current.revision, 1);
    for (const settings of [{ snow: -1 }, { christmasLights: 9 }, { scene: 'unknown' }, { shift: 'yes' }]) assert.equal((await patch(server, 1, settings)).status, 400);
    assert.equal((await patch(server, 1, { snow: .5 }, { Origin: 'https://unrelated.example' })).status, 403);
    assert.equal((await (await fetch(server.url + '/api/settings')).json()).revision, 1);
    assert.equal((await fetch(server.url + '/settings')).status, 200);
    assert.equal((await fetch(server.url + '/server.ts')).status, 404);
    assert.equal((await fetch(server.url + '/api/settings')).headers.get('cache-control'), 'no-store');
  } finally { if (server) await server.stop(); await rm(directory, { recursive: true, force: true }); }
});

test('a corrupt or newer settings file is preserved rather than silently reset', async () => {
  for (const contents of ['{broken', JSON.stringify({ schemaVersion: 999, revision: 1, settings: {} })]) {
    const directory = await mkdtemp(join(tmpdir(), 'winter-invalid-'));
    try {
      await writeFile(join(directory, 'settings.json'), contents);
      await assert.rejects(start(directory), /Server exited/);
      assert.equal(await readFile(join(directory, 'settings.json'), 'utf8'), contents);
    } finally { await rm(directory, { recursive: true, force: true }); }
  }
});
