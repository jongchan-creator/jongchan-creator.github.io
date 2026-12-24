/* ══════════════════════════════════════════════════════════════════════
   NEWNORMAL — 자동 백업과 내보내기 알림 (nn-backup.js)

   왜 만들었나
     클라우드 동기화를 고쳤지만, 그것으로 "절대 안 날아간다"가 되지는 않는다.
     Firestore 는 백업이 아니라 거울이다 — 이전 버전을 보관하지 않는다.
     잘못된 내용이 올라가면 그게 전부다.
     localStorage 도 브라우저 것이라 언제든 지워질 수 있다.

     그래서 방어를 세 겹으로 둔다.
       ① 올리기 직전 안전장치  → index.html 동기화 블록에 있음
                                  (내용이 절반 넘게 줄면 클라우드 사본부터 뜸)
       ② 하루 한 번 자동 스냅샷 → 이 파일. IndexedDB 에 30일치를 굴린다
       ③ 파일 내보내기 알림     → 이 파일. 30일 넘으면 조용히 한 줄
       ④ 백업 파일 불러오기    → 이 파일(2026-12-16). 기본은 '합치기' — 이 기기 것은 두고 파일에만 있는 것을 더함
                                  (nn-core importData 가 파일을 읽은 뒤 __nnBackup.askImport 로 넘긴다)

     ②는 브라우저 안이라 '사이트 데이터 삭제'에는 같이 지워진다.
     브라우저 밖으로 나가는 것은 ③ 뿐이므로, 그것만이 진짜 백업이다.
     그래서 알림을 지우기 어렵게 만들지는 않되, 사라지지도 않게 한다.

   로딩 순서: … → nn-diary.js → nn-backup.js   (맨 마지막)
   ══════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if(window.__nnBackup) return;

  var AUTO_KEY   = 'nn_auto_snap_v1';    /* {last:'YYYY-MM-DD', keys:[...]} */
  var EXPORT_KEY = 'nn_last_export_v1';  /* 마지막 파일 내보내기 시각(ms) */
  var HIDE_KEY   = 'nn_export_hide_v1';  /* 알림 잠시 접어두기 */
  var KEEP       = 30;                   /* 자동 스냅샷 보관 일수 */
  var REMIND_DAYS = 30;

  function ymdLocal(d){ d = d || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth()+1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }   /* 이 기기의 날짜 — toISOString 은 UTC 라 한국 0~9시에 어제가 됐다 (2026-12-24 · §0-BX) */
  function today(){ return ymdLocal(); }
  function readMap(k){
    try{ var o = JSON.parse(localStorage.getItem(k) || '{}');
         return (o && typeof o === 'object') ? o : {}; }catch(e){ return {}; }
  }
  function writeMap(k, o){ try{ localStorage.setItem(k, JSON.stringify(o)); }catch(e){} }

  /* ══════════════════════════════════════════════════════
     IndexedDB — nn-core 가 열어 둔 계층을 그대로 쓴다
     ══════════════════════════════════════════════════════ */
  function store(mode){
    if(!window.__nnBigStore || !window.__nnBigStore.open) return Promise.reject(new Error('저장 계층 없음'));
    return window.__nnBigStore.open().then(function(db){
      return db.transaction('blobs', mode).objectStore('blobs');
    });
  }
  function del(key){
    return store('readwrite').then(function(os){
      return new Promise(function(res){
        var q = os.delete(key);
        q.onsuccess = function(){ res(true); };
        q.onerror = function(){ res(false); };
      });
    }).catch(function(){ return false; });
  }

  /* ══════════════════════════════════════════════════════
     ② 하루 한 번 자동 스냅샷
     ══════════════════════════════════════════════════════ */
  function collect(){
    var data = {}, n = 0;
    try{
      for(var i=0;i<localStorage.length;i++){
        var k = localStorage.key(i);
        if(!k || k.indexOf('nn_') !== 0) continue;
        if(k === 'nn_db_pin') continue;                 /* 보호 PIN 은 담지 않는다 */
        if(k === AUTO_KEY || k === HIDE_KEY) continue;  /* 살림살이 키는 제외 */
        data[k] = localStorage.getItem(k);
        n++;
      }
    }catch(e){}
    return { data:data, count:n };
  }

  function bytesOf(data){
    var b = 0;
    Object.keys(data).forEach(function(k){ b += (data[k] || '').length; });
    return b;
  }

  /* 스냅샷 한 장 뜨기 — 키를 받는다.
     ⚠ 되돌리기 직전 스냅샷이 '오늘 자동 스냅샷'과 같은 키를 쓰면
        복구하려던 그 백업을 망가진 현재 상태로 덮어쓴다.
        그래서 용도별로 키를 분리한다. (실제로 한 번 터졌다) */
  function takeSnapshot(key, kind){
    var c = collect();
    if(c.count < 3) return Promise.resolve(false);   /* 사실상 비어 있으면 뜨지 않는다 */
    var t = today();
    return window.__nnBigStore.put(key, {
      at: new Date().toISOString(), date: t, kind: kind || 'auto',
      count: c.count, bytes: bytesOf(c.data), data: c.data
    }).then(function(){
      var st = readMap(AUTO_KEY);
      var keys = (st.keys || []).filter(function(k){ return k !== key; }).concat(key);
      var drop = keys.slice(0, Math.max(0, keys.length - KEEP));
      keys = keys.slice(-KEEP);
      writeMap(AUTO_KEY, { last:(kind === 'auto' ? t : st.last), keys:keys });
      return Promise.all(drop.map(del)).then(function(){
        console.log('[backup] 스냅샷 저장(' + key + ') — ' + c.count + '개 항목 · '
                    + Math.round(bytesOf(c.data)/1024) + 'KB · 보관 ' + keys.length + '장');
        return true;
      });
    }).catch(function(e){
      console.warn('[backup] 스냅샷 실패:', e && e.message);
      return false;
    });
  }

  /* 하루 한 번 — 날짜를 키로 (같은 날 여러 번 떠도 한 장) */
  function snapshotToday(force){
    var st = readMap(AUTO_KEY), t = today();
    if(!force && st.last === t) return Promise.resolve(false);
    return takeSnapshot('auto_' + t, 'auto');
  }

  /* 되돌리기 직전 — 별도 키. 자동 스냅샷을 건드리지 않는다 */
  function snapshotBefore(){
    return takeSnapshot('pre_' + Date.now(), 'pre');
  }

  /* ══════════════════════════════════════════════════════
     보기 · 되돌리기 (콘솔에서 사용)
     ══════════════════════════════════════════════════════ */
  function list(){
    var st = readMap(AUTO_KEY);
    var keys = (st.keys || []).slice().reverse();
    return Promise.all(keys.map(function(k){
      return window.__nnBigStore.get(k).then(function(r){
        return r ? { key:k, date:r.date, 종류:(r.kind==='pre'?'되돌리기 직전':'자동'), 항목수:r.count,
                     크기:Math.round((r.bytes||0)/1024) + 'KB', 시각:r.at } : null;
      }).catch(function(){ return null; });
    })).then(function(rows){
      rows = rows.filter(Boolean);
      try{ console.table(rows); }catch(e){ console.log(rows); }
      return rows;
    });
  }

  function restore(key){
    if(!key) { console.warn('[backup] 되돌릴 날짜를 지정하세요. 예: __nnBackupRestore("auto_2026-08-18")'); return Promise.resolve(false); }
    return window.__nnBigStore.get(key).then(function(rec){
      if(!rec || !rec.data){ console.warn('[backup] 그런 백업이 없습니다:', key); return false; }
      /* 되돌리기 전에 지금 상태부터 뜬다 — 되돌리기 자체가 사고일 수도 있다 */
      return snapshotBefore().then(function(){
        var n = 0, done = [];
        var skip = window.__nnLocalOnlyKeys || {};
        Object.keys(rec.data).forEach(function(k){
          /* 기기 장부(동기화 · 백업이 적어 두는 칸)는 되돌리지 않는다.
             그것까지 옛 값이 되면 되돌린 기록이 '아직 안 올라간 변경'으로 표시되지 않아,
             다음 접속 때 클라우드의 내용이 되돌린 것을 다시 덮어쓴다. */
          if(skip[k]) return;
          try{ localStorage.setItem(k, rec.data[k]); n++; done.push(k); }catch(e){}
        });
        /* 되돌린 칸을 얼린다 — 이 창의 메모리는 되돌리기 전 내용이라,
           새로고침 전에 무언가 저장되면 방금 되돌린 것을 다시 덮어쓴다. 그래서 곧바로 새로고침한다. */
        if(window.__nnMarkRestored) window.__nnMarkRestored(done);
        if(window.__nnFreeze) window.__nnFreeze(done);
        console.log('[backup] ' + rec.date + ' 상태로 되돌렸습니다 — ' + n + '개 항목. 곧 새로고침됩니다.');
        if(window.__nnToast) window.__nnToast('✓ ' + rec.date + ' 백업으로 되돌렸습니다 — 곧 새로고침됩니다');
        setTimeout(function(){ try{ location.reload(); }catch(e){} }, 1400);
        return true;
      });
    }).catch(function(e){ console.warn('[backup] 되돌리기 실패:', e); return false; });
  }

  /* ══════════════════════════════════════════════════════
     ③ 파일 내보내기 알림
     ══════════════════════════════════════════════════════ */
  function lastExport(){
    try{ var v = Number(localStorage.getItem(EXPORT_KEY) || 0); return isNaN(v) ? 0 : v; }catch(e){ return 0; }
  }
  function daysSinceExport(){
    var t = lastExport();
    if(!t) return null;                       /* 한 번도 없음 */
    return Math.floor((Date.now() - t) / 86400000);
  }
  function stampExport(){
    try{ localStorage.setItem(EXPORT_KEY, String(Date.now())); }catch(e){}
    hideBar();
    if(window.__nnToast) window.__nnToast('✓ 백업 파일을 내려받았습니다 · 바탕화면처럼 동기화되는 곳에 두세요');
  }

  /* 기존 내보내기에 시각 기록을 붙인다 (원래 동작은 그대로) */
  function hookExport(){
    try{
      var K = window.KnowledgeNotes;
      if(!K || typeof K.exportData !== 'function' || K.exportData.__nnStamped) return false;
      var orig = K.exportData;
      var wrapped = function(){
        var r = orig.apply(this, arguments);
        stampExport();
        return r;
      };
      wrapped.__nnStamped = true;
      K.exportData = wrapped;
      return true;
    }catch(e){ return false; }
  }

  function snoozed(){
    try{
      var v = Number(localStorage.getItem(HIDE_KEY) || 0);
      return v && (Date.now() - v) < 7*86400000;   /* 7일간 접어둠 */
    }catch(e){ return false; }
  }
  function hideBar(){
    var el = document.getElementById('nnExportBar');
    if(el) el.remove();
  }

  function injectCss(){
    if(document.getElementById('nnBackupCss')) return;
    var CSS = [
    '#nnExportBar{display:flex;align-items:center;gap:12px;flex-wrap:wrap;',
    '  padding:11px 15px;margin-bottom:14px;border-radius:11px;',
    '  background:rgba(201,169,110,.09);border:1px solid rgba(201,169,110,.28);',
    '  font-family:\'Pretendard\',sans-serif}',
    '#nnExportBar .eb-t{font-size:12.5px;color:rgba(240,237,230,.82);flex:1;min-width:180px;line-height:1.6}',
    '#nnExportBar .eb-t b{color:#e0c389;font-weight:700}',
    '#nnExportBar .eb-go{font-size:11.5px;font-weight:700;color:#1a1410;flex:none;',
    '  background:linear-gradient(135deg,#e8d4a8,#c9a96e);border:0;border-radius:8px;',
    '  padding:8px 15px;cursor:pointer;transition:.15s}',
    '#nnExportBar .eb-go:hover{filter:brightness(1.08)}',
    '#nnExportBar .eb-x{font-size:11px;color:rgba(255,255,255,.35);background:transparent;',
    '  border:0;cursor:pointer;padding:6px 4px;flex:none}',
    '#nnExportBar .eb-x:hover{color:rgba(255,255,255,.7)}',
    'html.nn-bgmode-hero:not(.nn-bgscroll-dark) #nnExportBar{',
    '  background:rgba(138,106,36,.07)!important;border-color:rgba(138,106,36,.3)!important}',
    'html.nn-bgmode-hero:not(.nn-bgscroll-dark) #nnExportBar .eb-t{color:var(--lp-ink2)!important}',
    'html.nn-bgmode-hero:not(.nn-bgscroll-dark) #nnExportBar .eb-t b{color:var(--lp-brass)!important}',
    '@media (max-width:560px){ #nnExportBar{padding:10px 12px} #nnExportBar .eb-t{font-size:12px} }'
    ].join('');
    var s = document.createElement('style');
    s.id = 'nnBackupCss'; s.textContent = CSS;
    document.head.appendChild(s);
  }

  function renderBar(){
    hideBar();
    if(snoozed()) return;

    var c = collect();
    if(c.count < 5) return;                    /* 지킬 게 별로 없으면 조용히 */

    var d = daysSinceExport();
    var msg;
    if(d === null){
      msg = '아직 <b>파일 백업</b>을 한 번도 받지 않으셨습니다. '
          + '클라우드는 거울이라 이전 버전을 보관하지 않습니다.';
    } else if(d >= REMIND_DAYS){
      msg = '마지막 파일 백업이 <b>' + d + '일 전</b>입니다. 한 번 내려받아 두세요.';
    } else return;

    var desk = document.querySelector('.daily-desk');
    if(!desk) return;

    injectCss();
    var bar = document.createElement('div');
    bar.id = 'nnExportBar';
    bar.innerHTML = '<span class="eb-t">' + msg + '</span>'
      + '<button type="button" class="eb-go">백업 파일 내려받기</button>'
      + '<button type="button" class="eb-x" title="7일 뒤에 다시 알림">나중에</button>';
    desk.insertBefore(bar, desk.firstChild);

    bar.querySelector('.eb-go').onclick = function(){
      try{
        if(window.dbLock) window.dbLock('export');
        else if(window.KnowledgeNotes) window.KnowledgeNotes.exportData();
      }catch(e){}
    };
    bar.querySelector('.eb-x').onclick = function(){
      try{ localStorage.setItem(HIDE_KEY, String(Date.now())); }catch(e){}
      hideBar();
    };
  }

  /* ══════════════════════════════════════════════════════
     ④ 백업 파일 불러오기 — 합치기 (2026-12-16 · §0-AZ 3단계)

     예전에는 파일 속 칸으로 이 기기의 같은 칸을 통째로 덮었다.
     그래서 백업을 받은 뒤 쓴 글 · 단어가 복구 한 번에 사라졌다(노트는 칸 하나라 통째로).
     이제 기본은 '합치기' — 이 기기에 있는 것은 그대로 두고, 파일에만 있는 것을 더한다.
       · 이 기기에 없는 칸            → 파일 것
       · 목록(노트 · 단어 · 논거 …)    → 같은 글(id)은 이 기기 것, 파일에만 있는 글을 더한다
                                         (id 가 없는 목록은 name → label → 내용 전체로 같은 것을 가린다)
       · 날짜 · 종목처럼 이름표가 붙은 묶음 → 없는 이름표만 더한다(같은 이름표는 이 기기 것)
       · 글자 · 숫자 · 설정 하나짜리    → 이 기기 것
       · 지운 예시 글 표시(_seedGone)   → 합집합 — 지운 예시가 되살아나지 않게
     '통째로 덮어쓰기'도 고를 수 있다(예전 방식 — 예전 상태로 돌아가고 싶을 때).
     어느 쪽이든 먼저 지금 상태를 '되돌리기 직전' 스냅샷으로 떠 둔다.
     ⚠ 이 기기에서 지운 글이 파일에는 남아 있으면 합치기로 다시 나타난다 — 파일을 일부러 불러온 것이므로 '되살린 것'으로 본다.
       2026-12-22 (§0-BQ): 그렇게 돌아온 글은 다른 기기의 지운 표시(_gone)가 다시 없애지 못한다(__nnMarkRestored 가 적는다).
     2026-12-23 (§0-BT): 기기끼리의 동기화는 같은 글이면 '나중에 고친 쪽'을 남기지만, 파일 합치기는 그대로 '이 기기 것'이다.
       '통째로 덮어쓰기'로 바뀐 글은 지금 고친 것으로 적어, 다른 기기의 글이 되돌린 것을 다시 덮지 못하게 한다.
     ══════════════════════════════════════════════════════ */
  function isObj(v){ return !!v && typeof v === 'object' && !Array.isArray(v); }
  function idOf(el){
    if(isObj(el)){
      if(el.id !== undefined && el.id !== null && el.id !== '') return 'i:' + el.id;
      if(typeof el.name === 'string') return 'n:' + el.name;
      if(typeof el.label === 'string') return 'l:' + el.label;
    }
    try{ return 'j:' + JSON.stringify(el); }catch(e){ return 'j:' + String(el); }
  }
  /* 목록 합치기 — L 은 그대로 두고 뒤에 B 에만 있는 것을 붙인다. gone: 넣지 않을 id */
  function mergeArr(L, B, st, gone){
    var seen = {}, out = L.slice(), n = 0;
    L.forEach(function(x){ seen[idOf(x)] = 1; });
    B.forEach(function(x){
      var k = idOf(x);
      if(seen[k]) return;
      if(gone && isObj(x) && x.id !== undefined && gone[x.id]) return;
      seen[k] = 1; out.push(x); n++;
    });
    st.items += n;
    /* 단어 복습 기록처럼 [id, 시각 ms, …] 줄이면 시각 순으로 */
    if(n && out.length && out.every(function(r){ return Array.isArray(r) && typeof r[1] === 'number'; })){
      out.sort(function(a, b){ return a[1] - b[1]; });
    }
    return out;
  }
  /* lim: 몇 겹까지 이름표를 더할지. 보통 1(맨 바깥 이름표만), 노트 칸은 2(그룹 › 종목 메모 holdIntel 의 종목까지) */
  function mergeVal(L, B, depth, st, gone, lim){
    if(L === undefined || L === null) return B;
    if(Array.isArray(L) && Array.isArray(B)) return mergeArr(L, B, st, gone);
    if(isObj(L) && isObj(B)){
      if(depth >= lim) return L;                /* 이름표 하나의 속(하루치 일기 · 종목 한 칸)은 섞지 않는다 */
      Object.keys(B).forEach(function(k){
        if(k === '_seedGone' || k === '_gone') return;
        if(!(k in L)){ L[k] = B[k]; st.items++; }
        else L[k] = mergeVal(L[k], B[k], depth + 1, st, gone, lim);
      });
      return L;
    }
    return L;
  }
  /* 칸 하나 합치기 — 결과 글자와 무엇을 했는지 */
  function mergeKey(k, lraw, braw){
    var st = { items:0 };
    if(lraw === null || lraw === undefined) return { v:braw, how:'new', items:0 };
    if(lraw === braw) return { v:lraw, how:'same', items:0 };
    var L, B;
    try{ L = JSON.parse(lraw); B = JSON.parse(braw); }catch(e){ return { v:lraw, how:'keep', items:0 }; }
    if(L === null || typeof L !== 'object' || B === null || typeof B !== 'object') return { v:lraw, how:'keep', items:0 };
    if(Array.isArray(L) !== Array.isArray(B)) return { v:lraw, how:'keep', items:0 };
    var gone = null;
    if(isObj(L) && isObj(B) && (Array.isArray(L._seedGone) || Array.isArray(B._seedGone))){
      gone = {};
      [L._seedGone, B._seedGone].forEach(function(a){ if(Array.isArray(a)) a.forEach(function(id){ gone[id] = 1; }); });
      L._seedGone = Object.keys(gone);
      /* 이 기기에 남아 있는 지운 예시도 그대로 둔다(이 기기 것을 건드리지 않음) — 파일 쪽만 거른다 */
    }
    var out = mergeVal(L, B, 0, st, gone, k === 'nn_knowledge_vault_v2' ? 2 : 1);
    /* 지운 표시는 양쪽을 모은다 — 개수에는 넣지 않는다 (§0-BQ) */
    if(window.__nnGone && isObj(L) && isObj(B) && (Array.isArray(L._gone) || Array.isArray(B._gone))){
      out._gone = window.__nnGone.toArr(window.__nnGone.toMap(L._gone, B._gone));
    }
    var v = JSON.stringify(out);
    return { v:v, how:(st.items ? 'merged' : 'keep'), items:st.items };
  }
  /* 지도 둘(이 기기 · 파일)을 받아 쓸 것만 돌려준다 — 저장소는 건드리지 않음(시험용으로도 씀) */
  function mergeMaps(local, file){
    var write = {}, rep = { fresh:0, merged:0, items:0, kept:0, same:0, notes:0 };
    var skip = window.__nnLocalOnlyKeys || {};
    Object.keys(file).forEach(function(k){
      if(k === 'nn_db_pin' || skip[k] || k.indexOf('nn_') !== 0) return;
      if(typeof file[k] !== 'string') return;
      var r = mergeKey(k, local[k] === undefined ? null : local[k], file[k]);
      if(r.how === 'new'){ write[k] = r.v; rep.fresh++; }
      else if(r.how === 'merged'){ write[k] = r.v; rep.merged++; rep.items += r.items; if(k === 'nn_knowledge_vault_v2') rep.notes = r.items; }
      else if(r.how === 'same') rep.same++;
      else rep.kept++;
    });
    return { write:write, report:rep };
  }
  function localMap(keys){
    var m = {};
    keys.forEach(function(k){ try{ var v = localStorage.getItem(k); if(v !== null) m[k] = v; }catch(e){} });
    return m;
  }
  /* 아주 옛 백업은 값이 글자가 아니라 객체로 들어 있다 — 글자로 맞춘다(예전에는 '[object Object]' 로 깨졌다) */
  function normMap(map){
    var m = {};
    Object.keys(map || {}).forEach(function(k){
      var v = map[k];
      if(typeof v === 'string') m[k] = v;
      else if(v !== null && typeof v === 'object'){ try{ m[k] = JSON.stringify(v); }catch(e){} }
    });
    return m;
  }
  /* 저장 · 얼리기 · 새로고침 — mode: 'merge' | 'replace' */
  function applyImport(map, mode){
    map = normMap(map);
    var keys = Object.keys(map);
    var plan;
    if(mode === 'replace'){
      var w = {}, skip = window.__nnLocalOnlyKeys || {};
      keys.forEach(function(k){ if(k !== 'nn_db_pin' && !skip[k] && typeof map[k] === 'string') w[k] = map[k]; });
      plan = { write:w, report:{ replaced:Object.keys(w).length } };
    } else plan = mergeMaps(localMap(keys), map);
    return Promise.resolve(snapshotBefore()).catch(function(){}).then(function(){
      var ok = 0, fail = 0, done = [];
      Object.keys(plan.write).forEach(function(k){
        try{ localStorage.setItem(k, plan.write[k]); ok++; done.push(k); }catch(e){ fail++; }
      });
      if(window.__nnMarkRestored) window.__nnMarkRestored(done, mode !== 'replace');
      if(window.__nnFreeze) window.__nnFreeze(done);
      plan.report.ok = ok; plan.report.fail = fail;
      return plan.report;
    });
  }
  function reportText(r, mode){
    if(mode === 'replace') return '✓ ' + (r.ok || 0) + '개 항목을 파일 내용으로 바꿨습니다 — 곧 새로고침됩니다';
    if(!r.ok) return '✓ 이 기기에 이미 다 있습니다 — 바뀐 것 없음';
    var p = [];
    if(r.notes) p.push('노트 ' + r.notes + '개');
    if(r.items - (r.notes || 0) > 0) p.push('기록 ' + (r.items - (r.notes || 0)) + '개');
    if(r.fresh) p.push('새 칸 ' + r.fresh + '개');
    return '✓ 합쳤습니다 — ' + (p.join(' · ') || '바뀐 칸 ' + r.ok + '개') + ' 더함 · 곧 새로고침됩니다';
  }
  function escH(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  /* 고르는 창 — nn-modules 의 확인 창 모양(.bga-ov · .nnd-*)을 그대로 쓴다 */
  function askImport(map, info){
    info = info || {};
    var n = Object.keys(map).length;
    var ov = document.createElement('div');
    ov.className = 'bga-ov nnd-ov nnb-imp';
    ov.innerHTML = '<div class="bga-card nnd-card">'
      + '<div class="bga-head"><span class="bga-ic">📂</span><div>'
      + '<div class="bga-title">백업 파일을 어떻게 넣을까요?</div>'
      + '<div class="bga-sub">' + escH('백업 시점: ' + (info.when || '날짜 미상') + ' · ' + n + '개 항목 (형식 v' + (info.ver || 1) + ')') + '</div>'
      + '</div></div>'
      + '<label class="nnb-opt"><input type="radio" name="nnbImp" value="merge" checked><span><b>합치기 (권장)</b>'
      + '<em>이 기기에 있는 글 · 기록은 그대로 두고, 파일에만 있는 것을 더합니다. 같은 글은 이 기기 것을 남깁니다.</em></span></label>'
      + '<label class="nnb-opt"><input type="radio" name="nnbImp" value="replace"><span><b>통째로 덮어쓰기</b>'
      + '<em>파일에 든 칸을 파일 내용으로 바꿉니다. 그 뒤에 이 기기에서 쓴 글은 사라집니다(예전 방식).</em></span></label>'
      + '<div class="nnd-note">어느 쪽이든 지금 상태를 \'되돌리기 직전\' 백업으로 먼저 떠 둡니다(설정 › 데이터에서 되돌릴 수 있음).</div>'
      + '<div class="bga-btns"><button type="button" class="bga-btn bga-cancel">취소</button>'
      + '<button type="button" class="bga-btn bga-save">넣기</button></div>'
      + '</div>';
    if(!document.getElementById('nnbImpCss')){
      var css = document.createElement('style'); css.id = 'nnbImpCss';
      css.textContent = '.nnb-imp .nnb-opt{display:flex;gap:10px;align-items:flex-start;margin:10px 0 0;padding:11px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.12);cursor:pointer}'
        + '.nnb-imp .nnb-opt:has(input:checked){border-color:rgba(201,169,110,.7);background:rgba(201,169,110,.08)}'
        + '.nnb-imp .nnb-opt input{margin-top:3px;accent-color:#c9a96e}'
        + '.nnb-imp .nnb-opt b{display:block;font-size:14px}'
        + '.nnb-imp .nnb-opt em{display:block;font-style:normal;font-size:12.5px;opacity:.72;line-height:1.5;margin-top:2px}'
        + '.nnb-imp .nnd-note{margin-top:12px}';
      document.head.appendChild(css);
    }
    document.body.appendChild(ov);
    var closed = false;
    function close(){ if(closed) return; closed = true; ov.classList.remove('show'); setTimeout(function(){ if(ov.parentNode) ov.remove(); }, 220); }
    ov.querySelector('.bga-cancel').onclick = close;
    ov.addEventListener('click', function(e){ if(e.target === ov) close(); });
    ov.addEventListener('keydown', function(e){ if(e.key === 'Escape'){ e.preventDefault(); close(); } });
    ov.querySelector('.bga-save').onclick = function(){
      var r = ov.querySelector('input[name="nnbImp"]:checked');
      var mode = (r && r.value === 'replace') ? 'replace' : 'merge';
      close();
      if(window.__nnToast) window.__nnToast('지금 상태를 먼저 한 장 떠 두는 중…');
      applyImport(map, mode).then(function(rep){
        var msg = reportText(rep, mode);
        if(rep.fail) msg = (rep.ok || 0) + '개 넣음 · ' + rep.fail + '개 실패 (저장 공간 부족)';
        if(window.__nnToast) window.__nnToast(msg, rep.fail ? { kind:'del' } : undefined);
        if(mode === 'merge' && !rep.ok) return;          /* 바뀐 것이 없으면 새로고침하지 않는다 */
        setTimeout(function(){ try{ location.reload(); }catch(e){} }, rep.fail ? 2600 : 1600);
      });
    };
    requestAnimationFrame(function(){ ov.classList.add('show'); });
    setTimeout(function(){ try{ ov.querySelector('.bga-save').focus(); }catch(e){} }, 60);
  }

  /* ══════════════════════════════════════════════════════
     시작
     ══════════════════════════════════════════════════════ */
  function boot(){
    /* 앱이 자리 잡은 뒤에 — 첫 화면을 방해하지 않는다 */
    setTimeout(function(){
      hookExport();
      snapshotToday(false);
      renderBar();
    }, 4000);
    /* 지식 노트가 늦게 뜨는 경우가 있어 한 번 더 시도 */
    setTimeout(hookExport, 9000);
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.__nnBackup = {
    snapshot: function(){ return snapshotToday(true); },
    before: snapshotBefore,      /* 큰 변화 직전에 지금 상태를 한 장 (nn-core save 의 축소 감지가 쓴다) */
    list: list, restore: restore,
    daysSinceExport: daysSinceExport,
    refreshBar: renderBar,
    /* 백업 파일 불러오기 — 합치기 (§0-AZ 3단계) */
    askImport: askImport, applyImport: applyImport, mergeMaps: mergeMaps
  };
  window.__nnBackupList    = list;
  window.__nnBackupRestore = restore;
})();
