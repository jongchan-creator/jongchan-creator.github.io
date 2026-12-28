/* ══════════════════════════════════════════════════════════════════════
   NEWNORMAL — 모바일 메뉴 (nn-mobilenav.js)

   왜 만들었나
     휴대폰(≤768px)에서 KNOWLEDGE·MARKETS·PORTFOLIO 하위 탭 12개가
     전혀 열리지 않았다. 원인은 nn-style.css 의

       @media (max-width:768px){ .nav-links{ overflow-x:auto; overflow-y:hidden } }

     드롭다운은 .nav-links 바깥 아래쪽에 절대배치로 그려지는데,
     overflow-y:hidden 이 그 부분(약 142px)을 통째로 잘라냈다.
     화살표는 ▲로 뒤집히는데 메뉴는 안 보이는 상태였다.

     overflow-y 만 visible 로 되돌릴 수는 없다. CSS 규격상 한 축이
     auto 이면 반대 축의 visible 은 auto 로 승격되어 어차피 잘린다.
     그래서 모바일에서는 드롭다운을 쓰지 않고 전체화면 메뉴로 바꾼다.

   설계 원칙
     · 메뉴 내용을 하드코딩하지 않는다. 열 때마다 .nav-links 를 훑어
       그대로 옮긴다. 그래야 사용자가 만든 탭·숨긴 탭이 자동 반영되고,
       앞으로 탭이 늘어나도 이 파일을 고칠 일이 없다.
     · 원래 버튼을 옮기지 않고 .click() 으로 위임한다.
       switchPage·모달 열기 등 기존 동작이 그대로 살아 있어야 한다.
     · 패널은 body 에 붙인다. .nav 안에 두면 같은 잘림이 재발한다.
     · 스타일은 이 파일이 직접 주입한다. 586KB 짜리 nn-style.css 의
       규칙 순서를 건드리지 않기 위해서다(같은 셀렉터 113군데 중복).

   2026-12-28 v5 (예시 사진으로 고르신 모양)
     ① 휴대폰 맨 아래 메뉴 줄 — html[data-nn-bar]
          a = 떠 있는 알약(홈 · 노트 · ＋ · 내 종목 · 자산). ＋ 는 떠 있던 '한 줄 담기'를 가운데로 옮긴 것
          b = 화면 폭 띠(홈 · 노트 · 매크로 · 내 종목 · 자산). ＋ 는 그 위에 그대로
        전체 메뉴는 지금처럼 오른쪽 위. 고른 칸은 그 탭의 상징색. 글을 쓰거나 창이 열려 있으면 숨는다.
     ② 메뉴의 한글 이름 — html[data-nn-ko]
          a = 영문 옆에 작은 한글 · b = 한글을 앞에 크게, 영문은 작게
        단추의 글자는 그대로 두고(다른 파일이 읽는다) data-ko 를 그림으로만 붙인다.

   로딩 순서: … → nn-modules.js → nn-mobilenav.js   (맨 마지막)
   ══════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if(window.__nnMnav) return;

  var BP = 768;                 /* 이 폭 이하에서 모바일 메뉴로 전환 */
  var panel = null, scrim = null, open = false, lastFocus = null;

  function esc(x){ return String(x==null?'':x)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  /* ── 고른 모양 · 한글 이름 · 아래 메뉴 줄 (v5) ── */
  var LOOK = { bar:'a', ko:'a' }, root = document.documentElement;
  ['bar','ko'].forEach(function(k){ if(!root.hasAttribute('data-nn-' + k)) root.setAttribute('data-nn-' + k, LOOK[k]); });
  var KO = { 'nav-home':'홈', 'nav-notes':'책 · 단어 · 일기', 'nav-thesis':'생각의 기록', 'nav-macro':'시장 지표', 'nav-research':'종목 찾기',
             'nav-mystock':'내 종목', 'nav-assets':'자산 관리', 'nav-flow':'지식에서 자본까지', 'nav-about':'소개' };
  var KO_G = { KNOWLEDGE:'지식', MARKETS:'시장', PORTFOLIO:'투자' };
  function ic(d){ return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  var BAR = [
    { p:'home',    t:'홈',      c:'#f2d8a2', i:ic('<path d="M4 11.2 12 4.5l8 6.7V19a1 1 0 0 1-1 1h-4.6v-5.4H9.6V20H5a1 1 0 0 1-1-1z"/>') },
    { p:'notes',   t:'노트',    c:'#dcae84', i:ic('<path d="M6 4h10.5A1.5 1.5 0 0 1 18 5.5V20H7.5A1.5 1.5 0 0 1 6 18.5zM6 17.4h12M9.4 8.2h5.2M9.4 11.4h3.4"/>') },
    { p:'macro',   t:'매크로',  c:'#ff8a3d', only:'b', i:ic('<path d="M4 19.5h16M5 15.4l4.4-4.6 3.4 2.9L19 7M15.2 7H19v3.8"/>') },
    { p:'+',       t:'한 줄 담기', only:'a' },
    { p:'mystock', t:'내 종목', c:'#7fded6', i:ic('<path d="M7 4.5v3M7 14.5v5M17 4.5v5M17 16.5v3M12 6.5v2M12 13.5v3"/><rect x="5.2" y="7.5" width="3.6" height="7" rx="1"/><rect x="10.2" y="8.5" width="3.6" height="5" rx="1"/><rect x="15.2" y="9.5" width="3.6" height="7" rx="1"/>') },
    { p:'assets',  t:'자산',    c:'#ff6b6b', i:ic('<path d="M12 3.8a8.2 8.2 0 1 0 8.2 8.2H12z"/><path d="M15.4 3.9a8.2 8.2 0 0 1 4.7 4.7h-4.7z"/>') }
  ];

  function isMobile(){ return window.innerWidth <= BP; }

  /* ══════════════════════════════════════════════════════
     스타일 — 문서 맨 끝에 주입하므로 nn-style.css 를 이긴다
     ══════════════════════════════════════════════════════ */
  var CSS = [
  '#nnMnavCtrls{display:none;align-items:center;gap:6px;flex:none;margin-left:auto}',
  '#nnMnavCtrls button{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.16);',
  '  border-radius:999px;color:rgba(255,255,255,.82);cursor:pointer;display:inline-flex;',
  '  align-items:center;justify-content:center;padding:0;transition:background .18s,border-color .18s}',
  '#nnMnavCtrls button:active{background:rgba(201,169,110,.22);border-color:rgba(201,169,110,.5)}',
  '#nnMnavSearch{width:36px;height:36px}',
  '#nnMnavBtn{width:40px;height:36px;position:relative}',
  '#nnMnavBtn .bar{position:absolute;left:11px;right:11px;height:1.5px;background:currentColor;border-radius:2px;',
  '  transition:transform .26s cubic-bezier(.4,0,.2,1),opacity .18s}',
  '#nnMnavBtn .b1{top:12px} #nnMnavBtn .b2{top:17px} #nnMnavBtn .b3{top:22px}',
  '#nnMnavBtn.on .b1{transform:translateY(5px) rotate(45deg)}',
  '#nnMnavBtn.on .b2{opacity:0}',
  '#nnMnavBtn.on .b3{transform:translateY(-5px) rotate(-45deg)}',
  '#nnMnavBtn .nn-dot{position:absolute;top:7px;right:7px;width:6px;height:6px;border-radius:50%;',
  '  background:#e0a94a;box-shadow:0 0 8px rgba(224,169,74,.8);display:none}',
  '#nnMnavBtn.has-due .nn-dot{display:block}',

  /* 가림막 */
  '#nnMnavScrim{position:fixed;inset:0;z-index:998;background:rgba(4,4,6,.62);backdrop-filter:blur(3px);',
  '  opacity:0;pointer-events:none;transition:opacity .26s ease}',
  '#nnMnavScrim.show{opacity:1;pointer-events:auto}',

  /* 패널 */
  '#nnMnavPanel{position:fixed;top:0;right:0;bottom:0;z-index:999;width:86vw;max-width:390px;',
  '  background:rgba(11,11,14,.97);backdrop-filter:blur(18px);',
  /* 그림자와 보임은 열렸을 때만 — 닫힌 패널은 화면 밖에 있어도 그림자가 왼쪽으로 60px 뻗어
     데스크톱의 밝은 바탕에서 오른쪽 끝이 회색 띠로 보였다 (개선제안 F-3) */
  '  border-left:.5px solid rgba(201,169,110,.22);box-shadow:none;visibility:hidden;',
  '  transform:translateX(102%);transition:transform .3s cubic-bezier(.32,.72,0,1),visibility 0s linear .3s;',
  '  display:flex;flex-direction:column;overscroll-behavior:contain;',
  '  padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}',
  '#nnMnavPanel.show{transform:translateX(0);visibility:visible;box-shadow:-18px 0 60px -12px rgba(0,0,0,.8);',
  '  transition:transform .3s cubic-bezier(.32,.72,0,1),visibility 0s}',

  '.nnmn-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex:none;',
  '  padding:16px 18px 13px;border-bottom:.5px solid rgba(201,169,110,.16)}',
  '.nnmn-brand{font-family:\'Orbitron\',\'Bebas Neue\',sans-serif;font-size:14px;font-weight:700;',
  '  letter-spacing:.2em;color:#f0ede6;text-shadow:0 0 14px rgba(255,255,255,.28)}',
  '.nnmn-x{width:34px;height:34px;flex:none;border-radius:50%;border:1px solid rgba(255,255,255,.16);',
  '  background:rgba(255,255,255,.05);color:rgba(255,255,255,.75);font-size:17px;line-height:1;cursor:pointer}',

  '.nnmn-body{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:6px 0 26px}',

  /* 돌아볼 것 */
  '.nnmn-due{margin:12px 14px 4px;padding:11px 13px;border-radius:12px;',
  '  background:rgba(224,169,74,.1);border:1px solid rgba(224,169,74,.3)}',
  '.nnmn-due b{display:block;font-size:11.5px;color:#e0a94a;letter-spacing:.02em;margin-bottom:3px}',
  '.nnmn-due span{font-size:11px;color:rgba(255,255,255,.55);line-height:1.5}',

  /* 그룹 */
  '.nnmn-grp{margin:16px 0 2px;padding:0 20px;font-family:\'Bebas Neue\',sans-serif;font-size:10px;',
  '  letter-spacing:.24em;color:rgba(201,169,110,.72)}',
  '.nnmn-rule{height:.5px;background:rgba(201,169,110,.16);margin:6px 18px 4px}',

  /* 항목 */
  '.nnmn-i{display:flex;align-items:center;gap:10px;width:calc(100% - 20px);margin:1px 10px;',
  '  padding:12px 12px;background:transparent;border:0;border-radius:10px;cursor:pointer;',
  '  text-align:left;font-family:\'Pretendard\',sans-serif;font-size:13.5px;letter-spacing:.05em;',
  '  color:rgba(255,255,255,.78);transition:background .15s,color .15s;min-height:44px}',
  '.nnmn-i:active{background:rgba(255,255,255,.07)}',
  '.nnmn-i.on{background:rgba(201,169,110,.14);color:#f0d9a8;font-weight:600}',
  '.nnmn-i.on .nnmn-mk{opacity:1}',
  '.nnmn-mk{width:3px;height:15px;border-radius:2px;background:#c9a96e;opacity:0;flex:none}',
  '.nnmn-t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.nnmn-i.sub{font-size:13px}',
  '.nnmn-i.util{font-size:12.5px;color:rgba(255,255,255,.56)}',
  '.nnmn-cnt{font-size:10.5px;color:rgba(224,169,74,.9);background:rgba(224,169,74,.14);',
  '  border-radius:9px;padding:2px 7px;flex:none}',

  /* 로그인/클라우드 */
  '.nnmn-auth{margin:12px 14px 2px;padding:13px 14px;border-radius:12px;display:flex;align-items:center;',
  '  gap:10px;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.1);cursor:pointer;width:calc(100% - 28px)}',
  '.nnmn-auth .k{font-family:\'Bebas Neue\',sans-serif;font-size:9.5px;letter-spacing:.2em;',
  '  color:rgba(255,255,255,.42);display:block;margin-bottom:2px}',
  '.nnmn-auth .v{font-family:\'Orbitron\',sans-serif;font-size:12px;font-weight:600;letter-spacing:.12em;color:#fff}',
  '.nnmn-auth.cloud .v{color:#c9a96e}',
  '.nnmn-auth .arw{margin-left:auto;color:rgba(255,255,255,.3);font-size:14px}',

  '.nnmn-foot{flex:none;padding:11px 20px 16px;border-top:.5px solid rgba(255,255,255,.07);',
  '  font-size:10.5px;color:rgba(255,255,255,.3);letter-spacing:.05em}',

  /* ── ② 한글 이름 ── */
  '.nav-dropdown .nbtn[data-ko]{display:flex!important;align-items:baseline;gap:12px;width:100%;white-space:nowrap}',
  '.nav-dropdown .nbtn[data-ko]::before{content:attr(data-ko);font-family:\'Pretendard\',sans-serif;letter-spacing:.01em;text-shadow:none}',
  'html[data-nn-ko="a"] .nav-dropdown .nbtn[data-ko]::before{order:2;margin-left:auto;font-size:11.5px;font-weight:500;color:rgba(255,255,255,.62)}',
  'html[data-nn-ko="a"] .nav-dropdown{min-width:236px}',
  'html[data-nn-ko="b"] .nav-dropdown .nbtn[data-ko]{font-size:9.5px!important;opacity:1}',
  'html[data-nn-ko="b"] .nav-dropdown .nbtn[data-ko]::before{font-size:14px;font-weight:600;min-width:112px}',
  'html[data-nn-ko="b"] .nav-dropdown{min-width:230px}',
  '.nnmn-cnt{order:4}',
  'html.nn-menu-open #capFab{display:none!important}',
  '.nnmn-ko{flex:none;font-size:12px;letter-spacing:.01em;color:rgba(255,255,255,.5)}',
  '.nnmn-i.on .nnmn-ko{color:rgba(240,217,168,.75)}',
  'html[data-nn-ko="b"] .nnmn-i.hasko .nnmn-t{order:3;flex:1;font-size:10px;letter-spacing:.14em;color:rgba(255,255,255,.42)}',
  'html[data-nn-ko="b"] .nnmn-i.hasko .nnmn-ko{order:2;font-size:15px;font-weight:600;color:rgba(255,255,255,.88)}',
  'html[data-nn-ko="b"] .nnmn-i.on .nnmn-ko{color:#f0d9a8}',
  '.nnmn-grp i{font-style:normal;font-family:\'Pretendard\',sans-serif;font-size:10.5px;letter-spacing:.04em;color:rgba(255,255,255,.42);margin-left:8px}',

  /* ── ① 아래 메뉴 줄 ── */
  '#nnBar{display:none}',
  '@media (max-width:' + BP + 'px){',
  '  html[data-nn-bar] #nnBar{position:fixed;z-index:2700000;display:flex;align-items:stretch;transition:transform .3s cubic-bezier(.22,1,.36,1),opacity .2s ease;-webkit-tap-highlight-color:transparent}',
  '  #nnBar.hide{transform:translateY(130%);opacity:0;pointer-events:none}',
  '  #nnBar button{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:0;background:none;border:0;cursor:pointer;color:rgba(255,255,255,.66);font:500 10.5px/1.2 \'Pretendard\',sans-serif;letter-spacing:.01em;transition:color .2s}',
  '  #nnBar button svg{display:block;transition:transform .2s}',
  '  #nnBar button:active svg{transform:scale(.9)}',
  '  #nnBar button.on{color:var(--bc);font-weight:700}',
  '  html[data-nn-bar="a"] #nnBar [data-only="b"],html[data-nn-bar="b"] #nnBar [data-only="a"]{display:none}',
  /* a — 떠 있는 알약 */
  '  html[data-nn-bar="a"] #nnBar{left:14px;right:14px;bottom:calc(10px + env(safe-area-inset-bottom,0px));height:64px!important;padding:0 8px;border-radius:32px;background:rgba(16,16,19,.9);-webkit-backdrop-filter:blur(18px) saturate(1.3);backdrop-filter:blur(18px) saturate(1.3);box-shadow:0 18px 38px -14px rgba(0,0,0,.62),0 2px 8px rgba(0,0,0,.18),inset 0 0 0 .5px rgba(242,216,162,.26),inset 0 1px 0 rgba(255,255,255,.07)}',
  '  html[data-nn-bar="a"] #capFab{display:none!important}',
  '  #nnBar .nb-plus{flex:0 0 64px}',
  '  #nnBar .nb-plus span{width:48px;height:48px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#14120f;background:linear-gradient(160deg,#f2d8a2,#c9a96e);box-shadow:0 8px 18px -8px rgba(201,169,110,.9),inset 0 0 0 1px rgba(255,255,255,.28);font:500 27px/1 \'Pretendard\',sans-serif;padding-bottom:3px;box-sizing:border-box}',
  '  #nnBar .nb-plus:active span{transform:scale(.93)}',
  /* b — 화면 폭 띠 */
  '  html[data-nn-bar="b"] #nnBar{left:0;right:0;bottom:0;height:calc(58px + env(safe-area-inset-bottom,0px))!important;padding:0 6px env(safe-area-inset-bottom,0px);background:rgba(13,13,16,.94);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);border-top:.5px solid rgba(242,216,162,.24)}',
  '  html[data-nn-bar="b"] body #capFab{bottom:calc(74px + env(safe-area-inset-bottom,0px))}',
  '  html[data-nn-bar] .nn-toast{bottom:calc(90px + env(safe-area-inset-bottom,0px))!important}',
  '  html[data-nn-bar] .site-footer{padding-bottom:104px!important}',
  /* 첫 화면 아래로 '내 종목' 첫 줄이 살짝 보이던 것(nn-polish v14)을 메뉴 줄 위에서 지킨다 */
  '  html[data-nn-bar="a"] body #page-home .hero,html[data-nn-bar="a"] body #page-home .final{height:calc(100vh - 156px)!important;height:calc(100svh - 156px)!important}',
  '  html[data-nn-bar="b"] body #page-home .hero,html[data-nn-bar="b"] body #page-home .final{height:calc(100vh - 142px)!important;height:calc(100svh - 142px)!important}',
  '  html[data-nn-bar="b"].nn-peek-top body #capFab{bottom:calc(160px + env(safe-area-inset-bottom,0px))}',
  '}',
  '@media print{#nnBar{display:none!important}}',

  /* ── 모바일 전환 ── */
  '@media (max-width:' + BP + 'px){',
  '  .nav .nav-links{display:none!important}',
  '  #nnMnavCtrls{display:flex!important}',
  '  .nav{flex-wrap:nowrap!important;justify-content:space-between!important}',
  '}',
  '@media (min-width:' + (BP+1) + 'px){',
  '  #nnMnavPanel,#nnMnavScrim{display:none!important}',
  '}',
  '@media (prefers-reduced-motion: reduce){',
  '  #nnMnavPanel,#nnMnavScrim,#nnMnavBtn .bar{transition:none!important}',
  '}'
  ].join('');

  function injectCss(){
    if(document.getElementById('nnMnavCss')) return;
    var s = document.createElement('style');
    s.id = 'nnMnavCss';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ══════════════════════════════════════════════════════
     상단 바 — 검색 · 햄버거
     ══════════════════════════════════════════════════════ */
  function buildBar(){
    if(document.getElementById('nnMnavCtrls')) return;
    var nav = document.querySelector('.nav');
    if(!nav) return;

    var box = document.createElement('div');
    box.id = 'nnMnavCtrls';

    var sb = document.createElement('button');
    sb.id = 'nnMnavSearch'; sb.type = 'button';
    sb.setAttribute('aria-label','검색');
    sb.innerHTML = '<svg width="17" height="17" viewBox="0 0 16 16" aria-hidden="true">'
      + '<circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" stroke-width="1.6"/>'
      + '<path d="M11 11 L14.5 14.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
    sb.onclick = function(){
      closePanel();
      var b = document.getElementById('cmdkBtn');
      if(b) b.click();
    };

    var hb = document.createElement('button');
    hb.id = 'nnMnavBtn'; hb.type = 'button';
    hb.setAttribute('aria-label','메뉴 열기');
    hb.setAttribute('aria-expanded','false');
    hb.innerHTML = '<span class="bar b1"></span><span class="bar b2"></span><span class="bar b3"></span>'
                 + '<span class="nn-dot"></span>';
    hb.onclick = function(){ open ? closePanel() : openPanel(); };

    box.appendChild(sb);
    box.appendChild(hb);
    nav.appendChild(box);
  }

  /* ══════════════════════════════════════════════════════
     돌아볼 것 — 검토·복기가 밀린 건수
     ══════════════════════════════════════════════════════ */
  function dueInfo(){
    var conv = 0, jn = 0;
    try{ if(window.__nnConv) conv = window.__nnConv.dueList().length; }catch(e){}
    try{ if(window.__nnJournal) jn = window.__nnJournal.dueList().length; }catch(e){}
    return { conv:conv, journal:jn, total:conv + jn };
  }

  function paintDot(){
    var b = document.getElementById('nnMnavBtn');
    if(!b) return;
    b.classList.toggle('has-due', dueInfo().total > 0);
  }

  /* ══════════════════════════════════════════════════════
     메뉴 내용 — .nav-links 를 훑어 그대로 옮긴다
     ══════════════════════════════════════════════════════ */
  function visible(el){
    if(!el) return false;
    if(el.style && el.style.display === 'none') return false;
    return true;
  }

  function rowFor(btn, cls){
    var label = (btn.textContent || '').replace(/[▾▴▲▼]/g,'').trim();
    if(!label) return null;
    var row = document.createElement('button');
    row.type = 'button';
    row.className = 'nnmn-i' + (cls ? ' ' + cls : '');
    if(btn.classList.contains('active')) row.classList.add('on');

    var mk = document.createElement('span'); mk.className = 'nnmn-mk';
    var t  = document.createElement('span'); t.className = 'nnmn-t'; t.textContent = label;
    row.appendChild(mk); row.appendChild(t);

    if(KO[btn.id]){ var ko = document.createElement('span'); ko.className = 'nnmn-ko'; ko.textContent = KO[btn.id]; row.appendChild(ko); row.classList.add('hasko'); }

    /* 색이 지정된 사용자 탭이면 그 색을 따른다 */
    if(btn.style && btn.style.color) t.style.color = btn.style.color;

    /* 검토가 밀린 탭에 건수 표시 */
    var d = dueInfo();
    if((btn.id === 'nav-conviction' || btn.id === 'nav-flow') && d.conv) addCount(row, d.conv);   /* 2026-12-01: 논거 목록은 FLOW 에 */
    if(btn.id === 'nav-journal'    && d.journal) addCount(row, d.journal);

    row.onclick = function(){
      closePanel();
      /* 패널이 닫히는 동안 원래 버튼을 누른다 */
      setTimeout(function(){ try{ btn.click(); }catch(e){} }, 60);
    };
    return row;
  }

  function addCount(row, n){
    var c = document.createElement('span');
    c.className = 'nnmn-cnt';
    c.textContent = n;
    row.appendChild(c);
  }

  function groupTitle(text){
    var d = document.createElement('div');
    d.className = 'nnmn-grp';
    d.textContent = text;
    if(KO_G[text]){ var i = document.createElement('i'); i.textContent = KO_G[text]; d.appendChild(i); }
    return d;
  }
  function rule(){
    var d = document.createElement('div');
    d.className = 'nnmn-rule';
    return d;
  }

  function buildBody(body){
    body.innerHTML = '';

    /* ── 돌아볼 것 ── */
    var d = dueInfo();
    if(d.total){
      var due = document.createElement('div');
      due.className = 'nnmn-due';
      var parts = [];
      if(d.conv) parts.push('논거 검토 ' + d.conv + '건');
      if(d.journal) parts.push('일지 복기 ' + d.journal + '건');
      due.innerHTML = '<b>돌아볼 때가 됐습니다</b><span>' + esc(parts.join(' · ')) + '</span>';
      body.appendChild(due);
    }

    /* ── 로그인 / 클라우드 ── */
    var wbtn = document.querySelector('.nav-links .wbtn');
    if(wbtn){
      var txt = (wbtn.textContent || '').trim() || 'LOGIN';
      var isCloud = txt.toUpperCase() !== 'LOGIN';
      var a = document.createElement('button');
      a.type = 'button';
      a.className = 'nnmn-auth' + (isCloud ? ' cloud' : '');
      a.innerHTML = '<span><span class="k">' + (isCloud ? 'CLOUD' : 'ACCOUNT') + '</span>'
                  + '<span class="v">' + esc(txt) + '</span></span>'
                  + '<span class="arw">›</span>';
      a.onclick = function(){
        closePanel();
        setTimeout(function(){ try{ wbtn.click(); }catch(e){} }, 60);
      };
      body.appendChild(a);
    }

    /* ── .nav-links 순회 ── */
    var links = document.getElementById('fnCtas') || document.querySelector('.nav-links');
    if(!links) return;

    var utils = [];   /* 배경화면·공유 등 부가 버튼은 맨 아래로 모은다 */

    Array.prototype.forEach.call(links.children, function(node){
      /* 설정(톱니)은 휴대폰 상단에서는 숨겨 두므로 보이는지 보지 않고 '그 밖에'로 모은다 (2026-11 · 개선제안 V-9) */
      if(node.id === 'nnSetBtn'){ utils.push({btn:node, label:'설정 · 백업'}); return; }
      if(!visible(node)) return;

      /* 그룹(드롭다운) */
      if(node.classList && node.classList.contains('nav-group')){
        var trig = node.querySelector('.nav-trigger');
        var name = trig ? (trig.textContent||'').replace(/[▾▴▲▼]/g,'').trim() : '';
        if(name) body.appendChild(groupTitle(name));
        body.appendChild(rule());
        var subs = node.querySelectorAll('.nav-dropdown .nbtn');
        Array.prototype.forEach.call(subs, function(sb){
          if(!visible(sb)) return;
          var r = rowFor(sb, sb.classList.contains('ct-manage') ? 'sub util' : 'sub');
          if(r) body.appendChild(r);
        });
        return;
      }

      /* 낱개 버튼 */
      if(node.classList && node.classList.contains('nbtn')){
        if(node.id === 'bgSwitchBtn'){ utils.push({btn:node, label:'배경화면'}); return; }
        if(node.id === 'shareNavBtn'){ utils.push({btn:node, label:'공유'}); return; }
        var r2 = rowFor(node);
        if(r2) body.appendChild(r2);
        return;
      }

      /* 검색 버튼은 상단 바에 이미 있다 */
      if(node.id === 'cmdkBtn') return;
      /* 로그인은 위에서 따로 처리했다 */
      if(node.classList && node.classList.contains('wbtn')) return;
    });

    if(utils.length){
      body.appendChild(groupTitle('그 밖에'));
      body.appendChild(rule());
      utils.forEach(function(u){
        var row = document.createElement('button');
        row.type = 'button';
        row.className = 'nnmn-i util';
        row.innerHTML = '<span class="nnmn-mk"></span><span class="nnmn-t">' + esc(u.label) + '</span>';
        row.onclick = function(){
          closePanel();
          setTimeout(function(){ try{ u.btn.click(); }catch(e){} }, 60);
        };
        body.appendChild(row);
      });
    }
  }

  /* ══════════════════════════════════════════════════════
     패널 만들기 · 열고 닫기
     ══════════════════════════════════════════════════════ */
  function ensurePanel(){
    if(panel) return;

    scrim = document.createElement('div');
    scrim.id = 'nnMnavScrim';
    scrim.onclick = closePanel;
    document.body.appendChild(scrim);

    panel = document.createElement('div');
    panel.id = 'nnMnavPanel';
    panel.setAttribute('role','dialog');
    panel.setAttribute('aria-modal','true');
    panel.setAttribute('aria-label','전체 메뉴');
    panel.innerHTML =
        '<div class="nnmn-head">'
      +   '<span class="nnmn-brand">NEWNORMAL</span>'
      +   '<button type="button" class="nnmn-x" aria-label="메뉴 닫기">✕</button>'
      + '</div>'
      + '<div class="nnmn-body" id="nnMnavBody"></div>'
      + '<div class="nnmn-foot">읽고, 보고, 배우고, 기록하다</div>';
    document.body.appendChild(panel);

    panel.querySelector('.nnmn-x').onclick = closePanel;

    /* 안쪽에서 좌우로 밀면 닫기 */
    var sx = null;
    panel.addEventListener('touchstart', function(e){
      sx = e.touches && e.touches[0] ? e.touches[0].clientX : null;
    }, {passive:true});
    panel.addEventListener('touchend', function(e){
      if(sx == null) return;
      var ex = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : null;
      if(ex != null && ex - sx > 70) closePanel();
      sx = null;
    }, {passive:true});
  }

  function openPanel(){
    if(!isMobile()) return;
    ensurePanel();
    buildBody(document.getElementById('nnMnavBody'));

    lastFocus = document.activeElement;
    open = true; root.classList.add('nn-menu-open'); paintBar();
    document.body.style.overflow = 'hidden';

    var hb = document.getElementById('nnMnavBtn');
    if(hb){ hb.classList.add('on'); hb.setAttribute('aria-expanded','true'); hb.setAttribute('aria-label','메뉴 닫기'); }

    requestAnimationFrame(function(){
      scrim.classList.add('show');
      panel.classList.add('show');
      setTimeout(function(){
        try{ panel.querySelector('.nnmn-x').focus(); }catch(e){}
      }, 180);
    });
  }

  function closePanel(){
    if(!open) return;
    open = false; root.classList.remove('nn-menu-open');
    document.body.style.overflow = '';
    if(panel) panel.classList.remove('show');
    if(scrim) scrim.classList.remove('show');

    var hb = document.getElementById('nnMnavBtn');
    if(hb){ hb.classList.remove('on'); hb.setAttribute('aria-expanded','false'); hb.setAttribute('aria-label','메뉴 열기'); }

    try{ if(lastFocus && lastFocus.focus) lastFocus.focus(); }catch(e){}
    lastFocus = null;
    setTimeout(paintDot, 400); setTimeout(paintBar, 60);
  }

  /* Esc 로 닫기 · 안에서 Tab 이 빠져나가지 않게 */
  document.addEventListener('keydown', function(e){
    if(!open) return;
    if(e.key === 'Escape'){ e.preventDefault(); closePanel(); return; }
    if(e.key === 'Tab' && panel){
      var f = panel.querySelectorAll('button');
      if(!f.length) return;
      var first = f[0], last = f[f.length-1];
      if(e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
      else if(!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
    }
  });

  /* 데스크톱으로 넓어지면 자동으로 닫는다 */
  var rz = null;
  window.addEventListener('resize', function(){
    clearTimeout(rz);
    rz = setTimeout(function(){ if(!isMobile() && open) closePanel(); }, 150);
  });

  /* ══════════════════════════════════════════════════════
     시작
     ══════════════════════════════════════════════════════ */
  /* ── 한글 이름 붙이기 ── */
  function koNames(){ Object.keys(KO).forEach(function(id){ var b = document.getElementById(id); if(b && b.closest('.nav-dropdown')) b.setAttribute('data-ko', KO[id]); }); }

  /* ── 아래 메뉴 줄 ── */
  var bar = null;
  function pageNow(){ var a = document.querySelector('.page.active'); return a ? a.id.replace(/^page-/, '') : 'home'; }
  function typing(el){ return !!(el && (el.isContentEditable || /^(TEXTAREA|SELECT)$/.test(el.tagName) || (el.tagName === 'INPUT' && !/^(button|checkbox|radio|range|submit|file|color)$/i.test(el.type)))); }
  function busy(){
    if(typing(document.activeElement) || open) return true;
    if(document.querySelector('.hub-modal-ov, .wd-ov, .nn-lightbox, .bga-ov, .cover-modal-ov, .lex-confirm, .ks-ov, .lm-ov, #capOv, #nnSetOv, #siEdOv')) return true;
    var c = document.getElementById('cmdkOv'); return !!(c && c.classList.contains('show'));
  }
  function paintBar(){
    if(!bar) return;
    var n = pageNow();
    Array.prototype.forEach.call(bar.children, function(b){
      var p = b.getAttribute('data-p'), nb = document.getElementById('nav-' + p), on = p === n;
      if(b.classList.contains('on') !== on){ b.classList.toggle('on', on); if(on) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current'); }
      if(p !== '+') b.style.display = nb && nb.style.display === 'none' ? 'none' : '';     /* 숨긴 탭은 여기서도 숨긴다 */
    });
    var h = busy(); if(bar.classList.contains('hide') !== h) bar.classList.toggle('hide', h);
  }
  function makeBar(){
    if(bar || !document.body) return;
    bar = document.createElement('nav'); bar.id = 'nnBar'; bar.setAttribute('aria-label', '자주 쓰는 메뉴');
    BAR.forEach(function(x){
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-p', x.p);
      if(x.only) b.setAttribute('data-only', x.only);
      if(x.p === '+'){ b.className = 'nb-plus'; b.setAttribute('aria-label', '한 줄 담기 — 오늘 일기 끝에 붙입니다'); b.innerHTML = '<span aria-hidden="true">＋</span>'; b.onclick = function(){ if(window.__nnCapture) window.__nnCapture.open(); }; }
      else {
        b.style.setProperty('--bc', x.c); b.innerHTML = x.i + '<span>' + esc(x.t) + '</span>';
        b.onclick = function(){ if(pageNow() === x.p){ window.scrollTo({ top:0, behavior:'smooth' }); return; } if(typeof window.switchPage === 'function') window.switchPage(x.p); };
      }
      bar.appendChild(b);
    });
    document.body.appendChild(bar);
    document.addEventListener('focusin', paintBar);
    document.addEventListener('focusout', function(){ setTimeout(paintBar, 60); });
    try{
      new MutationObserver(paintBar).observe(document.body, { childList:true });
      Array.prototype.forEach.call(document.querySelectorAll('.page, #cmdkOv'), function(p){ new MutationObserver(paintBar).observe(p, { attributes:true, attributeFilter:['class'] }); });
    }catch(e){}
    paintBar();
  }

  function boot(){
    injectCss();
    buildBar();
    koNames();
    makeBar();
    /* 논거·일지 모듈이 늦게 뜨므로 잠시 뒤 한 번 더 확인 */
    setTimeout(paintDot, 1200);
    setTimeout(paintDot, 3200);
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.__nnMnav = { open:openPanel, close:closePanel, refresh:paintDot };
})();
