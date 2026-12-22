// 공유 그림(1200×630). node scripts/og.mjs <dist 폴더>  — 설치된 크롬을 화면 없이 띄워 그린다.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process';
const [,, OUT] = process.argv, CH = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 19878;
const ud = fs.mkdtempSync(path.join(os.tmpdir(), 'og-')), ch = spawn(CH, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${ud}`, 'about:blank']);
let l; for (let i = 0; i < 60 && !l?.length; i++) { try { l = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).filter(x => x.type === 'page'); } catch {} await new Promise(r => setTimeout(r, 250)); }
const w = new WebSocket(l[0].webSocketDebuggerUrl); await new Promise(r => { w.onopen = r; }); let n = 0; const P = {}; w.onmessage = e => { const m = JSON.parse(e.data); P[m.id]?.(m.result); };
const c = (method, params = {}) => new Promise(r => { P[++n] = r; w.send(JSON.stringify({ id: n, method, params })); }), ev = x => c('Runtime.evaluate', { expression: x, awaitPromise: true });
await c('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
await ev(`document.documentElement.innerHTML=\`<head><link rel=stylesheet href="https://fonts.googleapis.com/css2?family=Hahmlet:wght@500;700&family=IBM+Plex+Sans+KR:wght@500&display=swap"><style>body{margin:0;background:#15171a;color:#ece7db;font:500 58px/1.35 Hahmlet;padding:54px 64px;box-sizing:border-box;height:630px;word-break:keep-all}b{color:#f4b944}#w{display:grid;grid-template-columns:repeat(24,1fr);gap:12px 13px;margin-top:38px;background:#1f2226;padding:24px;border-top:9px solid #2b2f34}i{height:40px;background:#33373d}i.o{background:#f4b944}small{font:500 25px IBM Plex Sans KR;color:#a19d94;position:absolute;left:64px;bottom:34px}</style></head><body><div id=h></div><div id=w></div><small>밤 아홉 시 소아과, 출처 GenRank.com과 국립중앙의료원</small></body>\``);
await new Promise(r => setTimeout(r, 1500)); await ev(`Promise.all([document.fonts.load('500 58px Hahmlet','가'),document.fonts.load('700 58px Hahmlet','가')])`);
fs.mkdirSync(path.join(OUT, 'og'), { recursive: true }); const f = JSON.parse(fs.readFileSync(path.join(OUT, 'data/facts.json')));
const draw = async (name, h, on) => { await ev(`h.innerHTML=${JSON.stringify(h)};w.innerHTML=${JSON.stringify(on.slice(0, 120).map(x => `<i${x ? ' class=o' : ''}></i>`).join(''))};document.fonts.ready`); fs.writeFileSync(path.join(OUT, 'og', name + '.png'), Buffer.from((await c('Page.captureScreenshot', { format: 'png' })).data, 'base64')); };
const isOn = h => h.h[6] && h.h[6][0] <= 1260 && 1260 < h.h[6][1];
for (const d of fs.readdirSync(OUT, { withFileTypes: true }).filter(d => d.isDirectory() && fs.existsSync(path.join(OUT, d.name, 'index.html')))) {
  const g = JSON.parse(fs.readFileSync(path.join(OUT, d.name, 'index.html'), 'utf8').match(/type="application\/json">(.*?)<\/script>/s)[1]), k = g.ai.filter(isOn).length;
  await draw(d.name, `일요일 밤 9시, ${g.name}. AI가 말한 소아과 ${g.ai.length}곳 가운데 <b>${k ? k + '곳이 진료시간' : '여는 곳이 없습니다'}</b>`, g.ai.map(isOn)); }
await draw('home', `일요일 밤 9시, AI가 말한 소아과 ${f.total.toLocaleString()}곳 가운데 <b>${f.sun21}곳만 진료시간</b>`, Array.from({ length: 72 }, (_, i) => i === 31 || i === 58)); ch.kill(); process.exit();
