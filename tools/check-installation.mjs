// Read-only comparison for Streamer.bot 1.0.7. The report contains no profile
// names, IDs, paths, code, credentials, globals or payloads. Never call DoAction.
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import WebSocket from 'ws';

const self = fileURLToPath(import.meta.url);
const folders = ['overlay', 'control', 'shared'];
const json = file => JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const normalize = text => text.replace(/\r\n/g, '\n').trim();
const named = value => typeof value === 'string' && !!value.trim();
const identity = value => named(value) && !/[\u0000-\u001f\ufffd]/.test(value);
const uniqueId = (actions, action) => named(action?.id) && actions.filter(a => a.id === action.id).length === 1;
const pushActions = actions => actions.filter(a => a.name === 'Timbre Push');
const local = server => server?.address === '127.0.0.1' && Number.isInteger(server.port)
  && server.port >= 1 && server.port <= 65535;

function* assets(root, folder = '') {
  for (const e of readdirSync(join(root, folder), { withFileTypes: true })) {
    const path = folder + e.name;
    if (e.isDirectory()) yield* assets(root, path + '/');
    else if (e.isFile() && /\.(html|css|js|woff2)$/.test(path)) {
      yield { path, bytes: readFileSync(join(root, path)) };
    }
  }
}

function matchesSource(encoded, source) {
  if (!source || typeof encoded !== 'string') return false;
  // Buffer.from tolerates broken base64, including junk after padding.
  // Check that the saved C# can actually be decoded by the bot.
  const compact = encoded.replace(/[ \t\r\n]/g, '');
  const bytes = Buffer.from(compact, 'base64');
  return bytes.toString('base64') === compact && normalize(bytes.toString('utf8')) === source;
}

function checkSaved(db, root) {
  const matches = pushActions(db.actions);
  const action = matches.length === 1 ? matches[0] : null;
  const queues = db.queues.filter(q => q.id === action?.queue);
  const step = Array.isArray(action?.subActions) && action.subActions.length === 1 ? action.subActions[0] : null;
  const source = normalize(readFileSync(join(root, 'actions', 'timbre-push.cs'), 'utf8'));
  return {
    action: action?.enabled === true && uniqueId(db.actions, action) && action.concurrent === false &&
      Array.isArray(action.triggers) && action.triggers.length === 0,
    step: step?.type === 99999 && step.enabled === true,
    revision: matchesSource(step?.byteCode, source),
    queue: named(action?.queue) && queues.length === 1 && queues[0].blocking === true &&
      db.actions.filter(a => a.queue === action.queue).length === 1,
  };
}

// A matching Hello is required even for the read-only action listing. Keep
// the socket open until the HTTP comparison ends and reject identity changes.
async function checkOnline(settings, actions, files) {
  const result = { identity: false, action: false, files: 0, complete: false };
  const abort = new AbortController();
  const ws = new WebSocket('ws://127.0.0.1:' + settings.websockets.port + '/', { handshakeTimeout: 5000 });
  const timer = setTimeout(() => abort.abort(), 30000);
  try {
    const list = await new Promise(resolveList => {
      const stop = () => { abort.abort(); resolveList(null); };
      ws.on('error', stop);
      ws.on('close', stop);
      abort.signal.addEventListener('abort', () => resolveList(null), { once: true });
      ws.on('message', raw => {
        let m;
        try { m = JSON.parse(raw); } catch { return; }
        if (m?.request === 'Hello') {
          if (result.identity || m.authentication || m.info?.name !== settings.instanceName ||
              m.info?.instanceId !== settings.instanceId) return stop();
          result.identity = true;
          ws.send(JSON.stringify({ request: 'GetActions', id: 'inventory' }));
        } else if (result.identity && m?.id === 'inventory') {
          resolveList(m.status === 'ok' && Array.isArray(m.actions) ? m.actions : null);
        }
      });
    });
    if (!list) return result;
    const matches = pushActions(list);
    const saved = pushActions(actions);
    result.action = matches.length === 1 && uniqueId(list, matches[0]) && matches[0].enabled === true &&
      saved.length === 1 && saved[0].id === matches[0].id;
    const origin = 'http://127.0.0.1:' + settings.http.port;
    for (const { path, bytes } of files) {
      const response = await fetch(origin + '/' + path, { redirect: 'error', signal: abort.signal });
      if (response.ok && Buffer.from(await response.arrayBuffer()).equals(bytes)) result.files++;
    }
    result.complete = !abort.signal.aborted && ws.readyState === WebSocket.OPEN && result.files === files.length;
  } catch {
    result.complete = false;
  } finally {
    clearTimeout(timer);
    ws.terminate();
  }
  return result;
}

export async function inspectInstallation({ data, instance, online = false, root = resolve(dirname(self), '..') }) {
  const settings = json(join(data, 'settings.json'));
  const db = json(join(data, 'actions.json'));
  const saved = checkSaved(db, root);
  saved.identity = identity(instance) && instance === settings.instanceName && identity(settings.instanceId);
  saved.endpoints = local(settings.websockets) && local(settings.http) &&
    settings.websockets.endpoint === '/' && !settings.websockets.enableAuth;
  const files = [];
  const maps = {};
  for (const folder of folders) {
    const route = 'timbre-' + folder;
    const mapped = settings.http?.mapping?.[route];
    const items = [...assets(join(root, folder))];
    maps[route] = items.length > 0 && named(mapped) && isAbsolute(mapped) && items.every(({ path, bytes }) => {
      try { return bytes.equals(readFileSync(join(mapped, path))); } catch { return false; }
    });
    for (const item of items) files.push({ ...item, path: route + '/' + item.path });
  }
  const running = online && saved.identity && saved.endpoints
    ? await checkOnline(settings, db.actions, files) : null;
  const ok = Object.values(saved).every(Boolean) && Object.values(maps).every(Boolean) &&
    (!online || !!(running?.identity && running.action && running.complete));
  return { ok, saved, maps, files: files.length, online: running };
}

if (process.argv[1] && resolve(process.argv[1]) === self) {
  try {
    const { values } = parseArgs({ options: {
      data: { type: 'string' }, instance: { type: 'string' }, online: { type: 'boolean' },
    } });
    if (!values.data || !named(values.instance)) throw new Error();
    const report = await inspectInstallation(values);
    console.log(JSON.stringify(report, null, 2));
    if (!report.ok) process.exitCode = 1;
  } catch {
    console.error('Check the data folder, settings.json and actions.json. Use --data <folder> --instance <exact name> [--online].');
    process.exitCode = 2;
  }
}
