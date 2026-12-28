/* ══════════════════════════════════════════════════════════════════
   NEWNORMAL — 글 하나만 되살리기 · 매매 날짜 살펴보기 (nn-records.js)   2026-12-28 신설 · '기록을 지키고 다시 꺼내 쓰기' (§0-CF)

   왜 만들었나
     백업은 하루 한 장씩 30일치가 쌓여 있었지만, 꺼내는 길이 '그날로 통째로 되돌리기'뿐이었다.
     글 하나를 잘못 고쳤을 뿐인데 되돌리면 그 뒤에 쓴 글이 모두 옛날로 돌아갔다. 그래서 있어도 쓸 수 없는 백업이었다.
     두 기기에서 같은 글을 고쳐 밀린 쪽도 백업에만 남고, 어느 글이 거기 있는지 찾을 길이 없었다.

   ① 글 하나만 되살리기
     이 브라우저에 있는 사본을 모두 훑어 '지금과 다른 모습'이 남은 것만 목록으로 보여 준다.
       사본: 날짜별 자동 백업 · 되돌리기 직전(nn_auto_snap_v1) / 다른 기기와 맞출 때 밀린 쪽(nn_cloud_snap_idx_v1) /
             여기서 되살리기 직전의 모습(nn_one_snap_v1)
       대상: 노트 전부(책 · 용어 · 경제 · 미디어 · 생각 글 · 일기 · 종목 노트 · 만든 탭) · 투자 논거 · 매매 기록
     되살리면 그 글 하나만 바뀐다. 다른 글 · 칸 · 단어 복습 기록은 그대로 둔다.
     ⚠ 저장소에 직접 쓰지 않는다. 메모리의 글을 고치고 KnowledgeNotes.save() 를 부른다 — 사람이 손으로 고쳐 쓴 것과 똑같은 길이라
       고친 때(ed) · 되살린 표시(_gone.back)가 저절로 적히고, 다른 기기에도 '방금 고친 글'로 간다. 동기화 코드는 손대지 않았다.
       논거 · 매매 기록도 제 파일의 update · restore 를 부른다(자산 수량은 nn-position 이 알림을 듣고 다시 센다).
     ⚠ 바꾸기 전에 지금 모습을 한 장 떠 둔다(one_…). 통째 백업(before)을 쓰지 않는 까닭: 30장 자리를 나눠 써서, 몇 번만 되살려도
       오래된 날짜의 백업이 밀려난다.
     · 같은가 다른가는 내용으로만 본다(__nnGone.hash — 열어 본 때 · 복습 기록 · 칸 옮김은 다른 것으로 치지 않는다).
     · 일기는 날짜가 이름표다. 지운 뒤 같은 날 새로 썼으면 '그 일기의 예전 모습'으로 본다 — 하루에 일기가 두 장 생기지 않게.
     · 옛 글을 화면에 넣을 때 innerHTML 을 쓰지 않는다. 글자만 뽑아 보여 준다(그림 받기 · 코드 실행 없음).

   ② 매매 날짜 살펴보기
     2026-12-26 전에는 '오늘'을 세계 표준시로 세어, 한국 오전 9시 전에 적은 매매에 하루 이른 날짜가 들어갔다.
     적은 때(createdAt)가 남아 있어 그런 기록을 가려낼 수 있다. 하지만 전날 한 매매를 아침에 적었을 수도 있어 사이트는 맞는 답을 모른다.
     → 저절로 바꾸지 않는다. 한 건씩 '그대로 / 하루 뒤로'를 고른 것만 저장한다. '그대로'는 기록에 dOk 로 적어 다시 묻지 않는다.

   로딩 순서: nn-core · nn-conviction · nn-journal · nn-modules 뒤 (nn-morning 다음)
   window.__nnRecords = { open(필터), openNote(칸, id), openDates(), early(), scan(), items() }
   ══════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if (window.__nnRecords) return;
  if (/[?&]share=/.test(location.search)) return;

  var ONE = 'nn_one_snap_v1', ONE_KEEP = 40;                       /* 되살리기 직전 모습 — 이 기기에만 (__nnLocalOnlyKeys) */
  var VK = 'nn_knowledge_vault_v2', CK = 'nn_conviction_v1', JK = 'nn_journal_v1';
  var FIXED_AT = Date.parse('2026-12-28T00:00:00Z');               /* 이 뒤에 적은 매매는 날짜를 바로 센다(고침은 12-26 에 올라감 · 새로고침 안 한 창까지 넉넉히) */

  var KIND = { books:'책', lexicon:'용어', economics:'경제', media:'미디어', thesis:'생각 글', daily:'일기', stock:'종목 노트', cv:'투자 논거', jn:'매매 기록' };
  var WD = ['일','월','화','수','목','금','토'];

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]; }); }
  function isObj(v){ return !!v && typeof v === 'object' && !Array.isArray(v); }
  function toast(m, o){ if (window.__nnToast) window.__nnToast(m, o || {}); }
  function K(){ return window.KnowledgeNotes; }
  function readJ(k){ try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch(e) { return null; } }
  function copy(o){ return JSON.parse(JSON.stringify(o)); }
  function p2(n){ return ('0' + n).slice(-2); }
  function dmy(t){ var d = new Date(t); return isNaN(d) ? '' : (d.getFullYear() !== new Date().getFullYear() ? d.getFullYear() + '년 ' : '') + (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; }
  function hm(t){ var d = new Date(t); if (isNaN(d)) return ''; var h = d.getHours(); return (h < 12 ? '오전 ' : '오후 ') + (h % 12 || 12) + ':' + p2(d.getMinutes()); }
  function tabName(t){
    if (KIND[t]) return KIND[t];
    var r = ''; try { (window.__nnCustomTabs ? window.__nnCustomTabs() : []).forEach(function(x){ if (x && x.id === t) r = x.name; }); } catch(e) {}
    return r || '만든 탭';
  }

  /* ══════════ 글 → 글자 ══════════ */
  var BLOCK = /^(P|DIV|LI|H[1-6]|BLOCKQUOTE|TR|TABLE|UL|OL|PRE|SECTION|DETAILS|SUMMARY|FIGURE)$/;
  function linesOf(html){
    var s = String(html == null ? '' : html), out = [], cur = '';
    if (!/[<&]/.test(s)) return s.split('\n').map(trim).filter(Boolean);
    var doc; try { doc = new DOMParser().parseFromString(s, 'text/html'); } catch(e) { return [s]; }      /* 따로 떨어진 문서라 그림을 받거나 코드를 돌리지 않는다 */
    function flush(){ var t = trim(cur); if (t) out.push(t); cur = ''; }
    (function walk(n){
      for (var c = n.firstChild; c; c = c.nextSibling){
        if (c.nodeType === 3){ var ps = c.nodeValue.split('\n'); cur += ps.join(' '); continue; }
        if (c.nodeType !== 1 || /^(SCRIPT|STYLE|TEMPLATE)$/.test(c.tagName)) continue;
        if (c.tagName === 'BR'){ flush(); continue; }
        if (c.tagName === 'IMG'){ flush(); out.push('[그림]'); continue; }
        if (/^(IFRAME|VIDEO|AUDIO|EMBED)$/.test(c.tagName)){ flush(); out.push('[영상]'); continue; }
        if (c.className && /(^| )nn-prop( |$)/.test(String(c.className))){ flush(); walk(c); flush(); continue; }
        var b = BLOCK.test(c.tagName); if (b) flush();
        if (/^(TD|TH)$/.test(c.tagName) && trim(cur)) cur += ' | ';
        if (c.className && /(^| )np-stars( |$)/.test(String(c.className))) cur += ' ★' + (c.getAttribute('data-rating') || '0');
        else if (c.className && /(^| )np-v( |$)/.test(String(c.className))){ cur += ': '; walk(c); }
        else walk(c);
        if (b) flush();
      }
    })(doc.body);
    flush();
    return out;
  }
  function trim(s){ return String(s).replace(/[\s\u200b]+/g, ' ').trim(); }

  /* 두 글을 줄로 견준다 → [{s:'=' | '+' | '-', t}]   '+' = 예전 모습에만(되살아날 줄) · '-' = 지금에만(없어질 줄) */
  function diff(old, now){
    var n = old.length, m = now.length, i, j, out = [], a = 0;
    while (a < n && a < m && old[a] === now[a]) a++;
    var zo = n, zn = m; while (zo > a && zn > a && old[zo - 1] === now[zn - 1]){ zo--; zn--; }
    for (i = 0; i < a; i++) out.push({ s:'=', t:old[i] });
    var A = old.slice(a, zo), B = now.slice(a, zn);
    if (A.length * B.length > 250000){ B.forEach(function(t){ out.push({ s:'-', t:t }); }); A.forEach(function(t){ out.push({ s:'+', t:t }); }); }
    else {
      var L = []; for (i = 0; i <= A.length; i++){ L[i] = []; for (j = 0; j <= B.length; j++) L[i][j] = 0; }
      for (i = A.length - 1; i >= 0; i--) for (j = B.length - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i+1][j+1] + 1 : Math.max(L[i+1][j], L[i][j+1]);
      i = 0; j = 0;
      while (i < A.length || j < B.length){
        if (i < A.length && j < B.length && A[i] === B[j]){ out.push({ s:'=', t:A[i] }); i++; j++; }
        else if (j < B.length && (i >= A.length || L[i][j+1] >= L[i+1][j])){ out.push({ s:'-', t:B[j] }); j++; }
        else { out.push({ s:'+', t:A[i] }); i++; }
      }
    }
    for (i = zo; i < n; i++) out.push({ s:'=', t:old[i] });
    return out;
  }

  /* 논거 · 매매 기록의 칸 이름 — 여기 없는 칸은 보여 주지 않는다 */
  var ACT = { buy:'매수', add:'추가매수', trim:'일부매도', sell:'전량매도', hold:'그대로 둠', split:'주식 분할' };
  var STAT = { idea:'아이디어', watching:'지켜보는 중', active:'투자 중', intact:'논거 유효', weakening:'논거 약화', broken:'논거 깨짐', closed:'종료' };
  function statName(k){ try { var r = ''; (window.__nnConv.STATUS || []).forEach(function(s){ if (s.k === k) r = s.lb; }); if (r) return r; } catch(e) {} return STAT[k] || k; }
  var CV_F = [['title','제목'], ['asset','종목'], ['summary','한 줄'], ['status','상태', statName], ['conviction','확신'], ['believe','왜 믿는가'], ['risks','위험'], ['breaks','이러면 판다'], ['nextReview','다음 점검']];
  var JN_F = [['date','날짜'], ['action','무엇을', function(k){ return ACT[k] || k; }], ['asset','종목'], ['price','가격'], ['qty','수량'], ['ccy','통화'], ['fx','환율'], ['fee','수수료'], ['ratio','분할'],
              ['why','왜'], ['sellWhy','판 까닭'], ['conviction','확신'], ['risks','위험'], ['reviewDate','돌아볼 날'], ['outcome','결과'], ['lesson','배운 것']];
  function fieldLines(F, r){
    var o = [];
    F.forEach(function(f){
      var v = r[f[0]]; if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) return;
      if (Array.isArray(v)) v.forEach(function(x){ o.push(f[1] + ': ' + x); });
      else o.push(f[1] + ': ' + (f[2] ? f[2](v) : v));
    });
    return o;
  }
  function linesFor(t, r){
    if (!r) return [];
    if (t === 'cv') return fieldLines(CV_F, r);
    if (t === 'jn') return fieldLines(JN_F, r);
    var o = [];
    if (r.title) o.push(trim(r.title));
    if (r.url) o.push('주소: ' + r.url);
    if (r.symbols) o.push('종목: ' + r.symbols);
    if (Array.isArray(r.tags) && r.tags.length) o.push('태그: ' + r.tags.join(', '));
    return o.concat(linesOf(r.content));
  }
  function titleOf(t, r){
    if (t === 'jn') return (r.date || '') + ' ' + (r.asset || '종목 미상') + ' ' + (ACT[r.action] || '');
    if (t === 'daily' && r.day) return r.day.replace(/^(\d+)-0?(\d+)-0?(\d+)$/, '$1년 $2월 $3일') + ' 일기';
    var s = trim(String(r.title || '').replace(/<[^>]*>/g, ''));
    return s || (t === 'stock' && r.tk ? r.tk + ' 공부 노트' : '제목 없음');
  }

  /* ══════════ 같은가 다른가 ══════════ */
  /* 되살리지 않는 칸(논거의 이력 등)은 견주지도 않는다 — 안 그러면 되살린 뒤에도 '다른 모습'으로 계속 남는다 */
  var SKIP = { updatedAt:1, createdAt:1, history:1, lastCheck:1, id:1, dOk:1 };
  function canon(v){
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    if (isObj(v)) return '{' + Object.keys(v).filter(function(k){ return !SKIP[k] && v[k] !== '' && v[k] !== null && v[k] !== undefined && !(typeof v[k] === 'object' && !Object.keys(v[k]).length); }).sort().map(function(k){ return k + ':' + canon(v[k]); }).join(',') + '}';
    return JSON.stringify(v);
  }
  function print(t, r){ return (t === 'cv' || t === 'jn') ? canon(r) : window.__nnGone.hash(r); }
  function keyOf(t, r){ return t === 'cv' || t === 'jn' ? t + ':' + r.id : (t === 'daily' && r.day ? 'd:' + r.day : 'n:' + r.id); }
  function blank(t, r){ return t !== 'cv' && t !== 'jn' && !trim(r.title || '') && !trim(String(r.content || '').replace(/<[^>]*>/g, '')) && !/<(img|iframe)/i.test(r.content || ''); }

  /* 저장본(지도) 하나 안의 모든 글 → fn(칸, 글, 그 칸에서의 자리) */
  function eachIn(data, fn){
    var v = null, a;
    if (data[VK]) try { v = JSON.parse(data[VK]); } catch(e) {}
    if (isObj(v)) Object.keys(v).forEach(function(t){ if (t.charAt(0) !== '_' && Array.isArray(v[t])) v[t].forEach(function(r, i){ if (isObj(r) && r.id) fn(t, r, i); }); });
    [[CK, 'cv'], [JK, 'jn']].forEach(function(x){
      if (!data[x[0]]) return; a = null; try { a = JSON.parse(data[x[0]]); } catch(e) {}
      if (Array.isArray(a)) a.forEach(function(r, i){ if (isObj(r) && r.id) fn(x[1], r, i); });
    });
  }
  /* 지금 있는 글 → { 이름표: {t, r} } */
  function live(){
    var m = {}, k = K();
    if (k && k.data) Object.keys(k.data).forEach(function(t){ if (t.charAt(0) !== '_' && Array.isArray(k.data[t])) k.data[t].forEach(function(r){ if (isObj(r) && r.id){ var y = keyOf(t, r); if (!m[y]) m[y] = { t:t, r:r }; } }); });
    [[CK, 'cv'], [JK, 'jn']].forEach(function(x){ (readJ(x[0]) || []).forEach && (readJ(x[0]) || []).forEach(function(r){ if (isObj(r) && r.id) m[x[1] + ':' + r.id] = { t:x[1], r:r }; }); });
    return m;
  }

  /* ══════════ 사본 훑기 ══════════ */
  var IDX = null;            /* { 이름표: { t, vs:[{ h, r, i, at, src }] } } — 창을 닫으면 버린다(글 전체가 들어 있어 크다) */
  function sources(){
    var out = [], a = readJ('nn_auto_snap_v1') || {}, c = readJ('nn_cloud_snap_idx_v1') || {}, o = readJ(ONE) || {};
    (a.keys || []).forEach(function(k){ out.push([k, /^pre_/.test(k) ? 'pre' : 'day']); });
    ['vault', 'vault~', 'misc', 'misc~'].forEach(function(g){ (c[g] || []).forEach(function(k){ out.push([k, 'sync']); }); });
    (o.keys || []).forEach(function(k){ out.push([k, 'one']); });
    return out;
  }
  function addVer(idx, t, r, i, at, src, h){
    var y = keyOf(t, r), e = idx[y] || (idx[y] = { t:t, vs:[] }), v = null;
    h = h || print(t, r);
    e.vs.forEach(function(x){ if (x.h === h) v = x; });
    if (!v){ e.vs.push({ h:h, r:r, i:i, at:at, src:src }); return; }
    /* 같은 모습이 여러 장에 있으면 — 날짜별 백업을 앞세우고, 그 가운데 가장 늦은 때 */
    var a = v.src === 'day' ? 1 : 0, b = src === 'day' ? 1 : 0;
    if (b > a || (b === a && at > v.at)){ v.at = at; v.src = src; v.r = r; v.i = i; }
  }
  function scan(onStep){
    var B = window.__nnBigStore, list = sources(), idx = {}, lastV = null, k = K(), i = 0;
    if (!B || !B.get || !window.__nnGone) return Promise.reject(new Error('저장 계층 없음'));
    function ex(id){ return !!(k && k._isExampleId && k._isExampleId(id)); }
    function next(){
      if (i >= list.length){ IDX = idx; return idx; }
      var s = list[i++];
      return B.get(s[0]).catch(function(){ return null; }).then(function(rec){
        if (rec && rec.item){ addVer(idx, rec.item.t, rec.item.r, rec.item.i, Date.parse(rec.at), 'one'); }
        else if (rec && rec.data){
          var at = Date.parse(rec.at) || Date.parse(rec.date) || 0;
          eachIn(rec.data, function(t, r, n){ if (!ex(r.id) && !blank(t, r)) addVer(idx, t, r, n, at, s[1]); });
        }
        if (onStep) onStep(i, list.length);
        return new Promise(function(z){ setTimeout(z, 0); });              /* 한 장마다 화면에 숨을 돌린다 */
      }).then(next);
    }
    return Promise.resolve().then(next);
  }
  /* 지금과 견준 목록 — 지금과 다른 모습이 하나라도 남은 글만 */
  function items(){
    if (!IDX) return [];
    var now = live(), gone = {}, k = K();
    ((k && k.data && k.data._gone) || []).forEach(function(g){ if (g && g.id && (+g.at || 0) > (+g.back || 0)) gone[g.id] = +g.at; });
    return Object.keys(IDX).map(function(y){
      var e = IDX[y], n = now[y] || null, h = n ? print(n.t, n.r) : '';
      var vs = e.vs.filter(function(v){ return v.h !== h; }).sort(function(a, b){ return b.at - a.at; });
      if (!vs.length) return null;
      var top = n ? n.r : vs[0].r, t = n ? n.t : e.t;
      return { y:y, t:t, now:n ? n.r : null, vs:vs, title:titleOf(t, top), gone:n ? 0 : (gone[vs[0].r.id] || vs[0].at), lost:!!n && vs.some(function(v){ return v.src === 'sync'; }),
               at:n ? vs[0].at : (gone[vs[0].r.id] || vs[0].at) };
    }).filter(Boolean).sort(function(a, b){ return b.at - a.at; });
  }

  /* ══════════ 되살리기 ══════════ */
  /* 지금 모습 한 장 — 되살린 것이 마음에 안 들면 여기로 돌아온다 */
  function keepNow(t, r, i){
    var B = window.__nnBigStore, at = Date.now(), key = 'one_' + at + '_' + Math.random().toString(36).slice(2, 6), c = copy(r);
    return B.put(key, { at:new Date(at).toISOString(), kind:'one', item:{ t:t, r:c, i:i } }).then(function(){
      var st = readJ(ONE) || {}, keys = (st.keys || []).concat(key), drop = keys.slice(0, Math.max(0, keys.length - ONE_KEEP));
      localStorage.setItem(ONE, JSON.stringify({ keys:keys.slice(-ONE_KEEP) }));
      if (IDX) addVer(IDX, t, c, i, at, 'one');
      drop.forEach(function(d){ B.open().then(function(db){ db.transaction('blobs', 'readwrite').objectStore('blobs').delete(d); }).catch(function(){}); });
      return true;
    });
  }
  /* 글의 내용이 아닌 칸 — 지금 것을 그대로 둔다(칸 · 복습 기록 · 저절로 붙은 시세). nn-core 의 SOFT 와 같은 뜻 */
  var STAY = { id:1, mtime:1, ed:1, ctime:1, createdAt:1, updatedAt:1, groupId:1, parentId:1, icon:1, srs:1, mem:1, star:1, collapsed:1, dupOk:1, snap:1, market:1 };
  function frozen(k){ return !!(window.__nnFrozenKeys && window.__nnFrozenKeys[k]); }
  function findNow(y){ return live()[y] || null; }

  function putNote(y, v){                       /* → { ok, why, t } */
    var k = K(), n = findNow(y), t, id, was = {}, a, i;
    if (!k || !k._ready || frozen(VK)) return { ok:false, why:'지금은 기록을 받아 오는 중이에요. 잠시 뒤에 다시 눌러 주세요' };
    if (n){
      t = n.t; id = n.r.id; was[t] = { id:id, title:n.r.title, content:n.r.content };
      Object.keys(n.r).forEach(function(f){ if (!STAY[f] && !(f in v.r)) delete n.r[f]; });
      Object.keys(v.r).forEach(function(f){ if (!STAY[f] || n.r[f] === undefined) if (f !== 'id') n.r[f] = copy2(v.r[f]); });
    } else {
      t = v.t; var r = copy(v.r); id = r.id;
      if (!Array.isArray(k.data[t])){
        if (/^ct_/.test(t) && !tabAlive(t)) t = 'economics';                  /* 있던 탭을 지웠으면 경제로 — 없는 탭에 넣으면 어디에도 안 보인다 */
        if (!Array.isArray(k.data[t])) k.data[t] = [];
      } else if (/^ct_/.test(t) && !tabAlive(t)) t = 'economics';
      if (r.groupId && !((k.groups && k.groups[t]) || []).some(function(g){ return g && g.id === r.groupId; })) r.groupId = t === 'books' ? 'grp_books_done' : (t === 'lexicon' ? (((k.groups.lexicon || [])[0] || {}).id || null) : null);
      r.ed = Math.max(Date.now(), (+r.ed || 0) + 1);                         /* 지운 것이 아직 안 올라갔으면 클라우드에 더 나중 모습이 남아 있다 — 그것이 되살린 글을 덮지 않게 */
      a = k.data[t]; i = Math.max(0, Math.min(v.i || 0, a.length)); a.splice(i, 0, r);
      if (t === 'daily') a.sort(function(p, q){ return String(q.day || '').localeCompare(String(p.day || '')); });
    }
    if (!k.save()) return { ok:false, again:true, why:'다른 창에서 바뀐 기록을 먼저 불러왔어요. 한 번 더 눌러 주세요' };
    try { if (document.getElementById(t + '-sidebar-list')) k.renderSidebar(t); } catch(e) {}
    try { if (n && k._repaintOpen) k._repaintOpen(was, 'records'); } catch(e) {}          /* 열어 둔 글이면 바로 다시 그린다 — 편집기는 화면의 글을 통째로 저장하므로 */
    try { if (t === 'thesis' && window.ThesisApp && !(k.activeIds && k.activeIds.thesis)) window.ThesisApp.renderList(); } catch(e) {}
    try { window.dispatchEvent(new CustomEvent('nn:vault-reloaded', { detail:{ why:'records' } })); } catch(e) {}
    return { ok:true, t:t, id:id, moved:!n && t !== v.t };
  }
  function copy2(v){ return v && typeof v === 'object' ? copy(v) : v; }
  function tabAlive(t){ try { return (window.__nnCustomTabs ? window.__nnCustomTabs() : []).some(function(x){ return x && x.id === t; }); } catch(e) { return false; } }

  function putRow(y, v){                        /* 논거 · 매매 기록 */
    var cv = v.t === 'cv', M = cv ? window.__nnConv : window.__nnJournal, n = findNow(y), ok;
    if (!M || frozen(cv ? CK : JK)) return { ok:false, why:'지금은 기록을 받아 오는 중이에요. 잠시 뒤에 다시 눌러 주세요' };
    if (n){
      var p = {};
      Object.keys(n.r).forEach(function(f){ if (!SKIP[f] && !(f in v.r)) p[f] = undefined; });
      Object.keys(v.r).forEach(function(f){ if (!SKIP[f]) p[f] = copy2(v.r[f]); });
      ok = M.update(v.r.id, p);
    } else ok = M.restore(copy(v.r), v.i);
    if (!ok) return { ok:false, why:'저장하지 못했어요. 저장 공간이 가득 찼을 수 있어요' };
    return { ok:true, t:v.t, id:v.r.id };
  }
  function put(y, v){ return (v.t === 'cv' || v.t === 'jn') ? putRow(y, v) : putNote(y, v); }
  function takeAway(res){                       /* 되살린 것을 다시 없앤다 — 실행취소 */
    if (res.t === 'cv') return !!window.__nnConv.remove(res.id);
    if (res.t === 'jn') return !!window.__nnJournal.remove(res.id);
    var k = K(), a = k.data[res.t] || [], i = -1; a.forEach(function(x, n){ if (x && x.id === res.id) i = n; });
    if (i < 0) return false;
    a.splice(i, 1); if (k.activeIds && k.activeIds[res.t] === res.id) k.activeIds[res.t] = null;
    var ok = k.save(); try { k.renderSidebar(res.t); } catch(e) {}
    return ok;
  }
  function revive(y, v){
    var n = findNow(y), before = n ? { t:n.t, r:copy(n.r), i:0 } : null;
    var pre = before ? keepNow(before.t, before.r, 0) : Promise.resolve();
    return pre.catch(function(){ return false; }).then(function(kept){
      if (before && kept === false) return { ok:false, why:'지금 모습을 먼저 남겨 두지 못해 멈췄어요. 저장 공간을 확인해 주세요' };
      var res = put(y, v);
      if (res.again) res = put(y, v);            /* 다른 창의 저장을 먼저 읽어 온 뒤 한 번 더 */
      if (res.ok) res.undo = function(){ return before ? put(y, before).ok : takeAway(res); };
      return res;
    });
  }

  /* ══════════ 매매 날짜 ══════════ */
  function ymd(d){ return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function dayTxt(s){ var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s), d = m && new Date(+m[1], +m[2] - 1, +m[3]); return d ? (+m[2]) + '월 ' + (+m[3]) + '일 (' + WD[d.getDay()] + ')' : s; }
  function early(){
    var out = [];
    (readJ(JK) || []).forEach && (readJ(JK) || []).forEach(function(j){
      if (!isObj(j) || j.dOk || !j.createdAt || /T00:00:00\.000Z$/.test(j.createdAt)) return;
      var t = Date.parse(j.createdAt); if (!t || t >= FIXED_AT) return;
      var here = ymd(new Date(t)), utc = new Date(t).toISOString().slice(0, 10);
      if (utc < here && j.date === utc) out.push({ j:j, at:t, from:j.date, to:here });
    });
    return out.sort(function(a, b){ return b.at - a.at; });
  }

  /* ══════════ 화면 ══════════ */
  var CSS = [
  '.nnr-ov{align-items:center}',
  '.nnr-ov .nnr{width:min(720px,100%);height:min(760px,88vh);display:flex;flex-direction:column;overflow:hidden;background:var(--nn-surface);color:var(--nn-ink);border:1px solid var(--nn-line);border-radius:var(--nn-r-xl);box-shadow:var(--nn-shadow-lg);font-family:var(--nn-font);transform:translateY(10px);transition:transform .28s var(--nn-ease)}',
  '.nnr-ov.show .nnr{transform:none}.nnr-ov .nnr:focus{outline:0}',
  '.nnr-top{display:flex;align-items:flex-start;gap:var(--nn-sp-3);padding:22px 24px 14px}',
  '.nnr-h{font:600 var(--nn-fs-xs) var(--nn-font-label);letter-spacing:.24em;color:var(--nn-gold-2)}',
  '.nnr-t{font-size:20px;font-weight:700;margin-top:5px;letter-spacing:-.01em}',
  '.nnr-x{margin-left:auto;flex:none;width:36px;height:36px;border-radius:50%;border:1px solid var(--nn-line);background:transparent;color:var(--nn-ink-2);cursor:pointer;font-size:15px}',
  '.nnr-x:hover{color:var(--nn-ink);border-color:var(--nn-line-2)}',
  '.nnr-tools{display:flex;gap:10px;flex-wrap:wrap;align-items:center;padding:0 24px 14px;border-bottom:1px solid var(--nn-line)}',
  '.nnr-q{flex:1 1 220px;min-width:0;font:500 14px var(--nn-font);color:var(--nn-ink);background:rgba(0,0,0,.35);border:1px solid var(--nn-line-2);border-radius:var(--nn-r);padding:10px 12px;outline:none}',
  '.nnr-q:focus{border-color:var(--nn-gold-line)}.nnr-q::placeholder{color:var(--nn-ink-3)}',
  '.nnr-chips{display:flex;gap:6px;flex-wrap:wrap}',
  '.nnr-chip{cursor:pointer;font:600 var(--nn-fs-md) var(--nn-font);padding:8px 13px;border-radius:999px;border:1px solid var(--nn-line);background:transparent;color:var(--nn-ink-2);white-space:nowrap}',
  '.nnr-chip i{font-style:normal;margin-left:5px;color:var(--nn-ink-3);font-variant-numeric:tabular-nums}',
  '.nnr-chip:hover{border-color:var(--nn-line-2);color:var(--nn-ink)}',
  '.nnr-chip.on{background:var(--nn-gold-soft);border-color:var(--nn-gold-line);color:var(--nn-gold-2)}.nnr-chip.on i{color:inherit}',
  '.nnr-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:8px 24px 24px}',
  '.nnr-row{display:block;width:100%;text-align:left;cursor:pointer;background:none;border:0;border-bottom:1px solid var(--nn-line);padding:15px 4px;color:inherit;font-family:inherit}',
  '.nnr-row:hover .nnr-rt b{color:var(--nn-gold-2)}',
  '.nnr-rt{display:flex;align-items:center;gap:10px;min-width:0}',
  '.nnr-rt b{font-size:15px;font-weight:700;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.nnr-k{flex:none;font-size:var(--nn-fs-xs);font-weight:600;color:var(--nn-ink-2);padding:2px 8px;border-radius:999px;border:1px solid var(--nn-line)}',
  '.nnr-rs{margin-top:5px;font-size:var(--nn-fs-md);line-height:1.6;color:var(--nn-ink-2)}',
  '.nnr-rs em{font-style:normal;font-weight:600}.nnr-rs .g{color:var(--nn-bad)}.nnr-rs .l{color:var(--nn-warn)}',
  '.nnr-rp{margin-top:3px;font-size:var(--nn-fs-md);color:var(--nn-ink-3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.nnr-more{display:block;width:100%;margin-top:12px;cursor:pointer;padding:12px;border-radius:var(--nn-r);border:1px solid var(--nn-line);background:transparent;color:var(--nn-ink-2);font:600 var(--nn-fs-md) var(--nn-font)}',
  '.nnr-empty{padding:56px 12px;text-align:center;font-size:14px;line-height:1.75;color:var(--nn-ink-2)}',
  '.nnr-empty b{display:block;font-size:16px;margin-bottom:6px;color:var(--nn-ink)}',
  '.nnr-bar{height:4px;max-width:240px;margin:18px auto 0;border-radius:4px;background:rgba(255,255,255,.1);overflow:hidden}.nnr-bar i{display:block;height:100%;width:0;background:var(--nn-gold-2);transition:width .15s linear}',
  /* 한 글 */
  '.nnr-back{cursor:pointer;background:none;border:0;color:var(--nn-ink-2);font:600 var(--nn-fs-md) var(--nn-font);padding:0 0 6px}.nnr-back:hover{color:var(--nn-ink)}',
  '.nnr-one .nnr-t{word-break:keep-all;overflow-wrap:anywhere}',
  '.nnr-lb{margin:18px 0 8px;font-size:var(--nn-fs-md);font-weight:700;color:var(--nn-ink-2)}',
  '.nnr-vs{display:flex;flex-wrap:wrap;gap:8px}',
  '.nnr-v{cursor:pointer;text-align:left;font-family:var(--nn-font);padding:10px 14px;border-radius:var(--nn-r-lg);border:1px solid var(--nn-line);background:var(--nn-surface-3);color:var(--nn-ink)}',
  '.nnr-v b{display:block;font-size:14px;font-weight:700}.nnr-v span{display:block;margin-top:2px;font-size:var(--nn-fs-sm);color:var(--nn-ink-2)}',
  '.nnr-v:hover{border-color:var(--nn-line-2)}.nnr-v.on{border-color:var(--nn-gold-line);background:var(--nn-gold-soft)}.nnr-v.on b{color:var(--nn-gold-2)}',
  '.nnr-key{display:flex;gap:16px;flex-wrap:wrap;font-size:var(--nn-fs-sm);color:var(--nn-ink-2);margin-bottom:8px}.nnr-key i{font-style:normal;font-weight:700;margin-right:5px}',
  '.nnr-key .p{color:var(--nn-good)}.nnr-key .m{color:var(--nn-bad)}',
  '.nnr-df{border:1px solid var(--nn-line);border-radius:var(--nn-r-lg);background:rgba(0,0,0,.28);padding:8px 0;font-size:14px;line-height:1.75}',
  '.nnr-l{display:flex;gap:10px;padding:3px 16px;overflow-wrap:anywhere;color:var(--nn-ink-2)}',
  '.nnr-l i{flex:none;width:10px;font-style:normal;font-weight:700}',
  '.nnr-l.p{background:var(--nn-good-soft);color:var(--nn-ink)}.nnr-l.p i{color:var(--nn-good)}',
  '.nnr-l.m{background:var(--nn-bad-soft);color:var(--nn-ink-2)}.nnr-l.m i{color:var(--nn-bad)}.nnr-l.m span{text-decoration:line-through;text-decoration-color:rgba(248,113,113,.6)}',
  '.nnr-skip{padding:4px 16px;color:var(--nn-ink-3);font-size:var(--nn-fs-sm)}',
  '.nnr-foot{display:flex;align-items:center;gap:14px;padding:14px 24px;border-top:1px solid var(--nn-line);background:var(--nn-surface-2)}',
  '.nnr-foot p{flex:1;margin:0;font-size:var(--nn-fs-md);line-height:1.6;color:var(--nn-ink-2);word-break:keep-all}',
  '.nnr-go{flex:none;cursor:pointer;font:700 14px var(--nn-font);padding:12px 20px;border-radius:var(--nn-r);border:1px solid var(--nn-gold-2);background:var(--nn-gold-2);color:#14120f}',
  '.nnr-go:hover{filter:brightness(1.06)}.nnr-go:disabled{opacity:.4;cursor:default;filter:none}',
  /* 매매 날짜 */
  '.nnr-say{margin:4px 0 6px;font-size:14px;line-height:1.75;color:var(--nn-ink-2);word-break:keep-all}.nnr-say b{color:var(--nn-ink)}',
  '.nnr-d{padding:16px 0;border-bottom:1px solid var(--nn-line)}.nnr-d>b{font-size:15px}.nnr-d>p{margin:4px 0 10px;font-size:var(--nn-fs-md);line-height:1.6;color:var(--nn-ink-2)}',
  '.nnr-two{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
  '.nnr-ov button:focus-visible,.nnr-ov input:focus-visible{outline:2px solid var(--nn-gold-2);outline-offset:2px}',
  '@media (max-width:640px){',
  '  .nnr-ov{padding:0;align-items:flex-end}',
  '  .nnr-ov .nnr{height:94vh;height:94dvh;border-radius:var(--nn-r-xl) var(--nn-r-xl) 0 0;border-left:0;border-right:0;border-bottom:0}',
  '  .nnr-top{padding:18px 18px 12px}.nnr-tools{padding:0 18px 12px}.nnr-body{padding:6px 18px 24px}',
  '  .nnr-foot{flex-direction:column;align-items:stretch;gap:10px;padding:12px 18px calc(14px + env(safe-area-inset-bottom))}.nnr-go{padding:14px}',
  '  .nnr-v{flex:1 1 calc(50% - 4px);min-width:0}.nnr-q{font-size:16px;flex-basis:100%}',
  '}',
  '@media (prefers-reduced-motion:reduce){.nnr-ov .nnr,.nnr-bar i{transition:none}}'
  ].join('\n');

  var ov = null, box = null, st = null, lastFocus = null, seq = 0;
  function shell(title){
    if (!document.getElementById('nnRecCss')){ var c = document.createElement('style'); c.id = 'nnRecCss'; c.textContent = CSS; document.head.appendChild(c); }
    if (ov) shut(true);
    lastFocus = document.activeElement;
    ov = document.createElement('div'); ov.className = 'bga-ov nnr-ov';                 /* bga-ov: 단축키 쉬기 · 화면이 바뀌면 닫기를 함께 받는다 */
    ov.innerHTML = '<div class="nnr" role="dialog" aria-modal="true" aria-label="' + esc(title) + '" tabindex="-1"></div>';
    document.body.appendChild(ov); box = ov.firstChild;
    var me = ov;
    ov.addEventListener('click', function(e){ if (e.target === me) shut(); });
    ov.addEventListener('keydown', function(e){
      if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); if (st && st.y && !st.solo){ st.y = ''; paint(); } else shut(); return; }
      if (e.key !== 'Tab') return;
      var f = [].filter.call(box.querySelectorAll('button,input'), function(x){ return !x.disabled && x.offsetParent; }); if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]){ e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]){ e.preventDefault(); f[0].focus(); }
    });
    requestAnimationFrame(function(){ me.classList.add('show'); });
    setTimeout(function(){ try { if (box && !box.contains(document.activeElement)) box.focus({ preventScroll:true }); } catch(e) {} }, 60);
  }
  function shut(now){
    if (!ov) return;
    var o = ov; ov = null; box = null; st = null; IDX = null; seq++;
    o.classList.remove('show'); setTimeout(function(){ if (o.parentNode) o.remove(); }, now ? 0 : 230);
    try { if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll:true }); } catch(e) {}
  }
  function head(t, one){
    return '<div class="nnr-top' + (one ? ' nnr-one' : '') + '"><div>' + (one || '<div class="nnr-h">RECORDS</div>') + '<div class="nnr-t">' + esc(t) + '</div></div><button type="button" class="nnr-x" data-a="x" aria-label="닫기">✕</button></div>';
  }
  function bind(){ [].forEach.call(box.querySelectorAll('[data-a]'), function(b){ b.onclick = function(){ act(b.getAttribute('data-a'), b.getAttribute('data-v')); }; });
    try { if (!box.contains(document.activeElement)) box.focus({ preventScroll:true }); } catch(e) {}      /* 다시 그리면 누른 단추가 사라져 초점이 창 밖으로 나간다 — Esc · Tab 이 계속 듣게 */
  }

  function open(filter, key){
    shell('글 하나만 되살리기');
    st = { f:filter || 'all', q:'', n:40, y:key || '', solo:!!key, v:0 };
    var my = ++seq;
    box.innerHTML = head('글 하나만 되살리기') + '<div class="nnr-body"><div class="nnr-empty"><b>백업을 살펴보고 있어요</b><span id="nnrN">지금과 다른 모습이 남은 글을 찾아요</span><div class="nnr-bar"><i></i></div></div></div>';
    bind();
    return scan(function(i, n){ if (my !== seq || !box) return; var b = box.querySelector('.nnr-bar i'); if (b) b.style.width = Math.round(i / n * 100) + '%'; })
      .then(function(){ if (my === seq && box) paint(); })
      .catch(function(){ if (my !== seq || !box) return; box.innerHTML = head('글 하나만 되살리기') + '<div class="nnr-body"><div class="nnr-empty"><b>백업을 읽지 못했어요</b>이 브라우저가 백업 저장을 막고 있어요. 시크릿 창이면 보통 창에서 열어 주세요.</div></div>'; bind(); });
  }
  function openNote(t, id){
    var k = K(), n = k && k.data && (k.data[t] || []).filter(function(x){ return x && x.id === id; })[0];
    return open('all', n ? keyOf(t, n) : (t === 'cv' || t === 'jn' ? t + ':' + id : 'n:' + id));
  }
  function srcTxt(v){ return v.src === 'day' ? '이날 백업' : v.src === 'pre' ? '통째로 되돌리기 직전' : v.src === 'one' ? '되살리기 직전 모습' : '다른 기기와 맞추기 직전'; }
  function paint(){
    if (!box) return;
    if (st.y) return paintOne();
    var all = items(), g = all.filter(function(x){ return !x.now; }), c = all.filter(function(x){ return x.now; }), w = all.filter(function(x){ return x.lost; }), q = st.q.toLowerCase();
    var list = (st.f === 'gone' ? g : st.f === 'chg' ? c : st.f === 'sync' ? w : all).filter(function(x){
      if (!q) return true;
      if (x.s === undefined) x.s = (tabName(x.t) + ' ' + x.title + ' ' + x.vs.map(function(v){ return linesFor(x.t, v.r).join(' '); }).join(' ')).toLowerCase();
      return x.s.indexOf(q) >= 0;
    });
    function chip(k, lb, n){ return '<button type="button" class="nnr-chip' + (st.f === k ? ' on' : '') + '" data-a="f" data-v="' + k + '" aria-pressed="' + (st.f === k) + '">' + lb + '<i>' + n + '</i></button>'; }
    var h = head('글 하나만 되살리기')
      + '<div class="nnr-tools"><input class="nnr-q" type="search" placeholder="제목이나 글 속 낱말로 찾기" value="' + esc(st.q) + '" aria-label="찾기"><div class="nnr-chips">' + chip('all', '모두', all.length) + chip('gone', '지운 글', g.length) + chip('chg', '고친 글', c.length) + (w.length ? chip('sync', '두 기기가 어긋난 글', w.length) : '') + '</div></div><div class="nnr-body">';
    if (!list.length) h += '<div class="nnr-empty"><b>' + (st.q ? '찾는 글이 없어요' : '되살릴 글이 없어요') + '</b>' + (st.q ? '다른 낱말로 찾아보세요. 최근 30일 백업에 남은 글만 나와요.' : '최근 30일 백업이 모두 지금 모습과 같아요.') + '</div>';
    list.slice(0, st.n).forEach(function(x){
      var ls = linesFor(x.t, x.vs[0].r).filter(function(s){ return s !== x.title; });
      h += '<button type="button" class="nnr-row" data-a="one" data-v="' + esc(x.y) + '"><span class="nnr-rt"><span class="nnr-k">' + esc(tabName(x.t)) + '</span><b>' + esc(x.title) + '</b></span>'
        + '<span class="nnr-rs" style="display:block">' + (x.now ? (x.lost ? '<em class="l">다른 기기와 맞추기 직전 모습</em>이 있어요 · ' : '') + '예전 모습 ' + x.vs.length + '개, 가장 최근은 ' + esc(dmy(x.vs[0].at)) : '<em class="g">지워짐</em> · ' + esc(dmy(x.gone))) + '</span>'
        + (ls.length ? '<span class="nnr-rp" style="display:block">' + esc(ls.slice(0, 3).join(' · ').slice(0, 160)) + '</span>' : '') + '</button>';
    });
    if (list.length > st.n) h += '<button type="button" class="nnr-more" data-a="more">' + (list.length - st.n) + '개 더 보기</button>';
    box.innerHTML = h + '</div>';
    bind();
    var inp = box.querySelector('.nnr-q'), tm = 0;
    inp.oninput = function(){ clearTimeout(tm); tm = setTimeout(function(){ if (!st || !box) return; st.q = inp.value.trim(); st.n = 40; paint(); var i2 = box.querySelector('.nnr-q'); i2.focus(); i2.setSelectionRange(i2.value.length, i2.value.length); }, 260); };
  }
  function cur(){ return items().filter(function(x){ return x.y === st.y; })[0]; }
  function paintOne(){
    var x = cur(), back = st.solo ? '<div class="nnr-h">RECORDS</div>' : '<button type="button" class="nnr-back" data-a="back">‹ 목록</button>';
    if (!x){ box.innerHTML = head('이 글의 예전 모습', back) + '<div class="nnr-body"><div class="nnr-empty"><b>남은 예전 모습이 없어요</b>최근 30일 백업에 있는 이 글은 모두 지금과 같아요.</div></div>'; bind(); return; }
    st.v = Math.min(st.v, x.vs.length - 1);
    var v = x.vs[st.v], old = linesFor(x.t, v.r), now = linesFor(x.t, x.now), D = x.now ? diff(old, now) : old.map(function(t){ return { s:'=', t:t }; });
    var plus = 0, minus = 0; D.forEach(function(l){ if (l.s === '+') plus++; if (l.s === '-') minus++; });
    var h = head(x.title, back) + '<div class="nnr-body"><div class="nnr-rs">' + esc(tabName(x.t)) + ' · ' + (x.now ? '지금도 있는 글이에요' : '<em class="g">지워짐</em> ' + esc(dmy(x.gone))) + '</div>'
      + '<div class="nnr-lb">' + (x.vs.length > 1 ? '어느 때로 되살릴까요?' : '남아 있는 모습') + '</div><div class="nnr-vs">';
    x.vs.forEach(function(w, i){ h += '<button type="button" class="nnr-v' + (i === st.v ? ' on' : '') + '" data-a="v" data-v="' + i + '" aria-pressed="' + (i === st.v) + '"><b>' + esc(dmy(w.at)) + '</b><span>' + (w.src === 'day' ? '' : esc(hm(w.at)) + ' · ') + esc(srcTxt(w)) + '</span></button>'; });
    h += '</div><div class="nnr-lb">' + (x.now ? '지금과 다른 곳' : '글 내용') + '</div>';
    if (x.now) h += plus || minus ? '<div class="nnr-key">' + (plus ? '<span><i class="p">+</i>되살아날 줄 ' + plus + '</span>' : '') + (minus ? '<span><i class="m">−</i>없어질 줄 ' + minus + '</span>' : '') + '</div>'
      : '<div class="nnr-say">글자는 지금과 같아요. 글자 꾸밈이나 그림, 표 모양만 달라요.</div>';
    h += '<div class="nnr-df">' + dfHTML(D, !!x.now) + '</div></div>';
    var note = x.now ? '이 글만 바뀌어요. 지금 모습도 남겨 두니 다시 돌아올 수 있어요.' : '이 글만 돌아와요. 다른 글은 그대로예요.';
    if (x.t === 'jn' && (v.r.pos || (x.now && x.now.pos))) note = '자산에 반영한 매매예요. 되살리면 자산의 수량과 평단도 다시 세어져요.';
    else if (!x.now && (x.t === 'cv' || x.t === 'jn')) note = '이 기록만 돌아와요. 맥락에 이어 두셨던 선은 다시 이어 주셔야 해요.';
    else if (x.t === 'cv' && x.now) note = '이 논거만 바뀌어요. 상태를 바꿔 온 이력은 지금 것을 그대로 둬요.';
    else if (!x.now && /^ct_/.test(x.t) && !tabAlive(x.t)) note = '이 글이 있던 탭을 지우셔서, 되살리면 경제 노트에 들어가요.';
    h += '<div class="nnr-foot"><p>' + esc(note) + '</p><button type="button" class="nnr-go" data-a="go">' + (x.now ? '이 모습으로 되살리기' : '이 글 되살리기') + '</button></div>';
    box.innerHTML = h; bind();
  }
  function dfHTML(D, fold){                     /* 같은 줄이 길게 이어지면 접는다 */
    var h = '', i = 0;
    if (!D.length) return '<div class="nnr-skip">비어 있는 글이에요</div>';
    while (i < D.length){
      if (D[i].s === '=' && fold){
        var j = i; while (j < D.length && D[j].s === '=') j++;
        var a = i === 0 ? 0 : 2, z = j === D.length ? 0 : 2;
        if (j - i > a + z + 2){
          for (var p = i; p < i + a; p++) h += line(D[p]);
          h += '<div class="nnr-skip">⋯ 같은 줄 ' + (j - i - a - z) + '개</div>';
          for (p = j - z; p < j; p++) h += line(D[p]);
          i = j; continue;
        }
      }
      h += line(D[i++]);
    }
    return h;
  }
  function line(l){ return '<div class="nnr-l' + (l.s === '+' ? ' p' : l.s === '-' ? ' m' : '') + '"><i aria-hidden="true">' + (l.s === '+' ? '+' : l.s === '-' ? '−' : '') + '</i><span>' + esc(l.t) + '</span></div>'; }

  function act(a, v){
    if (a === 'x'){ shut(); return; }
    if (a === 'f'){ st.f = v; st.n = 40; paint(); }
    else if (a === 'more'){ st.n += 80; var y = box.querySelector('.nnr-body').scrollTop; paint(); box.querySelector('.nnr-body').scrollTop = y; }
    else if (a === 'one'){ st.y = v; st.v = 0; st.top = box.querySelector('.nnr-body').scrollTop; paint(); }
    else if (a === 'back'){ st.y = ''; paint(); box.querySelector('.nnr-body').scrollTop = st.top || 0; }
    else if (a === 'v'){ st.v = +v; var s = box.querySelector('.nnr-body').scrollTop; paint(); box.querySelector('.nnr-body').scrollTop = s; }
    else if (a === 'go') go();
    else if (a === 'pick'){ var q = v.split('|'); st.pick[q[0]] = st.pick[q[0]] === q[1] ? '' : q[1]; var s2 = box.querySelector('.nnr-body').scrollTop; paintDates(); box.querySelector('.nnr-body').scrollTop = s2; }
    else if (a === 'save') saveDates();
  }
  function go(){
    var x = cur(); if (!x || st.busy) return;
    var v = x.vs[st.v]; st.busy = true;
    var b = box.querySelector('.nnr-go'); b.disabled = true; b.textContent = '되살리는 중';
    var one = { t:v.r && x.t && (x.t === 'cv' || x.t === 'jn') ? x.t : IDX[x.y].t, r:v.r, i:v.i }, my = seq;
    revive(x.y, one).then(function(res){
      if (st) st.busy = false;
      if (!res.ok){ toast(esc(res.why), { kind:'del' }); if (my === seq && box) paint(); return; }
      toast('✓ \'' + esc(x.title) + '\' 글을 되살렸어요' + (res.moved ? ' · 경제 노트에 넣었어요' : ''), { undo:function(){ toast(res.undo() ? '↩ 되살리기 전으로 돌려놓았어요' : '돌려놓지 못했어요'); if (st && box) paint(); } });
      if (my !== seq || !box) return;
      if (st.solo) shut(); else { st.y = ''; paint(); box.querySelector('.nnr-body').scrollTop = st.top || 0; }
    });
  }

  /* ── 매매 날짜 ── */
  function openDates(){ shell('매매 날짜 살펴보기'); st = { pick:{} }; seq++; paintDates(); }
  function num(v){ var P = window.__nnPos; return P ? P.num(v) : null; }
  function tradeTxt(j){
    var kr = (j.ccy || (window.__nnPos ? window.__nnPos.ccyOf(j.asset) : 'USD')) === 'KRW', p = num(j.price), q = num(j.qty);
    return [j.asset || '종목 미상', ACT[j.action] || '', p == null ? '' : (kr ? '₩' : '$') + p.toLocaleString('en-US'), q > 0 ? q.toLocaleString('ko-KR') + '주' : ''].filter(Boolean).join(' ');
  }
  function paintDates(){
    var L = early(), n = L.filter(function(x){ return st.pick[x.j.id]; }).length;
    var h = head('매매 날짜 살펴보기') + '<div class="nnr-body">';
    if (!L.length) h += '<div class="nnr-empty"><b>살펴볼 매매 기록이 없어요</b>날짜가 하루 이르게 들어갔을 만한 기록이 이 기기에 남아 있지 않아요.</div>';
    else {
      h += '<div class="nnr-say">12월 26일까지는 오전 9시 전에 매매를 적으면 날짜가 하루 이르게 들어갔어요. 아래 <b>' + L.length + '건</b>이 그럴 수 있어요. 전날 하신 매매를 아침에 적으신 것이면 지금 날짜가 맞아요.</div>';
      L.forEach(function(x){
        function b(k, day, sub){ var on = st.pick[x.j.id] === k; return '<button type="button" class="nnr-v' + (on ? ' on' : '') + '" data-a="pick" data-v="' + esc(x.j.id) + '|' + k + '" aria-pressed="' + on + '"><b>' + esc(dayTxt(day)) + '</b><span>' + sub + '</span></button>'; }
        h += '<div class="nnr-d"><b>' + esc(tradeTxt(x.j)) + '</b><p>' + esc(dayTxt(x.to)) + ' ' + esc(hm(x.at)) + '에 적으셨어요' + ((x.j.why || [])[0] ? '. ' + esc(x.j.why[0]) : '') + '</p><div class="nnr-two">' + b('keep', x.from, '지금 날짜가 맞아요') + b('move', x.to, '이 날짜로 바꿔요') + '</div></div>';
      });
    }
    h += '</div>';
    if (L.length) h += '<div class="nnr-foot"><p>고르신 것만 저장해요. 안 고른 것은 그대로 두고 다음에 다시 보여 드려요.</p><button type="button" class="nnr-go" data-a="save"' + (n ? '' : ' disabled') + '>' + (n ? '고른 ' + n + '건 저장' : '날짜를 골라 주세요') + '</button></div>';
    box.innerHTML = h; bind();
  }
  function saveDates(){
    var J = window.__nnJournal, moved = [], kept = [];
    if (!J || frozen(JK)){ toast('지금은 기록을 받아 오는 중이에요. 잠시 뒤에 다시 눌러 주세요', { kind:'del' }); return; }
    early().forEach(function(x){
      var p = st.pick[x.j.id]; if (!p) return;
      if (p === 'move'){ if (J.update(x.j.id, { date:x.to })) moved.push([x.j.id, x.from]); }
      else if (J.update(x.j.id, { dOk:1 })) kept.push(x.j.id);
    });
    st.pick = {}; redraw();
    toast('✓ ' + [moved.length ? moved.length + '건의 날짜를 바꿨어요' : '', kept.length ? kept.length + '건은 그대로 뒀어요' : ''].filter(Boolean).join(', '), { undo:function(){
      moved.forEach(function(m){ J.update(m[0], { date:m[1] }); }); kept.forEach(function(id){ J.update(id, { dOk:undefined }); });
      toast('↩ 저장하기 전으로 돌려놓았어요'); redraw();
    } });
  }
  function redraw(){ if (box && st && st.pick) paintDates(); try { if (window.__nnJnRender) window.__nnJnRender(); } catch(e) {} }

  window.__nnRecords = { open:open, openNote:openNote, openDates:openDates, early:early, scan:scan, items:items, revive:revive, close:shut, diff:diff, linesOf:linesOf };
})();
