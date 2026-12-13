// 복불복 게임 — 9가지 게임과 결과 공유
{
  // ── 설정 ──
  // 카카오 공식 공유 버튼을 쓰려면 developers.kakao.com에서 앱을 만들고
  // JavaScript 키를 아래에 넣은 뒤, 플랫폼 > Web에 사이트 주소를 등록하세요.
  // 비워 두면 휴대폰 공유 창(카톡 선택 가능) 또는 결과 복사로 공유합니다.
  const KAKAO_JS_KEY = '';
  const MIN_P = 2, MAX_P = 8;
  const COLORS = ['#7b4dff', '#1f8bff', '#ff4f8b', '#ff9a1f', '#1f9d55', '#e5384b', '#00a3a3', '#8a5a2b'];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STORE = 'bokbulbok';

  // ── 도우미 ──
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rand = n => Math.floor(Math.random() * n);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
  const ms = n => reduceMotion ? 0 : n;

  // ── 참가자와 벌칙 ──
  let players = ['가람', '나래', '다온', '라온'];
  let penaltyText = '커피 쏘기';
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (saved && Array.isArray(saved.players) && saved.players.length >= MIN_P) players = saved.players.slice(0, MAX_P).map(String);
    if (saved && typeof saved.penalty === 'string') penaltyText = saved.penalty;
  } catch (e) {}
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify({ players, penalty: penaltyText })); } catch (e) {} };

  // 빈 이름은 'n번', 같은 이름은 뒤에 숫자를 붙여 구분
  function cleanPlayers() {
    const seen = {};
    return players.map((n, i) => {
      let name = n.trim() || `${i + 1}번`;
      if (seen[name]) name = `${name}(${++seen[name]})`; else seen[name] = 1;
      return name;
    });
  }
  const penalty = () => penaltyText.trim() || '벌칙';

  function renderPlayers() {
    $('players').innerHTML = players.map((n, i) =>
      `<li><span class="dot" style="--c:${COLORS[i]}"></span><input value="${esc(n)}" data-i="${i}" maxlength="10" aria-label="${i + 1}번 참가자 이름"><button class="x" data-x="${i}" aria-label="${i + 1}번 참가자 빼기" ${players.length <= MIN_P ? 'disabled' : ''}>✕</button></li>`
    ).join('');
    $('pCount').textContent = `${players.length}명 (${MIN_P}~${MAX_P}명)`;
    $('addP').disabled = players.length >= MAX_P;
  }
  $('players').addEventListener('input', e => { if (e.target.dataset.i) { players[+e.target.dataset.i] = e.target.value; save(); } });
  $('players').addEventListener('click', e => {
    const x = e.target.closest('[data-x]');
    if (x && players.length > MIN_P) { players.splice(+x.dataset.x, 1); save(); renderPlayers(); }
  });
  $('addP').addEventListener('click', () => {
    if (players.length >= MAX_P) return;
    players.push(`${players.length + 1}번`); save(); renderPlayers();
    const ins = $('players').querySelectorAll('input'); ins[ins.length - 1].select();
  });
  $('penalty').value = penaltyText;
  $('penalty').addEventListener('input', e => { penaltyText = e.target.value; save(); });

  // ── 결과와 공유 ──
  let shareText = '';
  function finish(lines, summary) {
    $('resultSum').textContent = summary;
    $('resultList').innerHTML = lines.map(l => `<li class="${l.bad ? 'bad' : ''}">${esc(l.name)} — ${esc(l.text)}</li>`).join('');
    $('result').hidden = false;
    const url = location.href.split('#')[0];
    shareText = `[복불복 게임] ${current.name}\n${summary}\n\n${lines.map(l => `${l.bad ? '▶ ' : '· '}${l.name}: ${l.text}`).join('\n')}\n\n나도 해보기: ${url}`;
    $('result').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
  }

  function toast(text) {
    const t = $('toast');
    t.textContent = text; t.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 3200);
  }

  async function copyText(text, okMsg) {
    try { await navigator.clipboard.writeText(text); toast(okMsg); return; } catch (e) {}
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
    ta.remove();
    toast(ok ? okMsg : '복사하지 못했어요. 결과를 길게 눌러 직접 복사해 주세요.');
  }

  function loadKakao() {
    return new Promise((res, rej) => {
      if (window.Kakao) return res(window.Kakao);
      const s = document.createElement('script');
      s.src = 'https://t1.kakaocdn.net/kakao_js_sdk/2.7.4/kakao.min.js';
      s.crossOrigin = 'anonymous';
      s.onload = () => res(window.Kakao); s.onerror = rej;
      document.head.appendChild(s);
    });
  }

  async function shareKakao() {
    const url = location.href.split('#')[0];
    if (KAKAO_JS_KEY) {
      try {
        const K = await loadKakao();
        if (!K.isInitialized()) K.init(KAKAO_JS_KEY);
        K.Share.sendDefault({ objectType: 'text', text: shareText.slice(0, 200), link: { mobileWebUrl: url, webUrl: url }, buttonTitle: '나도 해보기' });
        return;
      } catch (e) { /* 실패하면 아래 방법으로 */ }
    }
    if (navigator.share) {
      try { await navigator.share({ title: '복불복 게임 결과', text: shareText }); return; }
      catch (e) { if (e.name === 'AbortError') return; }
    }
    copyText(shareText, '결과를 복사했어요. 카톡 대화창에 붙여넣기 하세요.');
  }
  $('share').addEventListener('click', shareKakao);
  $('copy').addEventListener('click', () => copyText(shareText, '결과를 복사했어요.'));

  // ════════ 9가지 게임 ════════
  // run(area, P): area에 게임을 그리고, 끝나면 finish(lines, summary) 호출
  const GAMES = [
    { id: 'ladder', name: '사다리 타기', desc: '한 명씩 출발점을 누르면 길을 따라 내려가요. 꽝에 도착한 사람이 벌칙!', color: '#7b4dff',
      icon: '<path d="M10 4v32M30 4v32M10 12h20M10 22h20M10 32h20" stroke="#fff" stroke-width="3.5" stroke-linecap="round" fill="none"/>', run: runLadder },
    { id: 'wheel', name: '돌림판', desc: '돌림판을 돌려 화살표가 멈춘 사람이 벌칙!', color: '#1f8bff',
      icon: '<circle cx="20" cy="22" r="15" fill="none" stroke="#fff" stroke-width="3.5"/><path d="M20 22L20 7M20 22L33 29M20 22L7 29" stroke="#fff" stroke-width="3"/><path d="M15 1h10l-5 7z" fill="#fff"/>', run: runWheel },
    { id: 'lots', name: '제비뽑기', desc: '차례대로 카드를 한 장씩 뒤집어요. 꽝 카드를 뽑으면 벌칙!', color: '#ff4f8b',
      icon: '<rect x="5" y="8" width="14" height="22" rx="3" fill="#fff" opacity=".7"/><rect x="18" y="5" width="14" height="22" rx="3" fill="#fff"/>', run: runLots },
    { id: 'bomb', name: '폭탄 돌리기', desc: '언제 터질지 모르는 폭탄을 다음 사람에게 넘겨요. 손에 들고 있을 때 터지면 벌칙!', color: '#e5384b',
      icon: '<circle cx="17" cy="24" r="12" fill="#fff"/><path d="M25 14q4-8 10-6" stroke="#fff" stroke-width="3" fill="none"/>', run: runBomb },
    { id: 'number', name: '숫자 폭탄', desc: '1~50 중 숨은 폭탄 숫자를 피해 차례로 숫자를 불러요. 폭탄 숫자를 부르면 벌칙!', color: '#ff9a1f',
      icon: '<text x="20" y="28" text-anchor="middle" font-size="22" font-family="Jua,sans-serif" fill="#fff">37</text>', run: runNumber },
    { id: 'dice', name: '주사위 대결', desc: '모두 주사위 두 개를 굴려요. 합이 가장 낮은 사람이 벌칙! 동점이면 다시 굴려요.', color: '#1f9d55',
      icon: '<rect x="6" y="6" width="28" height="28" rx="6" fill="#fff"/><circle cx="14" cy="14" r="3" fill="#1f9d55"/><circle cx="26" cy="26" r="3" fill="#1f9d55"/><circle cx="20" cy="20" r="3" fill="#1f9d55"/>', run: runDice },
    { id: 'oddeven', name: '홀짝', desc: '각자 홀 또는 짝을 고르고 공개! 틀린 사람이 벌칙이에요.', color: '#00a3a3',
      icon: '<circle cx="12" cy="20" r="7" fill="#fff"/><circle cx="28" cy="14" r="7" fill="#fff" opacity=".75"/><circle cx="27" cy="29" r="6" fill="#fff" opacity=".9"/>', run: runOddEven },
    { id: 'order', name: '순서 정하기', desc: '발표 순서, 게임 순서를 무작위로 정해요.', color: '#8a5a2b',
      icon: '<path d="M8 10h24M8 20h18M8 30h12" stroke="#fff" stroke-width="4" stroke-linecap="round"/>', run: runOrder },
    { id: 'teams', name: '팀 나누기', desc: '참가자를 2~4팀으로 무작위로 나눠요.', color: '#5b4bd1',
      icon: '<circle cx="12" cy="13" r="6" fill="#fff"/><circle cx="28" cy="13" r="6" fill="#fff" opacity=".75"/><path d="M3 33q9-12 18 0M19 33q9-12 18 0" fill="#fff"/>', run: runTeams }
  ];
  let current = null;

  $('games').innerHTML = GAMES.map(g =>
    `<button class="tile" data-g="${g.id}" style="--t:${g.color}"><svg viewBox="0 0 40 40" aria-hidden="true">${g.icon}</svg><b>${g.name}</b><small>${g.desc.split('.')[0].split('!')[0]}</small></button>`
  ).join('');
  $('games').addEventListener('click', e => { const t = e.target.closest('[data-g]'); if (t) startGame(t.dataset.g); });

  function startGame(id) {
    clearTimers();
    current = GAMES.find(g => g.id === id);
    $('home').hidden = true; $('play').hidden = false;
    $('gameName').textContent = current.name;
    $('gameDesc').textContent = current.desc;
    $('result').hidden = true;
    const area = $('area'); area.innerHTML = '';
    current.run(area, cleanPlayers());
    window.scrollTo({ top: 0 });
  }
  function showHome() {
    clearTimers(); current = null;
    $('play').hidden = true; $('home').hidden = false;
  }
  $('back').addEventListener('click', showHome);
  $('again').addEventListener('click', () => current && startGame(current.id));

  // ─── 1. 사다리 타기 ───
  function runLadder(area, P) {
    const N = P.length, LEVELS = 10, TOP = 10, BOTTOM = 280;
    const colX = c => 400 * (c + 0.5) / N;
    const levelY = l => TOP + (l + 1) * (BOTTOM - TOP) / (LEVELS + 1);
    const rungs = Array.from({ length: LEVELS }, () => {
      const row = [];
      shuffle([...Array(N - 1).keys()]).forEach(c => { row[c] = !row[c - 1] && !row[c + 1] && Math.random() < 0.55; });
      return row;
    });
    for (let c = 0; c < N - 1; c++) {
      while (rungs.filter(r => r[c]).length < 2) {
        const free = rungs.filter(r => !r[c] && !r[c - 1] && !r[c + 1]);
        if (!free.length) break;
        free[rand(free.length)][c] = true;
      }
    }
    const results = shuffle(['ng', ...Array(N - 1).fill('ok')]);
    const arrived = Array(N).fill(null), paths = Array(N).fill(null);
    let revealed = false, busy = false;

    area.innerHTML = `<div class="starts" style="--n:${N}">${P.map((n, i) => `<button data-p="${i}" style="--c:${COLORS[i]}">${esc(n)}</button>`).join('')}</div>
      <div class="stage" style="padding:6px"><svg class="ladder" viewBox="0 0 400 362" aria-label="사다리"></svg></div>
      <p class="msg" id="ldMsg">한 명씩 자기 이름을 눌러 출발하세요</p>
      <button class="primary big" id="ldAll">남은 사람 한꺼번에</button>`;
    const svg = area.querySelector('.ladder'), btns = [...area.querySelectorAll('.starts button')];
    const fs = N > 5 ? 18 : 24;

    function draw() {
      let s = '';
      for (let c = 0; c < N; c++) s += `<line class="rail" x1="${colX(c)}" y1="${TOP}" x2="${colX(c)}" y2="${BOTTOM}"/>`;
      if (revealed) rungs.forEach((r, l) => r.forEach((on, c) => { if (on) s += `<line class="rung" x1="${colX(c)}" y1="${levelY(l)}" x2="${colX(c + 1)}" y2="${levelY(l)}"/>`; }));
      else s += `<rect class="cover" x="6" y="${TOP + 20}" width="388" height="${BOTTOM - TOP - 40}" rx="14"/><text class="q" x="200" y="${(TOP + BOTTOM) / 2 + 18}">?</text>`;
      results.forEach((r, c) => { s += `<text class="${r}" x="${colX(c)}" y="314" font-size="${fs}">${r === 'ng' ? '꽝' : '통과'}</text>`; });
      arrived.forEach((d, p) => { if (d !== null) s += `<text x="${colX(d)}" y="346" font-size="${fs - 4}" fill="${COLORS[p]}">${esc(P[p].slice(0, 4))}</text>`; });
      svg.innerHTML = s;
      paths.forEach(el => el && svg.appendChild(el));
    }
    function trace(c) {
      const pts = [[colX(c), TOP]];
      rungs.forEach((r, l) => {
        const y = levelY(l);
        if (r[c]) { pts.push([colX(c), y]); c++; pts.push([colX(c), y]); }
        else if (c > 0 && r[c - 1]) { pts.push([colX(c), y]); c--; pts.push([colX(c), y]); }
      });
      pts.push([colX(c), BOTTOM]);
      return { pts, end: c };
    }
    function sync() {
      btns.forEach((b, p) => { const done = arrived[p] !== null; b.disabled = done || busy; b.classList.toggle('wait', !done && busy); });
      area.querySelector('#ldAll').disabled = busy || arrived.every(d => d !== null);
    }
    function go(p) {
      return new Promise(resolve => {
        if (busy || arrived[p] !== null) return resolve();
        busy = true; revealed = true; sync();
        const { pts, end } = trace(p);
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
        line.setAttribute('class', 'path'); line.setAttribute('points', pts.map(q => q.join(',')).join(' '));
        line.style.stroke = COLORS[p];
        paths[p] = line; draw();
        area.querySelector('#ldMsg').textContent = `${P[p]} 내려가는 중…`;
        if (!reduceMotion) {
          const len = line.getTotalLength();
          line.style.strokeDasharray = len; line.style.strokeDashoffset = len;
          line.getBoundingClientRect();
          line.style.transition = 'stroke-dashoffset 1.3s linear'; line.style.strokeDashoffset = 0;
        }
        later(() => {
          arrived[p] = end; busy = false; draw(); sync();
          const bad = results[end] === 'ng';
          area.querySelector('#ldMsg').textContent = `${P[p]} → ${bad ? '꽝!' : '통과'}`;
          if (arrived.every(d => d !== null)) {
            const loser = arrived.findIndex(d => results[d] === 'ng');
            finish(P.map((n, i) => ({ name: n, text: results[arrived[i]] === 'ng' ? `꽝 → ${penalty()}` : '통과', bad: i === loser })), `벌칙: ${P[loser]} (${penalty()})`);
          }
          resolve();
        }, ms(1300));
      });
    }
    btns.forEach(b => b.addEventListener('click', () => go(+b.dataset.p)));
    area.querySelector('#ldAll').addEventListener('click', async () => { for (let p = 0; p < N; p++) if (arrived[p] === null) await go(p); });
    draw(); sync();
  }

  // ─── 2. 돌림판 ───
  function runWheel(area, P) {
    const N = P.length, step = 360 / N;
    const pt = a => { const r = a * Math.PI / 180; return `${(100 * Math.sin(r)).toFixed(2)},${(-100 * Math.cos(r)).toFixed(2)}`; };
    let slices = '';
    P.forEach((n, i) => {
      const a0 = i * step, a1 = (i + 1) * step, mid = a0 + step / 2;
      slices += `<path d="M0,0 L${pt(a0)} A100,100 0 ${step > 180 ? 1 : 0} 1 ${pt(a1)} Z" fill="${COLORS[i]}" stroke="#fff" stroke-width="2"/>`;
      slices += `<text transform="rotate(${mid}) translate(0,-62) rotate(90)" dy="5">${esc(n.slice(0, 5))}</text>`;
    });
    area.innerHTML = `<div class="wheelWrap"><div class="pointer"></div><svg class="wheel" viewBox="-104 -104 208 208" aria-label="돌림판">${slices}<circle r="14" fill="#fff"/></svg></div>
      <button class="primary big" id="spin">돌리기</button>`;
    const wheel = area.querySelector('.wheel'), btn = area.querySelector('#spin');
    let rot = 0;
    btn.addEventListener('click', () => {
      btn.disabled = true;
      rot += 360 * (5 + rand(3)) + Math.random() * 360;
      wheel.style.transition = reduceMotion ? 'none' : 'transform 4.2s cubic-bezier(.15,.7,.15,1)';
      wheel.style.transform = `rotate(${rot}deg)`;
      later(() => {
        const ang = (360 - (rot % 360)) % 360;
        const idx = Math.min(N - 1, Math.floor(ang / step));
        finish(P.map((n, i) => ({ name: n, text: i === idx ? `당첨 → ${penalty()}` : '통과', bad: i === idx })), `벌칙: ${P[idx]} (${penalty()})`);
      }, ms(4300));
    });
  }

  // ─── 3. 제비뽑기 ───
  function runLots(area, P) {
    const N = P.length, lots = shuffle(['ng', ...Array(N - 1).fill('ok')]);
    const owner = Array(N).fill(null);
    let turn = 0;
    area.innerHTML = `<p class="turn" id="lotTurn"></p><div class="cards">${lots.map((_, j) => `<button class="lot" data-j="${j}" aria-label="${j + 1}번 카드">?</button>`).join('')}</div>`;
    const tEl = area.querySelector('#lotTurn');
    const say = () => { tEl.textContent = turn < N ? `${P[turn]} 차례 — 카드를 골라요` : '모두 뽑았어요!'; tEl.style.color = turn < N ? COLORS[turn] : ''; };
    area.querySelector('.cards').addEventListener('click', e => {
      const b = e.target.closest('.lot');
      if (!b || b.disabled || turn >= N) return;
      const j = +b.dataset.j; owner[j] = turn;
      b.disabled = true; b.classList.add(lots[j]);
      b.innerHTML = `${lots[j] === 'ng' ? '꽝' : '통과'}<small>${esc(P[turn])}</small>`;
      turn++; say();
      if (turn === N) {
        const lj = lots.indexOf('ng'), loser = owner[lj];
        finish(P.map((n, i) => ({ name: n, text: i === loser ? `꽝 → ${penalty()}` : '통과', bad: i === loser })), `벌칙: ${P[loser]} (${penalty()})`);
      }
    });
    say();
  }

  // ─── 4. 폭탄 돌리기 ───
  function runBomb(area, P) {
    const N = P.length;
    let holder = rand(N), running = false;
    area.innerHTML = `<div class="stage">
        <svg class="bomb" id="bomb" viewBox="0 0 100 100" aria-hidden="true">
          <circle class="body" cx="44" cy="58" r="32" fill="#1d1a2e"/>
          <circle cx="33" cy="47" r="8" fill="#fff" opacity=".25"/>
          <rect x="54" y="20" width="16" height="12" rx="3" transform="rotate(35 62 26)" fill="#55505f"/>
          <path d="M66 20 Q74 6 86 10" stroke="#8a6a3a" stroke-width="4" fill="none"/>
          <circle class="spark" cx="86" cy="10" r="6"/>
        </svg>
        <p class="holder" id="holder"></p></div>
      <p class="msg" id="bMsg">시작을 누르면 폭탄에 불이 붙어요. 언제 터질지는 아무도 몰라요!</p>
      <div class="btns"><button class="primary big" id="bStart">시작</button><button class="big" id="bPass" disabled>다음 사람에게 넘기기 →</button></div>`;
    const hEl = area.querySelector('#holder'), bomb = area.querySelector('#bomb');
    const show = () => { hEl.textContent = `${P[holder]}의 손에!`; hEl.style.color = COLORS[holder]; };
    area.querySelector('#bStart').addEventListener('click', e => {
      if (running) return;
      running = true; e.target.disabled = true; area.querySelector('#bPass').disabled = false;
      bomb.classList.add('lit');
      area.querySelector('#bMsg').textContent = '빨리 넘기세요!';
      later(() => {
        running = false; bomb.classList.remove('lit'); bomb.classList.add('boom');
        area.querySelector('#bPass').disabled = true;
        hEl.textContent = `펑! ${P[holder]}`;
        area.querySelector('#bMsg').textContent = '폭탄이 터졌어요!';
        finish(P.map((n, i) => ({ name: n, text: i === holder ? `폭탄 터짐 → ${penalty()}` : '살았다', bad: i === holder })), `벌칙: ${P[holder]} (${penalty()})`);
      }, 5000 + rand(10000));
    });
    area.querySelector('#bPass').addEventListener('click', () => { if (running) { holder = (holder + 1) % N; show(); } });
    show();
  }

  // ─── 5. 숫자 폭탄 ───
  function runNumber(area, P) {
    const N = P.length, MAXN = 50, bomb = 1 + rand(MAXN);
    let low = 1, high = MAXN, turn = 0, over = false;
    area.innerHTML = `<div class="stage"><p class="range" id="nbRange"></p></div>
      <p class="turn" id="nbTurn"></p>
      <form class="nbForm" id="nbForm"><input id="nbIn" type="number" inputmode="numeric" aria-label="숫자 입력"><button class="primary">확인</button></form>
      <p class="msg" id="nbMsg"></p><ul class="log" id="nbLog"></ul>`;
    const input = area.querySelector('#nbIn');
    function say() {
      area.querySelector('#nbRange').textContent = `${low} ~ ${high}`;
      const t = area.querySelector('#nbTurn');
      t.textContent = `${P[turn]} 차례`; t.style.color = COLORS[turn];
      input.min = low; input.max = high; input.value = '';
      if (low === high) area.querySelector('#nbMsg').textContent = `남은 숫자는 ${low} 하나뿐… 폭탄이에요!`;
    }
    area.querySelector('#nbForm').addEventListener('submit', e => {
      e.preventDefault();
      if (over) return;
      const v = parseInt(input.value, 10);
      if (!(v >= low && v <= high)) { area.querySelector('#nbMsg').textContent = `${low}부터 ${high} 사이 숫자를 넣어 주세요`; input.focus(); return; }
      if (v === bomb) {
        over = true;
        area.querySelector('#nbRange').textContent = `펑! ${bomb}`;
        area.querySelector('#nbMsg').textContent = `${P[turn]} 님이 폭탄 숫자를 불렀어요!`;
        input.disabled = true;
        return finish(P.map((n, i) => ({ name: n, text: i === turn ? `폭탄 ${bomb} → ${penalty()}` : '통과', bad: i === turn })), `벌칙: ${P[turn]} (${penalty()})`);
      }
      const up = v < bomb;
      if (up) low = v + 1; else high = v - 1;
      area.querySelector('#nbLog').insertAdjacentHTML('afterbegin', `<li>${esc(P[turn])}: ${v} ${up ? '보다 위' : '보다 아래'}</li>`);
      area.querySelector('#nbMsg').textContent = `${v} 아님! 폭탄은 ${v}${up ? '보다 큰' : '보다 작은'} 수`;
      turn = (turn + 1) % N; say(); input.focus();
    });
    say();
  }

  // ─── 6. 주사위 대결 ───
  function runDice(area, P) {
    const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
    const die = v => `<span class="die">${[...Array(9).keys()].map(k => `<i class="${PIPS[v].includes(k) ? 'on' : ''}"></i>`).join('')}</span>`;
    const vals = P.map(() => [1, 1]);
    let live = P.map((_, i) => i), rolling = false, round = 1;
    area.innerHTML = `<div class="drows" id="drows"></div><p class="msg" id="dMsg">모두 굴리기를 누르세요</p><button class="primary big" id="roll">모두 굴리기</button>`;
    const draw = (loser = -1) => {
      area.querySelector('#drows').innerHTML = P.map((n, i) =>
        `<div class="drow ${live.includes(i) ? '' : 'out'} ${i === loser ? 'lose' : ''}" style="--c:${COLORS[i]}"><span class="nm">${esc(n)}</span>${die(vals[i][0])}${die(vals[i][1])}<span class="tot">${vals[i][0] + vals[i][1]}</span></div>`
      ).join('');
    };
    const btn = area.querySelector('#roll');
    btn.addEventListener('click', () => {
      if (rolling) return;
      rolling = true; btn.disabled = true;
      const spins = reduceMotion ? 0 : 7;
      for (let k = 0; k < spins; k++) later(() => { live.forEach(i => { vals[i] = [1 + rand(6), 1 + rand(6)]; }); draw(); }, k * 80);
      later(() => {
        live.forEach(i => { vals[i] = [1 + rand(6), 1 + rand(6)]; });
        const sums = live.map(i => vals[i][0] + vals[i][1]);
        const min = Math.min(...sums);
        const tied = live.filter((i, k) => sums[k] === min);
        rolling = false; btn.disabled = false;
        if (tied.length > 1) {
          live = tied; round++; draw();
          area.querySelector('#dMsg').textContent = `동점! ${tied.map(i => P[i]).join(', ')} 다시 굴려요 (${round}라운드)`;
          btn.textContent = '동점자 다시 굴리기';
          return;
        }
        const loser = tied[0];
        draw(loser); btn.disabled = true;
        area.querySelector('#dMsg').textContent = `가장 낮은 합: ${P[loser]} ${min}점`;
        finish(P.map((n, i) => ({ name: n, text: `${vals[i][0] + vals[i][1]}점${i === loser ? ` → ${penalty()}` : ''}`, bad: i === loser })), `벌칙: ${P[loser]} (${penalty()})`);
      }, spins * 80 + 40);
    });
    draw();
  }

  // ─── 7. 홀짝 ───
  function runOddEven(area, P) {
    const MARBLE = ['#ff5a5a', '#ffc93c', '#4fd17a', '#35c9e8', '#7b4dff', '#ff7ac2', '#1f8bff'];
    let picks = P.map(() => null), done = false;
    area.innerHTML = `<div class="stage"><div class="marbles" id="oeM"></div><p class="msg" id="oeMsg" style="margin:0">구슬이 1~10개 숨어 있어요. 홀일까 짝일까?</p></div>
      <div class="oeList">${P.map((n, i) => `<div class="oeRow" style="--c:${COLORS[i]}"><span class="nm">${esc(n)}</span><button data-i="${i}" data-v="odd" aria-pressed="false">홀</button><button data-i="${i}" data-v="even" aria-pressed="false">짝</button><span class="mark" id="mk${i}"></span></div>`).join('')}</div>
      <button class="primary big" id="oeGo" disabled>공개!</button>`;
    const go = area.querySelector('#oeGo');
    const sync = () => {
      area.querySelectorAll('.oeRow button').forEach(b => b.setAttribute('aria-pressed', String(picks[+b.dataset.i] === b.dataset.v)));
      go.disabled = done || picks.some(p => p === null);
    };
    area.querySelector('.oeList').addEventListener('click', e => {
      const b = e.target.closest('button[data-v]');
      if (!b || done) return;
      picks[+b.dataset.i] = b.dataset.v; sync();
    });
    go.addEventListener('click', () => {
      const n = 1 + rand(10), ans = n % 2 ? 'odd' : 'even', word = ans === 'odd' ? '홀' : '짝';
      area.querySelector('#oeM').innerHTML = Array.from({ length: n }, (_, k) => `<span class="marble" style="background:${MARBLE[k % MARBLE.length]};animation-delay:${k * 40}ms"></span>`).join('');
      P.forEach((_, i) => { const m = area.querySelector('#mk' + i); m.textContent = picks[i] === ans ? '정답' : '오답'; m.style.color = picks[i] === ans ? 'var(--good)' : 'var(--bad)'; });
      const wrong = P.map((_, i) => i).filter(i => picks[i] !== ans);
      if (!wrong.length) {
        area.querySelector('#oeMsg').textContent = `${n}개, ${word}! 모두 맞혔어요. 다시 골라 보세요`;
        picks = P.map(() => null); sync();
        return;
      }
      done = true; sync();
      area.querySelector('#oeMsg').textContent = `정답: ${n}개, ${word}`;
      finish(P.map((nm, i) => ({ name: nm, text: `${picks[i] === 'odd' ? '홀' : '짝'} 선택 → ${picks[i] === ans ? '정답' : `오답, ${penalty()}`}`, bad: picks[i] !== ans })),
        `정답 ${n}개(${word}) · 벌칙: ${wrong.map(i => P[i]).join(', ')}`);
    });
    sync();
  }

  // ─── 8. 순서 정하기 ───
  function runOrder(area, P) {
    let order = P.map((_, i) => i);
    area.innerHTML = `<ol class="order" id="ord"></ol><button class="primary big" id="oGo">순서 섞기</button>`;
    const draw = () => { area.querySelector('#ord').innerHTML = order.map(i => `<li style="--c:${COLORS[i]}">${esc(P[i])}</li>`).join(''); };
    area.querySelector('#oGo').addEventListener('click', e => {
      e.target.disabled = true;
      const spins = reduceMotion ? 0 : 10;
      for (let k = 0; k < spins; k++) later(() => { order = shuffle(order.slice()); draw(); }, k * 90);
      later(() => {
        order = shuffle(order.slice()); draw();
        finish(order.map((i, k) => ({ name: P[i], text: `${k + 1}번째`, bad: false })), `순서: ${order.map(i => P[i]).join(' → ')}`);
      }, spins * 90 + 40);
    });
    draw();
  }

  // ─── 9. 팀 나누기 ───
  function runTeams(area, P) {
    const N = P.length, NAMES = ['A팀', 'B팀', 'C팀', 'D팀'], TC = ['#7b4dff', '#1f8bff', '#ff4f8b', '#1f9d55'];
    const options = [2, 3, 4].filter(k => k <= N);
    let k = options[0];
    area.innerHTML = `<div class="seg">팀 수: ${options.map(o => `<button data-k="${o}" aria-pressed="${o === k}">${o}팀</button>`).join('')}</div>
      <div class="teams" id="teams"></div><button class="primary big" id="tGo">팀 나누기</button>`;
    area.querySelector('.seg').addEventListener('click', e => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      k = +b.dataset.k;
      area.querySelectorAll('.seg button').forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.k === k)));
    });
    area.querySelector('#tGo').addEventListener('click', () => {
      const mix = shuffle(P.map((_, i) => i));
      const teams = Array.from({ length: k }, () => []);
      mix.forEach((p, i) => teams[i % k].push(p));
      area.querySelector('#teams').innerHTML = teams.map((t, ti) =>
        `<div class="team" style="--c:${TC[ti]}"><h4>${NAMES[ti]}</h4><ul>${t.map(p => `<li>${esc(P[p])}</li>`).join('')}</ul></div>`).join('');
      area.querySelector('#tGo').textContent = '다시 나누기';
      const teamOf = {}; teams.forEach((t, ti) => t.forEach(p => { teamOf[p] = NAMES[ti]; }));
      finish(P.map((n, i) => ({ name: n, text: teamOf[i], bad: false })), teams.map((t, ti) => `${NAMES[ti]}: ${t.map(p => P[p]).join(', ')}`).join(' / '));
    });
  }

  renderPlayers();
}
