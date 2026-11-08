/**
 * 交互冒烟测试：主题切换、播放器、灯箱、跨页转场、reveal 动画。
 * 用法：node scripts/smoke.mjs [baseUrl]
 * 输出 PASS/FAIL 列表；有 FAIL 时退出码为 1。
 */
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const base = process.argv[2] ?? 'http://localhost:4321';
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 9500 + Math.floor(Math.random() * 300);

const proc = spawn(
  EDGE,
  [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--autoplay-policy=no-user-gesture-required',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${process.env.TEMP}\\edge-smoke-${Date.now()}`,
    '--window-size=1440,900',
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
      /* retry */
    }
    await sleep(200);
  }
  throw new Error('DevTools 没有响应');
}

const ws = new WebSocket(await cdpUrl());
let id = 0;
const pending = new Map();
const runtimeErrors = [];

ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
  } else if (msg.method === 'Runtime.exceptionThrown') {
    runtimeErrors.push(msg.params.exceptionDetails.text + ' ' +
      (msg.params.exceptionDetails.exception?.description ?? ''));
  } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    runtimeErrors.push('console.error: ' + msg.params.args.map((a) => a.value ?? a.description).join(' '));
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
await send('Emulation.setDeviceMetricsOverride',
  { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }, sessionId);

const ev = async (expression) => {
  const r = await send('Runtime.evaluate',
    { expression, returnByValue: true, awaitPromise: true, userGesture: true }, sessionId);
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' ' + (r.result?.description ?? ''));
  return r.result.value;
};

const results = [];
const check = (name, ok, extra = '') => {
  results.push({ name, ok, extra });
  console.log(`${ok ? '✅ PASS' : '❌ FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);
};

const goto = async (path) => {
  await send('Page.navigate', { url: base + path }, sessionId);
  await sleep(1400);
};

// ---------------------------------------------------------------- 1. 主题
await goto('/');
const themeBefore = await ev(`document.documentElement.dataset.theme`);
await ev(`document.querySelector('#theme-toggle').click()`);
await sleep(400);
const themeAfter = await ev(`document.documentElement.dataset.theme`);
const stored = await ev(`localStorage.getItem('theme')`);
const bgAfter = await ev(`getComputedStyle(document.body).backgroundColor`);
check('主题可切换', themeBefore === 'dark' && themeAfter === 'light', `${themeBefore} → ${themeAfter}`);
check('主题写入 localStorage', stored === 'light', String(stored));
check('浅色背景真的变了', bgAfter !== 'rgb(12, 12, 14)', bgAfter);

// 刷新后保持
await goto('/');
const themeReload = await ev(`document.documentElement.dataset.theme`);
check('刷新后主题保持', themeReload === 'light', themeReload);

// 切回暗色
await ev(`document.querySelector('#theme-toggle').click()`);
await sleep(300);

// ---------------------------------------------------------------- 2. 播放器
await goto('/music/');
const playerBefore = await ev(`document.querySelector('#player').dataset.visible`);
await ev(`document.querySelector('.track__cover[data-track-src]').click()`);
await sleep(2500);
const playerState = await ev(`(() => {
  const p = document.querySelector('#player');
  const a = p.querySelector('[data-el="audio"]');
  return {
    visible: p.dataset.visible,
    playing: p.dataset.playing,
    paused: a.paused,
    currentSrc: a.currentSrc.split('/').pop(),
    duration: Math.round(a.duration || 0),
    title: p.querySelector('[data-el="title"]').textContent,
    active: document.querySelectorAll('.track.is-active').length,
    toggleLabel: p.querySelector('[data-el="toggle"]').textContent,
  };
})()`);
check('播放器出现', playerBefore === 'false' && playerState.visible === 'true');
check('音频真的在播', playerState.paused === false, `src=${playerState.currentSrc} dur=${playerState.duration}s`);
check('播放器显示曲名', playerState.title === '夜行', playerState.title);
check('列表项高亮', playerState.active >= 1, `${playerState.active} 项`);
check('按钮变暂停态', playerState.toggleLabel.includes('❚'), playerState.toggleLabel);

// 暂停
await ev(`document.querySelector('#player [data-el="toggle"]').click()`);
await sleep(600);
const paused = await ev(`document.querySelector('#player [data-el="audio"]').paused`);
check('暂停有效', paused === true);

// ---------------------------------------------------------------- 3. 跨页保持
// 必须走站内链接（客户端导航）才触发 transition:persist；Page.navigate 是整页刷新，
// 那样播放器本来就该恢复成初始态。
await ev(`(() => {
  const link = [...document.querySelectorAll('.nav a')].find(a => a.getAttribute('href') === '/gallery/');
  link.click();
  return true;
})()`);
await sleep(1600);
const afterNav = await ev(`(() => {
  const p = document.querySelector('#player');
  return {
    exists: !!p,
    visible: p?.dataset.visible,
    title: p?.querySelector('[data-el="title"]').textContent,
    playing: p?.dataset.playing,
    audioPaused: p?.querySelector('[data-el="audio"]')?.paused,
    url: location.pathname,
  };
})()`);
check('站内导航成功', afterNav.url === '/gallery/', afterNav.url);
check(
  '换页后播放器状态保持（persist）',
  afterNav.exists && afterNav.visible === 'true' && afterNav.title === '夜行',
  `visible=${afterNav.visible} title=${afterNav.title} playing=${afterNav.playing}`
);

// ---------------------------------------------------------------- 4. 灯箱
const tiles = await ev(`document.querySelectorAll('[data-lightbox]').length`);
await ev(`document.querySelector('[data-lightbox]').click()`);
await sleep(700);
const lbOpen = await ev(`(() => {
  const d = document.querySelector('[data-lightbox-dialog]');
  const img = d.querySelector('[data-lb-img]');
  return { open: d.open, src: img.getAttribute('src'), w: img.naturalWidth };
})()`);
check('灯箱能打开', lbOpen.open === true, `tiles=${tiles}`);
check('灯箱图片已加载', lbOpen.w > 0, `naturalWidth=${lbOpen.w}`);

await ev(`document.querySelector('[data-lb-dir="next"]').click()`);
await sleep(500);
const advanced = await ev(`document.querySelector('[data-lb-img]').getAttribute('src')`);
check('灯箱可切换下一张', advanced !== lbOpen.src, String(advanced).split('/').pop());

await ev(`document.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true}))`);
await sleep(400);
const lbClosed = await ev(`document.querySelector('[data-lightbox-dialog]').open`);
check('Esc 关闭灯箱', lbClosed === false);

// ---------------------------------------------------------------- 5. 入场动画
await goto('/articles/');
await sleep(900);
const reveal = await ev(`({
  total: document.querySelectorAll('.reveal').length,
  done: document.querySelectorAll('.reveal.is-in').length
})`);
check('首屏 reveal 已触发', reveal.done >= 1, `${reveal.done}/${reveal.total}`);

// ---------------------------------------------------------------- 6. 404 与 RSS
await goto('/definitely-not-a-page/');
const is404 = await ev(`document.body.textContent.includes('什么都没有')`);
check('404 页面正常', is404);

const rssRes = await ev(`fetch('/rss.xml').then(r => r.text()).then(t => t.includes('<rss'))`);
check('RSS 可访问', rssRes === true);

// ---------------------------------------------------------------- 7. 无 JS 错误
check('运行期无 JS 报错', runtimeErrors.length === 0, runtimeErrors.join(' | ').slice(0, 300));

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} 通过`);

ws.close();
proc.kill();
process.exit(failed.length ? 1 : 0);
