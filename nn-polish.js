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
      2026-12-16 v11 (회장님: "띠를 생기게 하지 말고 배경 색에 따라 글씨 색이 바뀌거나 글씨 둘레 네온 색이 바뀌는 게 더 세련됐다"
                     → 예시 세 가지 중 '(나) 네온 빛 색'을 고르심) — 띠(유리 막)를 걷었다
        · 막(.nav::before)은 그리지 않는다. 내려도 띠가 생기지 않는다.
        · 대신 메뉴 낱말(로고 · 메뉴 · 검색 · 🔗 · 이 기기 · 톱니 · LOGIN · 휴대폰 검색/메뉴 단추)마다
          **바로 뒤에 보이는 색**을 잰다 — 그 자리에 지나가는 칸의 바탕색(반투명이면 겹쳐서) + 그 밑 배경화면(위 v10 의 평균 색).
          뒤가 밝으면(Y ≥ 0.30) 먹색 글자, 어두우면 흰 글자 (낱말마다 data-nn-tone="light|dark").
        · 글자 둘레 빛 = 안쪽은 뒤 색을 글자와 반대 톤으로(--nn-h: 밝은 뒤면 크림빛, 어두운 뒤면 먹빛) 감싸 글자를 띄우고,
          바깥은 뒤 색의 색조로 은은한 네온(--nn-n). 내릴수록(--nn-nav-a, 4 → 96px) 빛이 조금 진해진다.
          빛 · 바탕은 0.85초 · 글자색은 0.45초 동안 서서히 바뀐다(v10 막과 같은 빠르기 — 움직임 줄이기 설정이면 바로).
        · 재는 때: 스크롤 중엔 0.1초에 한 번(+ 멈춘 뒤 한 번) · 크기 변경 · 탭 전환 · 배경 바뀜. 값이 바뀐 낱말만 고쳐 적는다.
        · html.nn-nav-light(배경화면 자체가 밝은지)는 그대로 둔다 — MACRO 바로 가기 줄 · 메뉴 펼침 판 · 키보드 초점색이 쓴다.
        · 시험·확인: window.__nnNavTone().items — 낱말마다 {k: 이름, tone, c: 뒤 색} · __nnNavTone(true) 는 지금 다시 잰 뒤
        · 사진마다 직접 고른 밝기(§0-AZ 6단계 · window.__nnBgTone() → 'light'|'dark'|'' · 알림 'nn-bgtone')가 있으면 배경화면은 그쪽으로 본다
          (페이지 머리글 nn-modules v14 와 같은 값). 6단계 코드가 아직 없으면 늘 자동.

      2026-12-17 v12 (회장님: "상단 카테고리는 이제 이쁘게 잘 바뀌는데, 히어로의 금박 글씨들도 약간 개선이 필요할듯해. 잘 안보이는 느낌이야."
                     → 예시 세 가지 중 '(가) 먹금 각인'을 고르심) — ⑨ 히어로 글자
        · 밝은 배경화면에서 소개 문구(흰 글씨) · ARCHIVE · 날짜 · 요일 · 시계 · 바로 가기 줄(nn-quick)이 검은 그림자 여러 겹 때문에
          흐릿하게 번져 보였다(nn-style.css 4637~4800행 · nn-quick.js GOLD_TS/NEON_TS 의 검은 그림자 묶음).
        · 세 덩이(#fnSub 소개 문구 · #nnDeco 시계 줄 · #nnQuick 바로 가기 줄)마다 글자가 놓인 자리의 배경화면 평균 색
          + 지나가는 칸 바탕을 재서 data-nn-ht="light|dark" 를 적는다(메뉴 낱말과 같은 재기 · 문턱 0.32 / 돌아올 때 0.28).
        · light 이면 먹금 각인: 글자는 먹색(#2a241c · #2e2619) · 짙은 금색(#7a5718 · #6b4e1c), 검은 번짐 대신 크림빛 1px 하이라이트,
          요일 칩은 먹색 바탕 + 금빛 글자, 시계 뒤 '88:88' 흐린 칸 · 반사도 옅은 금색. 0.6초 동안 서서히 바뀐다.
        · dark 이거나 아직 못 쟀으면(배경화면을 못 읽음 포함) 아무것도 안 바뀐다 — 예전 금박 그대로.
        · 사진마다 직접 고른 밝기(__nnBgTone)를 따른다. 홈이 안 보이거나 히어로가 화면 위로 다 올라가면 재지 않는다.
        · 재는 때: 메뉴 낱말과 같이(스크롤 · 크기 · 탭 · 배경 바뀜) + #final 안이 다시 그려질 때 + 첫 화면 2.6초 · 6.2초 뒤.
        · 시험·확인: window.__nnHeroTone(true) → [{k:'#fnSub', tone, Y, c}, …] · window.__nnHeroRect(el) 글자 자리

      2026-12-20 v13 (회장님: "개선 작업 진행해봐" → §11-D 에 '제안'으로 남아 있던 작은 화면 다듬기)
        · ⑩ 새로고침 때 히어로 '금박 → 먹금' 바뀜 없애기 — 예전엔 배경화면이 다 떠오른 뒤(nn-modules 가 0.9초 페이드가 끝나야
          html 에 --site-bg 를 적는다) 밝기를 재고 다시 0.6초 동안 색을 바꿔서, 밝은 배경 위에 흰 · 금박 글자가 약 0.8초 보였다(시험 실측).
          ㉠ 지금 사진 주소를 페이드가 '시작될 때' 배경 층(.nn-bg-layer)에서 읽는다 — 이미 잰 사진이면(📱 nn_bg_tone_v1) 그 자리에서 잰다.
          ㉡ 처음 한 번 정할 때는 전환 없이 바로(글자가 나타나기 전에 맞는 색으로) — 그 뒤 바뀔 때만 0.6초.
          ㉢ 사진을 아직 못 읽은 동안은 마지막으로 잰 모습(📱 nn_hero_tone_v1 · 사진 주소와 덩이별 light/dark 하나 — 기기마다의 기억이라
             동기화 목록에 넣지 않는다)으로 먼저 그린다. 예전처럼 '못 읽는 사진이면 dark' 는 그대로.
        · ⑪ 오른쪽 섹션 표시(HOME · DAILY DESK … · nn-core 의 .sec-ind)도 점마다 바로 뒤를 재서 data-nn-ht="light|dark" —
          밝으면 먹금(먹색 글자 · 짙은 금색 알약 · 검은 번짐 없음). 어두우면 예전 금빛 그대로. '첫 화면만' 배경 방식의 밝은 바탕용
          먹색 규칙(nn-style.css 4987행)이 히어로의 어두운 사진 위에서도 먹색이던 것은 dark 로 재면 예전 금빛으로 되돌린다.
        · ⑫ 휴대폰 맨 위 상태 줄 색(<meta name="theme-color">, 원래 #050507 고정)을 화면 맨 위에 실제로 보이는 색으로 —
          배경화면 그 자리 평균 색(+ 지나가는 칸 바탕 · '첫 화면만' 단색 바탕). 사진을 못 읽으면 원래 색 그대로.
        · 시험·확인: __nnHeroTone(true) · __nnRailTone(true) → [{k, tone, Y}] · __nnThemeColor() → '#rrggbb'

      2026-12-20 v14 (회장님: 점검 제안 중 "핸드폰에서 데스크 살짝 보이게는 괜찮네" — 메뉴 뒤 흐림 · 데스크 간격 · 흐린 글자는 "기존대로")
        · ⑬ 휴대폰(768px 이하) 홈 첫 화면 맨 아래에 DAILY DESK 첫 칸이 약 84px 보이게 — 아래에 내용이 더 있다는 걸 알 수 있게.
          히어로(.hero · #final) 높이 100vh → '작은 화면 높이'(100svh · 주소창이 보일 때 기준) − 84px, 데스크 위 바깥 여백 72px → 0,
          '첫 화면만 + 흰' 이면 데스크 위 안쪽 여백 59 → 22px. 흰 바탕(#nnScrollBg)은 nn-core 가 히어로 높이를 따라 그리므로 함께 올라온다.
        · 그 줄을 ＋ 단추(nn-capture #capFab)가 가리지 않게, 홈 맨 위(40px 안)에 있는 동안만 ＋ 를 그 줄 위로 올린다(html.nn-peek-top · 0.3초).
          내리면 원래 자리(아래 18px)로. 넓은 화면 · 다른 탭은 그대로. 데이터 · 저장 코드는 건드리지 않는다.
        · 시험·확인: window.__nnPeek() → {on, heroH, deskTop, vh}

      2026-12-20 v15 — 휴대폰 홈 SCROLL 안내(nn-core .hero-cue)를 데스크 첫 칸 바로 위(히어로 아래 끝에서 18px)로.
        v14 에서 히어로가 84px 줄었는데 SCROLL 은 원래 120px 자리라 화면 아래에서 200px 넘게 떠 있었다.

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
  /* 2026-12-15 v10 배경화면 색의 유리 막 → 2026-12-16 v11 걷음(막을 그리지 않는다 — 아래 '낱말마다 네온 빛'이 대신) */
  /* 글 편집 툴바도 띠 바로 밑(띠 +5px)에 붙는다 — 띠 높이가 그대로이므로 58px(휴대폰 약 57px) */
  'html.nn-nav-solid .editor-toolbar.tb-sticky{top:calc(var(--nn-nav-h,53px) + 5px)}',
  /* 밝은 바탕(흰 단색 바탕 · 밝은 배경화면) 위 — 글자는 짙은 먹색(유리 색은 update() 가) */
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
  /* ── v11 낱말마다 글자색 + 네온 빛 (data-nn-tone · --nn-h 안쪽 빛 · --nn-n 바깥 네온 — update() 가 낱말에 적는다) ──
     드롭다운 안의 버튼은 어두운 판 위에 있으므로 제외 — 띠에 직접 놓인 것만. 'html body' 를 붙여 nn-settings 의 밝은 바탕 규칙보다 앞선다 */
  'html body .nav [data-nn-tone]{transition:color .45s ease,text-shadow .85s ease-in-out,box-shadow .85s ease-in-out,background-color .85s ease-in-out,border-color .45s ease!important}',
  /* 뒤가 밝다 — 먹색 */
  'html body .nav .nbtn[data-nn-tone=light]{color:#2b2823!important}',
  'html body .nav .nbtn[data-nn-tone=light]:hover,html body .nav .nav-group:hover > .nbtn.nav-trigger[data-nn-tone=light],html body .nav .nbtn.active[data-nn-tone=light]{color:#14120f!important}',
  'html body .nav #bgSwitchBtn[data-nn-tone=light],html body .nav #bgSwitchBtn[data-nn-tone=light] .bgn-txt{color:#7d5f1c!important}',
  'html body .nav .nav-search[data-nn-tone=light]{color:#3d3a33!important;border-color:rgba(20,18,15,.24)!important}',
  'html body .nav .nav-search[data-nn-tone=light]:hover{color:#14120f!important;border-color:rgba(20,18,15,.45)!important}',
  'html body .nav .wbtn[data-nn-tone=light]{color:#14120f!important;border-color:rgba(20,18,15,.42)!important}',
  'html body .nav #nnSync[data-nn-tone=light],html body .nav #nnSetBtn[data-nn-tone=light],html body .nav #nnMnavCtrls button[data-nn-tone=light]{color:#3d3a33!important;border-color:rgba(20,18,15,.24)!important}',
  'html body .nav #nnSync.k-ok[data-nn-tone=light]{color:#1d7a46!important;border-color:rgba(29,122,70,.35)!important}',
  'html body .nav #nnSync.k-saving[data-nn-tone=light]{color:#8a6a24!important;border-color:rgba(138,106,36,.4)!important}',
  'html body .nav #nnSync.k-err[data-nn-tone=light]{color:#b3261e!important;border-color:rgba(179,38,30,.4)!important}',
  'html body .nav #nnSync.flash[data-nn-tone=light]{color:#14120f!important;border-color:rgba(20,18,15,.5)!important}',
  'html body .nav .logo-wrap[data-nn-tone=light] .nn-word .ltr{',
  '  background:linear-gradient(162deg,#14120f 0%,#14120f 30%,#3d3a33 50%,#6b665b 63%,#2b2823 80%,#14120f 100%)!important;',
  '  -webkit-background-clip:text!important;background-clip:text!important;-webkit-text-fill-color:transparent!important}',
  'html body .nav .logo-wrap[data-nn-tone=light] #logo-home{color:#14120f!important}',
  /* 뒤가 어둡다 — 흰 글자 (배경화면이 밝아 html.nn-nav-light 이어도, 어두운 칸이 지나가는 낱말은 흰색으로) */
  'html body .nav .nbtn[data-nn-tone=dark]{color:#f8f8fa!important}',
  'html body .nav .nbtn.active[data-nn-tone=dark]{color:#ddd!important}',
  'html body .nav .nbtn[data-nn-tone=dark]:hover,html body .nav .nav-group:hover > .nbtn.nav-trigger[data-nn-tone=dark]{color:#fff!important}',
  'html body .nav #bgSwitchBtn[data-nn-tone=dark],html body .nav #bgSwitchBtn[data-nn-tone=dark] .bgn-txt{color:#f0d28c!important}',
  'html body .nav .nav-search[data-nn-tone=dark]{color:rgba(255,255,255,.72)!important;border-color:rgba(255,255,255,.26)!important}',
  'html body .nav .nav-search[data-nn-tone=dark]:hover{color:#fff!important;border-color:rgba(255,255,255,.42)!important}',
  'html body .nav .wbtn[data-nn-tone=dark]{color:#fff!important;border-color:rgba(255,255,255,.5)!important}',
  'html body .nav #nnSync[data-nn-tone=dark],html body .nav #nnSetBtn[data-nn-tone=dark],html body .nav #nnMnavCtrls button[data-nn-tone=dark]{color:rgba(240,237,230,.85)!important;border-color:rgba(255,255,255,.2)!important}',
  'html body .nav #nnSync.k-ok[data-nn-tone=dark]{color:#9fe3b9!important;border-color:rgba(74,222,128,.3)!important}',
  'html body .nav #nnSync.k-saving[data-nn-tone=dark]{color:#f1d697!important;border-color:rgba(232,196,126,.42)!important}',
  'html body .nav #nnSync.k-err[data-nn-tone=dark]{color:#ffa3a3!important;border-color:rgba(255,91,91,.5)!important}',
  'html body .nav #nnSync.flash[data-nn-tone=dark]{color:#fff!important;border-color:rgba(255,255,255,.45)!important}',
  'html body .nav .logo-wrap[data-nn-tone=dark] .nn-word .ltr{',
  '  background:linear-gradient(162deg,#fff 0%,#fff 30%,#dfe3e9 50%,#aab0bc 63%,#f1f3f6 80%,#fff 100%)!important;',
  '  -webkit-background-clip:text!important;background-clip:text!important;-webkit-text-fill-color:transparent!important}',
  'html body .nav .logo-wrap[data-nn-tone=dark] #logo-home{color:#fff!important}',
  /* 네온 빛 — 안쪽 4겹은 뒤 색의 반대 톤(글자를 띄움), 바깥 2겹은 뒤 색의 색조. 내릴수록(--nn-nav-a) 진해진다 */
  'html body .nav .nbtn[data-nn-tone],html body .nav #bgSwitchBtn[data-nn-tone] .bgn-txt,html body .nav .logo-wrap[data-nn-tone] #logo-home,html body .nav .nav-search[data-nn-tone]{',
  '  text-shadow:0 0 1px rgba(var(--nn-h),.95),0 0 3px rgba(var(--nn-h),.9),0 0 7px rgba(var(--nn-h),calc(.6 + .35*var(--nn-nav-a,0))),',
  '    0 0 14px rgba(var(--nn-h),calc(.35 + .45*var(--nn-nav-a,0))),0 0 26px rgba(var(--nn-n),calc(.3 + .3*var(--nn-nav-a,0))),0 0 44px rgba(var(--nn-n),calc(.12 + .2*var(--nn-nav-a,0)))!important}',
  'html body .nav .nbtn[data-nn-tone]:hover,html body .nav .nav-group:hover > .nbtn.nav-trigger[data-nn-tone]{',
  '  text-shadow:0 0 1px rgba(var(--nn-h),1),0 0 3px rgba(var(--nn-h),1),0 0 8px rgba(var(--nn-h),.95),0 0 16px rgba(var(--nn-h),.8),0 0 28px rgba(var(--nn-n),.7),0 0 48px rgba(var(--nn-n),.4)!important}',
  'html body .nav .logo-wrap[data-nn-tone] .nn-word .ltr{filter:drop-shadow(0 0 2px rgba(var(--nn-h),.95)) drop-shadow(0 0 7px rgba(var(--nn-h),.8)) drop-shadow(0 0 16px rgba(var(--nn-n),.5))!important}',
  /* 알약(검색 · LOGIN · 이 기기 · 톱니 · 휴대폰 단추) — 둘레에 빛, 속은 안쪽 빛 색을 옅게 */
  'html body .nav .nav-search[data-nn-tone],html body .nav .wbtn[data-nn-tone],html body .nav #nnSync[data-nn-tone],html body .nav #nnSetBtn[data-nn-tone],html body .nav #nnMnavCtrls button[data-nn-tone]{',
  '  box-shadow:0 0 10px rgba(var(--nn-h),calc(.45 + .4*var(--nn-nav-a,0))),0 0 22px rgba(var(--nn-n),.25)!important;background:rgba(var(--nn-h),calc(.18 + .35*var(--nn-nav-a,0)))!important}',
  'html body .nav .wbtn[data-nn-tone],html body .nav #nnSync[data-nn-tone]{text-shadow:0 0 6px rgba(var(--nn-h),.9)!important}',
  'html.nn-nav-light .nav .sep{background:rgba(20,18,15,.22)!important}',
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

  /* ⑨ v12 히어로 글자 — 밝은 배경화면 위에서는 '먹금 각인'(먹색 + 짙은 금색, 검은 번짐 대신 크림빛 1px 하이라이트) · 회장님이 예시 (가)를 고르심 */
  /* 어두운 배경(data-nn-ht="dark")이나 재기 전에는 아무것도 바꾸지 않는다 — 예전 금박 그대로 */
  '#fnSub,#nnDeco .clk-brand,#nnDeco .clk-date,#nnDeco .clk-sep,#nnDeco .clk-day,#nnDeco .clk-hm,#nnDeco .clk-time .clk-sec,#nnDeco .clk-colon,#nnDeco .clk-scolon,#nnQuick .nq-b,#nnQuick .nq-ic,#nnQuick .nq-n{transition:color .6s ease,text-shadow .6s ease,background-color .6s ease,-webkit-text-fill-color .6s ease}',
  'html:root #fnSub[data-nn-ht="light"]{color:#2a241c!important;text-shadow:0 1px 0 rgba(255,252,244,.6)!important;font-weight:500!important}',
  'html:root #nnDeco[data-nn-ht="light"] .clk-brand{color:#6b4e1c!important;text-shadow:0 1px 0 rgba(255,250,235,.75)!important}',
  'html:root #nnDeco[data-nn-ht="light"] .clk-dot{background:#a47b30;box-shadow:0 0 6px rgba(164,123,48,.55)}',
  'html:root #nnDeco[data-nn-ht="light"] .clk-div{background:linear-gradient(180deg,transparent,rgba(107,78,28,.5),transparent)}',
  'html:root #nnDeco[data-nn-ht="light"] .clk-date{color:#2e2619!important;text-shadow:0 1px 0 rgba(255,250,235,.75)!important}',
  'html:root #nnDeco[data-nn-ht="light"] .clk-sep{color:rgba(120,88,30,.8)!important}',
  'html:root #nnDeco[data-nn-ht="light"] .clk-day:not(.clk-day-sat):not(.clk-day-sun){background:#2b2418;color:#f0d9a4!important;text-shadow:none!important;border-color:rgba(120,88,30,.5);box-shadow:0 1px 2px rgba(40,28,10,.3),0 4px 10px -4px rgba(60,40,10,.35)}',
  'html:root #nnDeco[data-nn-ht="light"] .clk-hm,html:root #nnDeco[data-nn-ht="light"] .clk-time .clk-sec,html:root #nnDeco[data-nn-ht="light"] .clk-colon,html:root #nnDeco[data-nn-ht="light"] .clk-scolon{color:#7a5718!important;-webkit-text-fill-color:#7a5718;-webkit-text-stroke:0;',
  '  text-shadow:0 1px 0 rgba(255,250,235,.8),0 0 12px rgba(232,196,126,.55)!important}',
  /* 시계 숫자 뒤 '88:88' 흐린 칸 · 아래 반사 — 밝은 바탕에서는 옅은 금색으로 */
  'html:root #nnDeco[data-nn-ht="light"] .clk-hm::before,html:root #nnDeco[data-nn-ht="light"] .clk-time .clk-sec::before{color:rgba(122,87,24,.07)!important;-webkit-text-fill-color:rgba(122,87,24,.07)}',
  'html:root #nnDeco[data-nn-ht="light"] .clk-hm::after,html:root #nnDeco[data-nn-ht="light"] .clk-time .clk-sec::after{color:rgba(122,87,24,.16)!important;-webkit-text-fill-color:rgba(122,87,24,.16);text-shadow:none!important}',
  /* 바로 가기 줄(nn-quick.js) */
  'html:root #nnQuick[data-nn-ht="light"] .nq-b{color:#4a3a20;text-shadow:0 1px 0 rgba(255,250,235,.75)}',
  'html:root #nnQuick[data-nn-ht="light"] .nq-b:hover,html:root #nnQuick[data-nn-ht="light"] .nq-b:focus-visible{color:#2a1f0c;text-shadow:0 1px 0 rgba(255,250,235,.85),0 0 10px rgba(232,196,126,.6)}',
  'html:root #nnQuick[data-nn-ht="light"] .nq-ic{color:#8a6526;filter:none}',
  'html:root #nnQuick[data-nn-ht="light"] .nq-dot{background:#a47b30;box-shadow:0 0 6px rgba(164,123,48,.55)}',
  'html:root #nnQuick[data-nn-ht="light"] .nq-b + .nq-b::before{background:linear-gradient(180deg,transparent,rgba(107,78,28,.45),transparent)}',
  'html:root #nnQuick[data-nn-ht="light"] .nq-n{color:#7a5718;-webkit-text-fill-color:#7a5718;text-shadow:0 1px 0 rgba(255,250,235,.8)}',
  'html:root #nnQuick[data-nn-ht="light"] .nq-more{color:rgba(74,58,32,.6)}',
  'html:root #nnQuick[data-nn-ht="light"] .nq-more:hover,html:root #nnQuick[data-nn-ht="light"] .nq-more.nq-open{color:#4a3a20;text-shadow:0 1px 0 rgba(255,250,235,.8)}',
  '@media (prefers-reduced-motion: reduce){#fnSub,#nnDeco *,#nnQuick *{transition:none!important}}',
  /* ⑩ v13 처음 한 번 정할 때는 전환 없이 — 새로고침 때 금박이 보였다가 먹금으로 바뀌지 않게 */
  'html #fnSub.nn-ht-snap,html #nnDeco.nn-ht-snap *,html #nnQuick.nn-ht-snap *,html .sec-ind .si-dot.nn-ht-snap,html .sec-ind .si-dot.nn-ht-snap *{transition:none!important}',

  /* ⑪ v13 오른쪽 섹션 표시 — 바로 뒤가 밝으면 먹금(히어로와 같은 색) */
  'html:root .sec-ind .si-dot[data-nn-ht="light"] .si-lb{color:rgba(46,38,25,.62)!important;text-shadow:0 1px 0 rgba(255,250,235,.7)!important}',
  'html:root .sec-ind .si-dot[data-nn-ht="light"]:hover .si-lb{color:#2a1f0c!important}',
  'html:root .sec-ind .si-dot.on[data-nn-ht="light"] .si-lb{color:#6b4e1c!important;font-weight:800!important;text-shadow:0 1px 0 rgba(255,250,235,.8)!important}',
  'html:root .sec-ind .si-dot[data-nn-ht="light"] .si-pt{background:rgba(43,36,24,.3)!important;box-shadow:0 1px 0 rgba(255,250,235,.6)!important}',
  'html:root .sec-ind .si-dot[data-nn-ht="light"]:hover .si-pt{background:rgba(122,87,24,.75)!important;box-shadow:0 0 8px rgba(164,123,48,.45)!important}',
  'html:root .sec-ind .si-dot.on[data-nn-ht="light"] .si-pt{background:linear-gradient(180deg,#a47b30,#6b4e1c)!important;box-shadow:0 0 0 1px rgba(255,250,235,.55),0 2px 8px rgba(107,78,28,.4)!important}',
  /* '첫 화면만' 배경 방식의 밝은 바탕용 먹색 규칙(nn-style.css)을, 뒤가 어두운 자리(히어로의 어두운 사진)에서는 예전 금빛으로 */
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .sec-ind .si-dot[data-nn-ht="dark"] .si-lb{color:rgba(255,255,255,.42)!important;text-shadow:0 1px 4px rgba(0,0,0,.9),0 0 10px rgba(0,0,0,.7)!important;font-weight:700!important}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .sec-ind .si-dot[data-nn-ht="dark"]:hover .si-lb{color:rgba(255,255,255,.85)!important}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .sec-ind .si-dot.on[data-nn-ht="dark"] .si-lb{color:#f0d9a8!important}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .sec-ind .si-dot[data-nn-ht="dark"] .si-pt{background:rgba(255,255,255,.24)!important;box-shadow:0 1px 4px rgba(0,0,0,.8)!important}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .sec-ind .si-dot[data-nn-ht="dark"]:hover .si-pt{background:rgba(232,203,146,.75)!important;box-shadow:0 0 10px rgba(201,169,110,.6)!important}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .sec-ind .si-dot.on[data-nn-ht="dark"] .si-pt{background:linear-gradient(180deg,#f5e3bd,#c9a96e)!important;box-shadow:0 0 12px rgba(201,169,110,.75),0 0 26px -6px rgba(201,169,110,.6)!important}',
  '.sec-ind .si-lb{transition:opacity .3s ease,transform .35s cubic-bezier(.22,1,.36,1),color .5s ease,text-shadow .5s ease}',

  /* ── ⑬ 휴대폰 첫 화면에 데스크 첫 칸 살짝 (2026-12-20 v14) — 높이를 줄이는 쪽만 · svh 를 모르는 브라우저는 vh 줄을 쓴다 ── */
  '@media (max-width:768px){',
  '  html body #page-home .hero{height:calc(100vh - 84px)!important;height:calc(100svh - 84px)!important}',
  '  html body #page-home .final{height:calc(100vh - 84px)!important;height:calc(100svh - 84px)!important}',
  '  html body #page-home .daily-desk{margin-top:0!important}',
  '  html.nn-bgmode-hero:not(.nn-bgscroll-dark) body #page-home .daily-desk{padding-top:22px!important}',
  '  html body #capFab{transition:transform .28s cubic-bezier(.22,1,.36,1),opacity .2s ease,bottom .3s ease}',
  '  html.nn-peek-top body #capFab{bottom:calc(102px + env(safe-area-inset-bottom, 0px))}',
  /* SCROLL 안내(nn-core .hero-cue)를 첫 칸 바로 위로 — 히어로가 84px 줄어 원래 120px 자리면 너무 위에 떴다 (2026-12-20 v15) */
  '  html body #page-home .hero .hero-cue{bottom:18px}',
  '}',
  '@media (max-width:768px) and (prefers-reduced-motion:reduce){html body #capFab{transition:none}}',

  '@media (prefers-reduced-motion: reduce){.nav,html .nav,html body .nav [data-nn-tone]{transition:none!important}}'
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
  /* v13 — 배경 층(.nn-bg-layer · nn-modules)에서 지금 사진 주소. 페이드가 시작될 때 새 층에 칠하고 맨 뒤로 옮기므로
     url 이 칠해진 마지막 층 = 지금(곧) 보이는 사진. --site-bg 는 페이드가 끝나야(0.9초 뒤) 적힌다 */
  function layerUrl(){
    var L = document.querySelectorAll('.nn-bg-layer'), u = '';
    for (var i = 0; i < L.length; i++){ var m = /url\(\s*(['"]?)(.*?)\1\s*\)/.exec(L[i].style.backgroundImage || ''); if (m && m[2]) u = m[2]; }
    return u;
  }
  function bgUrlNow(){
    var lu = layerUrl(); if (lu) return lu;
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
  /* ── v11 메뉴 낱말마다 바로 뒤 색 (2026-12-16 · 회장님이 고른 '(나) 네온 빛 색') ──
     낱말 가운데 점에서 띠 밖(본문) 맨 위 요소를 찾아, 바탕색이 있는 조상들을 겹쳐(반투명은 섞어서) 배경화면 평균 색 위에 올린다.
     body 까지만 — 배경화면(body::before)은 위 wallAvg() 가, 홈의 단색 바탕(#nnScrollBg · 누를 수 없는 막이라 안 잡힌다)은 surfaceUnderNav() 가 맡는다. */
  var TONE_SEL = '.nav .logo-wrap, .nav .nav-links > .nbtn, .nav .nav-links > .nav-group > .nbtn.nav-trigger, .nav .nav-links > .nav-search, .nav .nav-links > .wbtn, .nav #nnSync, .nav #nnSetBtn, .nav #nnMnavCtrls button';
  function rgbaOf(v){
    var m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,\/]\s*([\d.]+))?/.exec(v || '');
    return m ? [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]] : null;
  }
  function lumOf(c){
    function lin(v){ v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  }
  function behindOf(nav, x, y, base){
    var hits = null, i, layers = [];
    try { hits = document.elementsFromPoint(x, y); } catch(er) {}
    if (!hits) return base;
    /* elementsFromPoint 는 그 점에 그려진 것을 위에서부터(부모는 자식 뒤에) 준다 — 띠 안 것 · html · body 는 건너뛰고,
       바탕색이 있는 것을 차례로 모으다 거의 불투명한 것을 만나면 멈춘다 */
    for (i = 0; i < hits.length; i++){
      var e = hits[i];
      if (e === document.body || e === document.documentElement || nav.contains(e)) continue;
      var c = null;
      try { c = rgbaOf(getComputedStyle(e).backgroundColor); } catch(er) {}
      if (c && c[3] > .02){ layers.push(c); if (c[3] >= .97) break; }
    }
    var col = [base[0], base[1], base[2]];
    for (i = layers.length - 1; i >= 0; i--){
      var L = layers[i];
      col = [col[0] + (L[0] - col[0]) * L[3], col[1] + (L[1] - col[1]) * L[3], col[2] + (L[2] - col[2]) * L[3]];
    }
    return col;
  }
  function mixTo(c, t, k){ return [Math.round(c[0] + (t[0] - c[0]) * k), Math.round(c[1] + (t[1] - c[1]) * k), Math.round(c[2] + (t[2] - c[2]) * k)]; }
  /* 빛 색 — 안쪽(h): 밝은 뒤면 크림빛(70%), 어두운 뒤면 먹빛(72%). 바깥 네온(n): 밝은 뒤면 그 색을 35% 밝게,
     어두운 뒤면 그 색조를 한껏 살려 밝게(회색에 가까우면 은은한 금빛 #d6c4a0) */
  function glowOf(c, light){
    if (light) return { h: mixTo(c, [255, 253, 248], .7), n: mixTo(c, [255, 255, 255], .35) };
    var mx = Math.max(c[0], c[1], c[2]), mn = Math.min(c[0], c[1], c[2]), sat = mx - mn, n;
    if (sat < 14) n = [214, 196, 160];
    else n = mixTo([(c[0] - mn) / sat * 255, (c[1] - mn) / sat * 255, (c[2] - mn) / sat * 255], [255, 255, 255], .35);
    return { h: mixTo(c, [6, 6, 9], .72), n: n };
  }
  /* 사진마다 직접 고른 밝기 (§0-AZ 6단계 · 배경화면 목록의 [자동 · 밝게 · 어둡게]) — nn-modules 가 window.__nnBgTone() 으로 알려 준다.
     'light' | 'dark' | '' (자동). 바뀌면 document 에 'nn-bgtone' 알림 → 다시 잰다. 아직 그 코드가 없으면 늘 '' (자동 = 잰 값) */
  function manualTone(){
    try { var v = typeof window.__nnBgTone === 'function' ? window.__nnBgTone() : ''; return (v === 'light' || v === 'dark') ? v : ''; } catch(e) { return ''; }
  }
  /* 배경화면 바탕색 — 직접 고른 값이 잰 값과 다르면 고른 쪽의 대표 색(밝게: 크림 236,232,224 · 어둡게: 18,18,22) */
  function wallBase(wa, mt){
    if (!mt) return wa;
    if (wa && (mt === 'light') === (wa.Y >= TONE_LIGHT)) return wa;
    return mt === 'light' ? { r: 236, g: 232, b: 224, Y: .8 } : { r: 18, g: 18, b: 22, Y: .006 };
  }
  var toneItemsNow = [], toneAt = 0, toneTimer = 0;
  function toneItems(surf, wa){
    toneAt = Date.now();
    var nav = document.querySelector('.nav'); if (!nav) return;
    var base = surf ? [surf.r, surf.g, surf.b] : (wa ? [wa.r, wa.g, wa.b] : [12, 12, 15]);
    var els = document.querySelectorAll(TONE_SEL), out = [];
    for (var i = 0; i < els.length; i++){
      var el = els[i], r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      var c = behindOf(nav, r.left + r.width / 2, r.top + r.height / 2, base);
      var light = lumOf(c) >= TONE_LIGHT, gw = glowOf(c, light);
      var key = (light ? 'light' : 'dark') + '|' + gw.h.join(',') + '|' + gw.n.join(',');
      if (el.__nnToneKey !== key){
        el.__nnToneKey = key;
        el.setAttribute('data-nn-tone', light ? 'light' : 'dark');
        el.style.setProperty('--nn-h', gw.h.join(','));
        el.style.setProperty('--nn-n', gw.n.join(','));
      }
      out.push({ k: el.id || (el.className && String(el.className).split(' ')[0]) || el.tagName.toLowerCase(), tone: light ? 'light' : 'dark', c: [Math.round(c[0]), Math.round(c[1]), Math.round(c[2])] });
    }
    toneItemsNow = out;
  }
  /* ── v12 히어로 글자 — 바로 뒤가 밝은지 (2026-12-17) ──
     회장님: "히어로의 금박 글씨들도 잘 안 보이는 느낌" — 밝은 배경화면에서 소개 문구(흰 글씨) · ARCHIVE · 날짜 · 시계 · 바로 가기 줄이
     검은 그림자 여러 겹 때문에 흐릿하게 번져 보였다. 메뉴 낱말과 같은 방법으로 세 덩이(소개 문구 · 시계 줄 · 바로 가기 줄)마다
     글자가 실제로 놓인 자리의 배경화면 평균 색(+ 지나가는 칸 바탕)을 재서 data-nn-ht="light|dark" 를 적는다. 모양은 위 CSS 가 맡는다.
     · 덩이 폭은 글자가 있는 부분만(Range) — 칸은 638px 까지 넓지만 글은 짧다
     · 흔들림 막기: 밝음으로 가는 문턱 0.32, 어두움으로 돌아오는 문턱 0.28 (머리글 §0-AZ 5단계와 같다)
     · 사진마다 직접 고른 밝기(__nnBgTone)가 있으면 그쪽 · 배경화면을 못 읽으면 dark(예전 모습 그대로)
     · 홈이 안 보이거나 히어로가 화면 위로 다 올라가면 재지 않는다 */
  var HERO_SEL = ['#fnSub', '#nnDeco', '#nnQuick'], heroNow = [];
  function wallAt(x0, y0, x1, y1){
    var g = wall.g; if (!gridOk(g)) return null;
    var vw = window.innerWidth || 1, vh = window.innerHeight || 1, ar = g.ar || (g.w / g.h), dw, dh, ox, oy;
    if (vw / vh > ar){ dw = vw; dh = vw / ar; ox = 0; oy = (vh - dh) / 2; } else { dh = vh; dw = vh * ar; oy = 0; ox = (vw - dw) / 2; }
    function cl(v, n){ return Math.max(0, Math.min(n - 1, v)); }
    var cx0 = cl(Math.floor((x0 - ox) / dw * g.w), g.w), cx1 = Math.max(cx0, cl(Math.ceil((x1 - ox) / dw * g.w) - 1, g.w));
    var cy0 = cl(Math.floor((y0 - oy) / dh * g.h), g.h), cy1 = Math.max(cy0, cl(Math.ceil((y1 - oy) / dh * g.h) - 1, g.h));
    var r = 0, gg = 0, b = 0, n = 0;
    for (var yy = cy0; yy <= cy1; yy++) for (var xx = cx0; xx <= cx1; xx++){ var k = (yy * g.w + xx) * 3; r += g.px[k]; gg += g.px[k + 1]; b += g.px[k + 2]; n++; }
    if (!n) return null;
    r /= n; gg /= n; b /= n;
    return { r: r, g: gg, b: b, Y: lumOf([r, gg, b]) };
  }
  /* 홈 '첫 화면만' 모드의 단색 바탕(#nnScrollBg)이 그 높이에 와 있으면 그 색 */
  function surfaceAt(y){
    var root = document.documentElement;
    if (!root.classList.contains('nn-lightsurface')) return null;
    var bg = document.getElementById('nnScrollBg'); if (!bg) return null;
    var cs; try { cs = getComputedStyle(bg); } catch(e) { return null; }
    if (cs.display === 'none') return null;
    var r = bg.getBoundingClientRect(); if (!(r.top <= y && r.bottom > y)) return null;
    var c = rgbaOf(cs.backgroundColor); if (!c || c[3] < .5) return null;
    return { r: c[0], g: c[1], b: c[2] };
  }
  /* 덩이에서 글자가 실제로 있는 칸 — 자식 칸들을 합친 것(숨은 설명 풍선은 자식의 자식이라 안 들어간다) · 자식이 글뿐이면 글 범위 */
  function textRect(el){
    var L = 1e9, T = 1e9, R = -1e9, B = -1e9, ch = el.children, k, r;
    for (k = 0; k < ch.length; k++){
      if (ch[k].tagName === 'BR') continue;
      r = ch[k].getBoundingClientRect(); if (!r.width || !r.height) continue;
      L = Math.min(L, r.left); T = Math.min(T, r.top); R = Math.max(R, r.right); B = Math.max(B, r.bottom);
    }
    if (R > L && B > T && !/\S/.test((function(){ var t = ''; for (var n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3) t += n.nodeValue; return t; })()))
      return { left: L, top: T, right: R, bottom: B, width: R - L, height: B - T };
    r = null;
    try { var rg = document.createRange(); rg.selectNodeContents(el); r = rg.getBoundingClientRect(); } catch(e) {}
    if (!r || !r.width || !r.height) r = el.getBoundingClientRect();
    return r;
  }
  window.__nnHeroRect = textRect;
  /* ⑩ v13 — 처음 정할 때는 전환 없이(nn-ht-snap 을 두 프레임 동안) · 사진을 아직 못 읽은 동안은 마지막으로 잰 모습(📱) */
  var HT_KEY = 'nn_hero_tone_v1', htSaved = null;
  function htLoad(){
    if (htSaved) return htSaved;
    try { var o = JSON.parse(localStorage.getItem(HT_KEY) || 'null'); htSaved = (o && typeof o === 'object' && o.t && typeof o.t === 'object') ? o : { u: '', t: {} }; }
    catch(e) { htSaved = { u: '', t: {} }; }
    return htSaved;
  }
  function htSave(k, t){
    var o = htLoad();
    if (o.u === wall.url && o.t[k] === t) return;
    if (o.u !== wall.url){ o.u = wall.url; o.t = {}; }
    o.t[k] = t;
    try { localStorage.setItem(HT_KEY, JSON.stringify(o)); } catch(e) {}
  }
  /* 사진(또는 단색 바탕)을 알고 잴 수 있나 — 아직 주소를 모르거나 읽는 중이면 false (못 읽는 사진으로 끝났으면 true → dark) */
  function wallReady(){ return !!wall.g || (!!wall.url && wall.busy !== wall.url && !wall.busy); }
  function setHt(el, t, key, real){
    var was = el.getAttribute('data-nn-ht');
    if (real) htSave(key, t);
    if (was === t) return;
    if (was === null){
      el.classList.add('nn-ht-snap');
      requestAnimationFrame(function(){ requestAnimationFrame(function(){ el.classList.remove('nn-ht-snap'); }); });
    }
    el.setAttribute('data-nn-ht', t);
  }
  function guessHt(el, key){
    if (el.getAttribute('data-nn-ht') !== null) return;
    var o = htLoad(), t = o.t[key];
    var u = bgUrlNow();
    if ((t === 'light' || t === 'dark') && (!u || u === o.u)) setHt(el, t, key, false);
  }
  function heroItems(){
    var hero = document.querySelector('#page-home .hero'), out = [];
    if (!hero || !hero.offsetParent){ heroNow = out; return; }
    var hr = hero.getBoundingClientRect(); if (hr.bottom <= 0){ heroNow = out; return; }
    var mt = manualTone(), ready = wallReady();
    for (var i = 0; i < HERO_SEL.length; i++){
      var el = document.querySelector(HERO_SEL[i]); if (!el) continue;
      /* 사진을 아직 못 읽었으면 기억한 모습으로 먼저 — 글자가 아직 안 보여(크기 0) 있어도 미리 정해 둔다 */
      if (!ready){ guessHt(el, HERO_SEL[i]); continue; }
      var r = textRect(el); if (!r.width || !r.height) continue;
      var cy = r.top + r.height / 2, sf = surfaceAt(cy);
      var wa = sf ? null : wallBase(wallAt(r.left, r.top, r.right, r.bottom), mt);
      var base = sf ? [sf.r, sf.g, sf.b] : (wa ? [wa.r, wa.g, wa.b] : [12, 12, 15]);
      /* 왼쪽 · 가운데 · 오른쪽 세 점의 뒤 색 평균 (덩이 안 글자 · 단추 바탕은 건너뜀) */
      var acc = [0, 0, 0];
      for (var j = 0; j < 3; j++){
        var c = behindOf(el, r.left + r.width * (j * 2 + 1) / 6, cy, base);
        acc[0] += c[0] / 3; acc[1] += c[1] / 3; acc[2] += c[2] / 3;
      }
      var Y = lumOf(acc), was = el.getAttribute('data-nn-ht');
      var light = was === 'light' ? Y >= 0.28 : Y >= 0.32;
      var t = light ? 'light' : 'dark';
      setHt(el, t, HERO_SEL[i], true);
      out.push({ k: HERO_SEL[i], tone: t, Y: Math.round(Y * 1000) / 1000, c: [Math.round(acc[0]), Math.round(acc[1]), Math.round(acc[2])] });
    }
    heroNow = out;
  }
  /* 시험 · 확인용: __nnHeroTone(true) 는 지금 다시 잰 뒤 */
  window.__nnHeroTone = function(now){ if (now === true) heroItems(); return heroNow.slice(); };

  /* ── ⑪ v13 오른쪽 섹션 표시(.sec-ind · nn-core) — 점마다 바로 뒤 ──
     홈 · 넓은 화면(1100px 넘음)에서만 보인다. 점(글자 + 알약) 칸의 왼쪽 · 가운데 · 오른쪽 세 점 평균, 문턱은 히어로와 같다(0.32 / 0.28) */
  var railNow = [];
  function railItems(){
    var bar = document.querySelector('.sec-ind.show'), out = [];
    if (!bar){ railNow = out; return; }
    var dots = bar.querySelectorAll('.si-dot'), mt = manualTone(), ready = wallReady();
    for (var i = 0; i < dots.length; i++){
      var el = dots[i], key = 'rail:' + (el.getAttribute('data-k') || i);
      if (!ready){ guessHt(el, key); continue; }
      var r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
      var cy = r.top + r.height / 2, sf = surfaceAt(cy);
      var wa = sf ? null : wallBase(wallAt(r.left, r.top, r.right, r.bottom), mt);
      var base = sf ? [sf.r, sf.g, sf.b] : (wa ? [wa.r, wa.g, wa.b] : [12, 12, 15]);
      var acc = [0, 0, 0];
      for (var j = 0; j < 3; j++){
        var c = behindOf(bar, r.left + r.width * (j * 2 + 1) / 6, cy, base);
        acc[0] += c[0] / 3; acc[1] += c[1] / 3; acc[2] += c[2] / 3;
      }
      var Y = lumOf(acc), was = el.getAttribute('data-nn-ht');
      var t = (was === 'light' ? Y >= 0.28 : Y >= 0.32) ? 'light' : 'dark';
      setHt(el, t, key, true);
      out.push({ k: el.getAttribute('data-k') || String(i), tone: t, Y: Math.round(Y * 1000) / 1000 });
    }
    railNow = out;
  }
  window.__nnRailTone = function(now){ if (now === true) railItems(); return railNow.slice(); };

  /* ── ⑫ v13 휴대폰 맨 위 상태 줄 색(theme-color) — 화면 맨 위에 실제로 보이는 색 ──
     맨 위 가운데 한 점의 뒤 색(띠 안 것은 건너뜀 · 지나가는 칸 바탕 겹침) + 그 밑 배경화면 맨 윗줄 평균 · '첫 화면만' 단색 바탕.
     배경화면을 아직 못 읽었거나 못 읽는 사진이면 원래 색(#050507) 그대로. 바뀔 때만 적는다 */
  var THEME0 = '#050507', themeNow = '';
  function hex2(v){ v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }
  function themeColor(){
    var meta = document.querySelector('meta[name="theme-color"]'); if (!meta) return;
    var vw = window.innerWidth || 1, sf = surfaceAt(1), col = null;
    if (sf) col = [sf.r, sf.g, sf.b];
    else if (wall.g){
      var wa = wallBase(wallAt(0, 0, vw, Math.max(24, navHNow || 52)), manualTone());
      if (wa) col = [wa.r, wa.g, wa.b];
    }
    if (col){ var nav = document.querySelector('.nav'); if (nav) col = behindOf(nav, vw / 2, 2, col); }
    var v = col ? '#' + hex2(col[0]) + hex2(col[1]) + hex2(col[2]) : THEME0;
    if (v !== themeNow){ themeNow = v; meta.setAttribute('content', v); }
  }
  window.__nnThemeColor = function(now){ if (now === true) themeColor(); return themeNow || THEME0; };
  /* 시험용: __nnNavTone(true) 는 낱말 색을 지금 바로 다시 잰 뒤 돌려준다 */
  window.__nnNavTone = function(now){
    var s = surfaceUnderNav(), w = s ? null : wallAvg(), mt = s ? '' : manualTone();
    if (now === true) toneItems(s, wallBase(w, mt));
    return { url: wall.url, busy: wall.busy, known: !!wall.g, surface: s, avg: w, light: document.documentElement.classList.contains('nn-nav-light'), manual: mt, items: toneItemsNow.slice() };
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
  var navA = -1, heroAt = 0, heroTimer = 0;
  function update(){
    raf = 0;
    var root = document.documentElement;
    var y = window.pageYOffset || root.scrollTop || 0;
    /* 띠 밑 — 홈의 단색 바탕이면 그 색, 아니면 배경화면 그 자리 색 (2026-12-15 v10 · 맨 위에서도 같은 글자색) */
    var surf = surfaceUnderNav(), mt = surf ? '' : manualTone(), wa = surf ? null : wallBase(wallAvg(), mt);
    var light = surf ? surf.light : !!(wa && wa.Y >= TONE_LIGHT);   /* 직접 고른 밝기가 있으면 wallBase 가 그쪽으로 */
    root.classList.toggle('nn-nav-solid', y > 20);
    root.classList.toggle('nn-nav-light', light);
    autoHide(y);
    /* 낱말마다 뒤 색 — 스크롤 중엔 0.1초에 한 번, 멈춘 뒤 한 번 더(마지막 자리). 휴대폰에서 띠가 숨어 있는 동안은 쉰다 */
    if (!navHid){
      clearTimeout(toneTimer);
      if (Date.now() - toneAt >= 100) toneItems(surf, wa);
      toneTimer = setTimeout(function(){ if (!navHid){ var s2 = surfaceUnderNav(); toneItems(s2, s2 ? null : wallBase(wallAvg(), manualTone())); } }, 140);
    }
    /* v12 히어로 글자 — 메뉴와 같은 때에(띠가 숨어 있어도 잰다) */
    clearTimeout(heroTimer);
    if (Date.now() - heroAt >= 100){ heroAt = Date.now(); heroItems(); railItems(); themeColor(); }
    heroTimer = setTimeout(function(){ heroAt = Date.now(); heroItems(); railItems(); themeColor(); }, 160);
    /* 내린 정도 0~1 (v10 까지는 바탕막 진하기 · v11 부터는 네온 빛 세기) — 4px 부터 96px 까지 부드러운 곡선(smoothstep) */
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
    document.addEventListener('nn-bgtone', onEvt);              /* 사진마다 직접 고른 밝기가 바뀌면(§0-AZ 6단계) */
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
    /* v13 — 배경 층이 새 사진으로 칠해져 맨 뒤로 옮겨질 때(페이드 시작) 바로. 오른쪽 섹션 표시가 생기거나 보일 때도 다시 잰다 */
    if (document.body){ try { new MutationObserver(function(){ checkWall(); onEvt(); }).observe(document.body, { childList: true }); } catch(e) {} }
    /* v12 — 히어로 글자는 인트로가 끝나야 나타나고(바로 가기 줄은 그 뒤에 생긴다) 그때 다시 잰다 */
    var fin = document.getElementById('final');
    if (fin){ try { new MutationObserver(onEvt).observe(fin, { childList: true }); } catch(e) {} }
    setTimeout(onEvt, 2600); setTimeout(onEvt, 6200);
  }

  /* ── ⑬ 휴대폰 홈 맨 위에 있는 동안만 ＋ 단추를 데스크 첫 칸 위로 (2026-12-20 v14) ── */
  var peekOn = null;
  function peekUpdate(){
    var home = document.getElementById('page-home');
    var on = window.innerWidth <= 768 && !!(home && home.classList.contains('active')) && (window.pageYOffset || document.documentElement.scrollTop || 0) < 40;
    if (on !== peekOn){ peekOn = on; document.documentElement.classList.toggle('nn-peek-top', on); }
  }
  function peekBoot(){
    peekUpdate();
    window.addEventListener('scroll', peekUpdate, { passive: true });
    window.addEventListener('resize', peekUpdate, { passive: true });
    var home = document.getElementById('page-home');
    if (home){ try { new MutationObserver(peekUpdate).observe(home, { attributes: true, attributeFilter: ['class'] }); } catch(e) {} }
    /* 히어로 높이가 바뀌었으니 흰 바탕 자리를 한 번 다시 (nn-core) */
    if (window.__bgScrollUpdate) { try { window.__bgScrollUpdate(); } catch(e) {} }
  }
  window.__nnPeek = function(){
    var h = document.querySelector('#page-home .hero'), d = document.querySelector('#page-home .daily-desk');
    return { on: document.documentElement.classList.contains('nn-peek-top'), heroH: h ? Math.round(h.getBoundingClientRect().height) : null,
             deskTop: d ? Math.round(d.getBoundingClientRect().top + (window.pageYOffset || 0)) : null, vh: window.innerHeight };
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', peekBoot);
  else peekBoot();

  injectCss();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.__nnNavUpdate = update;
  window.__nnNavHidden = function(){ return navHid; };
})();
