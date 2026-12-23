const b = document.getElementById('here'), m = document.getElementById('msg'), L = [...document.querySelectorAll('nav a')];
const last = localStorage.getItem('region'), a = L.find(x => x.getAttribute('href') === last + '/');
if (a) { m.innerHTML = ''; const s = a.cloneNode(true); s.className = 'last'; s.textContent = '지난번에 본 ' + a.textContent; m.append(s); }
b.onclick = () => { if (!navigator.geolocation) { m.textContent = '이 브라우저는 위치를 알려 주지 않습니다. 아래에서 골라 주세요.'; return; }
  m.textContent = '위치를 확인하는 중입니다.';
  navigator.geolocation.getCurrentPosition(p => { const { latitude: y, longitude: x } = p.coords, r = L.map(e => [Math.hypot((e.dataset.y - y) * 111, (e.dataset.x - x) * 88), e]).sort((q, w) => q[0] - w[0])[0];
    if (r[0] > 60) m.textContent = `가장 가까운 지역이 ${r[1].textContent}(${Math.round(r[0])}km)입니다. 아직 이 근처 자료가 없습니다.`; else location.href = r[1].href; },
  () => { m.textContent = '위치를 받지 못했습니다. 아래에서 지역을 골라 주세요.'; }, { timeout: 8000 }); };

const HOL = new Set('2026-12-25 2027-01-01 2027-02-06 2027-02-07 2027-02-08 2027-02-09 2027-03-01 2027-05-05 2027-05-13'.split(' ')), k = new Date(Date.now() + 324e5), d = HOL.has(k.toISOString().slice(0, 10)) ? 7 : (k.getUTCDay() + 6) % 7, i = Math.floor((k.getUTCHours() * 60 + k.getUTCMinutes()) / 30);
fetch('data/now.json').then(r => r.json()).then(N => { let on = 0; for (const e of L) { const n = N[e.dataset.s][d][i], b = document.createElement('b'); b.textContent = n; e.append(' ', b); e.classList.toggle('dark', !n); on += !!n; }
  document.getElementById('lead').textContent = `지금은 ${L.length}개 지역 가운데 ${on}곳에 여는 병원이 있습니다. 지역 옆 숫자가 AI가 말한 병원 중 진료시간인 곳입니다.`; }).catch(() => {});

// 담아 둔 병원: 지금 진료시간인지, 아니면 언제 여는지
const DN = ['월', '화', '수', '목', '금', '토', '일', '공휴일'], KS = document.getElementById('kept'), KL = document.getElementById('keptlist'), hm = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
const read = () => { try { return JSON.parse(localStorage.getItem('kept')) || []; } catch { return []; } };
const state = h => { const t = k.getUTCHours() * 60 + k.getUTCMinutes(), r = h.h[d]; if (r && r[0] <= t && t < r[1]) return [1, `지금 진료시간, ${hm(r[1])}까지`];
  for (let n = 0; n < 8; n++) { const x = new Date(+k + n * 864e5), j = HOL.has(x.toISOString().slice(0, 10)) ? 7 : (x.getUTCDay() + 6) % 7, q = h.h[j]; if (q && (n || q[0] > t)) return [0, `지금은 닫힘, ${n === 0 ? '오늘' : n === 1 ? '내일' : DN[(x.getUTCDay() + 6) % 7] + '요일'} ${hm(q[0])}에 엽니다`]; } return [0, '등록된 진료시간 없음']; };
async function showKept() { const K = read(); KS.hidden = !K.length; if (!K.length) return; const F = {};
  await Promise.all([...new Set(K.map(x => x.s))].map(async s => { try { F[s] = await (await fetch(`data/${encodeURIComponent(s)}.json`)).json(); } catch {} }));
  const rows = K.map(x => { const h = F[x.s]?.find(y => y.i === x.i); return { x, h, s: h ? state(h) : [0, F[x.s] ? '이번 자료에는 없습니다. 공식 정보를 다시 확인하세요.' : '진료시간을 불러오지 못했습니다.'] }; }).sort((a, b) => b.s[0] - a.s[0]);
  KL.replaceChildren(...rows.map(({ x, h, s }) => { const li = document.createElement('li'), v = document.createElement('div'), n = document.createElement('strong'), w = document.createElement('span'), o = document.createElement('button'); n.textContent = h?.n ?? x.n; w.textContent = s[1]; w.className = s[0] ? 'till soon' : 'till'; o.type = 'button'; o.className = 'keep'; o.textContent = '빼기'; o.setAttribute('aria-label', n.textContent + ' 빼기'); o.onclick = () => { localStorage.setItem('kept', JSON.stringify(read().filter(y => y.i !== x.i))); showKept(); }; v.append(n, w); if (h?.e) { const e = document.createElement('span'); e.className = 'memo'; e.textContent = '병원이 적은 안내: ' + h.e; v.append(e); } v.append(o); li.append(v);
    if (h?.t) { const c = document.createElement('a'), t = document.createElement('small'); c.className = 'call' + (s[0] ? '' : ' off'); c.href = 'tel:' + h.t; c.textContent = '전화'; t.textContent = h.t; c.append(t); c.setAttribute('aria-label', n.textContent + ' ' + h.t); li.append(c); } return li; })); }
showKept(); addEventListener('pageshow', e => { if (e.persisted) showKept(); });
