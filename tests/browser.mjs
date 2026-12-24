// Optional Chromium smoke test. Set CHROME_BIN to a Chromium executable.
import { spawn } from 'node:child_process';
import { mkdtemp, symlink, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';

if (!process.env.CHROME_BIN) throw new Error('Set CHROME_BIN to a Chromium executable.');
const dir = await mkdtemp(join(tmpdir(), 'dev-input-lab-'));
const site = resolve(new URL('..', import.meta.url).pathname);
const sleep = ms => new Promise(r => setTimeout(r, ms));
let server, chrome, ws;
async function until(fn) {
  let error;
  for (let i = 0; i < 100; i++) {
    try { const value = await fn(); if (value) return value; } catch (e) { error = e; }
    await sleep(100);
  }
  throw error || new Error('Timed out');
}
try {
  await symlink(site, join(dir, 'oss-tools'), 'dir');
  server = spawn('python3', ['-u','-m','http.server','0','--bind','127.0.0.1','--directory',dir], {stdio:['ignore','pipe','pipe']});
  let serverLog = '';
  server.stdout.on('data', b => serverLog += b);
  const port = await until(() => /port (\d+)/.exec(serverLog)?.[1]);
  const base = 'http://127.0.0.1:' + port + '/oss-tools/';
  chrome = spawn(process.env.CHROME_BIN, ['--headless','--disable-gpu','--no-first-run',
    '--no-default-browser-check','--remote-debugging-port=0','--user-data-dir=' + join(dir,'profile'),'about:blank'],
    {stdio:'ignore'});
  const debugPort = await until(async () => (await readFile(join(dir,'profile','DevToolsActivePort'),'utf8')).split('\n')[0]);
  const targets = await (await fetch('http://127.0.0.1:' + debugPort + '/json/list')).json();
  ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0;
  const pending = new Map();
  ws.onmessage = ({data}) => {
    const msg = JSON.parse(data);
    if (pending.has(msg.id)) { const {resolve, reject} = pending.get(msg.id); pending.delete(msg.id); msg.error ? reject(msg.error) : resolve(msg.result); }
  };
  function cdp(method, params = {}) {
    return new Promise((resolve,reject) => { const n = ++id; pending.set(n,{resolve,reject}); ws.send(JSON.stringify({id:n,method,params})); });
  }
  async function evaluate(expression) {
    const response = await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if (response.exceptionDetails) throw new Error(response.exceptionDetails.text);
    return response.result.value;
  }
  await cdp('Page.enable');
  await cdp('Page.navigate',{url:base + 'csv/'});
  await until(() => evaluate("document.querySelectorAll('#catalog .fixture').length === 15 && document.readyState === 'complete'"));
  // Wait until module has bound its filter listener.
  await sleep(300);
  assert.equal(await evaluate("document.querySelector('#encoding').value='cp949'; document.querySelector('#encoding').dispatchEvent(new Event('change')); document.querySelectorAll('#catalog .fixture').length"), 3);
  assert.equal(await evaluate("fetch(document.querySelector('#catalog a').href).then(r=>r.ok && r.arrayBuffer()).then(b=>b.byteLength > 0)"), true);
  await cdp('Page.navigate',{url:base + 'ime/'});
  await until(() => evaluate("document.readyState === 'complete' && document.querySelector('#os')?.options.length > 0"));
  const result = await evaluate(`(() => {
    document.querySelector('#language').value='ja';
    document.querySelector('#start').click();
    const field=document.querySelector('#title');
    field.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));
    field.value='日本語入力';
    field.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertCompositionText',isComposing:true,data:'日本語入力'}));
    field.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:'日本語入力'}));
    document.querySelector('#finish').click();
    return JSON.parse(document.querySelector('#output').value);
  })()`);
  assert.equal(result.source, 'recorded');
  assert.equal(result.finalState, 'target');
  assert.ok(result.events.some(e => e.type === 'compositionend'));
  assert.ok(!JSON.stringify(result).includes('日本語入力'));
  assert.equal(await evaluate("document.querySelector('#download').disabled"), false);
  console.log('Chromium subpath smoke passed: CSV catalog, filters, downloads, IME capture and export.');
} finally {
  ws?.close(); chrome?.kill(); server?.kill();
  await sleep(300);
  await rm(dir, {recursive:true,force:true,maxRetries:5,retryDelay:200});
}
