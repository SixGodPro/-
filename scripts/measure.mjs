/**
 * 截取整页长图（用于检查版式节奏）。
 * 用法：node scripts/measure.mjs <url> <w> <h> <输出路径> --full
 */
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { writeFile } from 'node:fs/promises';

const url = process.argv[2] ?? 'http://localhost:4321/';
const width = Number(process.argv[3] ?? 1440);
const height = Number(process.argv[4] ?? 900);
const positionalArgs = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const shotPath = positionalArgs[3];
const full = process.argv.includes('--full');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 9377 + Math.floor(Math.random() * 200);

const proc = spawn(
  EDGE,
  [
    '--headless=new',
    '--use-angle=swiftshader',
    '--no-first-run',
    '--no-default-browser-check',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${process.env.TEMP}\\edge-cdp-${Date.now()}`,
    `--window-size=${width},${height}`,
    'about:blank',
  ],
  { stdio: 'ignore' }
);

async function cdpUrl() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      const json = await res.json();
      if (json.webSocketDebuggerUrl) return json.webSocketDebuggerUrl;
    } catch {
      /* 还没起来 */
    }
    await sleep(200);
  }
  throw new Error('DevTools 没有响应');
}

const ws = new WebSocket(await cdpUrl());
let id = 0;
const pending = new Map();
const logs = [];

ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
  } else if (msg.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(msg.params.type)) {
    logs.push(`${msg.params.type}: ${msg.params.args.map((a) => a.value ?? a.description).join(' ')}`);
  } else if (msg.method === 'Runtime.exceptionThrown') {
    logs.push(`exception: ${msg.params.exceptionDetails.text}`);
  }
});
await new Promise((r) => ws.addEventListener('open', r, { once: true }));

const send = (method, params = {}, sessionId) =>
  new Promise((resolve, reject) => {
    const msgId = ++id;
    pending.set(msgId, { resolve, reject });
    ws.send(JSON.stringify({ id: msgId, method, params, sessionId }));
  });

const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
await send('Runtime.enable', {}, sessionId);
await send('Page.enable', {}, sessionId);
await send(
  'Emulation.setDeviceMetricsOverride',
  { width, height, deviceScaleFactor: 1, mobile: width < 700 },
  sessionId
);
await send('Page.navigate', { url }, sessionId);
await sleep(2200);

const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId);
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
  return r.result.value;
};

// 触发所有入场动画，否则长图下半截全是透明的
await evaluate(`(async () => {
  const step = Math.round(window.innerHeight * 0.8);
  for (let y = 0; y < document.body.scrollHeight; y += step) {
    window.scrollTo(0, y);
    await new Promise(r => setTimeout(r, 90));
  }
  window.scrollTo(0, 0);
  await new Promise(r => setTimeout(r, 600));
  document.querySelectorAll('.reveal').forEach(el => el.classList.add('is-in'));
  await new Promise(r => setTimeout(r, 900));
  return true;
})()`);

const report = await evaluate(`(() => {
  const vw = document.documentElement.clientWidth;
  const offenders = [...document.querySelectorAll('body *')].map(el => {
    const r = el.getBoundingClientRect();
    return { tag: el.tagName.toLowerCase(), cls: (el.className || '').toString().slice(0, 44),
             left: Math.round(r.left), right: Math.round(r.right) };
  }).filter(o => o.right > vw + 1 || o.left < -1).slice(0, 10);
  return {
    vw, scrollWidth: document.documentElement.scrollWidth,
    docHeight: document.documentElement.scrollHeight,
    offenders,
    sections: [...document.querySelectorAll('.section__title')].map(e => e.textContent.trim()),
    counts: {
      tracks: document.querySelectorAll('.track').length,
      tiles: document.querySelectorAll('.tile').length,
      cards: document.querySelectorAll('.card').length,
      revealed: document.querySelectorAll('.reveal.is-in').length,
      totalReveal: document.querySelectorAll('.reveal').length,
    },
  };
})()`);

console.log(JSON.stringify({ url, viewport: `${width}x${height}`, ...report, logs }, null, 2));

// --eval=<expr> 打印任意表达式的结果，排查样式用
const evalArg = process.argv.find((a) => a.startsWith('--eval='));
if (evalArg) {
  const r = await evaluate(evalArg.slice(7));
  console.log('EVAL:', JSON.stringify(r, null, 2));
}

if (shotPath) {
  // --scroll=N：按真实视口滚到指定位置再截，避免 fixed 背景在超长视口下失真
  const scrollArg = process.argv.find((a) => a.startsWith('--scroll='));
  if (scrollArg) {
    const y = Number(scrollArg.split('=')[1]) || 0;
    await evaluate(`window.scrollTo(0, ${y}); true`);
    await sleep(700);
  }
  const params = full ? { format: 'png', captureBeyondViewport: true } : { format: 'png' };
  if (full) {
    const { cssContentSize } = await send('Page.getLayoutMetrics', {}, sessionId);
    await send(
      'Emulation.setDeviceMetricsOverride',
      { width, height: Math.min(cssContentSize.height, 12000), deviceScaleFactor: 1, mobile: width < 700 },
      sessionId
    );
    await sleep(500);
  }
  const shot = await send('Page.captureScreenshot', params, sessionId);
  await writeFile(shotPath, Buffer.from(shot.data, 'base64'));
  console.log(`screenshot: ${shotPath}`);
}

ws.close();
proc.kill();
process.exit(0);
