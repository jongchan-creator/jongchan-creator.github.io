/* ══════════════════════════════════════════════════════════════════
   NEWNORMAL — 최근 기록과 홈의 빠른 실행 줄 (nn-quick.js)   2026-11 신설

   ① 최근 기록 (window.__nnRecent)
      어떤 글을 마지막으로 열었는지 이 브라우저에 적어 둔다 (nn_recent_notes_v1 · 최대 12개).
      저장본(vault)에 손대지 않으므로 동기화·백업에 부담을 주지 않는다 — 기기마다 따로다.
      검색창(Ctrl+K)의 빈 화면과 아래 ②의 "이어 쓰기"가 이것을 쓴다.
      기록되는 때: 편집기가 그려질 때 · 카드 내용을 고칠 때 · THESIS 글을 열 때.

   ② 홈 히어로의 빠른 실행 줄 (개선제안 S-2 · 회장님이 고른 안 A)
      히어로의 높이·배치는 그대로 두고, 시계 아래에 작은 버튼 한 줄만 놓는다.
        오늘 일기 쓰기 · 단어 찾기 · 이어 쓰기(마지막으로 연 글) · 돌아볼 것 N
      주인에게만 보인다 — 로그인했거나, 이 브라우저에 예시가 아닌 글이 하나라도 있을 때.
      처음 온 방문자에게는 히어로가 예전 그대로 보인다.

   2026-12-01 v4 — 버튼을 '바로 가기 카드'로 (회장님: "심플해서 좋지만 너무 기본적 — 고급스럽고 모던하게")
      예전: 높이 32px 유리 알약 · 글자 한 줄. 지금: 높이 50px 카드 — 왼쪽 아이콘 타일 · 두 줄(이름 + 지금 상태 한 줄) · 오른쪽 키캡.
        오늘 일기 쓰기  — '12월 1일 화요일 · 아직 비어 있어요' / '오늘 340자 썼어요 · 이어서'   (금빛 타일 · 지날 때 은은한 빛 한 번)
        한 줄 담기      — '생각을 오늘 일기 끝에'
        단어 찾기        — '내 사전 n단어'
        이어 쓰기        — '<마지막으로 연 글 제목> · 1시간 전'
        돌아볼 것 n      — '논거 1 · 매매 기록 2 · 단어 12' (0인 것은 빼고)
      나타날 때 카드가 70ms 간격으로 차례로 떠오른다 · 마우스를 올리면 2px 떠오르며 금빛 테두리.
      휴대폰(≤768px): 두 칸 격자 — 오늘 일기 쓰기는 한 줄 전체, 나머지는 두 개씩(홀수로 남으면 마지막이 한 줄 전체) · 키캡 숨김.
      '움직임 줄이기' 설정이면 떠오르기 · 빛 없음.

   2026-12-02 v6 — '완전 심플하게 · 시계처럼 금빛 각인 + 네온 · 작게 · 올리면 살짝 설명'(회장님)
      카드를 걷고 글자 단추만: 오늘 일기 · 한 줄 담기 · 단어 찾기 · 이어 쓰기 · 돌아볼 것 n (높이 28px · 12px)
      금빛 글자 + 새긴 듯한 검은 그림자 · 올리면 시계 숫자 같은 네온 · 사이사이 금빛 세로 선 · 오늘 일기 앞 숨 쉬는 점.
      지금 상태와 단축키는 마우스를 올리면(0.12초 뒤) 아래로 살짝 뜨는 설명에 — 휴대폰은 설명 없이 바로 실행.

   2026-12-08 v7 — 바로 가기 고르기 (회장님이 고른 제안 · §0-AT)
      줄 끝 작은 [⋯] → '바로 가기 고르기' 판: 최대 6개를 고르고(체크) · 끌거나 ↑↓ 로 순서를 바꾼다 · [처음대로].
      고를 수 있는 것: 오늘 일기 · 한 줄 담기 · 단어 찾기 · 이어 쓰기 · 돌아볼 것(이 둘은 해당할 때만 보임)
                       + 단어 복습(VOCAB QUIZ 크게 보기로 바로 · 오늘 볼 수가 네온 숫자로) · 오늘 브리핑 · MACRO · 팔로업 ·
                         종목 노트 · 영상 기록 · 읽는 책 · 검색
      바꾸면 바로 줄에 반영 · 이 기기에만 기억(nn_quick_pick_v1 📱 — 기본 순서면 지운다). 휴대폰은 아래에서 올라오는 판.

   로딩 순서: … → nn-polish.js → nn-quick.js → nn-route.js → nn-notes.js
   ══════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if (window.__nnQuick) return;
  window.__nnQuick = true;

  var KEY = 'nn_recent_notes_v1', MAX = 12;
  var META = {
    books:    { lb:'BOOKS',   c:'#e8c47e' },
    lexicon:  { lb:'LEXICON', c:'#aeb1b4' },
    media:    { lb:'MEDIA',   c:'#7fbef5' },
    economics:{ lb:'ECON',    c:'#7fd58c' },
    daily:    { lb:'일기',    c:'#c2a0e8' },
    stock:    { lb:'종목',    c:'#ff8a7a' },     /* 종목 공부 노트 (2026-11-30 · nn-stocks.js) */
    thesis:   { lb:'THESIS',  c:'#e0709c' }
  };
  var LONGFORM = { books:1, economics:1, daily:1, stock:1, thesis:1 };   /* "이어 쓰기"에 올릴 종류 */

  function KN(){ return window.KnowledgeNotes; }
  function load(){
    try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; }
    catch(e) { return []; }
  }
  function store(a){ try { localStorage.setItem(KEY, JSON.stringify(a.slice(0, MAX))); } catch(e) {} }

  /* ── ① 최근 기록 ── */
  var lastTouch = { t:'', i:'', at:0 };
  function touch(type, id){
    if (!type || !id) return;
    var now = Date.now();
    /* 같은 글을 계속 고치는 동안에는 1분에 한 번만 적는다 (글자마다 저장하지 않게) */
    if (lastTouch.t === type && lastTouch.i === id && now - lastTouch.at < 60000) return;
    lastTouch = { t:type, i:id, at:now };
    var a = load().filter(function(e){ return !(e && e.t === type && e.i === id); });
    a.unshift({ t:type, i:id, at:now });
    store(a);
  }

  function parseWhen(s){
    /* '2026.11.11 14:49' · '2026-11-11' 두 모양을 모두 받는다 */
    var m = /^(\d{4})[.\-\/](\d{1,2})[.\-\/](\d{1,2})(?:\s+(\d{1,2}):(\d{2}))?/.exec(String(s || '').trim());
    if (!m) return 0;
    return new Date(+m[1], +m[2]-1, +m[3], +(m[4]||12), +(m[5]||0)).getTime() || 0;
  }
  /* 처음 한 번 — 적어 둔 것이 없으면, 글에 남은 날짜로 최근 다섯 개를 채워 둔다 */
  function bootstrap(){
    if (load().length) return;
    var k = KN(); if (!k || !k.data || k._ready === false) return;
    var all = [];
    Object.keys(LONGFORM).forEach(function(t){
      (k.data[t] || []).forEach(function(n){
        if (!n || !n.id || /^(p_seed_|rlx_)/.test(n.id)) return;
        var at = Math.max(+n.mtime || 0, parseWhen(n.date), t === 'daily' ? parseWhen(n.day) : 0);
        if (at) all.push({ t:t, i:n.id, at:at });
      });
    });
    all.sort(function(a,b){ return b.at - a.at; });
    if (all.length) store(all.slice(0, 5));
  }

  function ago(at){
    var d = Math.max(0, Date.now() - at), m = Math.floor(d / 60000);
    if (m < 1) return '방금';
    if (m < 60) return m + '분 전';
    var h = Math.floor(m / 60); if (h < 24) return h + '시간 전';
    var dd = Math.floor(h / 24); if (dd < 30) return dd + '일 전';
    return Math.floor(dd / 30) + '달 전';
  }

  function openNote(type, note){
    var sw = window.switchPage, k = KN();
    if (typeof sw !== 'function' || !k) return;
    if (type === 'thesis'){
      sw('thesis');
      setTimeout(function(){ try { if (window.ThesisApp && window.ThesisApp.open) window.ThesisApp.open(note.id); } catch(e) {} }, 160);
      return;
    }
    /* 종목 노트는 그 종목을 고른 채로 — 차트 · 재무도 같은 종목으로 바뀐다 */
    if (type === 'stock' && window.__nnStocks && window.__nnStocks.openNote){ window.__nnStocks.openNote(note.id); return; }
    if (type === 'daily' && note.day && window.__nnDaily && window.__nnDaily.open){
      sw('daily');
      setTimeout(function(){ try { window.__nnDaily.open(note.day); } catch(e) {} }, 200);
      return;
    }
    sw(type);
    setTimeout(function(){
      try {
        k.activeIds[type] = note.id;
        k.renderSidebar(type);
        if (type !== 'lexicon' && type !== 'media') k.renderEditor(type);
      } catch(e) {}
    }, 140);
  }

  function list(n, onlyLong){
    var k = KN(), out = [];
    if (!k || !k.data) return out;
    var a = load();
    for (var x = 0; x < a.length && out.length < (n || 5); x++){
      var e = a[x]; if (!e || !e.t || !e.i) continue;
      if (onlyLong && !LONGFORM[e.t]) continue;
      var arr = k.data[e.t]; if (!Array.isArray(arr)) continue;
      var note = null;
      for (var j = 0; j < arr.length; j++){ if (arr[j] && arr[j].id === e.i){ note = arr[j]; break; } }
      if (!note) continue;
      var m = META[e.t] || { lb:'NOTE', c:'#e0c389' };
      (function(type, nt){
        out.push({
          type: type, id: nt.id, at: e.at,
          title: (String(nt.title || '').trim() || (type === 'stock' ? String(nt.tk || '') + ' 공부 노트' : '제목 없음')),
          lb: m.lb, c: m.c,
          sub: (type === 'daily' && nt.day ? nt.day + ' · ' : '') + (type === 'stock' && nt.tk ? String(nt.tk) + ' · ' : '') + ago(e.at),
          open: function(){ openNote(type, nt); }
        });
      })(e.t, note);
    }
    return out;
  }
  window.__nnRecent = { list: list, touch: touch };

  function copyProps(from, to){
    try { Object.keys(from).forEach(function(p){ if (!(p in to)) to[p] = from[p]; }); } catch(e) {}
  }
  function hookNotes(){
    var k = KN(); if (!k) return false;
    if (typeof k.renderEditor === 'function' && !k.renderEditor.__quickWrapped){
      var oe = k.renderEditor;
      var we = function(type){
        var r = oe.apply(this, arguments);
        try { var id = this.activeIds && this.activeIds[type]; if (id) touch(type, id); } catch(e) {}
        return r;
      };
      copyProps(oe, we); we.__quickWrapped = true; k.renderEditor = we;
    }
    if (typeof k.update === 'function' && !k.update.__quickWrapped){
      var ou = k.update;
      var wu = function(type, id){
        try { touch(type, id); } catch(e) {}
        return ou.apply(this, arguments);
      };
      copyProps(ou, wu); wu.__quickWrapped = true; k.update = wu;
    }
    var T = window.ThesisApp;
    if (T && typeof T.open === 'function' && !T.open.__quickWrapped){
      var ot = T.open;
      var wt = function(id){ try { if (id) touch('thesis', id); } catch(e) {} return ot.apply(this, arguments); };
      wt.__quickWrapped = true; T.open = wt;
    }
    return true;
  }

  /* ── ② 홈의 빠른 실행 줄 ── */
  var SV = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var ICON = {
    pen:   SV + '<path d="M10.6 2.9l2.5 2.5-7.6 7.6-3.2.7.7-3.2z"/><path d="M9.1 4.4l2.5 2.5"/><path d="M8.5 13.3h4.6"/></svg>',
    find:  SV + '<circle cx="7" cy="7" r="4.3"/><path d="M10.3 10.3l3.3 3.3"/><path d="M5.3 7h3.4"/></svg>',
    back:  SV + '<path d="M6 4.2L2.7 7.4 6 10.6"/><path d="M2.9 7.4h6.3a3.7 3.7 0 0 1 3.7 3.7v.9"/></svg>',
    plus:  SV + '<path d="M8 3v10M3 8h10"/></svg>',
    clock: SV + '<circle cx="8" cy="8.4" r="5.2"/><path d="M8 5.6v2.8l1.9 1.2"/><path d="M6.4 1.9h3.2"/></svg>',
    /* v7 — 새 바로 가기 */
    cards: SV + '<rect x="2.6" y="4.4" width="8.6" height="9.2" rx="1.6"/><path d="M5.2 2.4h6.6a1.6 1.6 0 0 1 1.6 1.6v7.2"/></svg>',
    sun:   SV + '<circle cx="8" cy="8" r="2.7"/><path d="M8 1.9v1.5M8 12.6v1.5M1.9 8h1.5M12.6 8h1.5M3.7 3.7l1 1M11.3 11.3l1 1M3.7 12.3l1-1M11.3 4.7l1-1"/></svg>',
    chart: SV + '<path d="M2.4 12.6l3.3-3.7 2.6 2.2 4.9-6.1"/><path d="M10.4 5h2.8v2.8"/></svg>',
    flag:  SV + '<path d="M4.4 13.8V2.4"/><path d="M4.4 2.9h7.4l-1.7 2.6 1.7 2.6H4.4"/></svg>',
    candle:SV + '<path d="M5 2.4v11.2M11 2v11.6"/><rect x="3.6" y="5" width="2.8" height="5.2" rx=".6"/><rect x="9.6" y="4.2" width="2.8" height="4.8" rx=".6"/></svg>',
    play:  SV + '<rect x="1.9" y="3.4" width="12.2" height="9.2" rx="2.2"/><path d="M6.8 6.1v3.8l3.1-1.9z"/></svg>',
    book:  SV + '<path d="M2.6 3.4h3.6a1.8 1.8 0 0 1 1.8 1.8v8.4a1.4 1.4 0 0 0-1.4-1.4h-4z"/><path d="M13.4 3.4H9.8A1.8 1.8 0 0 0 8 5.2v8.4a1.4 1.4 0 0 1 1.4-1.4h4z"/></svg>',
    search:SV + '<circle cx="7" cy="7" r="4.3"/><path d="M10.3 10.3l3.3 3.3"/></svg>',
    more:  '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="3.4" cy="8" r="1.25" fill="currentColor"/><circle cx="8" cy="8" r="1.25" fill="currentColor"/><circle cx="12.6" cy="8" r="1.25" fill="currentColor"/></svg>'
  };
  var G = '232,196,126';   /* 사이트 금빛 */
  /* 2026-12-02 v6 — '완전 심플하게 · 위의 시계처럼 금빛 각인 + 네온 · 작게 · 올리면 살짝 설명'(회장님)
     상자 · 아이콘 타일 · 둘째 줄 · 키캡을 모두 걷고, 시계 줄의 ARCHIVE 글자와 같은 말씨로 글자만 남긴다.
       · 금빛 글자(12px) + 아래로 겹친 검은 그림자(새긴 듯한 깊이) + 은은한 금빛 번짐 — 올리면 시계 숫자처럼 네온이 켜진다
       · 사이사이 시계 줄과 같은 금빛 세로 선 · 오늘 일기 앞에는 시계의 숨 쉬는 점
       · 지금 상태(오늘 몇 자 · 내 사전 몇 단어 · 마지막 글 · 밀린 것)와 단축키는 올렸을 때 아래로 살짝 뜨는 설명에 */
  var GOLD_TS = '0 1px 0 #000,0 2px 0 #000,0 3px 0 rgba(0,0,0,.92),0 4px 1px rgba(0,0,0,.85),0 6px 12px rgba(0,0,0,.95),0 10px 24px rgba(0,0,0,.8),0 0 16px rgba(201,169,110,.5)';
  var NEON_TS = '0 0 1px rgba(255,250,230,.95),0 0 5px rgba(255,226,160,.9),0 0 12px rgba(255,196,96,.7),0 0 26px rgba(240,155,45,.45),0 1px 0 #000,0 2px 0 #000,0 3px 0 rgba(0,0,0,.92),0 6px 13px rgba(0,0,0,.95)';
  var CSS = [
  '#nnQuick{display:flex;flex-wrap:wrap;align-items:center;row-gap:4px;margin-top:14px;max-width:min(94vw,760px);pointer-events:auto;',
  '  opacity:0;transform:translateY(3px);transition:opacity .7s ease,transform .8s cubic-bezier(.2,.7,.2,1)}',
  '#nnQuick.show{opacity:1;transform:none}',
  '#nnQuick .nq-b{position:relative;display:inline-flex;align-items:center;gap:7px;height:28px;padding:0 14px;margin:0;border:0;border-radius:0;background:none;box-shadow:none;cursor:pointer;',
  '  -webkit-appearance:none;appearance:none;white-space:nowrap;font:600 12px/1 \'Pretendard\',\'Noto Sans KR\',-apple-system,sans-serif;letter-spacing:.05em;',
  '  color:rgba(236,214,160,.96);text-shadow:' + GOLD_TS + ';transition:color .28s ease,text-shadow .28s ease}',
  '#nnQuick .nq-b:first-child{padding-left:0}',
  /* 사이 선 — 시계 줄의 .clk-div 와 같은 금빛 세로 선 */
  '#nnQuick .nq-b + .nq-b::before{content:"";position:absolute;left:0;top:50%;width:1px;height:13px;margin-top:-6.5px;background:linear-gradient(180deg,transparent,rgba(201,169,110,.5),transparent)}',
  '#nnQuick .nq-ic{display:inline-flex;flex:none;color:#e8cb92;filter:drop-shadow(0 1px 0 #000) drop-shadow(0 2px 1px rgba(0,0,0,.9)) drop-shadow(0 0 4px rgba(232,203,146,.5));transition:color .28s ease,filter .28s ease}',
  '#nnQuick .nq-ic svg{width:13px;height:13px}',
  '#nnQuick .nq-dot{flex:none;width:5px;height:5px;border-radius:50%;background:#e8cb92;box-shadow:0 0 7px rgba(232,203,146,.9),0 0 16px rgba(201,169,110,.5);animation:nqDot 5.4s ease-in-out infinite}',
  '@keyframes nqDot{0%,100%{opacity:.95;transform:scale(1)}50%{opacity:.45;transform:scale(.82)}}',
  '#nnQuick .nq-n{font:400 13px/1 \'Share Tech Mono\',\'Chakra Petch\',monospace;letter-spacing:.06em;color:#ffdf9c;-webkit-text-fill-color:#ffdf9c;text-shadow:' + NEON_TS + '}',
  /* 올리면 — 시계 숫자처럼 네온이 켜진다 */
  '#nnQuick .nq-b:hover,#nnQuick .nq-b:focus-visible{color:#ffe6ae;text-shadow:' + NEON_TS + '}',
  '#nnQuick .nq-b:hover .nq-ic,#nnQuick .nq-b:focus-visible .nq-ic{color:#ffe3a6;filter:drop-shadow(0 1px 0 #000) drop-shadow(0 0 4px rgba(255,226,160,.95)) drop-shadow(0 0 10px rgba(255,190,90,.7))}',
  '#nnQuick .nq-b:focus-visible{outline:none}',
  '#nnQuick .nq-b:active{color:#fff0c8}',
  /* 살짝 뜨는 설명 — 올린 지 0.12초 뒤 · 아래로 · 시계 달력과 같은 어두운 판 + 금빛 테두리 */
  '#nnQuick .nq-pop{position:absolute;left:14px;top:calc(100% + 9px);z-index:40;width:max-content;min-width:150px;max-width:280px;box-sizing:border-box;padding:9px 12px 10px;border-radius:10px;',
  '  background:rgba(16,13,9,.92);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border:1px solid rgba(201,169,110,.38);',
  '  box-shadow:0 16px 36px -14px rgba(0,0,0,.95),0 0 22px -8px rgba(232,196,126,.45);',
  '  font:400 11.5px/1.55 \'Pretendard\',sans-serif;letter-spacing:0;color:rgba(255,246,228,.86);text-shadow:none;white-space:normal;text-align:left;',
  '  opacity:0;visibility:hidden;transform:translateY(-4px);pointer-events:none;',
  '  transition:opacity .18s ease,transform .24s cubic-bezier(.2,.8,.2,1),visibility 0s linear .24s}',
  '#nnQuick .nq-b:first-child .nq-pop{left:0}',
  '#nnQuick .nq-pop::before{content:"";position:absolute;left:16px;top:-5px;width:8px;height:8px;background:rgba(16,13,9,.96);border-left:1px solid rgba(201,169,110,.38);border-top:1px solid rgba(201,169,110,.38);transform:rotate(45deg)}',
  '#nnQuick .nq-pop b{display:block;margin-bottom:2px;font-weight:700;font-size:12px;letter-spacing:.02em;color:#f3dca6}',
  '#nnQuick .nq-pop em{display:block;font-style:normal;color:rgba(255,246,228,.6);margin-top:3px;font-size:10.5px}',
  '#nnQuick .nq-pop kbd{display:inline-block;margin-left:4px;padding:1px 5px 2px;border-radius:4px;border:1px solid rgba(201,169,110,.45);background:rgba(232,196,126,.1);',
  '  font:600 10px/1.2 \'JetBrains Mono\',ui-monospace,Consolas,monospace;color:#f3dca6;vertical-align:1px}',
  '@media (hover:hover){#nnQuick .nq-b:hover .nq-pop{opacity:1;visibility:visible;transform:none;transition-delay:.12s,.12s,0s}}',
  '#nnQuick .nq-b:focus-visible .nq-pop{opacity:1;visibility:visible;transform:none;transition-delay:0s}',
  /* 나타날 때 — 하나씩 은은하게(처음 한 번만) */
  '#nnQuick.show:not(.nq-done) .nq-b{animation:nqIn .8s ease backwards;animation-delay:calc(var(--i,0) * 80ms + 80ms)}',
  '@keyframes nqIn{from{opacity:0}to{opacity:1}}',
  /* 휴대폰 — 줄바꿈되면 사이 선 대신 간격으로 · 누르기 쉬운 높이 */
  '@media (max-width:768px){',
  '  #nnQuick{max-width:100%;margin-top:12px;column-gap:16px;row-gap:2px}',
  '  #nnQuick .nq-b{height:32px;padding:0}',
  '  #nnQuick .nq-b + .nq-b::before{display:none}',
  '}',
  '@media (hover:none){#nnQuick .nq-pop{display:none}}',
  /* v7 — 줄 끝 [⋯] · 바로 가기 고르기 판 */
  '#nnQuick .nq-more{padding:0 10px;color:rgba(236,214,160,.62)}',
  '#nnQuick .nq-more .nq-ic svg{width:15px;height:15px}',
  '#nnQuick .nq-more.nq-open{color:#ffe6ae;text-shadow:' + NEON_TS + '}',
  '#nnQuick .nq-more.nq-open .nq-pop{display:none}',
  '#nqPick{position:absolute;z-index:6000;width:372px;max-width:calc(100vw - 24px);box-sizing:border-box;padding:14px 14px 12px;border-radius:14px;',
  '  background:rgba(16,13,9,.95);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid rgba(201,169,110,.42);',
  '  box-shadow:0 26px 60px -20px rgba(0,0,0,.95),0 0 30px -10px rgba(232,196,126,.4);font-family:\'Pretendard\',sans-serif;color:rgba(255,246,228,.88);',
  '  animation:nqpIn .2s cubic-bezier(.2,.8,.2,1)}',
  '@keyframes nqpIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}',
  '#nqPick .nqp-h{display:flex;align-items:center;justify-content:space-between;gap:10px}',
  '#nqPick .nqp-h b{font:700 13.5px/1.2 \'Pretendard\',sans-serif;color:#f3dca6;letter-spacing:.02em}',
  '#nqPick button{font-family:inherit}',
  '#nqPick .nqp-x{width:26px;height:26px;border-radius:50%;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);color:rgba(255,246,228,.7);cursor:pointer;font-size:11px}',
  '#nqPick .nqp-x:hover{color:#fff;border-color:rgba(232,196,126,.6)}',
  '#nqPick .nqp-s{font-size:11px;line-height:1.45;color:rgba(255,246,228,.5);margin:3px 0 4px}',
  '#nqPick .nqp-sec{display:flex;justify-content:space-between;align-items:baseline;font:700 10.5px/1 \'Pretendard\',sans-serif;letter-spacing:.08em;color:rgba(232,196,126,.78);margin:12px 2px 6px}',
  '#nqPick .nqp-sec i{font-style:normal;font-family:\'Share Tech Mono\',monospace;letter-spacing:.04em;color:#ffdf9c}',
  '#nqPick .nqp-l{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:3px}',
  '#nqPick .nqp-r{display:flex;align-items:center;gap:8px;height:36px;box-sizing:border-box;padding:0 6px 0 8px;border-radius:9px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.06);transition:background .15s,border-color .15s}',
  '#nqPick .nqp-r.on{background:rgba(232,196,126,.07);border-color:rgba(232,196,126,.24)}',
  '#nqPick .nqp-r:not(.on){cursor:pointer}',
  '#nqPick .nqp-r:not(.on):hover{background:rgba(255,255,255,.06)}',
  '#nqPick .nqp-g{flex:none;width:10px;cursor:grab;color:rgba(232,196,126,.55);font-size:12px;line-height:1;user-select:none}',
  '#nqPick .nqp-c{flex:none;position:relative;width:18px;height:18px;padding:0;border-radius:5px;border:1.5px solid rgba(232,196,126,.55);background:transparent;cursor:pointer}',
  '#nqPick .nqp-r.on .nqp-c{background:linear-gradient(135deg,#f3dca6,#d9b46e);border-color:#e8c47e}',
  '#nqPick .nqp-r.on .nqp-c::after{content:"";position:absolute;left:5px;top:1.5px;width:4px;height:8.5px;border:solid #1a140a;border-width:0 2px 2px 0;transform:rotate(45deg)}',
  '#nqPick .nqp-c:focus-visible,#nqPick .nqp-mv button:focus-visible,#nqPick .nqp-ok:focus-visible,#nqPick .nqp-rs:focus-visible{outline:2px solid rgba(232,196,126,.85);outline-offset:2px}',
  '#nqPick .nqp-ic{flex:none;display:inline-flex;color:#e8cb92}',
  '#nqPick .nqp-ic svg{width:14px;height:14px}',
  '#nqPick .nqp-r:not(.on) .nqp-ic{opacity:.6}',
  '#nqPick .nqp-t{flex:1;min-width:0;display:flex;align-items:baseline;gap:8px;white-space:nowrap;overflow:hidden}',
  '#nqPick .nqp-t b{flex:none;font:700 12.5px/1.3 \'Pretendard\',sans-serif;color:#f5ecd6}',
  '#nqPick .nqp-t span{min-width:0;font-size:11px;line-height:1.3;color:rgba(255,246,228,.45);overflow:hidden;text-overflow:ellipsis}',
  '#nqPick .nqp-t em{font-style:normal;color:rgba(232,196,126,.8)}',
  '#nqPick .nqp-dot{display:inline-block;width:5px;height:5px;margin:0 4px;border-radius:50%;background:#e8cb92;box-shadow:0 0 7px rgba(232,203,146,.9)}',
  /* 더 넣을 수 있는 것 — 알약 */
  '#nqPick .nqp-chips{display:flex;flex-wrap:wrap;gap:6px}',
  '#nqPick .nqp-ch{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 11px 0 9px;border-radius:999px;cursor:pointer;',
  '  border:1px dashed rgba(232,196,126,.4);background:rgba(255,255,255,.03);color:rgba(245,236,214,.82);font:600 12px/1 \'Pretendard\',sans-serif;transition:background .15s,border-color .15s,color .15s}',
  '#nqPick .nqp-ch:hover,#nqPick .nqp-ch:focus-visible{border-style:solid;border-color:rgba(232,196,126,.75);background:rgba(232,196,126,.1);color:#fff;outline:none}',
  '#nqPick .nqp-ch .nqp-ic{opacity:.75}',
  '#nqPick .nqp-ch .nqp-ic svg{width:13px;height:13px}',
  '#nqPick .nqp-ch i{font-style:normal;color:#e8c47e;font-weight:700}',
  '#nqPick .nqp-hint{margin:8px 2px 0;min-height:15px;font-size:11px;line-height:1.4;color:rgba(255,246,228,.55)}',
  '#nqPick .nqp-mv{flex:none;display:inline-flex;gap:3px}',
  '#nqPick .nqp-mv button{width:24px;height:24px;padding:0;border-radius:6px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);color:rgba(255,246,228,.78);cursor:pointer;font-size:12px;line-height:1}',
  '#nqPick .nqp-mv button:hover{border-color:rgba(232,196,126,.6);color:#fff}',
  '#nqPick .nqp-mv button:disabled{opacity:.22;cursor:default;pointer-events:none}',
  '#nqPick .nqp-r.dragging{opacity:.35}',
  '#nqPick .nqp-r.drop-b{box-shadow:inset 0 2px 0 #e8c47e}',
  '#nqPick .nqp-r.drop-a{box-shadow:inset 0 -2px 0 #e8c47e}',
  '#nqPick .nqp-f{display:flex;align-items:center;justify-content:space-between;margin-top:12px}',
  '#nqPick .nqp-rs{background:none;border:0;padding:4px 2px;color:rgba(255,246,228,.5);text-decoration:underline;text-underline-offset:3px;cursor:pointer;font-size:11.5px}',
  '#nqPick .nqp-rs:hover{color:#f3dca6}',
  '#nqPick .nqp-ok{padding:7px 18px;border-radius:999px;border:1px solid #e8c47e;background:linear-gradient(135deg,#f3dca6,#d9b46e);color:#1a140a;font-weight:700;font-size:12px;cursor:pointer}',
  '#nqPick .nqp-full{animation:nqpShake .32s}',
  '@keyframes nqpShake{0%,100%{transform:none}25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}',
  '#nqPickScrim{position:fixed;inset:0;z-index:5999;background:rgba(0,0,0,.45)}',
  'html.nq-pick-open #capFab{display:none!important}',   /* 휴대폰 ＋(한 줄 담기)가 판의 [완료]를 가리지 않게 */
  /* 휴대폰 — 아래에서 올라오는 판 */
  '#nqPick.nqp-m{position:fixed;left:0;right:0;top:auto;bottom:0;width:auto;max-width:none;max-height:82vh;overflow:auto;border-radius:16px 16px 0 0;',
  '  padding:16px 16px calc(14px + env(safe-area-inset-bottom,0px));animation:nqpUp .24s cubic-bezier(.2,.8,.2,1)}',
  '@keyframes nqpUp{from{transform:translateY(30px);opacity:0}to{transform:none;opacity:1}}',
  '#nqPick.nqp-m .nqp-g{display:none}',
  '#nqPick.nqp-m .nqp-r{height:44px;padding:0 8px 0 10px}',
  '#nqPick.nqp-m .nqp-t{flex-direction:column;gap:2px;align-items:flex-start}',
  '#nqPick.nqp-m .nqp-ch{height:36px}',
  '#nqPick.nqp-m .nqp-mv button{width:32px;height:32px}',
  '@media (prefers-reduced-motion: reduce){#nnQuick,#nnQuick .nq-b,#nnQuick .nq-pop{transition:none}#nnQuick.show .nq-b,#nnQuick .nq-dot,#nqPick,#nqPick .nqp-full{animation:none}}'
  ].join('\n');

  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]; }); }

  function isOwner(){
    try { if (window.__nnCloud && window.__nnCloud.user && window.__nnCloud.user()) return true; } catch(e) {}
    if (load().length) return true;
    var k = KN(); if (!k || !k.data) return false;
    var types = Object.keys(k.data);
    for (var i = 0; i < types.length; i++){
      var arr = k.data[types[i]];
      if (!Array.isArray(arr)) continue;
      for (var j = 0; j < arr.length; j++){
        var n = arr[j];
        if (n && typeof n === 'object' && n.id && !/^(p_seed_|rlx_)/.test(String(n.id))) return true;
      }
    }
    return false;
  }

  function dueCount(){
    try { return (window.__nnReview && window.__nnReview.count) ? (window.__nnReview.count() || 0) : 0; }
    catch(e) { return 0; }
  }

  /* 카드 둘째 줄 — 지금 상태를 한 줄로 */
  var WD = ['일','월','화','수','목','금','토'];
  function pad2(n){ return (n < 10 ? '0' : '') + n; }
  function todayYmd(){ var d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function plain(h){ return String(h || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim(); }
  function dailySub(){
    var d = new Date(), k = KN(), t = todayYmd(), n = null;
    try { var a = (k && k.data && k.data.daily) || []; for (var j = 0; j < a.length; j++) if (a[j] && a[j].day === t){ n = a[j]; break; } } catch(e) {}
    var len = n ? plain(n.content).replace(/\s/g, '').length : 0;
    if (len) return '오늘 ' + len.toLocaleString() + '자 썼어요 · 이어서';
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + WD[d.getDay()] + '요일 · 아직 비어 있어요';
  }
  function findSub(){
    var k = KN(), n = 0;
    try { n = ((k && k.data && k.data.lexicon) || []).length; } catch(e) {}
    return n ? '내 사전 ' + n.toLocaleString() + '단어' : '국어사전 · 내 사전';
  }
  function dueSub(){
    var parts = [];
    try { var c = window.__nnConv ? window.__nnConv.dueList().length : 0; if (c) parts.push('논거 ' + c); } catch(e) {}
    try { var j = window.__nnJournal ? window.__nnJournal.dueList().length : 0; if (j) parts.push('매매 기록 ' + j); } catch(e) {}
    try { var v = (window.__nnSrs && window.__nnSrs.dueCount) ? window.__nnSrs.dueCount() : 0; if (v) parts.push('단어 ' + v); } catch(e) {}
    return parts.join(' · ');
  }

  /* ── 바로 가기 고르기 (v7 · 2026-12-08) ── */
  var PICK_KEY = 'nn_quick_pick_v1', MAXP = 6;
  var DEF_PICK = ['daily', 'cap', 'find', 'cont', 'due'];
  var ORDER = ['daily', 'cap', 'find', 'cont', 'due', 'quiz', 'brief', 'macro', 'follow', 'stock', 'media', 'books', 'search'];
  var CAT = {
    daily:  { nm:'오늘 일기',   ic:'', ds:'오늘 일기 쓰기 · 단축키 D' },
    cap:    { nm:'한 줄 담기',  ic:'plus', ds:'떠오른 생각을 오늘 일기 끝에 · 단축키 N' },
    find:   { nm:'단어 찾기',   ic:'find', ds:'국어사전 · 위키백과 · 영어 사전 · 단축키 L' },
    cont:   { nm:'이어 쓰기',   ic:'back', ds:'마지막으로 연 글', cond:'이어 쓸 글이 있을 때만 보여요' },
    due:    { nm:'돌아볼 것',   ic:'clock', ds:'밀린 논거 · 매매 기록 · 단어', cond:'돌아볼 것이 있을 때만 보여요' },
    quiz:   { nm:'단어 복습',   ic:'cards', ds:'VOCAB QUIZ 를 크게 보기로 바로' },
    brief:  { nm:'오늘 브리핑', ic:'sun', ds:"홈 DAILY DESK 의 TODAY'S BRIEFING 으로" },
    macro:  { nm:'MACRO',       ic:'chart', ds:'시장 지표 · 금리 · 환율 · 뉴스' },
    follow: { nm:'팔로업',      ic:'flag', ds:'리서치 팔로업 데스크 — 지켜보는 종목' },
    stock:  { nm:'종목 노트',   ic:'candle', ds:'KNOWLEDGE › 종목 — 종목마다 한 페이지' },
    media:  { nm:'영상 기록',   ic:'play', ds:'MEDIA — 본 영상을 분류별로' },
    books:  { nm:'읽는 책',     ic:'book', ds:'BOOKS — 읽는 중인 책' },
    search: { nm:'검색',        ic:'search', ds:'노트 · 단어 · 종목을 한 번에 · Ctrl K' }
  };
  function picks(){
    var a = null;
    try { a = JSON.parse(localStorage.getItem(PICK_KEY) || 'null'); } catch(e) {}
    if (!Array.isArray(a)) return DEF_PICK.slice();
    var seen = {}, out = [];
    a.forEach(function(k){ if (CAT[k] && !seen[k] && out.length < MAXP){ seen[k] = 1; out.push(k); } });
    return out.length ? out : DEF_PICK.slice();
  }
  function setPicks(a){
    try {
      if (a.join() === DEF_PICK.join()) localStorage.removeItem(PICK_KEY);   /* 기본이면 지운다 — 나중에 기본이 바뀌어도 따라가게 */
      else localStorage.setItem(PICK_KEY, JSON.stringify(a));
    } catch(e) {}
  }
  function kcount(type, fn){
    var k = KN(), n = 0;
    try { ((k && k.data && k.data[type]) || []).forEach(function(x){ if (x && x.id && !/^(p_seed_|rlx_)/.test(String(x.id)) && (!fn || fn(x))) n++; }); } catch(e) {}
    return n;
  }
  function quizCounts(){
    var S = window.__nnSrs, due = 0, fresh = 0;
    try { due = S && S.dueCount ? (S.dueCount() || 0) : 0; } catch(e) {}
    try { var c = S && S.counts ? S.counts() : null; fresh = c ? (c.fresh || 0) : 0; } catch(e) {}
    return { due: due, fresh: fresh };
  }
  /* 지금 보이는지 — 이어 쓰기 · 돌아볼 것은 해당할 때만 */
  function ctxNow(){ return { rec: list(1, true)[0] || null, due: dueCount() }; }
  function shownNow(k, ctx){ return k === 'cont' ? !!ctx.rec : (k === 'due' ? ctx.due > 0 : true); }

  var shownOnce = false;
  function render(){
    var deco = document.getElementById('nnDeco');
    var host = deco && deco.parentNode;
    var row = document.getElementById('nnQuick');
    if (!host || !isOwner()){ if (row) row.remove(); closePicker(); return; }
    if (!document.getElementById('nnQuickCss')){
      var st = document.createElement('style'); st.id = 'nnQuickCss'; st.textContent = CSS;
      (document.head || document.documentElement).appendChild(st);
    }
    if (!row){
      row = document.createElement('div'); row.id = 'nnQuick';
      row.setAttribute('role', 'group'); row.setAttribute('aria-label', '빠른 실행');
      if (deco.nextSibling) host.insertBefore(row, deco.nextSibling); else host.appendChild(row);
      row.addEventListener('click', function(e){
        var b = e.target.closest ? e.target.closest('.nq-b') : null; if (!b) return;
        run(b.getAttribute('data-act'), b);
      });
    }
    var i = 0;
    function card(act, cls, icon, name, pop){
      return '<button type="button" class="nq-b' + (cls ? ' ' + cls : '') + '" data-act="' + act + '" style="--i:' + (i++) + '"'
        + (act === 'more' ? ' aria-haspopup="dialog" aria-expanded="' + (pk ? 'true' : 'false') + '" aria-label="바로 가기 고르기"' : '') + '>'
        + (icon ? '<span class="nq-ic">' + icon + '</span>' : '')
        + (name ? '<span class="nq-lb">' + name + '</span>' : '')
        + '<span class="nq-pop" role="tooltip">' + pop + '</span></button>';
    }
    var ctx = ctxNow(), html = '';
    picks().forEach(function(k){
      if (!shownNow(k, ctx)) return;
      if (k === 'daily') html += card('daily', 'pri', '<i class="nq-dot" aria-hidden="true"></i>', '오늘 일기', '<b>오늘 일기 쓰기</b>' + esc(dailySub()) + '<em>단축키<kbd>D</kbd></em>');
      else if (k === 'cap') html += card('cap', '', ICON.plus, '한 줄 담기', '<b>한 줄 담기</b>떠오른 생각을 한 줄로 — 오늘 일기 끝에 붙어요<em>단축키<kbd>N</kbd></em>');
      else if (k === 'find'){
        var lexN = kcount('lexicon');
        html += card('find', '', ICON.find, '단어 찾기', '<b>단어 찾기</b>국어사전 · 위키백과 · 영어 사전' + (lexN ? ' — 내 사전 ' + lexN.toLocaleString() + '단어' : '') + '<em>단축키<kbd>L</kbd></em>');
      }
      else if (k === 'cont') html += card('cont', '', ICON.back, '이어 쓰기', '<b>이어 쓰기</b>' + esc(ctx.rec.title) + '<em>마지막으로 연 글 · ' + esc(ago(ctx.rec.at)) + '</em>');
      else if (k === 'due') html += card('due', '', ICON.clock, '돌아볼 것 <span class="nq-n">' + ctx.due + '</span>', '<b>돌아볼 것 ' + ctx.due + '</b>' + esc(dueSub() || '밀린 기록') + '<em>아래 REVIEW DUE 로</em>');
      else if (k === 'quiz'){
        var q = quizCounts();
        html += card('quiz', '', ICON.cards, '단어 복습' + (q.due ? ' <span class="nq-n">' + q.due + '</span>' : ''),
          '<b>단어 복습</b>' + (q.due || q.fresh ? '오늘 복습 ' + q.due + (q.fresh ? ' · 새 단어 ' + q.fresh : '') : '오늘 볼 단어는 다 봤어요 — 연습은 언제든') + '<em>VOCAB QUIZ 를 크게 보기로 바로</em>');
      }
      else if (k === 'brief') html += card('brief', '', ICON.sun, '오늘 브리핑', "<b>오늘 브리핑</b>관심 종목 · 오늘 일정 한눈에<em>아래 DAILY DESK › TODAY'S BRIEFING 으로</em>");
      else if (k === 'macro') html += card('macro', '', ICON.chart, 'MACRO', '<b>MACRO</b>시장 지표 · 금리 · 환율 · 뉴스<em>MARKETS › MACRO 로</em>');
      else if (k === 'follow') html += card('follow', '', ICON.flag, '팔로업', '<b>팔로업 데스크</b>지켜보는 종목을 단계별로 · 메모 · 공시<em>RESEARCH › 팔로업 으로</em>');
      else if (k === 'stock'){
        var sn = kcount('stock');
        html += card('stock', '', ICON.candle, '종목 노트', '<b>종목 노트</b>종목마다 한 페이지 — 논거 · 공부 · 차트' + (sn ? '<em>공부 페이지 ' + sn + '개</em>' : '<em>KNOWLEDGE › 종목 으로</em>'));
      }
      else if (k === 'media'){
        var mn = kcount('media');
        html += card('media', '', ICON.play, '영상 기록', '<b>영상 기록</b>본 영상을 분류별로 모아 두는 곳' + '<em>' + (mn ? '기록한 영상 ' + mn + '개 · ' : '') + 'KNOWLEDGE › MEDIA 로</em>');
      }
      else if (k === 'books'){
        var bn = kcount('books', function(x){ return x.groupId === 'grp_books_reading'; });
        html += card('books', '', ICON.book, '읽는 책', '<b>읽는 책</b>' + (bn ? '읽는 중 ' + bn + '권' : '읽는 중인 책을 모아 둔 곳') + '<em>KNOWLEDGE › BOOKS 로</em>');
      }
      else if (k === 'search') html += card('search', '', ICON.search, '검색', '<b>검색</b>노트 · 단어 · 종목 · 명령을 한 번에<em>단축키<kbd>Ctrl K</kbd></em>');
    });
    html += card('more', 'nq-more' + (pk ? ' nq-open' : ''), ICON.more, '', '<b>바로 가기 고르기</b>무엇을 · 어떤 순서로 둘지 고르기<em>최대 ' + MAXP + '개 · 이 기기에만 기억</em>');
    if (row.__html !== html){ row.innerHTML = html; row.__html = html; }

    /* 히어로 문구가 나타난 뒤에 따라 나타난다 (인트로가 끝나기 전에는 숨어 있다) */
    var ready = shownOnce || deco.classList.contains('show');
    if (ready){
      shownOnce = true;
      requestAnimationFrame(function(){
        if (!row.classList.contains('show')){
          row.classList.add('show');
          /* 차례로 떠오르기는 처음 한 번만 — 창으로 돌아오거나 '2시간 전' 같은 글이 바뀌어 다시 그려도 그대로 */
          setTimeout(function(){ row.classList.add('nq-done'); }, 1300);
        }
      });
    }
  }

  /* 누르면 */
  function run(act, b){
    var go = window.__nnGo || {}, sw = window.switchPage;
    if (act === 'daily' && go.dailyToday) go.dailyToday();
    else if (act === 'find' && go.lookup) go.lookup('');
    else if (act === 'cap' && window.__nnCapture) window.__nnCapture.open();
    else if (act === 'cont'){ var r = list(1, true)[0]; if (r) r.open(); }
    else if (act === 'due'){
      var box = document.getElementById('ddReview');
      /* DAILY DESK 에서 REVIEW DUE 칸을 접어 두었으면 펼친 뒤 간다 — 접힌 머리만 보고 '없네' 하지 않게 (nn-desk.js) */
      try { var dk = window.__nnDesk; if (dk && dk.folded().review) dk.fold('review'); } catch(x) {}
      if (box) { try { box.scrollIntoView({ behavior:'smooth', block:'center' }); } catch(x) { box.scrollIntoView(); } }
    }
    else if (act === 'quiz') openQuiz();
    else if (act === 'brief') goBrief();
    else if (act === 'macro'){ if (typeof sw === 'function') sw('macro'); }
    else if (act === 'follow'){ if (window.__nnRoute && window.__nnRoute.go) window.__nnRoute.go('research/follow'); else if (typeof sw === 'function') sw('research'); }
    else if (act === 'stock' || act === 'media' || act === 'books'){ if (typeof sw === 'function') sw(act); }
    else if (act === 'search'){ if (typeof window.__nnCmdk === 'function') window.__nnCmdk(); }
    else if (act === 'more'){ if (pk) closePicker(); else openPicker(b); }
  }
  /* 단어 복습 — 용어 칸을 열고 퀴즈가 그려지면 크게 보기로 */
  function openQuiz(){
    var sw = window.switchPage; if (typeof sw !== 'function') return;
    sw('lexicon');
    var n = 0;
    (function wait(){
      var S = window.__nnSrs, h = document.getElementById('lexQuizHost');
      if (S && S.focus && h && h.getClientRects().length && h.querySelector('.lex-quiz, .lq-stage, .lq-term, .lq-done')){ try { S.focus(true); } catch(e) {} return; }
      if (++n < 40) setTimeout(wait, 100);
    })();
  }
  /* 오늘 브리핑 — 접어 두었으면 펼치고, 띠 밑으로 */
  function goBrief(){
    try { var dk = window.__nnDesk; if (dk && dk.folded().brief) dk.fold('brief'); } catch(x) {}
    var el = document.getElementById('ddBrief'); if (!el) return;
    function navH(){ try { var nv = document.querySelector('.nav'); if (nv) return nv.getBoundingClientRect().height + 16; } catch(x) {} return 69; }
    var y = el.getBoundingClientRect().top + window.pageYOffset - navH();
    try { window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); } catch(x) { window.scrollTo(0, Math.max(0, y)); }
    /* 위쪽 칸이 늦게 그려지거나 접고 펴며 자리가 밀리면 — 다 내려간 뒤 한 번 더 맞춘다 */
    setTimeout(function(){
      var t = el.getBoundingClientRect().top, want = navH();
      if (Math.abs(t - want) > 24){ var y2 = Math.max(0, t + window.pageYOffset - want); try { window.scrollTo({ top: y2 }); } catch(x) { window.scrollTo(0, y2); } }
    }, 750);
  }

  /* ── 고르기 판 ── */
  var pk = null, pkBtn = null, pkScrim = null, dragK = null;
  function isMob(){ return !!(window.matchMedia && matchMedia('(max-width:768px)').matches); }
  function pickRow(k, on, idx, n, ctx){
    var c = CAT[k], hid = on && !shownNow(k, ctx);
    var ic = k === 'daily' ? '<i class="nqp-dot" aria-hidden="true"></i>' : (ICON[c.ic] || '');
    if (!on) return '<button type="button" class="nqp-ch" data-p="tog" data-k="' + k + '" title="' + esc(c.ds) + '" aria-label="' + esc(c.nm) + ' 넣기 — ' + esc(c.ds) + '"><i>＋</i><span class="nqp-ic">' + ic + '</span>' + esc(c.nm) + '</button>';
    return '<li class="nqp-r' + (on ? ' on' : '') + '" data-k="' + k + '"' + (on && !isMob() ? ' draggable="true"' : '') + '>'
      + (on ? '<span class="nqp-g" aria-hidden="true" title="끌어서 순서 바꾸기">⠿</span>' : '')
      + '<button type="button" class="nqp-c" data-p="tog" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + esc(c.nm) + (on ? ' 빼기' : ' 넣기') + '"></button>'
      + '<span class="nqp-ic">' + ic + '</span>'
      + '<span class="nqp-t"><b>' + esc(c.nm) + '</b><span>' + esc(c.ds) + (hid ? ' — <em>' + esc(c.cond) + '</em>' : '') + '</span></span>'
      + (on ? '<span class="nqp-mv"><button type="button" data-p="up"' + (idx === 0 ? ' disabled' : '') + ' aria-label="' + esc(c.nm) + ' 앞으로" title="앞으로">↑</button>'
            + '<button type="button" data-p="down"' + (idx === n - 1 ? ' disabled' : '') + ' aria-label="' + esc(c.nm) + ' 뒤로" title="뒤로">↓</button></span>' : '')
      + '</li>';
  }
  function paintPicker(focusSel){
    if (!pk) return;
    var sel = picks(), ctx = ctxNow(), rest = ORDER.filter(function(k){ return sel.indexOf(k) < 0; });
    pk.innerHTML = '<div class="nqp-h"><b>바로 가기 고르기</b><button type="button" class="nqp-x" data-p="close" aria-label="닫기">✕</button></div>'
      + '<div class="nqp-s">최대 ' + MAXP + '개 · ' + (isMob() ? '↑↓' : '끌거나 ↑↓') + ' 로 순서 · 이 기기에만 기억</div>'
      + '<div class="nqp-sec">보이는 것<i>' + sel.length + ' / ' + MAXP + '</i></div>'
      + '<ol class="nqp-l nqp-on">' + sel.map(function(k, i){ return pickRow(k, true, i, sel.length, ctx); }).join('') + '</ol>'
      + (rest.length ? '<div class="nqp-sec">더 넣을 수 있는 것</div><div class="nqp-chips nqp-off">' + rest.map(function(k){ return pickRow(k, false, -1, 0, ctx); }).join('') + '</div>' : '')
      + '<div class="nqp-hint" aria-live="polite"></div>'
      + '<div class="nqp-f"><button type="button" class="nqp-rs" data-p="reset"' + (sel.join() === DEF_PICK.join() ? ' disabled style="visibility:hidden"' : '') + '>처음대로</button>'
      + '<button type="button" class="nqp-ok" data-p="close">완료</button></div>';
    if (focusSel){ var f = pk.querySelector(focusSel); if (f && !f.disabled){ try { f.focus({ preventScroll:true }); } catch(e) { f.focus(); } } }
  }
  function placePicker(){
    if (!pk || pk.classList.contains('nqp-m')) return;
    var btn = document.querySelector('#nnQuick .nq-more') || pkBtn; if (!btn) return;     /* 줄을 다시 그리면 단추가 새것으로 바뀐다 */
    var row = document.getElementById('nnQuick'), rr = (row || btn).getBoundingClientRect(), br = btn.getBoundingClientRect();
    var w = pk.offsetWidth || 372;
    var left = Math.max(12, Math.min(rr.left, window.innerWidth - w - 12));
    pk.style.left = Math.round(left + window.pageXOffset) + 'px';
    pk.style.top = Math.round(br.bottom + window.pageYOffset + 12) + 'px';
  }
  function changed(sel, focusSel){
    setPicks(sel);
    paintPicker(focusSel);
    render();
  }
  function onPickClick(e){
    var t = e.target.closest ? e.target.closest('[data-p], .nqp-r') : null;
    if (!t || !pk.contains(t)) return;
    var p = t.getAttribute('data-p'), r = t.closest('.nqp-r'), k = t.getAttribute('data-k') || (r ? r.getAttribute('data-k') : '');
    if (!p) return;
    var sel = picks();
    if (p === 'close'){ closePicker(true); return; }
    if (p === 'reset'){ changed(DEF_PICK.slice(), '.nqp-ok'); return; }
    var i = sel.indexOf(k);
    if (p === 'tog'){
      if (i >= 0){
        if (sel.length <= 1){ var h1 = pk.querySelector('.nqp-hint'); if (h1) h1.textContent = '하나는 남겨 두세요.'; return; }
        sel.splice(i, 1); changed(sel, '.nqp-off .nqp-ch[data-k="' + k + '"]');
      } else {
        if (sel.length >= MAXP){
          var hint = pk.querySelector('.nqp-hint'); if (hint) hint.textContent = '바로 가기는 ' + MAXP + '개까지예요 — 위에서 하나를 빼고 넣어 주세요.';
          var on = pk.querySelector('.nqp-on'); if (on){ on.classList.remove('nqp-full'); void on.offsetWidth; on.classList.add('nqp-full'); }
          return;
        }
        sel.push(k); changed(sel, '.nqp-on .nqp-r[data-k="' + k + '"] .nqp-c');
      }
      return;
    }
    if ((p === 'up' || p === 'down') && i >= 0){
      var j = p === 'up' ? i - 1 : i + 1;
      if (j < 0 || j >= sel.length) return;
      sel.splice(i, 1); sel.splice(j, 0, k);
      changed(sel, '.nqp-on .nqp-r[data-k="' + k + '"] [data-p="' + p + '"]');
    }
  }
  /* 끌어서 순서 (넓은 화면) */
  function onDragStart(e){
    var r = e.target.closest ? e.target.closest('.nqp-on .nqp-r') : null; if (!r) return;
    dragK = r.getAttribute('data-k'); r.classList.add('dragging');
    try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragK); } catch(x) {}
  }
  function onDragOver(e){
    if (!dragK) return;
    var r = e.target.closest ? e.target.closest('.nqp-on .nqp-r') : null; if (!r) return;
    e.preventDefault();
    var after = (e.clientY - r.getBoundingClientRect().top) > r.offsetHeight / 2;
    pk.querySelectorAll('.drop-b, .drop-a').forEach(function(x){ if (x !== r) x.classList.remove('drop-b', 'drop-a'); });
    r.classList.toggle('drop-a', after); r.classList.toggle('drop-b', !after);
  }
  function onDrop(e){
    if (!dragK) return;
    var r = e.target.closest ? e.target.closest('.nqp-on .nqp-r') : null;
    e.preventDefault();
    var k = dragK; dragK = null;
    if (!r){ paintPicker(); return; }
    var to = r.getAttribute('data-k'), after = r.classList.contains('drop-a'), sel = picks();
    if (to === k){ paintPicker(); return; }
    sel.splice(sel.indexOf(k), 1);
    var at = sel.indexOf(to) + (after ? 1 : 0);
    sel.splice(at, 0, k);
    changed(sel);
  }
  function onDragEnd(){ dragK = null; if (pk) pk.querySelectorAll('.dragging, .drop-b, .drop-a').forEach(function(x){ x.classList.remove('dragging', 'drop-b', 'drop-a'); }); }
  function onKey(e){ if (pk && (e.key === 'Escape' || e.key === 'Esc')){ e.preventDefault(); e.stopPropagation(); closePicker(true); } }
  function onOutside(e){
    if (!pk) return;
    if (pk.contains(e.target)) return;
    if (pkBtn && pkBtn.contains && pkBtn.contains(e.target)) return;
    var mb = e.target.closest ? e.target.closest('#nnQuick .nq-more') : null; if (mb) return;
    closePicker(false);
  }
  function openPicker(btn){
    if (!btn) btn = document.querySelector('#nnQuick .nq-more');
    if (!btn) return;
    closePicker();
    pkBtn = btn;
    var mob = isMob();
    pk = document.createElement('div'); pk.id = 'nqPick';
    if (mob) pk.className = 'nqp-m';
    pk.setAttribute('role', 'dialog'); pk.setAttribute('aria-label', '바로 가기 고르기');
    if (mob){ pkScrim = document.createElement('div'); pkScrim.id = 'nqPickScrim'; pkScrim.addEventListener('click', function(){ closePicker(true); }); document.body.appendChild(pkScrim); }
    document.body.appendChild(pk);
    document.documentElement.classList.add('nq-pick-open');
    pk.addEventListener('click', onPickClick);
    pk.addEventListener('dragstart', onDragStart);
    pk.addEventListener('dragover', onDragOver);
    pk.addEventListener('drop', onDrop);
    pk.addEventListener('dragend', onDragEnd);
    document.addEventListener('keydown', onKey, true);
    setTimeout(function(){ if (pk) document.addEventListener('mousedown', onOutside, true); }, 0);
    window.addEventListener('resize', placePicker);
    paintPicker('.nqp-on .nqp-c');
    placePicker();
    render();
  }
  function closePicker(refocus){
    if (!pk && !pkScrim) return;
    if (pk) pk.remove();
    if (pkScrim) pkScrim.remove();
    pk = null; pkScrim = null; dragK = null;
    document.documentElement.classList.remove('nq-pick-open');
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('mousedown', onOutside, true);
    window.removeEventListener('resize', placePicker);
    render();
    if (refocus){ var b = document.querySelector('#nnQuick .nq-more'); if (b){ try { b.focus({ preventScroll:true }); } catch(e) {} } }
    pkBtn = null;
  }
  function boot(){
    hookNotes();
    bootstrap();
    render();
    /* 인트로가 끝나 문구가 보일 때를 기다린다 */
    var tries = 0;
    (function wait(){
      var deco = document.getElementById('nnDeco');
      if (deco && deco.classList.contains('show')){ render(); return; }
      if (++tries < 80) setTimeout(wait, 250); else { shownOnce = true; render(); }
    })();
    /* 늦게 뜨는 것들(THESIS · 복습 목록 · 로그인) 뒤에 한 번씩 더 */
    setTimeout(function(){ hookNotes(); render(); }, 1500);
    setTimeout(function(){ hookNotes(); bootstrap(); render(); }, 4500);
    window.addEventListener('nn:sync', function(){ render(); });
    window.addEventListener('nn:thesis', function(){ render(); });   /* 30초 점검 뒤 '돌아볼 것' 수를 바로 (2026-12-01) */
    window.addEventListener('nn:vault-reloaded', function(){ bootstrap(); render(); });
    window.addEventListener('focus', function(){ render(); });
    /* 홈으로 돌아올 때 새로 그린다 */
    var orig = window.switchPage;
    if (typeof orig === 'function' && !orig.__quickWrapped){
      var w = function(name){
        if (pk) closePicker();                       /* 다른 탭으로 가면 고르기 판은 닫는다 */
        var r = orig.apply(this, arguments);
        if (name === 'home') setTimeout(render, 60);
        return r;
      };
      copyProps(orig, w); w.__quickWrapped = true; window.switchPage = w;
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(boot, 0); });
  else setTimeout(boot, 0);

  window.__nnQuickRender = render;
  window.__nnQuick = { render: render, picks: picks, setPicks: function(a){ setPicks(a); render(); }, open: openPicker, close: closePicker, catalog: ORDER.slice(), max: MAXP };
})();
