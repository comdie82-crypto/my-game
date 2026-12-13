{
/* ▼ 카카오 개발자센터(developers.kakao.com)에서 받은 JavaScript 키를 넣으면
     카카오톡 공유창이 바로 열립니다. (사이트 도메인을 앱 설정에 등록해야 해요)
     비워두면 휴대폰 공유창(카톡 선택 가능) → 안 되면 결과 복사로 동작합니다. */
const KAKAO_JS_KEY = '5290d2a77abfaa8ef47e77d300abcfc7';
// 공유 메시지의 '나도 해보기' 링크가 가리킬 배포 주소
const SITE_URL = 'https://comdie82-crypto.github.io/my-game/';

const $ = (s, r = document) => r.querySelector(s);
const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const COLORS = ['#ff4f5a', '#00a6a6', '#7a5cff', '#ff9f1c', '#2ec4b6', '#e63995', '#3a86ff', '#8ac926', '#c1121f', '#6d597a'];
const col = i => COLORS[i % COLORS.length];

const GAMES = [
 { id: 'ladder', ic: '🪜', name: '사다리 타기', desc: '이름을 눌러 결과로!', rule: '이름을 누르면 숨겨진 사다리를 따라 내려가요.' },
 { id: 'roulette', ic: '🎡', name: '룰렛 돌리기', desc: '멈춘 곳이 당첨', rule: '룰렛이 멈춘 칸의 사람이 걸려요.' },
 { id: 'lots', ic: '🎟️', name: '제비뽑기', desc: '순서대로 한 장씩', rule: '차례대로 카드를 한 장씩 뽑아요. 꽝을 뽑으면 걸려요.' },
 { id: 'bomb', ic: '💣', name: '폭탄 돌리기', desc: '터질 때 든 사람', rule: '폭탄을 받으면 바로 넘기세요! 언제 터질지 아무도 몰라요.' },
 { id: 'dice', ic: '🎲', name: '주사위 대결', desc: '가장 낮은 합이 벌칙', rule: '주사위 2개를 굴려 합이 가장 낮은 사람이 걸려요. 동점이면 재대결!' },
 { id: 'updown', ic: '🔢', name: '숫자 폭탄', desc: '1~100 업다운', rule: '1~100 사이 숨겨진 폭탄 숫자를 말하면 걸려요. 범위가 점점 좁아져요.' },
 { id: 'balloon', ic: '🎈', name: '풍선 터뜨리기', desc: '펌프질은 1~3번', rule: '차례마다 1~3번 바람을 넣어요. 풍선이 터지면 걸려요.' },
 { id: 'race', ic: '🏇', name: '랜덤 경주', desc: '꼴찌가 벌칙', rule: '동물들이 달려요. 꼴찌로 들어온 사람이 걸려요.' },
 { id: 'scratch', ic: '🪙', name: '복권 긁기', desc: '긁어서 확인', rule: '자기 이름 카드를 문질러 긁어보세요. 꽝이 나오면 걸려요.' },
];

let S = { players: ['', '', '', ''], penalty: '', ladderRes: [], k: 1 };
try { Object.assign(S, JSON.parse(localStorage.getItem('bokbulbok') || '{}')); } catch (e) {}
// 예전 버전의 예시 이름이 저장돼 있으면 빈칸으로 되돌림
if (S.players.join() === '철수,영희,민수,지영') S.players = ['', '', '', ''];
const save = () => { try { localStorage.setItem('bokbulbok', JSON.stringify(S)); } catch (e) {} };

let G = null, P = [], RUN = 0, LAST = null;

/* ---------- sound ---------- */
let AC;
function beep(f = 440, d = .08, type = 'sine', v = .12) {
 try {
  AC = AC || new (window.AudioContext || window.webkitAudioContext)();
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.value = f; g.gain.value = v;
  g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + d);
  o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + d);
 } catch (e) {}
}
const boom = () => { beep(90, .7, 'sawtooth', .3); beep(55, .9, 'square', .2); };
const fanfare = () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, .18, 'triangle', .15), i * 110));

function toast(msg, ms = 2600) {
 const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
 document.body.appendChild(t);
 setTimeout(() => { t.style.opacity = 0; setTimeout(() => t.remove(), 300); }, ms);
}
function confetti() {
 const b = document.createElement('div'); b.className = 'confetti';
 b.innerHTML = Array.from({ length: 50 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${col(i)};animation-delay:${Math.random() * .7}s"></i>`).join('');
 document.body.appendChild(b); setTimeout(() => b.remove(), 3400);
}

/* ---------- screens ---------- */
function show(id) {
 ['home', 'setup', 'play'].forEach(s => $('#' + s).classList.toggle('hidden', s !== id));
 if (id !== 'play') RUN++;
 window.scrollTo(0, 0);
}

$('#grid').innerHTML = GAMES.map(g => `<button class="gc box" data-g="${g.id}"><span class="ic">${g.ic}</span><b>${g.name}</b><small>${g.desc}</small></button>`).join('');
$('#grid').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) openSetup(b.dataset.g); });

function openSetup(id) { G = GAMES.find(g => g.id === id); renderSetup(); show('setup'); }

function renderSetup() {
 const n = S.players.length;
 S.k = Math.min(Math.max(1, S.k || 1), n - 1);
 while (S.ladderRes.length < n) S.ladderRes.push(S.ladderRes.length === 0 ? '꽝' : '통과');
 S.ladderRes.length = n;
 let h = `<div class="panel box">
  <div class="ph"><button class="back" data-act="home" aria-label="뒤로">←</button><span class="ic">${G.ic}</span><div><h2>${G.name}</h2><p>${G.rule}</p></div></div>
  <h3>참가자 ${n}명</h3>
  <div class="plist">${S.players.map((p, i) => `<div class="prow"><span class="dot" style="background:${col(i)}"></span><input data-p="${i}" value="${esc(p)}" maxlength="8" placeholder="참가자${i + 1}" aria-label="참가자 ${i + 1}"><button class="x" data-del="${i}" ${n <= 2 ? 'disabled' : ''} aria-label="삭제">✕</button></div>`).join('')}</div>
  <button class="add" data-act="add" ${n >= 10 ? 'disabled' : ''}>+ 참가자 추가 (최대 10명)</button>`;
 if (G.id === 'ladder') h += `<h3>사다리 결과 (아래 칸)</h3><div class="plist">${S.ladderRes.map((r, i) => `<div class="prow"><span class="dot" style="background:var(--soft)"></span><input data-r="${i}" value="${esc(r)}" maxlength="10" aria-label="결과 ${i + 1}"></div>`).join('')}</div>`;
 if (G.id === 'lots' || G.id === 'scratch') h += `<h3>꽝 개수</h3><div class="seg">${Array.from({ length: n - 1 }, (_, i) => `<button data-k="${i + 1}" class="${S.k === i + 1 ? 'on' : ''}">${i + 1}</button>`).join('')}</div>`;
 h += `<h3>벌칙 (선택)</h3><input id="pen" class="txt full" value="${esc(S.penalty)}" maxlength="30" placeholder="예) 커피 쏘기, 노래 한 곡">
  <button class="btn big full" data-act="go" id="go">게임 시작 ▶</button></div>`;
 $('#setup').innerHTML = h;
}

$('#setup').addEventListener('input', e => {
 const t = e.target;
 if (t.dataset.p) S.players[+t.dataset.p] = t.value;
 else if (t.dataset.r) S.ladderRes[+t.dataset.r] = t.value;
 else if (t.id === 'pen') S.penalty = t.value;
 save();
});
$('#setup').addEventListener('click', e => {
 const t = e.target.closest('button'); if (!t) return;
 if (t.dataset.del) { S.players.splice(+t.dataset.del, 1); save(); renderSetup(); }
 else if (t.dataset.k) { S.k = +t.dataset.k; save(); renderSetup(); }
 else if (t.dataset.act === 'add') { S.players.push(''); save(); renderSetup(); $(`[data-p="${S.players.length - 1}"]`).focus(); }
 else if (t.dataset.act === 'home') show('home');
 else if (t.dataset.act === 'go') { beep(660, .1, 'triangle'); startGame(); }
});
$('#setup').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.p) { e.preventDefault(); const nx = $(`[data-p="${+e.target.dataset.p + 1}"]`); nx ? nx.focus() : null; } });

function startGame() {
 P = S.players.map((p, i) => p.trim() || `참가자${i + 1}`);
 $('#play').innerHTML = `<div class="panel box">
  <div class="ph"><button class="back" id="pback" aria-label="설정으로">←</button><span class="ic">${G.ic}</span><div><h2>${G.name}</h2><p>${P.length}명 참가${S.penalty.trim() ? ' · 벌칙: ' + esc(S.penalty.trim()) : ''}</p></div></div>
  <div id="stage"></div></div>`;
 $('#pback').onclick = () => { renderSetup(); show('setup'); };
 show('play');
 RUN++;
 const my = RUN;
 GAMESFN[G.id]($('#stage'), () => my === RUN);
}

/* ---------- result ---------- */
function finish(r) {
 LAST = r;
 const pen = S.penalty.trim();
 $('#mem').textContent = r.losers.length ? '😱' : '🎉';
 $('#mh').textContent = r.losers.length ? `${r.losers.join(', ')} 당첨!` : '결과 발표';
 $('#mpen').innerHTML = pen ? `<span class="pen">벌칙: ${esc(pen)}</span>` : '';
 $('#ml').innerHTML = r.lines.map(l => `<li class="${lineKind(l, r)}">${esc(l)}</li>`).join('');
 $('#manual').classList.add('hidden');
 $('#modal').classList.remove('hidden');
 confetti(); fanfare();
 prepareShareImage(r);
}
// 걸린 줄은 빨강(hit), 통과한 줄은 초록(ok)으로 구분
function lineKind(l, r) {
 if (/꽝|💀|💥/.test(l) || r.losers.some(n => l.startsWith(n + ' ') || l.includes(' ' + n + ' ') || l.endsWith(' ' + n))) return 'hit';
 if (/통과|😊|살았/.test(l)) return 'ok';
 return '';
}

/* ---------- 카톡 공유용 결과 그림 ----------
   카카오 카드는 글자에 색을 넣을 수 없어서, 결과를 색칠한 그림을 만들어 카드에 넣습니다.
   남색 무대 배경 + 통과(초록) / 꽝(빨강) 줄 */
function drawResultCard(r) {
 const pen = S.penalty.trim(), lines = r.lines.slice(0, 10), ROW = 58, GAP = 8;
 const top0 = pen ? 276 : 200, W = 800, H = Math.max(520, top0 + 24 + lines.length * (ROW + GAP) - GAP + 84 + (r.lines.length > lines.length ? 28 : 0));
 const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
 const c = cv.getContext('2d');
 const TITLE = '"Black Han Sans","Malgun Gothic",sans-serif', BODY = '"Noto Sans KR","Malgun Gothic",sans-serif';
 const rr = (x, y, w, h, rad) => { c.beginPath(); c.moveTo(x + rad, y); c.arcTo(x + w, y, x + w, y + h, rad); c.arcTo(x + w, y + h, x, y + h, rad); c.arcTo(x, y + h, x, y, rad); c.arcTo(x, y, x + w, y, rad); c.closePath(); };
 const fit = (txt, max, size, font) => { let s = size; c.font = `${s}px ${font}`; while (c.measureText(txt).width > max && s > 18) { s -= 2; c.font = `${s}px ${font}`; } return s; };
 const cut = (txt, max) => { if (c.measureText(txt).width <= max) return txt; while (txt.length && c.measureText(txt + '…').width > max) txt = txt.slice(0, -1); return txt + '…'; };
 // 배경: 남색 무대 조명
 const g = c.createRadialGradient(W / 2, 0, 30, W / 2, 0, H);
 g.addColorStop(0, '#5a54e0'); g.addColorStop(.6, '#2f2a8f'); g.addColorStop(1, '#1c1966');
 c.fillStyle = g; c.fillRect(0, 0, W, H);
 c.lineWidth = 16; c.strokeStyle = '#1b1b1b'; c.strokeRect(8, 8, W - 16, H - 16);
 c.textAlign = 'center'; c.textBaseline = 'middle';
 // 게임 이름
 c.fillStyle = '#ffd23f'; fit(`${G.ic} ${G.name} · ${P.length}명`, 680, 36, TITLE); c.fillText(`${G.ic} ${G.name} · ${P.length}명`, W / 2, 70);
 // 큰 제목: 걸린 사람
 const title = r.losers.length ? `😱 ${r.losers.join(', ')} 당첨!` : '🎉 결과 발표';
 c.fillStyle = '#fff'; fit(title, 700, 64, TITLE); c.fillText(title, W / 2, 145);
 // 벌칙 알약
 let top = 200;
 if (pen) {
  c.font = `bold 30px ${BODY}`; const t = cut(`🔥 벌칙: ${pen}`, 620), tw = c.measureText(t).width + 56;
  c.fillStyle = '#ff4f5a'; rr(W / 2 - tw / 2, 196, tw, 54, 27); c.fill(); c.lineWidth = 4; c.strokeStyle = '#1b1b1b'; c.stroke();
  c.fillStyle = '#fff'; c.fillText(t, W / 2, 224); top = 276;
 }
 // 결과판 (흰 판 + 색칠한 줄)
 const px = 50, pw = W - 100, pb = H - 84;
 c.fillStyle = '#fff'; rr(px, top, pw, pb - top, 20); c.fill(); c.lineWidth = 5; c.strokeStyle = '#1b1b1b'; c.stroke();
 const gap = GAP, rowH = ROW, fs = 28;
 lines.forEach((l, i) => {
  const y = top + 12 + i * (rowH + gap), k = lineKind(l, r);
  const [bg, ink, bar] = k === 'hit' ? ['#ff4f5a', '#fff', '#b3121f'] : k === 'ok' ? ['#dcf6e6', '#0f5c33', '#1f9d55'] : ['#fff4cc', '#1b1b1b', '#e0b400'];
  c.fillStyle = bg; rr(px + 12, y, pw - 24, rowH, 12); c.fill();
  c.fillStyle = bar; rr(px + 12, y, 12, rowH, 6); c.fill();
  c.fillStyle = ink; c.textAlign = 'left'; c.font = `${k ? 'bold ' : ''}${fs}px ${BODY}`;
  c.fillText(cut(l, pw - 80), px + 40, y + rowH / 2 + 1);
 });
 if (r.lines.length > lines.length) { c.fillStyle = '#5d5a52'; c.textAlign = 'right'; c.font = `bold 20px ${BODY}`; c.fillText(`외 ${r.lines.length - lines.length}줄`, px + pw - 20, pb - 14); }
 // 아래 안내
 c.textAlign = 'center'; c.fillStyle = '#ffd23f'; c.font = `24px ${TITLE}`; c.fillText('복불복 게임 · 아래 버튼으로 나도 해보기', W / 2, H - 44);
 return cv;
}
// 결과가 나오면 미리 그림을 만들어 카카오에 올려 둠 (버튼을 누르면 바로 공유 창이 열리도록)
let SHARE_IMG = null;
async function prepareShareImage(r) {
 SHARE_IMG = null;
 const job = (async () => {
  try { await document.fonts.load('64px "Black Han Sans"'); await document.fonts.load('bold 28px "Noto Sans KR"'); } catch (e) {}
  const cv = drawResultCard(r);
  const blob = await new Promise(ok => cv.toBlob(ok, 'image/png'));
  if (!KAKAO_JS_KEY || !blob) return { blob };
  if (!kakaoReady()) { await loadKakao(); if (!Kakao.isInitialized()) Kakao.init(KAKAO_JS_KEY); }
  const res = await Kakao.Share.uploadImage({ file: [new File([blob], 'result.png', { type: 'image/png' })] });
  return { blob, url: res.infos.original.url, w: res.infos.original.width, h: res.infos.original.height };
 })();
 SHARE_IMG = { job, done: null };
 try { SHARE_IMG.done = await job; } catch (e) { console.warn('share image failed', e); SHARE_IMG.done = {}; }
}
function shareText() {
 const r = LAST, pen = S.penalty.trim();
 let t = `🎲 [복불복] ${G.name} 결과\n`;
 t += r.losers.length ? `😱 걸린 사람: ${r.losers.join(', ')}\n` : '';
 if (pen) t += `🔥 벌칙: ${pen}\n`;
 t += `──────────\n${r.lines.join('\n')}`;
 const url = pageUrl(); if (url) t += `\n\n나도 해보기 👉 ${url}`;
 return t;
}
function pageUrl() { return SITE_URL; }

async function copyText(t) {
 try { await navigator.clipboard.writeText(t); return true; } catch (e) {}
 try {
  const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = 0;
  document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); if (ok) return true;
 } catch (e) {}
 const m = $('#manual'); m.value = t; m.classList.remove('hidden'); m.select();
 return false;
}
function loadKakao() {
 return new Promise((ok, no) => {
  if (window.Kakao) return ok();
  const s = document.createElement('script');
  s.src = 'https://t1.kakaocdn.net/kakao_js_sdk/2.7.4/kakao.min.js'; s.crossOrigin = 'anonymous';
  s.onload = ok; s.onerror = no; document.head.appendChild(s);
 });
}
// 카카오 SDK는 페이지를 열 때 미리 불러 둡니다.
// 버튼을 누른 순간 바로 공유 창을 열어야 브라우저가 팝업을 막지 않기 때문입니다.
const kakaoReady = () => !!(window.Kakao && Kakao.isInitialized && Kakao.isInitialized());
if (KAKAO_JS_KEY) loadKakao().then(() => { if (!Kakao.isInitialized()) Kakao.init(KAKAO_JS_KEY); }).catch(e => console.warn('Kakao SDK load failed', e));
// 결과 한 줄을 카카오 카드의 '이름 | 결과' 칸으로 나눔
function splitLine(l) {
 for (const sep of [' → ', ': ', ' 🎲 ']) { const k = l.indexOf(sep); if (k > 0) return [l.slice(0, k), l.slice(k + sep.length)]; }
 const k = l.indexOf(' '); return k > 0 ? [l.slice(0, k), l.slice(k + 1)] : ['', l];
}
// 카톡에서 받은 사람이 한눈에 보도록 카드(feed) 모양으로 보냄:
// 색칠한 결과 그림(남색 배경, 통과 초록 / 꽝 빨강) + 제목(걸린 사람) + 벌칙 + '나도 해보기' 버튼
function sendKakao(t, url) {
 const r = LAST, pen = S.penalty.trim(), link = { mobileWebUrl: url, webUrl: url };
 const losers = r.losers.join(', ');
 const img = SHARE_IMG && SHARE_IMG.done && SHARE_IMG.done.url
  ? { imageUrl: SHARE_IMG.done.url, imageWidth: SHARE_IMG.done.w || 800, imageHeight: SHARE_IMG.done.h || 800 }
  : { imageUrl: SITE_URL + 'share.png', imageWidth: 800, imageHeight: 400 };
 Kakao.Share.sendDefault({
  objectType: 'feed',
  content: {
   title: losers ? `😱 ${losers} 당첨!` : `🎉 ${G.name} 결과`,
   description: [pen && `🔥 벌칙: ${pen}`, `${G.name} · ${P.length}명`].filter(Boolean).join(' · '),
   ...img, link
  },
  buttons: [{ title: '나도 해보기', link }]
 });
}
$('#bk').onclick = async () => {
 const t = shareText(), url = pageUrl();
 if (KAKAO_JS_KEY) {
  try {
   if (!kakaoReady()) { await loadKakao(); if (!Kakao.isInitialized()) Kakao.init(KAKAO_JS_KEY); }
   if (SHARE_IMG && !SHARE_IMG.done) { toast('결과 그림을 준비하고 있어요…', 1500); try { SHARE_IMG.done = await SHARE_IMG.job; } catch (e) { SHARE_IMG.done = {}; } }
   sendKakao(t, url);
   return;
  } catch (e) {
   console.warn('Kakao share failed', e);
   toast('카카오톡 공유 창이 막혔어요. 팝업 차단을 풀고 다시 눌러 주세요', 3500);
   return;
  }
 }
 if (navigator.share) {
  try { await navigator.share({ title: '복불복 게임 결과', text: t }); return; }
  catch (e) { if (e.name === 'AbortError') return; }
 }
 const ok = await copyText(t);
 toast(ok ? '결과를 복사했어요! 카카오톡 대화방에 붙여넣기 하세요 💛' : '아래 글을 길게 눌러 복사한 뒤 카톡에 붙여넣으세요', 3500);
};
$('#bc').onclick = async () => { if (await copyText(shareText())) toast('결과를 복사했어요!'); };
$('#again').onclick = () => { $('#modal').classList.add('hidden'); startGame(); };
$('#tohome').onclick = () => { $('#modal').classList.add('hidden'); show('home'); };

/* ---------- canvas helper ---------- */
function fitCanvas(cv, h) {
 const dpr = window.devicePixelRatio || 1, w = cv.clientWidth;
 cv.width = w * dpr; cv.height = h * dpr; cv.style.height = h + 'px';
 const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); return [c, w];
}
const isDark = () => getComputedStyle(document.body).color.match(/\d+/g).slice(0, 3).reduce((a, b) => a + +b, 0) > 384;

/* ---------- games ---------- */
const GAMESFN = {

 ladder(st, alive) {
  const n = P.length, R = S.ladderRes.slice(0, n).map((r, i) => r.trim() || `결과${i + 1}`), L = 11;
  const cols = `grid-template-columns:repeat(${n},minmax(0,1fr))`;
  st.innerHTML = `<p class="turn">이름을 눌러 사다리를 타세요!</p>
   <div class="lrow" style="${cols}">${P.map((p, i) => `<button data-i="${i}" style="background:${col(i)}">${esc(p)}</button>`).join('')}</div>
   <canvas id="lc"></canvas>
   <div class="lrow" style="${cols}">${R.map((r, i) => `<span id="lr${i}">${esc(r)}</span>`).join('')}</div>
   <div class="actions"><button class="btn teal" id="lall">🚀 한번에 모두 보기</button></div>`;
  const H = Math.round(Math.max(230, Math.min(320, innerHeight - 400)));
  const cv = $('#lc'), [c, w] = fitCanvas(cv, H), top = 6, bot = H - 6;
  const X = i => (i + .5) * w / n, Y = l => top + (l + 1) * (bot - top) / (L + 1);
  const rung = Array.from({ length: L }, () => Array(n - 1).fill(false));
  for (let l = 0; l < L; l++) for (let g = 0; g < n - 1; g++) if (!(g > 0 && rung[l][g - 1]) && Math.random() < .42) rung[l][g] = true;
  for (let tries = 0; tries < 30; tries++) {
   const g = [...Array(n - 1).keys()].find(g => !rung.some(r => r[g])); if (g === undefined) break;
   const l = rnd(0, L - 1); rung[l][g] = true; if (g > 0) rung[l][g - 1] = false; if (g < n - 2) rung[l][g + 1] = false;
  }
  let revealed = false; const paths = [], done = Array(n).fill(false), res = [];
  const trace = s => {
   let k = s; const pts = [[X(k), top]];
   for (let l = 0; l < L; l++) {
    pts.push([X(k), Y(l)]);
    if (k < n - 1 && rung[l][k]) k++; else if (k > 0 && rung[l][k - 1]) k--;
    pts.push([X(k), Y(l)]);
   }
   pts.push([X(k), bot]); return { pts, end: k };
  };
  const ink = isDark() ? '#f6efdc' : '#1b1b1b';
  function draw() {
   c.clearRect(0, 0, w, H); c.lineCap = 'round'; c.lineWidth = 4; c.strokeStyle = ink;
   for (let i = 0; i < n; i++) { c.beginPath(); c.moveTo(X(i), top); c.lineTo(X(i), bot); c.stroke(); }
   if (revealed) { for (let l = 0; l < L; l++) for (let g = 0; g < n - 1; g++) if (rung[l][g]) { c.beginPath(); c.moveTo(X(g), Y(l)); c.lineTo(X(g + 1), Y(l)); c.stroke(); } }
   else { c.fillStyle = isDark() ? 'rgba(43,40,35,.92)' : 'rgba(255,244,204,.95)'; c.fillRect(0, top + 20, w, bot - top - 40); c.fillStyle = ink; c.font = '900 20px "Black Han Sans",sans-serif'; c.textAlign = 'center'; c.fillText('❓ 사다리는 숨겨져 있어요 ❓', w / 2, H / 2 + 6); }
   for (const p of paths) {
    c.strokeStyle = p.color; c.lineWidth = 7; c.beginPath(); c.moveTo(...p.pts[0]);
    let left = p.len * Math.min(1, p.t);
    for (let i = 1; i < p.pts.length && left > 0; i++) {
     const [x0, y0] = p.pts[i - 1], [x1, y1] = p.pts[i], d = Math.hypot(x1 - x0, y1 - y0);
     if (d <= left) { c.lineTo(x1, y1); left -= d; } else { c.lineTo(x0 + (x1 - x0) * left / d, y0 + (y1 - y0) * left / d); left = 0; }
    }
    c.stroke();
   }
  }
  let animating = false;
  function loop(ts) {
   if (!alive()) return;
   let busy = false;
   for (const p of paths) if (p.t < 1) { p.t = Math.min(1, (ts - (p.t0 ??= ts)) / 1800); if (p.t >= 1) p.done(); else busy = true; }
   draw(); if (busy) requestAnimationFrame(loop); else animating = false;
  }
  function go(i) {
   if (done[i] || !alive()) return; done[i] = true; revealed = true;
   st.querySelector(`[data-i="${i}"]`).disabled = true;
   const { pts, end } = trace(i);
   let len = 0; for (let j = 1; j < pts.length; j++) len += Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]);
   paths.push({ pts, len, color: col(i), t: 0, done() {
    const sp = $('#lr' + end); sp.style.background = col(i); sp.style.color = '#fff'; sp.innerHTML = `${esc(R[end])}<em>${esc(P[i])}</em>`;
    beep(R[end].includes('꽝') ? 180 : 700, .15, 'triangle');
    res[i] = R[end];
    if (res.filter(x => x !== undefined).length === n) setTimeout(() => alive() && finish({
     losers: P.filter((_, j) => /꽝|벌칙|당첨/.test(res[j])),
     lines: P.map((p, j) => `${p} → ${res[j]}`) }), 700);
   } });
   beep(500, .08);
   if (!animating) { animating = true; requestAnimationFrame(loop); }
  }
  st.querySelectorAll('[data-i]').forEach(b => b.onclick = () => go(+b.dataset.i));
  $('#lall').onclick = () => { P.forEach((_, i) => go(i)); $('#lall').disabled = true; };
  draw();
 },

 roulette(st, alive) {
  const n = P.length, seg = Math.PI * 2 / n;
  st.innerHTML = `<div class="wheel"><div class="ptr"></div><canvas id="wc"></canvas></div><div class="actions"><button class="btn big" id="spin">🎡 돌리기!</button></div>`;
  const cv = $('#wc'), size = cv.clientWidth, [c] = fitCanvas(cv, size), r = size / 2 - 6, cx = size / 2;
  const ink = isDark() ? '#f6efdc' : '#1b1b1b';
  let rot = Math.random() * Math.PI * 2;
  function draw() {
   c.clearRect(0, 0, size, size);
   for (let i = 0; i < n; i++) {
    const a = rot - Math.PI / 2 + i * seg;
    c.beginPath(); c.moveTo(cx, cx); c.arc(cx, cx, r, a, a + seg); c.closePath();
    c.fillStyle = col(i); c.fill(); c.lineWidth = 3; c.strokeStyle = ink; c.stroke();
    c.save(); c.translate(cx, cx); c.rotate(a + seg / 2); c.textAlign = 'right'; c.fillStyle = '#fff';
    c.font = `900 ${Math.max(13, Math.min(22, 150 / n + 6))}px "Noto Sans KR",sans-serif`;
    c.fillText(P[i].slice(0, 6), r - 14, 7); c.restore();
   }
   c.beginPath(); c.arc(cx, cx, 22, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 4; c.strokeStyle = ink; c.stroke();
  }
  const idxAt = () => Math.floor((((-rot) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / seg) % n;
  draw();
  $('#spin').onclick = () => {
   $('#spin').disabled = true;
   const from = rot, to = rot + Math.PI * 2 * (6 + Math.random() * 3) + Math.random() * Math.PI * 2, dur = 5000;
   let t0, last = idxAt();
   const step = ts => {
    if (!alive()) return;
    t0 ??= ts; const t = Math.min(1, (ts - t0) / dur);
    rot = from + (to - from) * (1 - (1 - t) ** 4); draw();
    const k = idxAt(); if (k !== last) { last = k; beep(1200, .02, 'square', .06); }
    if (t < 1) requestAnimationFrame(step);
    else { const w = idxAt(); setTimeout(() => alive() && finish({ losers: [P[w]], lines: [`🎯 룰렛이 멈춘 곳: ${P[w]}`, `참가: ${P.join(', ')}`] }), 600); }
   };
   requestAnimationFrame(step);
  };
 },

 lots(st, alive) {
  const n = P.length, k = Math.min(S.k, n - 1), deck = shuffle(Array.from({ length: n }, (_, i) => i < k));
  let turn = 0; const got = [];
  st.innerHTML = `<p class="turn" id="lt"></p><div class="cards">${deck.map((_, i) => `<button class="lot" data-c="${i}">🎟️<small>${i + 1}</small></button>`).join('')}</div><p class="sub">꽝 ${k}개가 섞여 있어요</p>`;
  const upd = () => $('#lt').innerHTML = `<b style="color:${col(turn)}">${esc(P[turn])}</b> 님, 한 장 고르세요!`;
  upd();
  st.querySelectorAll('.lot').forEach(b => b.onclick = () => {
   if (b.classList.contains('open') || turn >= n || !alive()) return;
   const bad = deck[+b.dataset.c];
   b.classList.add('open'); if (bad) b.classList.add('bad');
   b.innerHTML = `${bad ? '💀' : '😊'}<small>${bad ? '꽝' : '통과'}</small><small>${esc(P[turn])}</small>`;
   bad ? boom() : beep(800, .12, 'triangle');
   got[turn] = bad; turn++;
   if (turn >= n) { $('#lt').textContent = '모두 뽑았어요!'; setTimeout(() => alive() && finish({ losers: P.filter((_, i) => got[i]), lines: P.map((p, i) => `${p} → ${got[i] ? '꽝 💀' : '통과'}`) }), 900); }
   else upd();
  });
 },

 bomb(st, alive) {
  const n = P.length; let h = rnd(0, n - 1), passes = 0, t0 = 0, on = false;
  const fuse = rnd(7000, 22000);
  st.innerHTML = `<p class="sub" id="bt">언제 터질지 아무도 몰라요. 받으면 바로 넘기세요!</p>
   <div class="stage" style="height:170px"><div class="big-e" id="bi">💣</div></div>
   <div class="holder" id="bh"></div>
   <div class="actions"><button class="btn big" id="bgo">🔥 불 붙이기</button></div>`;
  const upd = () => $('#bh').innerHTML = `<b style="color:${col(h)}">${esc(P[h])}</b>${on ? '님 손에 폭탄이!' : '님부터 시작'}`;
  upd();
  $('#bgo').onclick = () => {
   if (!on) {
    on = true; t0 = Date.now(); $('#bi').classList.add('shake'); $('#bgo').textContent = `넘기기 ➡`; upd();
    const iv = setInterval(() => {
     if (!alive()) return clearInterval(iv);
     beep(950, .03, 'square', .07);
     if (Date.now() - t0 >= fuse) {
      clearInterval(iv); $('#bgo').disabled = true; $('#bi').classList.remove('shake'); $('#bi').classList.add('pop'); $('#bi').textContent = '💥';
      $('#bt').textContent = '펑!!!'; boom();
      setTimeout(() => alive() && finish({ losers: [P[h]], lines: [`💥 ${(fuse / 1000).toFixed(1)}초 만에 폭발`, `폭탄을 들고 있던 사람: ${P[h]}`, `총 ${passes}번 넘김`] }), 1100);
     }
    }, 380);
    return;
   }
   h = (h + 1) % n; passes++; beep(500 + rnd(0, 300), .05, 'triangle'); upd();
   $('#bgo').textContent = `${P[(h + 1) % n]}에게 넘기기 ➡`;
  };
 },

 dice(st, alive) {
  const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const face = (el, v) => el.innerHTML = Array.from({ length: 9 }, (_, k) => `<i class="${PIPS[v].includes(k) ? 'on' : ''}"></i>`).join('');
  let cont = P.map((_, i) => i), idx = 0, round = 1, rolling = false; const sums = {}, first = {}, notes = [];
  st.innerHTML = `<p class="turn" id="dt"></p><div class="dlist">${P.map((p, i) => `<div class="drow" id="dr${i}"><span class="nm" style="color:${col(i)}">${esc(p)}</span><span class="die" id="da${i}"></span><span class="die" id="db${i}"></span><span class="sum" id="ds${i}">-</span></div>`).join('')}</div><div class="actions"><button class="btn big" id="droll"></button></div>`;
  P.forEach((_, i) => { face($('#da' + i), 1); face($('#db' + i), 1); });
  const upd = () => {
   const i = cont[idx];
   st.querySelectorAll('.drow').forEach((r, j) => { r.classList.toggle('cur', j === i); r.classList.toggle('out', !cont.includes(j)); });
   $('#dt').innerHTML = round > 1 ? `⚔️ 동점 재대결! <b>${esc(P[i])}</b> 차례` : `<b>${esc(P[i])}</b> 님 차례`;
   $('#droll').textContent = `🎲 ${P[i]} 굴리기`;
   $('#dr' + i).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  upd();
  $('#droll').onclick = () => {
   if (rolling) return; rolling = true; $('#droll').disabled = true;
   const i = cont[idx]; let c = 0;
   const iv = setInterval(() => {
    if (!alive()) return clearInterval(iv);
    face($('#da' + i), rnd(1, 6)); face($('#db' + i), rnd(1, 6)); beep(300 + rnd(0, 300), .03, 'square', .05);
    if (++c < 12) return;
    clearInterval(iv);
    const a = rnd(1, 6), b = rnd(1, 6); face($('#da' + i), a); face($('#db' + i), b);
    sums[i] = a + b; if (round === 1) first[i] = [a, b]; $('#ds' + i).textContent = a + b;
    rolling = false; $('#droll').disabled = false; idx++;
    if (idx < cont.length) return upd();
    const min = Math.min(...cont.map(j => sums[j])), low = cont.filter(j => sums[j] === min);
    if (low.length > 1) {
     notes.push(`동점(${min}) 재대결: ${low.map(j => P[j]).join(', ')}`);
     round++; cont = low; idx = 0; low.forEach(j => $('#ds' + j).textContent = '-'); toast('동점! 재대결 🔥'); upd();
    } else {
     $('#droll').disabled = true; const L = low[0];
     st.querySelectorAll('.drow').forEach(r => r.classList.remove('cur')); $('#dr' + L).classList.add('cur');
     $('#dt').innerHTML = `가장 낮은 숫자: <b>${esc(P[L])}</b>`; boom();
     setTimeout(() => alive() && finish({ losers: [P[L]], lines: [...P.map((p, j) => ({ p, f: first[j] })).sort((x, y) => (y.f[0] + y.f[1]) - (x.f[0] + x.f[1])).map(o => `${o.p} 🎲 ${o.f[0]}+${o.f[1]} = ${o.f[0] + o.f[1]}`), ...notes] }), 1000);
    }
   }, 70);
  };
 },

 updown(st, alive) {
  const n = P.length, bomb = rnd(1, 100); let lo = 1, hi = 100, turn = 0, over = false; const hist = [];
  st.innerHTML = `<div class="range" id="ur">1 ~ 100</div><p class="turn" id="ut"></p>
   <form class="uin" id="uf"><input id="un" class="txt" type="number" inputmode="numeric" aria-label="숫자"><button class="btn">확인</button></form>
   <ul class="hist" id="uh"></ul>`;
  const upd = () => { $('#ur').textContent = `${lo} ~ ${hi}`; $('#ut').innerHTML = `<b style="color:${col(turn)}">${esc(P[turn])}</b> 님, 숫자를 말하세요`; $('#un').min = lo; $('#un').max = hi; };
  upd();
  $('#uf').onsubmit = e => {
   e.preventDefault(); if (over || !alive()) return;
   const v = parseInt($('#un').value, 10);
   if (isNaN(v) || v < lo || v > hi) return toast(`${lo} ~ ${hi} 사이 숫자를 입력하세요`);
   $('#un').value = '';
   if (v === bomb) {
    over = true; $('#ur').textContent = `💥 ${bomb}`; boom(); hist.unshift(`${P[turn]} ${v} 💥`);
    $('#uh').innerHTML = hist.map(h => `<li>${esc(h)}</li>`).join('');
    return setTimeout(() => alive() && finish({ losers: [P[turn]], lines: [`💣 폭탄 숫자: ${bomb}`, ...hist.slice().reverse()] }), 1000);
   }
   const up = v < bomb; if (up) lo = v + 1; else hi = v - 1;
   hist.unshift(`${P[turn]} ${v} ${up ? 'UP ⬆' : 'DOWN ⬇'}`); beep(up ? 700 : 400, .1, 'triangle');
   $('#uh').innerHTML = hist.map(h => `<li>${esc(h)}</li>`).join('');
   turn = (turn + 1) % n; upd(); $('#un').focus();
  };
 },

 balloon(st, alive) {
  const n = P.length, limit = rnd(3, 3 + n * 4); let pumps = 0, turn = 0, mine = 0, over = false;
  st.innerHTML = `<p class="turn" id="bt"></p><div class="stage"><div class="big-e" id="bl" style="font-size:80px">🎈</div></div><p class="sub" id="bs"></p>
   <div class="actions"><button class="btn big" id="bp">💨 펌프!</button><button class="btn ghost big" id="bn">넘기기 ➡</button></div>`;
  const upd = () => {
   $('#bt').innerHTML = `<b style="color:${col(turn)}">${esc(P[turn])}</b> 님 차례`;
   $('#bs').textContent = `이번 차례 ${mine}/3번 · 지금까지 총 ${pumps}번`; $('#bn').disabled = mine < 1 || over;
  };
  const next = () => { if (over || !alive()) return; turn = (turn + 1) % n; mine = 0; upd(); };
  upd();
  $('#bp').onclick = () => {
   if (over || mine >= 3) return;
   pumps++; mine++; $('#bl').style.transform = `scale(${Math.min(1 + pumps * .1, 2.7)})`; beep(200 + pumps * 25, .12, 'triangle');
   if (pumps >= limit) {
    over = true; $('#bl').textContent = '💥'; $('#bp').disabled = true; boom(); upd();
    return setTimeout(() => alive() && finish({ losers: [P[turn]], lines: [`🎈 총 ${pumps}번 만에 펑!`, `마지막 바람을 넣은 사람: ${P[turn]}`] }), 1000);
   }
   upd(); if (mine >= 3) setTimeout(next, 400);
  };
  $('#bn').onclick = next;
 },

 race(st, alive) {
  const n = P.length, an = shuffle(['🐎', '🐢', '🐇', '🐕', '🐈', '🐖', '🐓', '🦆', '🐌', '🦔', '🐿️', '🐆']), pos = P.map(() => 0), done = [];
  st.innerHTML = `<p class="turn" id="rt">꼴찌가 벌칙! 누가 꼴찌일까?</p>
   <div class="track">${P.map((p, i) => `<div class="lane"><span class="ln" style="color:${col(i)}">${esc(p)}</span><div class="road"><span class="runner" id="ru${i}">${an[i]}</span><span class="rk" id="rk${i}"></span></div></div>`).join('')}</div>
   <div class="actions"><button class="btn big" id="rgo">🏁 출발!</button></div>`;
  $('#rgo').onclick = () => {
   $('#rgo').disabled = true; let cd = 3;
   const count = () => {
    if (!alive()) return;
    if (cd > 0) { $('#rt').innerHTML = `<b>${cd}</b>`; beep(440, .15, 'square'); cd--; return setTimeout(count, 700); }
    $('#rt').innerHTML = '<b>출발!</b>'; beep(880, .3, 'square');
    const iv = setInterval(() => {
     if (!alive()) return clearInterval(iv);
     P.forEach((_, i) => {
      if (done.includes(i)) return;
      pos[i] += Math.random() * 1.3 + .25 + (Math.random() < .03 ? 5 : 0);
      if (pos[i] >= 100) { pos[i] = 100; done.push(i); $('#rk' + i).textContent = done.length + '등'; beep(600 + done.length * 60, .08, 'triangle'); }
      $('#ru' + i).style.left = `calc((100% - 34px) * ${pos[i] / 100})`;
     });
     if (done.length === n) {
      clearInterval(iv); const last = done[n - 1];
      $('#rt').innerHTML = `꼴찌: <b>${esc(P[last])}</b>`;
      setTimeout(() => alive() && finish({ losers: [P[last]], lines: done.map((i, r) => `${['🥇', '🥈', '🥉'][r] || (r + 1) + '등'} ${P[i]} ${an[i]}`) }), 900);
     }
    }, 50);
   };
   count();
  };
 },

 scratch(st, alive) {
  const n = P.length, k = Math.min(S.k, n - 1), out = shuffle(Array.from({ length: n }, (_, i) => i < k)), seen = []; let cnt = 0;
  st.innerHTML = `<p class="turn">자기 카드를 문질러 긁어보세요! (꽝 ${k}개)</p>
   <div class="scg">${P.map((p, i) => `<div class="sc"><div class="scn" style="background:${col(i)}">${esc(p)}</div><div class="scb"><div class="scr ${out[i] ? 'bad' : ''}">${out[i] ? '꽝 💀' : '통과 😊'}</div><canvas data-i="${i}"></canvas></div></div>`).join('')}</div>
   <div class="actions"><button class="btn ghost" id="sall">🪄 모두 공개</button></div>`;
  const reveal = (i, cv) => {
   if (seen[i]) return; seen[i] = 1; cnt++; cv.style.opacity = 0; cv.style.pointerEvents = 'none';
   out[i] ? boom() : beep(900, .15, 'triangle');
   if (cnt === n) setTimeout(() => alive() && finish({ losers: P.filter((_, j) => out[j]), lines: P.map((p, j) => `${p} → ${out[j] ? '꽝 💀' : '통과'}`) }), 900);
  };
  st.querySelectorAll('canvas').forEach(cv => {
   const i = +cv.dataset.i, w = cv.clientWidth, h = cv.clientHeight; cv.width = w; cv.height = h;
   const c = cv.getContext('2d'), gr = c.createLinearGradient(0, 0, w, h);
   gr.addColorStop(0, '#d9d9e3'); gr.addColorStop(.5, '#a9a9bb'); gr.addColorStop(1, '#cfcfdc');
   c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = '#55556a'; c.font = '900 16px "Noto Sans KR",sans-serif'; c.textAlign = 'center'; c.fillText('여기를 긁어요', w / 2, h / 2 + 6);
   c.globalCompositeOperation = 'destination-out'; c.lineWidth = 34; c.lineCap = 'round';
   let down = false, last = null, moves = 0;
   const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * w / r.width, (e.clientY - r.top) * h / r.height]; };
   const check = () => { const d = c.getImageData(0, 0, w, h).data; let clear = 0, tot = 0; for (let j = 3; j < d.length; j += 64) { tot++; if (d[j] === 0) clear++; } if (clear / tot > .45) reveal(i, cv); };
   cv.addEventListener('pointerdown', e => { down = true; cv.setPointerCapture(e.pointerId); last = pt(e); c.beginPath(); c.arc(...last, 17, 0, 7); c.fill(); });
   cv.addEventListener('pointermove', e => { if (!down) return; const p = pt(e); c.beginPath(); c.moveTo(...last); c.lineTo(...p); c.stroke(); last = p; if (++moves % 8 === 0) check(); });
   cv.addEventListener('pointerup', () => { down = false; check(); });
  });
  $('#sall').onclick = () => st.querySelectorAll('canvas').forEach(cv => reveal(+cv.dataset.i, cv));
 },
};
}
