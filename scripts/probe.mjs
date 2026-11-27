/**
 * 技术探测：抓一个页面的框架、字体、配色、动效实现线索。
 * 用法：node scripts/probe.mjs <url> [w] [h]
 */
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const positional = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const url = positional[0];
const width = Number(positional[1] ?? 1440);
const height = Number(positional[2] ?? 900);
if (!url) {
  console.error('用法: node scripts/probe.mjs <url> [w] [h] [--shot=out.png]');
  process.exit(1);
}

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 9700 + Math.floor(Math.random() * 200);

const proc = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${process.env.TEMP}\\edge-probe-${Date.now()}`,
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
await send('Page.navigate', { url }, sessionId);
await sleep(6000);

const ev = async (expr) => {
  const r = await send('Runtime.evaluate',
    { expression: expr, returnByValue: true, awaitPromise: true }, sessionId);
  if (r.exceptionDetails) return { error: r.exceptionDetails.text };
  return r.result.value;
};

const info = await ev(`(() => {
  const cs = (el) => el ? getComputedStyle(el) : null;
  const body = cs(document.body);
  const root = document.documentElement;

  // 框架线索
  const scripts = [...document.scripts].map(s => s.src).filter(Boolean);
  const signals = {
    nuxt: !!window.__NUXT__,
    next: !!window.__NEXT_DATA__,
    vite: scripts.some(s => s.includes('/assets/')) || !!document.querySelector('script[type=module][src*=assets]'),
    vue: !!document.querySelector('[data-v-app]') || !!window.__VUE__,
    react: !!document.querySelector('#root') || !!window.__REACT_DEVTOOLS_GLOBAL_HOOK__,
    astro: !!document.querySelector('[astro-island]') || !!document.querySelector('astro-island'),
  };

  // canvas / 动效
  const canvases = [...document.querySelectorAll('canvas')].map(c => ({
    w: c.width, h: c.height,
    cls: (c.className || '').toString(),
    pos: cs(c).position,
  }));

  // 自定义光标 / 特殊元素
  const custom = [...document.querySelectorAll('[class*="cursor"], [class*="particle"], [class*="grain"], [class*="noise"]')]
    .slice(0, 10).map(el => (el.className || '').toString().slice(0, 50));

  // 字体
  const fontFaces = [];
  for (const sheet of document.styleSheets) {
    try {
      for (const rule of sheet.cssRules) {
        if (rule.type === CSSRule.FONT_FACE_RULE) {
          const src = rule.style.getPropertyValue('src') || '';
          fontFaces.push({
            family: rule.style.getPropertyValue('font-family'),
            weight: rule.style.getPropertyValue('font-weight'),
            src: src.slice(0, 80),
            format: (src.match(/format\\(['"]?(\\w+)/) || [])[1] || '',
          });
        }
      }
    } catch { /* 跨域样式表跳过 */ }
  }

  // 主要色值与圆角
  const pick = (sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const s = cs(el);
    return {
      bg: s.backgroundColor, color: s.color, font: s.fontFamily.slice(0, 60),
      size: s.fontSize, weight: s.fontWeight, radius: s.borderRadius,
      backdrop: s.backdropFilter && s.backdropFilter !== 'none' ? s.backdropFilter : null,
    };
  };

  return {
    title: document.title,
    docHeight: document.documentElement.scrollHeight,
    bodyBg: body.backgroundColor,
    bodyColor: body.color,
    bodyFont: body.fontFamily,
    rootClass: root.className,
    signals,
    canvases,
    custom,
    fontFaces: fontFaces.slice(0, 8),
    cssVars: (() => {
      const out = {};
      const s = getComputedStyle(root);
      for (const name of ['--bg','--color','--accent','--font','--radius','--primary']) {
        const v = s.getPropertyValue(name);
        if (v) out[name] = v.trim();
      }
      return out;
    })(),
    samples: {
      header: pick('header, nav'),
      hero: pick('h1'),
      clock: (() => {
        const el = [...document.querySelectorAll('*')].find(e =>
          /^\\d{2}:\\d{2}$/.test((e.textContent || '').trim()) && e.children.length === 0);
        if (!el) return null;
        const s = cs(el);
        return {
          text: el.textContent.trim(),
          size: s.fontSize,
          weight: s.fontWeight,
          family: s.fontFamily.slice(0, 60),
          letterSpacing: s.letterSpacing,
        };
      })(),
      card: pick('[class*="card"], [class*="music"], [class*="box"]'),
    },
  };
})()`);

console.log(JSON.stringify(info, null, 2));

// --shot=<path> 截整页（等懒加载内容出来）
const shotArg = process.argv.find((a) => a.startsWith('--shot='));
if (shotArg) {
  const { writeFile } = await import('node:fs/promises');
  // 滚到底再回顶，触发懒加载和入场动画
  await ev(`(async () => {
    const h = document.documentElement.scrollHeight;
    for (let y = 0; y < h; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); }
    window.scrollTo(0, 0);
    await new Promise(r => setTimeout(r, 1200));
    return true;
  })()`);
  await sleep(1500);
  const shot = await send('Page.captureScreenshot',
    { format: 'png', captureBeyondViewport: true }, sessionId);
  await writeFile(shotArg.slice(7), Buffer.from(shot.data, 'base64'));
  console.log(`screenshot: ${shotArg.slice(7)}`);
}

ws.close();
proc.kill();
process.exit(0);
