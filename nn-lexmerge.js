/* ══════════════════════════════════════════════════════════
   NEWNORMAL · nn-lexmerge.js — 단어장 겹친 단어 합치기 (2026-12-20)

   왜 만들었나
   - 노션 단어를 옮기면서 같은 말이 두 장씩 들어갔다 (ARR / arr(Annual Recurring Revenue),
     워런트 / 워런트(Warrant), irr(…) 두 장, 영어 단어 tremendous 두 장 …).
     새로 적을 때 막아 주는 경고(nn-srs 의 lx-dup)는 이미 있지만, 이미 들어간 것은 한 장씩 찾아야 했다.

   하는 일
   ① 찾기 — 같은 말로 보는 기준은 LOOK UP 과 하나(nn-lookup 의 same: 띄어쓰기 · 대소문자 · 가운뎃점 ·
      괄호 앞 부분). 여기에 '괄호 속 말 = 다른 카드의 이름'(어포더빌리티(affordability) / affordability)을 더한다.
      세 장 이상 겹치면 한 묶음.
   ② 정렬 줄(#lxBar)에 [⧉ 겹친 단어 N] 단추 — 0 이면 숨는다.
   ③ 합치기 창 — 한 줄에 한 묶음: 겹친 카드들 → 제안한 합친 모습. 제안이 맞으면 [합치기], 아니면 [고치기]로 이름 · 뜻을 골라 한 장으로.
      · 남는 카드: 고른 이름의 카드(그 카드의 id · 칸 · 자리 그대로). 나머지 카드는 지운다.
      · 복습 기록(srs)은 더 많이 본 쪽, 외움 표시는 '헷갈려요' > '외웠어요' 순으로 남긴다.
      · '글 N'(이 말이 나온 글)은 저장된 연결이 아니라 이름으로 세므로 합친 카드 이름으로 다시 센다.
      · 누를 때 한 번 더 묻고, 합친 뒤 실행취소(토스트) + 창 위 '방금 한 것 되돌리기'(따로 두기도 같음).
      · [따로 두기] — 뜻이 다른 같은 말(테제 = 핵심 주장 / 정반합의 정)은 서로의 id 를 note.dupOk 에 적어
        다음부터 묶지 않는다. 카드 안에 적으므로 동기화 · 백업에 그대로 따라간다(새 저장 키 없음).
   저장은 KnowledgeNotes.save() 그대로 — 저장 · 동기화 코드는 손대지 않는다.

   ES5 · 전역은 window.__nnLexMerge 하나. 창 모양은 (나) 목록으로 한 번에(회장님 12-20 고름 · 예시 /mnt/project-files/lexicon-merge-samples/). 로딩 순서: … → nn-say.js → nn-lexview.js → nn-lexmerge.js → …
   ══════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if (window.__nnLexMerge) return;

  var EMPTY_T = '새로운 용어 혹은 단어 기입';
  function KN(){ return window.KnowledgeNotes; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }
  function plain(h){ return String(h || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim(); }
  /* nn-lookup 의 normT · baseT 와 같은 규칙 — nn-lookup 이 있으면 그것을 쓴다 */
  function normT(s){
    var L = window.__nnLookup; if (L && L.norm) return L.norm(s);
    return String(s == null ? '' : s).toLowerCase().replace(/[\s\u00a0\u3000·•‧ㆍ\-‐‑–—_.,\/'’‘"“”`]/g, '');
  }
  function baseT(s){ return normT(String(s == null ? '' : s).replace(/\s*[(（\[【].*$/, '')); }
  function innerT(s){ var m = /[(（]\s*([^()（）]+?)\s*[)）]\s*$/.exec(String(s || '')); return m ? normT(m[1]) : ''; }
  function titleOf(n){ var t = String((n && n.title) || '').trim(); return t === EMPTY_T ? '' : t; }
  function groupName(gid){
    var L = window.__nnLookup;
    try { if (L && L.groupName) return L.groupName(gid); } catch(e) {}
    var nm = ''; try { (KN().groups.lexicon || []).forEach(function(g){ if (g.id === gid) nm = String(g.name || '').replace(/\s*[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]+\s*$/u, '').trim(); }); } catch(e) {}
    return nm;
  }
  function shortGroup(gid){
    if (gid === 'grp_lexicon_english') return '영어';
    if (gid === 'grp_lexicon_general') return '일반';
    if (gid === 'grp_lexicon_econ') return '경제';
    return groupName(gid) || '칸 없음';
  }
  function okApart(a, b){
    return (a.dupOk && a.dupOk.indexOf(b.id) >= 0) || (b.dupOk && b.dupOk.indexOf(a.id) >= 0);
  }

  /* ══════════ ① 겹친 묶음 찾기 ══════════ */
  function findGroups(){
    var k = KN(), a = (k && k.data && k.data.lexicon) || [];
    var parent = {}, why = {};
    function root(x){ while (parent[x] !== x){ parent[x] = parent[parent[x]]; x = parent[x]; } return x; }
    var buckets = {}, list = [];
    a.forEach(function(n, i){
      if (!n || !n.id || !titleOf(n)) return;
      parent[n.id] = n.id; list.push(n);
      var t = titleOf(n), nk = normT(t), bk = baseT(t);
      if (nk) (buckets['n:' + nk] = buckets['n:' + nk] || []).push(n);
      if (bk.length >= 2) (buckets['b:' + bk] = buckets['b:' + bk] || []).push(n);
    });
    function link(x, y, w){
      if (x.id === y.id || okApart(x, y)) return;
      var rx = root(x.id), ry = root(y.id);
      var key = x.id < y.id ? x.id + '|' + y.id : y.id + '|' + x.id;
      if (!why[key]) why[key] = w;
      if (rx !== ry) parent[rx] = ry;
    }
    Object.keys(buckets).forEach(function(key){
      var b = buckets[key];
      for (var i = 0; i < b.length; i++) for (var j = i + 1; j < b.length; j++) link(b[i], b[j], 'same');
    });
    /* 괄호 속 말이 다른 카드의 이름과 같을 때 */
    list.forEach(function(n){
      var it = innerT(titleOf(n)); if (it.length < 3) return;
      var hit = buckets['b:' + it] || [];
      hit.forEach(function(m){ if (m !== n && baseT(titleOf(m)) === it) link(n, m, 'inner'); });
    });
    var by = {}, order = [];
    var pos = {}; a.forEach(function(n, i){ if (n && n.id) pos[n.id] = i; });
    list.forEach(function(n){ var r = root(n.id); if (!by[r]){ by[r] = []; order.push(r); } by[r].push(n); });
    var out = [];
    order.forEach(function(r){
      var g = by[r]; if (g.length < 2) return;
      g.sort(function(x, y){ return pos[x.id] - pos[y.id]; });
      var inner = false;
      for (var i = 0; i < g.length; i++) for (var j = i + 1; j < g.length; j++){
        var key = g[i].id < g[j].id ? g[i].id + '|' + g[j].id : g[j].id + '|' + g[i].id;
        if (why[key] === 'inner') inner = true;
      }
      out.push({ notes: g, inner: inner, key: g.map(function(n){ return n.id; }).join('|') });
    });
    /* 경제 → 일반 → 영어 순, 칸 안에서는 단어 순서대로 */
    var gOrd = { grp_lexicon_econ: 0, grp_lexicon_general: 1, grp_lexicon_english: 2 };
    out.sort(function(x, y){
      var gx = gOrd[x.notes[0].groupId], gy = gOrd[y.notes[0].groupId];
      gx = gx == null ? 3 : gx; gy = gy == null ? 3 : gy;
      return gx - gy || pos[x.notes[0].id] - pos[y.notes[0].id];
    });
    return out;
  }

  /* ══════════ 합친 모습 제안 ══════════ */
  function reps(n){ return (n && n.srs && n.srs.reps) || 0; }
  function suggestKeep(g){
    var best = 0;
    g.notes.forEach(function(n, i){
      var t = titleOf(n), bt = titleOf(g.notes[best]);
      var hp = /[(（].+[)）]\s*$/.test(t), bp = /[(（].+[)）]\s*$/.test(bt);
      if (hp && !bp) { best = i; return; }
      if (hp === bp && (reps(n) > reps(g.notes[best]) || (reps(n) === reps(g.notes[best]) && t.length > bt.length))) best = i;
    });
    return best;
  }
  function isShortList(s){ return s.length <= 36 && !/[.。]\s|다\.|\n/.test(s); }
  /* 뜻 합치기: 같은 뜻은 하나, 한쪽이 다른 쪽을 품으면 긴 쪽, 짧은 낱말 뜻(사기 / 사기, 가짜)은 쉼표로 모으고, 나머지는 ' / ' */
  function mergeDefs(defs){
    var d = [];
    defs.forEach(function(x){ x = plain(x); if (x) d.push(x); });
    var keep = [];
    d.forEach(function(x, i){
      var nx = normT(x), drop = false;
      d.forEach(function(y, j){
        if (i === j || drop) return;
        var ny = normT(y);
        if (ny === nx ? j < i : ny.indexOf(nx) >= 0) drop = true;
      });
      if (!drop) keep.push(x);
    });
    if (keep.length <= 1) return keep[0] || '';
    if (keep.every(isShortList)){
      var seen = {}, parts = [];
      keep.forEach(function(x){ x.split(/\s*[,，、]\s*/).forEach(function(p){ var k = normT(p); if (p && !seen[k]){ seen[k] = 1; parts.push(p); } }); });
      return parts.join(', ');
    }
    return keep.join(' / ');
  }
  function suggest(g){
    var ki = suggestKeep(g);
    return { keep: ki, title: titleOf(g.notes[ki]), defMode: 'all', def: mergeDefs(g.notes.map(function(n){ return n.content; })) };
  }

  /* ══════════ 합치기 · 따로 두기 · 되돌리기 ══════════ */
  var lastUndo = null;
  function clone(o){ return o == null ? o : JSON.parse(JSON.stringify(o)); }
  function memRank(m){ return m === 'hard' ? 2 : (m === 'known' ? 1 : 0); }
  function doMerge(g, keepIdx, title, def){
    var k = KN(); if (!k || !k.data) return false;
    var arr = k.data.lexicon || [];
    var keep = g.notes[keepIdx]; if (!keep) return false;
    var before = clone(keep), removed = [];
    var srsFrom = keep, mem = keep.mem || '';
    g.notes.forEach(function(n){
      if (reps(n) > reps(srsFrom)) srsFrom = n;
      if (memRank(n.mem) > memRank(mem)) mem = n.mem;
    });
    var ids = g.notes.map(function(n){ return n.id; });
    /* 지울 카드 — 자리(index)를 적어 두고 뒤에서부터 뺀다 */
    for (var i = arr.length - 1; i >= 0; i--){
      var n = arr[i];
      if (n && n !== keep && ids.indexOf(n.id) >= 0){ removed.unshift({ at: i, note: n }); arr.splice(i, 1); }
    }
    keep.title = String(title || '').trim() || titleOf(keep);
    keep.content = String(def == null ? '' : def);
    if (srsFrom !== keep && srsFrom.srs) keep.srs = clone(srsFrom.srs);
    if (mem) keep.mem = mem; else delete keep.mem;
    if (keep.dupOk){ keep.dupOk = keep.dupOk.filter(function(x){ return ids.indexOf(x) < 0; }); if (!keep.dupOk.length) delete keep.dupOk; }
    keep.mtime = Date.now();
    var undo = function(){
      var a = (k.data.lexicon || (k.data.lexicon = []));
      var cur = null; for (var j = 0; j < a.length; j++) if (a[j] && a[j].id === before.id){ cur = a[j]; break; }
      if (cur){ Object.keys(cur).forEach(function(p){ delete cur[p]; }); Object.keys(before).forEach(function(p){ cur[p] = before[p]; }); }
      removed.forEach(function(r){
        if (a.some(function(x){ return x && x.id === r.note.id; })) return;
        a.splice(Math.min(r.at, a.length), 0, r.note);
      });
      k.save(); k.renderSidebar('lexicon');
      if (lastUndo === undo) lastUndo = null;
      if (window.__nnToast) window.__nnToast('↩ 합치기 전으로 돌렸어요');
      refreshUi();
    };
    lastUndo = undo; undo.label = keep.title; undo.kind = '합치기';
    k.save(); k.renderSidebar('lexicon');
    if (window.__nnToast) window.__nnToast('⧉ ‘' + esc(keep.title) + '’ 한 장으로 합쳤어요', { undo: undo });
    return true;
  }
  function keepApart(g){
    var k = KN(); if (!k) return;
    var before = g.notes.map(function(n){ return { n: n, had: Array.isArray(n.dupOk), v: Array.isArray(n.dupOk) ? n.dupOk.slice() : null }; });
    g.notes.forEach(function(n){
      var others = g.notes.filter(function(m){ return m !== n; }).map(function(m){ return m.id; });
      var cur = Array.isArray(n.dupOk) ? n.dupOk.slice() : [];
      others.forEach(function(id){ if (cur.indexOf(id) < 0) cur.push(id); });
      n.dupOk = cur;
    });
    var undo = function(){
      before.forEach(function(b){ if (b.had) b.n.dupOk = b.v; else delete b.n.dupOk; });
      k.save();
      if (lastUndo === undo) lastUndo = null;
      if (window.__nnToast) window.__nnToast('↩ 다시 겹친 단어로 묶었어요');
      refreshUi();
    };
    lastUndo = undo; undo.label = titleOf(g.notes[0]); undo.kind = '따로 두기';
    k.save();
    if (window.__nnToast) window.__nnToast('‘' + esc(titleOf(g.notes[0])) + '’ 은 따로 두었어요', { undo: undo });
  }

  /* ══════════ ② 정렬 줄 단추 ══════════ */
  var groups = [];
  function refreshCount(){
    groups = findGroups();
    var bar = document.getElementById('lxBar'); if (!bar) return;
    var b = document.getElementById('lmOpen');
    if (!b){
      b = document.createElement('button'); b.type = 'button'; b.id = 'lmOpen';
      b.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); open(); });
      var opts = bar.querySelector('.lx-opts');
      if (opts && opts.nextSibling) bar.insertBefore(b, opts.nextSibling); else bar.appendChild(b);
    }
    b.hidden = !groups.length;
    var h = '<span class="lm-ic" aria-hidden="true">⧉</span>겹친 단어 <b>' + groups.length + '</b>';
    if (b.__h !== h){ b.innerHTML = h; b.__h = h; b.title = '같은 말로 보이는 카드 ' + groups.length + '묶음 — 나란히 보고 한 장으로 합치기'; }
  }

  /* ══════════ ③ 합치기 창 — 목록으로 한 번에 (회장님 12-20 고름 (나)) ══════════
     한 줄 = 한 묶음: 왼쪽 겹친 카드들 → 오른쪽 합친 모습(제안) · [고치기] [따로 두기] [합치기]
     [합치기] 를 누르면 그 줄 아래 한 번 더 묻고, [고치기] 를 누르면 그 줄이 펼쳐져 남길 이름 · 뜻을 고른다. */
  var ov = null, st = null;  /* st = { filter, edit(펼친 줄 key), sel(펼친 줄의 고른 값), ask(물어보는 줄 key) } */
  function usageN(id){ try { return window.__nnWordLink ? window.__nnWordLink.usage(id).length : 0; } catch(e){ return 0; } }
  function dateOf(n){ return String(n.date || '').slice(0, 10); }
  function filtered(){
    if (!st.filter) return groups;
    return groups.filter(function(g){ return g.notes[0].groupId === st.filter; });
  }
  function byKey(key){ for (var i = 0; i < groups.length; i++) if (groups[i].key === key) return groups[i]; return null; }
  function selFor(g){ return (st.edit === g.key && st.sel) ? st.sel : suggest(g); }
  function open(){
    refreshCount();
    if (!groups.length) return;
    st = { filter: '', edit: '', sel: null, ask: '' };
    if (!ov){
      ov = document.createElement('div'); ov.id = 'lmOv'; ov.className = 'lm-ov';
      ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', '겹친 단어 합치기');
      ov.addEventListener('click', onClick);
      ov.addEventListener('input', onInput);
      document.body.appendChild(ov);
      document.addEventListener('keydown', function(e){
        if (!ov || !ov.classList.contains('show') || e.key !== 'Escape') return;
        e.preventDefault();
        if (st.ask){ st.ask = ''; draw(); } else close();
      });
    }
    draw(true);
    ov.style.display = 'flex';
    try { document.documentElement.classList.add('lm-open'); } catch(e) {}
    requestAnimationFrame(function(){ ov.classList.add('show'); });
  }
  function close(){
    if (!ov) return; ov.classList.remove('show');
    try { document.documentElement.classList.remove('lm-open'); } catch(e) {}
    setTimeout(function(){ if (ov && !ov.classList.contains('show')) ov.style.display = 'none'; }, 200);
  }
  function refreshUi(){
    refreshCount();
    if (!ov || !ov.classList.contains('show')) return;
    if (!groups.length){ draw(); return; }
    if (st.edit && !byKey(st.edit)){ st.edit = ''; st.sel = null; }
    if (st.ask && !byKey(st.ask)) st.ask = '';
    if (st.filter && !filtered().length) st.filter = '';
    draw();
  }

  function cardHtml(n, idx, sel){
    var u = usageN(n.id), r = reps(n), on = sel.keep === idx;
    return '<div class="lm-c' + (on ? ' on' : '') + '">'
      + '<div class="lm-c-top"><span class="lm-no">' + (idx + 1) + '</span><span class="lm-g">' + esc(groupName(n.groupId) || '칸 없음') + '</span>'
      +   (on ? '<span class="lm-keep">남는 카드</span>' : '<span class="lm-gone">합치면 지워짐</span>') + '</div>'
      + '<div class="lm-t">' + esc(titleOf(n)) + '</div>'
      + '<div class="lm-d">' + (plain(n.content) ? esc(plain(n.content)) : '<i>뜻 없음</i>') + '</div>'
      + '<div class="lm-m">' + (u ? '<span>글 ' + u + '</span>' : '') + (r ? '<span>복습 ' + r + '번</span>' : '')
      +   (n.mem === 'known' ? '<span>외움</span>' : (n.mem === 'hard' ? '<span>헷갈림</span>' : '')) + (dateOf(n) ? '<span>' + esc(dateOf(n)) + '</span>' : '') + '</div>'
      + '<button type="button" class="lm-pick" data-a="keep" data-i="' + idx + '"' + (on ? ' disabled' : '') + '>' + (on ? '✓ 이 이름으로' : '이 이름으로 남기기') + '</button>'
      + '</div>';
  }
  function defChips(g, sel){
    var h = '<div class="lm-dc">';
    g.notes.forEach(function(n, i){
      var lb = (i + 1) + '번 뜻';   /* 넓은 화면은 나란히 · 휴대폰은 위아래라 '왼쪽' 대신 카드 번호 */
      h += '<button type="button" data-a="def" data-v="' + i + '" class="' + (sel.defMode === String(i) ? 'on' : '') + '">' + lb + '</button>';
    });
    h += '<button type="button" data-a="def" data-v="all" class="' + (sel.defMode === 'all' ? 'on' : '') + '">' + (g.notes.length > 2 ? '모두 합치기' : '둘 다 합치기') + '</button></div>';
    return h;
  }
  function editorHtml(g, sel){
    return '<div class="lm-r">'
      + '<div class="lm-r-h">합친 카드 <span>' + esc(groupName(g.notes[sel.keep].groupId) || '') + ' 칸에 남아요</span></div>'
      + '<label class="lm-f"><span>단어</span><input type="text" class="lm-in-t" value="' + esc(sel.title) + '" spellcheck="false"></label>'
      + '<div class="lm-f"><span>뜻</span><div class="lm-fd">' + defChips(g, sel)
      +   '<textarea class="lm-in-d" rows="3" spellcheck="false">' + esc(sel.def) + '</textarea></div></div>'
      + '</div>';
  }
  function askHtml(g, sel){
    var gone = g.notes.length - 1;
    return '<div class="lm-cf" role="alert"><b>' + gone + '장을 지우고 ‘' + esc(sel.title) + '’ 한 장만 남길까요?</b><span>합친 뒤에도 바로 되돌릴 수 있어요.</span>'
      + '<div><button type="button" data-a="cancel">아니요</button><button type="button" class="lm-go" data-a="merge-yes" data-g="' + esc(g.key) + '">합치기</button></div></div>';
  }
  function filterHtml(){
    var c = { '': groups.length, grp_lexicon_econ: 0, grp_lexicon_general: 0, grp_lexicon_english: 0 };
    groups.forEach(function(g){ if (c[g.notes[0].groupId] != null) c[g.notes[0].groupId]++; });
    var f = function(v, lb){ return c[v] ? '<button type="button" data-a="filter" data-v="' + v + '" class="' + (st.filter === v ? 'on' : '') + '">' + lb + ' ' + c[v] + '</button>' : ''; };
    return '<div class="lm-fl">' + f('', '전체') + f('grp_lexicon_econ', '경제') + f('grp_lexicon_general', '일반') + f('grp_lexicon_english', '영어') + '</div>';
  }
  function rowHtml(g){
    var s = selFor(g), ed = st.edit === g.key, k = esc(g.key);
    var src = g.notes.map(function(n, i){
      var u = usageN(n.id);
      return '<div class="lm-s' + (i === s.keep ? ' on' : '') + '"><b>' + esc(titleOf(n)) + '</b><span class="lm-s-g">' + esc(shortGroup(n.groupId)) + (u ? ' · 글 ' + u : '') + '</span>'
        + '<span class="lm-s-d">' + esc(plain(n.content) || '뜻 없음') + '</span></div>';
    }).join('');
    return '<div class="lm-row' + (ed ? ' ed' : '') + (st.ask === g.key ? ' ask' : '') + '" data-g="' + k + '">'
      + '<div class="lm-src">' + src + '</div>'
      + '<div class="lm-arr" aria-hidden="true">→</div>'
      + '<div class="lm-res"><b>' + esc(s.title) + '</b><span>' + esc(s.def || '뜻 없음') + '</span>' + (g.inner ? '<em>괄호 속 말이 같아요</em>' : '') + '</div>'
      + '<div class="lm-ra">'
      +   '<button type="button" data-a="' + (ed ? 'unedit' : 'edit') + '" data-g="' + k + '">' + (ed ? '접기' : '고치기') + '</button>'
      +   '<button type="button" data-a="apart" data-g="' + k + '" title="같은 말이지만 뜻이 다르면 — 다음부터 묶지 않아요">따로 두기</button>'
      +   '<button type="button" class="lm-go" data-a="merge" data-g="' + k + '">합치기</button></div>'
      + (ed ? '<div class="lm-row-ed"><div class="lm-cs' + (g.notes.length > 2 ? ' lm-cols3' : '') + '">' + g.notes.map(function(n, i){ return cardHtml(n, i, s); }).join('') + '</div>' + editorHtml(g, s) + '</div>' : '')
      + (st.ask === g.key ? '<div class="lm-row-ask">' + askHtml(g, s) + '</div>' : '')
      + '</div>';
  }
  function draw(top){
    var p0 = ov.querySelector('.lm-p'), y = (p0 && !top) ? p0.scrollTop : 0;
    var L = filtered();
    var head = '<div class="lm-h"><div class="lm-h-t">겹친 단어 합치기</div><span class="lm-n">' + (groups.length ? groups.length + '묶음' : '다 정리됨') + '</span>'
      + '<button type="button" class="lm-x" data-a="close" aria-label="닫기">✕</button></div>'
      + (lastUndo ? '<button type="button" class="lm-undo" data-a="undo">↩ 방금 한 것(‘' + esc(lastUndo.label) + '’ ' + esc(lastUndo.kind) + ') 되돌리기</button>' : '');
    var body = groups.length
      ? filterHtml() + '<div class="lm-why">겹친 카드들이 흰 칸의 한 장으로 합쳐져요. 이름 · 뜻이 마음에 안 들면 [고치기], 뜻이 다른 같은 말이면 [따로 두기].</div>'
        + '<div class="lm-rows">' + L.map(rowHtml).join('') + '</div>'
      : '<div class="lm-done">겹친 단어가 없어요. 단어장이 깔끔해요.</div>';
    ov.innerHTML = '<div class="lm-p">' + head + body + '</div>';
    var p1 = ov.querySelector('.lm-p'); if (p1) p1.scrollTop = y;
  }

  function onInput(e){
    var t = e.target; if (!st || !st.sel) return;
    if (t.classList.contains('lm-in-t')) st.sel.title = t.value;
    else if (t.classList.contains('lm-in-d')){
      st.sel.def = t.value; st.sel.defMode = 'own';
      var dc = ov.querySelectorAll('.lm-dc button'); for (var i = 0; i < dc.length; i++) dc[i].classList.remove('on');
    } else return;
    /* 오른쪽 합친 모습도 바로 따라 바뀌게 */
    var row = t.closest ? t.closest('.lm-row') : null, res = row && row.querySelector('.lm-res');
    if (res){ var b = res.querySelector('b'), s = res.querySelector('span'); if (b) b.textContent = st.sel.title; if (s) s.textContent = st.sel.def || '뜻 없음'; }
  }
  function onClick(e){
    if (e.target === ov){ close(); return; }
    var b = e.target.closest ? e.target.closest('[data-a]') : null; if (!b || b.disabled) return;
    var a = b.getAttribute('data-a');
    if (a === 'close'){ close(); return; }
    if (a === 'undo'){ if (lastUndo) lastUndo(); return; }
    if (a === 'filter'){ st.filter = b.getAttribute('data-v'); st.edit = ''; st.sel = null; st.ask = ''; draw(true); return; }
    if (a === 'cancel'){ st.ask = ''; draw(); return; }
    var row = b.closest('.lm-row'), key = b.getAttribute('data-g') || (row && row.getAttribute('data-g')), g = key ? byKey(key) : null;
    if (!g) return;
    if (a === 'edit'){ st.edit = g.key; st.sel = suggest(g); st.ask = ''; draw(); return; }
    if (a === 'unedit'){ st.edit = ''; st.sel = null; st.ask = ''; draw(); return; }
    if (a === 'keep'){ var i = +b.getAttribute('data-i'); st.sel.keep = i; st.sel.title = titleOf(g.notes[i]); draw(); return; }
    if (a === 'def'){
      var v = b.getAttribute('data-v'); st.sel.defMode = v;
      st.sel.def = v === 'all' ? mergeDefs(g.notes.map(function(n){ return n.content; })) : plain(g.notes[+v].content);
      draw(); return;
    }
    if (a === 'apart'){ st.ask = ''; if (st.edit === g.key){ st.edit = ''; st.sel = null; } keepApart(g); refreshUi(); return; }
    if (a === 'merge'){
      st.ask = g.key; draw();
      var go = ov.querySelector('.lm-row.ask .lm-cf .lm-go');
      if (go){ try { go.focus({ preventScroll: true }); go.scrollIntoView({ block: 'nearest' }); } catch(x) {} }
      return;
    }
    if (a === 'merge-yes'){
      var s = selFor(g); st.ask = '';
      if (doMerge(g, s.keep, s.title, s.def)){ if (st.edit === g.key){ st.edit = ''; st.sel = null; } refreshUi(); }
      return;
    }
  }

  /* ══════════ CSS ══════════ */
  var CSS = [
  /* 정렬 줄은 바탕(밝은 사진 · 어두운 탭)에 따라 글자색이 바뀌므로 이 단추는 늘 어두운 알약 + 금색 글자 — 아이디 두 개로 #lxBar button 규칙보다 세게 */
  '#lxBar #lmOpen{display:inline-flex;align-items:center;gap:5px;cursor:pointer;font:700 12px/1 \'Pretendard\',sans-serif;padding:6px 11px 6px 9px;border-radius:999px;border:1px solid rgba(201,169,110,.6);background:rgba(20,18,15,.82);color:#e8c47e;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}',
  '#lxBar #lmOpen b{font-weight:800;color:#fff3d6}',
  '#lxBar #lmOpen .lm-ic{font-size:13px;line-height:1}',
  '#lxBar #lmOpen:hover{background:rgba(40,34,24,.92)}',
  '#lxBar #lmOpen[hidden]{display:none}',
  '.lm-ov{position:fixed;inset:0;z-index:3000000;display:none;align-items:center;justify-content:center;padding:20px;background:rgba(6,6,8,.72);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);opacity:0;transition:opacity .2s}',
  '.lm-ov.show{opacity:1}',
  '.lm-p{position:relative;width:880px;max-width:96vw;max-height:90vh;overflow-y:auto;box-sizing:border-box;padding:22px 24px 20px;border-radius:18px;color:#f0ede6;font-family:\'Pretendard\',sans-serif;',
  '  background:linear-gradient(165deg,rgba(26,24,20,.99),rgba(16,15,13,.99));border:1px solid rgba(201,169,110,.3);box-shadow:0 30px 80px -20px rgba(0,0,0,.9),inset 0 1px 0 rgba(255,255,255,.06);transform:scale(.96) translateY(8px);transition:transform .24s cubic-bezier(.22,1,.36,1)}',
  '.lm-ov.show .lm-p{transform:none}',
  '.lm-h{display:flex;align-items:center;gap:10px;margin:0 0 10px}',
  '.lm-h-t{font:800 17px/1.2 \'Pretendard\',sans-serif;letter-spacing:-.01em}',
  '.lm-n{font:700 12px/1 \'Pretendard\',sans-serif;color:#e8c47e;padding:4px 8px;border-radius:999px;background:rgba(232,196,126,.14)}',
  '.lm-x{margin-left:auto;width:30px;height:30px;border-radius:50%;border:1px solid rgba(255,255,255,.14);background:transparent;color:rgba(240,237,230,.7);cursor:pointer;font-size:13px}',
  '.lm-x:hover{background:rgba(255,255,255,.08)}',
  '.lm-undo{display:block;margin:-2px 0 10px;padding:0;border:0;background:none;color:#e8c47e;font:600 12px/1.4 \'Pretendard\',sans-serif;cursor:pointer;text-decoration:underline;text-underline-offset:3px}',
  '.lm-fl{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}',
  '.lm-fl button,.lm-dc button{cursor:pointer;font:600 12px/1 \'Pretendard\',sans-serif;padding:6px 10px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);color:rgba(240,237,230,.72)}',
  '.lm-fl button.on,.lm-dc button.on{border-color:rgba(232,196,126,.6);background:rgba(232,196,126,.16);color:#e8c47e}',
  '.lm-why{font:500 12.5px/1.5 \'Pretendard\',sans-serif;color:rgba(240,237,230,.6);margin:0 0 12px}',
  '.lm-cs{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
  '.lm-cs.lm-cols3{grid-template-columns:repeat(3,minmax(0,1fr))}',
  '.lm-c{display:flex;flex-direction:column;gap:6px;min-width:0;padding:12px 13px;border-radius:12px;background:#f7f5f0;color:#1a1a1a;border:2px solid transparent;opacity:.82;transition:opacity .15s,border-color .15s}',
  '.lm-c.on{border-color:#c9a96e;opacity:1;box-shadow:0 0 0 3px rgba(201,169,110,.18)}',
  '.lm-c-top{display:flex;align-items:center;gap:6px;font:600 11px/1 \'Pretendard\',sans-serif}',
  '.lm-no{display:inline-flex;align-items:center;justify-content:center;width:17px;height:17px;border-radius:50%;background:rgba(26,26,26,.1);color:rgba(26,26,26,.7);font-size:10.5px;font-weight:800}',
  '.lm-c.on .lm-no{background:#b08a45;color:#fff}',
  '.lm-g{color:rgba(26,26,26,.55)}',
  '.lm-keep{margin-left:auto;color:#fff;background:#b08a45;padding:3px 7px;border-radius:999px}',
  '.lm-gone{margin-left:auto;color:#a33a32;background:#fde9e7;padding:3px 7px;border-radius:999px}',
  '.lm-t{font:800 16px/1.3 \'Pretendard\',sans-serif;letter-spacing:-.01em;overflow-wrap:anywhere}',
  '.lm-d{font:500 12.5px/1.55 \'Pretendard\',sans-serif;color:#4a4740;white-space:pre-wrap;overflow-wrap:anywhere;max-height:8.5em;overflow-y:auto}',
  '.lm-d i{color:rgba(26,26,26,.4)}',
  '.lm-m{display:flex;flex-wrap:wrap;gap:4px 10px;font:600 11px/1.3 \'Pretendard\',sans-serif;color:rgba(26,26,26,.5)}',
  '.lm-pick{align-self:flex-start;margin-top:auto;cursor:pointer;font:700 11.5px/1 \'Pretendard\',sans-serif;padding:7px 11px;border-radius:999px;border:1px solid rgba(0,0,0,.16);background:#fff;color:#4a4740}',
  '.lm-pick:disabled{cursor:default;border-color:#c9a96e;background:#fbf3e2;color:#8a6a24}',
  '.lm-r{margin:14px 0 0;padding:14px 14px 12px;border-radius:12px;background:rgba(232,196,126,.07);border:1px solid rgba(232,196,126,.28)}',
  '.lm-r-h{font:800 13px/1 \'Pretendard\',sans-serif;color:#e8c47e;margin:0 0 10px}',
  '.lm-r-h span{font-weight:500;color:rgba(240,237,230,.55);margin-left:6px}',
  '.lm-f{display:grid;grid-template-columns:38px 1fr;gap:8px;align-items:start;margin:0 0 8px}',
  '.lm-f > span{font:700 12px/34px \'Pretendard\',sans-serif;color:rgba(240,237,230,.6)}',
  '.lm-f input,.lm-f textarea{width:100%;box-sizing:border-box;border-radius:9px;border:1px solid rgba(255,255,255,.16);background:rgba(0,0,0,.28);color:#f0ede6;font:600 14px/1.45 \'Pretendard\',sans-serif;padding:7px 10px;outline:none}',
  '.lm-f textarea{font-weight:500;font-size:13px;resize:vertical;min-height:62px}',
  '.lm-f input:focus,.lm-f textarea:focus{border-color:rgba(232,196,126,.6)}',
  '.lm-dc{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 6px}',
  '.lm-cf{margin:10px 0 0;padding:11px 12px;border-radius:10px;background:rgba(220,90,80,.12);border:1px solid rgba(230,120,110,.4);font:500 12.5px/1.5 \'Pretendard\',sans-serif;color:rgba(240,237,230,.8)}',
  '.lm-cf b{display:block;color:#ffd2cc;font-weight:800;margin:0 0 2px}',
  '.lm-cf > div{display:flex;justify-content:flex-end;gap:6px;margin-top:8px}',
  '.lm-p button.lm-go,.lm-cf button,.lm-ra button{cursor:pointer;font:700 12.5px/1 \'Pretendard\',sans-serif;padding:9px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);color:rgba(240,237,230,.85)}',
  '.lm-p button.lm-go{background:linear-gradient(180deg,#e8c47e,#c9a96e);border-color:#c9a96e;color:#1a1408}',
  /* (나) 목록 */
  '.lm-rows{display:flex;flex-direction:column;gap:8px}',
  '.lm-row{display:grid;grid-template-columns:minmax(0,1.15fr) 18px minmax(0,1fr) auto;gap:10px;align-items:center;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.08)}',
  '.lm-row.ed{border-color:rgba(232,196,126,.4)}',
  '.lm-src{display:flex;flex-direction:column;gap:5px;min-width:0}',
  '.lm-s{display:grid;grid-template-columns:auto 1fr;column-gap:7px;min-width:0;font:500 12px/1.4 \'Pretendard\',sans-serif;color:rgba(240,237,230,.55)}',
  '.lm-s b{font-weight:700;color:rgba(240,237,230,.82);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:15em}',
  '.lm-s.on b{color:#e8c47e}',
  '.lm-s-g{font-size:10.5px;color:rgba(240,237,230,.4);align-self:center}',
  '.lm-s-d{grid-column:1 / -1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.lm-arr{color:rgba(232,196,126,.7);font-size:15px;text-align:center;pointer-events:none}',
  '.lm-res{display:flex;flex-direction:column;gap:2px;min-width:0;padding:8px 10px;border-radius:10px;background:#f7f5f0;color:#1a1a1a}',
  '.lm-res b{font:800 13.5px/1.3 \'Pretendard\',sans-serif;overflow-wrap:anywhere}',
  '.lm-res span{font:500 12px/1.45 \'Pretendard\',sans-serif;color:#4a4740;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
  '.lm-res em{font:600 10.5px/1.3 \'Pretendard\',sans-serif;font-style:normal;color:#8a6a24}',
  '.lm-ra{display:flex;flex-direction:column;gap:5px}',
  '.lm-ra button{padding:7px 11px;font-size:11.5px}',
  '.lm-row-ed,.lm-row-ask{grid-column:1 / -1;margin-top:2px}',
  '.lm-row-ask .lm-cf{margin:0}',
  '.lm-row.ask{border-color:rgba(230,120,110,.45)}',
  '.lm-done{padding:28px 0 18px;text-align:center;font:600 14px/1.5 \'Pretendard\',sans-serif;color:rgba(240,237,230,.7)}',
  '.lm-r{margin-top:10px}',
  '@media (max-width:640px){',
  '  .lm-ov{padding:0;align-items:flex-end}',
  '  .lm-p{width:100vw;max-width:100vw;max-height:92vh;border-radius:18px 18px 0 0;padding:18px 14px 16px}',
  '  .lm-cs,.lm-cs.lm-cols3{grid-template-columns:1fr}',
  '  .lm-c{padding:10px 11px}',
  '  .lm-d{max-height:5.2em}',
  '  .lm-c:not(.on) .lm-d{max-height:3.1em}',
  '  .lm-c:not(.on){flex-direction:row;flex-wrap:wrap;align-items:center;gap:4px 8px}',
  '  .lm-c:not(.on) .lm-c-top{flex:1 0 100%}',
  '  .lm-c:not(.on) .lm-t{font-size:14px}',
  '  .lm-c:not(.on) .lm-d{flex:1 0 100%}',
  '  .lm-c:not(.on) .lm-m{flex:1;}',
  '  .lm-c:not(.on) .lm-pick{margin-top:0;padding:6px 9px}',
  '  .lm-row{grid-template-columns:1fr;gap:6px}',
  '  .lm-arr{justify-self:center;width:18px;transform:rotate(90deg);height:14px;line-height:14px}',
  '  .lm-ra{flex-direction:row;justify-content:flex-end}',
  '}'
  ].join('\n');
  function injectCss(){
    if (document.getElementById('nnLexMergeCss')) return;
    var s = document.createElement('style'); s.id = 'nnLexMergeCss'; s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  /* ══════════ 붙이기 — renderSidebar 감싸기 (nn-lexview 와 같은 방식) ══════════ */
  var tmr = 0;
  function later(){ clearTimeout(tmr); tmr = setTimeout(function(){ try { refreshCount(); } catch(e) {} }, 120); }
  function copyProps(from, to){ try { Object.keys(from).forEach(function(p){ if (!(p in to)) to[p] = from[p]; }); } catch(e) {} }
  function hook(){
    var k = KN(); if (!k || typeof k.renderSidebar !== 'function') return false;
    if (!k.renderSidebar.__lmg){
      var o = k.renderSidebar;
      var w = function(type){ var r = o.apply(this, arguments); if (type === 'lexicon') later(); return r; };
      copyProps(o, w); w.__lmg = true; k.renderSidebar = w;
    }
    return true;
  }
  function boot(){
    injectCss();
    window.addEventListener('nn:vault-reloaded', later);
    /* 단어 칸을 고치면(이름이 바뀌면) 다시 센다 */
    document.addEventListener('focusout', function(e){ var t = e.target; if (t && t.classList && t.classList.contains('lex-term')) later(); }, true);
    (function wait(n){
      if (hook()){ later(); return; }
      if (n < 60) setTimeout(function(){ wait(n + 1); }, 250);
    })(0);
  }

  window.__nnLexMerge = { find: findGroups, suggest: suggest, mergeDefs: mergeDefs, merge: doMerge, apart: keepApart, open: open, close: close, count: function(){ return groups.length; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
