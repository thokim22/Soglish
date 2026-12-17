// 닥터 소 — 사진 캐릭터 꾸미기 (사진 위에 얹는 방식)
// 소담이 사진 4포즈 위에 모자·안경·손 소품·배경·글자·애완동물을 얹는다.
// 소품과 동물은 모두 여기서 새로 그린 그림이다.

const POSES = {
  v:     { name: "브이",     rank: 0, w: 527, h: 720, top: [.471, .026], el: [.269, .397], er: [.543, .380], hand: [.793, .767] },
  chin:  { name: "턱 괴기",  rank: 0, w: 469, h: 720, top: [.496, .025], el: [.405, .331], er: [.679, .371], hand: [.816, .575] },
  bowl:  { name: "그릇 들기", rank: 1, w: 553, h: 720, top: [.328, .011], el: [.281, .275], er: [.463, .253], hand: [.724, .628] },
  front: { name: "정면",     rank: 2, w: 490, h: 720, top: [.507, .025], el: [.192, .299], er: [.414, .323], hand: [.624, .760] }
};
const POSE_IMG = id => "poses/pose-" + id + ".webp";

const LOOK_ITEMS = {
  pose: Object.keys(POSES).map(id => ({ id, name: POSES[id].name, rank: POSES[id].rank })),
  hat: [
    { id: "none", name: "없음", rank: 0 },
    { id: "cap", name: "캡", rank: 0 },
    { id: "detective", name: "탐정 모자", rank: 1 },
    { id: "crown", name: "왕관", rank: 4 }
  ],
  eye: [
    { id: "none", name: "없음", rank: 0 },
    { id: "glasses", name: "동그란 안경", rank: 0 },
    { id: "sun", name: "선글라스", rank: 2 },
    { id: "heart", name: "하트 선글라스", rank: 3 }
  ],
  hand: [
    { id: "none", name: "없음", rank: 0 },
    { id: "magnify", name: "돋보기", rank: 0 },
    { id: "mic", name: "마이크", rank: 3 }
  ],
  bg: [
    { id: "pastel", name: "파스텔", rank: 0 },
    { id: "star", name: "별", rank: 1 },
    { id: "heart", name: "하트", rank: 2 }
  ],
  word: [
    { id: "none", name: "없음", rank: 0 },
    { id: "dream", name: "Dream big", rank: 0 },
    { id: "yourself", name: "Be yourself", rank: 1 },
    { id: "special", name: "You're special", rank: 3 },
    { id: "happy", name: "Always be happy", rank: 5 }
  ],
  pet: [
    { id: "none", name: "없음", rank: 0 },
    { id: "dog", name: "강아지", rank: 1 },
    { id: "cat", name: "고양이", rank: 2 },
    { id: "hamster", name: "햄스터", rank: 3 },
    { id: "rabbit", name: "토끼", rank: 4 }
  ]
};
const LOOK_SLOTS = [
  { key: "pose", label: "포즈" }, { key: "hat", label: "모자" }, { key: "eye", label: "안경" },
  { key: "hand", label: "손 소품" }, { key: "bg", label: "배경" }, { key: "word", label: "글자" }, { key: "pet", label: "애완동물" }
];
const DEFAULT_PHOTO_LOOK = { pose: "v", hat: "none", eye: "none", hand: "none", bg: "pastel", word: "dream", pet: "none" };

// 예전 그림 옷장(S.outfit)에서 고른 것과 가장 가까운 것으로 옮겨 온다. S.outfit은 그대로 둔다.
function lookFromOutfit(o) {
  o = o || {};
  const L = Object.assign({}, DEFAULT_PHOTO_LOOK);
  const hat = { crown: "crown", detective: "detective", "cap-r": "cap", "cap-b": "cap" }[o.head];
  if (hat) L.hat = hat;
  if (o.eye === "glasses") L.eye = "glasses";
  else if (o.eye && /^sun/.test(o.eye)) L.eye = o.eye === "sun-h" ? "heart" : "sun";
  if (o.hand === "glass") L.hand = "magnify";
  else if (o.hand === "mic") L.hand = "mic";
  if (o.bg === "night" || o.bg === "sparkle" || o.bg === "stage") L.bg = "star";
  return L;
}
function lookItem(slot, id) { return (LOOK_ITEMS[slot] || []).find(i => i.id === id) || LOOK_ITEMS[slot][0]; }
// 등급이 아직 안 된 것은 기본값으로 보여 준다 (미리보기·옛 기록 보호)
function cleanLook(look, ri) {
  const L = Object.assign({}, DEFAULT_PHOTO_LOOK, look || {});
  for (const k of Object.keys(LOOK_ITEMS)) {
    const it = LOOK_ITEMS[k].find(i => i.id === L[k]);
    if (!it || (ri != null && it.rank > ri)) L[k] = DEFAULT_PHOTO_LOOK[k];
  }
  return L;
}

let _lookN = 0;
function _star(cx, cy, R, r) {
  let p = "";
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R;
    p += (i ? "L" : "M") + (cx + rr * Math.cos(a)).toFixed(1) + "," + (cy + rr * Math.sin(a)).toFixed(1);
  }
  return p + "Z";
}
const _HEART = "M0,9 C-3,6 -15,-1 -15,-9 C-15,-17 -6,-19 0,-12 C6,-19 15,-17 15,-9 C15,-1 3,6 0,9 Z";

function _bg(id, u) {
  if (id === "star") {
    const st = [[40, 50, 11], [255, 40, 8], [270, 150, 12], [25, 200, 7], [60, 120, 5], [240, 250, 6], [285, 300, 9], [150, 22, 6]];
    return `<defs><linearGradient id="g${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6d6"/><stop offset="1" stop-color="#dfe8ff"/></linearGradient></defs>
<rect width="300" height="380" rx="26" fill="url(#g${u})"/>
<g fill="#ffd34d" stroke="#f3b929" stroke-width="1.5" stroke-linejoin="round">${st.map(s => `<path d="${_star(s[0], s[1], s[2], s[2] * .45)}"/>`).join("")}</g>
<g fill="#b9c7ff">${[[95, 70], [210, 95], [30, 290], [275, 205], [120, 30]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3"/>`).join("")}</g>`;
  }
  if (id === "heart") {
    const hs = [[40, 55, 1.1, -12], [262, 45, 1.3, 10], [272, 170, .9, -8], [28, 190, .8, 14], [70, 130, .55, 0], [235, 260, .7, -15], [282, 305, .9, 8], [150, 24, .6, 6]];
    return `<defs><linearGradient id="g${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe4ee"/><stop offset="1" stop-color="#ffd1e1"/></linearGradient></defs>
<rect width="300" height="380" rx="26" fill="url(#g${u})"/>
<g>${hs.map((h, i) => `<path d="${_HEART}" transform="translate(${h[0]},${h[1]}) rotate(${h[3]}) scale(${h[2]})" fill="${i % 2 ? "#ff8fb1" : "#ffb3c9"}"/>`).join("")}</g>`;
  }
  return `<defs><linearGradient id="g${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdeaf2"/><stop offset="1" stop-color="#ece6ff"/></linearGradient></defs>
<rect width="300" height="380" rx="26" fill="url(#g${u})"/>
<circle cx="50" cy="70" r="46" fill="#ffd6e6" opacity=".7"/><circle cx="262" cy="90" r="38" fill="#dcd6ff" opacity=".7"/>
<circle cx="255" cy="300" r="52" fill="#d9f1ff" opacity=".6"/><circle cx="40" cy="300" r="40" fill="#fff0c9" opacity=".7"/>`;
}

// 모자: 머리 위 가운데가 (0,0), 눈 사이 거리 = 100
function _hat(id, u) {
  if (id === "cap") return `<path d="M-112,4 C-116,-92 112,-92 112,4 Z" fill="#ff7a9c" stroke="#d9567a" stroke-width="5"/>
<path d="M0,-82 C-26,-70 -40,-36 -44,2 M0,-82 C26,-70 40,-36 44,2" stroke="#d9567a" stroke-width="5" fill="none"/>
<circle cx="0" cy="-82" r="9" fill="#d9567a"/>
<path d="M-118,0 C-60,-12 60,-12 118,0 C150,6 175,14 178,24 C120,30 -40,22 -118,14 Z" fill="#e8607f" stroke="#c94a6a" stroke-width="5" stroke-linejoin="round"/>
<path d="${_star(-58, -38, 17, 8)}" fill="#fff"/>`;
  if (id === "detective") return `<path d="M-112,6 C-118,-96 118,-96 112,6 Z" fill="#b27a46" stroke="#7a4e25" stroke-width="5"/>
<clipPath id="hc${u}"><path d="M-112,6 C-118,-96 118,-96 112,6 Z"/></clipPath>
<g stroke="#8c5a2c" stroke-width="5" opacity=".55" clip-path="url(#hc${u})"><path d="M-80,-90 L-80,6 M-30,-90 L-30,6 M30,-90 L30,6 M80,-90 L80,6 M-120,-30 L120,-30 M-120,-60 L120,-60"/></g>
<path d="M-112,4 C-140,8 -160,20 -168,32 C-120,30 -100,22 -96,12 Z" fill="#9a6638" stroke="#7a4e25" stroke-width="5" stroke-linejoin="round"/>
<path d="M112,4 C140,8 160,20 168,32 C120,30 100,22 96,12 Z" fill="#9a6638" stroke="#7a4e25" stroke-width="5" stroke-linejoin="round"/>
<path d="M-24,-86 C-40,-108 -6,-110 0,-88 C6,-110 40,-108 24,-86 Z" fill="#7a4e25"/>
<rect x="-112" y="-14" width="224" height="20" rx="6" fill="#5c3a1c"/>`;
  if (id === "crown") return `<path d="M-100,4 L-112,-92 L-56,-40 L0,-112 L56,-40 L112,-92 L100,4 Z" fill="#ffd34d" stroke="#d9a521" stroke-width="6" stroke-linejoin="round"/>
<rect x="-102" y="-22" width="204" height="26" rx="6" fill="#f6bf2e" stroke="#d9a521" stroke-width="5"/>
<circle cx="-112" cy="-96" r="11" fill="#ff7a9c"/><circle cx="0" cy="-116" r="13" fill="#7fc8ff"/><circle cx="112" cy="-96" r="11" fill="#ff7a9c"/>
<circle cx="-50" cy="-9" r="8" fill="#7fc8ff"/><circle cx="0" cy="-9" r="9" fill="#ff7a9c"/><circle cx="50" cy="-9" r="8" fill="#7fc8ff"/>
<path d="M-70,-60 L-60,-44" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/>`;
  return "";
}
// 안경: 두 눈 가운데가 (0,0), 눈 사이 거리 = 100
function _eye(id) {
  if (id === "glasses") return `<g fill="rgba(255,255,255,.18)" stroke="#3b2b33" stroke-width="7"><circle cx="-50" cy="0" r="38"/><circle cx="50" cy="0" r="38"/></g>
<path d="M-14,-4 C-6,-14 6,-14 14,-4" stroke="#3b2b33" stroke-width="7" fill="none"/>
<path d="M-88,-6 L-112,-12 M88,-6 L112,-12" stroke="#3b2b33" stroke-width="7" stroke-linecap="round"/>`;
  if (id === "sun") return `<g fill="#22202a" stroke="#111" stroke-width="5"><path d="M-92,-26 L-12,-26 C-10,10 -24,34 -52,34 C-82,34 -96,8 -92,-26 Z"/><path d="M92,-26 L12,-26 C10,10 24,34 52,34 C82,34 96,8 92,-26 Z"/></g>
<path d="M-12,-20 C-4,-28 4,-28 12,-20" stroke="#111" stroke-width="7" fill="none"/>
<path d="M-92,-22 L-114,-28 M92,-22 L114,-28" stroke="#111" stroke-width="7" stroke-linecap="round"/>
<path d="M-78,-14 L-60,-14 M22,-14 L40,-14" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".55"/>`;
  if (id === "heart") return `<g fill="#ff5c8a" stroke="#d63c6b" stroke-width="2.2"><path d="${_HEART}" transform="translate(-50,4) scale(2.9)"/><path d="${_HEART}" transform="translate(50,4) scale(2.9)"/></g>
<path d="M-10,-14 C-4,-22 4,-22 10,-14" stroke="#d63c6b" stroke-width="7" fill="none"/>
<path d="M-90,-18 L-114,-26 M90,-18 L114,-26" stroke="#d63c6b" stroke-width="7" stroke-linecap="round"/>
<path d="M-74,-16 C-70,-22 -64,-24 -58,-22 M26,-16 C30,-22 36,-24 42,-22" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".7"/>`;
  return "";
}
// 손 소품: 손 위치가 (0,0)
function _hand(id) {
  if (id === "magnify") return `<path d="M14,14 L46,46" stroke="#7a4e25" stroke-width="13" stroke-linecap="round"/>
<circle cx="-6" cy="-6" r="30" fill="rgba(200,232,255,.45)" stroke="#e8b93b" stroke-width="9"/>
<path d="M-24,-16 C-20,-26 -12,-30 -4,-30" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/>`;
  if (id === "mic") return `<path d="M8,10 L40,52" stroke="#ff7a9c" stroke-width="15" stroke-linecap="round"/>
<path d="M8,10 L40,52" stroke="#d9567a" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round"/>
<circle cx="-6" cy="-8" r="22" fill="#9aa0ad" stroke="#6b7280" stroke-width="4"/>
<path d="M-24,-8 L12,-8 M-6,-28 L-6,12 M-20,-20 L8,4 M8,-20 L-20,4" stroke="#6b7280" stroke-width="2.5"/>
<rect x="-2" y="4" width="18" height="10" rx="3" fill="#6b7280" transform="rotate(52 7 9)"/>`;
  return "";
}
// 애완동물: 100x100 칸
function _pet(id) {
  if (id === "dog") return `<ellipse cx="50" cy="80" rx="30" ry="18" fill="#e3b27a"/><ellipse cx="50" cy="84" rx="14" ry="12" fill="#fff3e0"/>
<path d="M70,78 C84,70 88,58 84,52" stroke="#c98d52" stroke-width="7" stroke-linecap="round" fill="none"/>
<circle cx="50" cy="45" r="27" fill="#ecc08d"/><ellipse cx="50" cy="56" rx="15" ry="11" fill="#fff3e0"/>
<path d="M26,30 C12,34 12,62 22,64 C30,60 30,42 30,34 Z" fill="#9a6434"/><path d="M74,30 C88,34 88,62 78,64 C70,60 70,42 70,34 Z" fill="#9a6434"/>
<circle cx="40" cy="42" r="3.6" fill="#2b2026"/><circle cx="60" cy="42" r="3.6" fill="#2b2026"/>
<ellipse cx="50" cy="51" rx="5" ry="3.6" fill="#2b2026"/><path d="M50,55 L50,59 M44,59 C47,62 53,62 56,59" stroke="#2b2026" stroke-width="2" fill="none" stroke-linecap="round"/>
<path d="M47,61 C47,68 53,68 53,61 Z" fill="#ff7a9c"/><circle cx="34" cy="50" r="3.5" fill="#ffb3c9" opacity=".8"/><circle cx="66" cy="50" r="3.5" fill="#ffb3c9" opacity=".8"/>`;
  if (id === "cat") return `<path d="M76,84 C94,80 96,60 88,52" stroke="#f0a25a" stroke-width="8" stroke-linecap="round" fill="none"/>
<ellipse cx="50" cy="80" rx="28" ry="18" fill="#f7b26a"/><ellipse cx="50" cy="84" rx="13" ry="12" fill="#fff6ea"/>
<path d="M26,36 L28,12 L44,24 Z" fill="#f7b26a" stroke="#e08f45" stroke-width="2" stroke-linejoin="round"/><path d="M74,36 L72,12 L56,24 Z" fill="#f7b26a" stroke="#e08f45" stroke-width="2" stroke-linejoin="round"/>
<path d="M31,28 L32,18 L39,24 Z M69,28 L68,18 L61,24 Z" fill="#ffb3c9"/>
<circle cx="50" cy="45" r="26" fill="#f7b26a"/><path d="M42,22 L44,32 M50,20 L50,31 M58,22 L56,32" stroke="#e08f45" stroke-width="3" stroke-linecap="round"/>
<path d="M36,42 C38,38 44,38 45,42 M55,42 C56,38 62,38 64,42" stroke="#2b2026" stroke-width="3" fill="none" stroke-linecap="round"/>
<path d="M47,50 L53,50 L50,54 Z" fill="#ff7a9c"/><path d="M50,54 C48,58 44,58 43,56 M50,54 C52,58 56,58 57,56" stroke="#2b2026" stroke-width="1.8" fill="none" stroke-linecap="round"/>
<path d="M20,48 L36,50 M20,56 L36,54 M80,48 L64,50 M80,56 L64,54" stroke="#8c6a52" stroke-width="1.6" stroke-linecap="round"/>`;
  if (id === "hamster") return `<ellipse cx="50" cy="62" rx="36" ry="32" fill="#f4c07a"/><ellipse cx="50" cy="72" rx="22" ry="20" fill="#fff6ea"/>
<circle cx="26" cy="34" r="9" fill="#f4c07a"/><circle cx="74" cy="34" r="9" fill="#f4c07a"/><circle cx="26" cy="34" r="5" fill="#ffb3c9"/><circle cx="74" cy="34" r="5" fill="#ffb3c9"/>
<circle cx="38" cy="52" r="4" fill="#2b2026"/><circle cx="62" cy="52" r="4" fill="#2b2026"/><circle cx="39.5" cy="50.5" r="1.4" fill="#fff"/><circle cx="63.5" cy="50.5" r="1.4" fill="#fff"/>
<ellipse cx="50" cy="59" rx="3.5" ry="2.6" fill="#ff7a9c"/><circle cx="30" cy="62" r="6" fill="#ffb3c9" opacity=".75"/><circle cx="70" cy="62" r="6" fill="#ffb3c9" opacity=".75"/>
<ellipse cx="50" cy="76" rx="7" ry="9" fill="#c98d52"/><path d="M50,68 L50,84" stroke="#a8743f" stroke-width="1.5"/>
<ellipse cx="41" cy="78" rx="5" ry="4" fill="#f9d3a6"/><ellipse cx="59" cy="78" rx="5" ry="4" fill="#f9d3a6"/>`;
  if (id === "rabbit") return `<ellipse cx="50" cy="80" rx="28" ry="18" fill="#ffffff" stroke="#e6dde2" stroke-width="2"/><circle cx="74" cy="86" r="7" fill="#fff" stroke="#e6dde2" stroke-width="2"/>
<path d="M38,30 C30,0 40,-6 44,10 C46,18 46,26 45,32 Z" fill="#fff" stroke="#e6dde2" stroke-width="2"/><path d="M62,30 C70,0 60,-6 56,10 C54,18 54,26 55,32 Z" fill="#fff" stroke="#e6dde2" stroke-width="2"/>
<path d="M40,26 C36,10 40,6 42,14 Z M60,26 C64,10 60,6 58,14 Z" fill="#ffb3c9"/>
<circle cx="50" cy="48" r="24" fill="#fff" stroke="#e6dde2" stroke-width="2"/>
<circle cx="41" cy="46" r="3.6" fill="#2b2026"/><circle cx="59" cy="46" r="3.6" fill="#2b2026"/>
<path d="M47,53 L53,53 L50,56 Z" fill="#ff7a9c"/><path d="M50,56 L50,59 M46,60 C48,62 52,62 54,60" stroke="#2b2026" stroke-width="1.8" fill="none" stroke-linecap="round"/>
<circle cx="35" cy="54" r="4" fill="#ffb3c9" opacity=".8"/><circle cx="65" cy="54" r="4" fill="#ffb3c9" opacity=".8"/>`;
  return "";
}
function _word(id, u) {
  const t = lookItem("word", id).name;
  const w = Math.max(110, t.length * 12.5 + 30);
  return `<g transform="translate(${300 - w / 2 - 14},352) rotate(-5)">
<rect x="${-w / 2}" y="-19" width="${w}" height="38" rx="19" fill="#fff" stroke="#ff7a9c" stroke-width="3"/>
<text x="0" y="7" text-anchor="middle" font-family="Jua, 'Noto Sans KR', sans-serif" font-size="20" fill="#3d3a8c">${t}</text></g>`;
}

// look을 300x380 카드 한 장 SVG로 그린다. opt.x/y/h는 다른 SVG 안에 넣을 때.
function drawLook(look, w, opt) {
  opt = opt || {};
  const L = Object.assign({}, DEFAULT_PHOTO_LOOK, look || {});
  const P = POSES[L.pose] || POSES.v, u = "lk" + (++_lookN);
  const H = 322, pw = H * P.w / P.h, x0 = (300 - pw) / 2 + (L.pet !== "none" ? 18 : 0), y0 = 48;
  const at = a => [x0 + a[0] * pw, y0 + a[1] * H];
  const el = at(P.el), er = at(P.er), tp = at(P.top), hd = at(P.hand);
  const d = Math.hypot(er[0] - el[0], er[1] - el[1]), ang = Math.atan2(er[1] - el[1], er[0] - el[0]) * 180 / Math.PI;
  const s = d / 100, mid = [(el[0] + er[0]) / 2, (el[1] + er[1]) / 2];
  const hatS = s * 1.08;
  const pos = opt.x != null ? `x="${opt.x}" y="${opt.y}" height="${opt.h}"` : `height="${(w || 300) * 380 / 300}"`;
  return `<svg ${pos} width="${w || 300}" viewBox="0 0 300 380" role="img" aria-label="꾸민 소담이">
${_bg(L.bg, u)}
<image href="${opt.base || ""}${POSE_IMG(L.pose)}" x="${x0.toFixed(1)}" y="${y0}" width="${pw.toFixed(1)}" height="${H}" preserveAspectRatio="none"/>
${L.eye !== "none" ? `<g transform="translate(${mid[0].toFixed(1)},${mid[1].toFixed(1)}) rotate(${ang.toFixed(1)}) scale(${s.toFixed(3)})">${_eye(L.eye)}</g>` : ""}
${L.hat !== "none" ? `<g transform="translate(${tp[0].toFixed(1)},${(tp[1] + d * .6).toFixed(1)}) rotate(${ang.toFixed(1)}) scale(${hatS.toFixed(3)})">${_hat(L.hat, u)}</g>` : ""}
${L.hand !== "none" ? `<g transform="translate(${hd[0].toFixed(1)},${hd[1].toFixed(1)}) scale(.82)">${_hand(L.hand)}</g>` : ""}
${L.pet !== "none" ? `<g transform="translate(2,262) scale(1.12)">${_pet(L.pet)}</g>` : ""}
${L.word !== "none" ? _word(L.word, u) : ""}
</svg>`;
}
