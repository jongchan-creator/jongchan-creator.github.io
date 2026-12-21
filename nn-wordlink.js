/* ══════════════════════════════════════════════════════════════════════
   NEWNORMAL — 글 속 '내 단어' 잇기 (nn-wordlink.js · 2026-12-01)

   왜
     단어는 외울 때보다 내 글에서 다시 만날 때 남는다. 지금까지는 사전(LEXICON)과 일기 · 노트가 따로 놀았다.
     (회장님이 고른 제안 · PROJECT §11-D)

   ① 글 속 밑줄 — 일기 · 경제 · 종목 · 책 · 미디어 노트 본문에서 내 사전에 있는 말에 옅은 점선 밑줄.
      · 글을 바꾸지 않는다: CSS Custom Highlight API(::highlight)로 '보이기만' 한다 — 저장되는 본문(innerHTML)에는
        span 하나 끼어들지 않는다. 이 API 가 없는 브라우저에서는 밑줄만 빠지고 나머지(②)는 그대로.
      · 쓰는 동안에는 끈다: 그 본문에서 글자를 치기 시작하면 밑줄을 걷고, 본문 밖으로 나가면(blur) 다시 그린다.
      · 마우스를 올리면(0.22초) 또는 누르면(휴대폰은 탭) 그 단어의 뜻 한 장 — 단어 · 그룹 · 뜻 · [단어 카드 보기 ›].
      · 무엇을 잇나: 뜻이 적힌 단어만. 한글은 2글자 이상, 영어는 2글자 이상이고 앞뒤가 영문자가 아닐 때만(per ≠ performance).
        모두 대문자인 약어(PER · ETF)는 대소문자까지 같을 때만. 'PER(주가수익비율)'처럼 괄호가 있으면 'PER' · '주가수익비율'로도.
        긴 말이 먼저(‘유동성 함정’이 ‘유동성’보다). 본문 하나에 400곳까지 · 링크(a) 안은 건너뜀.
   ② 단어 카드의 '글 n' — 그 말이 나온 글(일기 · 경제 · 종목 · 책 · 미디어 노트)의 수. 누르면 목록(종류 · 날짜 · 제목) →
      누르면 그 글이 열린다. 같은 규칙으로 센다(제목 + 본문). 글마다 내용이 바뀌었을 때만 다시 읽는다(기억 캐시).

   window.__nnWordLink = { refresh(), usage(noteId), terms() } · 로딩 순서: … → nn-srs.js → nn-wordlink.js → …
   ══════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if(window.__nnWordLink) return;

  var TYPES = ['daily', 'economics', 'stock', 'books', 'media'];
  var TYPE_LB = { daily:'일기', economics:'경제', stock:'종목', books:'책', media:'미디어' };
  var MAX_HL = 400;
  var HAS_HL = !!(window.CSS && CSS.highlights && typeof window.Highlight === 'function');

  function KN(){ return window.KnowledgeNotes; }
  function esc(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function plain(html){
    return String(html || '').replace(/<(br|\/p|\/div|\/li|\/h\d|\/td|\/blockquote)[^>]*>/gi, '\n').replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  }
  function reEsc(s){ return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  /* ══════════ 단어 목록 → 찾는 식 ══════════ */
  var T = { sig:'', ci:null, cs:null, map:{}, list:[] };
  function groupName(id){
    var k = KN(), gs = (k && k.groups && k.groups.lexicon) || [], g = null, guard = 0;
    while(id && guard++ < 10){
      g = null; for(var i = 0; i < gs.length; i++) if(gs[i].id === id){ g = gs[i]; break; }
      if(!g || !g.parentId) break; id = g.parentId;
    }
    return g ? String(g.name || '').replace(/\s*[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}️]+\s*$/u, '').trim() : '';
  }
  function okForm(t){
    var s = t.replace(/\s+/g, '');
    if(/^[가-힣]+$/.test(s)) return s.length >= 2;
    if(/^[A-Za-z][A-Za-z\-.&']*$/.test(s)) return s.length >= 2;
    return s.length >= 2;
  }
  function build(){
    var k = KN(), a = (k && k.data && k.data.lexicon) || [];
    var sig = a.length + '|' + a.map(function(n){ return (n && n.id) + ':' + (n && n.title) + ':' + ((n && n.content) ? 1 : 0); }).join('|');
    if(sig === T.sig) return T;
    var ci = [], cs = [], map = {}, list = [];
    a.forEach(function(n){
      if(!n || !n.id) return;
      var t = String(n.title || '').trim();
      if(!t || t === '새로운 용어 혹은 단어 기입') return;
      if(!plain(n.content).trim()) return;            /* 뜻이 적힌 단어만 */
      var forms = [t], m = /^(.+?)\s*[(（](.+?)[)）]\s*$/.exec(t);
      if(m){ forms.push(m[1].trim()); forms.push(m[2].trim()); }
      forms.forEach(function(f){
        if(!f || !okForm(f)) return;
        var acr = /^[A-Z][A-Z0-9&]{1,9}$/.test(f);      /* 약어는 대소문자까지 */
        var key = acr ? f : f.toLowerCase().replace(/\s+/g, ' ');
        if(map[key]) return;
        map[key] = n; list.push(f);
        var body = reEsc(f).replace(/\s+/g, '\\s*');
        var latin = /^[A-Za-z]/.test(f), pat = latin ? '(?<![A-Za-z])' + body + '(?![A-Za-z])' : body;
        (acr ? cs : ci).push({ len: f.length, pat: pat });
      });
    });
    function mk(arr, flags){
      if(!arr.length) return null;
      arr.sort(function(x, y){ return y.len - x.len; });
      try { return new RegExp(arr.map(function(x){ return x.pat; }).join('|'), flags); } catch(e) { return null; }
    }
    T = { sig: sig, ci: mk(ci, 'gi'), cs: mk(cs, 'g'), map: map, list: list };
    usageCache = {}; usage = null;
    return T;
  }
  function noteOf(txt){
    var t = String(txt || '').trim(), m = T.map[t] || T.map[t.toLowerCase().replace(/\s+/g, ' ')];
    if(m) return m;
    /* '양적 완화' ↔ '양적완화' 처럼 띄어쓰기만 다른 경우 */
    var squash = t.toLowerCase().replace(/\s+/g, '');
    for(var key in T.map){ if(T.map.hasOwnProperty(key) && key.toLowerCase().replace(/\s+/g, '') === squash) return T.map[key]; }
    return null;
  }
  /* 글 하나에서 맞는 곳들 [{i, len, text}] — 두 식(대소문자 무시 · 약어)을 합치고 겹치면 앞 · 긴 것 */
  function matches(text, cap){
    var out = [];
    [T.ci, T.cs].forEach(function(re){
      if(!re) return;
      re.lastIndex = 0; var m, guard = 0;
      while((m = re.exec(text)) && guard++ < 5000){
        if(!m[0]){ re.lastIndex++; continue; }
        out.push({ i: m.index, len: m[0].length, text: m[0] });
      }
    });
    if(out.length < 2) return out.slice(0, cap || 1e9);
    out.sort(function(a, b){ return a.i - b.i || b.len - a.len; });
    var res = [], end = -1;
    out.forEach(function(x){ if(x.i >= end){ res.push(x); end = x.i + x.len; } });
    return cap ? res.slice(0, cap) : res;
  }

  /* ══════════ ① 글 속 밑줄 ══════════ */
  var HL = null, REG = new Map();          /* 본문 → [{r: Range, n: 단어 노트}] */
  if(HAS_HL){ try { HL = new Highlight(); CSS.highlights.set('nn-myword', HL); } catch(e) { HL = null; } }
  function clearEd(ed){
    var rs = REG.get(ed); if(!rs) return;
    if(HL) rs.forEach(function(x){ try { HL.delete(x.r); } catch(e) {} });
    REG.delete(ed);
    ed.classList.remove('nn-wl-on');
  }
  function paintEd(ed){
    if(!ed || !ed.isConnected) return;
    clearEd(ed);
    build();
    if(!T.ci && !T.cs) return;
    var rs = [], n = 0;
    var tw = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT, { acceptNode: function(node){
      var p = node.parentNode;
      if(!node.data || !node.data.trim()) return NodeFilter.FILTER_REJECT;
      if(p && p.closest && p.closest('a, code, pre, .nn-props, script, style')) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }});
    var node;
    while((node = tw.nextNode()) && n < MAX_HL){
      var ms = matches(node.data, MAX_HL - n);
      for(var i = 0; i < ms.length; i++){
        var note = noteOf(ms[i].text); if(!note) continue;
        var r = document.createRange();
        try { r.setStart(node, ms[i].i); r.setEnd(node, ms[i].i + ms[i].len); } catch(e) { continue; }
        rs.push({ r: r, n: note }); n++;
        if(HL) try { HL.add(r); } catch(e) {}
      }
    }
    if(rs.length){ REG.set(ed, rs); ed.classList.add('nn-wl-on'); }
  }
  function editors(){
    return Array.prototype.filter.call(document.querySelectorAll('.note-editable-body'), function(ed){
      var main = ed.closest('[id$="-editor-main"]'), id = main ? main.id.replace(/-editor-main$/, '') : '';
      return TYPES.indexOf(id) >= 0 && ed.getClientRects().length;
    });
  }
  var paintTmr = 0;
  function refresh(delay){
    clearTimeout(paintTmr);
    paintTmr = setTimeout(function(){
      editors().forEach(function(ed){ if(!ed.__wlTyping) paintEd(ed); });
      /* 사라진 본문의 Range 정리 */
      REG.forEach(function(v, ed){ if(!ed.isConnected) clearEd(ed); });
    }, delay == null ? 160 : delay);
  }
  /* 쓰는 동안 끄고, 나가면 다시 */
  document.addEventListener('input', function(e){
    var ed = e.target && e.target.closest ? e.target.closest('.note-editable-body') : null;
    if(!ed) return;
    if(!ed.__wlTyping){ ed.__wlTyping = true; clearEd(ed); hideTip(true); }
  }, true);
  document.addEventListener('focusout', function(e){
    var ed = e.target && e.target.closest ? e.target.closest('.note-editable-body') : null;
    if(!ed) return;
    setTimeout(function(){ if(document.activeElement && ed.contains(document.activeElement)) return; ed.__wlTyping = false; paintEd(ed); }, 250);
  }, true);

  /* ── 뜻 한 장 ── */
  var tip = null, tipFor = null, showTmr = 0, hideTmr = 0, pinned = false;
  function ensureTip(){
    if(tip && tip.isConnected) return tip;
    tip = document.createElement('div'); tip.id = 'nnWordTip'; tip.setAttribute('role', 'tooltip');
    document.body.appendChild(tip);
    tip.addEventListener('mouseenter', function(){ clearTimeout(hideTmr); });
    tip.addEventListener('mouseleave', function(){ if(!pinned) hideTip(); });
    tip.addEventListener('click', function(e){
      var b = e.target.closest ? e.target.closest('[data-wl-go]') : null;
      if(b){ e.preventDefault(); var id = b.getAttribute('data-wl-go'); hideTip(true); goCard(id); }
    });
    return tip;
  }
  function showTip(x, rect, pin){
    var n = x.n, t = ensureTip();
    var def = plain(n.content).replace(/\s+/g, ' ').trim();
    var g = groupName(n.groupId);
    t.innerHTML = '<div class="wt-h"><b>' + esc(n.title) + '</b>' + (g ? '<span>' + esc(g) + '</span>' : '') + '</div>'
      + '<div class="wt-d">' + esc(def) + '</div>'
      + '<button type="button" class="wt-go" data-wl-go="' + esc(n.id) + '">단어 카드 보기 ›</button>';
    t.classList.add('show'); tipFor = x; pinned = !!pin;
    var vw = window.innerWidth, vh = window.innerHeight, w = Math.min(320, vw - 24);
    t.style.width = w + 'px';
    var left = Math.max(12, Math.min(vw - w - 12, rect.left + rect.width / 2 - w / 2));
    t.style.left = left + 'px';
    var h = t.offsetHeight, top = rect.bottom + 8;
    if(top + h > vh - 8) top = Math.max(8, rect.top - h - 8);
    t.style.top = top + 'px';
  }
  function hideTip(now){
    clearTimeout(showTmr);
    if(!tip) return;
    var go = function(){ if(tip){ tip.classList.remove('show'); } tipFor = null; pinned = false; };
    clearTimeout(hideTmr);
    if(now) go(); else hideTmr = setTimeout(go, 160);
  }
  function caretAt(x, y){
    if(document.caretPositionFromPoint){ var p = document.caretPositionFromPoint(x, y); return p ? { node: p.offsetNode, off: p.offset } : null; }
    if(document.caretRangeFromPoint){ var r = document.caretRangeFromPoint(x, y); return r ? { node: r.startContainer, off: r.startOffset } : null; }
    return null;
  }
  function hitAt(ed, x, y){
    var rs = REG.get(ed); if(!rs || !rs.length) return null;
    var c = caretAt(x, y);
    for(var i = 0; i < rs.length; i++){
      var r = rs[i].r;
      if(c){ try { if(!r.isPointInRange(c.node, c.off) && !(c.node === r.endContainer && c.off === r.endOffset)) continue; } catch(e) { continue; } }
      var rects = r.getClientRects();
      for(var j = 0; j < rects.length; j++){
        var q = rects[j];
        if(x >= q.left - 1 && x <= q.right + 1 && y >= q.top - 2 && y <= q.bottom + 2) return { x: rs[i], rect: q };
      }
    }
    return null;
  }
  var mmRaf = 0, mmEv = null;
  document.addEventListener('mousemove', function(e){
    if(!REG.size) return;
    mmEv = e;
    if(mmRaf) return;
    mmRaf = requestAnimationFrame(function(){
      mmRaf = 0; var ev = mmEv; if(!ev) return;
      if(tip && tip.contains(ev.target)) return;
      var ed = ev.target && ev.target.closest ? ev.target.closest('.note-editable-body.nn-wl-on') : null;
      if(!ed || ed.__wlTyping){ if(!pinned) hideTip(); return; }
      var h = hitAt(ed, ev.clientX, ev.clientY);
      if(!h){ if(!pinned) hideTip(); return; }
      clearTimeout(hideTmr);
      if(tipFor && tipFor.r === h.x.r && tip.classList.contains('show')) return;
      clearTimeout(showTmr);
      showTmr = setTimeout(function(){ showTip(h.x, h.rect, false); }, 220);
    });
  }, { passive: true });
  /* 누르면(휴대폰은 탭) 바로 — 글자를 고치려고 누른 것일 수도 있으니 커서는 그대로 두고 뜻만 띄운다 */
  document.addEventListener('click', function(e){
    if(tip && tip.contains(e.target)) return;
    var ed = e.target && e.target.closest ? e.target.closest('.note-editable-body.nn-wl-on') : null;
    if(!ed || ed.__wlTyping){ if(pinned) hideTip(true); return; }
    var h = hitAt(ed, e.clientX, e.clientY);
    if(h) showTip(h.x, h.rect, true); else if(pinned) hideTip(true);
  }, true);
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && tip && tip.classList.contains('show')) hideTip(true); });
  window.addEventListener('scroll', function(){ if(tip && tip.classList.contains('show')) hideTip(true); }, { passive: true, capture: true });

  /* 단어 카드로 — LEXICON 으로 가서 그 카드를 보이게(걸러져 있거나 다른 칸을 펼쳐 둔 상태면 풀고) · 반짝 */
  function goCard(id){
    try { if(typeof window.switchPage === 'function') window.switchPage('lexicon'); } catch(e) {}
    var tries = 0;
    (function find(){
      var c = document.getElementById('item-' + id);
      if(!c){ if(++tries < 20) setTimeout(find, 120); return; }
      var S = window.__nnSrs;
      try { if(S && S.xpId && S.xpId() && !c.getClientRects().length) S.xp('', false); } catch(e) {}
      try { if(S && S.findValue && S.findValue() && c.classList.contains('lx-hide')) S.find(''); } catch(e) {}
      c = document.getElementById('item-' + id) || c;
      try { if(S && S.reveal) S.reveal(c); } catch(e) {}
      setTimeout(function(){
        try { c.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch(e) { c.scrollIntoView(); }
        c.classList.add('lk-flash'); setTimeout(function(){ c.classList.remove('lk-flash'); }, 2200);
      }, 260);
    })();
  }

  /* ══════════ ② 단어 카드의 '글 n' ══════════ */
  var usageCache = {}, usage = null, usageSig = '';
  function noteText(n){ return String(n.title || '') + '\n' + plain(n.content); }
  function computeUsage(){
    build();
    var k = KN(); if(!k || !k.data) return {};
    var sig = T.sig + '#';
    TYPES.forEach(function(t){ (k.data[t] || []).forEach(function(n){ if(n && n.id) sig += n.id + ':' + String(n.content || '').length + ':' + String(n.title || '').length + ','; }); });
    if(usage && sig === usageSig) return usage;
    var u = {};
    TYPES.forEach(function(t){
      (k.data[t] || []).forEach(function(n){
        if(!n || !n.id) return;
        var key = t + ':' + n.id, s = String(n.content || '').length + ':' + String(n.title || '').length, hit = usageCache[key];
        if(!hit || hit.s !== s){
          var seen = {};
          matches(noteText(n)).forEach(function(m){ var w = noteOf(m.text); if(w) seen[w.id] = 1; });
          hit = usageCache[key] = { s: s, ids: Object.keys(seen) };
        }
        hit.ids.forEach(function(id){ (u[id] || (u[id] = [])).push({ type: t, id: n.id, n: n }); });
      });
    });
    usage = u; usageSig = sig;
    return u;
  }
  function decorateCards(){
    var L = document.getElementById('lexicon-sidebar-list'); if(!L) return;
    /* 2026-12-21 v2 — 카드가 아직 없으면(단어 칸을 연 적 없음 · nn-core 가 숨은 목록은 나중에 그림) 글 전체 훑기를 건너뛴다 (§0-BL) */
    if(!L.querySelector('.lex-card')) return;
    var u = computeUsage();
    L.querySelectorAll('.lex-card').forEach(function(c){
      if(c.closest('.lx-xp-ghost')) return;
      var id = String(c.id || '').replace(/^item-/, ''), list = u[id] || [], b = null;
      for(var x = c.lastElementChild; x; x = x.previousElementSibling){ if(x.classList.contains('lx-use')){ b = x; break; } }
      if(!list.length){ if(b) b.remove(); return; }
      if(!b){
        b = document.createElement('button'); b.type = 'button'; b.className = 'lx-use';
        b.setAttribute('contenteditable', 'false');
        c.appendChild(b);
      }
      var by = {}; list.forEach(function(x){ by[x.type] = (by[x.type] || 0) + 1; });
      var tt = '이 말이 나온 글 ' + list.length + ' — ' + Object.keys(by).map(function(t){ return TYPE_LB[t] + ' ' + by[t]; }).join(' · ');
      var h = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5h5.5L12 5v8.5H4z M9.5 2.5V5H12 M6 8h4 M6 10.5h4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"/></svg>글 ' + list.length;
      if(b.__h !== h){ b.innerHTML = h; b.__h = h; }
      b.title = tt; b.setAttribute('aria-label', tt);
      b.setAttribute('data-id', id);
    });
  }
  /* 목록 한 장 */
  var pop = null;
  function closePop(){ if(pop){ pop.remove(); pop = null; } }
  function openPop(btn){
    var id = btn.getAttribute('data-id'), list = (computeUsage()[id] || []).slice();
    closePop();
    if(!list.length) return;
    var k = KN(), w = null; (k.data.lexicon || []).forEach(function(n){ if(n && n.id === id) w = n; });
    function when(n){
      var d = n.day || String(n.date || '').replace(/\./g, '-').slice(0, 10);
      var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d); return m ? (+m[2]) + '.' + (+m[3]) : '';
    }
    function title(n, t){
      var s = String(n.title || '').trim();
      if(t === 'daily'){ var m = s.match(/^\d{4}년\s*\d{1,2}월\s*\d{1,2}일\s*(.*)$/); s = (m ? m[1] : s).replace(/^[—–\-·:]+\s*/, '').trim(); if(!s){ s = plain(n.content).replace(/\s+/g, ' ').trim().slice(0, 40); } }
      return s || '제목 없는 글';
    }
    /* 최근 것 먼저 — 일기는 day(2026-11-28), 다른 노트는 date(2026.11.21 10:00)라 같은 꼴로 맞춰 견준다 */
    function key(n){ var m = /^(\d{4})[.\-\/](\d{1,2})[.\-\/](\d{1,2})/.exec(String(n.day || n.date || '')); return m ? m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2) : ''; }
    list.sort(function(a, b){ return key(b.n).localeCompare(key(a.n)); });
    pop = document.createElement('div'); pop.id = 'lxUsePop'; pop.setAttribute('role', 'dialog');
    pop.innerHTML = '<div class="up-h">‘' + esc(w ? w.title : '') + '’ 이(가) 나온 글 <b>' + list.length + '</b></div><div class="up-l">'
      + list.slice(0, 30).map(function(x, i){
          return '<button type="button" class="up-r" data-i="' + i + '"><span class="up-t up-' + x.type + '">' + TYPE_LB[x.type] + '</span>'
            + '<span class="up-n">' + esc(title(x.n, x.type)) + '</span><span class="up-d">' + esc(when(x.n)) + '</span></button>';
        }).join('') + '</div>' + (list.length > 30 ? '<div class="up-more">외 ' + (list.length - 30) + '편</div>' : '');
    document.body.appendChild(pop);
    var r = btn.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight, pw = Math.min(320, vw - 24);
    pop.style.width = pw + 'px';
    pop.style.left = Math.max(12, Math.min(vw - pw - 12, r.right - pw)) + 'px';
    var ph = pop.offsetHeight, top = r.bottom + 6; if(top + ph > vh - 8) top = Math.max(8, r.top - ph - 6);
    pop.style.top = top + 'px';
    pop.addEventListener('click', function(e){
      var b = e.target.closest ? e.target.closest('.up-r') : null; if(!b) return;
      var x = list[+b.getAttribute('data-i')]; closePop(); if(x) openNote(x.type, x.n);
    });
    requestAnimationFrame(function(){ if(pop) pop.classList.add('show'); });
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest ? e.target.closest('.lex-card .lx-use') : null;
    if(b){ e.preventDefault(); e.stopPropagation(); if(pop && pop.__for === b){ closePop(); return; } openPop(b); if(pop) pop.__for = b; return; }
    if(pop && !pop.contains(e.target)) closePop();
  }, true);
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && pop) closePop(); });
  window.addEventListener('scroll', function(e){ if(pop && !(e.target && e.target.nodeType === 1 && pop.contains(e.target))) closePop(); }, { passive: true, capture: true });

  function openNote(type, n){
    var sw = window.switchPage, k = KN(); if(typeof sw !== 'function' || !k) return;
    if(type === 'stock' && window.__nnStocks && window.__nnStocks.openNote){ window.__nnStocks.openNote(n.id); return; }
    if(type === 'daily' && n.day && window.__nnDaily && window.__nnDaily.open){
      sw('daily'); setTimeout(function(){ try { window.__nnDaily.open(n.day); } catch(e) {} }, 200); return;
    }
    sw(type);
    setTimeout(function(){ try { k.activeIds[type] = n.id; k.renderSidebar(type); k.renderEditor(type); } catch(e) {} }, 140);
  }

  /* ══════════ 스타일 ══════════ */
  var CSS_TXT = [
  /* 글 속 밑줄 — 흰 종이 위에서도 · 어두운 바탕에서도 보이는 금갈색 점선 */
  '::highlight(nn-myword){text-decoration-line:underline;text-decoration-style:dotted;text-decoration-color:rgba(176,128,44,.95);text-decoration-thickness:1.6px;text-underline-offset:3px}',
  '#nnWordTip{position:fixed;z-index:2147483000;left:0;top:0;box-sizing:border-box;padding:12px 14px 10px;border-radius:12px;pointer-events:auto;',
  '  background:linear-gradient(180deg,rgba(28,26,22,.98),rgba(18,17,15,.98));border:1px solid rgba(232,196,126,.38);box-shadow:0 18px 44px -14px rgba(0,0,0,.75);',
  '  font-family:\'Pretendard\',sans-serif;color:#f3efe6;opacity:0;transform:translateY(4px);visibility:hidden;transition:opacity .16s ease,transform .16s ease,visibility 0s linear .16s}',
  '#nnWordTip.show{opacity:1;transform:none;visibility:visible;transition:opacity .16s ease,transform .16s ease}',
  '#nnWordTip .wt-h{display:flex;align-items:baseline;gap:8px;margin-bottom:5px}',
  '#nnWordTip .wt-h b{font:800 14.5px/1.3 \'Pretendard\',sans-serif;color:#fff}',
  '#nnWordTip .wt-h span{font:600 10.5px/1 \'Pretendard\',sans-serif;color:#e8c47e;border:1px solid rgba(232,196,126,.45);border-radius:999px;padding:3px 7px}',
  '#nnWordTip .wt-d{font:400 12.5px/1.6 \'Pretendard\',sans-serif;color:rgba(243,239,230,.84);display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden}',
  '#nnWordTip .wt-go{margin-top:8px;cursor:pointer;background:none;border:0;padding:2px 0;font:700 11.5px/1 \'Pretendard\',sans-serif;color:#e8c47e}',
  '#nnWordTip .wt-go:hover{color:#fff;text-decoration:underline;text-underline-offset:2px}',
  /* 단어 카드의 '글 n' */
  '.lex-card .lx-use{align-self:flex-end;margin-top:auto;display:inline-flex;align-items:center;gap:4px;cursor:pointer;flex:0 0 auto;',
  '  font:600 10.5px/1 \'Pretendard\',sans-serif;color:#8a8579;background:#f6f4ef;border:1px solid rgba(0,0,0,.08);border-radius:999px;padding:3px 8px 3px 6px;',
  '  transition:color .15s,border-color .15s,background-color .15s;user-select:none;-webkit-user-select:none}',
  '.lex-card .lx-use svg{width:11px;height:11px;flex:none}',
  '.lex-card .lx-use:hover{color:#7a5a1c;border-color:rgba(176,128,44,.55);background:#fbf3e3}',
  '#lexicon-sidebar-list:not(.lx-list) .lex-card.lx-new > .lx-use{margin-left:auto}',
  '#lexicon-sidebar-list.lx-list .lex-card .lx-use{align-self:center;margin:0 0 0 2px}',
  '#lxUsePop{position:fixed;z-index:2147483000;box-sizing:border-box;padding:10px 8px 8px;border-radius:12px;background:#fffdf8;color:#1d1b17;',
  '  border:1px solid rgba(20,18,15,.12);box-shadow:0 22px 50px -18px rgba(20,18,15,.45);font-family:\'Pretendard\',sans-serif;opacity:0;transform:translateY(-3px);transition:opacity .14s,transform .14s}',
  '#lxUsePop.show{opacity:1;transform:none}',
  '#lxUsePop .up-h{font:700 12px/1.4 \'Pretendard\',sans-serif;color:#5b564c;padding:0 6px 7px;border-bottom:1px solid rgba(20,18,15,.08);margin-bottom:4px}',
  '#lxUsePop .up-h b{color:#8a6a24}',
  '#lxUsePop .up-l{max-height:300px;overflow-y:auto}',
  '#lxUsePop .up-r{display:flex;align-items:center;gap:8px;width:100%;box-sizing:border-box;padding:7px 6px;border:0;border-radius:8px;background:transparent;cursor:pointer;text-align:left;font:inherit;color:inherit}',
  '#lxUsePop .up-r:hover{background:rgba(176,128,44,.09)}',
  '#lxUsePop .up-t{flex:none;font:700 10px/1 \'Pretendard\',sans-serif;padding:3px 6px;border-radius:5px;background:#efece5;color:#6b665a}',
  '#lxUsePop .up-daily{background:#f1e9fb;color:#7c55b0}',
  '#lxUsePop .up-economics{background:#e9f6ec;color:#3f8a52}',
  '#lxUsePop .up-stock{background:#fdecea;color:#c4554a}',
  '#lxUsePop .up-n{flex:1;min-width:0;font:500 12.5px/1.4 \'Pretendard\',sans-serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '#lxUsePop .up-d{flex:none;font:500 11px/1 \'Pretendard\',sans-serif;color:#9a9486;font-variant-numeric:tabular-nums}',
  '#lxUsePop .up-more{padding:6px 6px 0;font:500 11px \'Pretendard\',sans-serif;color:#9a9486}',
  '@media (prefers-reduced-motion:reduce){#nnWordTip,#lxUsePop{transition:none}}'
  ].join('\n');
  function injectCss(){
    if(document.getElementById('nnWordLinkCss')) return;
    var s = document.createElement('style'); s.id = 'nnWordLinkCss'; s.textContent = CSS_TXT;
    (document.head || document.documentElement).appendChild(s);
  }

  /* ══════════ 엮기 ══════════ */
  function copyProps(from, to){ try { Object.keys(from).forEach(function(p){ if(!(p in to)) to[p] = from[p]; }); } catch(e) {} }
  function hook(){
    var k = KN(); if(!k || typeof k.renderSidebar !== 'function') return false;
    if(!k.renderSidebar.__wl){
      var o = k.renderSidebar;
      var w = function(type){
        var r = o.apply(this, arguments);
        if(type === 'lexicon'){ try { decorateCards(); } catch(e) {} refresh(400); }   /* 단어가 바뀌면 열린 글의 밑줄도 */
        return r;
      };
      copyProps(o, w); w.__wl = true; k.renderSidebar = w;
    }
    if(!k.renderEditor.__wl){
      var oe = k.renderEditor;
      var we = function(type){ var r = oe.apply(this, arguments); if(TYPES.indexOf(type) >= 0) refresh(200); return r; };
      copyProps(oe, we); we.__wl = true; k.renderEditor = we;
    }
    return true;
  }
  function boot(){
    injectCss();
    (function wait(n){
      if(hook()){ try { if(document.getElementById('lexicon-sidebar-list')) decorateCards(); } catch(e) {} refresh(600); return; }
      if(n < 60) setTimeout(function(){ wait(n + 1); }, 250);
    })(0);
    window.addEventListener('nn:vault-reloaded', function(){ usage = null; try { decorateCards(); } catch(e) {} refresh(300); });
    window.addEventListener('nn:notes-tab', function(){ refresh(250); });
    window.addEventListener('resize', function(){ hideTip(true); closePop(); });
    var orig = window.switchPage;
    if(typeof orig === 'function' && !orig.__wlWrapped){
      var sw = function(){ var r = orig.apply(this, arguments); hideTip(true); closePop(); refresh(350); return r; };
      copyProps(orig, sw); sw.__wlWrapped = true; window.switchPage = sw;
    }
  }

  window.__nnWordLink = {
    refresh: function(){ refresh(0); },
    usage: function(id){ return (computeUsage()[id] || []).map(function(x){ return { type: x.type, id: x.id }; }); },
    terms: function(){ build(); return T.list.slice(); },
    ranges: function(ed){ var rs = REG.get(ed || document.querySelector('.note-editable-body.nn-wl-on')); return rs ? rs.map(function(x){ return { text: x.r.toString(), id: x.n.id }; }) : []; },
    supported: HAS_HL,
    goCard: goCard
  };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(boot, 0); });
  else setTimeout(boot, 0);
})();
