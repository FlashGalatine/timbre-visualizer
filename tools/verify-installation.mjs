// Run with the Node suite. Everything below uses a throwaway data directory
// and ephemeral loopback ports, including the negative cases.
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { WebSocketServer } from 'ws';
import { inspectInstallation } from './check-installation.mjs';

export async function verifyInstallation(ok) {
  const root = mkdtempSync(join(tmpdir(), 'timbre-check-'));
  const name = 'Studio + A';
  const code = 'class Example {\n    // Only for the test.\n}';
  const action = { name: 'Timbre Push', id: 'action-id', enabled: true, concurrent: false,
    queue: 'queue-id', triggers: [], subActions: [{ type: 99999, enabled: true,
      byteCode: Buffer.from(code.replaceAll('\n', '\r\n') + '\r\n').toString('base64') }] };
  const queue = { id: 'queue-id', blocking: true };
  const mapping = {};
  const routes = new Map();
  const requests = [], reads = [];
  let hello = { name, instanceId: 'same-id' }, running = [action], stale = false;
  const http = createServer((req, res) => {
    reads.push(req.url);
    if (!routes.has(req.url)) { res.writeHead(404); return res.end(); }
    res.end(stale ? 'old' : routes.get(req.url));
  });
  const ws = new WebSocketServer({ host: '127.0.0.1', port: 0 });
  const listening = once(ws, 'listening');
  ws.on('connection', socket => {
    socket.on('message', raw => {
      const request = JSON.parse(raw);
      requests.push(request.request);
      socket.send(JSON.stringify({ id: request.id, status: 'ok', actions: running }));
    });
    socket.send(JSON.stringify({ request: 'Hello', info: hello }));
  });
  try {
    http.listen(0, '127.0.0.1');
    await Promise.all([once(http, 'listening'), listening]);
    const settings = { instanceName: name, instanceId: hello.instanceId,
      http: { address: '127.0.0.1', port: http.address().port, mapping },
      websockets: { address: '127.0.0.1', port: ws.address().port, endpoint: '/', authPassword: 'private' } };
    const actions = { actions: [action], queues: [queue] };
    const save = (file, obj) => writeFileSync(join(root, file + '.json'), '\ufeff' + JSON.stringify(obj));
    const run = async (online = false) => {
      save('settings', settings);
      save('actions', actions);
      return inspectInstallation({ data: root, instance: name, root, online });
    };
    mkdirSync(join(root, 'actions'));
    writeFileSync(join(root, 'actions/timbre-push.cs'), code);
    for (const folder of ['overlay', 'control', 'shared']) {
      const dir = join(root, folder);
      mapping['timbre-' + folder] = dir;
      mkdirSync(join(dir, 'sub'), { recursive: true });
      const file = 'sub/a.js';
      writeFileSync(join(dir, file), folder);
      routes.set('/timbre-' + folder + '/' + file, folder);
    }
    const offline = await run();
    ok(offline.ok && offline.online === null && !requests.length && !reads.length, 'saved check needs no connection and tolerates C# line endings');
    const live = await run(true);
    ok(live.ok && live.online?.files === 3 && requests.join() === 'GetActions' && reads.length === 3,
      'read-only check verifies identity, running action and all mapped bytes');
    ok(![root, name, 'private', action.id, queue.id, hello.instanceId, code].some(s => JSON.stringify(live).includes(s)),
      'report contains no paths, names, credentials, identifiers or source text');

    for (const [item, key, value, label] of [
      [action, 'enabled', false, 'disabled action'], [action, 'concurrent', true, 'concurrent action'],
      [action, 'enabled', 'false', 'unrecognized action flag'],
      [action, 'concurrent', undefined, 'unknown concurrency setting'],
      [action, 'triggers', '', 'missing trigger list'],
      [action.subActions[0], 'byteCode', action.subActions[0].byteCode + '!', 'malformed encoded C#'],
      [actions, 'actions', [action, { name: 'Unrelated', id: action.id }], 'duplicate action ID'],
      [settings, 'instanceId', 'invalid\uFFFD', 'identity the pages would refuse'],
      [action, 'triggers', [{}], 'unexpected trigger'], [action, 'subActions', [], 'missing step'],
      [action.subActions[0], 'enabled', false, 'disabled step'], [action.subActions[0], 'type', 1, 'non-C# step'],
      [action.subActions[0], 'byteCode', 'YmFk', 'outdated embedded action'],
      [actions, 'actions', [action, action], 'duplicate action'],
      [queue, 'blocking', false, 'nonblocking queue'], [actions, 'queues', [], 'missing queue'],
      [actions, 'actions', [action, { queue: queue.id }], 'shared queue'],
      [settings.http, 'mapping', {}, 'missing maps'], [mapping, 'timbre-overlay', mapping['timbre-control'], 'wrong mapped bytes'],
      [settings, 'instanceName', 'Other', 'mismatched saved identity'],
      [settings.websockets, 'address', '0.0.0.0', 'non-loopback WebSocket'],
      [settings.http, 'address', 'localhost.example', 'non-loopback HTTP'],
    ]) {
      const keep = item[key];
      item[key] = value;
      const result = await run();
      item[key] = keep;
      ok(!result.ok && !JSON.stringify(result).includes('private'), 'installation check flags ' + label);
    }
    hello.name = 'Studio B';
    const wrong = await run(true);
    ok(!wrong.ok && requests.length === 1 && reads.length === 3, 'wrong name with a shared ID stops before requests or HTTP reads');
    hello = { name, instanceId: 'wrong-id' };
    ok(!(await run(true)).ok && requests.length === 1 && reads.length === 3, 'wrong ID also stops before any requests');
    hello.instanceId = settings.instanceId;
    running = [{ ...action, id: 'wrong' }];
    ok(!(await run(true)).ok, 'a different running action cannot certify this installation');
    running = [action, { name: 'Other', id: action.id }];
    ok(!(await run(true)).ok, 'a duplicate running ID cannot identify the expected action');
    running = [action];
    stale = true;
    ok(!(await run(true)).ok && requests.every(r => r === 'GetActions'), 'stale HTTP files fail without invoking any action');
  } finally {
    for (const client of ws.clients) client.terminate();
    ws.close();
    http.close();
    rmSync(root, { recursive: true, force: true });
  }
}
