/* ══════════════════════════════════════════════════════════════════════
   NEWNORMAL — 투자 일기 (nn-daily.js)

   무엇인가
     NOTES 안의 다섯 번째 칸. 오늘 배운 이론, 눈에 띈 경제 이슈,
     어떤 기업에 대한 생각 — 형식 없이 적는 공간이다.

   왜 새로 만들었나
     먼저 만든 일기(nn-diary.js)는 '오늘 무엇을 봤나 / 충동 / 행동' 처럼
     매매 충동을 다스리는 칸으로 짜여 있었다.
     쓰고 싶은 건 그게 아니라 그냥 자유로운 기록이었다.
     그래서 BOOKS·LEXICON 과 똑같은 자유 편집기를 쓰고,
     쓸모 있던 '달력' 하나만 위에 남겼다.

   어떻게 만들었나 — 엔진을 새로 짜지 않았다
     KnowledgeNotes 는 타입 문자열만 주면 무엇이든 담는다.
     (data[type] / groups[type] / activeIds[type] 세 칸만 있으면 된다)
     그래서 'daily' 라는 타입을 하나 더 만들고,
     index.html 에 #daily-editor-layout · #daily-sidebar-list · #daily-editor-main
     세 id 만 기존 칸과 똑같은 구조로 넣었다.

   ⚠ KnowledgeNotes.init() 은 저장본을 통째로 this.data 에 덮어쓰고
     (nn-core.js:1937) 기본 타입 보정은 books·lexicon·economics·media 넷뿐이다
     (nn-core.js:1979). 그래서 'daily' 칸은 **여기서 직접 마련**해 줘야 한다.

   날짜는 note.day 에 둔다 — note.date 를 쓰면 안 된다
     note.date 는 '고친 시각'이라 글을 손볼 때마다 값이 바뀐다.
     일기를 그걸로 달력에 꽂으면 어제 글이 오늘로 옮겨간다.
     그래서 'YYYY-MM-DD' 를 note.day 에 따로 박아 둔다.
     nn_knowledge_vault_v2 안에 같이 들어가므로 클라우드 동기화도 그대로 된다.

   로딩 순서: … → nn-backup.js → nn-wealth.js → nn-daily.js → nn-notes.js
   ══════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if(window.__nnDaily) return;

  var T = 'daily';
  var MIG = 'nn_daily_mig_v1';
  var cur = new Date();                       /* 달력이 보고 있는 달 */

  function KN(){ return window.KnowledgeNotes; }
  function pad(n){ return (n < 10 ? '0' : '') + n; }
  function ymd(d){ return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayStr(){ return ymd(new Date()); }

  /* ── 'daily' 칸 마련 ── */
  function ensureBucket(){
    var k = KN();
    if(!k || !k.data) return false;
    if(!k.data[T]) k.data[T] = [];
    if(!k.groups) k.groups = {};
    if(!k.groups[T]) k.groups[T] = [];
    if(!k.activeIds) k.activeIds = {};
    if(k.activeIds[T] === undefined) k.activeIds[T] = null;
    return true;
  }

  /* ── 옛 일기(nn_diary_v1)를 한 번만 옮겨 온다 ──
     구조화된 칸(봤다/충동/행동)을 문장으로 풀어 본문에 넣는다.
     원본은 지우지 않는다. 되돌릴 일이 있으면 백업에서 그대로 꺼낼 수 있다. */
  function migrate(){
    try{
      if(localStorage.getItem(MIG)) return;
      var raw = localStorage.getItem('nn_diary_v1');
      localStorage.setItem(MIG, '1');
      if(!raw) return;
      var o = JSON.parse(raw);
      if(!o || typeof o !== 'object') return;

      var k = KN(), days = Object.keys(o).sort(), n = 0;
      for(var i = 0; i < days.length; i++){
        var d = days[i], r = o[d];
        if(!r) continue;
        var body = '';
        if(r.saw && r.saw.length){
          body += '<p><b>오늘 무엇을 봤나</b></p><ul>';
          for(var j = 0; j < r.saw.length; j++) body += '<li>' + esc(r.saw[j]) + '</li>';
          body += '</ul>';
        }
        if(r.note)    body += '<p>' + esc(r.note).replace(/\n/g, '<br>') + '</p>';
        if(r.impulse) body += '<p><b>충동</b> · ' + esc(r.impulse) + '</p>';
        if(r.action)  body += '<p><b>행동</b> · ' + esc(r.action) + '</p>';
        if(!body) continue;

        /* 같은 id 가 이미 있으면 건너뛴다.
           다른 기기에서 옮긴 결과가 클라우드로 먼저 들어와 있을 수 있다. */
        var mid = 'note_mig_' + d.replace(/-/g, ''), dup = false;
        for(var q = 0; q < k.data[T].length; q++){ if(k.data[T][q].id === mid){ dup = true; break; } }
        if(dup) continue;

        k.data[T].push({
          id: mid,
          title: title(d),
          content: body,
          date: d.replace(/-/g, '.') + ' 00:00',
          day: d,
          groupId: null,
          icon: '📔'
        });
        n++;
      }
      if(n){ k.data[T].sort(byDayDesc); k.save(); }
    }catch(e){}
  }

  function esc(s){
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function title(d){
    var p = d.split('-');
    return p[0] + '년 ' + (+p[1]) + '월 ' + (+p[2]) + '일';
  }
  function byDayDesc(a, b){ return String(b.day || '').localeCompare(String(a.day || '')); }

  /* ── 날짜 → 글 ── */
  function notes(){ var k = KN(); return (k && k.data && k.data[T]) || []; }
  function byDay(){
    var m = {}, a = notes();
    for(var i = 0; i < a.length; i++){
      var d = a[i].day;
      if(d && !m[d]) m[d] = a[i];
    }
    return m;
  }

  /* 그날 글을 연다. 없으면 만든다. */
  function open(day){
    var k = KN();
    if(!k) return;
    ensureBucket();
    var hit = byDay()[day];
    if(hit){ k.select(T, hit.id); paint(); return; }

    var note = {
      id: 'note_' + Date.now(),
      title: title(day),
      content: '',
      date: day.replace(/-/g, '.') + ' 00:00',
      day: day,
      groupId: null,
      icon: '📔'
    };
    k.data[T].unshift(note);
    k.data[T].sort(byDayDesc);
    k.save();
    k.select(T, note.id);
    paint();
  }

  /* 사이드바의 '+ 새 페이지' 로 만든 글에는 day 가 없다. 오늘로 채워 준다. */
  function stampNew(){
    var a = notes(), touched = false;
    for(var i = 0; i < a.length; i++){
      if(!a[i].day){ a[i].day = todayStr(); touched = true; }
    }
    if(touched){ var k = KN(); if(k){ a.sort(byDayDesc); k.save(); } }
  }

  /* ── 달력 ──
     예전 것은 정사각형 칸에 숫자와 점만 찍는 수준이라 너무 단조로웠다.
     지금은 한 장의 카드로 묶고, 칸 안에 그날 글 제목까지 보여 준다. */
  var MON = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE',
             'JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];

  /* 오늘(또는 어제)부터 거꾸로 며칠 연달아 썼나 */
  function streak(map){
    var d = new Date(), n = 0;
    if(!map[ymd(d)]) d.setDate(d.getDate() - 1);   /* 오늘 아직 안 썼으면 어제부터 */
    while(map[ymd(d)]){ n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  function paint(){
    var box = document.getElementById('dlCal');
    if(!box) return;
    stampNew();

    var y = cur.getFullYear(), m = cur.getMonth();
    var lead = new Date(y, m, 1).getDay();
    var days = new Date(y, m + 1, 0).getDate();
    var map = byDay(), t = todayStr(), i;
    var st = streak(map), total = notes().length;

    var h = '<div class="dl-head">'
      + '<div class="dl-mrow">'
      +   '<button type="button" class="dl-nav" data-go="-1" aria-label="이전 달">‹</button>'
      +   '<span class="dl-y">' + y + '</span>'
      +   '<span class="dl-mon">' + MON[m] + '</span>'
      +   '<button type="button" class="dl-nav" data-go="1" aria-label="다음 달">›</button>'
      +   '<button type="button" class="dl-today" data-d="' + t + '">'
      +     (map[t] ? '오늘 글 열기' : '＋ 오늘 쓰기') + '</button>'
      + '</div>'
      + '<div class="dl-stats">'
      +   '<span class="dl-st"><b>' + monthCount(y, m, map) + '</b>일 이 달</span>'
      +   (st ? '<span class="dl-st dl-fire"><b>' + st + '</b>일 연속</span>' : '')
      +   '<span class="dl-st"><b>' + total + '</b>편 전체</span>'
      + '</div></div>';

    h += '<div class="dl-grid">';
    var wd = ['일','월','화','수','목','금','토'];
    for(i = 0; i < 7; i++){
      h += '<div class="dl-wd' + (i === 0 ? ' sun' : (i === 6 ? ' sat' : '')) + '">' + wd[i] + '</div>';
    }
    for(i = 0; i < lead; i++) h += '<div class="dl-pad"></div>';
    for(i = 1; i <= days; i++){
      var d = y + '-' + pad(m + 1) + '-' + pad(i);
      var note = map[d], dow = (lead + i - 1) % 7;
      var cls = 'dl-day';
      if(note) cls += ' has';
      if(d === t) cls += ' today';
      if(d > t)  cls += ' future';
      if(dow === 0) cls += ' sun';
      if(dow === 6) cls += ' sat';
      h += '<button type="button" class="' + cls + '" data-d="' + d + '"'
         + (note ? ' title="' + escAttr(note.title || '') + '"' : '') + '>'
         + '<span class="dl-n">' + i + '</span>'
         + (note && preview(note) ? '<span class="dl-t">' + esc(preview(note)) + '</span>' : '')
         + (d === t ? '<span class="dl-badge">오늘</span>' : '')
         + '</button>';
    }
    box.innerHTML = h + '</div>';
  }

  /* 칸 안에 보여 줄 한 줄.
     제목이 '2026년 9월 12일' 뿐이면 날짜가 이미 칸에 적혀 있으니 군더더기다.
     그럴 땐 본문 첫 글자들을 대신 보여 준다. 그것도 없으면 왼쪽 색 띠만 남긴다. */
  function preview(note){
    var t = String(note.title || '');
    var m = t.match(/^\d{4}년\s*\d{1,2}월\s*\d{1,2}일\s*(.*)$/);
    var rest = m ? (m[1] || '') : t;
    if(rest.trim()) return cut(rest, 26);
    var body = String(note.content || '')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ').trim();
    return body ? cut(body, 26) : '';
  }
  function cut(s, n){ return s.length > n ? s.slice(0, n) + '…' : s; }
  function escAttr(s){ return esc(s).replace(/"/g, '&quot;'); }

  function monthCount(y, m, map){
    var p = y + '-' + pad(m + 1) + '-', n = 0;
    for(var k in map) if(map.hasOwnProperty(k) && k.indexOf(p) === 0) n++;
    return n;
  }

  function bind(){
    var box = document.getElementById('dlCal');
    if(!box || box.__nnBound) return;
    box.__nnBound = true;
    box.addEventListener('click', function(e){
      var t = e.target;
      while(t && t !== box && !t.getAttribute) t = t.parentNode;
      while(t && t !== box && !t.hasAttribute('data-d') && !t.hasAttribute('data-go')) t = t.parentNode;
      if(!t || t === box) return;
      if(t.hasAttribute('data-go')){
        cur = new Date(cur.getFullYear(), cur.getMonth() + (+t.getAttribute('data-go')), 1);
        paint();
        return;
      }
      open(t.getAttribute('data-d'));
    });
  }

  /* 글을 지우거나 새로 만들면 달력도 다시 그린다 */
  function hookRender(){
    var k = KN();
    if(!k || k.renderSidebar.__nnDailyWrapped) return;
    var orig = k.renderSidebar;
    var wrapped = function(type){
      var r = orig.apply(this, arguments);
      if(type === T) setTimeout(paint, 0);
      return r;
    };
    wrapped.__nnDailyWrapped = true;
    k.renderSidebar = wrapped;
  }

  function boot(){
    var tries = 0;
    (function wait(){
      if(KN() && KN().data){
        ensureBucket();
        migrate();
        hookRender();
        bind();
        paint();
        return;
      }
      if(++tries > 60) return;
      setTimeout(wait, 200);
    })();
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.__nnDaily = { open: open, paint: paint, type: T, today: todayStr };
})();

/* ── 스타일 — 파일이 직접 주입 (nn-style.css 순서 불변) ── */
(function(){
  'use strict';
  if(document.getElementById('nnDailyCss')) return;
  var C = '194,160,232', H = '#c2a0e8';   /* 일기 색 — HOLDINGS 가 비운 보라 */
  var CSS = [
  /* ══ ① 머리글을 다른 칸과 똑같이 ══
     nn-style.css 에 #page-books·#page-economics… 를 줄줄이 적어 놓은 규칙이 둘 있는데
     (L3214 아이브로우 / L3299 위 여백) 나중에 만든 #page-daily 는 거기 없어서
     혼자 위로 붙고 영문 글자도 작고 얇았다. 같은 값을 여기서 그대로 준다.
     ⚠ nn-style.css 를 고치지 않는다 — 규칙 순서가 바뀌면 안 되는 파일이다. */
  '#page-daily > div:first-child{padding-top:94px!important}',
  '#page-daily > div > div:first-child{font-size:13.5px!important;font-weight:700!important;',
  '  letter-spacing:.35em!important;margin-bottom:.2rem!important;opacity:1!important;',
  '  color:#ddc6f5!important;',
  '  text-shadow:0 2px 6px rgba(0,0,0,.9),0 0 16px rgba(' + C + ',.5)!important}',
  /* 영문 부제목 — 복제본이 ECONOMICS 초록을 들고 오므로 일기 보라로 덮는다 */
  '#page-daily > div:first-child > p:first-of-type:not(.hold-desc){color:#d8c4f0!important;font-weight:600!important;',
  '  text-shadow:0 1px 5px rgba(0,0,0,.9)!important;opacity:1!important}',

  /* ══ ② 달력 ══ */
  /* 폭은 아래 패널과 똑같이 — 양 끝이 한 줄로 떨어져야 정돈돼 보인다 */
  '.dl-cal{max-width:none;margin:48px 0 30px;font-family:\'Pretendard\',sans-serif;',
  '  border-radius:16px;padding:18px 20px 20px;',
  '  background:linear-gradient(180deg,rgba(' + C + ',.07),rgba(10,8,14,.5));',
  '  border:1px solid rgba(' + C + ',.26);',
  '  box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 18px 40px -26px rgba(' + C + ',.8)}',

  '.dl-head{margin-bottom:16px}',
  '.dl-mrow{display:flex;align-items:center;gap:9px;flex-wrap:wrap}',
  '.dl-nav{width:28px;height:28px;border-radius:9px;cursor:pointer;line-height:1;',
  '  background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.14);',
  '  color:rgba(255,255,255,.7);font-size:16px;transition:.15s;flex-shrink:0}',
  '.dl-nav:hover{background:rgba(' + C + ',.2);border-color:rgba(' + C + ',.6);color:' + H + ';',
  '  box-shadow:0 0 14px -4px ' + H + '}',
  '.dl-y{font-family:\'Bebas Neue\',sans-serif;font-size:25px;letter-spacing:.06em;',
  '  color:#fff;line-height:1}',
  '.dl-mon{font-family:\'Bebas Neue\',sans-serif;font-size:14px;letter-spacing:.22em;',
  '  color:' + H + ';text-shadow:0 0 12px rgba(' + C + ',.55);line-height:1;padding-top:3px}',
  '.dl-today{margin-left:auto;cursor:pointer;font-size:12px;font-weight:700;padding:7px 15px;',
  '  border-radius:999px;color:' + H + ';background:rgba(' + C + ',.14);',
  '  border:1px solid rgba(' + C + ',.5);transition:.16s;font-family:inherit;white-space:nowrap}',
  '.dl-today:hover{background:rgba(' + C + ',.3);border-color:' + H + ';color:#fff;',
  '  box-shadow:0 0 20px -5px ' + H + '}',
  '.dl-stats{display:flex;gap:16px;flex-wrap:wrap;margin-top:11px;',
  '  padding-top:11px;border-top:1px solid rgba(255,255,255,.08)}',
  '.dl-st{font-size:11.5px;color:rgba(255,255,255,.45);letter-spacing:.01em}',
  '.dl-st b{font-family:\'Bebas Neue\',sans-serif;font-size:16px;letter-spacing:.04em;',
  '  color:rgba(255,255,255,.92);margin-right:3px}',
  '.dl-fire b{color:' + H + ';text-shadow:0 0 10px rgba(' + C + ',.6)}',

  '.dl-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}',
  '.dl-wd{text-align:center;font-size:10.5px;font-weight:600;letter-spacing:.06em;',
  '  color:rgba(255,255,255,.3);padding-bottom:5px}',
  '.dl-wd.sun{color:rgba(255,140,140,.5)}',
  '.dl-wd.sat{color:rgba(140,180,255,.5)}',
  '.dl-pad{min-height:66px}',

  '.dl-day{position:relative;min-height:66px;display:flex;flex-direction:column;',
  '  align-items:flex-start;gap:3px;cursor:pointer;border-radius:10px;padding:7px 8px;',
  '  background:rgba(255,255,255,.028);border:1px solid rgba(255,255,255,.06);',
  '  font-family:inherit;text-align:left;overflow:hidden;transition:.15s}',
  '.dl-n{font-family:\'Bebas Neue\',sans-serif;font-size:14px;letter-spacing:.04em;',
  '  color:rgba(255,255,255,.5);line-height:1}',
  '.dl-day.sun .dl-n{color:rgba(255,150,150,.62)}',
  '.dl-day.sat .dl-n{color:rgba(150,185,255,.62)}',
  '.dl-day.future{opacity:.55}',
  '.dl-day.future:hover{opacity:1}',
  '.dl-day:hover{background:rgba(' + C + ',.15);border-color:rgba(' + C + ',.55);',
  '  transform:translateY(-2px);opacity:1;',
  '  box-shadow:0 10px 22px -12px ' + H + '}',
  '.dl-day:hover .dl-n{color:#fff}',

  /* 글이 있는 날 — 왼쪽에 색 띠 + 제목 미리보기 */
  '.dl-day.has{background:rgba(' + C + ',.12);border-color:rgba(' + C + ',.34)}',
  '.dl-day.has .dl-n{color:#fff;font-weight:600}',
  '.dl-day.has::before{content:"";position:absolute;left:0;top:6px;bottom:6px;width:3px;',
  '  border-radius:0 3px 3px 0;background:' + H + ';box-shadow:0 0 9px rgba(' + C + ',.9)}',
  '.dl-t{font-size:11px;line-height:1.3;color:rgba(255,255,255,.62);',
  '  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;',
  '  word-break:break-all}',
  '.dl-day.has:hover .dl-t{color:rgba(255,255,255,.92)}',

  /* 오늘 */
  '.dl-day.today{border-color:rgba(255,255,255,.5)}',
  '.dl-day.today .dl-n{color:#fff;font-weight:700}',
  '.dl-badge{position:absolute;right:6px;top:6px;font-size:8.5px;font-weight:700;',
  '  letter-spacing:.06em;color:rgba(10,8,14,.9);background:rgba(255,255,255,.88);',
  '  border-radius:4px;padding:1px 5px;line-height:1.4}',

  /* ══ ③ 첫 화면(흰 배경) 모드 ══ */
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .dl-cal{',
  '  background:linear-gradient(180deg,rgba(255,255,255,.82),rgba(255,255,255,.62));',
  '  border-color:rgba(138,106,36,.34);',
  '  box-shadow:inset 0 1px 0 rgba(255,255,255,.9),0 16px 34px -26px rgba(60,45,20,.6)}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .dl-mon{color:#7b4fb0;text-shadow:none}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .dl-nav{color:var(--lp-ink2);',
  '  background:rgba(0,0,0,.04);border-color:rgba(138,106,36,.3)}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .dl-today{color:#6c41a0;',
  '  background:rgba(' + C + ',.22);border-color:rgba(124,80,176,.55)}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .dl-fire b{color:#7b4fb0;text-shadow:none}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .dl-stats{border-top-color:rgba(138,106,36,.25)}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .dl-y{color:var(--lp-ink)}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .dl-wd{color:var(--lp-ink3)}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .dl-st{color:var(--lp-ink3)}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .dl-st b{color:var(--lp-ink)}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .dl-day{background:rgba(0,0,0,.035);',
  '  border-color:rgba(138,106,36,.2)}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .dl-day .dl-n{color:var(--lp-ink2)}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .dl-day.has{background:rgba(' + C + ',.22);',
  '  border-color:rgba(' + C + ',.6)}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .dl-day.has .dl-n,',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .dl-t{color:var(--lp-ink)}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .dl-badge{color:#fff;background:rgba(40,30,20,.85)}',

  /* ══ ④ '새 페이지 추가' 가 안 보이던 문제 ══
     nn-style.css L2559 가 흰 패널용 색(#333·12px·500)을 !important 로 전역에 박아
     큰 흰 패널 위에서 글씨가 묻혔다. 지식 칸 안에서만 또렷하게 올린다. */
  '.kn-pane .add-page-btn{font-size:13px!important;font-weight:700!important;',
  '  color:#1b1b1f!important;background:rgba(0,0,0,.055)!important;',
  '  border:1px dashed rgba(0,0,0,.36)!important;padding:12px 13px!important;',
  '  letter-spacing:.01em!important}',
  '.kn-pane .add-page-btn:hover{background:rgba(0,0,0,.1)!important;color:#000!important;',
  '  border-color:rgba(0,0,0,.6)!important}',
  '.kn-pane .add-group-btn{font-size:12.5px!important;font-weight:700!important;',
  '  color:#8a6a24!important;border-color:rgba(138,106,36,.75)!important}',

  '@media (max-width:760px){',
  '  .dl-cal{max-width:none;padding:14px 13px 15px}',
  '  .dl-grid{gap:3px}',
  '  .dl-day,.dl-pad{min-height:46px}',
  '  .dl-t{display:none}',
  '  .dl-today{margin-left:0;width:100%;text-align:center;margin-top:4px}',
  '}'
  ].join('');
  /* ══ ECONOMICS 칸의 모양을 통째로 물려받는다 ══
     nn-style.css 는 #economics-editor-layout · #page-economics 를 20여 군데에서 따로 꾸민다
     (흰 패널 기둥 · 목록 스크롤 · 그룹 머리 · 부제목 색 · 모바일 …).
     #page-daily 는 그 어느 목록에도 없어서 패널 폭·여백이 혼자 달랐다.
     그래서 불러온 스타일시트를 훑어 economics 규칙을 daily 로 바꿔 한 벌 더 만든다.
     ECONOMICS 쪽 디자인을 나중에 고쳐도 일기가 저절로 따라간다.
     ⚠ 이 복제본을 먼저 넣고, 위의 일기 전용 규칙(보라 색 등)을 **뒤에** 넣어야 색이 안 섞인다. */
  function splitSel(t){
    var out = [], depth = 0, cur = '';
    for(var i = 0; i < t.length; i++){
      var ch = t.charAt(i);
      if(ch === '(') depth++;
      else if(ch === ')') depth--;
      if(ch === ',' && depth === 0){ out.push(cur); cur = ''; } else cur += ch;
    }
    if(cur) out.push(cur);
    return out;
  }
  var RX = /#economics-editor-layout|#page-economics/;
  function swap(sel){
    return sel.replace(/#economics-editor-layout/g, '#daily-editor-layout')
              .replace(/#page-economics/g, '#page-daily');
  }
  function walk(rules, acc){
    for(var i = 0; i < rules.length; i++){
      var r = rules[i];
      if(r.type === 1 && r.selectorText && RX.test(r.selectorText)){
        var keep = splitSel(r.selectorText).filter(function(x){ return RX.test(x); });
        if(keep.length) acc.push(keep.map(function(x){ return swap(x.trim()); }).join(',') + '{' + r.style.cssText + '}');
      } else if(r.type === 4 && r.cssRules){
        var inner = [];
        walk(r.cssRules, inner);
        if(inner.length) acc.push('@media ' + r.conditionText + '{' + inner.join('') + '}');
      }
    }
  }
  var clone = [];
  for(var si = 0; si < document.styleSheets.length; si++){
    var sh = document.styleSheets[si], rs = null;
    try{ rs = sh.cssRules; }catch(e){ rs = null; }   /* 다른 도메인(구글 폰트)은 읽을 수 없다 */
    if(rs) walk(rs, clone);
  }
  if(clone.length){
    var c = document.createElement('style');
    c.id = 'nnDailyClone'; c.textContent = clone.join('\n');
    document.head.appendChild(c);
  }

  var s = document.createElement('style');
  s.id = 'nnDailyCss'; s.textContent = CSS;
  document.head.appendChild(s);
})();

/* ══════════════════════════════════════════════════════════════════════
   그날의 시장 — 일기 본문 위에 붙는 매크로 지표 카드 (2026-09-21)

   무엇을 보여 주나
     나스닥 · S&P500 · 코스피 · 미 10년물 · 원/달러 · WTI 유가 · 금 · 비트코인
     8개를 제목 바로 밑에 카드로 띄운다.

   ⚠ '박제'가 핵심이다
     오늘 글을 열면 실시간으로 받아 note.market 에 저장한다(5분마다 새로).
     날짜가 지나면 더 이상 받지 않고 **그때 저장한 값을 그대로** 보여 준다.
     지난 날의 시세를 나중에 소급해 만들 수는 없으므로(무료 API 한계),
     그날 일기를 한 번도 안 열었으면 그날 시세는 비어 있다 — 그렇다고 솔직히 표시한다.
     note.market 은 nn_knowledge_vault_v2 안에 들어가므로 클라우드 동기화도 된다.

   어디서 받나 — 사이트가 이미 쓰는 경로만 쓴다
     ① 프록시(Worker, 매크로 탭에서 설정) /quote?us=…&crypto=btc  +  /kr
        ^IXIC ^GSPC ^TNX KRW=X CL=F GC=F 를 한 번에
     ② 못 받은 칸만 보충
        비트코인 → CoinGecko  /  금 → CoinGecko PAXG(금 1온스 토큰)  /  환율 → open.er-api
        나머지 → FMP 키가 있으면 FMP
   ══════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if(window.__nnDailyMarket) return;

  var T = 'daily', FRESH = 5 * 60 * 1000;
  var ITEMS = [
    {k:'ixic', lb:'나스닥',     en:'NASDAQ',   sym:'^IXIC', dec:2},
    {k:'spx',  lb:'S&P 500',   en:'S&P500',   sym:'^GSPC', dec:2},
    {k:'kospi',lb:'코스피',     en:'KOSPI',    kr:true,     dec:2},
    {k:'tnx',  lb:'미 10년물',  en:'US 10Y',   sym:'^TNX',  dec:3, suf:'%'},
    {k:'krw',  lb:'원/달러',    en:'USD/KRW',  sym:'KRW=X', dec:1, suf:'원'},
    {k:'wti',  lb:'WTI 유가',   en:'CRUDE',    sym:'CL=F',  dec:2, pre:'$'},
    {k:'gold', lb:'금',         en:'GOLD',     sym:'GC=F',  dec:1, pre:'$'},
    {k:'btc',  lb:'비트코인',   en:'BITCOIN',  btc:true,    dec:0, pre:'$'}
  ];
  var FMP = {ixic:'^IXIC', spx:'^GSPC', tnx:'^TNX', wti:'CLUSD', gold:'GCUSD'};

  function KN(){ return window.KnowledgeNotes; }
  function ls(k){ try{ return (localStorage.getItem(k) || '').trim(); }catch(e){ return ''; } }
  function worker(){ return ls('nn_worker_url').replace(/\/+$/, ''); }
  function pad(n){ return (n < 10 ? '0' : '') + n; }
  function ymd(d){ return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function num(v){ v = (typeof v === 'string') ? parseFloat(v) : v; return (v == null || isNaN(v)) ? null : Number(v); }

  function get(url, ms){
    return new Promise(function(res){
      var done = false, t = setTimeout(function(){ if(!done){ done = true; res(null); } }, ms || 7000);
      fetch(url).then(function(r){ return r.ok ? r.json() : null; })
        .then(function(j){ if(!done){ done = true; clearTimeout(t); res(j); } })
        .catch(function(){ if(!done){ done = true; clearTimeout(t); res(null); } });
    });
  }

  /* ── 실시간으로 받기 ──
     opts.spark : 홈 QUICK GLANCE(nn-glance.js)용 — 칸마다 최근 30거래일 종가(s)도 함께 돌려준다.
                  일기 박제(note.market)는 이 옵션을 쓰지 않는다 → 저장 크기 그대로.
                  코스피 흐름은 Worker 가 야후 ^KS11 로 주고, 값 자체는 지금처럼 /kr(네이버)을 쓴다. */
  function fetchLive(opts){
    opts = opts || {};
    var out = {}, W = worker(), jobs = [], SP = !!opts.spark, ks = null;
    function put(k, p, c, s){
      p = num(p); c = num(c);
      if(p == null || p <= 0) return;
      if(k === 'tnx' && p > 20) p = p / 10;        /* 일부 소스는 42.5 처럼 10배로 준다 */
      out[k] = {p: p, c: c};
      if(SP) spark(k, s);
    }
    function spark(k, s){
      if(!out[k] || !Array.isArray(s)) return;
      var a = s.map(num).filter(function(v){ return v != null && v > 0; });
      if(k === 'tnx') a = a.map(function(v){ return v > 20 ? v / 10 : v; });
      if(a.length >= 3) out[k].s = a.slice(-30);
    }
    /* ── 52주 고점 · 저점 (2026-12-21) — 홈 QUICK GLANCE 의 '52주 고점 −N%' 한 줄용 · spark 와 같이 opts.spark 일 때만 ──
       Worker /quote 의 미국 쪽(야후 1년 일봉)은 hi52 · lo52 를 '1년 종가의 최고 · 최저'로 이미 준다 → 추가 호출 없음.
       비트코인은 /quote 암호화폐 쪽 hi52 가 '24시간 고가'라 쓰지 않고, 야후 BTC-USD 1년 일봉 값을 같이 묻는다.
       코스피 값은 네이버, 고점은 야후 ^KS11 · 원/달러 값은 환율 한 곳(__nnFx), 고점은 야후 KRW=X 로 서로 출처가 다르다
       → 지금 값이 고점보다 크면 고점을 지금 값으로 맞춘다(신고가로 읽힌다). 일기 박제(note.market)에는 넣지 않는다 */
    /* 언제 값인가 (2026-12-24 · Worker v23) — 홈 보드가 '장중 · 12/23 종가'를 적는 데만 쓴다. 일기에는 넣지 않는다(opts.spark 일 때만) */
    function when(k, q){ if(SP && out[k] && q && q.t > 0) out[k].w = {t: q.t, ss: q.ss || null, gz: q.gz, op: q.op == null ? null : q.op}; }
    function range(k, q){
      if(!out[k] || !q) return;
      var h = num(q.hi52), l = num(q.lo52);
      if(k === 'tnx'){ if(h != null && h > 20) h = h / 10; if(l != null && l > 20) l = l / 10; }
      if(h != null && h > 0) out[k].h = h;
      if(l != null && l > 0) out[k].l = l;
    }

    if(W){
      var syms = ITEMS.filter(function(x){ return x.sym; }).map(function(x){ return x.sym; });
      if(SP) syms.push('^KS11', 'BTC-USD');
      jobs.push(get(W + '/quote?us=' + encodeURIComponent(syms.join(',')) + '&crypto=btc').then(function(d){
        if(!d) return;
        var us = d.us || {}, cr = d.crypto || {};
        ITEMS.forEach(function(x){ if(x.sym && us[x.sym]){ put(x.k, us[x.sym].price, us[x.sym].chg, us[x.sym].spark); if(SP) range(x.k, us[x.sym]); when(x.k, us[x.sym]); } });
        if(cr.btc) put('btc', cr.btc.price, cr.btc.chg, cr.btc.spark);
        else if(SP && us['BTC-USD']) put('btc', us['BTC-USD'].price, us['BTC-USD'].chg, us['BTC-USD'].spark);   /* 암호화폐 쪽이 막히면 야후 값으로 */
        if(SP && us['BTC-USD']) range('btc', us['BTC-USD']);
        if(SP && us['^KS11']) ks = us['^KS11'];
      }));
      jobs.push(get(W + '/kr').then(function(d){
        if(d && d.kospi){ put('kospi', d.kospi.price, d.kospi.chg); when('kospi', d.kospi); }
      }));
    }

    return Promise.all(jobs).then(function(){
      if(ks){
        if(!out.kospi){ put('kospi', ks.price, ks.chg, ks.spark); when('kospi', ks); }   /* 네이버가 안 되면 야후 값으로 */
        else spark('kospi', ks.spark);
        range('kospi', ks);
      }
      var more = [];
      if(!out.btc || !out.gold){
        more.push(get('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,pax-gold&vs_currencies=usd&include_24hr_change=true').then(function(d){
          if(!d) return;
          if(!out.btc && d.bitcoin) put('btc', d.bitcoin.usd, d.bitcoin.usd_24h_change);
          if(!out.gold && d['pax-gold']){ put('gold', d['pax-gold'].usd, d['pax-gold'].usd_24h_change); if(out.gold) out.gold.via = 'PAXG'; }
        }));
      }
      /* 원/달러는 MACRO · ASSETS 와 같은 값을 쓴다 — 아래 '환율 한 곳(__nnFx)'. 흐름(30일)만 Worker 값을 둔다 (2026-12-20) */
      if(window.__nnFx){
        more.push(window.__nnFx.get(false).then(function(fx){
          var u = fx && fx.pairs && fx.pairs.usdkrw;
          if(!u || !(u.p > 0)) return;
          var s = out.krw && out.krw.s, kh = out.krw && out.krw.h, kl = out.krw && out.krw.l;
          out.krw = {p: u.p, c: (u.c == null ? null : u.c)};
          if(s) out.krw.s = s;
          if(kh) out.krw.h = kh;
          if(kl) out.krw.l = kl;
          if(u.src === 'ecb') out.krw.via = 'ECB';          /* Worker 없이 유럽중앙은행 하루 1번 값 */
          else if(u.src === 'er') out.krw.via = '일 1회';
        }));
      } else if(!out.krw){
        more.push(get('https://open.er-api.com/v6/latest/USD').then(function(d){
          if(d && d.rates && d.rates.KRW) put('krw', d.rates.KRW, null);
        }));
      }
      var key = ls('nn_fmp_key');
      if(key){
        Object.keys(FMP).forEach(function(k){
          if(out[k]) return;
          more.push(get('https://financialmodelingprep.com/stable/quote?symbol=' + encodeURIComponent(FMP[k]) + '&apikey=' + encodeURIComponent(key)).then(function(d){
            var o = Array.isArray(d) ? d[0] : d;
            if(!o) return;
            var c = (o.changePercentage != null) ? o.changePercentage : o.changesPercentage;
            put(k, (o.price != null ? o.price : o.close), c);
          }));
        });
      }
      return Promise.all(more);
    }).then(function(){ return out; });
  }

  /* ── 그리기 ── */
  function fmt(x, v){
    if(!v || v.p == null) return '—';
    var s = v.p.toLocaleString('en-US', {minimumFractionDigits: x.dec, maximumFractionDigits: x.dec});
    return (x.pre || '') + s + (x.suf ? '<small>' + x.suf + '</small>' : '');
  }
  function chg(v){
    if(!v || v.c == null) return '<span class="dm-c dm-flat">&nbsp;</span>';
    var up = v.c > 0, dn = v.c < 0;
    return '<span class="dm-c ' + (up ? 'dm-up' : (dn ? 'dm-dn' : 'dm-flat')) + '">'
      + (up ? '▲ ' : (dn ? '▼ ' : '')) + (v.c > 0 ? '+' : '') + v.c.toFixed(2) + '%</span>';
  }
  function when(ms){
    var d = new Date(ms), wd = ['일','월','화','수','목','금','토'][d.getDay()];
    return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate()) + ' (' + wd + ') '
      + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function html(note, state){
    var m = note.market, today = ymd(new Date()), day = note.day || today;
    var h = '<div class="dm-h"><span class="dm-t">MARKET SNAPSHOT</span>';
    if(m && m.at) h += '<span class="dm-at">' + (day === today ? '' : '그날 박제된 시세 · ') + when(m.at) + ' 기준</span>';
    if(day === today){
      h += '<button type="button" class="dm-rf" title="지금 시세로 다시 받기">'
         + (state === 'busy' ? '받는 중…' : '↻ 새로 받기') + '</button>';
    }
    h += '</div>';

    if(!m || !m.items){
      var msg = day > today ? '아직 오지 않은 날입니다. 그날 이 글을 열면 시세가 자동으로 기록됩니다.'
              : (day < today ? '이 날은 시세가 기록되지 않았습니다. 시세는 <b>그날 일기를 열 때</b> 자동으로 박제됩니다.'
              : (state === 'busy' ? '오늘 시세를 받아오는 중입니다…' : '시세를 받지 못했습니다. ↻ 를 눌러 다시 시도해 보세요.'));
      return h + '<div class="dm-empty">' + msg + '</div>';
    }

    h += '<div class="dm-g">';
    ITEMS.forEach(function(x){
      var v = m.items[x.k];
      h += '<div class="dm-k' + (v && (v.p != null || v.c != null) ? '' : ' dm-none') + '">'
        + '<div class="dm-l"><span>' + x.lb + '</span><i>' + (v && v.via ? v.via : x.en) + '</i></div>'
        + '<div class="dm-v">' + fmt(x, v) + '</div>' + chg(v) + '</div>';
    });
    h += '</div>';
    var miss = ITEMS.filter(function(x){ return !(m.items[x.k] && m.items[x.k].p != null); });
    if(miss.length && day === today && !worker()){
      h += '<div class="dm-hint">' + miss.map(function(x){ return x.lb; }).join(' · ')
         + ' 는 <b>매크로 탭에서 프록시(Worker)</b>를 연결하면 채워집니다.</div>';
    }
    return h;
  }

  /* ── 편집기에 붙이기 ── */
  var busy = false;
  function mount(){
    var k = KN();
    if(!k || !k.activeIds) return;
    backfill();
    var id = k.activeIds[T];
    var note = id ? (k.data[T] || []).filter(function(n){ return n.id === id; })[0] : null;
    var area = document.querySelector('#daily-editor-main .editor-scroll-area');
    if(!note || !area) return;

    var box = area.querySelector('.dl-mkt');
    if(!box){
      box = document.createElement('div');
      box.className = 'dl-mkt';
      var title = area.querySelector('.note-title-input');
      area.insertBefore(box, title ? title.nextSibling : area.firstChild);
      box.addEventListener('click', function(e){
        var t = e.target;
        if(t && t.classList && t.classList.contains('dm-rf')) refresh(true);
      });
    }
    box.setAttribute('data-note', note.id);
    box.innerHTML = html(note, busy ? 'busy' : '');

    var today = ymd(new Date());
    if((note.day || today) === today && (!note.market || !note.market.at || Date.now() - note.market.at > FRESH)) refresh(false);
  }

  function refresh(force){
    if(busy) return;
    var k = KN(), id = k && k.activeIds && k.activeIds[T];
    if(!id) return;
    busy = true;
    var box = document.querySelector('#daily-editor-main .dl-mkt');
    if(box){ var b = box.querySelector('.dm-rf'); if(b) b.textContent = '받는 중…'; }
    fetchLive().then(function(items){
      busy = false;
      var note = (k.data[T] || []).filter(function(n){ return n.id === id; })[0];
      if(!note) return;
      var got = Object.keys(items).length;
      if(got){
        /* 이번에 못 받은 칸은 먼저 받아 둔 값을 남긴다 */
        var prev = (note.market && note.market.items) || {};
        Object.keys(prev).forEach(function(x){ if(!items[x]) items[x] = prev[x]; });
        note.market = {at: Date.now(), items: items};
        try{ k.save(); }catch(e){}
      }
      var b2 = document.querySelector('#daily-editor-main .dl-mkt');
      if(b2 && b2.getAttribute('data-note') === id) b2.innerHTML = html(note, '');
    });
  }

  /* 옛 구조화 일기(nn_diary_v1)가 잡아 둔 등락률을 옮겨 온 글에 붙인다 — 한 번만 */
  function backfill(){
    try{
      if(localStorage.getItem('nn_daily_mkt_mig_v1')) return;
      var k = KN(), raw = localStorage.getItem('nn_diary_v1');
      /* 옛 일기를 옮겨 오는 쪽(위 migrate)이 아직 안 끝났으면 다음 기회에 — 순서가 보장되지 않는다 */
      if(!k || !k.data[T] || !k.data[T].length) return;
      localStorage.setItem('nn_daily_mkt_mig_v1', '1');
      if(!raw) return;
      var o = JSON.parse(raw), n = 0;
      k.data[T].forEach(function(note){
        var r = o && note.day && o[note.day], m = r && r.market;
        if(!m || note.market || typeof m !== 'object') return;
        var items = {};
        ['kospi','spx','ixic'].forEach(function(x){ var c = num(m[x]); if(c != null) items[x] = {p: null, c: c}; });
        if(Object.keys(items).length){ note.market = {at: m.at || Date.parse(note.day + 'T16:00:00'), items: items}; n++; }
      });
      if(n) k.save();
    }catch(e){}
  }

  function hook(){
    var k = KN();
    if(!k || !k.renderEditor || k.renderEditor.__nnMktWrapped) return !!(k && k.renderEditor);
    var orig = k.renderEditor;
    var wrapped = function(type){
      var r = orig.apply(this, arguments);
      if(type === T) setTimeout(mount, 0);
      return r;
    };
    wrapped.__nnMktWrapped = true;
    k.renderEditor = wrapped;
    return true;
  }

  (function wait(n){
    if(hook()){ backfill(); return; }
    if(n > 60) return;
    setTimeout(function(){ wait(n + 1); }, 200);
  })(0);

  window.__nnDailyMarket = { mount: mount, refresh: refresh, fetch: fetchLive, items: ITEMS };
})();

(function(){
  'use strict';
  if(document.getElementById('nnDailyMktCss')) return;
  var CSS = [
  /* 편집기 바탕이 흰색이라 카드는 어둡게 — 숫자가 한눈에 튀어 보이게 */
  '.dl-mkt{margin:14px 0 18px;border-radius:14px;padding:14px 16px 13px;',
  '  background:linear-gradient(135deg,#17131f 0%,#0d0c12 100%);',
  '  border:1px solid rgba(194,160,232,.38);font-family:\'Pretendard\',sans-serif;',
  '  box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 12px 28px -16px rgba(30,15,60,.75)}',
  '.dm-h{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:11px}',
  '.dm-t{font-family:\'Bebas Neue\',sans-serif;font-size:14px;letter-spacing:.24em;',
  '  color:#c2a0e8;text-shadow:0 0 10px rgba(194,160,232,.55)}',
  '.dm-at{font-size:11px;color:rgba(255,255,255,.5);letter-spacing:.02em}',
  '.dm-rf{margin-left:auto;cursor:pointer;font-family:inherit;font-size:11px;font-weight:700;',
  '  padding:5px 11px;border-radius:999px;color:#d8c4f0;background:rgba(194,160,232,.12);',
  '  border:1px solid rgba(194,160,232,.45);transition:.15s}',
  '.dm-rf:hover{background:rgba(194,160,232,.26);color:#fff}',
  '.dm-g{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}',
  '.dm-k{background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.08);',
  '  border-radius:10px;padding:9px 11px 8px;min-width:0}',
  '.dm-k.dm-none{opacity:.45}',
  '.dm-l{display:flex;align-items:baseline;justify-content:space-between;gap:6px}',
  '.dm-l span{font-size:11.5px;font-weight:600;color:rgba(255,255,255,.72);white-space:nowrap}',
  '.dm-l i{font-style:normal;font-family:\'Bebas Neue\',sans-serif;font-size:10px;',
  '  letter-spacing:.12em;color:rgba(255,255,255,.3);white-space:nowrap}',
  '.dm-v{font-family:\'Bebas Neue\',sans-serif;font-size:24px;letter-spacing:.03em;',
  '  color:#fff;line-height:1.1;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '.dm-v small{font-size:13px;margin-left:2px;color:rgba(255,255,255,.55)}',
  '.dm-c{display:block;font-size:11.5px;font-weight:700;margin-top:1px;font-variant-numeric:tabular-nums}',
  '.dm-up{color:#4ade80}',
  '.dm-dn{color:#ff5b5b}',
  '.dm-flat{color:rgba(255,255,255,.4)}',
  '.dm-empty{font-size:12.5px;line-height:1.6;color:rgba(255,255,255,.62);padding:6px 2px}',
  '.dm-empty b,.dm-hint b{color:#d8c4f0}',
  '.dm-hint{margin-top:9px;font-size:11px;color:rgba(255,255,255,.45)}',
  '@media (max-width:760px){',
  '  .dm-g{grid-template-columns:repeat(2,1fr)}',
  '  .dm-v{font-size:21px}',
  '}'
  ].join('');
  var s = document.createElement('style');
  s.id = 'nnDailyMktCss'; s.textContent = CSS;
  document.head.appendChild(s);
})();

/* ══════════════════════════════════════════════════════════════════════
   일기 목록 — 카드 갤러리 (2026-09-21)

   달력 밑 흰 패널을 글 목록 대신 **카드 격자**로 보여 준다.
     전체 · N   [최신순] [월별 보기 ▾] [필터 ▾]            🔍
     ┌ 표지 ┐ ┌ 표지 ┐ ┌ 표지 ┐ ┌ 표지 ┐
     제목 두 줄 / 날짜 · 글자 수 · 나스닥 등락

   표지 — 본문에 이미지가 있으면 첫 이미지를, 없으면 날짜로 만든 표지를 쓴다.
          (그날 시세가 박제돼 있으면 표지 위에 나스닥 등락 배지)

   ⚠ 글을 편집 중일 때(activeIds.daily 가 있을 때)는 원래 목록을 그대로 둔다.
     편집 화면 왼쪽의 좁은 목록 자리에 카드 격자는 맞지 않는다.
     KnowledgeNotes.renderSidebar 가 원래 목록을 그린 **뒤에** 갈아 끼우므로
     엔진 쪽 코드는 건드리지 않는다.
   ══════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if(window.__nnDailyGallery) return;

  var T = 'daily', PAGE = 24;
  var st = { sort: 'new', month: '', filter: '', q: '', open: false, shown: PAGE };
  var MON = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];

  function KN(){ return window.KnowledgeNotes; }
  function pad(n){ return (n < 10 ? '0' : '') + n; }
  function ymd(d){ return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }
  function text(html){
    return String(html || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ')
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  }
  function firstImg(html){
    var m = String(html || '').match(/<img[^>]+src=["']([^"']+)["']/i);
    return m ? m[1] : '';
  }
  /* 제목이 날짜뿐이면 본문 첫 문장을 제목처럼 쓴다 */
  function heading(n){
    var t = String(n.title || '').trim();
    var only = /^\d{4}년\s*\d{1,2}월\s*\d{1,2}일\s*$/.test(t);
    if(t && !only) return t;
    var b = text(n.content);
    return b ? (b.length > 60 ? b.slice(0, 60) + '…' : b) : (t || '제목 없음');
  }
  function when(day){
    if(!day) return '';
    var t = ymd(new Date()), y = new Date(); y.setDate(y.getDate() - 1);
    if(day === t) return '오늘';
    if(day === ymd(y)) return '어제';
    var p = day.split('-'), thisYear = String(new Date().getFullYear()) === p[0];
    return (thisYear ? '' : p[0] + '년 ') + (+p[1]) + '월 ' + (+p[2]) + '일';
  }
  function nasdaq(n){
    var it = n.market && n.market.items && n.market.items.ixic;
    return (it && it.c != null) ? Number(it.c) : null;
  }

  function list(){
    var k = KN(), a = ((k && k.data && k.data[T]) || []).slice();
    var q = st.q.trim().toLowerCase();
    a = a.filter(function(n){
      if(st.month && String(n.day || '').slice(0, 7) !== st.month) return false;
      if(st.filter === 'img' && !firstImg(n.content)) return false;
      if(st.filter === 'mkt' && !(n.market && n.market.items)) return false;
      if(st.filter === 'empty' && text(n.content)) return false;
      if(q && (String(n.title || '') + ' ' + text(n.content)).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    a.sort(function(x, y){
      var c = String(y.day || '').localeCompare(String(x.day || ''));
      return st.sort === 'new' ? c : -c;
    });
    return a;
  }

  function months(){
    var k = KN(), seen = {}, out = [];
    ((k && k.data && k.data[T]) || []).forEach(function(n){
      var m = String(n.day || '').slice(0, 7);
      if(m && !seen[m]){ seen[m] = 1; out.push(m); }
    });
    return out.sort().reverse();
  }

  function cover(n){
    var img = firstImg(n.content), d = String(n.day || '').split('-'), c = nasdaq(n);
    var h = '<div class="dg-cv">';
    if(img){
      h += '<img src="' + esc(img) + '" alt="" loading="lazy">';
    } else {
      var dt = n.day ? new Date(+d[0], +d[1] - 1, +d[2]) : null;
      h += '<div class="dg-gen">'
        + '<span class="dg-gm">' + (dt ? MON[dt.getMonth()] + ' · ' + d[0] : '') + '</span>'
        + '<span class="dg-gd">' + (dt ? +d[2] : '—') + '</span>'
        + '<span class="dg-gw">' + (dt ? ['SUN','MON','TUE','WED','THU','FRI','SAT'][dt.getDay()] : '') + '</span>'
        + '</div>';
    }
    h += '<span class="dg-badge">📔</span>';
    if(c != null){
      h += '<span class="dg-mk ' + (c >= 0 ? 'up' : 'dn') + '">NASDAQ ' + (c >= 0 ? '▲ +' : '▼ ') + c.toFixed(2) + '%</span>';
    }
    return h + '</div>';
  }

  function card(n){
    var len = text(n.content).length;
    return '<div class="dg-card" data-id="' + esc(n.id) + '" tabindex="0">'
      + cover(n)
      + '<div class="dg-t">' + esc(heading(n)) + '</div>'
      + '<div class="dg-meta"><span>' + esc(when(n.day)) + '</span>'
      +   '<i></i><span>' + (len ? len.toLocaleString() + '자' : '빈 글') + '</span>'
      + '</div>'
      + '<button type="button" class="dg-del" data-del="' + esc(n.id) + '" title="삭제">✕</button>'
      + '</div>';
  }

  function render(){
    var k = KN(), host = document.getElementById('daily-sidebar-list');
    if(!k || !host) return;
    if(k.activeIds && k.activeIds[T]){ document.getElementById('daily-editor-layout').classList.remove('dg-on'); return; }
    document.getElementById('daily-editor-layout').classList.add('dg-on');

    var all = ((k.data && k.data[T]) || []).length, a = list();
    var ms = months(), mLabel = st.month ? (+st.month.slice(5)) + '월 · ' + st.month.slice(0, 4) : '월별 보기';
    var fLabel = {img:'사진 있는 글', mkt:'시세 박제된 글', empty:'빈 글'}[st.filter] || '필터';

    var h = '<div class="dg-top">'
      + '<div class="dg-h">전체 · ' + a.length + (a.length !== all ? '<small> / ' + all + '</small>' : '') + '</div>'
      + '<div class="dg-srch' + (st.open ? ' on' : '') + '">'
      +   '<input type="text" class="dg-q" placeholder="제목·본문 검색" value="' + esc(st.q) + '">'
      +   '<button type="button" class="dg-sbtn" data-act="search" aria-label="검색">'
      +     '<svg viewBox="0 0 20 20" width="20" height="20"><circle cx="8.5" cy="8.5" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M13 13l4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
      +   '</button></div></div>'
      + '<div class="dg-bar">'
      +   '<button type="button" class="dg-chip" data-act="sort">⇅ ' + (st.sort === 'new' ? '최신순' : '오래된순') + '</button>'
      +   '<span class="dg-sep"></span>'
      +   '<label class="dg-chip dg-sel' + (st.month ? ' on' : '') + '">' + mLabel + ' ▾'
      +     '<select data-act="month"><option value="">전체 기간</option>'
      +     ms.map(function(m){ return '<option value="' + m + '"' + (m === st.month ? ' selected' : '') + '>' + m.slice(0, 4) + '년 ' + (+m.slice(5)) + '월</option>'; }).join('')
      +     '</select></label>'
      +   '<label class="dg-chip dg-sel' + (st.filter ? ' on' : '') + '">' + fLabel + ' ☰'
      +     '<select data-act="filter"><option value="">전체</option>'
      +     '<option value="img"' + (st.filter === 'img' ? ' selected' : '') + '>사진 있는 글</option>'
      +     '<option value="mkt"' + (st.filter === 'mkt' ? ' selected' : '') + '>시세 박제된 글</option>'
      +     '<option value="empty"' + (st.filter === 'empty' ? ' selected' : '') + '>아직 비어 있는 글</option>'
      +     '</select></label>'
      +   ((st.month || st.filter || st.q) ? '<button type="button" class="dg-reset" data-act="reset">초기화</button>' : '')
      + '</div>';

    if(!a.length){
      h += '<div class="dg-empty">' + (all ? '조건에 맞는 일기가 없습니다.'
         : '아직 쓴 일기가 없습니다.<br>위 달력의 <b>＋ 오늘 쓰기</b>를 눌러 첫 글을 시작해 보세요.') + '</div>';
    } else {
      h += '<div class="dg-grid">' + a.slice(0, st.shown).map(card).join('') + '</div>';
      if(a.length > st.shown) h += '<button type="button" class="dg-more" data-act="more">더 보기 (' + (a.length - st.shown) + ')</button>';
    }
    host.innerHTML = h;
  }

  function bind(){
    var host = document.getElementById('daily-sidebar-list');
    if(!host || host.__dgBound) return !!host;
    host.__dgBound = true;
    host.addEventListener('click', function(e){
      var k = KN(); if(!k || (k.activeIds && k.activeIds[T])) return;
      var t = e.target;
      while(t && t !== host && !(t.getAttribute && (t.getAttribute('data-act') || t.getAttribute('data-del') || t.classList.contains('dg-card')))) t = t.parentNode;
      if(!t || t === host) return;
      var act = t.getAttribute('data-act');
      if(t.getAttribute('data-del')){
        e.stopPropagation();
        k.delete(T, t.getAttribute('data-del'), e);
        return;
      }
      if(act === 'sort'){ st.sort = st.sort === 'new' ? 'old' : 'new'; render(); return; }
      if(act === 'more'){ st.shown += PAGE; render(); return; }
      if(act === 'reset'){ st.month = ''; st.filter = ''; st.q = ''; st.open = false; st.shown = PAGE; render(); return; }
      if(act === 'search'){
        st.open = !st.open; if(!st.open) st.q = '';
        render();
        if(st.open){ var q = host.querySelector('.dg-q'); if(q) q.focus(); }
        return;
      }
      if(t.classList.contains('dg-card')){
        k.select(T, t.getAttribute('data-id'));
        var ed = document.getElementById('daily-editor-layout');
        if(ed) try{ ed.scrollIntoView({behavior:'smooth', block:'start'}); }catch(x){}
      }
    });
    host.addEventListener('change', function(e){
      var a = e.target.getAttribute && e.target.getAttribute('data-act');
      if(a === 'month'){ st.month = e.target.value; st.shown = PAGE; render(); }
      if(a === 'filter'){ st.filter = e.target.value; st.shown = PAGE; render(); }
    });
    host.addEventListener('input', function(e){
      if(!e.target.classList.contains('dg-q')) return;
      st.q = e.target.value;
      var pos = e.target.selectionStart;
      render();
      var q = host.querySelector('.dg-q');
      if(q){ q.focus(); try{ q.setSelectionRange(pos, pos); }catch(x){} }
    });
    host.addEventListener('keydown', function(e){
      if(e.key === 'Enter' && e.target.classList && e.target.classList.contains('dg-card')){
        e.target.click();
      }
    });
    return true;
  }

  function hook(){
    var k = KN();
    if(!k || !k.renderSidebar) return false;
    if(!k.renderSidebar.__dgWrapped){
      var orig = k.renderSidebar;
      var w = function(type){
        var r = orig.apply(this, arguments);
        if(type === T){ bind(); render(); }
        return r;
      };
      w.__dgWrapped = true;
      /* 앞서 감싼 표시(달력 다시 그리기)도 그대로 물려준다 */
      w.__nnDailyWrapped = orig.__nnDailyWrapped;
      k.renderSidebar = w;
    }
    bind(); render();
    return true;
  }

  (function wait(n){
    if(hook()) return;
    if(n > 60) return;
    setTimeout(function(){ wait(n + 1); }, 200);
  })(0);

  window.__nnDailyGallery = { render: render, state: st };
})();

(function(){
  'use strict';
  if(document.getElementById('nnDailyGalCss')) return;
  var L = '#daily-editor-layout.dg-on';
  var CSS = [
  /* 흰 패널 높이를 1100px 고정에서 내용만큼으로 — 카드 수에 따라 자란다 */
  L + '{height:auto!important;max-height:none!important}',
  L + ' .editor-sidebar{height:auto!important;min-height:420px;padding:26px 28px 30px!important;overflow:visible!important}',
  L + ' .editor-sidebar-list{height:auto!important;max-height:none!important;overflow:visible!important;padding:0!important}',
  L + ' .add-group-btn{display:none!important}',

  '.dg-top{display:flex;align-items:center;gap:12px;margin-bottom:14px}',
  '.dg-h{font-family:\'Pretendard\',sans-serif;font-size:24px;font-weight:800;color:#141417;letter-spacing:-.02em}',
  '.dg-h small{font-size:15px;font-weight:600;color:#9a9aa3}',
  '.dg-srch{margin-left:auto;display:flex;align-items:center;gap:6px}',
  '.dg-q{width:0;opacity:0;padding:0;border:1px solid transparent;border-radius:999px;',
  '  font-family:inherit;font-size:13px;color:#141417;background:#f4f3f7;transition:.2s;outline:none}',
  '.dg-srch.on .dg-q{width:220px;opacity:1;padding:8px 14px;border-color:rgba(0,0,0,.12)}',
  '.dg-sbtn{width:38px;height:38px;border-radius:50%;border:none;background:transparent;cursor:pointer;',
  '  color:#141417;display:flex;align-items:center;justify-content:center;transition:.15s}',
  '.dg-sbtn:hover{background:#f1eff6}',

  '.dg-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:22px}',
  '.dg-chip{position:relative;display:inline-flex;align-items:center;gap:5px;cursor:pointer;',
  '  font-family:\'Pretendard\',sans-serif;font-size:13px;font-weight:600;color:#2a2a30;',
  '  background:#f1f0f5;border:1px solid transparent;border-radius:999px;padding:8px 14px;transition:.15s}',
  '.dg-chip:hover{background:#e7e4ef}',
  '.dg-chip.on{background:rgba(194,160,232,.22);border-color:rgba(124,80,176,.45);color:#5b3791}',
  '.dg-sel select{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%}',
  '.dg-sep{width:1px;height:20px;background:rgba(0,0,0,.12);margin:0 2px}',
  '.dg-reset{border:none;background:none;cursor:pointer;font-size:12.5px;color:#7a58a8;',
  '  text-decoration:underline;font-family:inherit}',

  '.dg-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:28px 22px}',
  '.dg-card{position:relative;cursor:pointer;outline:none;min-width:0}',
  '.dg-cv{position:relative;aspect-ratio:16/9;border-radius:12px;overflow:hidden;',
  '  background:#ece9f2;box-shadow:0 1px 0 rgba(0,0,0,.04);transition:transform .2s,box-shadow .2s}',
  '.dg-card:hover .dg-cv,.dg-card:focus .dg-cv{transform:translateY(-3px);',
  '  box-shadow:0 14px 26px -14px rgba(60,30,110,.55)}',
  '.dg-cv img{width:100%;height:100%;object-fit:cover;display:block}',
  '.dg-gen{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;',
  '  background:radial-gradient(120% 90% at 20% 10%,#3a2a58 0%,#1b1526 55%,#0f0c16 100%);color:#fff}',
  '.dg-gm{font-family:\'Bebas Neue\',sans-serif;font-size:13px;letter-spacing:.28em;color:#c2a0e8}',
  '.dg-gd{font-family:\'Bebas Neue\',sans-serif;font-size:58px;line-height:.95;letter-spacing:.02em;',
  '  text-shadow:0 0 24px rgba(194,160,232,.45)}',
  '.dg-gw{font-family:\'Bebas Neue\',sans-serif;font-size:12px;letter-spacing:.3em;color:rgba(255,255,255,.55)}',
  '.dg-badge{position:absolute;left:10px;top:10px;width:32px;height:32px;border-radius:50%;',
  '  background:rgba(255,255,255,.92);display:flex;align-items:center;justify-content:center;font-size:15px;',
  '  box-shadow:0 2px 6px rgba(0,0,0,.18)}',
  /* 날짜 표지 글자와 겹치지 않게 왼쪽 아래 */
  '.dg-mk{position:absolute;left:10px;bottom:10px;font-size:10.5px;font-weight:800;letter-spacing:.02em;',
  '  padding:3px 8px;border-radius:6px;background:rgba(10,8,14,.72);font-family:\'Pretendard\',sans-serif}',
  '.dg-mk.up{color:#4ade80}',
  '.dg-mk.dn{color:#ff6b6b}',
  '.dg-len{position:absolute;right:10px;bottom:10px;font-size:11px;font-weight:700;color:#fff;',
  '  padding:3px 8px;border-radius:6px;background:rgba(10,8,14,.72);font-family:\'Pretendard\',sans-serif}',
  '.dg-t{margin-top:12px;font-family:\'Pretendard\',sans-serif;font-size:15.5px;font-weight:700;',
  '  line-height:1.42;color:#16161a;letter-spacing:-.01em;display:-webkit-box;-webkit-line-clamp:2;',
  '  -webkit-box-orient:vertical;overflow:hidden;word-break:keep-all}',
  '.dg-card:hover .dg-t{color:#5b3791}',
  '.dg-meta{margin-top:6px;display:flex;align-items:center;gap:7px;flex-wrap:wrap;',
  '  font-family:\'Pretendard\',sans-serif;font-size:12.5px;color:#8b8b94}',
  '.dg-meta i{width:1px;height:10px;background:rgba(0,0,0,.18)}',
  '.dg-m-ok{color:#6c49a3;font-weight:600}',
  '.dg-del{position:absolute;right:8px;top:8px;width:26px;height:26px;border-radius:50%;border:none;',
  '  background:rgba(10,8,14,.72);color:#fff;font-size:12px;cursor:pointer;opacity:0;transition:.15s;z-index:2}',
  '.dg-card:hover .dg-del{opacity:1}',
  '.dg-del:hover{background:#e5484d}',
  '.dg-more{display:block;margin:30px auto 0;cursor:pointer;font-family:inherit;font-size:13px;font-weight:700;',
  '  padding:10px 26px;border-radius:999px;border:1px solid rgba(0,0,0,.15);background:#fff;color:#2a2a30}',
  '.dg-more:hover{background:#f4f2f8}',
  '.dg-empty{padding:60px 10px;text-align:center;font-family:\'Pretendard\',sans-serif;font-size:14px;',
  '  line-height:1.8;color:#8b8b94}',
  '.dg-empty b{color:#5b3791}',

  '@media (max-width:1100px){ .dg-grid{grid-template-columns:repeat(3,minmax(0,1fr))} }',
  '@media (max-width:820px){ .dg-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:22px 14px}',
  '  ' + L + ' .editor-sidebar{padding:18px 14px 22px!important}',
  '  .dg-h{font-size:20px} .dg-srch.on .dg-q{width:150px} }',
  '@media (max-width:480px){ .dg-grid{grid-template-columns:1fr} }'
  ].join('');
  var s = document.createElement('style');
  s.id = 'nnDailyGalCss'; s.textContent = CSS;
  document.head.appendChild(s);
})();

/* ══════════════════════════════════════════════════════════════════════
   환율 한 곳 (window.__nnFx) — 2026-12-20

   왜
     환율을 화면마다 따로 받고 있었다.
       · 홈 QUICK GLANCE  : Worker(야후 KRW=X) — 전일 대비 있음
       · MACRO 환율 칸     : open.er-api — 전일 대비가 없어 늘 0.00%
       · ASSETS 환율 칸    : currency-api(jsdelivr) — 또 다른 값
     그래서 같은 시각에 1,342.8원 / 1,344.08원처럼 서로 달랐다.

   어떻게
     여기서 한 번 받아 이 기기에 5분 동안 두고, 세 화면이 이것을 같이 쓴다.
       ① Worker /quote 로 야후 환율 6개 (KRW=X · EURKRW=X · JPYKRW=X · CNYKRW=X · EURUSD=X · JPY=X)
          → 값과 전일 대비(마지막 두 종가) 둘 다 있다.
       ② ①에서 못 받은 칸은 Frankfurter(유럽중앙은행 기준, 영업일 하루 1번)
          최근 열흘 치를 받아 마지막 두 날짜로 전일 대비를 셈한다.
       ③ 그것도 안 되면 open.er-api 최신값만 — 전일 대비는 '—'(0.00% 로 꾸미지 않는다).
     받으면 'nn:fx' 이벤트로 알린다 → 홈 · MACRO · ASSETS 가 같은 값으로 다시 그린다.

   쓰는 법
     __nnFx.get(force)  → Promise( {at, pairs:{usdkrw:{p,c,src}, …}} 또는 null )
     __nnFx.peek()      → 이 기기에 남은 마지막 값(오래됐어도) 또는 null
     칸 이름: usdkrw · eurkrw · jpykrw(100엔) · cnykrw · eurusd · usdjpy

   ⚠ 시세 임시 값이라 기록이 아니다 — 동기화 목록(SYNC)에 넣지 않고 '기기에만 두는 칸'으로 둔다.
   ══════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if(window.__nnFx) return;

  var KEY = 'nn_fx_cache_v1', FRESH = 5 * 60 * 1000;
  var PAIRS = [
    {k:'usdkrw', y:'KRW=X'},
    {k:'eurkrw', y:'EURKRW=X'},
    {k:'jpykrw', y:'JPYKRW=X', mul:100},     /* 야후는 1엔당 원 → 100엔당 원 */
    {k:'cnykrw', y:'CNYKRW=X'},
    {k:'eurusd', y:'EURUSD=X'},
    {k:'usdjpy', y:'JPY=X'}
  ];
  try{ if(window.__nnLocalOnlyKeys) window.__nnLocalOnlyKeys[KEY] = 1; }catch(e){}

  function num(v){ v = (typeof v === 'string') ? parseFloat(v) : v; return (v == null || isNaN(v)) ? null : Number(v); }
  function ls(k){ try{ return (localStorage.getItem(k) || '').trim(); }catch(e){ return ''; } }
  function worker(){ return ls('nn_worker_url').replace(/\/+$/, ''); }
  function load(){
    try{ var o = JSON.parse(localStorage.getItem(KEY) || 'null'); if(o && o.at && o.pairs && o.pairs.usdkrw) return o; }catch(e){}
    return null;
  }
  function save(o){ try{ localStorage.setItem(KEY, JSON.stringify(o)); }catch(e){} }
  function get(url, ms){
    return new Promise(function(res){
      var done = false, t = setTimeout(function(){ if(!done){ done = true; res(null); } }, ms || 8000);
      fetch(url).then(function(r){ return r.ok ? r.json() : null; })
        .then(function(j){ if(!done){ done = true; clearTimeout(t); res(j); } })
        .catch(function(){ if(!done){ done = true; clearTimeout(t); res(null); } });
    });
  }
  function pad(n){ return (n < 10 ? '0' : '') + n; }
  function ymd(d){ return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }

  /* 달러 기준 환율표(KRW·EUR·JPY·CNY: 1달러당) → 여섯 칸 */
  function derive(r){
    if(!r || !(r.KRW > 0)) return null;
    var o = {usdkrw: r.KRW};
    if(r.EUR > 0){ o.eurkrw = r.KRW / r.EUR; o.eurusd = 1 / r.EUR; }
    if(r.JPY > 0){ o.jpykrw = r.KRW / r.JPY * 100; o.usdjpy = r.JPY; }
    if(r.CNY > 0) o.cnykrw = r.KRW / r.CNY;
    return o;
  }

  /* ① Worker(야후) */
  function fromWorker(out){
    var W = worker(); if(!W) return Promise.resolve();
    var syms = PAIRS.map(function(x){ return x.y; }).join(',');
    return get(W + '/quote?us=' + encodeURIComponent(syms)).then(function(d){
      var us = (d && d.us) || {};
      PAIRS.forEach(function(x){
        var q = us[x.y], p = q ? num(q.price) : null;
        if(p == null || p <= 0) return;
        out[x.k] = {p: p * (x.mul || 1), c: num(q.chg), src: 'yahoo'};
      });
    });
  }
  /* ② Frankfurter — 최근 열흘(주말 · 휴일 건너뜀) 중 마지막 두 날 */
  function fromEcb(out){
    var from = ymd(new Date(Date.now() - 10 * 86400000));
    return get('https://api.frankfurter.app/' + from + '..?from=USD&to=KRW,EUR,JPY,CNY').then(function(d){
      var rs = d && d.rates; if(!rs) return;
      var days = Object.keys(rs).sort(); if(!days.length) return;
      var now = derive(rs[days[days.length - 1]]), prev = days.length > 1 ? derive(rs[days[days.length - 2]]) : null;
      if(!now) return;
      PAIRS.forEach(function(x){
        if(out[x.k] || now[x.k] == null) return;
        var c = (prev && prev[x.k] > 0) ? (now[x.k] - prev[x.k]) / prev[x.k] * 100 : null;
        out[x.k] = {p: now[x.k], c: c, src: 'ecb', day: days[days.length - 1]};
      });
    });
  }
  /* ③ open.er-api — 값만 */
  function fromEr(out){
    return get('https://open.er-api.com/v6/latest/USD').then(function(d){
      var now = derive(d && d.rates); if(!now) return;
      PAIRS.forEach(function(x){ if(!out[x.k] && now[x.k] != null) out[x.k] = {p: now[x.k], c: null, src: 'er'}; });
    });
  }
  function missing(out){ return PAIRS.some(function(x){ return !out[x.k]; }); }

  var cache = load(), busy = null;
  function fetchAll(){
    var out = {};
    return fromWorker(out)
      .then(function(){ return missing(out) ? fromEcb(out) : null; })
      .then(function(){ return missing(out) ? fromEr(out) : null; })
      .then(function(){
        if(!out.usdkrw) return null;
        var d = {at: Date.now(), pairs: out};
        cache = d; save(d);
        try{ window.dispatchEvent(new CustomEvent('nn:fx', {detail: d})); }catch(e){}
        return d;
      }, function(){ return null; });
  }
  function getFx(force){
    if(!force && cache && Date.now() - cache.at < FRESH) return Promise.resolve(cache);
    if(busy) return busy;
    busy = fetchAll().then(function(d){ busy = null; return d || cache; }, function(){ busy = null; return cache; });
    return busy;
  }
  /* 다른 창에서 새로 받았으면 이 창도 같은 값으로 */
  window.addEventListener('storage', function(e){
    if(!e || e.key !== KEY) return;
    var d = load(); if(!d || (cache && d.at <= cache.at)) return;
    cache = d;
    try{ window.dispatchEvent(new CustomEvent('nn:fx', {detail: d})); }catch(err){}
  });

  window.__nnFx = { get: getFx, peek: function(){ return cache; }, pairs: PAIRS };
})();
