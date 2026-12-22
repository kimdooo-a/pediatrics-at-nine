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
