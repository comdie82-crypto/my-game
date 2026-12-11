// 홀짝·사다리 — 규칙과 동작
{
  // ── 설정 ──
  const MIN = 1, MAX = 10;     // 홀짝: 구슬 개수 범위
  const START_LIVES = 3;       // 홀짝: 목숨
  const REVEAL_MS = 1600;      // 홀짝: 결과를 보여 주는 시간
  const COLS = 4, LEVELS = 11; // 사다리: 세로줄(참가자) 수, 가로줄이 놓일 수 있는 층 수
  const RUNG_CHANCE = 0.6;     // 사다리: 각 자리에 가로줄이 놓일 확률 (클수록 복잡)
  const MIN_PER_GAP = 3;       // 사다리: 이웃한 세로줄 사이마다 최소 가로줄 수
  const PATH_MS = 1400;        // 사다리: 길을 따라 내려가는 시간
  const PLAYER_COLORS = ['#7b4dff', '#1f8bff', '#ff4f8b', '#ff9a1f']; // 사다리: 1~4번 색
  const MARBLE_COLORS = ['#ff5a5a', '#ffc93c', '#4fd17a', '#35c9e8', '#7b4dff', '#ff7ac2', '#1f8bff'];
  const MODES = { oddeven: '홀짝', ladder: '사다리' };
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';

  // ── 화면 요소 ──
  const $ = id => document.getElementById(id);
  const picker = $('picker'), game = $('game'), modeName = $('modeName'), stats = $('stats');
  const scoreEl = $('score'), livesEl = $('lives'), roundEl = $('round');
  const oe = $('oe'), ld = $('ld'), oeChoices = $('oeChoices');
  const stage = $('stage'), fist = $('fist'), marbles = $('marbles');
  const ladderBox = $('ladderBox'), ladder = $('ladder'), ldList = $('ldList'), ldAll = $('ldAll'), ldNew = $('ldNew');
  const startBtns = [...document.querySelectorAll('#starts button')];
  const msg = $('msg'), oddBtn = $('oddBtn'), evenBtn = $('evenBtn');
  const endBox = $('end'), endText = $('endText'), restartBtn = $('restartBtn');

  // ── 상태 ──
  let mode = null;
  let timers = [];
  // 홀짝
  let score, lives, round, phase, secret; // phase: 'pick' | 'reveal' | 'over'
  // 사다리
  let rungs, results, arrived, paths, revealed, busy;
  // arrived[c] = c번 참가자가 도착한 칸 (아직이면 null), paths[c] = 그 길을 그린 선

  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const wait = ms => new Promise(r => later(r, ms));
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

  function setMsg(text, kind) {
    msg.textContent = text;
    msg.className = 'msg' + (kind ? ' ' + kind : '');
  }

  // ════════ 홀짝 ════════
  function updateStats() {
    scoreEl.textContent = score;
    roundEl.textContent = round;
    livesEl.textContent = '♥'.repeat(lives) + '♡'.repeat(START_LIVES - lives);
    livesEl.setAttribute('aria-label', `남은 목숨 ${lives}개`);
  }

  function setOeButtons(on) { oddBtn.disabled = evenBtn.disabled = !on; }

  function newOddEvenRound() {
    phase = 'pick';
    secret = MIN + Math.floor(Math.random() * (MAX - MIN + 1));
    stage.className = 'stage';
    marbles.hidden = true;
    marbles.innerHTML = '';
    fist.style.display = '';
    fist.classList.add('wiggle');
    setMsg('홀일까, 짝일까?');
    setOeButtons(true);
    updateStats();
  }

  function guess(choice) {
    if (mode !== 'oddeven' || phase !== 'pick') return; // 공개 중·게임 끝이면 무시 (연타 방지)
    phase = 'reveal';
    setOeButtons(false);

    const isOdd = secret % 2 === 1;
    const correct = (choice === 'odd') === isOdd;
    const answer = `${secret}개, ${isOdd ? '홀' : '짝'}`;

    fist.classList.remove('wiggle');
    fist.style.display = 'none';
    marbles.innerHTML = Array.from({ length: secret }, (_, i) =>
      `<span class="marble" style="background:${MARBLE_COLORS[i % MARBLE_COLORS.length]};animation-delay:${i * 40}ms"></span>`
    ).join('');
    marbles.hidden = false;

    if (correct) score++; else lives--;
    stage.classList.add(correct ? 'good' : 'bad');
    setMsg(correct ? `맞혔습니다! ${answer}` : `틀렸습니다. ${answer}`, correct ? 'good' : 'bad');
    updateStats();

    later(() => {
      if (lives <= 0) endOddEven();
      else { round++; newOddEvenRound(); }
    }, REVEAL_MS);
  }

  function endOddEven() {
    phase = 'over';
    setOeButtons(false);
    endText.textContent = `최종 점수 ${score}점 · ${round}판 진행`;
    endBox.hidden = false;
    restartBtn.focus();
  }

  function startOddEven() {
    clearTimers();
    score = 0; lives = START_LIVES; round = 1;
    endBox.hidden = true;
    newOddEvenRound();
  }

  // ════════ 사다리 ════════
  const colX = c => 50 + c * 100;              // 세로줄 x 위치 (위 출발 버튼과 맞춤)
  const TOP = 10, BOTTOM = 290;
  const levelY = l => TOP + (l + 1) * (BOTTOM - TOP) / (LEVELS + 1);

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // 가로줄 만들기: 같은 층에서 가로줄이 붙어 있지 않게, 모든 칸 사이에 최소 MIN_PER_GAP개
  function makeLadder() {
    rungs = Array.from({ length: LEVELS }, () => {
      const row = [];
      const order = shuffle([...Array(COLS - 1).keys()]); // 왼쪽부터만 채우면 한쪽으로 쏠려서 순서를 섞음
      order.forEach(c => { row[c] = !row[c - 1] && !row[c + 1] && Math.random() < RUNG_CHANCE; });
      return row;
    });
    for (let c = 0; c < COLS - 1; c++) {
      while (rungs.filter(row => row[c]).length < MIN_PER_GAP) {
        const free = rungs.filter(row => !row[c] && !row[c - 1] && !row[c + 1]);
        if (!free.length) break;
        free[Math.floor(Math.random() * free.length)][c] = true;
      }
    }
    results = shuffle(['win', 'win', 'lose', 'lose']);
  }

  // 사다리 그리기: 세로줄, (공개 후) 가로줄, 아래 결과 칸, 도착한 사람 이름표, 지금까지 그린 길
  function drawLadder() {
    let s = '';
    for (let c = 0; c < COLS; c++) s += `<line class="rail" x1="${colX(c)}" y1="${TOP}" x2="${colX(c)}" y2="${BOTTOM}"/>`;
    if (revealed) {
      rungs.forEach((row, l) => row.forEach((on, c) => {
        if (on) s += `<line class="rung" x1="${colX(c)}" y1="${levelY(l)}" x2="${colX(c + 1)}" y2="${levelY(l)}"/>`;
      }));
    } else {
      s += `<rect class="cover" x="20" y="${TOP + 22}" width="360" height="${BOTTOM - TOP - 44}" rx="16"/>`;
      s += `<text class="q" x="200" y="${(TOP + BOTTOM) / 2 + 18}">?</text>`;
    }
    results.forEach((r, c) => {
      s += `<text class="res ${r}" x="${colX(c)}" y="326">${r === 'win' ? '당첨' : '꽝'}</text>`;
    });
    arrived.forEach((end, p) => {
      if (end !== null) s += `<text class="who" x="${colX(end)}" y="356" fill="${PLAYER_COLORS[p]}">${p + 1}번</text>`;
    });
    ladder.innerHTML = s;
    paths.forEach(el => el && ladder.appendChild(el));
  }

  // 출발점에서 길 따라가기 → 지나간 점들과 도착 칸
  function tracePath(start) {
    let c = start;
    const pts = [[colX(c), TOP]];
    rungs.forEach((row, l) => {
      const y = levelY(l);
      if (row[c]) { pts.push([colX(c), y]); c++; pts.push([colX(c), y]); }
      else if (c > 0 && row[c - 1]) { pts.push([colX(c), y]); c--; pts.push([colX(c), y]); }
    });
    pts.push([colX(c), BOTTOM]);
    return { pts, end: c };
  }

  function renderList() {
    ldList.innerHTML = arrived.map((end, p) => {
      const body = end === null
        ? '<span class="todo">아직</span>'
        : `→ ${end + 1}번 칸 <span class="${results[end]}">${results[end] === 'win' ? '당첨' : '꽝'}</span>`;
      return `<li style="--c:${PLAYER_COLORS[p]}">${p + 1}번 ${body}</li>`;
    }).join('');
  }

  function updateLadderButtons() {
    startBtns.forEach((b, p) => {
      b.style.setProperty('--c', PLAYER_COLORS[p]);
      const done = arrived[p] !== null;
      b.disabled = done || busy;
      b.classList.toggle('wait', !done && busy);
      b.setAttribute('aria-label', done ? `${p + 1}번 (완료)` : `${p + 1}번 출발`);
    });
    const left = arrived.some(e => e === null);
    ldAll.disabled = busy || !left;
  }

  function newLadder() {
    clearTimers();
    makeLadder();
    arrived = Array(COLS).fill(null);
    paths = Array(COLS).fill(null);
    revealed = false;
    busy = false;
    ladderBox.className = 'ladderBox';
    drawLadder();
    renderList();
    updateLadderButtons();
    setMsg('1~4번이 한 명씩 출발점을 눌러 보세요');
  }

  // 한 명 내려가기 (끝나면 resolve)
  async function pickStart(p) {
    if (mode !== 'ladder' || busy || arrived[p] !== null) return;
    busy = true;
    revealed = true;
    updateLadderButtons();

    const { pts, end } = tracePath(p);
    const line = document.createElementNS(NS, 'polyline');
    line.setAttribute('class', 'path');
    line.setAttribute('points', pts.map(pt => pt.join(',')).join(' '));
    line.style.stroke = PLAYER_COLORS[p];
    paths[p] = line;
    drawLadder();
    setMsg(`${p + 1}번 내려가는 중…`);

    if (!reduceMotion) {
      const len = line.getTotalLength();
      line.style.strokeDasharray = len;
      line.style.strokeDashoffset = len;
      line.getBoundingClientRect(); // 시작 위치를 먼저 그리게 함
      line.style.transition = `stroke-dashoffset ${PATH_MS}ms linear`;
      line.style.strokeDashoffset = 0;
      await wait(PATH_MS);
    }

    arrived[p] = end;
    busy = false;
    drawLadder();
    renderList();
    updateLadderButtons();

    const win = results[end] === 'win';
    if (arrived.every(e => e !== null)) {
      const winners = arrived.map((e, i) => results[e] === 'win' ? `${i + 1}번` : null).filter(Boolean);
      setMsg(`모두 끝! 당첨: ${winners.join(', ')}`, 'good');
    } else {
      setMsg(`${p + 1}번 → ${win ? '당첨!' : '꽝…'}`, win ? 'good' : 'bad');
    }
  }

  async function runAll() {
    for (let p = 0; p < COLS; p++) {
      if (mode !== 'ladder') return;
      if (arrived[p] === null) await pickStart(p);
    }
  }

  // ════════ 흐름 ════════
  function chooseMode(m) {
    mode = m;
    modeName.textContent = MODES[m];
    const isOe = m === 'oddeven';
    oe.hidden = oeChoices.hidden = stats.hidden = !isOe;
    ld.hidden = isOe;
    picker.hidden = true;
    game.hidden = false;
    if (isOe) startOddEven(); else newLadder();
  }

  function showPicker() {
    clearTimers();
    mode = null; phase = 'over'; busy = false;
    endBox.hidden = true;
    game.hidden = true;
    picker.hidden = false;
    picker.querySelector('button').focus();
  }

  // ── 입력 ──
  document.querySelectorAll('.mode').forEach(b => b.addEventListener('click', () => chooseMode(b.dataset.mode)));
  $('switchBtn').addEventListener('click', showPicker);
  $('endSwitchBtn').addEventListener('click', showPicker);
  oddBtn.addEventListener('click', () => guess('odd'));
  evenBtn.addEventListener('click', () => guess('even'));
  restartBtn.addEventListener('click', startOddEven);
  startBtns.forEach(b => b.addEventListener('click', () => pickStart(+b.dataset.col)));
  ldAll.addEventListener('click', runAll);
  ldNew.addEventListener('click', newLadder);

  document.addEventListener('keydown', e => {
    if (mode === 'oddeven') {
      if (e.key === 'ArrowLeft') { e.preventDefault(); guess('odd'); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); guess('even'); }
      else if (e.key === 'Enter' && phase === 'over' && document.activeElement.tagName !== 'BUTTON') startOddEven();
    } else if (mode === 'ladder' && e.key >= '1' && e.key <= String(COLS)) {
      pickStart(+e.key - 1);
    }
  });
}
