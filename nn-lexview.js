/* ══════════════════════════════════════════════════════════
   NEWNORMAL · nn-lexview.js — 단어장(LEXICON) 보이는 모양 (2026-12-19)

   왜 만들었나
   - 노션 단어를 옮긴 뒤 세 칸(경제·일반·영어)이 모두 50개를 넘어 '1–50' 묶음
     (.lex-chunk-body, nn-style.css 의 148px 2칸 격자)이 생겼다. 목록 보기의 '한 칸'
     규칙(nn-srs.js)은 .note-group-body 에만 걸려 있어서 묶음 안은 좁은 2칸으로 쪼개지고,
     그 칸에 단어·발음·뜻·글 N 이 한 줄로 몰려 단어는 세로로 부서지고 뜻은 1~2글자만 보였다.
   - 카드 보기는 긴 단어가 오른쪽 위 ○(외움) 단추와 겹쳤다.

   하는 일 (보이는 모양만 — 저장된 단어·뜻, 저장·동기화 코드는 손대지 않는다)
   ① 카드 보기: 맨 위 단어 / 가운데 뜻 2줄 / 맨 아래 발음 · today · 글 N · 외움 단추
   ② 목록 보기: 한 줄에 단어 하나 — 단어 | 발음 | 뜻 2줄 | 글 N (묶음 안도 한 칸)
   ③ 단어 칸 "arr(Annual Recurring Revenue)" → 큰 글씨 ARR + 아래 작은 회색 원어.
      소문자 약어는 괄호 원어의 머리글자와 맞거나(arr·irr·ytd) 원어가 한글일 때만 대문자로.
      화면용 칸(.lx-tv)을 따로 두고, 단어를 누르면 원래 편집 칸(.lex-term)이 나와 그대로 고친다.

   ④ v2 (2026-12-20) 휴대폰(900px 이하)에서 칸 안 스크롤을 없앤다 — 칸이 내용만큼 길어지고 페이지 하나로 내려간다
      (예전엔 칸마다 약 236px 안에서 따로 스크롤되고, 셋째 칸은 목록 높이 500px 밖으로 밀려 잘려 안 보였다).

   html 에 nn-lxv 가 붙어야 새 모양이 켜진다 — 이 파일이 안 돌면 예전 모양 그대로.
   ES5 · 전역은 window.__nnLexView 하나.
   ══════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if (window.__nnLexView) return;

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }

  /* ── 단어 나누기: 본말 + 괄호 원어 ── */
  function initials(s){
    return s.split(/[\s\-\/]+/).filter(function(w){ return !!w; }).map(function(w){ return w.charAt(0).toLowerCase(); }).join('');
  }
  function isSub(a, b){ var j = 0; for (var i = 0; i < b.length && j < a.length; i++) if (b.charAt(i) === a.charAt(j)) j++; return j === a.length; }
  /* en: 영어 단어 칸이면 true — "sling(과:slung)" 처럼 한글 괄호가 뜻 메모인 경우가 있어 대문자로 바꾸지 않는다 */
  function split(t, en){
    t = String(t || '').replace(/\s+/g, ' ').trim();
    var m = /^(.+?)\s*[\(（]\s*([^()（）]+?)\s*[\)）]\s*$/.exec(t), main = t, orig = '';
    if (m && m[1].length){ main = m[1]; orig = m[2]; }
    if (/^[a-z]{2,5}$/.test(main) && orig && (isSub(main, initials(orig)) || (!en && /[가-힣]/.test(orig)))) main = main.toUpperCase();
    return { main: main, orig: orig };
  }
  /* 카드가 영어 단어 칸(grp_lexicon_english)에 있는지 — 기록에서 찾는다 */
  var grpOf = null;
  function isEnglish(c){
    if (!grpOf){
      grpOf = {};
      try { var a = (window.KnowledgeNotes && window.KnowledgeNotes.data && window.KnowledgeNotes.data.lexicon) || [];
        for (var i = 0; i < a.length; i++) if (a[i] && a[i].id) grpOf[a[i].id] = a[i].groupId || ''; } catch(e) {}
    }
    var id = String(c.id || '').replace(/^item-/, '');
    return grpOf[id] === 'grp_lexicon_english';
  }

  /* ── 카드 하나 꾸미기 ── */
  function deco(c){
    if (!c || !c.classList || !c.classList.contains('lex-card')) return;
    var term = null, tv = null;
    for (var x = c.firstElementChild; x; x = x.nextElementSibling){
      if (x.classList.contains('lex-term')) term = x;
      else if (x.classList.contains('lx-tv')) tv = x;
    }
    if (!term) return;
    var raw = (term.textContent || '').trim();
    if (!raw){ if (tv) tv.remove(); c.classList.remove('lx-tvc'); return; }
    var en = isEnglish(c), key = raw + (en ? '\u0001' : '');
    if (tv && tv.getAttribute('data-src') === key) { c.classList.add('lx-tvc'); tipDef(c); return; }
    var p = split(raw, en);
    if (!tv){
      tv = document.createElement('div'); tv.className = 'lx-tv';
      tv.setAttribute('contenteditable', 'false'); tv.setAttribute('role', 'button'); tv.tabIndex = -1;
      c.insertBefore(tv, term);
    }
    c.classList.add('lx-tvc');
    tv.setAttribute('data-src', key);
    tv.title = '눌러서 단어 고치기';
    tv.innerHTML = '<span class="lx-tv-m' + (p.main.length > 11 ? ' lx-tv-long' : '') + '">' + esc(p.main) + '</span>'
      + (p.orig ? '<span class="lx-tv-o">' + esc(p.orig) + '</span>' : '');
    tipDef(c);
  }
  /* 뜻이 2줄에서 잘리면 마우스를 올렸을 때 전체 뜻이 보이게 */
  function tipDef(c){
    var d = c.querySelector('.lex-def'); if (!d || document.activeElement === d) return;
    var t = (d.textContent || '').trim();
    if (d.getAttribute('title') !== t) d.setAttribute('title', t);
  }
  function decorate(root){
    grpOf = null;   /* 칸을 옮겼을 수 있으니 매번 새로 */
    root = root || document.getElementById('lexicon-sidebar-list');
    if (!root) return;
    var cards = root.classList && root.classList.contains('lex-card') ? [root] : root.querySelectorAll('.lex-card');
    for (var i = 0; i < cards.length; i++) deco(cards[i]);
  }

  /* ── 단어 고치기: 화면용 칸을 누르면 원래 칸이 나와 포커스 ── */
  function onClick(e){
    var tv = e.target && e.target.closest ? e.target.closest('.lex-card > .lx-tv') : null;
    if (!tv) return;
    var c = tv.parentNode, term = c && c.querySelector('.lex-term');
    if (!term) return;
    e.preventDefault(); e.stopPropagation();
    c.classList.add('lx-tedit');
    term.focus();
    try {
      var r = document.createRange(); r.selectNodeContents(term); r.collapse(false);
      var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
    } catch(err) {}
  }
  function onFocusIn(e){
    var t = e.target; if (!t || !t.classList || !t.classList.contains('lex-term')) return;
    var c = t.closest ? t.closest('.lex-card') : null; if (c) c.classList.add('lx-tedit');
  }
  function onFocusOut(e){
    var t = e.target; if (!t || !t.classList) return;
    if (t.classList.contains('lex-term')){
      var c = t.closest ? t.closest('.lex-card') : null;
      if (c){ c.classList.remove('lx-tedit'); deco(c); }
    } else if (t.classList.contains('lex-def')){
      var c2 = t.closest ? t.closest('.lex-card') : null; if (c2) setTimeout(function(){ tipDef(c2); }, 0);
    }
  }

  /* ── 새로 그려질 때마다 (renderSidebar 감싸기 + 목록 변화 감시) ── */
  function copyProps(from, to){ try { Object.keys(from).forEach(function(p){ if (!(p in to)) to[p] = from[p]; }); } catch(e) {} }
  function hook(){
    var k = window.KnowledgeNotes; if (!k || typeof k.renderSidebar !== 'function') return false;
    if (!k.renderSidebar.__lxv){
      var o = k.renderSidebar;
      var w = function(type){ var r = o.apply(this, arguments); if (type === 'lexicon'){ try { decorate(); } catch(e) {} } return r; };
      copyProps(o, w); w.__lxv = true; k.renderSidebar = w;
    }
    return true;
  }
  var mo = null, moT = 0;
  function watch(){
    var list = document.getElementById('lexicon-sidebar-list');
    if (!list || mo || !window.MutationObserver) return !!mo;
    mo = new MutationObserver(function(){
      clearTimeout(moT);
      moT = setTimeout(function(){ try { decorate(); } catch(e) {} }, 40);
    });
    mo.observe(list, { childList: true, subtree: true });
    return true;
  }

  /* ── CSS — 아이디 + html.nn-lxv 로 nn-srs · nn-say · nn-wordlink 의 !important 보다 세게 ── */
  var L = 'html.nn-lxv #lexicon-sidebar-list';
  var CARD = L + ':not(.lx-list) .lex-card';
  var ROW = L + '.lx-list .lex-card';
  var CSS = [
  /* 공통 — 화면용 단어 칸 */
  L + ' .lex-card > .lx-tv{min-width:0;cursor:text;outline:none}',
  L + ' .lx-tv-m{display:block;font:800 15px/1.25 \'Pretendard\',sans-serif;color:#1a1a1a;letter-spacing:-.01em;overflow-wrap:break-word;word-break:keep-all}',
  L + ' .lx-tv-m.lx-tv-long{font-size:13.5px}',
  L + ' .lx-tv-o{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin-top:2px;font:500 11px/1.35 \'Pretendard\',sans-serif;color:#8d8880;letter-spacing:0}',
  L + ' .lex-card.mem-known .lx-tv-m{color:#4a8a63}',
  /* 화면용 칸이 붙은 카드(lx-tvc)만 원래 칸을 숨긴다 — 고치는 중(lx-tedit)이면 원래 칸 */
  L + ' .lex-card.lx-tvc:not(.lx-tedit) > .lex-term{display:none!important}',
  L + ' .lex-card.lx-tedit > .lx-tv,' + L + ' .lex-card:not(.lx-tvc) > .lx-tv{display:none!important}',

  /* ① 카드 보기 */
  CARD + '{display:grid!important;grid-template-columns:22px minmax(0,1fr) auto auto;grid-template-areas:"t t t y" "x x x x" "d d d d" "s . u m";',
  '  grid-template-rows:auto auto 1fr auto;column-gap:6px;row-gap:0;align-items:start;padding:12px 12px 10px!important;min-height:118px!important;min-width:0;box-sizing:border-box}',
  CARD + ' > .lx-tv,' + CARD + ' > .lex-term{grid-area:t;margin:0 0 7px!important;min-width:0;max-width:none!important}',
  CARD + ' > .lx-dup{grid-area:x;margin:0 0 7px!important}',
  CARD + ' > .lex-def{grid-area:d;min-width:0;margin:0 0 8px!important;font-size:12.5px;line-height:1.5;color:#4a4740;',
  '  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
  CARD + ' > .lex-def:focus,' + CARD + ' > .lex-def:empty{display:block;-webkit-line-clamp:unset;overflow:visible}',
  CARD + ' > .lx-say{grid-area:s;margin:0!important;align-self:center}',
  CARD + ' > .lx-today{grid-area:y;justify-self:end;align-self:start;margin:1px 0 0 4px!important}',
  CARD + ' > .lx-use{grid-area:u;align-self:center;margin:0!important;white-space:nowrap}',
  CARD + ' > .lex-actions{grid-area:m;position:static!important;align-self:center;transform:none!important}',
  /* ✕(지우기)는 예전처럼 오른쪽 위 모서리 — 마우스를 올렸을 때만 보인다. 아래 줄에는 ○ 하나만 */
  CARD + ' > .lex-actions > .lex-del{position:absolute!important;top:6px;right:6px;background:rgba(255,255,255,.92)}',
  CARD + '.lx-tedit > .lex-actions > .lex-del{display:none}',

  /* ② 목록 보기 — 묶음 안도 한 칸, 펼쳐보기에서는 넓은 칸 여러 줄 */
  L + '.lx-list .lex-chunk-body{grid-template-columns:minmax(0,1fr)!important;gap:0!important;margin-top:6px;',
  '  background:#fff;border:1px solid rgba(0,0,0,.08);border-radius:10px;overflow:hidden}',
  'html.nn-lxv #lexicon-editor-layout:not(.editing) #lexicon-sidebar-list.lx-xpd.lx-list > .note-group.lx-xp-on .lex-chunk-body{grid-template-columns:repeat(auto-fill,minmax(330px,1fr))!important}',
  ROW + '{display:grid!important;grid-template-columns:minmax(0,8.6em) 34px minmax(0,1fr) auto auto;grid-template-columns:minmax(0,min(8.6em,34%)) 30px minmax(0,1fr) auto auto;grid-template-areas:"t s d y u" "x x x x x";',
  '  gap:0!important;align-items:center;padding:8px 26px 8px 12px!important;min-height:0!important;min-width:0;max-width:100%;box-sizing:border-box;',
  '  border-radius:8px!important;transform:none!important}',
  L + '.lx-list .lex-chunk-body > .lex-card{border:0!important;border-bottom:1px solid rgba(0,0,0,.06)!important;border-radius:0!important;box-shadow:none!important;background:#fff}',
  L + '.lx-list .lex-chunk-body > .lex-card:last-child{border-bottom:0!important}',
  L + '.lx-list .lex-chunk-body > .lex-card:nth-child(even){background:#fafaf8}',
  L + '.lx-list .lex-chunk-body > .lex-card:hover{background:#f6f1e6}',
  L + '.lx-list .lex-chunk-body > .lex-card.mem-known{background:linear-gradient(180deg,#f4fbf6,#eef8f1)}',
  L + '.lx-list .lex-chunk-body > .lex-card.mem-hard{background:linear-gradient(180deg,#fef8ee,#fdf2e0)}',
  ROW + ' > .lx-tv,' + ROW + ' > .lex-term{grid-area:t;min-width:0;max-width:none!important;margin:0!important}',
  ROW + ' > .lx-tv .lx-tv-m{font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;overflow-wrap:normal}',
  ROW + ' > .lx-tv .lx-tv-o{-webkit-line-clamp:1;font-size:10.5px;margin-top:1px}',
  ROW + ' > .lx-say{grid-area:s;justify-self:center;margin:0!important}',
  ROW + ' > .lex-def{grid-area:d;min-width:0;margin:0 0 0 2px!important;white-space:normal!important;font-size:12.5px!important;line-height:1.45;color:#4a4740;',
  '  display:-webkit-box!important;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;text-overflow:clip}',
  ROW + ' > .lex-def:focus{display:block!important;-webkit-line-clamp:unset;overflow:visible;flex:none!important}',
  ROW + ' > .lx-today{grid-area:y;margin:0 0 0 6px!important}',
  ROW + ' > .lx-use{grid-area:u;margin:0 0 0 6px!important;padding:2px 6px 2px 5px!important;gap:3px;font-size:10px;white-space:nowrap}',
  ROW + ' > .lx-dup{grid-area:x;margin:6px 0 0!important}',
  ROW + ':has(> .lex-def:focus){flex-wrap:nowrap}',
  /* ③ v2 (2026-12-20) 휴대폰 — 칸 안 스크롤을 없애고 페이지 하나로 쭉 내려가게.
     900px 이하에서는 nn-style.css 의 칸 높이(340px ~ 70vh)와 목록 높이(.editor-sidebar-list 최대 500px) ·
     바깥 칸 overflow:hidden 이 함께 걸려, 칸마다 약 236px 안에서 따로 스크롤되고 셋째 칸(영어 단어)은
     500px 밖으로 밀려 아예 잘려 보이지 않았다(시험 실측). 넓은 화면은 nn-srs.js(V-4)가 이미 풀어 둔 것과 같은 방법.
     칸이 길어지면 '1–50' 묶음 접기 · 칸 접기로 줄인다. */
  '@media (max-width:900px){',
  'html.nn-lxv #lexicon-editor-layout:not(.editing) .editor-sidebar{height:auto!important;max-height:none!important;overflow:visible!important}',
  'html.nn-lxv #lexicon-editor-layout:not(.editing) #lexicon-sidebar-list{height:auto!important;max-height:none!important;overflow:visible!important}',
  'html.nn-lxv #lexicon-editor-layout:not(.editing) #lexicon-sidebar-list > .note-group{height:auto!important;min-height:0!important;max-height:none!important}',
  'html.nn-lxv #lexicon-editor-layout:not(.editing) #lexicon-sidebar-list > .note-group > .note-group-body{height:auto!important;max-height:none!important;overflow:visible!important;flex:none!important}',
  '}',
  /* 거르기(찾기)로 숨긴 카드는 위 display:grid 보다 세게 — 맨 끝에 둔다 */
  L + ' .lex-card.lx-hide.lx-hide{display:none!important}'
  ].join('\n');

  function injectCss(){
    if (document.getElementById('nnLexViewCss')) return;
    var st = document.createElement('style'); st.id = 'nnLexViewCss'; st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  function boot(){
    injectCss();
    document.documentElement.classList.add('nn-lxv');
    document.addEventListener('click', onClick, true);
    document.addEventListener('focusin', onFocusIn, true);
    document.addEventListener('focusout', onFocusOut, true);
    window.addEventListener('nn:vault-reloaded', function(){ setTimeout(function(){ try { decorate(); } catch(e) {} }, 0); });
    (function wait(n){
      var ok = hook(); watch();
      if (ok){ try { decorate(); } catch(e) {} if (mo) return; }
      if (n < 60) setTimeout(function(){ wait(n + 1); }, 250);
    })(0);
  }

  window.__nnLexView = { split: split, decorate: decorate };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
