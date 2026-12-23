// 짝지은 결과 → 지역별 정적 페이지. node scripts/build.mjs <자료 폴더> <짝 json> <출력 폴더>
import fs from 'node:fs'; import path from 'node:path';
import { page, home } from './view.mjs';
const [,, SRC, PAIR, OUT] = process.argv;
const J = f => JSON.parse(fs.readFileSync(f, 'utf8')), S = f => J(path.join(SRC, f));
const regions = S('regions.json').regions, byId = Object.fromEntries(regions.map(r => [r.id, r])), moon = new Set(S('moonlist.json').map(m => m.hpid));
const all = fs.readdirSync(path.join(SRC, 'hosp')).flatMap(f => S('hosp/' + f)), { out } = J(PAIR);
const clean = s => (s ?? '').replace(/\s+/g, ' ').trim();
const nice = s => clean(s).replace(/^(학교|의료|재단|사회복지)법인\s*(\S*?(재단|학원))?\s*/, '').replace(/^\(의\)\S*재단/, '');
const hour = h => { const o = []; for (let d = 1; d <= 8; d++) { const a = h[`dutyTime${d}s`], b = h[`dutyTime${d}c`]; const m = v => +v.slice(0, 2) * 60 + +v.slice(2); o.push(a && b && m(b) > m(a) ? [m(a), m(b)] : 0); } return o; };
// 병원이 공식 목록에 직접 적은 말 가운데 점심·휴진·접수 마감처럼 시간에 걸리는 줄만 고른다
const memo = h => { const L = [h.dutyEtc, h.dutyInf].filter(Boolean).join('\n').replace(/&#xD;/g, '\n').split(/\n| \/ /).map(clean).filter(x => /점심|저녁|휴게|휴진|휴무|휴일|휴업|폐업|마감|격주|번째|[1-5첫둘셋넷]째|매주|매월|매달|예약|통화|전화|문의|변경|오전|오후|야간|\d\s*시|\d:\d\d/.test(x)), s = [...new Set(L)].join(' · '); return s.length > 220 ? s.slice(0, 219) + '…' : s; };
// 시간은 등록돼 있는데 병원이 직접 「○요일 휴진」이라고 적은 요일은 닫힌 것으로 본다. 한 달에 몇 번만 쉬거나 다른 진료과만 쉬는 말은 뺀다
const offDays = h => { const S = new Set(); for (let s of [h.dutyEtc, h.dutyInf].filter(Boolean).join('\n').replace(/&#xD;/g, '\n').split(/\n| \/ /)) {
  s = clean(s).replace(/(법정|임시|대체)?\s*공휴일/g, '').replace(/일\/공(?=\s*휴)/g, '일요일'); if (/마지막|주차|[1-5첫]\s*주|매\s*[월달]|경우|[1-5첫둘셋넷세네]째|번째|격주|\d\s*,\s*\d\s*주|마트|휴진\s*시|확인|없이|정상진료|당일|별도/.test(s)) continue;
  if (/정형외과|산부인과|비뇨|피부과|내과|이비인후과|검진|물리치료/.test(s) && !/소아/.test(s)) continue;
  for (const m of s.matchAll(/((?:[월화수목금토일](?:요일)?(?:\s*(?:,|\.|·|및|\/)\s*|\s+)?)+)(?:은|는)?[\s,.]*(?:정기\s*)?(?:휴진|휴무)/g)) { if (!/요일/.test(m[1]) && !/^\s*[월화수목금토일](\s*[,.·\/]\s*[월화수목금토일])*[\s,.]*$/.test(m[1])) continue; for (const c of m[1].replace(/요일/g, '')) { const i = '월화수목금토일'.indexOf(c); if (i >= 0) S.add(i); } } }
  return S; };
const times = h => { const o = hour(h); for (const i of offDays(h)) o[i] = 0; return o; };
const rec = h => ({ i: h.hpid, n: nice(h.dutyName), a: clean(h.dutyAddr), t: (h.dutyTel1 || h.dutyTel3 || '').replace(/^0\d{1,2}-(1[568]\d\d-)/, '$1'), h: times(h), y: +h.wgs84Lat || 0, x: +h.wgs84Lon || 0, m: moon.has(h.hpid) ? 1 : 0, ...(memo(h) ? { e: memo(h) } : {}) });
const inRegion = (a, r) => { const nm = r.name_ko, pn = byId[r.parent_id]?.name_ko ?? ''; if (nm === '광주광역시') return a.startsWith('전남광주') && / (동구|서구|남구|북구|광산구) /.test(a); if (pn === '전라남도') return a.startsWith('전남광주') && a.includes(nm); return a.includes(nm) && (!pn || a.slice(0, 2) === pn.slice(0, 2)); };
const short = r => { const p = byId[r.parent_id]?.name_ko ?? '', s = r.name_ko.replace(/(특별자치시|특별자치도|특별시|광역시)$/, ''); return /구$/.test(s) && p ? p.replace(/(특별시|광역시|시)$/, '') + ' ' + s : s; };
fs.mkdirSync(path.join(OUT, 'data'), { recursive: true });
const R = [];
for (const o of out) {
  const r = regions.find(x => x.slug === o.slug), d = S(`pedall/${o.slug}.json`), who = {};
  for (const p of d.responses) for (const e of p.entities ?? []) (who[e.id] ??= new Set()).add(p.model_id);
  const mn = Object.fromEntries(d.models.map(m => [m.model_id, m.name])), ai = new Map();
  for (const x of o.hits) { const q = ai.get(x.h.hpid) ?? { ...rec(x.h), w: [], v: 0 }; if (/일치/.test(x.chk)) q.v = 1; q.w = [...new Set([...q.w, ...[...(who[x.id] ?? [])].map(k => mn[k] ?? k)])]; ai.set(x.h.hpid, q); }
  const list = all.filter(h => inRegion(h.dutyAddr ?? '', r));
  const rest = list.filter(h => !ai.has(h.hpid) && times(h).some(Boolean)).map(h => ({ ...rec(h), k: /소아|어린이|아동|키즈|아이/.test(h.dutyName) || moon.has(h.hpid) ? 1 : 0 }));
  const c = list.filter(h => +h.wgs84Lat), g = { slug: o.slug, name: d.question.text.replace(/\s*소아(청소년)?과.*$/, '').trim() || short(r), up: byId[r.parent_id]?.name_ko ?? '', q: d.question.slug, text: d.question.text, week: d.week_start, answers: d.responses.length, ai: [...ai.values()], rest: rest.length, y: c.reduce((s, h) => s + +h.wgs84Lat, 0) / c.length, x: c.reduce((s, h) => s + +h.wgs84Lon, 0) / c.length };
  fs.writeFileSync(path.join(OUT, 'data', o.slug + '.json'), JSON.stringify([...rest, ...g.ai.map(h => ({ ...h, k: 1, ai: 1 }))])); R.push(g);
}
const dist = (a, b) => Math.hypot((a.y - b.y) * 111, (a.x - b.x) * 88);
for (const g of R) g.near = R.filter(x => x !== g).map(x => [dist(g, x), x]).sort((a, b) => a[0] - b[0]).filter(x => x[0] < 45).slice(0, 5).map(x => ({ slug: x[1].slug, name: x[1].name, km: Math.round(x[0]) }));
const open = (h, d, t) => h.h[d - 1] && h.h[d - 1][0] <= t && t < h.h[d - 1][1];
const sum = (d, t) => R.reduce((s, g) => s + g.ai.filter(h => open(h, d, t)).length, 0), zero = (d, t) => R.filter(g => !g.ai.some(h => open(h, d, t))).length;
const am = R.map(g => ({ slug: g.slug, name: g.name, all: g.ai.length, am: g.ai.filter(h => open(h, 7, 600)).length, pm: g.ai.filter(h => open(h, 7, 1260)).length })).filter(x => !x.pm).sort((a, b) => b.am - a.am);
const fact = { drop: am[0] ?? null, regions: R.length, answers: R.reduce((s, g) => s + g.answers, 0), total: R.reduce((s, g) => s + g.ai.length, 0), checked: R.reduce((s, g) => s + g.ai.filter(h => h.v).length, 0), uniq: new Set(R.flatMap(g => g.ai.map(h => h.i))).size, tue10: sum(2, 600), tue21: sum(2, 1260), sun21: sum(7, 1260), sun21zero: zero(7, 1260), week: R[0].week, read: new Date(+fs.statSync(path.join(SRC, 'hosp')).mtime + 324e5).toISOString().slice(0, 10) };
fs.writeFileSync(path.join(OUT, 'data', 'facts.json'), JSON.stringify(fact, null, 1)); console.log(fact);
// 첫 화면용: 지역마다 요일(8칸)×30분(48칸)에 여는 곳 수
fs.writeFileSync(path.join(OUT, 'data', 'now.json'), JSON.stringify(Object.fromEntries(R.map(g => [g.slug, [1, 2, 3, 4, 5, 6, 7, 8].map(d => Array.from({ length: 48 }, (_, i) => g.ai.filter(h => open(h, d, i * 30)).length))]))));
fs.writeFileSync(path.join(OUT, 'index.html'), home(R, fact));
for (const g of R) { fs.mkdirSync(path.join(OUT, g.slug), { recursive: true }); fs.writeFileSync(path.join(OUT, g.slug, 'index.html'), page(g, R, fact)); }
for (const f of fs.readdirSync('public')) fs.cpSync(path.join('public', f), path.join(OUT, f), { recursive: true });
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
const base = process.env.SITE_URL ?? 'https://example.invalid';
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['', ...R.map(g => g.slug + '/')].map(p => `<url><loc>${base}/${p}</loc></url>`).join('')}</urlset>`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);
