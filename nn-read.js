/* ══════════════════════════════════════════════════════════════════
   NEWNORMAL — 읽히는 화면 (nn-read.js)   2026-12-28 신설 · 회장님 "예시 사진 만들어 줘"

   왜 만들었나 (12-24 에 써 보며 찾은 것)
     ① 밝은 배경화면에서 배경 위에 바로 놓인 글과 단추(리서치 팔로업의 설명 · '담기', '새 글 쓰기',
        '종목 추가', 자산의 칸 이름 …)가 아예 안 보였다. 큰 머리글만 먹색으로 바뀌고(nn-modules) 나머지는 흰 글자 그대로였다.
     ② 머리글이 화면의 36~57%를 차지해, 들어가도 내용이 바로 안 보였다.
     ③ 설정이나 매매 적기 창을 연 채 화면이 바뀌면(뒤로 가기) 창이 그대로 남았다.

   ① 글자 — 칸마다 색을 새로 정하지 않고 '재어서' 고친다
     · 지금 보이는 화면을 위에서 아래로 훑어, 글자 바로 뒤 색(배경 사진 + 반투명 칸)과 글자색의 차이를 잰다.
     · 밝은 바탕인데 차이가 READ_MIN(3) 에 못 미치는 글자만 고친다. 읽히는 글자, 일부러 흐리게 둔 글자는 그대로 둔다.
       무채색 글자는 먹색, 빛깔 있는 글자(탭마다 다른 색)는 제 빛깔을 지킨 채 진하게.
     · 어두운 반투명 칸(자산 카드 등)은 밝은 배경에서 회색으로 떠서 안의 글이 흐려졌다 → 칸을 더 진하게 채워 원래 모습으로.
       '패널 투명도 조절'에서 직접 정한 칸은 건드리지 않는다.
     · 어두운 배경이면 아무것도 하지 않는다(훑지도 않는다).
     · 저장하는 것 없음. 글(노트) 안쪽과 편집 칸은 보지 않는다 — 표시가 글에 섞여 저장되면 안 된다.
     · 사진 밝기는 nn-polish.js 의 축소본(nn_bg_tone_v1 · 16×12)을 읽기만 한다. 직접 고른 밝기(__nnBgTone)가 먼저.

   ② 머리글 — html[data-nn-hd] 로 모양을 고른다.  a = 제목과 한 줄 소개 · b = 제목 한 줄
      머리글 표시(.nn-ph-*)는 nn-modules.js 가 붙인다.

   ③ 창 — 화면이 바뀌면 열린 창을 닫는다. 적던 것이 있으면 닫지 않고 알려 준다(적은 것을 잃지 않게).

   로딩 순서: nn-modules · nn-polish · nn-route 보다 뒤 (맨 끝)
   ══════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if (window.__nnRead) return;
  if (/[?&]share=/.test(location.search)) return;

  var root = document.documentElement;
  var LOOK = { hd:'a' };                                     /* 고른 모양 */
  if (!root.hasAttribute('data-nn-hd')) root.setAttribute('data-nn-hd', LOOK.hd);

  var READ_MIN = 3, GOAL = 4.6, LIGHT = 0.30;
  var X = ':not(#nnRdX):not(#nnRdY):not(#nnRdZ)';            /* 탭마다 붙은 #page-… !important 규칙을 이기려는 무게 */

  var CSS = [
  /* ── ① 글자 ── */
  '[data-nn-rd]' + X + '{color:var(--nn-rd)!important;-webkit-text-fill-color:var(--nn-rd)!important;text-shadow:0 0 12px rgba(255,253,248,.5)!important}',
  '[data-nn-rd]' + X + '::placeholder{color:var(--nn-rd)!important;-webkit-text-fill-color:var(--nn-rd)!important;opacity:.62}',
  '[data-nn-rb]' + X + '{border-color:var(--nn-rb)!important}',
  '[data-nn-rf]' + X + '{background-color:var(--nn-rf)!important}',

  /* 흰 종이 위에서 늘(배경과 상관없이) 안 보이던 세 곳 — 칸의 '+토글' · MEDIA '미분류' · 저장 공간 숫자 */
  '#page-notes .note-group-addsub' + X + '{color:#8a6420!important;border-color:rgba(138,100,32,.38)!important}',
  '#page-notes .media-loose-label' + X + '{color:#8a6420!important}',
  '#page-notes .nnsb-m-v' + X + '{color:#2f7d4c!important}',
  /* 밝은 배경에서 아래로 갈수록 거뭇해지던 빈 칸 · 바닥글 */
  'html.nn-rd-on .th-empty' + X + '{background:rgba(255,253,248,.34)!important;border-color:rgba(29,26,21,.16)!important}',
  'html.nn-rd-on .site-footer' + X + '{background:none!important;border-color:rgba(29,26,21,.12)!important}',

  /* ── ② 머리글 ── */
  'html[data-nn-hd] .nn-ph-eb' + X + '{margin-bottom:5px!important;line-height:1.2!important}',
  'html[data-nn-hd] .nn-ph-h1' + X + '{display:inline-block!important;font-size:31px!important;line-height:1.2!important;margin:0 14px 0 0!important}',
  'html[data-nn-hd] .nn-ph-sub' + X + '{display:inline-block!important;margin:0!important;font-size:11px!important;vertical-align:baseline}',
  'html[data-nn-hd] .nn-ph-h1 ~ .cove-line,html[data-nn-hd] .nn-ph-h1 ~ .research-cove-line{margin-top:9px!important;margin-bottom:0!important}',
  'html[data-nn-hd="a"] .nn-ph-desc' + X + '{margin:9px 0 0!important;line-height:1.6!important;max-height:1.6em;max-width:none!important;overflow:hidden}',
  'html[data-nn-hd] .nn-ph-more{display:none}',
  'html[data-nn-hd="b"] .nn-ph-desc' + X + '{display:none!important}',
  'html[data-nn-hd="b"] .nn-ph-eb' + X + '{display:none!important}',
  'html[data-nn-hd="b"] .nn-ph-h1' + X + '{font-size:26px!important}',
  /* 위 여백 — 메뉴 띠(53px) 바로 아래에서 시작 */
  'html[data-nn-hd] .as-page-wrap{padding-top:78px!important}',
  'html[data-nn-hd] .as-header{margin-bottom:16px!important}',
  'html[data-nn-hd] #page-thesis > div:first-child,html[data-nn-hd] #page-about > div:first-child{padding-top:78px!important}',
  'html[data-nn-hd] .macro-page{padding-top:78px!important}',
  'html[data-nn-hd] .macro-header' + X + '{padding-top:0!important}',
  'html[data-nn-hd] .kn-tabs{padding-top:70px!important}',
  'html[data-nn-hd] #page-notes .kn-pane > div:first-child' + X + '{padding-top:24px!important}',
  'html[data-nn-hd] .th-wrap,html[data-nn-hd] #dlCal{margin-top:18px!important}',
  '@media (max-width:768px){',
  '  html[data-nn-hd] .nn-ph-h1' + X + '{font-size:24px!important;margin-right:10px!important}',
  '  html[data-nn-hd] .nn-ph-sub' + X + '{font-size:9.5px!important;letter-spacing:.1em!important}',
  '  html[data-nn-hd="a"] .nn-ph-desc' + X + '{display:-webkit-box!important;-webkit-line-clamp:1;-webkit-box-orient:vertical;font-size:12.5px!important}',
  '  html[data-nn-hd] .as-page-wrap,html[data-nn-hd] .macro-page,html[data-nn-hd] #page-thesis > div:first-child,html[data-nn-hd] #page-about > div:first-child{padding-top:66px!important}',
  '  html[data-nn-hd] .kn-tabs{padding-top:60px!important}',
  '  html[data-nn-hd] #page-notes .kn-pane > div:first-child' + X + '{padding-top:18px!important}',
  '}'
  ].join('\n');
  (function(){ var s = document.createElement('style'); s.id = 'nnReadCss'; s.textContent = CSS; document.head.appendChild(s); })();

  /* ══════════════ 색 셈 ══════════════ */
  function lin(v){ v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function lum(c){ return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]); }
  function ratio(a, b){ var x = lum(a), y = lum(b); return x > y ? (x + 0.05) / (y + 0.05) : (y + 0.05) / (x + 0.05); }
  function over(top, a, bot){ return [0, 1, 2].map(function(i){ return top[i] * a + bot[i] * (1 - a); }); }
  function parse(s){                                         /* 'rgb(1, 2, 3)' · 'rgba(1, 2, 3, .4)' → [r,g,b,a] */
    var q = /color\(srgb\s+([\d.e-]+)\s+([\d.e-]+)\s+([\d.e-]+)(?:\s*\/\s*([\d.e-]+))?\)/.exec(s || '');   /* color-mix 로 섞은 색은 이렇게 돌아온다 */
    if (q) return [q[1] * 255, q[2] * 255, q[3] * 255, q[4] == null ? 1 : +q[4]];
    var m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,\/]\s*([\d.]+)(%?))?\s*\)/.exec(s || '');
    return m ? [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4] / (m[5] ? 100 : 1)] : null;
  }
  function gradOf(img){                                      /* 그라데이션 바탕은 색들의 평균 하나로 본다 */
    if (!img || img === 'none') return null;
    if (img.indexOf('url(') >= 0) return [128, 128, 128, 1];
    var all = img.match(/rgba?\([^)]*\)/g); if (!all) return null;
    var r = 0, g = 0, b = 0, a = 0;
    all.forEach(function(s){ var c = parse(s); if (!c) return; r += c[0] * c[3]; g += c[1] * c[3]; b += c[2] * c[3]; a += c[3]; });
    return a ? [r / a, g / a, b / a, a / all.length] : null;
  }
  function hsl(c){
    var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn, h = 0, s = 0;
    if (d){ s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
    return [h, s, l];
  }
  function rgb(h, s, l){
    function f(n){ var k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }
    return [f(0), f(8), f(4)];
  }
  function inkFor(c, bg){                                    /* 무채색 → 먹색 · 빛깔 → 제 빛깔을 진하게 */
    if (Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]) < 34) return [29, 26, 21, c[3] >= .62 ? .92 : .7];
    var q = hsl(c), l = Math.min(q[2], .46), s = Math.min(1, Math.max(q[1], .5)), o = rgb(q[0], s, l);
    while (l > .12 && ratio(o, bg) < GOAL){ l -= .02; o = rgb(q[0], s, l); }
    return o.concat(1);
  }
  function css(c, a){ return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a == null ? c[3] : a) + ')'; }

  /* ══════════════ 배경 사진 밝기 (읽기만) ══════════════ */
  var wall = { url:'', grid:null, flat:null, light:false, even:true, wait:0 };
  function bgUrl(){ var m = /url\(\s*(['"]?)(.*?)\1\s*\)/.exec(root.style.getPropertyValue('--site-bg') || ''); return m ? m[2] : ''; }
  function readWall(){
    var man = ''; try { man = typeof window.__nnBgTone === 'function' ? window.__nnBgTone() : ''; } catch(e) {}
    wall.url = bgUrl(); wall.grid = null; wall.flat = null; wall.even = true;
    if (man === 'light' || man === 'dark'){ wall.flat = man === 'light' ? [236, 232, 224] : [18, 18, 22]; wall.light = man === 'light'; return true; }
    try { var g = JSON.parse(localStorage.getItem('nn_bg_tone_v1') || '{}')[wall.url]; if (g && g.px && g.px.length === g.w * g.h * 3) wall.grid = g; else if (g && g.fail){ wall.light = false; return true; } } catch(e) {}
    if (!wall.grid){ wall.light = false; return false; }
    var mx = 0, mn = 1, p = wall.grid.px;
    for (var i = 0; i < p.length; i += 3){ var y = lum([p[i], p[i + 1], p[i + 2]]); if (y > mx) mx = y; if (y < mn) mn = y; }
    wall.light = mx >= LIGHT; wall.even = mn >= .45 || mx - mn < .12;   /* 사진 전체가 밝으면 내려도 판단이 안 바뀐다 */
    return true;
  }
  function wallAt(r){                                        /* 화면의 네모 뒤 사진 평균색 — 사진은 꽉 채우기 · 가운데 · 고정. 화면 밖 글은 가장자리 색으로 미리 정한다 */
    if (wall.flat) return wall.flat;
    var g = wall.grid, vw = innerWidth || 1, vh = innerHeight || 1, ar = g.ar || g.w / g.h, dw, dh, ox, oy;
    if (vw / vh > ar){ dw = vw; dh = vw / ar; ox = 0; oy = (vh - dh) / 2; } else { dh = vh; dw = vh * ar; oy = 0; ox = (vw - dw) / 2; }
    function cx(v){ return Math.max(0, Math.min(g.w - 1, Math.floor((Math.max(0, Math.min(vw - 1, v)) - ox) / dw * g.w))); }
    function cy(v){ return Math.max(0, Math.min(g.h - 1, Math.floor((Math.max(0, Math.min(vh - 1, v)) - oy) / dh * g.h))); }
    var x0 = cx(r.left), x1 = cx(r.right), y0 = cy(r.top), y1 = cy(r.bottom), s = [0, 0, 0], n = 0;
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++){ var q = (y * g.w + x) * 3; s[0] += g.px[q]; s[1] += g.px[q + 1]; s[2] += g.px[q + 2]; n++; }
    return s.map(function(v){ return v / n; });
  }

  /* ══════════════ 훑어서 고치기 ══════════════ */
  var SKIP = /^(SCRIPT|STYLE|IFRAME|CANVAS|IMG|VIDEO|SVG|NOSCRIPT|TEMPLATE|LINK|BR|HR)$/i, orig = new WeakMap(), stale = new WeakSet(), marked = [], lastMs = 0, lastN = 0;
  function mine(){                                           /* '패널 투명도 조절'에서 직접 정한 것이 있으면 어두운 칸 채우기를 쉰다 */
    try { var o = JSON.parse(localStorage.getItem('nn_panel_opacity_v1') || '{}'); return !!(o && Object.keys(o).length); } catch(e) { return false; }
  }
  function hasText(el){ for (var n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && /\S/.test(n.nodeValue)) return true; return false; }
  /* 이미 고친 글자의 원래 색 — 처음 잴 때 적어 둔다. 눌림 표시(class)가 바뀌었으면 고친 것을 잠깐 떼고 다시 잰다 */
  function colorOf(el, cs){
    var o = orig.get(el), k = String(el.getAttribute('class') || '');
    if (!el.hasAttribute('data-nn-rd')){ o = { k:k, c:parse(cs.color), b:parse(cs.borderTopColor), bw:parseFloat(cs.borderTopWidth) || 0 }; orig.set(el, o); return o; }
    if (o && o.k === k && !o.old) return o;
    var t = el.style.transition; el.style.transition = 'none';
    el.removeAttribute('data-nn-rd'); el.removeAttribute('data-nn-rb');
    var c2 = getComputedStyle(el); o = { k:k, c:parse(c2.color), b:parse(c2.borderTopColor), bw:parseFloat(c2.borderTopWidth) || 0 };
    el.style.transition = t; orig.set(el, o); return o;
  }
  function roots(){
    var pg = document.querySelector('.page.active'); if (!pg) return [];
    if (pg.id === 'page-home') return root.classList.contains('nn-bgmode-hero') ? [].slice.call(pg.querySelectorAll('.hero')) : [pg];
    var ft = document.querySelector('.site-footer'); return ft && !pg.contains(ft) ? [pg, ft] : [pg];
  }
  function scan(){
    var t0 = performance.now(), ok = readWall();
    if (!ok && wall.url && wall.wait < 30){ wall.wait++; setTimeout(soon, 1500); }
    root.classList.toggle('nn-rd-on', wall.light);
    if (!wall.light){ clear(); return; }
    var W = [], near = [], hit = {}, keep = mine(), n = 0;
    function walk(el, layers){
      if (SKIP.test(el.tagName) || el.isContentEditable || el.id === 'nnDeco' || el.id === 'nnQuick' || el.id === 'fnSub') return;
      var cl = el.classList; if (cl.contains('bg-huge') || cl.contains('nn-ph-h1') || cl.contains('nn-ph-eb') || cl.contains('nn-ph-sub') || cl.contains('nn-ph-desc') || cl.contains('editor-main')) return;
      var cs = getComputedStyle(el); if (cs.display === 'none') return;
      n++;
      if (el.hasAttribute('data-nn-rf')){                    /* 이미 진하게 채운 칸 — 안의 글은 원래 어두운 칸용이라 읽힌다 */
        if (!stale.has(el)) return;
        stale.delete(el); var tr = el.style.transition; el.style.transition = 'none'; el.removeAttribute('data-nn-rf'); cs = getComputedStyle(el); var hold = cs.backgroundColor; el.style.transition = tr;
      }
      var bg, gr = gradOf(cs.webkitBackgroundClip === 'text' || cs.backgroundClip === 'text' ? '' : cs.backgroundImage);
      bg = parse(hold || cs.backgroundColor) || [0, 0, 0, 0];
      if (gr){ var a = gr[3] + bg[3] * (1 - gr[3]); if (a > 0) bg = [0, 1, 2].map(function(i){ return (gr[i] * gr[3] + bg[i] * bg[3] * (1 - gr[3])) / a; }).concat(a); }
      if (bg[3] >= .88) return;                              /* 제 바탕이 있는 칸 */
      if (bg[3] >= .2){
        var r0 = el.getBoundingClientRect();
        if (!keep && lum(bg) < .09 && r0.width >= 60 && r0.height >= 24){
          W.push([el, 'rf', 'rgba(' + [0, 1, 2].map(function(i){ return Math.round(gr ? 15 : bg[i]); }).join(',') + ',' + (gr ? .9 : .92) + ')']);
          return;
        }
      }
      if (bg[3] > .01) layers = layers.concat([bg]);
      var inp = /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
      if (inp || hasText(el)){
        var r = el.getBoundingClientRect();
        if (r.width && r.height){
          var o = colorOf(el, cs), c = o.c, b = wallAt(r);
          for (var i = 0; i < layers.length; i++) b = over(layers[i], layers[i][3], b);
          var rt = c ? ratio(over(c, c[3], b), b) : 99, Y = lum(b), sib = (el.className || el.tagName) + '|' + (c || '');
          if (rt < READ_MIN && Y < .45 && bg[3] >= .2 && !keep){   /* 빛깔 있는 반투명 단추(고른 칸 등) — 진한 바탕 위의 제 빛깔로 */
            W.push([el, 'rf', css(over(bg, bg[3], [16, 16, 20]).map(Math.round), .94)]); return;
          }
          if (rt >= READ_MIN && rt < GOAL && Y >= LIGHT) near.push([el, sib, c, b, o]);
          if (rt < READ_MIN && Y >= LIGHT){
            hit[sib] = 1;
            var ink = inkFor(c, b); W.push([el, 'rd', css(ink)]);
            if (o.bw && o.b && o.b[3] > .02) W.push([el, 'rb', css(ink, .42)]);
          } else if (el.hasAttribute('data-nn-rd')) W.push([el, 'rd', '']);
        }
      }
      for (var ch = el.firstElementChild; ch; ch = ch.nextElementSibling) walk(ch, layers);
    }
    roots().forEach(function(p){ walk(p, []); });
    /* 나란한 단추 가운데 몇 개만 진해지지 않게 — 같은 모양이 하나라도 고쳐졌으면 겨우 읽히던 것도 함께 */
    near.forEach(function(q){ if (!hit[q[1]]) return; var ink = inkFor(q[2], q[3]); W = W.filter(function(w){ return !(w[0] === q[0] && w[1] === 'rd'); }); W.push([q[0], 'rd', css(ink)]); if (q[4].bw && q[4].b && q[4].b[3] > .02) W.push([q[0], 'rb', css(ink, .42)]); });
    /* 읽기를 다 끝낸 뒤에 쓴다 */
    var turned = 0;
    W.forEach(function(w){
      var at = 'data-nn-' + w[1], el = w[0];
      if (!w[2]){ el.removeAttribute(at); el.removeAttribute('data-nn-rb'); return; }
      if (el.getAttribute(at) === w[2]) return;
      if (!el.hasAttribute(at) && w[1] !== 'rb') marked.push(el);
      el.style.setProperty('--nn-' + w[1], w[2]); el.setAttribute(at, w[2]); if (w[1] === 'rf') turned = 1;
    });
    if (turned && window.__nnNavUpdate) setTimeout(function(){ try { window.__nnNavUpdate(); } catch(e) {} }, 320);   /* 칸이 진해졌으니 그 위를 지나는 메뉴 낱말도 다시 잰다 */
    if (marked.length > 1500) marked = marked.filter(function(e){ return e.isConnected; });
    lastMs = performance.now() - t0; lastN = n;
  }
  function clear(){
    if (!marked.length) return;
    marked.forEach(function(el){ ['rd', 'rb', 'rf'].forEach(function(k){ el.removeAttribute('data-nn-' + k); el.style.removeProperty('--nn-' + k); }); });
    marked = []; if (window.__nnNavUpdate) setTimeout(function(){ try { window.__nnNavUpdate(); } catch(e) {} }, 320);
  }

  /* 언제 — 화면이 바뀔 때 바로, 내용이 바뀔 때는 모아서 한 번. 무거운 화면이면 덜 자주 */
  var tm = 0, last = 0;
  function run(){ tm = 0; last = Date.now(); try { scan(); } catch(e) { if (window.console) console.warn('nn-read', e); } try { if (window.__nnHeadToneUpdate) window.__nnHeadToneUpdate(); } catch(e) {} }   /* 머리글도 함께 — 전에는 '누름'이 있어야만 다시 쟀다 */
  function soon(){ if (tm) return; tm = setTimeout(run, Math.max(90, Math.min(1200, 260 + lastMs * 12) - (Date.now() - last))); }
  function now(){ if (tm) clearTimeout(tm); run(); }

  /* ══════════════ ③ 화면이 바뀌면 열린 창 닫기 ══════════════ */
  var OV = '.hub-modal-ov.show, .bga-ov.show, .cover-modal-ov.show, .wd-ov.show, .lm-ov.show, .si-ed-ov.show, .ks-ov.show, #capOv.show';
  function dirty(ov){
    return [].some.call(ov.querySelectorAll('textarea,input:not([type]),input[type=text],input[type=number],input[type=search],input[type=url]'), function(i){ return i.offsetParent && i.__nnTyped && i.value !== i.defaultValue; });
  }
  document.addEventListener('input', function(e){ if (e.isTrusted && e.target) e.target.__nnTyped = 1; }, true);
  function closeAll(){
    var kept = 0;
    if (window.__nnSettingsIsOpen && window.__nnSettingsIsOpen()) try { window.__nnSettingsClose(); } catch(e) {}
    [].forEach.call(document.querySelectorAll(OV), function(ov){
      if (dirty(ov)){ kept++; return; }
      try { ov.click(); } catch(e) {}                         /* 창 바깥을 누른 것과 같다 — 창마다 제 정리(타이머 등)를 하고 닫는다 */
      if (ov.isConnected && ov.classList.contains('show')) try { ov.dispatchEvent(new KeyboardEvent('keydown', { key:'Escape', bubbles:false, cancelable:true })); } catch(e) {}
    });
    if (kept && window.__nnToast) window.__nnToast('적던 내용이 있어 창을 그대로 두었어요');
  }

  function here(){ var a = document.querySelector('.page.active'), t = document.querySelector('#knTabs .kn-tab.on'); return a ? a.id + (a.id === 'page-notes' && t ? '/' + t.getAttribute('data-k') : '') : ''; }
  var was = '';
  function hook(){
    var f = window.switchPage; if (typeof f !== 'function' || f.__readWrapped) return;
    var w = function(){
      var open = document.querySelector(OV) || (window.__nnSettingsIsOpen && window.__nnSettingsIsOpen()), r = f.apply(this, arguments), h = here();
      if (h !== was){ was = h; if (open) closeAll(); now(); }
      return r;
    };
    Object.keys(f).forEach(function(k){ w[k] = f[k]; }); w.__readWrapped = true; window.switchPage = w;
  }

  /* 소개 글의 둘째 줄부터를 한 덩이로 — 줄인 머리글에서는 첫 문장만 보인다 */
  function firstLine(){
    [].forEach.call(document.querySelectorAll('.nn-ph-desc'), function(d){
      var br = d.querySelector('br'); if (!br || br.parentNode !== d) return;
      var s = document.createElement('span'); s.className = 'nn-ph-more'; d.insertBefore(s, br);
      while (s.nextSibling) s.appendChild(s.nextSibling);
    });
  }

  var url0 = '';
  function boot(){
    firstLine(); hook(); was = here(); now();
    new MutationObserver(function(L){
      if (!wall.light) return;
      for (var i = 0; i < L.length; i++){
        var t = L[i].target;
        if (L[i].type === 'attributes'){ var o = orig.get(t); if (o) o.old = 1; if (t.hasAttribute('data-nn-rf')) stale.add(t); [].forEach.call(t.querySelectorAll ? t.querySelectorAll('[data-nn-rd]') : [], function(x){ var q = orig.get(x); if (q) q.old = 1; }); }
      }
      soon();
    }).observe(document.body, { subtree:true, childList:true, attributes:true, attributeFilter:['class'] });
    new MutationObserver(function(){ var u = bgUrl(); if (u !== url0){ url0 = u; wall.wait = 0; soon(); } }).observe(root, { attributes:true, attributeFilter:['style', 'class'] });
    addEventListener('resize', soon, { passive:true });
    var sc = 0;                                              /* 내리는 동안에는 재지 않고, 멈추면 한 번 */
    addEventListener('scroll', function(){ if (!wall.light || wall.even) return; clearTimeout(sc); sc = setTimeout(soon, 160); }, { passive:true });
    document.addEventListener('nn-bgtone', soon);
    addEventListener('storage', function(e){ if (!e.key || e.key === 'nn_bg_tone_v1' || e.key === 'nn_panel_opacity_v1') soon(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  window.__nnRead = { now:now, info:function(){ return { light:wall.light, even:wall.even, marked:document.querySelectorAll('[data-nn-rd]').length, filled:document.querySelectorAll('[data-nn-rf]').length, ms:Math.round(lastMs * 10) / 10, looked:lastN }; } };
})();
