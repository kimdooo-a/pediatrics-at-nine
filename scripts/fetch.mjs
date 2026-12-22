// 자료 받기. 환경변수 GENRANK_API_KEY, DATA_GO_KR_KEY 필요. node scripts/fetch.mjs <저장 폴더>
// 측정 주가 그대로면 GenRank 답을 다시 받지 않는다. 받은 응답은 저장해 두고 쓴다.
import fs from 'node:fs'; import path from 'node:path';
const [,, OUT] = process.argv, { GENRANK_API_KEY: GK, DATA_GO_KR_KEY: PK } = process.env;
if (!OUT || !GK || !PK) { console.error('저장 폴더와 GENRANK_API_KEY, DATA_GO_KR_KEY가 필요합니다.'); process.exit(1); }
const CAT = 'services-health-pediatrics', wait = ms => new Promise(r => setTimeout(r, ms)), save = (f, d) => fs.writeFileSync(path.join(OUT, f), JSON.stringify(d)), has = f => fs.existsSync(path.join(OUT, f)), load = f => JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8'));
for (const d of ['pedall', 'hosp']) fs.mkdirSync(path.join(OUT, d), { recursive: true });
let last = 0;
async function gr(p, q = {}) { // 한도가 분당 30번이라 2.1초 간격을 지킨다
  for (let i = 0; i < 4; i++) { await wait(Math.max(0, last + 2100 - Date.now())); last = Date.now();
    const r = await fetch(`https://www.genrank.com/api/v2${p}?` + new URLSearchParams({ language: 'ko', ...q }), { headers: { Authorization: 'Bearer ' + GK } });
    if (r.ok) return r.json(); if (r.status !== 429 && r.status < 500) throw new Error(`GenRank ${p} ${r.status}`); await wait(20000 * (i + 1)); }
  throw new Error('GenRank 응답 없음 ' + p); }
async function go(op, q) { const r = await fetch(`https://apis.data.go.kr/B552657/HsptlAsembySearchService/${op}?` + new URLSearchParams({ serviceKey: PK, ...q })), t = await r.text();
  if (!r.ok || !/<resultCode>00</.test(t)) throw new Error(`공공데이터 ${op} ${r.status}`);
  const un = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&');
  return { n: +(t.match(/<totalCount>(\d+)/)?.[1] ?? 0), items: [...t.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(m => Object.fromEntries([...m[1].matchAll(/<(\w+)>([^<]*)<\/\1>/g)].map(x => [x[1], un(x[2])]))) }; }
const R = await gr('/regions'); save('regions.json', R); let fresh = 0, week;
for (const r of R.regions.filter(r => r.leaves?.some(l => l.key === CAT && l.published))) { const f = `pedall/${r.slug}.json`;
  if (week && has(f) && load(f).week_start === week) continue;
  const d = await gr(`/questions/${CAT}--${r.slug}/results`); week ??= d.week_start; save(f, d); fresh++; }
console.log('측정 주', week, '새로 받은 지역', fresh);
const moon = (await go('getBabyListInfoInqire', { pageNo: 1, numOfRows: 500 })).items; save('moonlist.json', moon);
for (const s of [...new Set(moon.map(m => m.dutyAddr.split(' ')[0]))]) { const o = []; for (let p = 1; ; p++) { const x = await go('getHsptlMdcncListInfoInqire', { Q0: s, QD: 'D002', pageNo: p, numOfRows: 1000 }); o.push(...x.items); if (!x.items.length || o.length >= x.n) break; } save(`hosp/${s}.json`, o); console.log(s, o.length); }
