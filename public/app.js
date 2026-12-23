const $ = i => document.getElementById(i), G = JSON.parse($('d').textContent), DN = ['월', '화', '수', '목', '금', '토', '일', '공휴일'];
// 진료시간 8번째 칸은 공휴일이다. 해마다 이 목록을 고친다.
const HOL = new Set('2026-12-25 2027-01-01 2027-02-06 2027-02-07 2027-02-08 2027-02-09 2027-03-01 2027-05-05 2027-05-13'.split(' '));
let day, t, rest = null, me = null, many = false; localStorage.setItem('region', G.slug);
const seoul = () => { const k = new Date(Date.now() + 324e5), i = k.toISOString(); return { d: HOL.has(i.slice(0, 10)) ? 8 : (k.getUTCDay() + 6) % 7 + 1, t: k.getUTCHours() * 60 + k.getUTCMinutes() }; };
const hm = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`, say = m => { const h = Math.floor(m / 60), p = h < 6 ? '새벽' : h < 12 ? '오전' : h < 18 ? '낮' : '밤'; return `${p} ${h % 12 || 12}시${m % 60 ? ' ' + m % 60 + '분' : ''}`; };
const on = h => { const r = h.h[day - 1]; return r && r[0] <= t && t < r[1]; }, left = h => h.h[day - 1][1] - t, km = h => me && h.y ? Math.hypot((h.y - me.y) * 111, (h.x - me.x) * 88) : null;
// 담아 둔 병원은 이 기기에만 남긴다. 시간은 저장하지 않고 첫 화면이 열릴 때마다 자료에서 다시 읽는다.
const kept = () => { try { return JSON.parse(localStorage.getItem('kept')) || []; } catch { return []; } };
const keep = (h, b) => { const K = kept(), has = K.some(k => k.i === h.i); localStorage.setItem('kept', JSON.stringify(has ? K.filter(k => k.i !== h.i) : [...K, { i: h.i, n: h.n, s: h.gs || G.slug }].slice(-12))); mark(h, b); };
const mark = (h, b) => { const v = kept().some(k => k.i === h.i); b.textContent = v ? '담아 둠' : '담아 두기'; b.setAttribute('aria-pressed', v); b.setAttribute('aria-label', h.n + (v ? ' 담아 둠, 누르면 뺍니다' : ' 담아 두기')); };
const el = (n, c, s) => { const e = document.createElement(n); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
const row = h => { const li = el('li'), a = el('a', 'call', '전화'), d = el('div'), m = left(h), k = km(h); li.id = 'h-' + h.i; d.append(el('strong', '', h.n));
  d.append(el('span', 'till' + (m <= 60 ? ' soon' : ''), `${hm(h.h[day - 1][1])}까지, ${m >= 60 ? Math.floor(m / 60) + '시간 ' : ''}${m % 60 ? m % 60 + '분 ' : ''}남음`));
  d.append(el('span', 'addr', h.a + (k != null ? ` (직선 ${k.toFixed(1)}km)` : ''))); if (h.m) d.append(el('span', 'moon', '달빛어린이병원·소아전문센터 목록에 있음'));
  if (h.e) d.append(el('span', 'memo', '병원이 적은 안내: ' + h.e));
  if (h.w?.length) { const w = el('span', 'who'), l = el('a', '', `${h.w.join(', ')} 답에 나옴`); l.href = G.q; w.append(l, ` (${G.week} 주). 공식 목록과 ${h.v ? '동네나 전화로' : '이름으로'} 확인`); d.append(w); }
  const mp = el('a', 'map', '길 찾기'); mp.href = h.y ? `https://map.kakao.com/link/to/${encodeURIComponent(h.n)},${h.y},${h.x}` : 'https://map.kakao.com/?q=' + encodeURIComponent(h.a); mp.target = '_blank'; mp.rel = 'noopener'; d.append(mp); const kb = el('button', 'keep'); kb.type = 'button'; mark(h, kb); kb.onclick = () => keep(h, kb); d.append(kb);
  if (h.t) a.href = 'tel:' + h.t; else { a.removeAttribute('href'); a.textContent = '번호 없음'; } a.setAttribute('aria-label', h.n + ' ' + (h.t || '번호 없음')); a.append(el('small', '', h.t)); li.append(d, a); return li; };
const sort = L => L.sort((a, b) => me ? km(a) - km(b) : left(b) - left(a));
const next = L => { let r = null; for (const h of L) for (let i = 0; i < 7; i++) { if (day === 8 && !i) continue; const d = ((day === 8 ? seoul().d === 8 ? (new Date(Date.now() + 324e5).getUTCDay() + 6) % 7 : 0 : day - 1) + i) % 7, x = h.h[d]; if (!x || (!i && x[0] <= t)) continue; const v = i * 1440 + x[0]; if (!r || v < r.v) r = { v, h, d, s: x[0], i }; break; } return r; };
const wall = $('wall'); for (const h of G.ai) { const b = el('button'); b.type = 'button'; b.title = h.n; b.onclick = () => { if (on(h)) { const r = $('h-' + h.i); r.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'center' }); r.classList.add('hit'); setTimeout(() => r.classList.remove('hit'), 1500); } else $('say').nextElementSibling.dataset.tip = `${h.n}: ${h.h[day - 1] ? hm(h.h[day - 1][0]) + '~' + hm(h.h[day - 1][1]) : DN[day - 1] + (day < 8 ? '요일' : '') + ' 진료시간 없음'}`; }; wall.append(b); }
function draw() {
  const O = sort(G.ai.filter(on)), n = O.length; [...wall.children].forEach((b, i) => { const v = on(G.ai[i]); b.classList.toggle('lit', !!v); b.setAttribute('aria-label', G.ai[i].n + (v ? ' 진료시간' : ' 닫힘')); }); delete wall.dataset.tip;
  $('tt').textContent = say(t); $('t').value = t; for (const b of $('days').children) b.setAttribute('aria-pressed', b.dataset.d == day);
  const s = $('say'); s.replaceChildren(`${DN[day - 1]}${day < 8 ? '요일' : ''} ${say(t)}, ${G.name}. AI가 말한 소아과 ${G.ai.length}곳 가운데 `, el('b', '', n ? `${n}곳이 진료시간입니다` : '여는 곳이 없습니다'), '.');
  $('ask').hidden = !n && !(rest ?? []).some(on); $('list').replaceChildren(...O.map(row));
  if (!n) { const x = next(G.ai), li = el('li', 'none'); li.append(x ? `AI가 말한 곳 중에는 ${x.i === 0 ? '오늘' : DN[x.d] + '요일'} ${say(x.s)}에 ${x.h.n} 문이 가장 먼저 열립니다.` : '등록된 시간이 없습니다.', ' 그 전에 갈 곳은 아래에서 찾으세요.'); $('list').append(li); }
  side(n || !rest || rest.some(h => on(h) && h.k)); if (!rest) return; const A = sort(rest.filter(on)), K = A.filter(h => h.k), Z = A.filter(h => !h.k), V = many ? [...K, ...Z] : K.length ? K.slice(0, 8) : Z.slice(0, 5);
  $('moremsg').textContent = A.length ? `공식 목록에서 소아 전문 이름을 쓰는 ${K.length}곳, 그 밖에 소아청소년과를 진료과목에 올린 ${Z.length}곳이 진료시간입니다.` : '공식 목록에도 이 시각에 진료시간을 등록한 곳이 없습니다. 옆 지역을 보거나 119에 물어보세요. 119는 진료 중인 병원도 알려 줍니다.';
  $('list2').replaceChildren(...V.map(row)); $('all').hidden = A.length <= V.length; $('all').textContent = `나머지 ${A.length - V.length}곳도 보기`; }
const SIDE = {}; let ask = 0;
async function side(skip) { const s = $('side'), id = ++ask; if (skip || !G.near.length) { s.hidden = true; return; } s.hidden = false; if (!Object.keys(SIDE).length) $('sidemsg').textContent = '옆 지역을 찾는 중입니다.';
  await Promise.all(G.near.map(async g => { try { SIDE[g.slug] ??= (await (await fetch(`../data/${g.slug}.json`)).json()).filter(h => h.k).map(h => ({ ...h, w: null, g: g.name, gs: g.slug })); } catch {} })); if (id !== ask) return;
  const o = me ?? G, L = [...new Map(G.near.flatMap(g => SIDE[g.slug] ?? []).filter(on).map(h => [h.i, h])).values()].map(h => [h.y ? Math.hypot((h.y - o.y) * 111, (h.x - o.x) * 88) : 999, h]).sort((a, b) => a[0] - b[0]).slice(0, 6);
  $('sidemsg').textContent = L.length ? `${[...new Set(L.map(x => x[1].g))].join(', ')}에서 소아 전문 이름을 쓰거나 AI가 말한 곳입니다. ${me ? '내 위치' : G.name + ' 가운데'}에서 가까운 순서입니다.` : '옆 지역에도 이 시각에 여는 곳이 없습니다. 119에 물으면 진료 중인 병원을 알려 줍니다.'; $('list3').replaceChildren(...L.map(x => row(x[1]))); }
$('t').oninput = e => { t = +e.target.value; draw(); }; $('days').onclick = e => { if (e.target.dataset.d) { day = +e.target.dataset.d; draw(); } }; $('now').onclick = () => { ({ d: day, t } = seoul()); draw(); }; $('all').onclick = () => { many = true; draw(); };
const q = new URLSearchParams(location.search); ({ d: day, t } = seoul()); if (q.has('d')) day = Math.min(8, Math.max(1, +q.get('d') || 1)); if (q.has('t')) t = Math.min(1439, Math.max(0, +q.get('t') || 0)); draw();
fetch(`../data/${G.slug}.json`).then(r => { if (!r.ok) throw r.status; return r.json(); }).then(r => { rest = r.filter(h => !h.ai); draw(); }).catch(() => { $('moremsg').textContent = '공식 목록을 불러오지 못했습니다. 위의 병원에 전화하거나 119에 물어보세요. 새로 고치면 다시 불러옵니다.'; });
navigator.permissions?.query({ name: 'geolocation' }).then(p => { if (p.state === 'granted') navigator.geolocation.getCurrentPosition(p => { me = { y: p.coords.latitude, x: p.coords.longitude }; draw(); }); }).catch(() => {});
