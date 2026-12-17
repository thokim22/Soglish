// 닥터 소 캐릭터 + 옷장
// 슬롯: bg 배경 / hair 머리 / hcol 머리색 / skin 피부톤 / top 상의 / bot 하의 / head 쓰기 / eye 눈 / hand 손
// rank: 열리는 등급 (0=견습, 1=3급, 2=2급, 3=1급, 4=명탐정, 5=전설)

const LINE = "#3B2B24";

const WARDROBE = {
  hair: [
    { id: "long", name: "긴 생머리", rank: 0 },
    { id: "bob", name: "단발", rank: 0 },
    { id: "pony", name: "포니테일", rank: 0 },
    { id: "twin", name: "양갈래", rank: 1 },
    { id: "half", name: "반묶음", rank: 2 },
    { id: "bun", name: "똥머리", rank: 3 }
  ],
  hcol: [
    { id: "black", name: "검정", rank: 0, c: "#2E2220" },
    { id: "brown", name: "갈색", rank: 0, c: "#4A3028" },
    { id: "light", name: "밝은 갈색", rank: 0, c: "#7A5236" },
    { id: "ash", name: "애쉬", rank: 0, c: "#5B5560" }
  ],
  skin: [
    { id: "s1", name: "밝은 톤", rank: 0, c: "#FFE4CF" },
    { id: "s2", name: "중간 톤", rank: 0, c: "#F2C9A4" },
    { id: "s3", name: "진한 톤", rank: 0, c: "#D9A277" }
  ],
  top: [
    { id: "tee-w", name: "흰 티셔츠", rank: 0, c: "#FFFFFF", long: true, edge: "#E3DCDE" },
    { id: "tee-p", name: "분홍 티셔츠", rank: 0, c: "#FFA8BE", long: true },
    { id: "tee-s", name: "하늘 티셔츠", rank: 0, c: "#8FC9F0", long: true },
    { id: "hood", name: "초록 후드", rank: 1, c: "#8CC05A", long: true, hood: true },
    { id: "crop", name: "크롭 재킷", rank: 2, c: "#E7677F" },
    { id: "coat", name: "탐정 코트", rank: 3, c: "#C09062", long: true, coat: true },
    { id: "stage", name: "무대 의상", rank: 4, c: "#5B4B8A", stud: "#E8B93B" },
    { id: "gold", name: "황금 무대 의상", rank: 5, c: "#E8B93B", stud: "#FFF4C9" }
  ],
  bot: [
    { id: "jean", name: "청바지", rank: 0, c: "#6B7FA8", kind: "pants" },
    { id: "wide", name: "와이드 팬츠", rank: 0, c: "#4C5670", kind: "wide" },
    { id: "skirt", name: "치마", rank: 1, c: "#E07A9B", kind: "skirt" },
    { id: "legg", name: "레깅스", rank: 2, c: "#3B3340", kind: "legg" },
    { id: "train", name: "트레이닝 팬츠", rank: 2, c: "#9AA6B8", kind: "wide" },
    { id: "stageb", name: "무대 쇼츠", rank: 4, c: "#5B4B8A", kind: "skirt" }
  ],
  head: [
    { id: "none", name: "없음", rank: 0 },
    { id: "cap-r", name: "빨간 모자", rank: 1 },
    { id: "cap-b", name: "파란 모자", rank: 1 },
    { id: "phone", name: "헤드폰", rank: 2 },
    { id: "detective", name: "탐정 모자", rank: 3 },
    { id: "crown", name: "왕관", rank: 5 }
  ],
  eye: [
    { id: "none", name: "없음", rank: 0 },
    { id: "glasses", name: "안경", rank: 1 },
    { id: "sun-b", name: "검정 선글라스", rank: 2 },
    { id: "sun-h", name: "하트 선글라스", rank: 2 },
    { id: "sun-s", name: "별 선글라스", rank: 2 }
  ],
  hand: [
    { id: "none", name: "없음", rank: 0 },
    { id: "glass", name: "돋보기", rank: 1 },
    { id: "mic", name: "마이크", rank: 2 },
    { id: "note", name: "수첩", rank: 3 },
    { id: "badge", name: "금배지", rank: 4 },
    { id: "light", name: "응원봉", rank: 4 }
  ],
  bg: [
    { id: "none", name: "없음", rank: 0 },
    { id: "cloud", name: "구름", rank: 0 },
    { id: "forest", name: "숲속", rank: 0 },
    { id: "mint", name: "민트", rank: 1 },
    { id: "night", name: "밤하늘", rank: 2 },
    { id: "stage", name: "무대", rank: 4 },
    { id: "sparkle", name: "반짝이", rank: 5 }
  ]
};

const SLOTS = [
  { key: "hair", label: "머리" }, { key: "hcol", label: "머리색" }, { key: "skin", label: "피부" },
  { key: "top", label: "상의" }, { key: "bot", label: "하의" },
  { key: "head", label: "쓰기" }, { key: "eye", label: "눈" }, { key: "hand", label: "손" },
  { key: "bg", label: "배경" }
];

const DEFAULT_LOOK = { hair: "long", hcol: "black", skin: "s1", top: "tee-p", bot: "jean", head: "none", eye: "none", hand: "none", bg: "cloud" };

function itemOf(slot, id) {
  const list = WARDROBE[slot] || [];
  return list.find(x => x.id === id) || list[0];
}
function dark(hex, k) {
  const n = parseInt(hex.slice(1), 16), f = k || 0.84;
  return "#" + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.round(v * f).toString(16).padStart(2, "0")).join("");
}

// ───── 배경 ─────
function bgSvg(id) {
  if (id === "cloud") return `<rect width="200" height="300" rx="18" fill="#FBEAF0"/><ellipse cx="48" cy="46" rx="34" ry="19" fill="#fff"/><ellipse cx="158" cy="34" rx="25" ry="14" fill="#fff"/>`;
  if (id === "forest") return `<rect width="200" height="300" rx="18" fill="#FAEEDA"/><circle cx="34" cy="48" r="25" fill="#F1D8AE"/><circle cx="170" cy="36" r="17" fill="#F1D8AE"/>`;
  if (id === "mint") return `<rect width="200" height="300" rx="18" fill="#E1F5EE"/><circle cx="164" cy="44" r="21" fill="#C4EADC"/>`;
  if (id === "night") return `<rect width="200" height="300" rx="18" fill="#26215C"/><g fill="#CECBF6"><circle cx="38" cy="40" r="3"/><circle cx="72" cy="24" r="2"/><circle cx="152" cy="34" r="3.5"/><circle cx="178" cy="62" r="2"/><circle cx="22" cy="78" r="2"/></g>`;
  if (id === "stage") return `<rect width="200" height="300" rx="18" fill="#2A2140"/><path d="M34 0l26 110h-52z" fill="#4C3E78" opacity=".75"/><path d="M166 0l26 110h-52z" fill="#4C3E78" opacity=".75"/><ellipse cx="100" cy="262" rx="78" ry="18" fill="#3C3160"/>`;
  if (id === "sparkle") return `<rect width="200" height="300" rx="18" fill="#2C2550"/><g fill="#FFD95E"><path d="M32 42l4 10 10 4-10 4-4 10-4-10-10-4 10-4z"/><path d="M162 30l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path d="M174 98l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path d="M24 120l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z"/></g>`;
  return "";
}

// ───── 머리 ─────
function hairBack(style, c) {
  if (style === "long" || style === "half")
    return `<path d="M70 54c0-20 12-32 30-32s30 12 30 32v86c0 13-11 17-30 17s-30-4-30-17z" fill="${c}"/>`;
  if (style === "pony" || style === "twin" || style === "bun" || style === "bob")
    return `<path d="M70 54c0-20 12-32 30-32s30 12 30 32v38c0 10-11 13-30 13s-30-3-30-13z" fill="${c}"/>`;
  return "";
}
function hairExtra(style, c) {
  const d = dark(c, 0.9);
  if (style === "pony") return `<path d="M128 44c17 7 25 24 21 47-3 19-11 33-19 41l-13-9c7-8 13-21 15-35 2-15-1-26-9-32z" fill="${d}"/><ellipse cx="128" cy="46" rx="9" ry="7" fill="${c}"/>`;
  if (style === "twin") return `<path d="M68 52c-15 8-20 25-15 45 3 14 8 24 14 30l12-9c-5-6-9-15-11-26-3-14 0-24 7-30z" fill="${d}"/><path d="M132 52c15 8 20 25 15 45-3 14-8 24-14 30l-12-9c5-6 9-15 11-26 3-14 0-24-7-30z" fill="${d}"/><ellipse cx="70" cy="52" rx="8" ry="6.5" fill="${c}"/><ellipse cx="130" cy="52" rx="8" ry="6.5" fill="${c}"/>`;
  if (style === "bun") return `<circle cx="100" cy="18" r="15" fill="${d}"/><circle cx="100" cy="18" r="9" fill="${c}" opacity=".5"/>`;
  if (style === "half") return `<path d="M100 20c-6 0-10 4-10 9h20c0-5-4-9-10-9z" fill="${d}"/><circle cx="100" cy="24" r="7" fill="${d}"/>`;
  return "";
}
function hairTop(c) {
  // 앞머리 없음 — 가르마 탄 윗머리
  return `<path d="M72 50c0-20 12-31 28-31s28 11 28 31c-5-10-12-16-20-15-10 2-15 9-19 12-6 4-12 3-17 3z" fill="${c}"/>
<path d="M71 48c-3 10-3 21-1 30l-6-2c-2-11-1-21 3-30z" fill="${c}"/>
<path d="M129 48c3 10 3 21 1 30l6-2c2-11 1-21-3-30z" fill="${c}"/>`;
}

// ───── 하의 ─────
function botSvg(b, skin) {
  const c = b.c, d = dark(c);
  if (b.kind === "wide") return `<path d="M86 142h28l9 106h-21l-2-62-2 62H77z" fill="${c}"/><path d="M100 146v60" stroke="${d}" stroke-width="2"/>`;
  if (b.kind === "pants") return `<path d="M86 142h28l4 106h-16l-2-58-2 58H82z" fill="${c}"/><path d="M100 146v58" stroke="${d}" stroke-width="2"/>`;
  if (b.kind === "legg") return `<path d="M86 142h28l1 106h-13l-2-56-2 56H85z" fill="${c}"/>`;
  if (b.kind === "skirt") return `<path d="M84 142h32l12 42H72z" fill="${c}"/><rect x="88" y="182" width="9" height="66" rx="4.5" fill="${skin}"/><rect x="103" y="182" width="9" height="66" rx="4.5" fill="${skin}"/>`;
  return "";
}

// ───── 쓰기 / 눈 / 손 ─────
function headSvg(id, hc) {
  if (id === "cap-r" || id === "cap-b") {
    const c = id === "cap-r" ? "#E05A50" : "#4C8FD6";
    return `<g><path d="M73 32c0-16 12-25 27-25s27 9 27 25z" fill="${c}"/><rect x="124" y="26" width="28" height="9" rx="4.5" fill="${c}" opacity=".9"/><rect x="71" y="29" width="58" height="7" rx="3.5" fill="${c}"/></g>`;
  }
  if (id === "phone") return `<g><path d="M72 46c0-20 12-32 28-32s28 12 28 32" stroke="#E7677F" stroke-width="7" fill="none" stroke-linecap="round"/><rect x="62" y="42" width="15" height="24" rx="7" fill="#E7677F"/><rect x="123" y="42" width="15" height="24" rx="7" fill="#E7677F"/></g>`;
  if (id === "detective") return `<g><ellipse cx="100" cy="34" rx="46" ry="10" fill="#8A6A4A"/><path d="M74 34c0-18 11-28 26-28s26 10 26 28z" fill="#A6815C"/><path d="M74 32h52v5H74z" fill="#7A5C3F"/></g>`;
  if (id === "crown") return `<g fill="#E8B93B"><path d="M76 30l5-26 11 13 13-18 13 18 11-13 5 26z" fill="#E8B93B"/><rect x="76" y="30" width="48" height="7" rx="3"/></g><circle cx="100" cy="10" r="3.4" fill="#E24B4A"/>`;
  return "";
}
function eyeSvg(id) {
  if (id === "glasses") return `<g fill="none" stroke="${LINE}" stroke-width="2.6"><circle cx="89" cy="56" r="10"/><circle cx="111" cy="56" r="10"/><path d="M99 56h2"/></g>`;
  if (id === "sun-b" || id === "sun-s") {
    const c = id === "sun-b" ? "#2B2B2B" : "#7F77DD";
    const st = id === "sun-s" ? `<path d="M89 56l1.6 4 4 .3-3.2 2.4 1 4-3.4-2.2-3.4 2.2 1-4-3.2-2.4 4-.3z" fill="#FFD95E"/>` : "";
    return `<g><rect x="76" y="48" width="23" height="16" rx="7" fill="${c}"/><rect x="101" y="48" width="23" height="16" rx="7" fill="${c}"/><path d="M99 54h2" stroke="${c}" stroke-width="4"/>${st}</g>`;
  }
  if (id === "sun-h") return `<g fill="#E24B4A"><path d="M80 50c5-6 14-3 9 5-2 4-7 7-9 8-2-1-7-4-9-8-5-8 4-11 9-5z"/><path d="M120 50c5-6 14-3 9 5-2 4-7 7-9 8-2-1-7-4-9-8-5-8 4-11 9-5z"/></g><path d="M92 54h16" stroke="#E24B4A" stroke-width="2.6"/>`;
  return "";
}
function handSvg(id) {
  if (id === "glass") return `<g><circle cx="142" cy="178" r="13" fill="#CFE9F7" stroke="#8A6A4A" stroke-width="3.5"/><rect x="149" y="188" width="7" height="20" rx="3.5" fill="#8A6A4A" transform="rotate(-38 152 198)"/></g>`;
  if (id === "mic") return `<g><rect x="134" y="152" width="11" height="26" rx="5.5" fill="#55505C"/><circle cx="139.5" cy="148" r="10" fill="#B9B3C2"/><circle cx="139.5" cy="148" r="6" fill="#8D8699"/></g>`;
  if (id === "note") return `<g><rect x="128" y="156" width="26" height="33" rx="4" fill="#fff" stroke="${LINE}" stroke-width="2.6"/><path d="M134 165h14M134 172h14M134 179h9" stroke="#9A8F88" stroke-width="2.6"/></g>`;
  if (id === "badge") return `<g><circle cx="140" cy="170" r="14" fill="#E8B93B" stroke="#B08A1E" stroke-width="2.6"/><path d="M140 161l2.6 6 6.4.5-5 4 1.8 6.3-5.8-3.6-5.8 3.6 1.8-6.3-5-4 6.4-.5z" fill="#fff"/></g>`;
  if (id === "light") return `<g><rect x="135" y="156" width="9" height="30" rx="4.5" fill="#55505C"/><path d="M139.5 128l7 14-7 14-7-14z" fill="#FF9BC2"/><circle cx="139.5" cy="142" r="7" fill="#FFD1E4"/></g>`;
  return "";
}

// ───── 전체 그리기 ─────
function drawChar(look, w) {
  const o = Object.assign({}, DEFAULT_LOOK, look || {});
  const hc = itemOf("hcol", o.hcol).c, sk = itemOf("skin", o.skin).c;
  const top = itemOf("top", o.top), bot = itemOf("bot", o.bot), hair = itemOf("hair", o.hair);
  const sleeve = dark(top.c);
  const torsoH = top.long ? 60 : 46;
  const midriff = top.long ? "" : `<rect x="88" y="130" width="24" height="16" rx="6" fill="${sk}"/>`;
  const hood = top.hood ? `<path d="M80 88c0-9 9-15 20-15s20 6 20 15z" fill="${dark(top.c, 0.92)}"/>` : "";
  const coat = top.coat ? `<path d="M100 88v${torsoH - 4}M86 90l-3 ${torsoH - 8}M114 90l3 ${torsoH - 8}" stroke="rgba(0,0,0,.16)" stroke-width="2.4" fill="none"/>` : "";
  const stud = top.stud ? `<g fill="${top.stud}"><circle cx="90" cy="100" r="2.6"/><circle cx="110" cy="100" r="2.6"/><circle cx="100" cy="112" r="2.6"/><circle cx="90" cy="124" r="2.6"/><circle cx="110" cy="124" r="2.6"/></g>` : "";
  const edge = top.edge ? `<rect x="78" y="86" width="44" height="${torsoH}" rx="11" fill="none" stroke="${top.edge}" stroke-width="2"/>` : "";
  return `<svg viewBox="0 0 200 300" width="${w || 200}" role="img" aria-label="닥터 소 캐릭터">
${bgSvg(o.bg)}
${hairBack(hair.id, hc)}
${botSvg(bot, sk)}
<rect x="74" y="246" width="29" height="13" rx="6.5" fill="#fff" stroke="#D8C7CE" stroke-width="2"/>
<rect x="100" y="246" width="29" height="13" rx="6.5" fill="#fff" stroke="#D8C7CE" stroke-width="2"/>
<rect x="74" y="252" width="29" height="7" rx="3.5" fill="#E7677F"/>
<rect x="100" y="252" width="29" height="7" rx="3.5" fill="#E7677F"/>
<rect x="92" y="72" width="16" height="18" fill="${sk}"/>
<rect x="78" y="86" width="44" height="${torsoH}" rx="11" fill="${top.c}"/>
${edge}${hood}${coat}${stud}${midriff}
<rect x="66" y="90" width="11" height="56" rx="5.5" fill="${sleeve}"/>
<rect x="123" y="90" width="11" height="56" rx="5.5" fill="${sleeve}"/>
<circle cx="71.5" cy="150" r="7" fill="${sk}"/>
<circle cx="128.5" cy="150" r="7" fill="${sk}"/>
<ellipse cx="100" cy="54" rx="27" ry="29" fill="${sk}"/>
${hairTop(hc)}
${hairExtra(hair.id, hc)}
<path d="M83 45q6-4 11 0M106 45q6-4 11 0" stroke="${LINE}" stroke-width="2" fill="none" stroke-linecap="round"/>
<ellipse cx="89" cy="56" rx="4" ry="5.4" fill="${LINE}"/>
<ellipse cx="111" cy="56" rx="4" ry="5.4" fill="${LINE}"/>
<circle cx="90.6" cy="54" r="1.5" fill="#fff"/>
<circle cx="112.6" cy="54" r="1.5" fill="#fff"/>
<path d="M96 68q4 3.5 8 0" stroke="${LINE}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
<ellipse cx="79" cy="63" rx="4.6" ry="3" fill="#FFB3C9" opacity=".45"/>
<ellipse cx="121" cy="63" rx="4.6" ry="3" fill="#FFB3C9" opacity=".45"/>
${eyeSvg(o.eye)}
${headSvg(o.head, hc)}
${handSvg(o.hand)}
</svg>`;
}

// ───── 마스코트: 예전 그림 캐릭터는 앱 곳곳에서 인사·칭찬·힌트를 맡는다 ─────
function mascotLook() {
  try {
    const k = /[?&#]all\b/.test(location.search + location.hash) ? "drso-preview" : "drso-v1";
    const d = JSON.parse(localStorage.getItem(k) || "{}");
    return d.outfit || {};
  } catch (e) { return {}; }
}
function mascot(w, look) { return drawChar(Object.assign({}, look || mascotLook(), { bg: "none" }), w); }
// 말풍선과 함께: <div class="say">마스코트 + 말</div>
function mascotSay(text, w) {
  return `<div class="say"><div class="say-m">${mascot(w || 64)}</div><div class="say-b">${text}</div></div>`;
}
const SAY_CSS = `.say{display:flex;align-items:flex-end;gap:6px;margin-top:10px}
.say-m{flex:0 0 auto;line-height:0}
.say-b{position:relative;background:#fff;border:2px solid #ffd0e0;border-radius:18px;padding:10px 13px;font-family:Jua,"Noto Sans KR",sans-serif;font-size:16px;line-height:1.5;color:#3b2b33;margin-bottom:18px;text-align:left}
.say-b:before{content:"";position:absolute;left:-9px;bottom:14px;border:8px solid transparent;border-right-color:#ffd0e0;border-left:0}
.say-b:after{content:"";position:absolute;left:-6px;bottom:15px;border:7px solid transparent;border-right-color:#fff;border-left:0}`;
(function () { try { const st = document.createElement("style"); st.textContent = SAY_CSS; document.head.appendChild(st); } catch (e) {} })();
