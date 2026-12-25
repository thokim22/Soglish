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
const EN_STEPS = ["v", "w", "c", "s", "r", "m"];
const EN_C_FROM = "2026-12-28";      // 소글리쉬 철자 채우기(c)는 이 날 수업부터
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
  return EN_STEPS.filter(s => !(s === "v" && dateKey === EN_FIRST) && !(s === "c" && dateKey < EN_C_FROM)).every(s => r[s]);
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
// ── 선생님 평가용 재료 ──
// 쓰담 글감 되살리기 (sseudam.html과 같은 목록·같은 규칙 — 12/18 전 기록에는 글감이 저장돼 있지 않아서)
const SD_STARTS = [
  "교실 문을 열었는데, 아무도 없었다.", "가방을 열어 보니 내 것이 아니었다.",
  "그날 아침, 우리 집 베란다에 모르는 고양이가 앉아 있었다.", "엘리베이터가 7층에서 멈춰 섰다.",
  "책상 서랍에서 낡은 편지 한 장이 나왔다.", "학교 가는 길에 똑같은 간판을 두 번 봤다.",
  "할머니가 '이건 비밀이야' 하고 상자를 주셨다.", "우산을 폈는데 안에서 쪽지가 떨어졌다."
];
const SD_VAGUE = [["좋다", "오늘은 날씨가 좋다."], ["많다", "운동장에 사람이 많다."], ["크다", "우리 학교 운동장은 크다."], ["예쁘다", "언니 머리핀이 예쁘다."], ["힘들다", "체육 시간이 힘들다."]];
const SD_JOINS = [["비가 왔다.", "그래서 운동장에 못 나갔다."], ["동생이 울었다.", "그래서 내가 사탕을 줬다."], ["늦잠을 잤다.", "그래서 아침을 못 먹었다."], ["친구가 이사를 간다.", "그래서 어제 같이 사진을 찍었다."]];
const SD_TITLE = { photo: "목격자 진술", noemo: "금지어 지뢰밭", cont: "다음 화는 내가", split: "문장 싹둑", word: "단어 바꿔치기", join: "문장 합체", fix: "한 문장 키우기" };
function sdHash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
function sdTopic(e, all) {
  if (e.q) return e.q;
  if (e.k === "cont") return SD_STARTS[sdHash(e.d) % SD_STARTS.length];
  if (e.k === "word") { const v = SD_VAGUE[sdHash(e.d) % SD_VAGUE.length]; return '"' + v[0] + '" 안 쓰고 바꾸기: ' + v[1]; }
  if (e.k === "join") return SD_JOINS[sdHash(e.d) % SD_JOINS.length].join(" ");
  if (e.k === "split") {
    const before = all.slice(0, all.indexOf(e)).reverse();
    for (const x of before) { const ss = (x.t || "").split(/[.!?\n]+/).map(s => s.trim()).filter(s => s.length > 1).sort((a, b) => b.length - a.length); if (ss[0] && ss[0].length > 18) return ss[0]; }
    return "오늘 학교에서 친구랑 놀다가 넘어졌는데 무릎이 까져서 보건실에 갔는데 선생님이 약을 발라주셔서 괜찮아졌다.";
  }
  if (e.k === "fix") { const b = all.find(x => x.d === e.b && x.k !== "fix"); return b ? "키운 글(" + mdOf(b.d) + "): " + b.t : "지난 글 하나 고르기"; }
  if (e.k === "noemo") return "사진(" + (e.p || "?") + "), 감정 낱말 금지";
  if (e.k === "photo") return "사진(" + (e.p || "?") + "), 색깔·소리·움직임 넣기";
  return "";
}
const EN_NAME = { v: "복습", w: "단어", c: "철자", s: "말하기", r: "읽기", m: "문장 만들기" };
const QZ_ROOM = ["읽기 단서", "머리 퍼즐", "추리", "마지막 추리"];
const AFTER = "12/18";               // 고른 답·힌트 단계·글감 기록을 쌓기 시작한 날
const cut = (s, n) => { s = String(s == null ? "" : s).replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n) + "…" : s; };
const dayLabel = d => WKN[new Date(d.replace(/-/g, "/")).getDay()] + " " + mdOf(d);

function enSection(w) {
  const st = readJSON(EN_KEY), log = st.log || [], L = [];
  let any = false, withA = false;
  w.days.forEach(d => {
    const es = log.filter(e => e.d === d);
    if (!es.length) return;
    any = true;
    const last = {};                 // 단계별로 마지막 기록
    es.forEach(e => { last[e.st] = e; });
    const ids = EN_STEPS.filter(s => last[s]);
    const l = es.find(e => e.l != null);
    L.push(dayLabel(d) + (l ? " (Day " + l.l + ")" : "") + "  " + ids.map(s => EN_NAME[s] + " " + (last[s].sc == null ? "-" : last[s].sc)).join(" · "));
    ids.forEach(s => {
      const e = last[s], a = e.a || [];
      if (a.length) withA = true;
      if (s === "w") { if (e.x && e.x.length) L.push("  - 단어 모른다고 한 것: " + e.x.join(", ")); return; }
      if (a.length) {
        a.forEach(o => {
          if (o.r) { L.push("    ↳ 끝에 다시 물었을 때 \"" + cut(o.q, 30) + "\": " + (o.ok ? "맞힘" : "또 틀림(고른 답 \"" + cut(o.a, 30) + "\")")); return; }
          if (s === "c") { L.push("  - 철자 \"" + o.q + "\"(" + cut(o.k || "", 14) + ") → 고른 글자 \"" + o.a + "\" / 정답 \"" + o.c + "\""); return; }
          if (s === "s") L.push("  - 말하기 \"" + cut(o.q, 50) + "\" → 들린 말 \"" + cut(o.a, 45) + "\"" + (o.sc != null ? " (" + o.sc + "점)" : ""));
          else if (s === "m") L.push("  - 문장 \"" + cut(o.q, 40) + "\" → " + (o.a === "(힌트 들음)" ? "힌트 먼저 들음" : o.a === "(힌트 봄)" ? "힌트(누가→했다 안내) 먼저 봄" : "처음 놓은 순서 \"" + cut(o.a, 70) + "\"") + " / 정답 \"" + cut(o.c, 70) + "\"");
          else L.push("  - " + EN_NAME[s] + " \"" + cut(o.q, 60) + "\" → 고른 답 \"" + cut(o.a, 50) + "\" / 정답 \"" + cut(o.c, 50) + "\"");
        });
        if (s === "s" && e.x && e.x.length) L.push("    빨간 단어: " + e.x.slice(0, 12).join(", ") + (e.x.length > 12 ? " 외 " + (e.x.length - 12) + "개" : ""));
      } else if (e.x && e.x.length) {
        const lab = { c: "철자 틀린 단어", v: "복습에서 틀린 것", s: "말하기 빨간 단어", r: "읽기 틀린 문제", m: "문장 만들기 틀린 것" }[s];
        L.push("  - " + lab + ": " + e.x.map(x => cut(x, 60)).join(" / "));
      }
    });
  });
  const prac = log.filter(e => e.d == null && e.at >= w.days[0] && e.at <= w.days[4] && ((e.a && e.a.length) || (e.x && e.x.length)));
  prac.forEach(e => {
    L.push(dayLabel(e.at) + " 자유 복습 " + (e.sc == null ? "" : e.sc + "점"));
    if (e.a && e.a.length) { withA = true; e.a.forEach(o => L.push("  - \"" + cut(o.q, 50) + "\" → 고른 답 \"" + cut(o.a, 40) + "\" / 정답 \"" + cut(o.c, 40) + "\"")); }
    else L.push("  - 틀린 것: " + e.x.map(x => cut(x, 50)).join(" / "));
  });
  if (!any && !prac.length) L.push("이번 주 기록 없음");
  else if (!withA) L.push("※ 틀린 문제에서 고른 답은 " + AFTER + "부터 쌓여요. 이 주는 틀린 항목만 있어요.");
  return L;
}
function qzCase(id) { const C = (typeof window !== "undefined" && window.CASES) || null; return C ? C.find(c => c.id === id) : null; }
function qzSection(w) {
  const Q = readJSON(QZ_KEY), sv = Q.solved || {}, log = Q.log || [], L = [];
  const ids = Object.keys(sv).map(Number).filter(i => sv[i] && w.days.includes(sv[i].date)).sort((a, b) => sv[a].date < sv[b].date ? -1 : sv[a].date > sv[b].date ? 1 : a - b);
  let withLog = false;
  ids.forEach(id => {
    const c = qzCase(id), rec = sv[id], lg = log.filter(x => x.id === id).pop();
    L.push(dayLabel(rec.date) + " 사건 " + id + (c ? " 「" + c.title + "」" : "") + (c && c.boss ? " (보스)" : "") + " · " + (rec.clean ? "힌트 없이 해결" : "힌트 쓰고 해결"));
    if (lg && lg.rm && lg.rm.length) {
      withLog = true;
      lg.rm.forEach(r => {
        const room = c && c.rooms[r.i], kind = QZ_ROOM[r.i] || "방", f = r.v || ["choice", "order", "sort"].includes(r.k) ? r.f : null;   // 12/25 전 기록은 다른 방에서 앱 안내 문구가 찍혀 있어서 뺌
        const q = room ? (room.q || room.lead || "") : "";
        let line = "  - " + kind + " 「" + (r.t || (room && room.title) || "") + "」";
        if (!r.w && !r.h) { L.push(line + ": 한 번에 맞힘"); return; }
        line += ": " + (r.w ? r.w + "번 틀림" : "안 틀림") + (r.h ? ", 힌트 " + r.h + "단계" + (r.ah ? "(3번 틀려서 자동으로 열림)" : "") : "") + (r.ex ? ", 해설 봄" : "");
        L.push(line);
        if (r.w && (q || f)) L.push("    " + [q ? "질문: " + cut(q, 60) : "", f ? "처음 답: \"" + cut(f, 90) + "\"" : ""].filter(Boolean).join(" / "));
      });
    } else if (c) {
      L.push("  방: " + c.rooms.map((r, i) => (QZ_ROOM[i] || "방") + "(" + cut(r.title, 18) + ")").join(" · "));
    }
  });
  (Q.revlog || []).filter(x => w.days.includes(x.d)).forEach(x => { const c = qzCase(x.id); L.push(dayLabel(x.d) + " 복수전: 사건 " + x.id + " " + (QZ_ROOM[x.i] || "방") + " 「" + x.t + "」 비슷한 문제 → " + (x.w ? x.w + "번 틀리고 " : "한 번에 ") + "성공" + (x.tip ? " (요령 보고)" : "")); });
  if ((Q.tips || []).length) L.push("요령 수첩 " + Q.tips.length + "개" + ((Q.tips || []).filter(t => w.days.includes(t.d)).length ? " (이번 주 새로: " + Q.tips.filter(t => w.days.includes(t.d)).map(t => cut(t.t, 24)).join(" / ") + ")" : ""));
  if (!ids.length) L.push("이번 주 해결한 사건 없음");
  else if (!withLog) L.push("※ 방별 틀린 답·힌트 단계는 " + AFTER + "부터 쌓여요. 이 주는 사건·방 종류·힌트를 썼는지만 있어요.");
  return L;
}
function sdSection(w) {
  const St = readJSON(SD_KEY), all = St.entries || [], L = [];
  const span = w.days.slice(); const sat = new Date(w.monday.replace(/-/g, "/")); sat.setDate(sat.getDate() + 5); span.push(keyOf(sat));
  const es = all.filter(e => span.includes(e.d));
  let withE = false;
  es.forEach(e => {
    const sec = e.s ? Math.floor(e.s / 60) + "분 " + (e.s % 60) + "초" : "";
    L.push(dayLabel(e.d) + " " + (SD_TITLE[e.k] || e.k) + (sec ? " · " + sec : "") + (e.n ? " · 다시 쓰기 " + e.n + "번" : " · 한 번에 통과"));
    const tp = sdTopic(e, all);
    if (tp) L.push("  글감: " + tp);
    if (e.e) { withE = true; if (e.e.length) L.push("  막힌 곳: " + e.e.join(" / ")); }
    if (e.fx && e.fx.length) L.push("  고쳐 쓴 낱말: " + e.fx.map(f => f.w + "→" + f.c + (f.self ? "(스스로)" : "(답 보고)")).join(", "));
    L.push("  쓴 글: " + (e.t || "(빈 글)"));
  });
  const fq = (St.fixes || []).filter(f => f.q && span.includes(f.q.d));
  if (fq.length) L.push("지난주 고친 낱말 다시: " + fq.map(f => f.c + " " + (f.q.ok ? "맞힘" : "틀림")).join(", "));
  if (!es.length) L.push("이번 주 쓴 글 없음");
  else if (!withE && es.some(e => e.n)) L.push("※ 다시 쓰기 때 어디서 막혔는지는 " + AFTER + "부터 쌓여요.");
  return L;
}
// 성적표를 덩어리로: 머리말 · 소글리쉬 · 쓰담 · 퀴즈퀴즈 (쓰담이 퀴즈퀴즈보다 먼저)
function reportBlocks() {
  const w = thisWeek(), q = qzStats(), en = readJSON(EN_KEY), nx = nextRank();
  const H = [];
  const real = w.days.filter(d => !grace(d)), got = real.filter(d => w.all[w.days.indexOf(d)]).length;
  H.push(w.done ? "이번 주 완주! 🎉" : "완주한 날 " + got + " / " + real.length + "일");
  H.push("요일: 소글리쉬 · 쓰담 · 퀴즈퀴즈");
  const o = b => b ? "O" : "·";
  w.days.forEach((d, i) => {
    let t;
    if (grace(d)) t = "시작 전";
    else if (passed(d)) t = "쉬어가기";
    else if (d > todayKey()) t = "아직";
    else t = o(w.marks[i]) + " " + o(w.sdm[i]) + " " + o(w.qzm[i]) + (w.all[i] ? "  완료" : "");
    H.push(dayLabel(d) + "  " + t);
  });
  const ea = enWeekAvg(w.days), avg = sdAvgSec(w.monday);
  H.push("소글리쉬 " + w.count + "일" + (ea != null ? "(평균 " + ea + "점)" : "") + " · 쓰담 " + w.sd + "일" + (avg ? "(평균 " + Math.floor(avg / 60) + "분)" : "") + " · 퀴즈퀴즈 " + w.qz + "일(누적 " + q.total + "건)");
  const wc = weekCoupons(w.monday);
  H.push(rankName() + (nx ? "(" + nx.name + "까지 " + nx.left + "주)" : "") + " · 쿠폰 " + (wc.length ? "이번 주 " + wc.join(", ") : "모은 것 " + S.coupons.length + "장") + " · 상장 " + S.certs.length + "장" + (w.passUsed ? " · 쉬어가기 1번" : ""));
  const sig = loadSignal();
  if (sig) H.push("⚠ " + sig);
  const E = ["━━ 소글리쉬 ━━", ...enSection(w)];
  const weak = Object.values(en.weak || {}).sort((a, b) => (b.n || 0) - (a.n || 0)).slice(0, 5).map(x => x.en).filter(Boolean);
  if (weak.length) E.push("자주 틀리는 것(누적): " + weak.join(", "));
  return { title: "[닥터 소] 소담이 이번 주 (" + mdOf(w.days[0]) + "~" + mdOf(w.days[4]) + ")", blocks: [H, E, ["━━ 쓰담 ━━", ...sdSection(w)], ["━━ 퀴즈퀴즈 ━━", ...qzSection(w)]] };
}
function report() { const r = reportBlocks(); return [r.title, ...r.blocks.map(b => b.join("\n"))].join("\n\n").replace(/\n\n(?=이번 주 완주|완주한 날)/, "\n"); }
// 카톡 한 통에 다 안 들어가면 나눠 보낸다 (12/25 성적표가 3,500자 넘어가며 잘림)
const PART_MAX = 3600;   // 12/25 성적표는 5천 자쯤에서 잘렸다
function reportParts() {
  const r = reportBlocks(), segs = [];
  // 끊어도 되는 자리(제목·날짜 줄)에서만 자른다: 들여쓴 줄은 앞줄과 한 덩어리
  r.blocks.forEach((b, bi) => {
    if (bi) segs.push({ lines: [""], head: null });
    b.forEach((l, i) => {
      if (i === 0 || !/^\s/.test(l) || !segs.length) segs.push({ lines: [l], head: bi ? b[0] : null });
      else segs[segs.length - 1].lines.push(l);
    });
  });
  const size = a => a.reduce((n, l) => n + l.length + 1, 0), parts = [];
  let cur = [];
  segs.forEach(sg => {
    if (cur.length && size(cur) + size(sg.lines) > PART_MAX) {
      parts.push(cur);
      cur = sg.head && sg.lines[0] !== sg.head && sg.lines[0] !== "" ? [sg.head.replace(/ ━━$/, " (이어서) ━━")] : [];
    }
    if (!cur.length && sg.lines[0] === "") return;
    cur = cur.concat(sg.lines);
  });
  if (cur.length) parts.push(cur);
  const n = parts.length;
  return parts.map((p, i) => [r.title + (n > 1 ? " " + (i + 1) + "/" + n : ""), ...p].join("\n"));
}
// 성적표 보내기 카드: 금요일에 세 개를 다 끝냈거나 주말이면 보인다
// 이미 보낸 주라면 금요일에도 '다시 보내기'가 늘 보인다
function sendTime() { const g = new Date().getDay(); return PREVIEW || g === 6 || g === 0 || (g === 5 && (dayDone(todayKey()) || !!sentThisWeek())); }
function sentThisWeek() { return S.sent[thisWeek().monday] || null; }
let sendNext = 0;                      // 나눠 보낼 때 다음에 보낼 조각 (0부터)
function sendParts() { return reportParts(); }
async function sendReport() {
  const ps = sendParts(); if (sendNext >= ps.length) sendNext = 0;
  const t = ps[sendNext], done = () => { sendNext++; if (sendNext >= ps.length) { sendNext = 0; S.sent[thisWeek().monday] = todayKey(); save(); return true; } return false; };
  try { if (navigator.share) { await navigator.share({ text: t }); return done() ? "shared" : "part"; } }
  catch (e) { if (e && e.name === "AbortError") return "cancel"; }
  try { await navigator.clipboard.writeText(t); return done() ? "copied" : "partcopied"; } catch (e) { return "fail"; }
}

// ───── 소담이용 '이번 주 이야기' (금요일 세 개 끝내면 + 주말) ─────
function storyTime() { const g = new Date().getDay(); return PREVIEW || g === 6 || g === 0 || (g === 5 && dayDone(todayKey())); }
const EN_KID = { v: "복습", w: "단어 카드", c: "철자", r: "영어 읽기", m: "문장 만들기" };
function stepAvg(days, id) {
  const st = readJSON(EN_KEY), v = days.map(d => ((st.done || {})[d] || {}).sc || {}).map(sc => sc[id]).filter(x => typeof x === "number");
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null;
}
function enAvgNoSay(days) { const v = ["v", "w", "c", "r", "m"].map(id => stepAvg(days, id)).filter(x => x != null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; }
function qzClean(days) {          // 퀴즈퀴즈: 한 번에 맞힌 방 비율
  const Q = readJSON(QZ_KEY), rs = (Q.log || []).filter(l => days.includes(l.d)).flatMap(l => l.rm || []);
  return rs.length ? Math.round(rs.filter(r => !r.w).length / rs.length * 100) : null;
}
function cmpWord(a, b) { if (a == null || b == null) return ""; const d = a - b; return d >= 5 ? "올랐어" : d <= -5 ? "조금 내려갔어" : "비슷해"; }
function story() {
  const mon = mondayOf(new Date()), days = weekDays(mon), lm = new Date(mon); lm.setDate(lm.getDate() - 7);
  const last = weekDays(lm), w = thisWeek(), en = readJSON(EN_KEY), log = en.log || [];
  const real = days.filter(d => !grace(d) && d <= todayKey()), got = real.filter(d => w.all[days.indexOf(d)]).length;
  const out = { praise: "", scores: [], hard: [], mission: [], sd: "" };
  // 가장 많이 오른 단계로 칭찬
  let best = null;
  ["m", "r", "c", "v", "w"].forEach(id => { const a = stepAvg(days, id), b = stepAvg(last, id); if (a != null && b != null && a - b >= 10 && (!best || a - b > best.d)) best = { id, a, b, d: a - b }; });
  const done = got === real.length && real.length ? (real.length >= 5 ? "이번 주도 5일 다 해냈어." : "이번 주 " + real.length + "일 다 해냈어.") : "이번 주 " + got + "일 해냈어.";
  const jb = t => { const c = t.charCodeAt(t.length - 1) - 0xAC00; return t + (c >= 0 && c < 11172 && c % 28 ? "은" : "는"); };
  out.praise = done + (best ? " " + jb(EN_KID[best.id]) + " " + best.b + "점에서 " + best.a + "점, 진짜 많이 올랐어!" : "");
  // 점수와 지난주 비교
  const ea = enAvgNoSay(days), eb = enAvgNoSay(last);
  out.scores.push({ n: "소글리쉬", v: ea != null ? ea + "점" : "-", c: eb != null ? "지난주 " + eb + "점, " + cmpWord(ea, eb) : "지난주 기록은 없어" });
  const qa = qzClean(days), qb = qzClean(last);
  out.scores.push({ n: "퀴즈퀴즈", v: qa != null ? "한 번에 맞힌 방 " + qa + "%" : w.qz + "일", c: qb != null ? "지난주 " + qb + "%, " + cmpWord(qa, qb) : "다음 주부터 비교할 수 있어" });
  const sa = sdAvgSec(keyOf(mon)), sb = sdAvgSec(keyOf(lm));
  out.scores.push({ n: "쓰담", v: w.sd + "일" + (sa ? ", 평균 " + Math.max(1, Math.round(sa / 60)) + "분" : ""), c: sb ? "지난주 평균 " + Math.max(1, Math.round(sb / 60)) + "분" + (sa && sa > sb * 1.2 ? ", 더 길게 썼어" : "") : "" });
  out.scores.push({ n: "말하기", v: "점수 대신", c: "폰이 잘 알아듣게 크게 또박또박 해 보자" });
  // 어려웠던 것: 이번 주 제일 낮은 단계 + 자주 틀린 단어
  const low = ["r", "m", "c", "v"].map(id => ({ id, a: stepAvg(days, id) })).filter(x => x.a != null).sort((x, y) => x.a - y.a)[0];
  const wl = {}; log.filter(e => days.includes(e.d) && (e.st === "v" || e.st === "c")).forEach(e => (e.a || []).filter(o => !o.r).forEach(o => { const k = e.st === "v" ? o.c : (o.q || "").replace(/_+/, o.c); wl[k] = (wl[k] || 0) + 1; }));
  const words = Object.entries(wl).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]);
  if (low && low.a < 80) {
    if (low.id === "r") { const qw = new Set(); log.filter(e => days.includes(e.d) && e.st === "r").forEach(e => (e.a || []).forEach(o => { const m = (o.q || "").match(/^(Where|What|Why|Who|When|How)/); if (m) qw.add(({ Where: "어디서", What: "무엇을", Why: "왜", Who: "누가", When: "언제", How: "어떻게" })[m[1]]); }));
      out.hard.push("글 읽고 " + ([...qw].slice(0, 2).map(x => "‘" + x + "’").join("·") || "질문") + " 묻는 문제"); out.mission.push("문제를 끝까지 읽고, 글에서 답을 손가락으로 짚은 다음 고르기"); }
    else if (low.id === "m") { out.hard.push("영어 문장 순서 (‘했다’를 맨 뒤에 두는 버릇)"); out.mission.push("누가 → 했다 → 무엇을, 순서 기억하기"); }
    else if (low.id === "c") { out.hard.push("철자 채우기"); out.mission.push("철자 채우기에서 틀린 단어 소리 내어 한 번 더 읽기"); }
    else { out.hard.push("지난 단어 다시 떠올리기"); out.mission.push("단어 카드 볼 때 예문까지 소리 내어 읽기"); }
  }
  if (words.length) { out.hard.push(words.join("·") + " 같은 단어"); out.mission.push("철자 채우기에서 " + words[0] + " 맞히기"); }
  if (!out.hard.length) out.hard.push("크게 어려운 건 없었어. 지금처럼만!");
  // 쓰담 한마디: 이번 주 제일 오래 공들인 글
  const es = (readJSON(SD_KEY).entries || []).filter(e => days.includes(e.d) || e.d === keyOf(new Date(mon.getTime() + 5 * 864e5)));
  const top = es.slice().sort((a, b) => (b.t || "").length - (a.t || "").length)[0];
  if (top) out.sd = dayLabel(top.d).split(" ")[0] + "요일에 쓴 ‘" + (SD_TITLE[top.k] || "글") + "’, 네 이야기가 생생하게 들어 있어서 좋았어.";
  out.mission = out.mission.slice(0, 2); out.hard = out.hard.slice(0, 2);
  return out;
}
