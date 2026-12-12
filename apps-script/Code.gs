/**
 * 소글리쉬 주간 성적표
 * - 소담이 폰의 소글리쉬 앱이 단계를 마칠 때마다 기록을 보내면 아래 시트에 쌓아요.
 * - 매주 토요일 오전 9시에 월~금 출결과 점수를 이 스크립트 주인의 Gmail로 보내요.
 * 처음 한 번 setup 함수를 실행하고, 웹 앱으로 배포하면 끝이에요.
 */
var TZ = 'Asia/Seoul';
var SHEET_NAME = '소글리쉬 기록';
var HEAD = ['받은 시각', '수업 날짜', '한 날짜', 'Day', '주차', '주제', '단계', '점수', '틀린 것', '단계 수', '마친 단계 수'];
var STEP_NAME = { v: '기억하기(복습)', w: '단어 뜻', s: '발음', r: '읽기', m: '문장 순서', p: '복습 연습' };
var ORDER = ['v', 'w', 's', 'r', 'm'];
var WK = ['일', '월', '화', '수', '목', '금', '토'];

/** 처음 한 번 실행: 기록 시트를 만들고, 토요일 오전 9시 메일 예약을 걸고, 확인 메일을 보내요. */
function setup() {
  sheet_();
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'weeklyReport') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('weeklyReport').timeBased().onWeekDay(ScriptApp.WeekDay.SATURDAY).atHour(9).inTimezone(TZ).create();
  MailApp.sendEmail({
    to: Session.getEffectiveUser().getEmail(),
    subject: '[소글리쉬] 성적표 메일 준비 완료',
    htmlBody: '<p>소글리쉬 기록 시트를 만들었고, 매주 토요일 오전 9시에 소담이의 한 주 출결과 점수를 이 메일로 보내요.</p>' +
      '<p>기록 시트: <a href="' + SpreadsheetApp.openById(prop_('sheetId')).getUrl() + '">' + SHEET_NAME + '</a></p>'
  });
}

/** 앱이 보내는 기록을 받아요. */
function doPost(e) {
  try {
    var p = JSON.parse(e.postData.contents);
    if (!p || p.kid !== 'sodam' || !STEP_NAME[p.step]) return out_('skip');
    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      sheet_().appendRow([
        new Date(), s_(p.day, 10), s_(p.doneDay, 10), num_(p.lesson), num_(p.week), s_(p.theme, 40),
        s_(p.step, 2), num_(p.score), (p.wrong || []).slice(0, 20).map(function (x) { return s_(x, 80); }).join(' | '),
        num_(p.steps), num_(p.done)
      ]);
    } finally { lock.releaseLock(); }
    return out_('ok');
  } catch (err) {
    return out_('error');
  }
}
function doGet() { return out_('소글리쉬 기록 받는 곳이에요.'); }

/** 토요일 메일. 직접 실행하면 가장 최근 월~금 기준으로 바로 보내요. */
function weeklyReport() {
  var now = new Date();
  var fri = new Date(now.getTime());
  while (Number(Utilities.formatDate(fri, TZ, 'u')) !== 5) fri.setDate(fri.getDate() - 1); // u: 1=월 … 7=일
  var days = [];
  for (var k = 4; k >= 0; k--) { var d = new Date(fri.getTime()); d.setDate(d.getDate() - k); days.push(d); }
  var keys = days.map(function (d) { return Utilities.formatDate(d, TZ, 'yyyy-MM-dd'); });

  var rows = sheet_().getDataRange().getValues().slice(1);
  var byDay = {}, stepScores = {}, wrong = {}, practice = 0;
  keys.forEach(function (k) { byDay[k] = { steps: {}, total: 0, late: false, lesson: '', theme: '' }; });
  rows.forEach(function (r) {
    var day = fmt_(r[1]), done = fmt_(r[2]), step = String(r[6]), score = r[7];
    if (step === 'p') { if (done >= keys[0] && done <= fmt_(now)) practice++; return; }
    var b = byDay[day]; if (!b) return;
    b.steps[step] = (score === '' || score === null) ? 'ok' : Number(score);
    b.total = Math.max(b.total, Number(r[9]) || 0);
    b.lesson = r[3]; b.theme = r[5];
    if (done && done !== day) b.late = true;
    if (score !== '' && score !== null) (stepScores[step] = stepScores[step] || []).push(Number(score));
    String(r[8] || '').split(' | ').forEach(function (w) { if (w) wrong[w] = (wrong[w] || 0) + 1; });
  });

  var attend = 0, lateN = 0, partial = 0, absent = 0;
  var tr = keys.map(function (k, i) {
    var b = byDay[k], n = Object.keys(b.steps).length, need = b.total || 5, st, color;
    if (n && n >= need) { if (b.late) { st = '늦게 완료'; lateN++; color = '#8a6200'; } else { st = '출석'; attend++; color = '#13965a'; } }
    else if (n) { st = n + '/' + need + ' 단계만'; partial++; color = '#d63a3f'; }
    else { st = '안 함'; absent++; color = '#d63a3f'; }
    var sc = Object.keys(b.steps).map(function (s) { return b.steps[s]; }).filter(function (x) { return typeof x === 'number'; });
    var avg = sc.length ? Math.round(sc.reduce(function (a, c) { return a + c; }, 0) / sc.length) + '점' : '-';
    return '<tr><td>' + WK[Number(Utilities.formatDate(days[i], TZ, 'u')) % 7] + ' ' + Utilities.formatDate(days[i], TZ, 'M/d') + '</td><td>' +
      (b.lesson ? 'Day ' + b.lesson + ' · ' + esc_(b.theme) : '-') + '</td><td style="color:' + color + ';font-weight:700">' + st + '</td><td>' + avg + '</td></tr>';
  }).join('');

  var stepRows = ORDER.map(function (s) {
    var v = stepScores[s] || [];
    var a = v.length ? Math.round(v.reduce(function (x, y) { return x + y; }, 0) / v.length) : null;
    return { s: s, a: a };
  });
  var has = stepRows.filter(function (x) { return x.a !== null; });
  var low = has.slice().sort(function (x, y) { return x.a - y.a; })[0];
  var wrongTop = Object.keys(wrong).sort(function (a, b) { return wrong[b] - wrong[a]; }).slice(0, 12);

  var range = Utilities.formatDate(days[0], TZ, 'M/d') + '~' + Utilities.formatDate(days[4], TZ, 'M/d');
  var td = 'style="padding:6px 10px;border-bottom:1px solid #f1dbe3"';
  var html = '<div style="font-family:\'Noto Sans KR\',Apple SD Gothic Neo,sans-serif;color:#2a1f2b;max-width:560px">' +
    '<h2 style="color:#e8336f;margin:0 0 6px">소담이 이번 주 영어 (' + range + ')</h2>' +
    '<p style="margin:0 0 12px">출석 <b>' + attend + '일</b>' + (lateN ? ', 늦게 완료 ' + lateN + '일' : '') + (partial ? ', 일부만 ' + partial + '일' : '') + (absent ? ', 안 함 ' + absent + '일' : '') + ' / 5일' +
    (practice ? ' · 주말·자유 복습 ' + practice + '번' : '') + '</p>' +
    '<table style="border-collapse:collapse;width:100%;font-size:14px">' + tr.replace(/<td>/g, '<td ' + td + '>').replace(/<td style="/g, '<td ' + td.slice(0, -1) + ';') + '</table>' +
    '<h3 style="margin:18px 0 6px">단계별 평균 점수</h3><p style="margin:0">' +
    (has.length ? stepRows.map(function (x) { return STEP_NAME[x.s] + ' ' + (x.a === null ? '-' : x.a + '점'); }).join(' · ') : '이번 주 점수 기록이 없어요.') + '</p>' +
    (low && low.a < 90 ? '<p style="margin:8px 0 0">가장 약한 곳: <b>' + STEP_NAME[low.s] + '</b> (' + low.a + '점)</p>' : '') +
    '<h3 style="margin:18px 0 6px">이번 주에 틀린 것</h3><p style="margin:0">' +
    (wrongTop.length ? wrongTop.map(function (w) { return esc_(w) + (wrong[w] > 1 ? ' (' + wrong[w] + '번)' : ''); }).join(', ') : '없어요') + '</p>' +
    '<p style="color:#6b5a6e;font-size:12px;margin-top:18px">소글리쉬 앱 기록으로 자동으로 만든 메일이에요.</p></div>';

  MailApp.sendEmail({
    to: Session.getEffectiveUser().getEmail(),
    subject: '[소글리쉬] 소담이 주간 출결·성적 (' + range + ')',
    htmlBody: html
  });
}

function sheet_() {
  var id = prop_('sheetId'), ss;
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) { ss = SpreadsheetApp.create(SHEET_NAME); PropertiesService.getScriptProperties().setProperty('sheetId', ss.getId()); }
  var sh = ss.getSheets()[0];
  if (sh.getLastRow() === 0) { sh.appendRow(HEAD); sh.setFrozenRows(1); sh.getRange('B:C').setNumberFormat('@'); }
  return sh;
}
function prop_(k) { return PropertiesService.getScriptProperties().getProperty(k); }
function out_(t) { return ContentService.createTextOutput(t); }
function s_(v, n) { return String(v == null ? '' : v).slice(0, n).replace(/^[=+\-@]/, "'$&"); }
function num_(v) { return (typeof v === 'number' && isFinite(v)) ? v : ''; }
function fmt_(v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v || ''); }
function esc_(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
