/* ══════════════════════════════════════════════════════════════════
   NEWNORMAL — 화면 다듬기 (nn-polish.js)   2026-11 신설

   nn-style.css 는 규칙 순서를 바꿀 수 없으므로(같은 선택자가 100곳 넘게 겹친다)
   새로 얹는 다듬기는 이 파일이 <style> 로 주입한다.

   ① 상단 메뉴 띠 (개선제안 V-1)
      메뉴 띠는 일부러 투명하게 만든 것이다(nn-style.css 1011행). 맨 위에서는 그대로 둔다.
      다만 스크롤하면 본문 글자가 메뉴 글자 밑으로 지나가며 겹치고,
      홈의 밝은 구간에서는 흰 글자·흰 테두리(검색·LOGIN)가 흰 바탕에 묻혀 안 보였다.
        html.nn-nav-solid   20px 넘게 내렸을 때 — 메뉴 띠 뒤에 바탕막이 깔린다
        html.nn-nav-light   메뉴 띠 아래가 밝은 바탕(#nnScrollBg)일 때 — 막은 밝게, 글자는 어둡게
      판단은 스크롤·크기 변경·탭 전환·배경 방식 변경 때 한다.
      2026-11-23 바탕막: 띠 자체가 아니라 띠 뒤의 막(.nav::before)에 그린다.
        · 위는 짙고 아래 끝으로 갈수록 투명해진다(아래 경계가 칼같이 잘리지 않는다)
        · 나타나고 사라질 때 투명도로 0.55초 동안 천천히 바뀐다
          (예전에는 그라데이션 바탕을 띠에 바로 넣어서 전환 효과가 먹지 않고 툭 바뀌었다)
      2026-12-01 (회장님: "스크롤하면 생기는 검은 배경이 불필요하게 두껍다") — 얇게
        · 막이 띠 아래로 번지는 길이 30px → 10px (검게 보이던 높이 약 83 → 53px)
        · 띠 높이를 --nn-nav-h 로 알려 준다 — 그 밑에 붙는 것(MACRO 바로 가기 · 글 편집 툴바)이 같이 붙는다
      2026-12-02 (2) 휴대폰(768px 이하) — 아래로 읽어 내려가면 띠가 위로 숨고(0.34초), 조금만 올리면 다시 내려온다.
        맨 위 · 메뉴 판 · 검색창 · 퀴즈 크게 보기가 열려 있으면 늘 보임. 숨은 동안 --nn-nav-h 는 0(밑에 붙던 것들도 함께 올라붙음).
      2026-12-02 (회장님: "배경이 생길 때 글씨들이 위로 올라간다 · 아주 부드럽게 페이드인/아웃") — 다시
        · 내릴 때 띠를 줄이던 것(위아래 여백 11 → 6px)을 걷었다 — 글자가 한 자리에 그대로 있다
        · 막은 띠 안에서만(아래 14px 흐림) — 보이는 띠 높이는 그대로 약 53px
        · 막의 진하기는 내린 만큼 차오른다(4 → 96px) + 0.9초 부드러운 전환(사인 곡선) — 딱 생기지 않고 서서히
      2026-12-15 v10 (회장님: "스크롤을 내리면 생기는 검은 배경이 부자연스럽다 — 배경화면이 검은색이 아니면 검은 띠가 너무 이질적.
                     자연스럽게, 카테고리 글씨가 배경에 묻히지 않게") — 검은 막(84%)을 걷고 '배경화면 색의 유리'로
        · 막 = 뒤를 20px 흐리고(채도 1.4) 그 위에 **배경화면의 그 자리 색**을 옅게 — 베이지 배경이면 베이지빛 젖빛 유리,
          파란 배경이면 파란 유리, 밤 사진이면 어두운 유리. 아래 끝 18px 는 흐려지며 사라진다(띠 높이는 그대로).
        · 배경화면이 밝으면(띠 바로 뒤 부분의 밝기 Y ≥ 0.30) 글자를 짙은 먹색으로(html.nn-nav-light) — 맨 위(막이 없을 때)부터
          같은 색이라 내릴 때 글자색이 바뀌지 않는다. 어두우면 예전처럼 흰 글자.
        · 밝기 · 색은 배경화면 사진을 16×12 로 줄여 화면 비율대로(꽉 채우기 · 가운데) 띠 뒤에 오는 칸만 평균 —
          이 기기에 기억(📱 nn_bg_tone_v1 · 최근 12장). 사진 서버가 막으면 공용 프록시(allorigins · corsproxy)로 한 번 더,
          그래도 못 읽으면 '모름' — 옅은 어두운 유리(58%) + 흰 글자(예전보다 훨씬 옅다 · 하루 뒤 다시 시도).
        · 홈 '첫 화면만' 모드의 단색 바탕(흰 · 검정)이 띠 밑에 오면 그 바탕색 유리(예전처럼).
        · 밝은 배경화면이면 MACRO 바로 가기 줄(#mcChips) 글자 · 메뉴 펼침 판도 그에 맞춘다.

   ② 키보드 초점 표시 (V-10)
      Tab 키로 옮겨 다닐 때만 금색 테두리가 보인다(:focus-visible).
      마우스로 누를 때와 글 입력 칸은 건드리지 않는다 — 입력 칸은 각자 디자인한 표시가 있다.

   ⑦ 책 보드 높이 (V-4) — 아래 CSS 의 설명 참고

   ⑧ READING GOAL — VOCAB QUIZ 와 같은 고급스러운 판 (2026-12-14 v9 · §0-AV)
      회장님: "books 탭의 reading goal 섹션도 vocab quiz 처럼 같은 디자인을 적용해줘."
      · 판: 짙은 유리(뒤 흐림) + 위에서 번지는 금빛 + 고운 입자 + 금빛 테두리를 따라 천천히 도는 빛(10초)
      · 머리: 책 아이콘 + 금빛 그라데이션 'READING GOAL' · 은은히 숨 쉬는 네온 / 연도 · 목표 칸은 금빛 테두리(올리면 번짐)
      · 막대: 25 · 50 · 75% 눈금 + 금빛 그라데이션 채움 + 지나가는 빛 + 끝에 빛나는 점(지금 위치)
      · 목표를 다 채우면(100%) 판 전체가 금빛으로 천천히 숨 쉰다
      · 크기 · 자리(높이 96px)는 그대로 — nn-core 가 그리는 판(_buildReadingGoal)을 고치지 않고 꾸미기만 덧입힌다
        (#bkGoalHost 를 지켜보다 새로 그려지면 다시 꾸민다 · window.__nnGoalDeco)

   ③ 닫힌 서랍의 그림자 (F-3)
      INTEL 서랍(#intelDrawer)은 닫혀 있을 때 화면 오른쪽 밖 20px 지점에 있는데,
      그림자가 왼쪽으로 45px 번져서 밝은 바탕에서는 화면 오른쪽 끝이 회색 띠로 보였다.
      닫혀 있을 때는 그림자를 끄고 보이지 않게 한다.

   로딩 순서: … → nn-lookup.js → nn-polish.js → nn-notes.js
   ══════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if (window.__nnPolish) return;
  window.__nnPolish = true;

  /* 고운 입자(질감) · 책 아이콘 — VOCAB QUIZ(nn-srs.js)와 같은 것 */
  var GRAIN = 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 .94 0 0 0 0 .82 0 0 0 .055 0"/></filter><rect width="100%" height="100%" filter="url(#g)"/></svg>') + '")';
  var BOOK_ICO = '<svg class="bg-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 4.1C6.3 3 4.4 2.7 2.4 3.2v9.1c2-.5 3.9-.2 5.6.9 1.7-1.1 3.6-1.4 5.6-.9V3.2C11.6 2.7 9.7 3 8 4.1z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M8 4.1v9.1" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>';

  var CSS = [
  /* ── ① 메뉴 띠 ── */
  /* 바탕막 — 2026-12-02 다시(회장님: "배경이 생길 때 글씨들이 부자연스럽게 위로 올라간다 · 아주 부드럽게 페이드인/아웃"):
       · 띠 높이는 그대로 둔다(예전엔 내리면 위아래 여백 11 → 6px 로 줄며 글자가 5px 올라갔다). 대신 막이 띠 아래로
         번지지 않게(bottom 0) 띠 안에서 아래 14px 를 흐리게 — 보이는 검은 띠는 지금과 같은 약 53px.
       · 진하기는 내린 만큼(4 → 96px · 부드러운 곡선) 차오르고, 0.9초 사인 곡선 전환(가운데도 가파르지 않게)이 빠른 스크롤 · 탭 전환의 '툭'을 다시 눅인다.
         값(--nn-nav-a)은 띠(.nav)에만 적어 화면 전체를 다시 계산하지 않게 한다. */
  /* 2026-12-15 v10 — 검은 막 → 배경화면 색의 유리: 색(--nn-glass 'r,g,b') · 진하기(--nn-glass-a)는 아래 update() 가 띠(.nav)에 적는다 */
  'html .nav::before{content:"";position:absolute;left:0;right:0;top:0;bottom:0;z-index:-1;pointer-events:none;',
  '  background-color:rgba(var(--nn-glass,12,12,15),var(--nn-glass-a,.58));',
  '  -webkit-backdrop-filter:blur(20px) saturate(1.4);backdrop-filter:blur(20px) saturate(1.4);',
  '  -webkit-mask-image:linear-gradient(180deg,#000 0,#000 calc(100% - 18px),rgba(0,0,0,.5) calc(100% - 8px),transparent 100%);',
  '  mask-image:linear-gradient(180deg,#000 0,#000 calc(100% - 18px),rgba(0,0,0,.5) calc(100% - 8px),transparent 100%);',
  '  opacity:var(--nn-nav-a,0);transition:opacity .9s cubic-bezier(.37,0,.63,1),background-color .7s ease}',
  /* 글 편집 툴바도 띠 바로 밑(띠 +5px)에 붙는다 — 띠 높이가 그대로이므로 58px(휴대폰 약 57px) */
  'html.nn-nav-solid .editor-toolbar.tb-sticky{top:calc(var(--nn-nav-h,53px) + 5px)}',
  /* 밝은 바탕(흰 단색 바탕 · 밝은 배경화면) 위 — 글자는 짙은 먹색(유리 색은 update() 가) */
  '@media (prefers-reduced-motion:reduce){html .nav::before{transition:none}}',
  /* 휴대폰 — 아래로 읽어 내려가면 띠가 위로 살짝 숨고, 조금만 올리면 다시 내려온다 (2026-12-02 · 회장님이 고른 제안)
     띠 밑에 붙는 것(MACRO 바로 가기 · 글 편집 툴바 · 펼친 단어 칸 머리)도 --nn-nav-h 를 따라 함께 올라붙는다 */
  '@media (max-width:768px){',
  '  html .nav{transition:transform .34s cubic-bezier(.4,0,.2,1)}',
  '  html.nn-nav-hide .nav{transform:translateY(-115%)}',
  /* 원래 있던 전환(바탕 · 테두리 · 그림자)은 그대로 두고 top 만 보탠다 — nn-macronav.js 가 뒤에 읽히므로 html 을 붙여 앞선다 */
  '  html #mcChips{transition:top .34s cubic-bezier(.4,0,.2,1),background-color .25s ease,border-color .25s ease,box-shadow .25s ease}',
  '  html .editor-toolbar.tb-sticky{transition:top .34s cubic-bezier(.4,0,.2,1),box-shadow .2s ease,background .2s ease}',
  '  #lexicon-sidebar-list.lx-xpd > .note-group.lx-xp-on > .note-group-header{transition:top .34s cubic-bezier(.4,0,.2,1),background .15s}',
  '}',
  '@media (max-width:768px) and (prefers-reduced-motion:reduce){html .nav{transition:none}}',
  /* 드롭다운 안의 버튼은 어두운 판 위에 있으므로 제외 — 띠에 직접 놓인 것만 */
  'html.nn-nav-light .nav .nav-links > .nbtn,',
  'html.nn-nav-light .nav .nav-links > .nav-group > .nbtn.nav-trigger{color:#2b2823!important;text-shadow:0 0 10px rgba(255,253,248,.6)!important}',
  'html.nn-nav-light .nav .nav-links > .nbtn:hover,',
  'html.nn-nav-light .nav .nav-links > .nav-group:hover > .nbtn.nav-trigger,',
  'html.nn-nav-light .nav .nav-links > .nbtn.active,',
  'html.nn-nav-light .nav .nav-links > .nav-group > .nbtn.nav-trigger.active{color:#14120f!important;text-shadow:0 0 10px rgba(255,253,248,.6)!important}',
  'html.nn-nav-light .nav #bgSwitchBtn,html.nn-nav-light .nav #bgSwitchBtn .bgn-txt{color:#8a6a24!important;text-shadow:0 0 10px rgba(255,253,248,.6)!important}',
  'html.nn-nav-light .nav .sep{background:rgba(20,18,15,.22)!important}',
  'html.nn-nav-light .nav .nav-search{color:#3d3a33!important;background:rgba(20,18,15,.05)!important;border-color:rgba(20,18,15,.24)!important}',
  'html.nn-nav-light .nav .nav-search:hover{color:#14120f!important;border-color:rgba(20,18,15,.45)!important}',
  'html.nn-nav-light .nav .wbtn{color:#14120f!important;background:rgba(20,18,15,.04)!important;border-color:rgba(20,18,15,.42)!important;text-shadow:none!important}',
  'html.nn-nav-light .nav .nn-word .ltr{',
  '  background:linear-gradient(162deg,#14120f 0%,#14120f 30%,#3d3a33 50%,#6b665b 63%,#2b2823 80%,#14120f 100%)!important;',
  '  -webkit-background-clip:text!important;background-clip:text!important;-webkit-text-fill-color:transparent!important;filter:none!important}',
  'html.nn-nav-light .nav #logo-home{color:#14120f!important;text-shadow:none!important}',
  /* 밝은 바탕의 홈에서는 드롭다운 판을 더 짙게 — 원래 55% 투명이라 흰 바탕 위에서 뒤 글자가 비쳐 겹쳐 보였다 */
  'html.nn-lightsurface:not(.nn-bgscroll-dark) .nav .nav-dropdown,html.nn-nav-light .nav .nav-dropdown{background:rgba(14,14,17,.95)!important}',
  /* 밝은 배경화면의 MACRO 바로 가기 줄 — 글자도 먹색(nn-macronav 의 '밝은 바탕' 모습과 같게 · 붙었을 때 판은 nn-macronav 가 밝게) */
  'html.nn-nav-light #mcChips{background:rgba(255,253,248,.3);border-color:rgba(20,18,15,.15)}',
  'html.nn-nav-light #mcChips .mcc{color:rgba(26,26,26,.66)}',
  'html.nn-nav-light #mcChips .mcc:hover{color:#14120f;background:rgba(20,18,15,.06)}',
  'html.nn-nav-light #mcChips .mcc.on{color:#9a3f12;background:rgba(255,110,64,.13);box-shadow:inset 0 0 0 1px rgba(200,80,30,.25)}',
  'html.nn-nav-light #mcChips .mcc.fold{color:rgba(26,26,26,.34)}html.nn-nav-light #mcChips .mcc.fold.on{color:#9a3f12}',
  'html.nn-nav-light #mcChips .mc-act{color:rgba(26,26,26,.5)}html.nn-nav-light #mcChips .mc-act:hover{color:#14120f;background:rgba(20,18,15,.06)}',
  'html.nn-nav-light #mcChips .mc-act.mc-reset{color:#8a6420}',
  'html.nn-nav-light #mcChips .mc-sep{background:rgba(20,18,15,.16)}',
  /* 휴대폰의 검색·메뉴 버튼 */
  'html.nn-nav-light #nnMnavCtrls button{color:#2b2823!important;background:rgba(20,18,15,.05)!important;border-color:rgba(20,18,15,.26)!important}',

  /* ── ② 키보드 초점 ── */
  'button:focus-visible,a:focus-visible,summary:focus-visible,select:focus-visible,[role="button"]:focus-visible,',
  '[tabindex]:not([tabindex="-1"]):not([contenteditable]):focus-visible,',
  'input[type="checkbox"]:focus-visible,input[type="radio"]:focus-visible,input[type="range"]:focus-visible,input[type="file"]:focus-visible{',
  '  outline:2px solid #e8c47e!important;outline-offset:2px!important}',
  'html.nn-nav-light .nav button:focus-visible{outline-color:#8a6a24!important}',

  /* ── ③ 닫힌 INTEL 서랍 ── */
  '#intelDrawer.intel-drawer:not(.open){box-shadow:none!important;visibility:hidden;',
  '  transition:transform .45s cubic-bezier(.16,1,.3,1),visibility 0s linear .45s!important}',
  '#intelDrawer.intel-drawer.open{visibility:visible;',
  '  transition:transform .45s cubic-bezier(.16,1,.3,1),visibility 0s!important}',

  /* ── ④ MACRO 연결 설정 — 연결이 끝난 뒤에는 상자 없이 한 줄로 (개선제안 V-2 · 2026-12-01 더 단순하게) ──
     2026-12-01 회장님: "이미 확인했고 연결 완료한 상태라면 완전 심플하게 접어서, MACRO 머리 부분이 심플하게"
     예전(11-18): 상자는 그대로 두고 안의 카드만 접은 126px 상자('SETUP · 연결 완료' · LIVE 시각 · 데이터 출처 · 초록 점 두 줄 · [설정 열기]).
     지금: 상자 · 테두리 · 위 라벨을 모두 걷고, 설명 아래 글자 한 줄만 —  ● LIVE 00:41:28 기준 · 연결됨 글로벌 시세 · 국내 지수 · 뉴스  ⚙ 연결 설정
           [연결 설정]을 누르면 예전 상자가 그대로 펼쳐진다(키 바꾸기 · 안내). 데이터 출처는 줄에 마우스를 올리면. */
  '#page-macro .macro-panel.mp-min:not(.mp-min-open){display:flex;align-items:center;flex-wrap:wrap;gap:6px 0;max-width:none;margin-top:20px;',
  '  padding:0!important;background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important}',
  '#page-macro .macro-panel.mp-min:not(.mp-min-open):before,#page-macro .macro-panel.mp-min:not(.mp-min-open):after{display:none!important}',
  '#page-macro .macro-panel.mp-min:not(.mp-min-open) .mp-cards,',
  '#page-macro .macro-panel.mp-min:not(.mp-min-open) .mp-guides,',
  '#page-macro .macro-panel.mp-min:not(.mp-min-open) .mp-src{display:none!important}',
  '#page-macro .macro-panel.mp-min:not(.mp-min-open) .mp-top{display:inline-flex;gap:0}',
  '#page-macro .macro-panel.mp-min:not(.mp-min-open) .mp-live{gap:8px}',
  '#page-macro .macro-panel.mp-min:not(.mp-min-open) .mp-live .live-dot{width:6px;height:6px}',
  '#page-macro .macro-panel.mp-min:not(.mp-min-open) .mp-live-txt{flex-direction:row;align-items:baseline;gap:7px;line-height:1}',
  '#page-macro .macro-panel.mp-min:not(.mp-min-open) .mp-live-label{font-size:8px;letter-spacing:.2em}',
  '#page-macro .macro-panel.mp-min:not(.mp-min-open) .macro-ts{font-size:12px;font-weight:600;letter-spacing:.02em;color:rgba(255,214,190,.92)}',
  '#page-macro .macro-panel.mp-min:before{content:"SETUP \\00B7  연결 완료"!important}',
  '#mpMini{display:inline-flex;align-items:center;flex-wrap:wrap;gap:6px 9px;',
  '  font-family:\'Pretendard\',\'Noto Sans KR\',sans-serif;font-size:12px;font-weight:500;line-height:1.3;color:rgba(240,237,230,.6)}',
  '#mpMini::before{content:"";width:1px;height:12px;background:rgba(255,255,255,.16);margin:0 6px 0 14px}',
  '#mpMini .mm-ok{display:inline-flex;align-items:center;gap:5px;font-weight:600;color:#9fe3b9;white-space:nowrap}',
  '#mpMini .mm-ok svg{width:12px;height:12px;flex:none}',
  '#mpMini .mm-what{white-space:nowrap}',
  '#mpMini .mm-tg{display:inline-flex;align-items:center;gap:5px;margin-left:8px;cursor:pointer;font-family:inherit;font-size:11.5px;font-weight:600;',
  '  color:rgba(240,237,230,.5);background:transparent;border:1px solid rgba(255,255,255,.13);border-radius:999px;padding:4px 10px 4px 8px;',
  '  transition:color .18s,border-color .18s,background-color .18s}',
  '#mpMini .mm-tg svg{width:12px;height:12px;flex:none}',
  '#mpMini .mm-tg:hover{color:#ffb88a;border-color:rgba(255,138,42,.55);background:rgba(255,138,42,.08)}',
  /* 펼친 상자 — 예전 모양 그대로 · 맨 위 줄에 상태와 [접기] */
  '#page-macro .macro-panel.mp-min.mp-min-open #mpMini{display:flex;margin:14px 0 16px}',
  '#page-macro .macro-panel.mp-min.mp-min-open #mpMini::before{display:none}',
  '#page-macro .macro-panel.mp-min.mp-min-open #mpMini .mm-tg{margin-left:auto}',
  'html.nn-lightsurface:not(.nn-bgscroll-dark) #mpMini{color:#5a5650}',
  'html.nn-lightsurface:not(.nn-bgscroll-dark) #mpMini .mm-ok{color:#1d7a46}',
  'html.nn-lightsurface:not(.nn-bgscroll-dark) #mpMini::before{background:rgba(20,18,15,.2)}',
  'html.nn-lightsurface:not(.nn-bgscroll-dark) #mpMini .mm-tg{color:#5a5650;border-color:rgba(20,18,15,.2)}',
  'html.nn-lightsurface:not(.nn-bgscroll-dark) #page-macro .macro-panel.mp-min:not(.mp-min-open) .macro-ts{color:#8a4a24}',
  /* 머리말이 짧아졌으니 시세 띠까지의 빈 곳도 조금 줄인다(76 → 56px) */
  '#page-macro .macro-tickers{margin-top:56px}',
  '@media (max-width:600px){#mpMini::before{display:none}#page-macro .macro-panel.mp-min:not(.mp-min-open){gap:8px 0}',
  '  #page-macro .macro-panel.mp-min:not(.mp-min-open) .mp-top{flex:1 1 100%}#mpMini .mm-tg{margin-left:auto}}',

  /* 검색창이 닫히며 흐려지는 0.18초 동안에도 목록이 눌려서, Esc 직후의 클릭이 엉뚱한 기록을 열 수 있었다 */
  '#cmdkOv:not(.show){pointer-events:none}',

  /* ── ⑤ 휴대폰의 ASSETS 메뉴 (개선제안 M-1) ──
     예전: 메뉴 버튼 15개가 두 줄씩 쌓여 519px 를 차지하고, 내용은 그 아래 1,107px 에서 시작했다.
           버튼을 눌러도 화면 밖에서 내용이 바뀌어 아무 일도 안 일어난 것처럼 보였다.
     지금: 옆으로 미는 칩 한 줄. 누르면 내용이 바로 아래에 보이도록 스크롤한다(아래 JS). */
  '@media (max-width:900px){',
  '  #page-assets .as-side{padding-bottom:10px!important;margin-bottom:12px!important}',
  '  #page-assets .as-nav{flex-direction:row!important;flex-wrap:nowrap!important;overflow-x:auto;overflow-y:hidden;gap:6px!important;',
  '    margin:0 -2px;padding:2px 2px 8px;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch;scrollbar-width:none;',
  '    -webkit-mask-image:linear-gradient(90deg,#000 88%,transparent);mask-image:linear-gradient(90deg,#000 88%,transparent)}',
  '  #page-assets .as-nav::-webkit-scrollbar{display:none}',
  '  #page-assets .as-navgrp{display:none!important}',
  '  #page-assets .as-navbtn{flex:0 0 auto!important;width:auto!important;white-space:nowrap;padding:9px 13px!important;font-size:13px!important;gap:7px!important;scroll-snap-align:start}',
  '  #page-assets .as-side-foot{flex-direction:row!important;flex-wrap:wrap;align-items:flex-end;gap:10px!important;margin-top:8px!important;padding-top:10px!important}',
  '  #page-assets .as-side-foot .as-fx{flex:1 1 200px}',
  '  #page-assets .as-side-foot .as-privacy{flex:1 1 100%;font-size:11px}',
  '}',

  /* ── ⑥ 누르기 쉬운 삭제 버튼 (개선제안 M-2) ──
     보이는 크기는 그대로 두고, 누르는 영역만 투명하게 넓힌다(::after). 실측: 9×11 · 11×20 · 12×14 · 17×13px → 26px 이상, 손가락 화면은 34px. */
  '.as-chip-x,.as-rowdel,.page-del-btn,.lex-del,.lex-mem,.th-cdel,.note-group-del,.apt-fav-x{position:relative}',
  '.as-chip-x::after,.as-rowdel::after,.hold-del::after,.page-del-btn::after,.ddi-del::after,.lex-del::after,.lex-mem::after,.media-del::after,.th-cdel::after,.note-group-del::after,.apt-fav-x::after{',
  '  content:"";position:absolute;left:50%;top:50%;width:max(100%,26px);height:max(100%,26px);transform:translate(-50%,-50%);border-radius:50%}',
  '@media (hover:none),(pointer:coarse){',
  '  .as-chip-x::after,.as-rowdel::after,.hold-del::after,.page-del-btn::after,.ddi-del::after,.lex-del::after,.lex-mem::after,.media-del::after,.th-cdel::after,.note-group-del::after,.apt-fav-x::after{width:max(100%,34px);height:max(100%,34px)}',
  /* 손가락 화면에는 마우스를 올릴 수 없으니, 숨어 있던 삭제 버튼을 옅게 보여 준다 (보이지 않는 버튼을 실수로 누르지 않게) */
  '  .page-del-btn,.ddi-del{opacity:.55!important}',
  '}',

  /* ── ⑦ 책 보드 높이 (개선제안 V-4) ──
     예전: 세 칸이 책 수와 상관없이 1,100px 흰 기둥이라, 책이 몇 권일 때 아래 절반 이상이 빈 흰 면이었다.
     지금: 가장 긴 칸에 맞춰 세 칸이 같은 높이(최소 520px · 최대 1,100px — 넘치면 칸 안에서 스크롤).
     휴대폰(900px 이하)은 nn-style.css 의 원래 규칙을 그대로 쓴다. 단어 보드는 nn-srs.js 가 같은 방식으로 맞춘다. */
  '@media (min-width:901px){',
  '  #books-editor-layout:not(.editing){height:auto!important;max-height:none!important}',
  '  #books-editor-layout:not(.editing) .editor-sidebar{height:auto!important;max-height:none!important;overflow:visible!important}',
  '  #books-editor-layout:not(.editing) .editor-sidebar-list{height:auto!important;max-height:none!important;align-items:stretch!important}',
  '  #books-editor-layout:not(.editing) .editor-sidebar-list > .note-group{height:auto!important;min-height:520px!important;max-height:1100px!important}',
  '  #books-editor-layout:not(.editing) .nnsb-side{display:none!important}',
  '}',
  '#books-editor-layout:not(.editing) .editor-sidebar-list > .note-group > .note-group-body{min-height:0!important}',

  /* ── ⑧ READING GOAL (2026-12-14 v9) — VOCAB QUIZ 와 같은 판 · 크기는 그대로 ── */
  '@property --bg-a{syntax:"<angle>";inherits:false;initial-value:0deg}',
  '#bkGoalHost .bk-goal{position:relative;isolation:isolate;border-color:rgba(232,196,126,.2);',
  '  background:radial-gradient(130% 95% at 50% -32%,rgba(232,196,126,.16),rgba(232,196,126,0) 60%),radial-gradient(90% 80% at 112% 126%,rgba(232,196,126,.08),rgba(232,196,126,0) 62%),' + GRAIN + ',linear-gradient(180deg,rgba(26,27,31,.88),rgba(12,12,15,.92));',
  '  -webkit-backdrop-filter:blur(14px) saturate(1.12);backdrop-filter:blur(14px) saturate(1.12);',
  '  box-shadow:inset 0 1px 0 rgba(255,236,190,.12),inset 0 -1px 0 rgba(0,0,0,.4),0 0 0 1px rgba(0,0,0,.3),0 20px 44px -28px rgba(0,0,0,.95),0 0 38px -18px rgba(232,196,126,.4)}',
  '#bkGoalHost .bk-goal::before{content:"";position:absolute;inset:-1px;border-radius:inherit;padding:1px;pointer-events:none;z-index:0;',
  '  background:conic-gradient(from var(--bg-a),rgba(232,196,126,.14) 0deg,rgba(232,196,126,.6) 38deg,rgba(255,241,208,.95) 56deg,rgba(232,196,126,.52) 74deg,rgba(232,196,126,.14) 118deg,rgba(232,196,126,.14) 206deg,rgba(232,196,126,.4) 246deg,rgba(232,196,126,.14) 290deg);',
  '  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);',
  '  animation:bgRing 10s linear infinite;opacity:.85;transition:opacity .3s}',
  '#bkGoalHost .bk-goal:hover::before{opacity:1}',
  '@keyframes bgRing{to{--bg-a:360deg}}',
  /* 머리 — 책 아이콘 + 금빛 그라데이션 글자 · 숨 쉬는 네온 (연도 칸에는 번지지 않게 글자에만) */
  '#bkGoalHost .bk-goal-top .t{gap:6px;text-shadow:none;animation:none}',
  '#bkGoalHost .bk-goal-top .bg-ico{width:14px;height:14px;flex:none;color:#f3d79e;filter:drop-shadow(0 0 3px rgba(255,214,130,.6))}',
  '#bkGoalHost .bk-goal-top .bg-tt{background:linear-gradient(180deg,#fff7de 0%,#f3d79e 48%,#c99a45 100%);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;',
  '  animation:bgNeon 3.8s ease-in-out infinite;filter:drop-shadow(0 0 2px rgba(255,220,150,.6)) drop-shadow(0 0 9px rgba(232,196,126,.35))}',
  '@keyframes bgNeon{0%,100%{filter:drop-shadow(0 0 2px rgba(255,220,150,.6)) drop-shadow(0 0 9px rgba(232,196,126,.35))}50%{filter:drop-shadow(0 0 3px rgba(255,232,178,.9)) drop-shadow(0 0 15px rgba(232,196,126,.55))}}',
  /* 연도 · 목표 칸 — 금빛 테두리, 올리면 번짐 */
  '#bkGoalHost .bk-goal-year,#bkGoalHost .bk-goal-set input{background:rgba(232,196,126,.07);border-color:rgba(232,196,126,.32);color:#f6e3b4;text-shadow:none;transition:border-color .2s,box-shadow .25s,background-color .2s}',
  '#bkGoalHost .bk-goal-year:hover,#bkGoalHost .bk-goal-set input:hover{border-color:rgba(232,196,126,.58);background:rgba(232,196,126,.11);box-shadow:0 0 12px -4px rgba(232,196,126,.65)}',
  '#bkGoalHost .bk-goal-year:focus,#bkGoalHost .bk-goal-set input:focus{outline:none;border-color:#f1d08e;box-shadow:0 0 0 3px rgba(232,196,126,.14),0 0 14px -4px rgba(232,196,126,.75)}',
  '#bkGoalHost .bk-goal-set{color:rgba(240,237,230,.6)}',
  /* 막대 — 25 · 50 · 75% 눈금 · 금빛 채움 + 지나가는 빛 · 끝에 빛나는 점 */
  '#bkGoalHost .bk-goal-bar{overflow:visible;background:rgba(255,255,255,.06);box-shadow:inset 0 1px 2px rgba(0,0,0,.55),0 0 0 1px rgba(232,196,126,.1)}',
  '#bkGoalHost .bk-goal-bar::before{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:2;',
  '  background:linear-gradient(90deg,transparent calc(25% - 1px),rgba(255,255,255,.16) calc(25% - 1px),rgba(255,255,255,.16) 25%,transparent 25%,transparent calc(50% - 1px),rgba(255,255,255,.16) calc(50% - 1px),rgba(255,255,255,.16) 50%,transparent 50%,transparent calc(75% - 1px),rgba(255,255,255,.16) calc(75% - 1px),rgba(255,255,255,.16) 75%,transparent 75%)}',
  '#bkGoalHost .bk-goal-fill{position:relative;overflow:hidden;background:linear-gradient(90deg,#a87d2e,#f3d79e 70%,#fff4d6);box-shadow:0 0 10px rgba(255,214,130,.65),0 0 2px rgba(255,236,190,.8)}',
  '#bkGoalHost .bk-goal-fill::after{content:"";position:absolute;top:0;bottom:0;left:-45%;width:45%;pointer-events:none;background:linear-gradient(90deg,rgba(255,250,235,0),rgba(255,250,235,.6),rgba(255,250,235,0));animation:bgShine 3.4s ease-in-out infinite}',
  '@keyframes bgShine{0%{left:-45%}62%,100%{left:110%}}',
  '#bkGoalHost .bg-head{position:absolute;top:50%;z-index:3;width:13px;height:13px;margin:-6.5px 0 0 -6.5px;border-radius:50%;pointer-events:none;',
  '  background:radial-gradient(circle at 40% 35%,#fffaf0,#f3d79e 55%,#c99a45);box-shadow:0 0 0 2px rgba(20,18,14,.85),0 0 12px 2px rgba(255,214,130,.8);transition:left .5s ease}',
  '#bkGoalHost .bk-goal-meta b{color:#ffdf9c;text-shadow:0 0 8px rgba(255,214,130,.5)}',
  /* 목표 달성 — 판 전체가 금빛으로 천천히 숨 쉰다 */
  '#bkGoalHost .bk-goal.bg-full{animation:bgFull 2.8s ease-in-out infinite}',
  '@keyframes bgFull{0%,100%{box-shadow:inset 0 1px 0 rgba(255,236,190,.12),inset 0 -1px 0 rgba(0,0,0,.4),0 0 0 1px rgba(0,0,0,.3),0 20px 44px -28px rgba(0,0,0,.95),0 0 38px -18px rgba(232,196,126,.4)}50%{box-shadow:inset 0 1px 0 rgba(255,236,190,.2),inset 0 -1px 0 rgba(0,0,0,.4),0 0 0 1px rgba(232,196,126,.35),0 20px 44px -28px rgba(0,0,0,.95),0 0 46px -10px rgba(232,196,126,.75)}}',
  '@media (prefers-reduced-motion:reduce){#bkGoalHost .bk-goal::before,#bkGoalHost .bk-goal-top .bg-tt,#bkGoalHost .bk-goal-fill::after,#bkGoalHost .bk-goal.bg-full{animation:none}#bkGoalHost .bg-head{transition:none}}',

  '@media (prefers-reduced-motion: reduce){.nav,html .nav,html .nav::before{transition:none}}'
  ].join('\n');

  function injectCss(){
    if (document.getElementById('nnPolishCss')) return;
    var st = document.createElement('style');
    st.id = 'nnPolishCss';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  /* ── 메뉴 띠 상태 판단 ── */
  var raf = 0;
  /* 홈 '첫 화면만' 모드의 단색 바탕(#nnScrollBg — 흰 #fff · 어둡게 #0d0c0e)이 띠 밑에 와 있으면 그 색 {r,g,b,light}, 아니면 null(= 배경화면) */
  function surfaceUnderNav(){
    var root = document.documentElement;
    if (!root.classList.contains('nn-lightsurface')) return null;
    var bg = document.getElementById('nnScrollBg');
    if (!bg) return null;
    var cs;
    try { cs = getComputedStyle(bg); } catch(e) { return null; }
    if (cs.display === 'none') return null;
    var nav = document.querySelector('.nav');
    var mid = nav ? nav.getBoundingClientRect().height / 2 : 26;
    var r = bg.getBoundingClientRect();
    if (!(r.top <= mid && r.bottom > mid)) return null;
    var m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(cs.backgroundColor || '');
    if (!m || (m[4] != null && +m[4] < .5)) return null;            /* 투명이면 배경화면이 비친다 */
    var c = { r: +m[1], g: +m[2], b: +m[3] };
    c.light = (c.r + c.g + c.b) >= 540;                               /* 바탕색이 실제로 밝은지 (어두운 단색 바탕 대비) */
    return c;
  }

  /* ── 배경화면 밝기 · 색 (2026-12-15 v10) ──
     띠 바로 뒤에 보이는 배경화면 부분의 평균 색. 사진을 16×12 로 줄여 두고(📱 nn_bg_tone_v1 · 최근 12장),
     화면 비율대로(배경은 꽉 채우기 · 가운데 맞춤) 띠 높이만큼의 칸을 고른다 — 휴대폰은 가운데 좁은 기둥, 넓은 화면은 맨 윗줄.
     사진 서버가 다른 사이트의 읽기를 막으면(CORS) 공용 프록시로 한 번 더 · 그래도 안 되면 '모름'(하루 뒤 다시). */
  var TONE_KEY = 'nn_bg_tone_v1', TONE_LIGHT = 0.30;
  var wall = { url: '', g: null, busy: '' };
  /* 지금 배경화면 주소 — nn-modules 가 고른 사진을 다 띄운 뒤(페이드 끝) html 에 직접 적는 --site-bg.
     처음 몇 초는 아직 비어 있어(nn-style.css 의 기본값은 다른 사진일 수 있다) 기다린다 — 4.5초가 지나도 비어 있으면 그 기본값 */
  var bootAt = Date.now();
  function bgUrlNow(){
    var v = '';
    try {
      v = document.documentElement.style.getPropertyValue('--site-bg');
      if (!v && Date.now() - bootAt > 4500) v = getComputedStyle(document.documentElement).getPropertyValue('--site-bg');
    } catch(e) {}
    var m = /url\(\s*(['"]?)(.*?)\1\s*\)/.exec(v || '');
    return m ? m[2] : '';
  }
  function toneCache(){ try { var o = JSON.parse(localStorage.getItem(TONE_KEY) || '{}'); return (o && typeof o === 'object' && !Array.isArray(o)) ? o : {}; } catch(e) { return {}; } }
  function tonePut(url, g){
    try {
      var o = toneCache(); o[url] = g;
      var ks = Object.keys(o);
      if (ks.length > 12){ ks.sort(function(a, b){ return (o[a].at || 0) - (o[b].at || 0); }); ks.slice(0, ks.length - 12).forEach(function(k){ delete o[k]; }); }
      localStorage.setItem(TONE_KEY, JSON.stringify(o));
    } catch(e) {}
  }
  function gridOf(im){
    var W = 16, H = 12, c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d'); x.drawImage(im, 0, 0, W, H);
    var d = x.getImageData(0, 0, W, H).data, px = [];               /* 읽기가 막힌 사진이면 여기서 오류 */
    for (var i = 0; i < d.length; i += 4) px.push(d[i], d[i + 1], d[i + 2]);
    return { w: W, h: H, ar: Math.round((im.naturalWidth || 16) / (im.naturalHeight || 12) * 1000) / 1000, px: px, at: Date.now() };
  }
  function gridOk(g){ return !!(g && g.px && g.w && g.h && g.px.length === g.w * g.h * 3); }
  function loadWall(url){
    if (!url || wall.busy === url) return;
    var c = toneCache()[url];
    if (gridOk(c) || (c && c.fail && Date.now() - (c.at || 0) < 86400000)){ wall.url = url; wall.g = gridOk(c) ? c : null; wall.busy = ''; onEvt(); return; }
    wall.busy = url;
    /* 바로 받을 때는 주소 끝에 표시를 붙인다 — 배경으로 이미 받아 둔(읽기 허락 없는) 캐시를 피하려고.
       Pexels 는 작은 크기(가로 96)로 — 원본이 수 MB 라서 */
    var sep = url.indexOf('?') < 0 ? '?' : '&';
    var direct = /^https?:\/\/images\.pexels\.com\//.test(url) ? url + sep + 'auto=compress&cs=tinysrgb&w=96' : url + sep + 'nntone=1';
    var tries = /^(data:|blob:)/.test(url) ? [url]
      : [direct, 'https://api.allorigins.win/raw?url=' + encodeURIComponent(url), 'https://corsproxy.io/?url=' + encodeURIComponent(url)];
    (function next(i){
      if (wall.busy !== url) return;                                  /* 그사이 배경이 또 바뀌었다 */
      if (i >= tries.length){ tonePut(url, { fail: 1, at: Date.now() }); wall.busy = ''; wall.url = url; wall.g = null; onEvt(); return; }
      var im = new Image(), done = false;
      var to = setTimeout(function(){ fin(false); }, 9000);
      function fin(ok){
        if (done) return;
        done = true; clearTimeout(to);
        if (ok){
          try {
            var g = gridOf(im); tonePut(url, g);
            if (wall.busy === url){ wall.busy = ''; wall.url = url; wall.g = g; onEvt(); }   /* 그사이 다른 사진으로 바뀌었으면 기억만 */
            return;
          } catch(e) {}
        }
        next(i + 1);
      }
      im.crossOrigin = 'anonymous';
      im.onload = function(){ fin(true); };
      im.onerror = function(){ fin(false); };
      im.src = tries[i];
    })(0);
  }
  function checkWall(){ var u = bgUrlNow(); if (u && u !== wall.url && u !== wall.busy) loadWall(u); }
  /* 띠 뒤 칸의 평균 색 {r,g,b,Y} — Y 는 상대 휘도(0 검정 ~ 1 흰색) */
  function wallAvg(){
    var g = wall.g; if (!gridOk(g)) return null;
    var vw = window.innerWidth || 1, vh = window.innerHeight || 1, hb = Math.max(40, navHNow || 54);
    var ar = g.ar || (g.w / g.h), x0, x1, y0, y1;
    if (vw / vh > ar){ var dh = vw / ar, oy = (vh - dh) / 2; x0 = 0; x1 = 1; y0 = -oy / dh; y1 = (hb - oy) / dh; }
    else { var dw = vh * ar, ox = (vw - dw) / 2; x0 = -ox / dw; x1 = (vw - ox) / dw; y0 = 0; y1 = hb / vh; }
    var cy0 = Math.max(0, Math.min(g.h - 1, Math.floor(y0 * g.h))), cy1 = Math.max(cy0, Math.min(g.h - 1, Math.ceil(y1 * g.h) - 1));
    var cx0 = Math.max(0, Math.min(g.w - 1, Math.floor(x0 * g.w))), cx1 = Math.max(cx0, Math.min(g.w - 1, Math.ceil(x1 * g.w) - 1));
    var r = 0, gg = 0, b = 0, n = 0;
    for (var yy = cy0; yy <= cy1; yy++) for (var xx = cx0; xx <= cx1; xx++){ var k = (yy * g.w + xx) * 3; r += g.px[k]; gg += g.px[k + 1]; b += g.px[k + 2]; n++; }
    if (!n) return null;
    r /= n; gg /= n; b /= n;
    function lin(v){ v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    return { r: r, g: gg, b: b, Y: 0.2126 * lin(r) + 0.7152 * lin(gg) + 0.0722 * lin(b) };
  }
  /* 유리 색 — 밝으면 그 색을 크림빛으로 55% 밝혀 74%, 어두우면 52% 어둡혀 60%, 모르면 옅은 어두운 유리(58%) */
  var glassNow = '';
  function glassOf(surf, wa, light){
    var t, a;
    if (surf){ t = [surf.r, surf.g, surf.b]; a = surf.light ? .8 : .74; }
    else if (wa){
      var to = light ? [255, 253, 248] : [9, 9, 12], k = light ? .55 : .52;
      t = [wa.r + (to[0] - wa.r) * k, wa.g + (to[1] - wa.g) * k, wa.b + (to[2] - wa.b) * k]; a = light ? .74 : .6;
    } else { t = [12, 12, 15]; a = .58; }
    return { c: Math.round(t[0]) + ',' + Math.round(t[1]) + ',' + Math.round(t[2]), a: a };
  }
  window.__nnNavTone = function(){
    var s = surfaceUnderNav(), w = s ? null : wallAvg();
    return { url: wall.url, busy: wall.busy, known: !!wall.g, surface: s, avg: w, light: document.documentElement.classList.contains('nn-nav-light'), glass: glassNow };
  };
  /* 띠 높이를 --nn-nav-h 로 — 띠 밑에 붙는 것들의 기준. 휴대폰에서 띠가 숨어 있는 동안은 0 */
  var navHNow = 0, navHid = false, navVarNow = '';
  function navVar(){
    var n = document.querySelector('.nav'); if (!n) return;
    var h = Math.round(n.offsetHeight || n.getBoundingClientRect().height);
    if (h) navHNow = h;
    var v = navHid ? '0px' : (navHNow + 'px');
    if (navHNow && v !== navVarNow){ navVarNow = v; document.documentElement.style.setProperty('--nn-nav-h', v); }
  }
  /* ── 휴대폰 띠 자동 숨김 (2026-12-02) ──
     768px 이하에서만. 맨 위(80px 안) · 메뉴 판 · 검색창 · 크게 보기가 열려 있거나 띠 안을 만지는 중이면 늘 보인다.
     아래로 24px 넘게 내리면 숨고, 위로 10px 넘게 올리면 나타난다(방향이 바뀌면 다시 센다). 탭을 바꾸면 나타난다. */
  var lastY = -1, dirAcc = 0;
  function setNavHidden(h){
    if (h === navHid) return;
    navHid = h;
    document.documentElement.classList.toggle('nn-nav-hide', h);
    navVar();
  }
  var mqMob = null; try { mqMob = window.matchMedia ? window.matchMedia('(max-width:768px)') : null; } catch(e) {}
  function autoHide(y){
    var dy = lastY < 0 ? 0 : y - lastY; lastY = y;
    /* 넓은 화면 · 맨 위 근처는 여기서 끝 — 스크롤마다 하는 일을 가장 적게(PC 에서는 이 한 줄만 돈다) */
    if (!(mqMob && mqMob.matches) || y < 80){ dirAcc = 0; setNavHidden(false); return; }
    var nav = document.querySelector('.nav'), ae = document.activeElement;
    /* 띠 안에서 글을 쓰거나 자판으로 옮겨 다니는 중이면 보이게 — 손가락으로 누른 단추에 남은 초점은 따지지 않는다
       (메뉴를 한 번 열고 닫으면 메뉴 단추에 초점이 남아, 그 뒤로 띠가 숨지 않던 것 — 2026-12-02 시험에서 잡음) */
    var held = false;
    if (nav && ae && ae !== document.body && nav.contains(ae)){
      held = /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) || !!ae.isContentEditable;
      if (!held){ try { held = ae.matches(':focus-visible'); } catch(e) {} }
    }
    var lock = held || !!document.querySelector('#nnMnavPanel.show, #cmdkOv.show, #lqFocus.on');
    if (lock){ dirAcc = 0; setNavHidden(false); return; }
    if ((dy > 0 && dirAcc < 0) || (dy < 0 && dirAcc > 0)) dirAcc = 0;
    dirAcc += dy;
    if (dirAcc > 24) setNavHidden(true);
    else if (dirAcc < -10) setNavHidden(false);
  }
  var navA = -1;
  function update(){
    raf = 0;
    var root = document.documentElement;
    var y = window.pageYOffset || root.scrollTop || 0;
    /* 띠 밑 — 홈의 단색 바탕이면 그 색, 아니면 배경화면 그 자리 색 (2026-12-15 v10 · 맨 위에서도 같은 글자색) */
    var surf = surfaceUnderNav(), wa = surf ? null : wallAvg();
    var light = surf ? surf.light : !!(wa && wa.Y >= TONE_LIGHT);
    root.classList.toggle('nn-nav-solid', y > 20);
    root.classList.toggle('nn-nav-light', light);
    var gl = glassOf(surf, wa, light), gk = gl.c + '|' + gl.a;
    if (gk !== glassNow){ var nv0 = document.querySelector('.nav'); if (nv0){ glassNow = gk; nv0.style.setProperty('--nn-glass', gl.c); nv0.style.setProperty('--nn-glass-a', String(gl.a)); } }
    autoHide(y);
    /* 바탕막 진하기 0~1 — 4px 부터 96px 까지 부드러운 곡선(smoothstep) */
    var t = Math.max(0, Math.min(1, (y - 4) / 92)), a = Math.round(t * t * (3 - 2 * t) * 1000) / 1000;
    if (a !== navA){ var n = document.querySelector('.nav'); if (n){ navA = a; n.style.setProperty('--nn-nav-a', String(a)); } }
    navVar();
  }
  function onEvt(){ if (!raf) raf = requestAnimationFrame(update); }

  function wrapSwitch(){
    var orig = window.switchPage;
    if (typeof orig !== 'function' || orig.__polishWrapped) return false;
    var w = function(){
      var r = orig.apply(this, arguments);
      lastY = -1; dirAcc = 0; setNavHidden(false);     /* 탭을 바꾸면 띠는 늘 보이게 */
      onEvt(); setTimeout(update, 60); setTimeout(update, 400);
      if (arguments[0] === 'macro') macroMiniSoon();
      if (arguments[0] === 'assets' || arguments[0] === 'portfolio') setTimeout(function(){ assetsChip(false); }, 200);
      return r;
    };
    w.__polishWrapped = true;
    /* 다른 모듈이 붙여 둔 표시를 잃지 않게 옮겨 준다 */
    try { Object.keys(orig).forEach(function(k){ if (!(k in w)) w[k] = orig[k]; }); } catch(e) {}
    window.switchPage = w;
    return true;
  }

  /* ── 글자 없는 아이콘 버튼에 이름표 (화면 낭독기용) ── */
  function labelIcons(){
    [['shareNavBtn','공유'], ['macroRefresh','시세 새로고침'], ['asFxFetch','실시간 환율 불러오기']].forEach(function(p){
      var el = document.getElementById(p[0]);
      if (el && !el.getAttribute('aria-label')) el.setAttribute('aria-label', p[1]);
    });
  }

  /* 클라우드에서 새 내용을 받아 새로고침한 직후 — 보던 탭으로 돌아간다.
     (동기화 블록이 새로고침 직전에 sessionStorage 'nn_return_page' 에 적어 둔다.
      주소에 현재 위치를 적는 기능(S-1)이 들어오면 이 부분은 그쪽이 맡는다) */
  function returnToPlace(){
    var name = '';
    try { name = sessionStorage.getItem('nn_return_page') || ''; sessionStorage.removeItem('nn_return_page'); } catch(e) {}
    if (!name || !/^[A-Za-z0-9_-]+$/.test(name)) return;
    if (typeof window.switchPage !== 'function') return;
    if (!document.getElementById('page-' + name) && name !== 'notes' && name !== 'portfolio') return;
    try { window.switchPage(name); } catch(e) {}
  }

  /* ── ④ MACRO 연결 설정 — 한 줄로 ──
     시세 키와 프록시가 둘 다 '적용됨'이면 상자를 걷고 설명 아래 한 줄만 남긴다(2026-12-01 — 예전엔 상자 안에서 카드만 접었다).
     [연결 설정]을 누르면 예전 상자가 그대로 펼쳐진다. 하나라도 비어 있으면 손대지 않는다(처음 온 사람은 설정부터 봐야 한다).
     머리말(제목·설명)은 건드리지 않는다. */
  var GEAR = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><circle cx="8" cy="8" r="2.2"/>'
    + '<path d="M8 1.6v1.7M8 12.7v1.7M14.4 8h-1.7M3.3 8H1.6M12.5 3.5l-1.2 1.2M4.7 11.3l-1.2 1.2M12.5 12.5l-1.2-1.2M4.7 4.7L3.5 3.5"/></svg>';
  function paintTg(panel, b){
    var open = panel.classList.contains('mp-min-open');
    b.innerHTML = open ? '접기 ▴' : GEAR + '연결 설정';
    b.setAttribute('aria-expanded', open ? 'true' : 'false');
    b.title = open ? '연결 설정 접기' : 'FMP 키 · Worker 주소 바꾸기 · 발급 안내';
  }
  function macroMini(){
    var panel = document.querySelector('#page-macro .macro-panel');
    if (!panel) return;
    var ok = function(id){ var b = document.getElementById(id); return !!(b && /(^|\s)ok(\s|$)/.test(b.className)); };
    var both = ok('fmpKeyBadge') && ok('workerBadge');
    var bar = document.getElementById('mpMini');
    if (!both){
      panel.classList.remove('mp-min', 'mp-min-open');
      if (bar) bar.remove();
      return;
    }
    if (!bar){
      bar = document.createElement('div');
      bar.id = 'mpMini';
      bar.innerHTML = '<span class="mm-ok"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.4l2.9 2.8 6.1-6.4"/></svg>연결됨</span>'
                    + '<span class="mm-what">글로벌 시세 · 국내 지수 · 뉴스</span>'
                    + '<button type="button" class="mm-tg" aria-expanded="false"></button>';
      var top = panel.querySelector('.mp-top');
      if (top && top.nextSibling) panel.insertBefore(bar, top.nextSibling); else panel.appendChild(bar);
      bar.querySelector('.mm-tg').addEventListener('click', function(e){
        e.stopPropagation();
        panel.classList.toggle('mp-min-open');
        paintTg(panel, this);
      });
    }
    var src = document.getElementById('mpSrcName');
    bar.title = '데이터 ' + ((src && src.textContent) || 'FMP · CoinGecko · ExchangeRate') + ' · Cloudflare Worker';
    panel.classList.add('mp-min');
    paintTg(panel, bar.querySelector('.mm-tg'));
  }
  function macroMiniSoon(){ setTimeout(macroMini, 250); setTimeout(macroMini, 1500); }

  /* ── ⑤ 휴대폰의 ASSETS 메뉴: 누르면 내용이 보이게 ── */
  function navH(){ var n = document.querySelector('.nav'); return n ? n.getBoundingClientRect().height : 56; }
  function assetsChip(scrollPage){
    if (!window.matchMedia || !matchMedia('(max-width:900px)').matches) return;
    var nav = document.getElementById('asNav'); if (!nav) return;
    var on = nav.querySelector('.as-navbtn.active');
    var pg = document.getElementById('page-assets');
    if (pg && pg.classList.contains('as-holding')) on = nav.querySelector('.as-navbtn[data-sec="holdings"]') || on;
    if (on){
      var left = on.offsetLeft - 16;
      try { nav.scrollTo({ left: Math.max(0, left), behavior: 'smooth' }); } catch(e) { nav.scrollLeft = Math.max(0, left); }
    }
    if (!scrollPage) return;
    var side = pg && pg.querySelector('.as-side');
    if (!side) return;
    var top = side.getBoundingClientRect().top + (window.pageYOffset || 0) - navH() - 8;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    try { window.scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' }); } catch(e) { window.scrollTo(0, Math.max(0, top)); }
  }

  /* ── ⑧ READING GOAL 꾸미기 (2026-12-14 v9) — nn-core 가 그린 판에 아이콘 · 글자 감싸기 · 끝 점 · 달성 표시만 덧입힌다 ── */
  function decorateGoal(){
    var host = document.getElementById('bkGoalHost'); if (!host) return;
    var g = host.querySelector('.bk-goal'); if (!g || g.__nnDeco) return;
    g.__nnDeco = true;
    var t = g.querySelector('.bk-goal-top .t');
    if (t && !t.querySelector('.bg-tt')){
      for (var i = 0; i < t.childNodes.length; i++){
        var nd = t.childNodes[i];
        if (nd.nodeType === 3 && /READING GOAL/i.test(nd.nodeValue || '')){
          var sp = document.createElement('span'); sp.className = 'bg-tt'; sp.textContent = String(nd.nodeValue).trim();
          t.replaceChild(sp, nd); break;
        }
      }
      if (!t.querySelector('.bg-ico')) t.insertAdjacentHTML('afterbegin', BOOK_ICO);
    }
    var bar = g.querySelector('.bk-goal-bar'), fill = g.querySelector('.bk-goal-fill');
    var pct = fill ? (parseFloat(fill.style.width) || 0) : 0;
    var ni = g.querySelector('.bk-goal-num'), goal = ni ? (parseInt(ni.value, 10) || 0) : 0;
    if (bar && goal > 0 && !bar.querySelector('.bg-head')){
      var hd = document.createElement('i'); hd.className = 'bg-head'; hd.setAttribute('aria-hidden', 'true');
      hd.style.left = Math.max(0, Math.min(100, pct)) + '%';
      bar.appendChild(hd);
    }
    g.classList.toggle('bg-full', goal > 0 && pct >= 100);
  }
  function watchGoal(){
    decorateGoal();
    var host = document.getElementById('bkGoalHost');
    if (!host || host.__nnWatch || typeof MutationObserver !== 'function') return;
    host.__nnWatch = true;
    try { new MutationObserver(decorateGoal).observe(host, { childList: true }); } catch(e) {}
  }
  window.__nnGoalDeco = decorateGoal;

  function boot(){
    injectCss();
    watchGoal();
    wrapSwitch();
    labelIcons();
    macroMiniSoon();
    /* ASSETS 메뉴를 누른 뒤 (화면이 바뀐 다음에) 칩과 내용을 맞춘다 */
    document.addEventListener('click', function(e){
      var b = e.target && e.target.closest ? e.target.closest('#asNav .as-navbtn') : null;
      if (b) setTimeout(function(){ assetsChip(true); }, 80);
    });
    /* 키를 저장·삭제하면 배지가 바뀐다 — 패널 안을 누른 뒤 다시 본다 */
    document.addEventListener('click', function(e){
      if (e.target && e.target.closest && e.target.closest('#page-macro .macro-panel') && !e.target.closest('#mpMini')) macroMiniSoon();
    }, true);
    update();
    var nv = document.querySelector('.nav');
    if (nv) nv.addEventListener('transitionend', function(e){ if (e.target === nv) navVar(); });
    setTimeout(returnToPlace, 0);     /* 다른 모듈의 DOMContentLoaded 처리가 끝난 뒤 */
    window.addEventListener('scroll', onEvt, { passive: true });
    window.addEventListener('resize', onEvt, { passive: true });
    window.addEventListener('load', onEvt);
    /* 배경 방식(밝게/어둡게 · 첫 화면만/계속)이 바뀌면 html 의 class 가 바뀐다 */
    try {
      new MutationObserver(function(muts){
        for (var i = 0; i < muts.length; i++) { if (muts[i].attributeName === 'class') { onEvt(); break; } }
      }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    } catch(e) {}
    /* 배경화면이 바뀌면(html 의 --site-bg — 고르기 · 자동 전환은 바뀐 뒤 0.9초 페이드가 끝날 때) 그 사진의 밝기를 다시 (v10) */
    checkWall();
    try { new MutationObserver(checkWall).observe(document.documentElement, { attributes: true, attributeFilter: ['style'] }); } catch(e) {}
    setTimeout(checkWall, 1500); setTimeout(checkWall, 4700);
  }

  injectCss();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.__nnNavUpdate = update;
  window.__nnNavHidden = function(){ return navHid; };
})();
