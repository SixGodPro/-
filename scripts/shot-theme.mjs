/**
 * 截指定主题下的页面（用于检查浅色配色）。
 * 用法：node scripts/shot-theme.mjs <url> <light|dark> <输出路径> [w] [h]
 */
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { writeFile } from 'node:fs/promises';

const url = process.argv[2] ?? 'http://localhost:4321/';
const theme = process.argv[3] ?? 'light';
const out = process.argv[4] ?? 'shot.png';
const width = Number(process.argv[5] ?? 1440);
const height = Number(process.argv[6] ?? 900);
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 9800 + Math.floor(Math.random() * 150);

const proc = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${process.env.TEMP}\\edge-theme-${Date.now()}`,
  `--window-size=${width},${height}`, 'about:blank',
], { stdio: 'ignore' });

async function cdpUrl() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      const j = await r.json();
      if (j.webSocketDebuggerUrl) return j.webSocketDebuggerUrl;
    } catch { /* retry */ }
    await sleep(200);
  }
  throw new Error('DevTools 未响应');
}

const ws = new WebSocket(await cdpUrl());
let id = 0;
const pending = new Map();
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    const { resolve, reject } = pending.get(m.id);
    pending.delete(m.id);
    m.error ? reject(new Error(JSON.stringify(m.error))) : resolve(m.result);
  }
});
await new Promise((r) => ws.addEventListener('open', r, { once: true }));

const send = (method, params = {}, sessionId) =>
  new Promise((resolve, reject) => {
    const i = ++id;
    pending.set(i, { resolve, reject });
    ws.send(JSON.stringify({ id: i, method, params, sessionId }));
  });

const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
await send('Page.enable', {}, sessionId);
await send('Emulation.setDeviceMetricsOverride',
  { width, height, deviceScaleFactor: 1, mobile: width < 700 }, sessionId);

// 先写入主题偏好，再导航，避免闪一下暗色
await send('Page.navigate', { url: url.replace(/\/$/, '') + '/__nonexistent__' }, sessionId).catch(() => {});
await sleep(300);
const ev = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }, sessionId);
  return r.result?.value;
};
await send('Page.navigate', { url }, sessionId);
await sleep(1200);
await ev(`localStorage.setItem('theme', ${JSON.stringify(theme)}); document.documentElement.dataset.theme = ${JSON.stringify(theme)}; true`);
await ev(`(async () => {
  for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); }
  window.scrollTo(0, 0);
  document.querySelectorAll('.reveal').forEach(el => el.classList.add('is-in'));
  await new Promise(r => setTimeout(r, 500));
  return true;
})()`);
await sleep(400);

const shot = await send('Page.captureScreenshot', { format: 'png' }, sessionId);
await writeFile(out, Buffer.from(shot.data, 'base64'));
console.log(`saved ${out} (theme=${theme}, ${width}x${height})`);

ws.close();
proc.kill();
process.exit(0);
