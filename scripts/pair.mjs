// AI 답에 나온 병원 이름을 공식 기관 목록과 짝짓는다. 확실한 것만 짝으로 인정한다.
// node scripts/pair.mjs <자료 폴더> <출력 json>
import fs from 'node:fs'; import path from 'node:path';
const [,, SRC, OUT] = process.argv;
const J = f => JSON.parse(fs.readFileSync(path.join(SRC, f), 'utf8'));
const regions = J('regions.json').regions, byId = Object.fromEntries(regions.map(r => [r.id, r]));
const all = fs.readdirSync(path.join(SRC, 'hosp')).flatMap(f => J('hosp/' + f));
const bare = s => s.replace(/\([^)]*\)|\[[^\]]*\]/g, '').replace(/의료법인|(사회복지|재단|학교|사단)법인|\S*의료재단|\S*학원(?=\S*병원)/g, '').replace(/[\s\W_]/gu, m => /[가-힣]/.test(m) ? m : '').replace(/[^가-힣a-zA-Z0-9]/g, '');
const full = s => bare(s).replace(/소아청소년과의원|소아청소년과|소아과의원|소아과/g, '소아과').replace(/의원$/, '');
const tail = (s, r) => s.replace(new RegExp('\\s+(' + r.name_ko.split(/\s+/).flatMap(v => [v, v.replace(/(특별자치시|특별자치도|특별시|광역시|시|군|구)$/, '')]).filter(v => v.length > 1).join('|') + ')$'), '');
const core = s => bare(s).replace(/소아청소년과|소아과|의원|병원/g, '');
const inRegion = (a, r) => {
  const nm = r.name_ko, pn = byId[r.parent_id]?.name_ko ?? '';
  if (nm === '광주광역시') return a.startsWith('전남광주') && / (동구|서구|남구|북구|광산구) /.test(a);
  if (pn === '전라남도') return a.startsWith('전남광주') && a.includes(nm);
  return a.includes(nm) && (!pn || a.slice(0, 2) === pn.slice(0, 2));
};
const dong = h => [...`${h.dutyAddr} ${h.dutyMapimg ?? ''}`.matchAll(/([가-힣]+\d*)(동|읍|면|구|역)(?=[\s,)]|$)/g)].map(m => m[1].replace(/\d+$/, '') + m[2]).filter(x => x.length > 2 || /구$/.test(x));
// 동네 비교용: 숫자와 「일·이·삼」 나눔을 떼고 견준다 (아라일동 = 아라동)
const plain = s => s.replace(/\d+(?=동)/g, '').replace(/([가-힣]{2,})[일이삼사](?=동)/g, '$1');
const tel = s => (s ?? '').replace(/\D/g, '');
// 이름 앞뒤에 붙은 지역 이름을 뗀다 (김해정더자람 → 정더자람)
const strip = (k, r) => { let x = k; const pn = byId[r.parent_id]?.name_ko ?? '';
  for (const t of [r.name_ko, pn].flatMap(v => v.split(/\s+/)).flatMap(v => [v, v.replace(/(특별자치시|특별자치도|특별시|광역시|시|군|구|도)$/, '')]).filter(v => v.length >= 2))
    if (x.startsWith(t) && x.length - t.length >= 2) x = x.slice(t.length);;
  return x; };
const out = [], why = {}, bump = k => { why[k] = (why[k] ?? 0) + 1; }, miss = [];
for (const r of regions) {
  const f = `pedall/${r.slug}.json`; if (!fs.existsSync(path.join(SRC, f))) continue;
  const d = J(f), L = all.filter(h => inRegion(h.dutyAddr ?? '', r));
  const F = new Map(), K = new Map(), S = new Map(), put = (m, k, h) => k && m.set(k, [...(m.get(k) ?? []), h]);
  for (const h of L) { put(F, full(h.dutyName), h); put(K, core(h.dutyName), h); put(S, strip(core(h.dutyName), r), h); }
  const real = new Set(L.flatMap(h => [...plain(h.dutyAddr ?? '').matchAll(/([가-힣]+(?:동|읍|면))(?=[\s,)\d]|$)/g)].map(m => m[1])));
  const text = d.responses.map(x => x.response_text ?? '').join('\n'), hits = [];
  for (const e of d.entities) {
    if (!/의원|병원|소아|의료원|클리닉/.test(e.name)) { bump('병원 아님'); continue; }
    const nm = tail(e.name, r); let c = F.get(full(nm)) ?? [], how = '전체 이름';
    if (!c.length && core(nm).length >= 2) { c = K.get(core(nm)) ?? []; how = '줄인 이름'; }
    if (!c.length && core(nm).length >= 3) { c = S.get(strip(core(nm), r)) ?? []; how = '지역 이름 뗌'; }
    const near = []; for (let i = text.indexOf(e.name); i >= 0; i = text.indexOf(e.name, i + 1)) near.push(text.slice(i, i + e.name.length + 160).split(/\n\s*\n|\n[-*•\d]/)[0]);
    const n = near.join('\n');
    if (c.length > 1) {
      // 같은 이름이 여럿이면 답 본문에서 그 이름 둘레의 동네·전화로 가른다
      const t = c.filter(h => [h.dutyTel1, h.dutyTel3].some(x => tel(x).length > 7 && tel(n).includes(tel(x)))), g = c.filter(h => dong(h).some(x => n.includes(x)));
      c = t.length === 1 ? t : g.length === 1 ? g : c; how = '동네·전화';
    }
    if (c.length === 1) { 
      const h = c[0], ph = [...n.matchAll(/0\d{1,2}[-) ]\d{3,4}-\d{4}/g)].map(m => tel(m[0])), dg = [...n.matchAll(/([가-힣]{1,4}\d*(?:동|읍|면))(?=[\s,)·]|에|$)/g)].map(m => plain(m[1])).filter(x => real.has(x)); // 그 지역 공식 주소에 실제로 있는 동네만 증거로 쓴다
      const okT = ph.some(x => [h.dutyTel1, h.dutyTel3].some(y => tel(y) === x)), ad = plain(h.dutyAddr + ' ' + (h.dutyMapimg ?? '')), okD = dg.some(x => ad.includes(x));
      const chk = okT ? '전화 일치' : okD ? '동네 일치' : ph.length ? '전화 다름' : dg.length ? '동네 다름' : '근거 없음';
      // 증거가 어긋나거나, 줄인 이름인데 기관 종류까지 다르면 짝으로 인정하지 않는다
      const kid = x => /소아|어린이|아동/.test(x), hosp = x => /병원|의료원/.test(x);
      const sure = /일치/.test(chk), soft = how !== '전체 이름' && how !== '동네·전화';
      if (/다름/.test(chk) || (soft && !sure && (hosp(e.name) !== hosp(h.dutyName) || (!hosp(h.dutyName) && kid(e.name) !== kid(h.dutyName))))) { bump('증거 부족'); miss.push({ r: r.slug, name: e.name, n: 1 }); continue; }
      // 전화나 동네로 확인되지 않으면, 그 지역에서 하나뿐인 이름이 공식 기관명과 똑같을 때만 남긴다 (띄어쓰기·괄호·법인 이름은 떼고 견준다)
      if (!sure && !(how === '전체 이름' && bare(nm) === bare(h.dutyName))) { bump('이름이 똑같지 않음'); miss.push({ r: r.slug, name: e.name, n: 1 }); continue; }
      bump(how); bump(sure ? '= 동네나 전화로 확인' : '= 이름으로 확인'); hits.push({ name: e.name, how, chk, h, dg, ph, id: e.id, slug: e.slug }); }
    else { bump(c.length ? '같은 이름 여럿' : '못 찾음'); miss.push({ r: r.slug, name: e.name, n: c.length }); }
  }
  out.push({ slug: r.slug, name: r.name_ko, list: L.length, hits });
}
fs.writeFileSync(OUT, JSON.stringify({ out, miss }));
const u = new Set(out.flatMap(o => o.hits.map(x => x.h.hpid)));
console.log(why, '서로 다른 병원', u.size); 
const H = out.flatMap(o => o.hits.map(x => ({ r: o.slug, ...x })));
if (process.argv[4]) console.log('줄인·뗀 이름\n' + H.filter(x => /줄인|뗌/.test(x.how)).map(x => `${x.name} → ${x.h.dutyName}(${x.chk})`).join(' | '));
const at = (h, d, t) => { const s = h[`dutyTime${d}s`], c = h[`dutyTime${d}c`]; return s && c && +s <= t && t < +c; };
const S = [[2, 1000, '화 10시'], [2, 2100, '화 21시'], [6, 1700, '토 17시'], [7, 1100, '일 11시'], [7, 2100, '일 21시'], [8, 1500, '공휴일 15시']];
const uniq = o => [...new Map(o.hits.map(x => [x.h.hpid, x.h])).values()];
for (const [d, t, n] of S) { const a = out.map(o => uniq(o).filter(h => at(h, d, t)).length); console.log(n, '연 곳 합', a.reduce((x, y) => x + y), '/', out.reduce((x, o) => x + uniq(o).length, 0), '· 0곳인 지역', a.filter(x => !x).length, '/', a.length); }
console.log(out.slice(0, 6).map(o => `${o.name} ${uniq(o).length}곳`).join(' · '));
