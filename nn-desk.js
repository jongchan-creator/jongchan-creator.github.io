/* ══════════════════════════════════════════════════════════════════
   NEWNORMAL — 홈 DAILY DESK 칸 정리: 접기 · 순서 (nn-desk.js)   2026-12-02 신설

   회장님이 고른 제안(§11-D): DAILY DESK 칸이 늘었다(주간 결산 · 브리핑 · 돌아볼 것 · QUICK GLANCE · LOOK BACK ·
   D-DAY · RECENT NOTES). 매일 보는 칸만 위에 두고, 잘 안 보는 칸은 머리 한 줄만 남기게.

     · 칸 머리 오른쪽 작은 단추 세 개 — [↑ 위로] [↓ 아래로] [⌃ 접기 / ⌄ 펼치기]
         평소에는 옅게(0.4) · 머리에 마우스를 올리면 또렷하게. 접은 칸은 늘 또렷하게(펼칠 수 있게).
         D-DAY · RECENT NOTES 는 한 줄에 나란히 있으므로 순서는 둘이 함께 움직이고, 접기는 칸마다.
         휴대폰은 머리가 좁아 단추 대신 칸 이름(옆 작은 꺾쇠)을 누르면 접고 펼친다 — 순서는 넓은 화면에서.
     · 옮겨도 그 칸은 화면에서 제자리에 머문다(나머지가 둘레로 움직임) — ↑ 를 여러 번 눌러 이어 옮길 수 있다.
     · DAILY DESK 맨 아래 '칸 순서 · 접기 처음대로'(바꾼 것이 있을 때만).
     · 이 기기에만 기억 — nn_desk_order_v1(칸 순서 · ['weekly','brief',…]) · nn_desk_fold_v1({칸: 1}).
       다른 모듈이 칸을 나중에 넣어도(주말 결산 · 돌아볼 것 · LOOK BACK) 지켜보다가(MutationObserver) 정한 순서 · 접기를 다시 맞춘다.

   로딩 순서: … → nn-lookback.js → nn-weekly.js → nn-desk.js → nn-tradelog.js …
   ══════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if (window.__nnDesk) return;

  var ORDER_KEY = 'nn_desk_order_v1', FOLD_KEY = 'nn_desk_fold_v1';
  var DEF = ['mine', 'weekly', 'brief', 'review', 'glance', 'lookback', 'grid'];
  var NAME = { mine:'MY STOCKS', weekly:'WEEK IN REVIEW', brief:"TODAY'S BRIEFING", review:'REVIEW DUE', glance:'QUICK GLANCE', lookback:'LOOK BACK',
               grid:'D-DAY · RECENT NOTES', dday:'D-DAY', recent:'RECENT NOTES' };

  function lsGet(k, d){ try { var v = localStorage.getItem(k); return v == null ? d : v; } catch(e) { return d; } }
  function lsSet(k, v){ try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch(e) {} }
  function getOrder(){ try { var a = JSON.parse(lsGet(ORDER_KEY, 'null')); return Array.isArray(a) ? a : null; } catch(e) { return null; } }
  function getFold(){ try { var o = JSON.parse(lsGet(FOLD_KEY, 'null')); return (o && typeof o === 'object') ? o : {}; } catch(e) { return {}; } }

  function desk(){ return document.querySelector('.daily-desk'); }
  /* 순서를 정하는 덩어리 */
  function blockKey(el){
    if (!el || el.nodeType !== 1) return '';
    switch (el.id){
      case 'ddMine': return 'mine';
      case 'ddWeekly': return 'weekly';
      case 'ddBrief': return 'brief';
      case 'ddReview': return 'review';
      case 'ddMacroCard': return 'glance';
      case 'ddLookback': return 'lookback';
    }
    if (el.classList.contains('dd-grid')) return 'grid';
    return '';
  }
  /* 접는 칸 */
  function cardKey(card){
    var k = blockKey(card); if (k) return k;
    if (card.querySelector('#ddDdayList')) return 'dday';
    if (card.querySelector('#ddRecentList')) return 'recent';
    return '';
  }
  function blocks(d){ var out = []; Array.prototype.forEach.call(d.children, function(c){ if (blockKey(c)) out.push(c); }); return out; }
  function cards(d){
    var out = [];
    blocks(d).forEach(function(b){
      if (blockKey(b) === 'grid') Array.prototype.forEach.call(b.children, function(c){ if (cardKey(c)) out.push(c); });
      else out.push(b);
    });
    return out;
  }
  function shown(el){ return !!(el && el.getClientRects().length); }

  /* 정한 순서 — 저장된 순서에 없는 칸은 기본 순서에서 바로 앞 칸 뒤에 */
  function wanted(present){
    var st = getOrder(); if (!st) return present.slice();
    var rank = {};
    st.forEach(function(k, i){ rank[k] = i; });
    present.forEach(function(k){
      if (k in rank) return;
      var di = DEF.indexOf(k), r = -0.5;
      for (var j = di - 1; j >= 0; j--){ if (DEF[j] in rank){ r = rank[DEF[j]] + 0.5; break; } }
      rank[k] = r + (di + 1) / 1000;
    });
    return present.slice().sort(function(a, b){ return rank[a] - rank[b]; });
  }
  var busy = false;
  function applyOrder(d){
    var bs = blocks(d); if (bs.length < 2) return;
    var keys = bs.map(blockKey), want = wanted(keys);
    if (want.join() === keys.join()) return;
    var byKey = {}; bs.forEach(function(b){ byKey[blockKey(b)] = b; });
    busy = true;
    var ref = bs[0];   /* 첫 덩어리 자리부터 차례로 */
    want.forEach(function(k){ var b = byKey[k]; if (b !== ref) d.insertBefore(b, ref); else ref = b.nextSibling; });
    busy = false;
  }

  var SV = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var IC = { up: SV + '<path d="M8 12.5V3.5M4 7.5l4-4 4 4"/></svg>', down: SV + '<path d="M8 3.5v9M4 8.5l4 4 4-4"/></svg>',
             fold: SV + '<path d="M4 10l4-4 4 4"/></svg>', open: SV + '<path d="M4 6l4 4 4-4"/></svg>' };
  function ctlHtml(ck, folded){
    var blk = (ck === 'dday' || ck === 'recent') ? 'grid' : ck;
    return '<button type="button" class="dk-b dk-mv" data-dk="up" title="' + NAME[blk] + ' 칸을 위로" aria-label="' + NAME[blk] + ' 칸을 위로">' + IC.up + '</button>'
      + '<button type="button" class="dk-b dk-mv" data-dk="down" title="' + NAME[blk] + ' 칸을 아래로" aria-label="' + NAME[blk] + ' 칸을 아래로">' + IC.down + '</button>'
      + '<button type="button" class="dk-b dk-f" data-dk="fold" title="' + (folded ? '펼치기' : '접기 — 머리 한 줄만') + '" aria-expanded="' + (folded ? 'false' : 'true') + '" aria-label="' + NAME[ck] + (folded ? ' 펼치기' : ' 접기') + '">' + (folded ? IC.open : IC.fold) + '</button>';
  }
  function decorate(d){
    var fold = getFold();
    cards(d).forEach(function(c){
      var ck = cardKey(c), head = null;
      for (var x = c.firstElementChild; x; x = x.nextElementSibling){ if (x.classList.contains('dd-head')){ head = x; break; } }
      if (!head) return;
      var f = !!fold[ck];
      if (c.classList.contains('dk-folded') !== f) c.classList.toggle('dk-folded', f);
      var ctl = null;
      for (var y = head.firstElementChild; y; y = y.nextElementSibling){ if (y.classList.contains('dk-ctl')){ ctl = y; break; } }
      if (!ctl){
        ctl = document.createElement('span'); ctl.className = 'dk-ctl'; ctl.setAttribute('role', 'group'); ctl.setAttribute('aria-label', '칸 정리');
        head.appendChild(ctl); head.classList.add('dk-has');
      }
      var sig = ck + ':' + (f ? 1 : 0);
      if (ctl.__sig !== sig){ ctl.innerHTML = ctlHtml(ck, f); ctl.__sig = sig; ctl.setAttribute('data-card', ck); }
    });
    var g = d.querySelector(':scope > .dd-grid');
    if (g) g.classList.toggle('dk-some', !!(fold.dday || fold.recent));
    paintEnds(d);
    paintReset(d);
  }
  /* 맨 위 · 맨 아래 칸의 ↑ · ↓ 는 흐리게(보이는 칸 기준) */
  function paintEnds(d){
    var vis = blocks(d).filter(shown);
    blocks(d).forEach(function(b){
      var i = vis.indexOf(b);
      b.querySelectorAll('.dk-ctl [data-dk="up"]').forEach(function(x){ x.disabled = (i <= 0); });
      b.querySelectorAll('.dk-ctl [data-dk="down"]').forEach(function(x){ x.disabled = (i < 0 || i >= vis.length - 1); });
    });
  }
  function custom(){
    var f = getFold(), o = getOrder();
    var anyFold = Object.keys(f).some(function(k){ return f[k]; });
    var moved = !!(o && o.filter(function(k){ return DEF.indexOf(k) >= 0; }).join() !== DEF.filter(function(k){ return o.indexOf(k) >= 0; }).join());
    return anyFold || moved;
  }
  function paintReset(d){
    var r = document.getElementById('dkReset');
    if (!custom()){ if (r) r.remove(); return; }
    if (!r){
      r = document.createElement('div'); r.id = 'dkReset';
      r.innerHTML = '<button type="button" data-dk="reset" title="칸 순서와 접기를 처음 모습으로">칸 순서 · 접기 처음대로</button>';
    }
    if (r.parentNode !== d || r !== d.lastElementChild){ busy = true; d.appendChild(r); busy = false; }
  }

  function move(blk, dir){
    var d = desk(); if (!d) return;
    var bs = blocks(d), vis = bs.filter(shown), el = null;
    bs.forEach(function(b){ if (blockKey(b) === blk) el = b; });
    if (!el) return;
    var i = vis.indexOf(el), j = i + dir;
    if (i < 0 || j < 0 || j >= vis.length) return;
    var other = blockKey(vis[j]);
    /* 지금 차례(숨은 칸 포함)에서 이 칸을 빼고 — 위로면 옆 칸 앞에, 아래로면 옆 칸 뒤에 */
    var keys = bs.map(blockKey);
    keys.splice(keys.indexOf(blk), 1);
    var oi = keys.indexOf(other);
    keys.splice(dir > 0 ? oi + 1 : oi, 0, blk);
    /* 옮기는 칸이 화면에서 제자리에 머물도록 — 옮긴 만큼 화면을 함께 굴린다 */
    var before = el.getBoundingClientRect().top;
    lsSet(ORDER_KEY, JSON.stringify(keys));
    applyOrder(d); decorate(d);
    var after = el.getBoundingClientRect().top;
    if (Math.abs(after - before) > 1) window.scrollBy(0, after - before);
    el.classList.remove('dk-moved'); void el.offsetWidth; el.classList.add('dk-moved');
    setTimeout(function(){ el.classList.remove('dk-moved'); }, 900);
  }
  function toggleFold(ck){
    var f = getFold();
    if (f[ck]) delete f[ck]; else f[ck] = 1;
    lsSet(FOLD_KEY, Object.keys(f).length ? JSON.stringify(f) : null);
    var d = desk(); if (d) decorate(d);
  }
  function reset(){
    lsSet(ORDER_KEY, null); lsSet(FOLD_KEY, null);
    var d = desk(); if (!d) return;
    /* 처음 순서 = 기본 순서 */
    var bs = blocks(d), byKey = {}; bs.forEach(function(b){ byKey[blockKey(b)] = b; });
    var ref = bs[0];
    busy = true;
    DEF.forEach(function(k){ var b = byKey[k]; if (!b) return; if (b !== ref) d.insertBefore(b, ref); else ref = b.nextSibling; });
    busy = false;
    decorate(d);
    if (window.__nnToast) window.__nnToast('DAILY DESK 칸 순서와 접기를 처음대로 돌렸어요');
  }

  var CSS = [
  /* 머리 오른쪽에 단추 자리(약 74px)를 비워 둔다 — 머리의 다른 것들이 단추에 가리지 않게 */
  '.daily-desk .dd-head.dk-has{position:relative;padding-right:80px}',
  '.daily-desk .dk-ctl{position:absolute;right:0;top:50%;transform:translateY(-50%);display:inline-flex;gap:3px;z-index:2;opacity:.4;transition:opacity .2s ease}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .daily-desk .dk-ctl{top:auto;bottom:9px;transform:none}',
  '.daily-desk .dd-head:hover .dk-ctl,.daily-desk .dk-ctl:focus-within,.daily-desk .dk-folded .dk-ctl{opacity:1}',
  '.daily-desk .dk-b{width:22px;height:22px;box-sizing:border-box;display:grid;place-items:center;padding:0;margin:0;cursor:pointer;border-radius:6px;',
  '  border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.03);color:rgba(240,237,230,.75);transition:background-color .15s,color .15s,border-color .15s}',
  '.daily-desk .dk-b svg{width:12px;height:12px}',
  '.daily-desk .dk-b:hover{background:rgba(232,196,126,.14);border-color:rgba(232,196,126,.55);color:#f3dca6}',
  '.daily-desk .dk-b:disabled{opacity:.3;cursor:default;pointer-events:none}',
  '.daily-desk .dk-b:focus-visible{outline:2px solid rgba(232,196,126,.8);outline-offset:1px}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .daily-desk .dk-b{border-color:rgba(20,18,15,.18);background:rgba(255,255,255,.5);color:#575145}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .daily-desk .dk-b:hover{border-color:rgba(138,106,36,.6);background:rgba(138,106,36,.08);color:#8a6a24}',
  /* 접은 칸 — 머리 한 줄만. QUICK GLANCE 의 '바로 가기' 줄처럼 #아이디로 보이게 해 둔 것도 이기도록 아이디를 붙인 줄을 함께 */
  '.daily-desk .dk-folded > :not(.dd-head),',
  '.daily-desk > #ddMine.dk-folded > :not(.dd-head),.daily-desk > #ddWeekly.dk-folded > :not(.dd-head),.daily-desk > #ddBrief.dk-folded > :not(.dd-head),.daily-desk > #ddReview.dk-folded > :not(.dd-head),',
  '.daily-desk > #ddMacroCard.dk-folded > :not(.dd-head),.daily-desk > #ddLookback.dk-folded > :not(.dd-head){display:none!important}',
  '.daily-desk .dk-folded > .dd-head{margin-bottom:0!important}',
  '.daily-desk .dk-folded{min-height:0!important}',
  /* 종이 바탕 — 칸 아래의 큰 여백 · 끝 괘선은 펼친 칸의 몫. 접은 칸은 머리 밑줄이 곧 끝선이므로 여백만 조금 남긴다 */
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .daily-desk > .dk-folded.dk-folded,',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .daily-desk > #ddMine.dk-folded,html.nn-bgmode-hero:not(.nn-bgscroll-dark) .daily-desk > #ddWeekly.dk-folded,html.nn-bgmode-hero:not(.nn-bgscroll-dark) .daily-desk > #ddBrief.dk-folded,',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .daily-desk > #ddReview.dk-folded,html.nn-bgmode-hero:not(.nn-bgscroll-dark) .daily-desk > #ddMacroCard.dk-folded,',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .daily-desk > #ddLookback.dk-folded{padding-bottom:0!important;border-bottom:0!important;margin-bottom:clamp(20px,2.4vw,32px)!important}',
  '.daily-desk .dk-folded .dk-f{border-color:rgba(232,196,126,.6);color:#f3dca6}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .daily-desk .dk-folded .dk-f{border-color:rgba(138,106,36,.6);color:#8a6a24}',
  '.daily-desk .dd-grid.dk-some{align-items:start}',
  /* 옮긴 칸 — 잠깐 금빛 테 */
  '@keyframes dkMoved{0%{box-shadow:0 0 0 2px rgba(232,196,126,.55)}100%{box-shadow:0 0 0 2px rgba(232,196,126,0)}}',
  '.daily-desk .dk-moved{animation:dkMoved .9s ease-out}',
  '.daily-desk .dd-grid.dk-moved{border-radius:14px}',
  /* 처음대로 */
  '#dkReset{display:flex;justify-content:flex-end;margin-top:14px}',
  '#dkReset button{cursor:pointer;background:none;border:0;padding:4px 2px;font:500 12px/1.4 \'Pretendard\',sans-serif;color:rgba(240,237,230,.55);text-decoration:underline;text-underline-offset:3px}',
  '#dkReset button:hover{color:#f3dca6}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) #dkReset button{color:#948c7d}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) #dkReset button:hover{color:#8a6a24}',
  /* 휴대폰 — 머리가 좁아 단추 자리를 비우지 않는다. 칸 이름을 누르면 접고 펼친다(이름 옆 작은 꺾쇠) */
  '@media (max-width:760px){',
  '  .daily-desk .dd-head.dk-has{padding-right:0}',
  '  .daily-desk .dk-ctl{display:none}',
  '  .daily-desk .dd-head.dk-has .dd-label{cursor:pointer;-webkit-tap-highlight-color:transparent}',
  '  .daily-desk .dd-head.dk-has .dd-label::after{content:"";display:inline-block;flex:none;width:6px;height:6px;margin-left:9px;border-right:1.6px solid currentColor;border-bottom:1.6px solid currentColor;opacity:.55;transform:translateY(-2px) rotate(45deg);transition:transform .2s ease}',
  '  .daily-desk .dk-folded > .dd-head.dk-has .dd-label::after{transform:translateY(0) rotate(-45deg);opacity:.85}',
  '}',
  '@media (hover:none){.daily-desk .dk-ctl{opacity:.65}}',
  '@media (prefers-reduced-motion:reduce){.daily-desk .dk-moved{animation:none}}'
  ].join('\n');
  function injectCss(){
    if (document.getElementById('nnDeskCss')) return;
    var s = document.createElement('style'); s.id = 'nnDeskCss'; s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  var raf = 0;
  function scan(){
    raf = 0;
    var d = desk(); if (!d) return;
    applyOrder(d); decorate(d);
  }
  function soon(){ if (!raf) raf = requestAnimationFrame(scan); }

  function boot(){
    injectCss();
    var d = desk(); if (!d) return;
    scan();
    d.addEventListener('click', function(e){
      /* 휴대폰: 칸 이름을 누르면 접기 · 펼치기 */
      var lb = e.target.closest ? e.target.closest('.dd-head.dk-has .dd-label') : null;
      if (lb && window.matchMedia && matchMedia('(max-width:760px)').matches){
        var cd = lb.closest('.dd-card, .dd-brief'), k2 = cd ? cardKey(cd) : '';
        if (k2){ e.preventDefault(); toggleFold(k2); return; }
      }
      var b = e.target.closest ? e.target.closest('[data-dk]') : null; if (!b || !d.contains(b)) return;
      e.preventDefault(); e.stopPropagation();
      var a = b.getAttribute('data-dk');
      if (a === 'reset'){ reset(); return; }
      var ctl = b.closest('.dk-ctl'), ck = ctl ? ctl.getAttribute('data-card') : '';
      if (!ck) return;
      if (a === 'fold') toggleFold(ck);
      else move((ck === 'dday' || ck === 'recent') ? 'grid' : ck, a === 'up' ? -1 : 1);
    });
    try {
      new MutationObserver(function(){ if (!busy) soon(); }).observe(d, { childList: true, subtree: true });
    } catch(e) {}
    /* 칸이 보였다 숨었다(주말 결산 · 돌아볼 것의 .on) 하면 ↑↓ 끝 표시를 다시 */
    try { new MutationObserver(function(){ if (!busy) soon(); }).observe(d, { attributes: true, subtree: true, attributeFilter: ['class'] }); } catch(e) {}
  }

  window.__nnDesk = {
    order: function(){ var d = desk(); return d ? blocks(d).map(blockKey) : []; },
    folded: function(){ return getFold(); },
    move: move, fold: toggleFold, reset: reset, refresh: function(){ scan(); }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(boot, 0); });
  else setTimeout(boot, 0);
})();
