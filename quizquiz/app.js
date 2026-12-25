(function(){
"use strict";
const CH=window.CHAPTERS,CS=window.CASES;
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const UA=navigator.userAgent||"";
const inKakao=/KAKAOTALK/i.test(UA),isIOS=/iPhone|iPad|iPod/i.test(UA);
const PREVIEW=/[?&#]all\b/.test(location.search+location.hash);
const KEY=PREVIEW?"quizquiz-preview":"quizquiz-v1";
const IMG=n=>`img/c${n}.webp`;
const SYM=["🔺","🔵","⭐","🟩"];

// ───── 저장 ─────
let S;
function load(){try{S=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){S={}}S.solved=S.solved||{};S.prog=S.prog||{};S.tips=S.tips||[];S.revlog=S.revlog||[];}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
load();

// ───── 날짜 ─────
function now(){return window.QQ_NOW?new Date(window.QQ_NOW):new Date()}
function ymd(d){const z=n=>String(n).padStart(2,"0");return d.getFullYear()+"-"+z(d.getMonth()+1)+"-"+z(d.getDate())}
function today(){return ymd(now())}
function isWeekend(){const g=now().getDay();return g===0||g===6}
function prettyDate(s){const [y,m,d]=s.split("-");return `${y}년 ${+m}월 ${+d}일`}

// ───── 사건 열림 ─────
function caseById(id){return CS.find(c=>c.id===id)}
function chapterOf(c){return CH[c.ch-1]}
function isSolved(id){return !!S.solved[id]}
function nextId(){for(const c of CS)if(!isSolved(c.id))return c.id;return null}
function openState(id){ // "open" | "solved" | "wait" | "rest" | "locked"
 if(isSolved(id))return "solved";
 if(PREVIEW)return "open";
 if(id!==nextId())return "locked";
 if(id===1||S.prog[id])return "open";
 const prev=S.solved[id-1];
 if(!prev)return "locked";
 if(prev.date>=today())return "wait";
 if(isWeekend())return "rest";
 return "open";
}

// ───── 자물쇠 숫자 ─────
function digitOf(c,ri){return (c.id*7+ri*3+(c.id%3)+1)%10}
function lockOrder(c){const n=c.rooms.length;return [...Array(n).keys()].sort((a,b)=>((a*5+c.id*3)%7)-((b*5+c.id*3)%7))}

// ───── 공통 조각 ─────
function shuffle(arr,seed){const a=arr.slice();let s=seed*9301+49297;for(let i=a.length-1;i>0;i--){s=(s*9301+49297)%233280;const j=Math.floor(s/233280*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function bubble(n,html,right){return `<div class="bubble${right?" r":""}"><img src="${IMG(n)}" alt=""><div class="tx">${html}</div></div>`}
function docHtml(d){if(!d)return "";const lap=d.lines.some(l=>/^랩맨[:：]/.test(l));
 return `<div class="doc">${lap?`<img class="mug" src="${IMG(4)}" alt="랩맨">`:""}<div class="dt"><span class="tag gold">${esc(d.tag||"단서")}</span>${d.title?esc(d.title):""}</div>${d.lines.map(l=>`<p>${fmtLine(l)}</p>`).join("")}</div>`}
function fmtLine(l){const m=l.match(/^([^:：]{1,12})[:：]\s*(.*)$/);return m?`<b>${esc(m[1])}:</b> ${esc(m[2])}`:esc(l)}
function kakaoNote(){if(!inKakao)return "";return `<div class="note"><b>카카오톡 안에서 열려 있어요</b><p>기록이 잘 남고 홈 화면에 추가하려면 Chrome이나 Safari에서 열어 주세요.</p>${isIOS?"<p>오른쪽 아래 공유 버튼을 누르고 ‘Safari로 열기’를 눌러 주세요.</p>":'<div class="row"><button class="btn" id="ext">Chrome으로 열기</button></div>'}</div>`}
const PRAISE=["역시 우리 탐정!","완벽한 추리야!","오, 대단한데?","바로 그거야!","탐정 실력이 쑥쑥 늘고 있어!","아빠도 깜짝 놀랐어!"];
const OOPS=["앗, 다시 생각해 봐.","음… 단서를 한 번 더 볼까?","아깝다! 다른 걸 골라 봐.","괜찮아, 탐정도 틀릴 때가 있어."];
let oopsI=0,praiseI=0;

const root=()=>$("app");
function top(title,back){return `<header class="top"><div class="wrap">${back?`<button class="ic" data-act="back" aria-label="뒤로">←</button>`:""}<h1>${title}</h1><button class="ic" data-act="files" aria-label="사건 파일함">🗂️</button></div></header>`}
function wire(){const b=root().querySelector('[data-act="back"]');if(b)b.onclick=()=>goHome();const f=root().querySelector('[data-act="files"]');if(f)f.onclick=()=>goFiles();if($("ext"))$("ext").onclick=()=>{location.href="kakaotalk://web/openExternal?url="+encodeURIComponent(location.href)}}

// ───── 홈 ─────
function goHome(){
 closeOv();cur=null;
 const nid=nextId();
 let todayCard="";
 if(nid===null){
  todayCard=`<div class="card"><h3>🎉 사건 20개를 모두 해결했어!</h3><p>소담이는 이제 진짜 명탐정이야. 사건 파일함에서 언제든 다시 풀어 볼 수 있어.</p><button class="btn gold wide" data-act="files2">사건 파일함 열기</button></div>`;
 }else{
  const c=caseById(nid),st=openState(nid),ch=chapterOf(c);
  const head=`<p class="small mut" style="margin:0"><span class="tag">${ch.n}장</span>${esc(ch.title)}</p><h3 style="margin-top:6px">${c.boss?'<span class="tag red">보스 사건</span>':""}사건 ${c.id}. ${esc(c.title)}</h3>`;
  if(st==="open"){
   const p=S.prog[nid];
   todayCard=`<div class="card">${head}<p>${esc(c.intro)}</p>${p?`<p class="small mut">방 ${c.rooms.length}개 중 ${p.r}개를 풀었어.</p>`:""}<button class="btn gold wide" data-act="start" data-id="${c.id}">${p?"이어서 수사하기":"사건 현장으로"}</button></div>`;
  }else if(st==="wait"){
   todayCard=`<div class="card"><h3>오늘 사건 해결 완료!</h3>${bubble(2,"오늘도 멋졌어. 다음 사건은 내일 도착해!")}<p class="small mut">다음 사건: ${esc(c.title)}</p></div>`;
  }else if(st==="rest"){
   todayCard=`<div class="card"><h3>오늘은 탐정도 쉬는 날</h3>${bubble(3,"주말엔 푹 쉬자. 새 사건은 월요일에 도착해! 풀었던 사건은 파일함에서 다시 볼 수 있어.")}</div>`;
  }
 }
 const chaps=CH.map(ch=>{const cs=CS.filter(c=>c.ch===ch.n);const all=cs.every(c=>isSolved(c.id));
  return `<div class="chap"><div class="em">${ch.emoji}</div><div class="nm"><div class="jua">${ch.n}장 ${esc(ch.title)}${all?" 🏅":""}</div><div class="dots">${cs.map(c=>`<span class="dot${c.boss?" boss":""}${isSolved(c.id)?" on":""}${c.id===nid?" cur":""}">${isSolved(c.id)?(S.solved[c.id].clean?"✨":"✓"):""}</span>`).join("")}</div></div></div>`}).join("");
 const solvedN=Object.keys(S.solved).length;
 root().innerHTML=top("퀴즈퀴즈<small>소담 탐정 사건 수첩</small>")+`<main class="wrap">
 ${PREVIEW?'<div class="note"><b>미리보기 모드</b><p>모든 사건이 열려 있어요. 여기서 푼 기록은 소담이 기록과 따로 저장돼요.</p></div>':""}
 ${kakaoNote()}
 <div class="hero"><div><h2>소담 탐정,<br>출동!</h2><p>사건 파일 ${solvedN} / 20</p></div><img src="${IMG(1)}" alt="소담 탐정"></div>
 ${todayCard}
 <div class="card"><h3>수사 지도</h3>${chaps}</div>
 <button class="btn ghost wide" data-act="files2">🗂️ 사건 파일함</button>
 <p class="small mut center" style="margin-top:18px">하루에 사건 하나, 방 3개를 풀면 자물쇠가 열려.<br>힌트는 언제 써도 괜찮아!</p>
 </main>`;
 wire();
 root().querySelectorAll('[data-act="files2"]').forEach(b=>b.onclick=goFiles);
 const s=root().querySelector('[data-act="start"]');if(s)s.onclick=()=>goCase(+s.dataset.id);
 window.scrollTo(0,0);
}

// ───── 탐정 요령 (틀렸던 방 해설 카드에 한 줄, 파일함 요령 수첩에 쌓임) ─────
function tipFor(room){
 const t=(room.q||"")+" "+(room.lead||"");
 if(room.k==="choice"||room.k==="order"||room.k==="sort"){
  if(/알 수 없|없는|아닌|틀린/.test(room.q||""))return "질문에 ‘없는·아닌’이 있으면 동그라미! 반대로 묻는 문제야.";
  if(/가장|제일|딱/.test(room.q||""))return "‘가장·딱’ 같은 말에 손가락을 짚고, 보기를 하나씩 다 비교해 봐.";
  if(/사실/.test(room.q||""))return "사실은 글에 그대로 쓰여 있는 것만! 내 짐작은 빼고 골라.";
  if(/거짓말/.test(t))return "한 명씩 ‘이 사람이 거짓말이라면?’ 하고 대어 보면 하나만 맞아떨어져.";
  if(room.k==="order")return "글에서 ‘먼저·그다음·마지막’ 같은 순서 말을 찾아 표시해.";
  if(room.k==="sort")return "확인할 수 있으면 사실, 생각이나 느낌이면 의견이야.";
  return "고르기 전에 글에서 그 답의 근거 문장을 손가락으로 짚어 봐.";
 }
 return ({scale:"저울은 여러 개를 한꺼번에! 나눠서 달고, 평평하면 저울에 안 올린 쪽에 있어.",
  map:"방향은 하나씩 손가락으로 따라가. 위가 북쪽, 오른쪽이 동쪽!",
  match:"성냥 하나로 바뀌는 짝을 떠올려 봐. 2↔3, 5↔3, 6↔9↔0, 9↔8.",
  grid:"확실한 단서부터 ❌로 지우고, 남은 칸에 ⭕. 한 칸이 정해지면 줄줄이 풀려.",
  cipher:"숫자 두 개가 글자 하나. 앞은 가로줄, 뒤는 세로칸!",
  river:"위험한 짝을 둘만 두지 마. 데려간 걸 다시 데려오는 것도 방법이야.",
  bridge:"제일 느린 둘은 같이 보내고, 빠른 사람이 손전등을 들고 와.",
  share:"전체 무게를 먼저 더해서 반으로! 그 무게에 맞춰 담아."})[room.k]||"천천히 한 단계씩 따져 봐.";
}
function keepTip(tip,c){if(!tip)return;if(!S.tips.some(x=>x.t===tip)){S.tips.push({t:tip,d:today(),c:c.title});save()}}

// ───── 복수전: 어제까지 틀렸던 방과 같은 종류 문제를 숫자·인물만 바꿔 그날 첫 방에 ─────
const MATCH_BANK=["2+1=5","3+2=3","1+6=8","5+2=8","4-2=1","3+3=0","2+5=8","5-1=2","1+1=3","4-7=5"];
function rpick(a,seed){return a[Math.abs(seed)%a.length]}
function hasB(w){const c=w.charCodeAt(w.length-1)-0xAC00;return c>=0&&c<11172&&c%28!==0}
function bridgeBest(ts){const n=ts.length,full=(1<<n)-1,dist={},key=(m,t)=>m+"|"+t,pq=[[0,0,0]];dist[key(0,0)]=0;
 while(pq.length){pq.sort((a,b)=>a[0]-b[0]);const [d,m,t]=pq.shift();if(m===full)return d;if(d>dist[key(m,t)])continue;
  const side=[...Array(n).keys()].filter(i=>t===0?!(m>>i&1):(m>>i&1));
  const groups=t===0?side.flatMap((a,x)=>side.slice(x).map(b=>a===b?[a]:[a,b])):side.map(a=>[a]);
  for(const g of groups){let nm=m;g.forEach(i=>nm^=1<<i);const nd=d+Math.max(...g.map(i=>ts[i])),k=key(nm,1-t);if(dist[k]==null||nd<dist[k]){dist[k]=nd;pq.push([nd,nm,1-t])}}}
 return null}
function variantOf(room,seed){
 const r=JSON.parse(JSON.stringify(room));r.rev=true;
 if(r.k==="scale"){const n=rpick([3,5,6,8,9].filter(x=>x!==room.n&&x<=Math.pow(3,room.w)),seed),e=rpick(["🪙","🎁","🍪","📦"].filter(x=>x!==room.e),seed);
  r.n=n;r.e=e;r.lead=`똑같아 보이는 ${e} ${n}개 중에 딱 1개만 조금 가벼워.`;r.q=`저울을 ${r.w}번만 써서 가벼운 하나를 찾아봐.`;}
 else if(r.k==="match"){r.eq=rpick(MATCH_BANK.filter(x=>x!==room.eq),seed);r.lead="이번엔 다른 식이야.";}
 else if(r.k==="bridge"){const sets=[[1,2,5,8],[1,3,6,8],[1,2,6,9],[2,3,5,8]].filter(x=>x.join()!==room.ppl.map(p=>p.t).join()),ts=rpick(sets,seed);
  r.ppl=r.ppl.map((p,i)=>Object.assign({},p,{t:ts[i]}));r.limit=bridgeBest(ts);r.q=`${r.limit}분 안에 네 사람을 모두 계단으로 보내 봐.`;}
 else if(r.k==="map"&&room.steps){const D={E:[1,0,"동"],W:[-1,0,"서"],N:[0,1,"북"],S:[0,-1,"남"]};let x=0,y=0,mv=[],s2=seed;
  for(let k=0;k<3;k++){const opts=Object.keys(D).filter(d=>{const nx=x+D[d][0],ny=y+D[d][1];return nx>=0&&ny>=0&&nx<r.w&&ny<r.h&&!(mv.length&&(mv[mv.length-1][0]===d||mv[mv.length-1][0]===({E:"W",W:"E",N:"S",S:"N"})[d]))});
   const d=opts[(s2=(s2*7+3)%97)%opts.length];const max=d==="E"||d==="W"?(d==="E"?r.w-1-x:x):(d==="N"?r.h-1-y:y);const n=1+(s2%Math.max(1,Math.min(3,max)));x+=D[d][0]*n;y+=D[d][1]*n;mv.push([d,n])}
  r.ans=[x,y];r.steps=mv.map(m=>`${D[m[0]][2]}쪽으로 ${m[1]}칸`).join(" → ");const cells={"0,0":"🧁"};cells[x+","+y]="📦";
  [[r.w-1,r.h-1],[2,1],[1,2],[3,3],[0,r.h-1]].forEach(([a,b])=>{const k=a+","+b;if(!cells[k]&&(a!==x||b!==y))cells[k]=rpick(["📦","🌳","🗑️","🌷"],a*5+b)});r.cells=cells;r.lead="이번엔 다른 길이야. 🧁에서 출발해.";}
 else if(r.k==="grid"){const perm=shuffle(r.rows.map((_,i)=>i),seed+3);if(perm.every((v,i)=>v===i))perm.reverse();
  const names=r.rows.slice(),nn=perm.map(i=>names[i]);   // 사람 이름 바꾸기: 원래 i번 자리 사람 → nn[i]
  r.clues=r.clues.map(c=>{let o=c;names.forEach((n,i)=>{o=o.split(n).join("\u0000"+i+"\u0000")});
   return o.replace(/\u0000(\d+)\u0000(이(?=[는가랑도를의에나다]))?([은는이가을를와과나다랑](?![가-힣]*다))?/g,(_,i,af,pt)=>{const nm=nn[+i],b=hasB(nm);let out=nm;
    if(af&&b)out+="이";const vb=b&&!af;   // 이름 뒤 '이'(소담이)는 받침 있는 이름에만
    if(pt)out+=({"은":vb?"은":"는","는":vb?"은":"는","이":vb?"이":"가","가":vb?"이":"가","을":vb?"을":"를","를":vb?"을":"를","와":vb?"과":"와","과":vb?"과":"와","나":vb?"이나":"나","다":vb?"이다":"다","랑":vb?"이랑":"랑"})[pt];
    return out})});
  r.rows=nn;r.lead=(r.lead||"")+" (이번엔 사람이 바뀌었어!)";}
 else if(r.k==="choice"){const idx=shuffle(r.opts.map((_,i)=>i),seed+1);r.opts=idx.map(i=>room.opts[i]);r.a=idx.indexOf(room.a);}
 return r;
}
function revCandidate(){
 const used=new Set(S.revlog.map(x=>x.id+"-"+x.i)),logs=(S.log||[]).filter(l=>l.d<today());
 for(const l of logs.slice().reverse()){const rs=(l.rm||[]).filter(r=>r.w>0&&!used.has(l.id+"-"+r.i));if(rs.length){const r=rs.sort((a,b)=>b.w-a.w||(a.i===1?-1:1))[0];return {id:l.id,i:r.i,k:r.k,t:r.t,w0:r.w,from:l.d}}}
 return null;
}
function needRevenge(){
 if(S.rev&&S.rev.d===today())return S.rev.ok?null:S.rev;
 const c=revCandidate();if(!c)return null;const src=caseById(c.id);if(!src||!src.rooms[c.i])return null;
 S.rev=Object.assign({d:today(),w:0,ok:false,room:variantOf(src.rooms[c.i],c.id*31+c.i*7+now().getDate())},c);save();return S.rev;
}
function goRevenge(nextCase){
 const rv=S.rev,room=rv.room,src=caseById(rv.id);let shown=false;
 root().innerHTML=top("복수전",true)+`<main class="wrap">
 <p class="small mut" style="margin:14px 0 0">🔥 복수전 · 사건 ${rv.id} ‘${esc(src.title)}’에서 막혔던 ${esc(rv.t)}</p>
 ${bubble(5,"지난번에 막혔던 문제랑 비슷한 문제야. 이걸 맞히면 오늘 사건이 열려!")}
 <h2 style="font-size:24px;margin:8px 0 4px">${esc(room.title)} · 다시 도전</h2>
 ${room.lead?`<p class="lead">${esc(room.lead)}</p>`:""}
 ${room.k==="choice"||room.k==="order"||room.k==="sort"?docHtml(room.doc):""}
 <div id="pz"></div><div id="fb"></div>
 <div class="toolbar"><button class="btn hintbtn" data-act="tip">🕵️ 탐정 요령 보기</button></div><div id="hints"></div></main>`;
 wire();
 root().querySelector('[data-act="tip"]').onclick=()=>{shown=true;$("hints").innerHTML=`<div class="hintbox">${bubble(3,"<b>탐정 요령</b><br>"+esc(tipFor(room)))}</div>`};
 ENG[room.k]($("pz"),room,{ok:()=>{rv.ok=true;S.revlog.push({d:today(),id:rv.id,i:rv.i,k:rv.k,t:rv.t,w:rv.w,tip:shown?1:0});save();
   openOv(`<div class="big"><img src="${IMG(2)}" alt=""><div><h2>복수 성공!</h2></div></div><p>${rv.w?`${rv.w}번 틀렸지만 끝까지 해냈어.`:"이번엔 한 번에 맞혔어!"} 지난번엔 막혔던 문제를 이제 풀 수 있게 됐어.</p><button class="btn gold wide" style="margin-top:14px" data-act="next">오늘 사건으로 🔎</button>`);
   $("ov").querySelector('[data-act="next"]').onclick=()=>{closeOv();goCase(nextCase)}},
  no:(m)=>{rv.w++;save();$("fb").innerHTML=bubble(5,esc(m||OOPS[oopsI++%OOPS.length]));const pz=$("pz");pz.classList.remove("shake");void pz.offsetWidth;pz.classList.add("shake");
   if(rv.w>=3&&!shown){shown=true;$("hints").innerHTML=`<div class="hintbox">${bubble(3,"<b>탐정 요령</b><br>"+esc(tipFor(room)))}</div>`}}});
 window.scrollTo(0,0);
}

// ───── 사건 시작 ─────
let cur=null; // {c, r, replay, hint, wrong, lvl}
function goCase(id,replay){
 const c=caseById(id);
 if(!replay&&!isSolved(id)&&openState(id)!=="open")return goHome();
 if(!replay&&!isSolved(id)&&!S.prog[id]&&!PREVIEW&&needRevenge())return goRevenge(id);
 if(replay||isSolved(id)){cur={c,r:0,replay:true,hint:false};}
 else{const p=S.prog[id];if(!p){S.prog[id]={r:0,hint:false,start:today()};save()}cur={c,r:S.prog[id].r,replay:false,hint:S.prog[id].hint};}
 if(cur.r>=c.rooms.length)return goLock();
 if(cur.r>0)return goRoom();
 const ch=chapterOf(c);
 root().innerHTML=top(`사건 ${c.id}`,true)+`<main class="wrap">
 <p class="small mut" style="margin:14px 0 0">${ch.emoji} ${ch.n}장 ${esc(ch.title)}</p>
 <h2 style="font-size:30px;margin:4px 0">${c.boss?'<span class="tag red">보스 사건</span>':""}${esc(c.title)}</h2>
 ${bubble(6,`<b>단서 도착!</b><br>${esc(c.intro)}`)}
 <div class="card"><p style="margin:0">방 <b>${c.rooms.length}개</b>를 풀 때마다 자물쇠 조각을 하나씩 얻어.<br>조각을 다 모으면 사건 파일이 열려!</p>
 <div class="pieces">${c.rooms.map((_,i)=>`<span>${SYM[i]} ?</span>`).join("")}</div></div>
 <button class="btn gold wide" data-act="go">첫 번째 방으로</button>
 </main>`;
 wire();root().querySelector('[data-act="go"]').onclick=goRoom;window.scrollTo(0,0);
}

// ───── 방 ─────
function goRoom(){
 const c=cur.c,ri=cur.r,room=c.rooms[ri];
 cur.lvl=0;cur.wrong=0;cur.first=null;cur.autoHint=false;
 const prog=c.rooms.map((_,i)=>`<span class="${i<ri?"on":i===ri?"now":""}"></span>`).join("");
 root().innerHTML=top(`사건 ${c.id}`,true)+`<main class="wrap">
 <div class="prog">${prog}</div>
 <p class="small mut" style="margin:10px 0 0">${SYM[ri]} ${ri+1}번째 방${c.boss&&ri===c.rooms.length-1?" · 마지막 추리":""}</p>
 <h2 style="font-size:26px;margin:2px 0 4px">${esc(room.title)}</h2>
 ${room.lead?`<p class="lead">${esc(room.lead)}</p>`:""}
 ${docHtml(room.doc)}
 <div id="pz"></div>
 <div id="fb"></div>
 <div class="toolbar"><button class="btn hintbtn" data-act="hint">💡 힌트 (${room.hints.length}개)</button></div>
 <div id="hints"></div>
 </main>`;
 wire();
 root().querySelector('[data-act="hint'+'"]').onclick=showHint;
 const eng=ENG[room.k];
 eng($("pz"),room,{ok:()=>roomOk(),no:(m,a)=>roomNo(m,a)});
 window.scrollTo(0,0);
}
function showHint(){
 const room=cur.c.rooms[cur.r];
 if(cur.lvl>=room.hints.length)return;
 cur.lvl++;
 if(!cur.replay){cur.hint=true;S.prog[cur.c.id].hint=true;save()}
 const labels=["어디를 볼까?","조금 더 알려 줄게","정답과 이유"];
 $("hints").innerHTML=`<div class="hintbox">${room.hints.slice(0,cur.lvl).map((h,i)=>bubble(3,`<b>${labels[i]||"힌트"}</b><br>${esc(h)}`)).join("")}</div>`;
 const b=root().querySelector('[data-act="hint"]');
 b.classList.remove("pulse");
 b.textContent=cur.lvl<room.hints.length?`💡 다음 힌트 (${room.hints.length-cur.lvl}개 남음)`:"💡 힌트를 다 봤어";
 if(cur.lvl>=room.hints.length)b.disabled=true;
 $("hints").lastElementChild.scrollIntoView&&$("hints").lastElementChild.scrollIntoView({behavior:"smooth",block:"nearest"});
}
function roomNo(msg,ans){
 cur.wrong++;
 if(cur.wrong===1)cur.first=ans!=null?String(ans):null; // 처음 틀린 답 — 소담이가 고른·누른 것만 (앱 안내 문구는 안 씀)
 $("fb").innerHTML=bubble(5,esc(msg||OOPS[oopsI++%OOPS.length]));
 const pz=$("pz");pz.classList.remove("shake");void pz.offsetWidth;pz.classList.add("shake");
 if(cur.wrong>=2&&cur.lvl<3){const b=root().querySelector('[data-act="hint"]');b&&b.classList.add("pulse")}
 // 머리 퍼즐(두 번째 방)에서 3번 틀리면 힌트 1단계를 저절로 열어 준다
 if(cur.r===1&&cur.wrong>=3&&cur.lvl===0){showHint();cur.autoHint=true;$("fb").innerHTML+=bubble(3,"세 번 막혔으니 첫 번째 힌트를 열어 줄게. 아래를 봐!")}
}
function roomOk(){
 const c=cur.c,ri=cur.r,room=c.rooms[ri];
 cur.r=ri+1;
 if(!cur.replay){const p=S.prog[c.id];p.rm=p.rm||[];p.rm.push({i:ri,k:room.k,t:room.title,w:cur.wrong,f:cur.first,h:cur.lvl,ah:cur.autoHint?1:0,ex:cur.wrong>0?1:0,v:2});p.r=cur.r;save()}
 const last=cur.r>=c.rooms.length;
 const missed=cur.wrong>0,tip=missed?tipFor(room):"";if(missed&&!cur.replay)keepTip(tip,c);
 openOv(`<div class="big"><img src="${IMG(2)}" alt=""><div><h2>${missed?"왜 이게 답이야?":PRAISE[praiseI++%PRAISE.length]}</h2></div></div>
 <p>${esc(room.why)}</p>${missed?`<div class="tipcard"><b>🕵️ 탐정 요령</b><p>${esc(tip)}</p><small>요령 수첩(🗂️ 파일함)에 넣어 뒀어.</small></div>`:""}
 <div class="center"><div class="keypiece">${SYM[ri]} = ${digitOf(c,ri)}</div><p class="small mut" style="margin:0">자물쇠 조각을 얻었어! (${SYM[ri]} 모양에 ${digitOf(c,ri)})</p></div>
 <button class="btn gold wide" style="margin-top:14px" data-act="next">${last?"자물쇠 열러 가기 🔒":"다음 방으로"}</button>`);
 $("ov").querySelector('[data-act="next"]').onclick=()=>{closeOv();last?goLock():goRoom()};
}
function openOv(html){closeOv();const d=document.createElement("div");d.className="ov";d.id="ov";d.innerHTML=`<div class="sheet">${html}</div>`;document.body.appendChild(d)}
function closeOv(){const o=$("ov");if(o)o.remove()}

// ───── 자물쇠 ─────
function goLock(){
 const c=cur.c,n=c.rooms.length,ord=lockOrder(c);
 const dig=Array(n).fill(0);
 root().innerHTML=top(`사건 ${c.id}`,true)+`<main class="wrap">
 <h2 style="font-size:28px;margin:16px 0 4px">마지막 자물쇠</h2>
 ${bubble(1,"모은 조각으로 자물쇠를 열자! 자물쇠에 적힌 모양 순서대로 숫자를 맞춰야 해.")}
 <div class="pieces">${c.rooms.map((_,i)=>`<span>${SYM[i]} = ${digitOf(c,i)}</span>`).join("")}</div>
 <div class="lock" id="lock"><div class="jua">자물쇠에 새겨진 순서</div><div class="order">${ord.map(i=>SYM[i]).join("")}</div>
 <div class="dials">${ord.map((_,k)=>`<div class="dial"><button data-k="${k}" data-d="1" aria-label="올리기">▲</button><div class="num" id="d${k}">0</div><button data-k="${k}" data-d="-1" aria-label="내리기">▼</button></div>`).join("")}</div>
 <button class="btn gold wide" style="margin-top:14px" data-act="open">🔓 열기</button></div>
 <div id="fb"></div></main>`;
 wire();
 root().querySelectorAll(".dial button").forEach(b=>b.onclick=()=>{const k=+b.dataset.k;dig[k]=(dig[k]+(+b.dataset.d)+10)%10;$("d"+k).textContent=dig[k]});
 root().querySelector('[data-act="open"]').onclick=()=>{
  if(ord.every((ri,k)=>dig[k]===digitOf(c,ri)))return solveCase();
  $("fb").innerHTML=bubble(5,"철컥! 안 열려. 자물쇠의 모양 순서를 왼쪽부터 다시 봐.");
  const l=$("lock");l.classList.remove("shake");void l.offsetWidth;l.classList.add("shake");
 };
 window.scrollTo(0,0);
}
function solveCase(){
 const c=cur.c;
 let clean=!cur.hint;
 if(!cur.replay){S.log=S.log||[];S.log.push({id:c.id,d:today(),rm:(S.prog[c.id]&&S.prog[c.id].rm)||[]});if(S.log.length>200)S.log=S.log.slice(-200);S.solved[c.id]={date:today(),clean};delete S.prog[c.id];save()}
 else if(clean&&S.solved[c.id]&&!S.solved[c.id].clean){S.solved[c.id].clean=true;save()}
 showFile(c.id,true,clean);
}

// ───── 사건 파일 ─────
function showFile(id,fresh,cleanNow){
 const c=caseById(id),ch=chapterOf(c),rec=S.solved[id];
 const clean=fresh?cleanNow:(rec&&rec.clean);
 const nxt=caseById(id+1);
 let tail="";
 if(c.boss){tail=`<div class="badge"><div class="b">${ch.emoji}</div><div class="jua" style="font-size:22px">${esc(ch.badge)}</div><p class="small mut" style="margin:0">${ch.n}장을 모두 해결했어!</p></div>
 <div class="card"><h3>${ch.n<4?"다음 장 예고":"그리고…"}</h3><p style="margin:0">${esc(ch.teaser)}</p></div>`;}
 else if(nxt&&fresh){tail=`<p class="small mut">다음 사건 ‘${esc(nxt.title)}’은 내일 도착해.</p>`}
 root().innerHTML=top(`사건 파일`,true)+`<main class="wrap">
 <div class="file"><p class="small mut" style="margin:0">${ch.emoji} ${ch.n}장 · 사건 ${c.id}</p><h2>${esc(c.title)}</h2>
 <p>${esc(c.truth)}</p>
 <div><span class="stamp">해결 ${rec?prettyDate(rec.date):""}</span>${clean?'<span class="stamp sp">✨ 힌트 없이 해결</span>':""}</div></div>
 ${fresh?bubble(2,clean?"힌트 없이 풀었네! 반짝이 도장 꽝!":"사건 파일을 파일함에 넣었어. 오늘도 멋진 수사였어!"):""}
 ${tail}
 <div class="row" style="margin-top:14px"><button class="btn ghost" data-act="replay">다시 풀기</button><button class="btn gold" data-act="home">${fresh?"파일함에 넣고 끝!":"처음 화면"}</button></div>
 </main>`;
 wire();
 root().querySelector('[data-act="home"]').onclick=goHome;
 root().querySelector('[data-act="replay"]').onclick=()=>goCase(id,true);
 window.scrollTo(0,0);
}
function goFiles(){
 closeOv();cur=null;
 const html=CH.map(ch=>{const cs=CS.filter(c=>c.ch===ch.n);const all=cs.every(c=>isSolved(c.id));
  return `<div class="card"><h3>${ch.emoji} ${ch.n}장 ${esc(ch.title)}</h3><div class="fgrid">${cs.map(c=>{const s=S.solved[c.id];return `<button class="${s?"done":""}" data-id="${c.id}" ${s?"":"disabled"}>${c.id}<i>${s?(s.clean?"✨":"📁"):(c.boss?"👑":"🔒")}</i></button>`}).join("")}</div>
  <p class="small ${all?"":"mut"}" style="margin:10px 0 0">${all?`🏅 ${esc(ch.badge)} 획득!`:`${esc(ch.badge)}: 보스 사건을 풀면 받아`}</p></div>`}).join("");
 const clean=Object.values(S.solved).filter(s=>s.clean).length;
 const tips=S.tips.length?`<div class="card"><h3>📒 탐정 요령 수첩</h3>${S.tips.slice().reverse().map(x=>`<div class="tipcard" style="margin:8px 0 0"><p style="margin:0">${esc(x.t)}</p><small>${esc(x.c)}에서 배움 · ${prettyDate(x.d).slice(6)}</small></div>`).join("")}</div>`:`<div class="card"><h3>📒 탐정 요령 수첩</h3><p class="small mut" style="margin:0">틀렸던 방을 풀면 요령이 하나씩 여기에 쌓여.</p></div>`;
 root().innerHTML=top("사건 파일함",true)+`<main class="wrap"><p class="mut" style="margin-top:14px">해결한 사건 ${Object.keys(S.solved).length}개 · 반짝이 도장 ✨ ${clean}개 · 요령 ${S.tips.length}개</p>${tips}${html}</main>`;
 wire();
 root().querySelectorAll(".fgrid button.done").forEach(b=>b.onclick=()=>showFile(+b.dataset.id,false));
 window.scrollTo(0,0);
}

// ═════════ 퍼즐 엔진 ═════════
const ENG={};

// 고르기 (그래프·규칙 줄 포함)
ENG.choice=(el,r,api)=>{
 let h="";
 if(r.seq)h+=`<div class="seq">${r.seq.map(s=>`<span class="${s==="❓"?"qm":""}">${esc(s)}</span>`).join("")}</div>`;
 if(r.chart)h+=chartSvg(r.chart);
 h+=`<div class="q">${esc(r.q)}</div><div class="opts">${r.opts.map((o,i)=>`<button class="opt${o.length<=6?" big":""}" data-i="${i}">${esc(o)}</button>`).join("")}</div>`;
 el.innerHTML=h;
 el.querySelectorAll(".opt").forEach(b=>b.onclick=()=>{const i=+b.dataset.i;if(i===r.a){b.classList.add("ok");api.ok()}else{b.classList.add("no");api.no(undefined,r.opts[i])}});
};
function chartSvg(ch){
 const W=340,H=210,L=40,R=10,T=14,B=34,cols=["#2f6fd6","#e5a823","#c8382f"];
 const all=ch.series.flatMap(s=>s.vals);let mx=Math.max(...all),mn=ch.type==="bar"?0:Math.min(...all);
 if(ch.type!=="bar"){mn=Math.floor((mn-2)/5)*5;}
 mx=Math.ceil((mx+(ch.type==="bar"?5:2))/10)*10;if(ch.type!=="bar"&&mx-mn<10)mx=mn+10;
 const y=v=>T+(H-T-B)*(1-(v-mn)/(mx-mn)),n=ch.labels.length,cw=(W-L-R)/n;
 let g="";const step=(mx-mn)>=50?20:(mx-mn)>=20?5:2;
 for(let v=mn;v<=mx;v+=step)g+=`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="currentColor" stroke-opacity=".12"/><text x="${L-5}" y="${y(v)+4}" font-size="11" text-anchor="end" fill="currentColor" fill-opacity=".6">${v}</text>`;
 ch.labels.forEach((lb,i)=>g+=`<text x="${L+cw*i+cw/2}" y="${H-B+16}" font-size="11" text-anchor="middle" fill="currentColor">${esc(lb)}</text>`);
 if(ch.type==="bar"){const k=ch.series.length,bw=Math.min(22,(cw-8)/k);
  ch.series.forEach((s,si)=>s.vals.forEach((v,i)=>{const x=L+cw*i+cw/2-bw*k/2+bw*si;g+=`<rect x="${x}" y="${y(v)}" width="${bw-2}" height="${y(mn)-y(v)}" rx="3" fill="${cols[si]}"/><text x="${x+bw/2-1}" y="${y(v)-3}" font-size="10" text-anchor="middle" fill="currentColor">${v}</text>`}));}
 else ch.series.forEach((s,si)=>{const pts=s.vals.map((v,i)=>[L+cw*i+cw/2,y(v)]);g+=`<polyline points="${pts.map(p=>p.join(",")).join(" ")}" fill="none" stroke="${cols[si]}" stroke-width="3"/>`+pts.map((p,i)=>`<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${cols[si]}"/><text x="${p[0]}" y="${p[1]-8}" font-size="10" text-anchor="middle" fill="currentColor">${s.vals[i]}</text>`).join("")});
 g+=`<text x="6" y="12" font-size="11" fill="currentColor" fill-opacity=".6">(${esc(ch.unit)})</text>`;
 return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="그래프">${g}</svg><div class="legend">${ch.series.map((s,i)=>`<span><i style="background:${cols[i]}"></i>${esc(s.name)}</span>`).join("")}</div>`;
}

// 순서대로 누르기
ENG.order=(el,r,api)=>{
 const idx=r.items.map((_,i)=>i);let mix=shuffle(idx,r.items.length+r.title.length);
 if(mix.every((v,i)=>v===i))mix=mix.reverse();
 const picked=[];
 const draw=()=>{
  el.innerHTML=`<div class="q">${esc(r.q)}</div>
  <div class="picked">${picked.map(i=>`<button class="opt" data-p="${i}">${esc(r.items[i])}</button>`).join("")}${picked.length<idx.length?`<div class="slot">${picked.length+1}번째는 뭘까? 아래에서 눌러 봐</div>`:""}</div>
  <div class="opts">${mix.filter(i=>!picked.includes(i)).map(i=>`<button class="opt" data-i="${i}">${esc(r.items[i])}</button>`).join("")}</div>
  <div class="toolbar"><button class="btn ghost" data-act="clr">다시 고르기</button><button class="btn" data-act="chk" ${picked.length<idx.length?"disabled":""}>확인</button></div>`;
  el.querySelectorAll("[data-i]").forEach(b=>b.onclick=()=>{picked.push(+b.dataset.i);draw()});
  el.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{picked.splice(picked.indexOf(+b.dataset.p),1);draw()});
  el.querySelector('[data-act="clr"]').onclick=()=>{picked.length=0;draw()};
  el.querySelector('[data-act="chk"]').onclick=()=>{if(picked.every((v,i)=>v===i))api.ok();else{const k=picked.findIndex((v,i)=>v!==i);api.no(`${k+1}번째부터 순서가 달라. 글을 다시 읽어 봐.`,picked.map(i=>r.items[i]).join(" → "))}};
 };draw();
};

// 나누기 (사실/의견 등)
ENG.sort=(el,r,api)=>{
 const pick=r.items.map(()=>-1);
 const draw=()=>{
  el.innerHTML=`<div class="q">${esc(r.q)}</div>${r.items.map((it,i)=>`<div class="sortitem"><div>${esc(it[0])}</div><div class="row">${r.bins.map((b,j)=>`<button class="${pick[i]===j?"on":""}" data-i="${i}" data-j="${j}">${esc(b)}</button>`).join("")}</div></div>`).join("")}
  <div class="toolbar"><button class="btn" data-act="chk" ${pick.includes(-1)?"disabled":""}>확인</button></div>`;
  el.querySelectorAll("[data-j]").forEach(b=>b.onclick=()=>{pick[+b.dataset.i]=+b.dataset.j;draw()});
  el.querySelector('[data-act="chk"]').onclick=()=>{const bad=r.items.filter((it,i)=>pick[i]!==it[1]).length;bad?api.no(`${bad}개가 아직 제자리가 아니야. 다시 살펴봐.`,r.items.map((it,i)=>pick[i]!==it[1]?`‘${it[0]}’를 ${r.bins[pick[i]]}(으)로`:null).filter(Boolean).join(", ")):api.ok()};
 };draw();
};

// 강 건너기
ENG.river=(el,r,api)=>{
 const E=r.ents,byId={};E.forEach(e=>byId[e.id]=e);
 let st,hist;const reset=()=>{st={side:Object.fromEntries(E.map(e=>[e.id,0])),boat:0,in:[],n:0};hist=[]};reset();
 const ruleBroken=side=>{for(const ru of r.rules)for(const bank of [0,1]){const on=E.filter(e=>side[e.id]===bank);
  if(ru.t==="pair"){const has=id=>on.some(e=>e.id===id);if(has(ru.a)&&has(ru.b)&&!has(ru.g))return ru.msg}
  if(ru.t==="outnumber"){const a=on.filter(e=>e.g===ru.a).length,b=on.filter(e=>e.g===ru.b).length;if(b>0&&a>b)return ru.msg}}return null};
 const ent=(e,where)=>`<button class="ent" data-id="${e.id}" data-w="${where}">${e.e}<small>${esc(e.n)}</small></button>`;
 const draw=(msg)=>{
  const bank=b=>E.filter(e=>st.side[e.id]===b&&!st.in.includes(e.id)).map(e=>ent(e,"bank")).join("");
  el.innerHTML=`<div class="q">${esc(r.q)}</div>
  <div class="river"><div class="bank"><b>출발</b>${bank(0)}</div><div class="water ${st.boat?"R":"L"}"><div class="boat">${st.in.map(id=>ent(byId[id],"boat")).join("")||'<span class="small" style="color:#fff">⛵ 빈 배</span>'}</div><div class="count small" style="color:#fff">배는 ${st.boat?"건너편":"출발쪽"}</div></div><div class="bank"><b>건너편</b>${bank(1)}</div></div>
  <p class="count">건넌 횟수: ${st.n}번 · 배에는 ${r.cap}명까지</p>
  <div class="toolbar"><button class="btn ghost" data-act="reset">처음부터</button><button class="btn" data-act="go" ${st.in.length?"":"disabled"}>${st.boat?"⬅ 돌아가기":"건너기 ➡"}</button></div>
  ${msg?`<p class="small mut center">${esc(msg)}</p>`:""}`;
  el.querySelectorAll(".ent").forEach(b=>b.onclick=()=>{const id=b.dataset.id;
   if(b.dataset.w==="boat"){st.in=st.in.filter(x=>x!==id);return draw()}
   if(st.side[id]!==st.boat)return draw("배가 있는 쪽에서만 탈 수 있어.");
   if(st.in.length>=r.cap)return draw(`배에는 ${r.cap}명까지만 탈 수 있어.`);
   st.in.push(id);draw()});
  el.querySelector('[data-act="reset"]').onclick=()=>{reset();draw()};
  el.querySelector('[data-act="go"]').onclick=()=>{
   if(!st.in.some(id=>r.anyRow||byId[id].row))return draw("노를 저을 수 있는 사람이 타야 해.");
   const prev=JSON.stringify(st);const ns=JSON.parse(prev);ns.boat=1-st.boat;ns.in.forEach(id=>ns.side[id]=ns.boat);ns.in=[];ns.n++;
   const bad=ruleBroken(ns.side);
   if(bad){const mv=st.in.map(id=>byId[id].n).join("+")+(st.boat?" 돌아옴":" 건넘");st.in=[];api.no(bad+" 방금 움직임은 취소할게.",mv+" → "+bad);return draw()}
   st=ns;draw();
   if(E.every(e=>st.side[e.id]===1))setTimeout(api.ok,250);
  };
 };draw();
};

// 손전등 다리
ENG.bridge=(el,r,api)=>{
 let st;const reset=()=>{st={side:r.ppl.map(()=>0),torch:0,t:0,sel:[],log:[]}};reset();
 const draw=msg=>{
  const p=(i)=>`<button class="ent${st.sel.includes(i)?" sus":""}" data-i="${i}" style="${st.sel.includes(i)?"border-color:var(--gold);background:var(--goldbg)":""}">${r.ppl[i].e}<small>${esc(r.ppl[i].n)} ${r.ppl[i].t}분</small></button>`;
  const bank=b=>r.ppl.map((_,i)=>i).filter(i=>st.side[i]===b).map(p).join("");
  el.innerHTML=`<div class="q">${esc(r.q)}</div>
  <div class="river"><div class="bank" style="background:#ece3f5"><b>복도 입구</b>${bank(0)}${st.torch===0?'<div style="font-size:26px">🔦</div>':""}</div><div class="water" style="background:#2a2f45"><div class="count" style="color:#fff;font-size:28px">⏱<br>${st.t}<span class="small">/${r.limit}분</span></div></div><div class="bank" style="background:#ece3f5"><b>계단</b>${bank(1)}${st.torch===1?'<div style="font-size:26px">🔦</div>':""}</div></div>
  <p class="small mut center" style="margin:4px 0">손전등이 있는 쪽에서 1~2명을 골라 줘.</p>
  ${st.log.length?`<ol class="log">${st.log.map(l=>`<li>${esc(l)}</li>`).join("")}</ol>`:""}
  <div class="toolbar"><button class="btn ghost" data-act="reset">처음부터</button><button class="btn" data-act="go" ${st.sel.length?"":"disabled"}>${st.torch?"⬅ 돌아오기":"지나가기 ➡"}</button></div>
  ${msg?`<p class="small mut center">${esc(msg)}</p>`:""}`;
  el.querySelectorAll(".ent").forEach(b=>b.onclick=()=>{const i=+b.dataset.i;
   if(st.sel.includes(i)){st.sel=st.sel.filter(x=>x!==i);return draw()}
   if(st.side[i]!==st.torch)return draw("손전등이 있는 쪽 사람만 움직일 수 있어.");
   if(st.sel.length>=2)return draw("한 번에 둘까지만 지날 수 있어.");
   st.sel.push(i);draw()});
  el.querySelector('[data-act="reset"]').onclick=()=>{reset();draw()};
  el.querySelector('[data-act="go"]').onclick=()=>{
   const dt=Math.max(...st.sel.map(i=>r.ppl[i].t));st.t+=dt;
   st.log.push(st.sel.map(i=>r.ppl[i].n).join("+")+(st.torch?" 돌아옴":" 지나감")+` (${dt}분)`);
   st.sel.forEach(i=>st.side[i]=1-st.torch);st.torch=1-st.torch;st.sel=[];
   if(st.t>r.limit){api.no(`${st.t}분! ${r.limit}분이 넘어서 손전등이 꺼졌어. 처음부터 다시 해 보자.`,st.log.join(", ")+` → ${st.t}분`);reset();return draw()}
   draw();
   if(st.side.every(s=>s===1))setTimeout(api.ok,250);
  };
 };draw();
};

// 저울 (가벼운 것 1개 찾기)
ENG.scale=(el,r,api)=>{
 let st;const reset=()=>{st={pos:Array(r.n).fill(0),cand:[...Array(r.n).keys()],used:0,log:[],tilt:0,pick:-1,mode:"weigh",lastL:[],lastR:[]}};reset();
 const name=i=>"①②③④⑤⑥⑦⑧⑨⑩⑪⑫"[i];
 const draw=msg=>{
  const L=st.pos.map((p,i)=>p===1?i:-1).filter(i=>i>=0),R=st.pos.map((p,i)=>p===2?i:-1).filter(i=>i>=0);
  const pan=a=>a.map(i=>`<span>${r.e}<small style="font-size:11px;display:block;text-align:center">${name(i)}</small></span>`).join("");
  const showL=st.tilt?st.lastL:L,showR=st.tilt?st.lastR:R;
  el.innerHTML=`<div class="q">${esc(r.q)}</div>
  <div class="scalebox"><div class="beam"><div class="post"></div><div class="bar" style="transform:rotate(${st.tilt*8}deg)"></div>
  <div class="pan l" style="transform:translateY(${-st.tilt*12}px)">${pan(showL)}</div><div class="pan r" style="transform:translateY(${st.tilt*12}px)">${pan(showR)}</div></div>
  <p class="count" style="margin:4px 0">저울 남은 횟수: ${"⚖️".repeat(r.w-st.used)||"없음"}</p></div>
  ${st.mode==="weigh"?`<div class="seg3"><span><i style="background:var(--bluebg);border:1.5px solid var(--blue)"></i>한 번 누르면 왼쪽</span><span><i style="background:var(--goldbg);border:1.5px solid var(--gold)"></i>두 번 누르면 오른쪽</span><span>세 번 누르면 내려놓기</span></div>`:`<p class="small center" style="margin:4px 0"><b>범인 상자를 하나 눌러 줘.</b></p>`}
  <div class="coins">${st.pos.map((p,i)=>`<button class="coin ${st.mode==="weigh"?(p===1?"L":p===2?"R":""):(st.pick===i?"sus":"")}" data-i="${i}">${r.e}<small>${name(i)}</small></button>`).join("")}</div>
  ${st.log.length?`<ol class="log">${st.log.map(l=>`<li>${esc(l)}</li>`).join("")}</ol>`:""}
  ${st.mode==="weigh"?`<div class="toolbar"><button class="btn" data-act="weigh" ${st.used>=r.w?"disabled":""}>⚖️ 저울에 달기</button><button class="btn gold" data-act="mode">이거다! 고르기</button></div>`
   :`<div class="toolbar"><button class="btn ghost" data-act="mode">저울로 돌아가기</button><button class="btn gold" data-act="pick" ${st.pick<0?"disabled":""}>이 상자가 범인!</button></div>`}
  <div class="toolbar"><button class="btn ghost" data-act="reset">처음부터</button></div>
  ${msg?`<p class="small mut center">${esc(msg)}</p>`:""}`;
  el.querySelectorAll(".coin").forEach(b=>b.onclick=()=>{const i=+b.dataset.i;
   if(st.mode==="pick"){st.pick=i;return draw()}
   st.tilt=0;st.pos[i]=(st.pos[i]+1)%3;draw()});
  el.querySelector('[data-act="reset"]').onclick=()=>{reset();draw()};
  el.querySelector('[data-act="mode"]').onclick=()=>{st.mode=st.mode==="weigh"?"pick":"weigh";st.pick=-1;draw()};
  const w=el.querySelector('[data-act="weigh"]');if(w)w.onclick=()=>{
   if(!L.length||!R.length)return draw("양쪽 접시에 하나 이상씩 올려 줘.");
   if(L.length!==R.length)return draw("양쪽에 같은 개수를 올려야 공평하게 잴 수 있어.");
   const c=st.cand,inL=c.filter(i=>L.includes(i)),inR=c.filter(i=>R.includes(i)),off=c.filter(i=>!L.includes(i)&&!R.includes(i));
   // 가장 많은 후보가 남는 결과를 고른다 (같으면 평형 → 왼쪽 → 오른쪽)
   const opts=[[0,off],[1,inL],[-1,inR]].filter(o=>o[1].length).sort((a,b)=>b[1].length-a[1].length);
   const [res,keep]=opts[0];st.cand=keep;st.used++;
   st.tilt=res===1?1:res===-1?-1:0;st.lastL=L.slice();st.lastR=R.slice();
   const txt=res===0?"평평해":res===1?"왼쪽이 올라갔어 (왼쪽이 가벼워)":"오른쪽이 올라갔어 (오른쪽이 가벼워)";
   st.log.push(`${L.map(name).join("")} vs ${R.map(name).join("")} → ${txt}`);
   st.pos=st.pos.map(()=>0);
   draw(st.used>=r.w?"저울을 다 썼어. 이제 범인 상자를 골라 봐!":"");
   if(res===0)el.querySelector(".bar").style.transform="rotate(0deg)";
  };
  const pk=el.querySelector('[data-act="pick"]');if(pk)pk.onclick=()=>{
   const i=st.pick;
   if(st.cand.length===1&&st.cand[0]===i)return api.ok();
   const said=`${name(i)} 상자를 골랐어 (저울 ${st.used}번 쓰고${st.log.length?": "+st.log.join(" / "):""})`;
   if(!st.cand.includes(i))return api.no("저울 기록을 다시 봐. 그 상자는 아닌 것 같아.",said);
   if(st.used<r.w)return api.no("아직 확실하지 않아! 다른 상자일 수도 있어. 저울을 한 번 더 써 봐.",said);
   api.no("저울을 다 써서 확실히 알 수가 없어. ‘처음부터’를 누르고 다른 방법으로 재 볼까?",said);
  };
 };draw();
};

// 성냥개비
const SEG={0:"abcdef",1:"bc",2:"abdeg",3:"abcdg",4:"bcfg",5:"acdfg",6:"acdefg",7:"abc",8:"abcdefg",9:"abcdfg"};
const REV={};for(const k in SEG)REV[[...SEG[k]].sort().join("")]=k;
function eqStr(cs){let o="";for(const c of cs){if(c.t==="e"){o+="=";continue}const k=[...c.s].sort().join("");if(c.t==="d"){if(!(k in REV))return null;o+=REV[k]}else{if(k==="h")o+="-";else if(k==="hv")o+="+";else return null}}return o}
function eqValid(e){if(!e)return false;const m=e.match(/^(\d+)([+-])(\d+)=(\d+)$/);if(!m)return false;if(/^0\d/.test(m[1])||/^0\d/.test(m[3])||/^0\d/.test(m[4]))return false;return (m[2]==="+"?+m[1]+ +m[3]:+m[1]-+m[3])===+m[4]}
ENG.match=(el,r,api)=>{
 const parse=s=>[...s].map(ch=>/\d/.test(ch)?{t:"d",s:new Set(SEG[ch])}:ch==="+"?{t:"o",s:new Set(["h","v"])}:ch==="-"?{t:"o",s:new Set(["h"])}:{t:"e",s:new Set()});
 let cs=parse(r.eq),hold=null,busy=false;
 const GW=46,GAP=18,PAD=16,H=100;
 const seg={a:[0,0,40,0],b:[40,0,40,40],c:[40,40,40,80],d:[0,80,40,80],e:[0,40,0,80],f:[0,0,0,40],g:[0,40,40,40],h:[4,40,36,40],v:[20,22,20,58]};
 const draw=msg=>{
  const W=PAD*2+cs.length*GW+(cs.length-1)*GAP;let g="";
  cs.forEach((c,i)=>{const ox=PAD+i*(GW+GAP)+3,oy=10;
   if(c.t==="e"){g+=`<line x1="${ox+4}" y1="${oy+32}" x2="${ox+36}" y2="${oy+32}" stroke="#bbb" stroke-width="8" stroke-linecap="round"/><line x1="${ox+4}" y1="${oy+50}" x2="${ox+36}" y2="${oy+50}" stroke="#bbb" stroke-width="8" stroke-linecap="round"/>`;return}
   const names=c.t==="d"?"abcdefg":"hv";
   for(const sname of names){const p=seg[sname],x1=ox+p[0],y1=oy+p[1],x2=ox+p[2],y2=oy+p[3];
    const on=c.s.has(sname),isHold=hold&&hold.i===i&&hold.s===sname;
    if(on){g+=`<line class="st${isHold?" hold":""}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><circle class="head" cx="${x2}" cy="${y2}" r="5"/>`}
    else g+=`<line class="em${hold?" can":""}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
    g+=`<line class="hit" data-i="${i}" data-s="${sname}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`}});
  el.innerHTML=`<div class="q">${esc(r.q)}</div><svg class="matchsvg" viewBox="0 0 ${W} ${H}">${g}</svg>
  <p class="small mut center" style="margin:0">${hold?"이제 성냥을 놓을 빈 자리(점선)를 눌러.":"옮길 성냥개비를 하나 눌러."}</p>
  <div class="toolbar"><button class="btn ghost" data-act="reset">처음 모양으로</button></div>${msg?`<p class="small mut center">${esc(msg)}</p>`:""}`;
  el.querySelectorAll(".hit").forEach(h=>h.addEventListener("click",()=>{if(busy)return;const i=+h.dataset.i,s=h.dataset.s,on=cs[i].s.has(s);
   if(!hold){if(on){hold={i,s};draw()}return}
   if(hold.i===i&&hold.s===s){hold=null;return draw()}
   if(on){hold={i,s};return draw()}
   const prev=cs.map(c=>({t:c.t,s:new Set(c.s)}));cs[hold.i].s.delete(hold.s);cs[i].s.add(s);hold=null;
   const e=eqStr(cs);
   if(eqValid(e)){draw();setTimeout(api.ok,300);return}
   draw();busy=true;api.no(e?`${e} 는 맞는 식이 아니야. 되돌려 놓을게.`:"그런 숫자나 기호는 없어. 되돌려 놓을게.",e?`옮겨서 ${e} 를 만듦`:"옮겨서 숫자가 아닌 모양을 만듦");
   setTimeout(()=>{cs=prev;busy=false;draw()},1300);
  }));
  el.querySelector('[data-act="reset"]').onclick=()=>{cs=parse(r.eq);hold=null;busy=false;draw()};
 };draw();
};

// 지도
ENG.map=(el,r,api)=>{
 let sel=null;const cells=r.cells||{};
 const draw=()=>{
  let g="";for(let y=r.h-1;y>=0;y--)for(let x=0;x<r.w;x++){const k=x+","+y;g+=`<button data-x="${x}" data-y="${y}" class="${sel&&sel[0]===x&&sel[1]===y?"sel":""}" aria-label="${x},${y}">${cells[k]||(sel&&sel[0]===x&&sel[1]===y?"📍":"")}</button>`}
  el.innerHTML=`${r.steps?`<div class="steps">👣 ${esc(r.steps)}</div>`:""}${r.clues?`<ul class="clues">${r.clues.map(c=>`<li>${esc(c)}</li>`).join("")}</ul>`:""}
  <div class="q">${esc(r.q)}</div>
  <div style="position:relative;margin-top:30px"><div class="small mut" style="position:absolute;top:-24px;left:50%;transform:translateX(-50%)">⬆ 북쪽</div><div class="small mut" style="position:absolute;top:-24px;right:4px">➡ 동쪽</div>
  <div class="map" style="grid-template-columns:repeat(${r.w},1fr)">${g}</div></div>
  <div class="toolbar"><button class="btn" data-act="chk" ${sel?"":"disabled"}>여기야! 📍</button></div>`;
  el.querySelectorAll(".map button").forEach(b=>b.onclick=()=>{sel=[+b.dataset.x,+b.dataset.y];draw()});
  const off=()=>{const dx=sel[0]-r.ans[0],dy=sel[1]-r.ans[1];return "정답보다 "+[dx?(dx>0?"동쪽 ":"서쪽 ")+Math.abs(dx)+"칸":"",dy?(dy>0?"북쪽 ":"남쪽 ")+Math.abs(dy)+"칸":""].filter(Boolean).join("·")+" 떨어진 칸을 누름"};
  el.querySelector('[data-act="chk"]').onclick=()=>{if(sel[0]===r.ans[0]&&sel[1]===r.ans[1])api.ok();else api.no(r.steps?"발자국이 거기서 멈추지 않았어. 한 걸음씩 다시 따라가 봐.":"그 칸은 단서 하나를 어기고 있어. 단서를 하나씩 확인해 봐.",off())};
 };draw();
};

// 암호표
ENG.cipher=(el,r,api)=>{
 let ans="";
 const draw=msg=>{
  el.innerHTML=`<div class="note" style="margin-top:0"><b>읽는 법</b><p>${esc(r.rule)}</p></div>
  <div class="small mut">쪽지에 적힌 숫자</div><div class="code">${r.code.map(c=>`<span>${esc(c)}</span>`).join("")}</div>
  <table class="ctable"><tr><th></th>${r.table[0].map((_,j)=>`<th>${j+1}</th>`).join("")}</tr>${r.table.map((row,i)=>`<tr><th>${i+1}</th>${row.map(ch=>`<td><button data-c="${esc(ch)}">${esc(ch)}</button></td>`).join("")}</tr>`).join("")}</table>
  <div class="q">${esc(r.q)}</div><div class="answer">${esc(ans)||'<span class="small mut" style="letter-spacing:0">여기에 글자가 나타나</span>'}</div>
  <div class="toolbar"><button class="btn ghost" data-act="del">⌫ 한 글자 지우기</button><button class="btn" data-act="chk" ${ans?"":"disabled"}>확인</button></div>${msg?`<p class="small mut center">${esc(msg)}</p>`:""}`;
  el.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>{if([...ans].length<12){ans+=b.dataset.c;draw()}});
  el.querySelector('[data-act="del"]').onclick=()=>{ans=[...ans].slice(0,-1).join("");draw()};
  el.querySelector('[data-act="chk"]').onclick=()=>{if(ans===r.ans)api.ok();else{const n=[...r.ans].length;api.no([...ans].length!==n?`숫자가 ${r.code.length}개니까 글자도 ${n}개여야 해.`:"몇 글자가 달라. 숫자 하나하나를 표에서 다시 찾아봐.",ans)}};
 };draw();
};

// 추리 표
ENG.grid=(el,r,api)=>{
 const m=r.rows.map(()=>r.cols.map(()=>0)),sym=["","❌","⭕"];
 const draw=()=>{
  el.innerHTML=`<ul class="clues">${r.clues.map(c=>`<li>${esc(c)}</li>`).join("")}</ul><div class="q">${esc(r.q)}</div>
  <table class="lgrid"><tr><th></th>${r.cols.map(c=>`<th>${esc(c)}</th>`).join("")}</tr>${r.rows.map((rw,i)=>`<tr><th>${esc(rw)}</th>${r.cols.map((_,j)=>`<td><button data-i="${i}" data-j="${j}">${sym[m[i][j]]}</button></td>`).join("")}</tr>`).join("")}</table>
  <div class="toolbar"><button class="btn ghost" data-act="clr">모두 지우기</button><button class="btn" data-act="chk">확인</button></div>`;
  el.querySelectorAll("td button").forEach(b=>b.onclick=()=>{const i=+b.dataset.i,j=+b.dataset.j;m[i][j]=(m[i][j]+1)%3;b.textContent=sym[m[i][j]]});
  el.querySelector('[data-act="clr"]').onclick=()=>{m.forEach(row=>row.fill(0));draw()};
  el.querySelector('[data-act="chk"]').onclick=()=>{
   const o=m.map(row=>row.map((v,j)=>v===2?j:-1).filter(j=>j>=0));
   const said=r.rows.map((rw,i)=>rw+"="+(o[i].length?o[i].map(j=>r.cols[j]).join("/"):"?")).join(", ");
   if(o.some(a=>a.length!==1))return api.no("모든 줄에 ⭕를 딱 하나씩 그려 줘.",said);
   const p=o.map(a=>a[0]);if(new Set(p).size!==p.length)return api.no("한 칸에 두 사람이 들어갔어. 세로줄에도 ⭕는 하나씩이야.",said);
   if(p.every((v,i)=>v===r.sol[i]))api.ok();else api.no("단서 중에 어긋나는 게 있어. 하나씩 대어 봐.",said);
  };
 };draw();
};

// 공평하게 나누기
ENG.share=(el,r,api)=>{
 const toks=[];r.items.forEach((it,t)=>{for(let k=0;k<it.c;k++)toks.push({t,o:-1})});
 let who=0;
 const wsum=o=>toks.filter(x=>x.o===o).reduce((s,x)=>s+r.items[x.t].w,0);
 const draw=()=>{
  const tk=(x,i)=>`<button class="tok" data-i="${i}">${r.items[x.t].e}</button>`;
  el.innerHTML=`<div class="q">${esc(r.q)}</div>
  <div class="row" style="margin-bottom:6px"><span class="small">지금 담는 사람:</span>${r.who.map((p,i)=>`<button class="btn ${who===i?"":"ghost"}" style="flex:1;min-height:42px;padding:6px" data-w="${i}">${p.e} ${esc(p.n)}</button>`).join("")}</div>
  <div class="pool"><div class="small mut">아직 안 나눈 것 (누르면 ${esc(r.who[who].n)}에게)</div><div class="toks">${toks.map((x,i)=>x.o===-1?tk(x,i):"").join("")||'<span class="small mut">다 나눴어!</span>'}</div></div>
  <div class="people">${r.who.map((p,o)=>`<div class="pbox"><div class="who">${p.e} ${esc(p.n)}</div><div class="w">${wsum(o)}g</div><div class="toks">${toks.map((x,i)=>x.o===o?tk(x,i):"").join("")}</div></div>`).join("")}</div>
  <p class="small mut center" style="margin:0">${r.items.map(it=>`${it.e} ${esc(it.n)} 1개 = ${it.w}g`).join(" · ")}<br>바구니 속 과일을 누르면 다시 가운데로 돌아가.</p>
  <div class="toolbar"><button class="btn" data-act="chk" ${toks.some(x=>x.o===-1)?"disabled":""}>확인</button></div>`;
  el.querySelectorAll("[data-w]").forEach(b=>b.onclick=()=>{who=+b.dataset.w;draw()});
  el.querySelectorAll(".tok").forEach(b=>b.onclick=()=>{const x=toks[+b.dataset.i];x.o=x.o===-1?who:-1;draw()});
  el.querySelector('[data-act="chk"]').onclick=()=>{
   const a=wsum(0),b=wsum(1),said=r.who.map((p,o)=>p.n+" "+r.items.map((it,t)=>it.e+toks.filter(x=>x.o===o&&x.t===t).length).join("")+" ("+wsum(o)+"g)").join(", ");
   if(a!==b)return api.no(`${r.who[0].n} ${a}g, ${r.who[1].n} ${b}g. 아직 무게가 달라!`,said);
   if(r.eachType&&r.who.some((_,o)=>r.items.some((_,t)=>!toks.some(x=>x.o===o&&x.t===t))))return api.no(`무게는 같아! 그런데 둘 다 ${r.items.map(i=>i.n).join("와 ")}를 하나 이상씩 들어야 해.`,said);
   api.ok();
  };
 };draw();
};

// ───── 시작 ─────
window.QQ={get S(){return S},goHome,goCase,goFiles,showFile,openState,digitOf,lockOrder,reload(){load();goHome()},get cur(){return cur}};
goHome();
if("serviceWorker" in navigator&&location.protocol==="https:"){window.addEventListener("load",()=>{navigator.serviceWorker.register("sw.js").catch(()=>{})})}
})();
