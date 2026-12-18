// 닥터 소 공통 코어
// 기존 앱(소글리쉬·퀴즈퀴즈)의 저장소는 읽기만 하고 절대 쓰지 않는다.

const KID = "김소담";            // 상장에 찍히는 이름 — 바꾸려면 여기만 고치면 돼요
const PREVIEW = /[?&#]all\b/.test(location.search + location.hash);   // ?all → 아빠 미리보기
const KEY = PREVIEW ? "drso-preview" : "drso-v1";
const EN_KEY = "kidEnglish.v1";      // 소글리쉬
const QZ_KEY = "quizquiz-v1";        // 퀴즈퀴즈
const SD_KEY = "sseudam-v1";         // 쓰담
const SD_NEED = 5;                   // 평일 매일
const QZ_TOTAL = 20;                 // 퀴즈퀴즈 전체 사건 수 (사건을 추가하면 이 숫자도 올려요)
const EN_STEPS = ["v", "w", "s", "r", "m"];
const EN_FIRST = "2026-12-14";      // 소글리쉬 1주차 Day 1

const RANKS = [
  { n: "견습 탐정", need: 0 },
  { n: "3급 탐정", need: 2 },
  { n: "2급 탐정", need: 4 },
  { n: "1급 탐정", need: 6 },
  { n: "명탐정", need: 8 },
  { n: "전설의 명탐정", need: 10 }
];

const COUPONS = [
  { id: "sleep30", t: "잠 30분 늦게 자기", e: "🌙" },
  { id: "morning", t: "아침에 10분 더 자기", e: "⏰" },
  { id: "menu", t: "저녁 메뉴 정하기", e: "🍽️" },
  { id: "screen", t: "유튜브 30분 더 보기", e: "📺" },
  { id: "noerrand", t: "심부름 거부권 1회", e: "🙅" },
  { id: "noNag", t: "잔소리 면제권 1회", e: "🤐" },
  { id: "homework", t: "숙제 하루 미루기", e: "📚" },
  { id: "outing", t: "아빠랑 단둘이 외출", e: "☕" },
  { id: "movie", t: "영화 고르고 같이 보기", e: "🎬" },
  { id: "snack", t: "야식 같이 먹기", e: "🍜" },
  { id: "bed", t: "아빠 침대에서 자기", e: "🛏️" },
  { id: "game", t: "원하는 게임 깔기", e: "🎮" },
  { id: "cinema", t: "영화관에서 팝콘 먹으며 영화 보기", e: "🍿" },
  { id: "noAngry", t: "시험 잘못 봐도 화내지 않기", e: "💯" }
];

const pad = n => String(n).padStart(2, "0");
const keyOf = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const todayKey = () => keyOf(new Date());
const monthKey = () => { const d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1); };

function mondayOf(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const g = x.getDay();                 // 0=일
  x.setDate(x.getDate() - (g === 0 ? 6 : g - 1));
  return x;
}
function weekDays(monday) {
  const out = [];
  for (let i = 0; i < 5; i++) { const d = new Date(monday); d.setDate(d.getDate() + i); out.push(keyOf(d)); }
  return out;
}

// ───── 다른 앱 읽기 (읽기 전용) ─────
function readJSON(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }

function enDone(dateKey) {
  const st = readJSON(EN_KEY), r = (st.done || {})[dateKey];
  if (!r) return false;
  // 소글리쉬 첫 수업(12/14)에는 복습 단계가 없다
  return (dateKey === EN_FIRST ? EN_STEPS.slice(1) : EN_STEPS).every(s => r[s]);
}
function enDoneToday() { return enDone(todayKey()); }

function qzDone(dateKey) {
  const S2 = readJSON(QZ_KEY), sv = S2.solved || {};
  return Object.keys(sv).some(i => sv[i] && sv[i].date === dateKey);
}
function qzExhausted() {
  const S2 = readJSON(QZ_KEY);
  return Object.keys(S2.solved || {}).length >= QZ_TOTAL;
}
function qzMarks(monday) { return weekDays(monday).map(d => qzDone(d) || qzExhausted()); }

function qzStats() {
  const S = readJSON(QZ_KEY), solved = S.solved || {};
  const ids = Object.keys(solved);
  return {
    total: ids.length,
    clean: ids.filter(i => solved[i] && solved[i].clean).length,
    today: ids.filter(i => solved[i] && solved[i].date === todayKey()).length
  };
}

function sdMarks(monday) {
  const St = readJSON(SD_KEY), es = St.entries || [];
  const got = {}; es.forEach(e => { got[e.d] = true; });
  return weekDays(monday).map(d => !!got[d]);
}
function sdWeek(monday) { return sdMarks(monday).filter(Boolean).length; }
function sdKinds(monday) {
  const St = readJSON(SD_KEY), es = St.entries || [], span = weekDays(monday);
  const sat = new Date(monday); sat.setDate(sat.getDate() + 5); span.push(keyOf(sat));
  return es.filter(e => span.includes(e.d)).map(e => e.d.slice(5) + " " + e.k + (e.s ? " " + e.s + "초" : ""));
}
function sdAvgSec(monday) {
  const St = readJSON(SD_KEY), es = St.entries || [], span = weekDays(monday);
  const sat = new Date(monday); sat.setDate(sat.getDate() + 5); span.push(keyOf(sat));
  const v = es.filter(e => span.includes(e.d) && e.s).map(e => e.s);
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null;
}
function sdDoneToday() { const St = readJSON(SD_KEY); return (St.entries || []).some(e => e.d === todayKey()); }

// ───── 닥터 소 상태 ─────
let S = null;
function load() {
  S = readJSON(KEY);
  S.weeks = S.weeks || [];          // 완주한 주의 월요일 키 목록
  S.coupons = S.coupons || [];      // {id, date}
  S.certs = S.certs || [];          // {no, date, rank, outfit}
  S.outfit = S.outfit || {};      // 비어 있으면 char.js의 기본 모습
  S.made = S.made || false;       // "너를 만들어 봐"를 끝냈는지
  S.look = S.look || null;          // 사진 캐릭터 꾸미기 {pose, hat, eye, hand, bg, word, pet} — 없으면 포즈 고르기부터
  S.lucky = S.lucky || null;        // {month, day, hit, paid}
  S.pass = S.pass || [];            // 쉬어가기를 쓴 날짜 (주 1회)
  S.sent = S.sent || {};            // 주간 성적표를 아빠한테 보낸 날 {월요일키: 보낸 날}
  if (!S.start) S.start = todayKey();
  return S;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

// 이번 주 진행 (월~금)
function passed(dateKey) { return (S.pass || []).includes(dateKey); }
// 첫 주 특례: 12/17(목)에 시작했으니 그 주는 목·금만 하면 완주(쿠폰). 그 앞 날짜는 한 걸로 친다
const FIRST_DAY = "2026-12-17";
const grace = dateKey => dateKey < FIRST_DAY;
function sdDone(dateKey) {
  const St = readJSON(SD_KEY);
  return (St.entries || []).some(e => e.d === dateKey);
}
function dayDone(dateKey) {
  if (passed(dateKey) || grace(dateKey)) return true;
  return enDone(dateKey) && sdDone(dateKey) && (qzDone(dateKey) || qzExhausted());
}
function thisWeek() {
  const mon = mondayOf(new Date()), days = weekDays(mon);
  const marks = days.map(enDone), sdm = sdMarks(mon), qzm = qzMarks(mon);
  const all = days.map((d, i) => passed(d) || grace(d) || (marks[i] && sdm[i] && qzm[i]));
  return {
    monday: keyOf(mon), days, marks, sdm, qzm, all,
    sd: sdm.filter(Boolean).length, qz: qzm.filter(Boolean).length,
    count: marks.filter(Boolean).length,
    passUsed: days.some(passed),
    done: all.every(Boolean)
  };
}
// 지난 주 포함 완주 판정
function weekFull(monday) {
  const days = weekDays(monday), sdm = sdMarks(monday), qzm = qzMarks(monday);
  return days.every((d, i) => passed(d) || grace(d) || (enDone(d) && sdm[i] && qzm[i]));
}

// 지난 주들까지 포함해 완주 주차를 모은다
function syncWeeks() {
  const start = new Date(S.start.replace(/-/g, "/"));
  let d = mondayOf(start), end = mondayOf(new Date()), added = 0;
  while (d <= end) {
    const mk = keyOf(d);
    if (!S.weeks.includes(mk) && weekFull(d)) { S.weeks.push(mk); added++; }
    d = new Date(d); d.setDate(d.getDate() + 7);
  }
  if (added) { S.weeks.sort(); save(); }
  return added;
}

const weeksDone = () => S.weeks.length;
function rankIdx() { let i = 0; for (let k = 0; k < RANKS.length; k++) if (weeksDone() >= RANKS[k].need) i = k; return i; }
// 아빠 미리보기(?all)에서는 꾸미기를 전부 열어 보여 준다 (등급·기록은 그대로)
function unlockIdx() { return PREVIEW ? RANKS.length - 1 : rankIdx(); }
function rankName() { return RANKS[rankIdx()].n; }
function nextRank() {
  const i = rankIdx();
  if (i >= RANKS.length - 1) return null;
  return { name: RANKS[i + 1].n, left: RANKS[i + 1].need - weeksDone() };
}

function canPass() {
  const w = thisWeek();
  return !w.passUsed && !dayDone(todayKey()) && [1,2,3,4,5].includes(new Date().getDay());
}
function usePass() { if (canPass()) { S.pass.push(todayKey()); save(); return true; } return false; }

const couponsOwed = () => Math.max(0, weeksDone() - S.coupons.length);
const certsOwed = () => Math.max(0, Math.floor(weeksDone() / 4) - S.certs.length);
const weeksToCert = () => 4 - (weeksDone() % 4);

function drawCoupon(exclude) {
  const pool = COUPONS.filter(c => c.id !== exclude);
  return pool[Math.floor(Math.random() * pool.length)];
}
function keepCoupon(c) { S.coupons.push({ id: c.id, date: todayKey() }); save(); }

// ───── 상장: 상 이름과 문구는 등급·회차마다 다르다 ─────
const CERT_PHOTOS = ["p69", "p41", "p83", "sodam", "p63", "p22"];   // certphotos/ 안 소담이 사진
const CERT_AWARDS = {
  "견습 탐정": [["씩씩하게 첫발 뗀 탐정상", "처음 시작한 공부를 네 주 동안 한 번도 놓지 않고 해냈기에"]],
  "3급 탐정": [["차곡차곡 쌓아 가는 탐정상", "네 주 동안 영어, 글쓰기, 퀴즈를 매일 조금씩 쌓아 올렸기에"]],
  "2급 탐정": [["세상에서 제일 꾸준한 탐정상", "네 주 동안 소글리쉬, 쓰담, 퀴즈퀴즈를 하루도 빠짐없이 해내며 누구보다 꾸준한 탐정임을 보여 주었기에"]],
  "1급 탐정": [["흔들림 없는 1급 탐정상", "바쁜 날에도 흔들리지 않고 매일의 공부를 끝까지 해냈기에"]],
  "명탐정": [["포기를 모르는 명탐정상", "어려운 사건 앞에서도 포기하지 않고 끝까지 단서를 찾아냈기에"]],
  "전설의 명탐정": [
    ["전설이 된 꾸준왕 명탐정상", "오랫동안 매일의 공부를 지켜 내어 닥터 소의 전설이 되었기에"],
    ["매일 자라는 전설의 탐정상", "하루하루 쌓은 노력으로 어제보다 한 뼘 더 자랐기에"],
    ["생각 근육 최강 명탐정상", "읽고, 쓰고, 생각하는 힘을 날마다 단단하게 키웠기에"],
    ["단서를 놓치지 않는 명탐정상", "작은 단서 하나도 놓치지 않는 꼼꼼함을 보여 주었기에"]
  ]
};
function certAward(rank, no) {
  const list = CERT_AWARDS[rank] || CERT_AWARDS["2급 탐정"];
  const a = list[(Math.max(1, no) - 1) % list.length];
  return { title: a[0], why: a[1] };
}
function issueCert() {
  const no = S.certs.length + 1, rank = rankName(), aw = certAward(rank, no);
  const c = { no, date: todayKey(), rank, outfit: Object.assign({}, S.outfit),
    look: S.look ? Object.assign({}, S.look) : null, title: aw.title, why: aw.why,
    photo: CERT_PHOTOS[(no - 1) % CERT_PHOTOS.length] };
  S.certs.push(c); save();
  return c;
}

// ───── 깜짝 당첨: 매달 평일 하루를 몰래 뽑아둔다 ─────
function luckyCheck() {
  const m = monthKey();
  if (!S.lucky || S.lucky.month !== m) {
    const now = new Date(), last = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const cand = [];
    for (let i = 1; i <= last; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), i), g = d.getDay();
      if (g !== 0 && g !== 6 && d >= new Date(now.getFullYear(), now.getMonth(), now.getDate())) cand.push(keyOf(d));
    }
    const day = cand.length ? cand[Math.floor(Math.random() * cand.length)] : null;
    S.lucky = { month: m, day, hit: false, paid: false };
    save();
  }
  if (S.lucky.day === todayKey() && !S.lucky.hit && enDoneToday()) { S.lucky.hit = true; save(); return true; }
  return false;
}
function luckyPending() { return S.lucky && S.lucky.hit && !S.lucky.paid; }
function luckyPay() { if (S.lucky) { S.lucky.paid = true; save(); } }

// ───── 부하 신호: 너무 오래 걸리거나 자꾸 막히면 알려준다 ─────
function loadSignal() {
  const St = readJSON(SD_KEY), es = St.entries || [];
  const recent = es.slice(-5).filter(e => e.s);
  const a = recent.length ? Math.round(recent.reduce((x, e) => x + e.s, 0) / recent.length) : 0;
  const tries = recent.reduce((x, e) => x + (e.n || 0), 0);
  const w = thisWeek(), miss = w.all.filter((v, i) => !v && w.days[i] < todayKey()).length;
  if (a > 420) return "쓰담에 평균 " + Math.floor(a / 60) + "분 넘게 걸려요. 분량을 줄이는 게 좋겠어요.";
  if (tries >= 8) return "쓰담에서 다시 쓰기가 잦아요(" + tries + "회). 미션이 어려울 수 있어요.";
  if (miss >= 2) return "이번 주에 " + miss + "일을 놓쳤어요. 세 개 다 매일은 버거울 수 있어요.";
  return null;
}

// ───── 아빠에게 보낼 주간 성적표 (카톡으로 보내는 글) ─────
const WKN = ["일", "월", "화", "수", "목", "금", "토"];
const mdOf = k => +k.slice(5, 7) + "/" + +k.slice(8, 10);
function enWeekAvg(days) {
  const st = readJSON(EN_KEY), v = [];
  days.forEach(d => { const r = (st.done || {})[d]; if (!r || !r.sc) return;
    const a = Object.values(r.sc).filter(x => typeof x === "number"); if (a.length) v.push(a.reduce((x, y) => x + y, 0) / a.length); });
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null;
}
function weekCoupons(monday) {
  const end = keyOf(new Date(new Date(monday.replace(/-/g, "/")).getTime() + 6 * 864e5));
  return S.coupons.filter(c => c.date >= monday && c.date <= end).map(c => { const x = COUPONS.find(k => k.id === c.id); return x ? x.t : c.id; });
}
function report() {
  const w = thisWeek(), q = qzStats(), en = readJSON(EN_KEY), nx = nextRank();
  const L = [];
  L.push("[닥터 소] 소담이 이번 주 (" + mdOf(w.days[0]) + "~" + mdOf(w.days[4]) + ")");
  const real = w.days.filter(d => !grace(d)), got = real.filter(d => w.all[w.days.indexOf(d)]).length;
  L.push(w.done ? "이번 주 완주! 🎉" : "완주한 날 " + got + " / " + real.length + "일");
  L.push("");
  L.push("요일: 소글리쉬 · 쓰담 · 퀴즈퀴즈");
  const o = b => b ? "O" : "·";
  w.days.forEach((d, i) => {
    let t;
    if (grace(d)) t = "시작 전";
    else if (passed(d)) t = "쉬어가기";
    else if (d > todayKey()) t = "아직";
    else t = o(w.marks[i]) + " " + o(w.sdm[i]) + " " + o(w.qzm[i]) + (w.all[i] ? "  완료" : "");
    L.push(WKN[new Date(d.replace(/-/g, "/")).getDay()] + " " + mdOf(d) + "  " + t);
  });
  L.push("");
  const ea = enWeekAvg(w.days);
  L.push("· 소글리쉬 " + w.count + "일" + (ea != null ? ", 평균 " + ea + "점" : ""));
  const avg = sdAvgSec(w.monday);
  L.push("· 쓰담 " + w.sd + "일" + (avg ? ", 평균 " + Math.floor(avg / 60) + "분 " + (avg % 60) + "초" : ""));
  L.push("· 퀴즈퀴즈 " + w.qz + "일, 누적 사건 " + q.total + "건 (힌트 없이 " + q.clean + "건)");
  if (w.passUsed) L.push("· 쉬어가기 1번 썼어요");
  L.push("");
  L.push("· 등급: " + rankName() + " (완주 " + weeksDone() + "주)" + (nx ? ", " + nx.name + "까지 " + nx.left + "주" : ""));
  const wc = weekCoupons(w.monday);
  L.push("· 쿠폰: " + (wc.length ? "이번 주 " + wc.join(", ") + " / " : "") + "모은 쿠폰 " + S.coupons.length + "장");
  L.push("· 상장 " + S.certs.length + "장" + (certsOwed() ? " (새 상장 받을 차례!)" : ", 다음 상장까지 " + weeksToCert() + "주"));
  const weak = Object.values(en.weak || {}).sort((a, b) => (b.n || 0) - (a.n || 0)).slice(0, 5).map(x => x.en).filter(Boolean);
  if (weak.length) L.push("· 영어에서 자주 틀린 것: " + weak.join(", "));
  const sig = loadSignal();
  if (sig) { L.push(""); L.push("⚠ " + sig); }
  return L.join("\n");
}
// 성적표 보내기 카드: 금요일에 세 개를 다 끝냈거나 주말이면 보인다
function sendTime() { const g = new Date().getDay(); return PREVIEW || g === 6 || g === 0 || (g === 5 && dayDone(todayKey())); }
function sentThisWeek() { return S.sent[thisWeek().monday] || null; }
async function sendReport() {
  const t = report(), mark = () => { S.sent[thisWeek().monday] = todayKey(); save(); };
  try { if (navigator.share) { await navigator.share({ text: t }); mark(); return "shared"; } }
  catch (e) { if (e && e.name === "AbortError") return "cancel"; }
  try { await navigator.clipboard.writeText(t); mark(); return "copied"; } catch (e) { return "fail"; }
}
