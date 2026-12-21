/* ════════════════════════════════════════════════════════════════════
   NEWNORMAL — 상승 · 하락 색 한 곳 (nn-updown.js)   2026-12-20 신설 · v1

   왜 만들었나
     사이트는 처음부터 서양식(상승 초록 · 하락 빨강)으로 칠해 왔는데,
     회장님이 매일 받는 아침 시황은 한국식(상승 빨강 · 하락 파랑)이라 둘이 반대였다.
     게다가 상승 · 하락 색이 파일 15개, 30곳 넘게 저마다 따로 적혀 있어서
     한쪽만 바꾸면 다른 쪽이 그대로 남는다.

   어떻게
     · 상승 · 하락 색은 이 파일 맨 위 PAL 한 곳에서 정한다.
     · 방식은 📱 nn_updown_v1 — 'kr'(한국식) · 'us'(서양식). 값이 없으면 DEF.
     · 한국식이면 <html> 에 nn-ud-kr 를 달고, 아래 LIST 의 자리마다 색을 덮는다.
       서양식이면 아무것도 덮지 않는다 — 원래 파일들에 적힌 색(초록 · 빨강) 그대로.
       그래서 원래 파일(nn-core · nn-modules 등 저장 · 동기화 묶음 파일 포함)은 한 줄도 안 고친다.
     · <head> 에서 읽힌다(nn-type.js 바로 뒤) — 첫 화면이 그려지기 전에 html 에 표시가 붙어
       초록이 잠깐 보였다가 빨강으로 바뀌는 깜빡임이 없다.
     · 그래프 선(종목 큰 차트 · 추적 종목 작은 선)은 색이 SVG 속성으로 박혀 있어
       속성 값으로 골라 덮는다([stroke="#4ade80"] 등). 그래프를 그리는 코드는 그대로.
     · 매도 계산기 '실현손익' 한 줄은 style="color:…" 로 박혀 있어 같은 방법으로 덮는다.

   못 바꾸는 곳
     · MACRO 등의 TradingView 위젯(남의 사이트 그림 · iframe) — 색을 바꿀 설정이 없다. 서양식 그대로.

   새 칸을 만들 때
     · 상승 · 하락 색이 필요하면 CSS 에서 var(--nn-up) · var(--nn-dn)(짙은 바탕) ·
       var(--nn-up-ink) · var(--nn-dn-ink)(밝은 종이 바탕) 를 쓴다. 두 방식 모두 여기서 채운다.
     · JS 에서 색 글자가 필요하면 window.__nnUpDown.col(up, 'ink'|'soft'|'') .

   window.__nnUpDown = { mode(), set('kr'|'us'), col(up, tone), list }
   바뀌면 document 에 'nn:updown' 이벤트(detail.mode).
   ════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if (window.__nnUpDown) return;

  var KEY = 'nn_updown_v1';
  var DEF = 'kr';   /* 회장님 결정 2026-12-20: 처음 값은 한국식 */

  /* ── 색 한 곳 ── */
  var PAL = {
    us: { up:'#4ade80', dn:'#ff5b5b', upSoft:'#8fe0a6', dnSoft:'#ff9d8a', upInk:'#15803d', dnInk:'#c0392b' },
    kr: { up:'#ff5f5f', dn:'#5aa0ff', upSoft:'#ff9f9f', dnSoft:'#93bdff', upInk:'#c8302a', dnInk:'#1e5cc8' }
  };
  var K = PAL.kr;
  var H = 'html.nn-ud-kr ';
  var L = 'html.nn-ud-kr.nn-bgmode-hero:not(.nn-bgscroll-dark) ';   /* 홈 '첫 화면만 + 흰' 종이 바탕 */
  var BADGE_UP = 'color:#ff7373!important;background:rgba(255,95,95,.13)!important;border:1px solid rgba(255,95,95,.32)!important';
  var BADGE_DN = 'color:#6faaff!important;background:rgba(90,160,255,.13)!important;border:1px solid rgba(90,160,255,.34)!important';

  function c(v){ return '{color:' + v + '!important}'; }

  /* 덮는 자리 — [어디(파일) · 선택자 · 색]. 새로 찾으면 여기 한 줄 */
  var LIST = [
    /* 공통 변수 — 새 칸은 이것을 쓴다 */
    [':root', ':root{--nn-up:' + PAL.us.up + ';--nn-dn:' + PAL.us.dn + ';--nn-up-ink:' + PAL.us.upInk + ';--nn-dn-ink:' + PAL.us.dnInk + '}'],
    ['', H.trim() + '{--nn-up:' + K.up + ';--nn-dn:' + K.dn + ';--nn-up-ink:' + K.upInk + ';--nn-dn-ink:' + K.dnInk + '}'],

    /* nn-style.css — 시세 줄 배지(MACRO 환율 · 지수 · 금리 결정 · 추적 종목) */
    ['style', H + '.t-up .t-chg-badge{' + BADGE_UP + '}'],
    ['style', H + '.t-dn .t-chg-badge{' + BADGE_DN + '}'],
    ['style', H + '.rk-up' + c(K.up) + H + '.rk-dn' + c(K.dn)],                         /* 시총 순위 오르내림 */
    ['style', H + '.as-big.pos' + c(K.up) + H + '.as-big.neg' + c(K.dn)],               /* ASSETS 큰 숫자 */
    ['style', H + '.as-pos' + c(K.up) + H + '.as-neg' + c(K.dn)],                       /* ASSETS 손익 */
    ['style', H + '.nnc-up' + c(K.up) + H + '.nnc-dn' + c(K.dn)],                       /* 값이 바뀔 때 깜빡임 */
    ['style', H + '.wla-i.up i' + c(K.up) + H + '.wla-i.dn i' + c(K.dn)],               /* 추적 종목 알림 */
    ['style', H + '.wd-tg-d.up' + c(K.upSoft) + H + '.wd-tg-d.dn' + c(K.dnSoft)],       /* 종목 큰 창 목표가 */
    ['style', H + '.dd-pos' + c(K.up) + H + '.dd-neg' + c(K.dn)],                       /* DAILY DESK 숫자 */
    ['style', L + '.dd-pos' + c(K.upInk) + L + '.dd-neg' + c(K.dnInk)],
    ['style', H + '.wd-up' + c(K.up) + H + '.wd-down' + c(K.dn)],                       /* 종목 큰 창 등락 */

    /* nn-core.js — 홈 금리 한 줄 */
    ['core', H + '.dd-rate-l.up b' + c(K.up) + H + '.dd-rate-l.dn b' + c(K.dn)],
    ['core', L + '.dd-rate-l.up b' + c(K.upInk) + L + '.dd-rate-l.dn b' + c(K.dnInk)],
    /* nn-core.js — 종목 큰 창 차트 · nn-modules.js — 추적 종목 작은 선 (SVG 속성) */
    ['core', H + '.wd-chart [stroke="#4ade80"],' + H + '.wl-spark [stroke="#4ade80"]{stroke:' + K.up + '!important}'],
    ['core', H + '.wd-chart [stroke="#ff5b5b"],' + H + '.wl-spark [stroke="#ff5b5b"]{stroke:' + K.dn + '!important}'],
    ['core', H + '.wd-chart [fill="#4ade80"],' + H + '.wl-spark [fill="#4ade80"]{fill:' + K.up + '!important}'],
    ['core', H + '.wd-chart [fill="#ff5b5b"],' + H + '.wl-spark [fill="#ff5b5b"]{fill:' + K.dn + '!important}'],
    ['core', H + '.wd-chart [stop-color="#4ade80"],' + H + '.wl-spark [stop-color="#4ade80"]{stop-color:' + K.up + '!important}'],
    ['core', H + '.wd-chart [stop-color="#ff5b5b"],' + H + '.wl-spark [stop-color="#ff5b5b"]{stop-color:' + K.dn + '!important}'],

    /* nn-glance.js — 홈 QUICK GLANCE */
    ['glance', H + '#ddMacroCard{--qg-up:' + K.up + '!important;--qg-dn:' + K.dn + '!important}'],
    ['glance', L + '#ddMacroCard{--qg-up:' + K.upInk + '!important;--qg-dn:' + K.dnInk + '!important}'],
    /* nn-weekly.js — WEEK IN REVIEW · nn-lookback.js — LOOK BACK */
    ['weekly', H + '#ddWeekly{--wk-up:' + K.up + '!important;--wk-dn:' + K.dn + '!important}'],
    ['weekly', L + '#ddWeekly{--wk-up:' + K.upInk + '!important;--wk-dn:' + K.dnInk + '!important}'],
    ['lookback', H + '#ddLookback{--lb-up:' + K.up + '!important;--lb-dn:' + K.dn + '!important}'],
    ['lookback', L + '#ddLookback{--lb-up:' + K.upInk + '!important;--lb-dn:' + K.dnInk + '!important}'],
    /* nn-masters.js — SUPER INVESTORS · 기업 한 장 */
    ['masters', H + '.masters-section{--si-up:' + K.upSoft + '!important;--si-dn:' + K.dnSoft + '!important}'],
    ['masters', L + '.masters-section{--si-up:' + K.upInk + '!important;--si-dn:' + K.dnInk + '!important}'],
    ['masters', H + '#coPop{--co-up:' + K.upSoft + '!important;--co-dn:' + K.dnSoft + '!important}'],

    /* nn-daily.js — 일기 시장 칸 · 달력 표시 */
    ['daily', H + '.dm-up' + c(K.up) + H + '.dm-dn' + c(K.dn)],
    ['daily', H + '.dg-mk.up' + c(K.up) + H + '.dg-mk.dn' + c(K.dn)],
    /* nn-stocks.js — 종목 카드(밝은 카드) · STOCK SNAPSHOT */
    ['stocks', H + '.sg-since.up' + c(K.upInk) + H + '.sg-since.dn' + c(K.dnInk)],
    ['stocks', H + '.stk-snap .ss-c.up' + c(K.up) + H + '.stk-snap .ss-c.dn' + c(K.dn)],
    /* nn-ticker.js — 종목 한 장 */
    ['ticker', H + '#tkCard .up' + c(K.up) + H + '#tkCard .dn' + c(K.dn)],
    /* nn-follow.js — 리서치 팔로업 */
    ['follow', H + '.fu-sum b.up,' + H + '.fu-row .up,' + H + '.fu-dh .up,' + H + '.fu-fin td small.up,' + H + '.fu-ql em.up' + c(K.upSoft)],
    ['follow', H + '.fu-sum b.dn,' + H + '.fu-row .dn,' + H + '.fu-dh .dn,' + H + '.fu-fin td small.dn,' + H + '.fu-ql em.dn' + c(K.dnSoft)],
    ['follow', H + '.fu-er .eh em.dn{color:' + K.dnSoft + '!important;background:rgba(90,160,255,.1)!important;border-color:rgba(90,160,255,.35)!important}'],
    /* nn-research.js — 리서치 발굴 */
    ['research', H + '.rx-m .v.up,' + H + '.rx-th .rk em.up,' + H + '.rx-bar .v,' + H + '.rx-th .vs b,' + H + '.rx-rank td.up' + c(K.upSoft)],
    ['research', H + '.rx-m .v.dn,' + H + '.rx-th .rk em.dn,' + H + '.rx-bar .v.dn,' + H + '.rx-th .vs b.dn,' + H + '.rx-rank td.dn' + c(K.dnSoft)],
    /* nn-assets.js — 매도 계산기 실현손익(글자에 박힌 색) */
    ['assets', H + '[style*="color:#4ade80"]' + c(K.up) + H + '[style*="color:#ff5b5b"]' + c(K.dn)]
  ];

  function mode(){
    try { var v = localStorage.getItem(KEY); if (v === 'kr' || v === 'us') return v; } catch(e) {}
    return DEF;
  }
  function apply(){
    var kr = mode() === 'kr';
    var h = document.documentElement;
    if (h.classList.contains('nn-ud-kr') !== kr) h.classList.toggle('nn-ud-kr', kr);
  }
  function css(){
    if (document.getElementById('nnUpDownCss')) return;
    var st = document.createElement('style');
    st.id = 'nnUpDownCss';
    st.textContent = LIST.map(function(r){ return r[1]; }).join('\n');
    (document.head || document.documentElement).appendChild(st);
  }
  function set(m){
    if (m !== 'kr' && m !== 'us') return;
    try { localStorage.setItem(KEY, m); } catch(e) {}
    apply();
    try { document.dispatchEvent(new CustomEvent('nn:updown', { detail: { mode: m } })); } catch(e) {}
  }
  function col(up, tone){
    var p = PAL[mode()];
    if (tone === 'ink') return up ? p.upInk : p.dnInk;
    if (tone === 'soft') return up ? p.upSoft : p.dnSoft;
    return up ? p.up : p.dn;
  }

  apply();
  css();
  /* 다른 창 · 클라우드에서 값이 바뀌면 따라간다 */
  window.addEventListener('storage', function(e){ if (!e || e.key === KEY || e.key === null) apply(); });
  document.addEventListener('nn:sync', apply);
  /* 2026-12-21: 클라우드 알림 nn:sync 는 window 에 온다(index.html emitSync) — 기기끼리 맞춘 숫자 색이 새로고침 없이 바로 */
  window.addEventListener('nn:sync', apply);

  window.__nnUpDown = { mode: mode, set: set, col: col, list: LIST, pal: PAL };
})();
