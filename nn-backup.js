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

                                  2026-12-28(§0-CF): 넣기 전에 더해질 것 · 바뀔 것 · 사라질 것을 이름까지 먼저 보여 준다(preview)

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
  function stampExport(r){
    try{ localStorage.setItem(EXPORT_KEY, String(Date.now())); }catch(e){}
    hideBar();
    if(window.__nnToast) window.__nnToast(r && r.cut ? '✓ 백업 파일을 내려받았습니다 · 연결 키 ' + r.cut + '개는 넣지 않았어요' : '✓ 백업 파일을 내려받았습니다 · 바탕화면처럼 동기화되는 곳에 두세요');
  }

  /* 기존 내보내기에 시각 기록을 붙인다 (원래 동작은 그대로) */
  function hookExport(){
    try{
      var K = window.KnowledgeNotes;
      if(!K || typeof K.exportData !== 'function' || K.exportData.__nnStamped) return false;
      var orig = K.exportData;
      var wrapped = function(){
        var r = orig.apply(this, arguments);
        stampExport(r);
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
  /* ══════════════════════════════════════════════════════
     넣기 전에 미리 보기 (2026-12-28 · §0-CF)

     '합치기'와 '통째로 덮어쓰기'가 무엇을 하는지 글로만 적혀 있어, 눌러 봐야 알 수 있었다.
     이제 넣은 뒤의 모습을 저장소를 건드리지 않고 먼저 셈해(mergeMaps · 덮어쓸 지도) 지금과 견준다.
       add 더해질 것 · chg 바뀔 것 · del 사라질 것 · keep 파일과 내용이 다르지만 이 기기 것을 남기는 것(합치기)
     · 글 하나 · 종목 하나 · 매매 한 건을 하나로 센다. 저장 칸(키) 수가 아니다.
     · 같은 글인지는 합치기와 같은 기준(idOf). 바뀌었는지는 내용으로만 — 열어 본 때 · 복습 기록 · 시세는 바뀐 것으로 치지 않는다.
     · 화면 설정 · 받아 둔 값처럼 하나하나 볼 까닭이 없는 칸은 '설정'으로 묶어 수만 센다.
     · 연결 키는 값을 보여 주지 않는다. 몇 개인지만.
     ══════════════════════════════════════════════════════ */
  var NT = { books:'책', lexicon:'용어', economics:'경제 노트', media:'미디어', thesis:'생각 글', daily:'일기', stock:'종목 노트', holdIntel:'종목 메모' };
  var JA = { buy:'매수', add:'추가매수', trim:'일부매도', sell:'전량매도', hold:'그대로 둠', split:'분할' };
  function plain(s){ return String(s == null ? '' : s).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(); }
  function nm(){ var a = arguments; return function(x){ for (var i = 0; i < a.length; i++) if (isObj(x) && plain(x[a[i]])) return plain(x[a[i]]); return typeof x === 'string' ? x : '이름 없음'; }; }
  var LISTS = {
    nn_conviction_v1:['투자 논거', nm('title', 'asset')],
    nn_journal_v1:['매매 기록', function(x){ return [String(x.date || '').replace(/-/g, '.'), x.asset, JA[x.action]].filter(Boolean).join(' '); }],
    nn_watchlist_v1:['관심종목', function(x){ return String(x.sym || '').toUpperCase(); }], nn_dday_v1:['D-DAY', nm('t')],
    nn_hold_v2:['종목 분석 목록', nm('nm', 'tk')], nn_relations_v1:['맥락 연결', null], nn_diary_v1:['예전 일기', null], nn_review_v1:['분기 복기', null],
    nn_custom_tabs_v1:['만든 탭', nm('name')], nn_book_categories_v1:['책 분류', nm('name')], nn_thesis_tags_v1:['생각 글 태그', nm()], nn_bg_list_v1:['배경화면', nm('name')],
    nn_srs_log_v1:['단어 복습 기록', null], nn_wl_memo_v1:['관심종목 메모', null], nn_hub_v1:['홀딩스 허브', nm('name')], nn_apt_fav_v1:['아파트 즐겨찾기', nm('apt', 'name')],
    nn_tb_watch:['추적 종목', nm('sym')]
  };
  var ASSET = { stocks:['주식', nm('name', 'ticker')], assets:['현금 · 예금', nm('name', 'type')], debts:['대출', nm('name', 'type')], incomes:['소득', nm('name', 'type')], realty:['부동산', nm('name', 'addr', 'type')], divGoals:['배당 목표', nm('name')], snapshots:['순자산 기록', null] };
  /* 바뀐 것으로 치지 않는 칸 — 저절로 바뀌는 값 */
  var QUIET = { curPrice:1, divPerShare:1, led:1, ledo:1, updatedAt:1, mtime:1, collapsed:1 };
  function sig(x){
    if (!isObj(x)) return JSON.stringify(x);
    var ks = Object.keys(x).filter(function(k){ return !QUIET[k] && x[k] !== '' && x[k] !== null && x[k] !== undefined; }).sort();
    return ks.map(function(k){ return k + ':' + JSON.stringify(x[k]); }).join(',');
  }
  function noteSig(x){ var E = window.__nnGone; return E && E.hash && isObj(x) ? E.hash(x) : sig(x); }
  function preview(map, mode){
    map = normMap(map);
    var skip = window.__nnLocalOnlyKeys || {}, sec = window.__nnSecretKeys || {}, loc = localMap(Object.keys(map)), write, rows = {}, order = [], out;
    if (mode === 'replace'){ write = {}; Object.keys(map).forEach(function(k){ if (k !== 'nn_db_pin' && !skip[k] && k.indexOf('nn_') === 0) write[k] = map[k]; }); }
    else write = mergeMaps(copyMap(loc), map).write;
    out = { mode:mode, rows:order, add:0, chg:0, del:0, keep:0, set:0, keys:0, fileKeys:0 };
    function row(lb){ if (!rows[lb]){ rows[lb] = { lb:lb, add:[], chg:[], del:[], keep:[] }; order.push(rows[lb]); } return rows[lb]; }
    function put(lb, what, name){ row(lb)[what].push(name); out[what]++; }
    function idx(a){ var m = {}; a.forEach(function(x){ var k = idOf(x); if (!(k in m)) m[k] = x; }); return m; }
    /* L 지금 · A 넣은 뒤 · F 파일 */
    function arr(lb, nameOf, L, A, F, sg){
      L = Array.isArray(L) ? L : []; A = Array.isArray(A) ? A : []; F = Array.isArray(F) ? F : [];
      var l = idx(L), a = idx(A), f = idx(F); sg = sg || sig;
      function nam(x){ return nameOf ? nameOf(x) || '이름 없음' : ''; }
      Object.keys(a).forEach(function(k){ if (!(k in l)) put(lb, 'add', nam(a[k])); else if (sg(l[k]) !== sg(a[k])) put(lb, 'chg', nam(a[k])); });
      Object.keys(l).forEach(function(k){ if (!(k in a)) put(lb, 'del', nam(l[k])); else if (mode !== 'replace' && (k in f) && sg(l[k]) !== sg(f[k])) put(lb, 'keep', nam(l[k])); });
    }
    function dict(lb, L, A, F){
      L = isObj(L) ? L : {}; A = isObj(A) ? A : {}; F = isObj(F) ? F : {};
      Object.keys(A).forEach(function(k){ if (!(k in L)) put(lb, 'add', k); else if (sig(L[k]) !== sig(A[k])) put(lb, 'chg', k); });
      Object.keys(L).forEach(function(k){ if (!(k in A)) put(lb, 'del', k); else if (mode !== 'replace' && (k in F) && sig(L[k]) !== sig(F[k])) put(lb, 'keep', k); });
    }
    function pj(s){ try { return JSON.parse(s); } catch(e) { return undefined; } }
    Object.keys(map).sort(function(a, b){ return rank(a) - rank(b); }).forEach(function(k){
      if (k === 'nn_db_pin' || skip[k] || k.indexOf('nn_') !== 0) return;
      if (sec[k]){ if (map[k]){ out.fileKeys++; if ((k in write) && write[k] !== loc[k]) out.keys++; } return; }
      var lraw = loc[k], araw = (k in write) ? write[k] : lraw, L = pj(lraw), A = pj(araw), F = pj(map[k]);
      if (k === 'nn_knowledge_vault_v2'){
        var ts = {}, ct = {}; [L, A].forEach(function(v){ Object.keys(v || {}).forEach(function(t){ if (t.charAt(0) !== '_') ts[t] = 1; }); });
        try { (window.__nnCustomTabs ? window.__nnCustomTabs() : []).forEach(function(t){ if (t && t.id) ct[t.id] = t.name; }); } catch(e) {}
        (pj(map.nn_custom_tabs_v1) || []).forEach && (pj(map.nn_custom_tabs_v1) || []).forEach(function(t){ if (t && t.id && !ct[t.id]) ct[t.id] = t.name; });
        ['books', 'lexicon', 'economics', 'media', 'thesis', 'daily', 'stock'].concat(Object.keys(ts)).filter(function(t, i, a){ return ts[t] && a.indexOf(t) === i; }).forEach(function(t){
          var l = (L || {})[t], a = (A || {})[t], f = (F || {})[t];
          if (Array.isArray(l) || Array.isArray(a)) arr(NT[t] || ct[t] || '만든 탭', nm('title', 'nm', 'tk'), l, a, f, noteSig);
          else dict(NT[t] || t, l, a, f);
        });
        return;
      }
      if (k === 'nn_knowledge_groups_v1'){
        var gs = {}; [L, A].forEach(function(v){ Object.keys(v || {}).forEach(function(t){ gs[t] = 1; }); });
        Object.keys(gs).forEach(function(t){ arr('노트 칸', nm('name'), (L || {})[t], (A || {})[t], null, function(x){ return isObj(x) ? plain(x.name) + '|' + (x.parentId || '') : ''; }); });
        return;
      }
      if (k === 'nn_assets_v1'){
        Object.keys(ASSET).forEach(function(s){ arr(ASSET[s][0], ASSET[s][1], (L || {})[s], (A || {})[s], (F || {})[s]); });
        return;
      }
      if (LISTS[k]){
        if (Array.isArray(L) || Array.isArray(A)) arr(LISTS[k][0], LISTS[k][1], L, A, F);
        else if (isObj(L) || isObj(A)) dict(LISTS[k][0], L, A, F);
        return;
      }
      if (araw !== lraw) out.set++;
    });
    out.rows = order.filter(function(r){ return r.add.length || r.chg.length || r.del.length || r.keep.length; });
    return out;
  }
  function rank(k){ return k === 'nn_knowledge_vault_v2' ? 0 : k === 'nn_knowledge_groups_v1' ? 1 : k === 'nn_conviction_v1' ? 2 : k === 'nn_journal_v1' ? 3 : k === 'nn_assets_v1' ? 4 : LISTS[k] ? 5 : 6; }
  function copyMap(m){ var o = {}; Object.keys(m).forEach(function(k){ o[k] = m[k]; }); return o; }
  /* 미리 보기 → 화면 */
  function previewHTML(p){
    var SEC = [['del', '사라짐', 'd'], ['chg', '바뀜', 'c'], ['add', '더해짐', 'a']], h = '', opened = false;
    h += '<div class="nnb-n">' + [['add', '더해짐', 'a'], ['chg', '바뀜', 'c'], ['del', '사라짐', 'd']].map(function(s){ return '<div class="' + s[2] + (p[s[0]] ? '' : ' z') + '"><b>' + p[s[0]].toLocaleString('ko-KR') + '</b><span>' + s[1] + '</span></div>'; }).join('') + '</div>';
    if (!p.add && !p.chg && !p.del && !p.set && !p.keys) h += '<div class="nnb-say">이 기기에 이미 다 있어서 바뀌는 것이 없어요.</div>';
    SEC.concat([['keep', '내용이 달라도 그대로 둠', 'k']]).forEach(function(s){
      if (!p[s[0]]) return;
      var first = !opened && s[0] !== 'keep'; opened = opened || first;      /* 맨 앞 것(사라짐이 있으면 사라짐)은 펼쳐 둔다 */
      h += '<details class="nnb-d ' + s[2] + '"' + (first ? ' open' : '') + '><summary><i></i>' + s[1] + ' <em>' + p[s[0]].toLocaleString('ko-KR') + '</em></summary>'
        + (s[0] === 'keep' ? '<p>파일에 다른 모습으로 들어 있지만 이 기기 것을 남겨요.</p>' : '');
      p.rows.forEach(function(r){
        var a = r[s[0]]; if (!a.length) return;
        var names = a.filter(Boolean), LIM = 8;
        h += '<div class="nnb-r"><b>' + escH(r.lb) + ' ' + a.length.toLocaleString('ko-KR') + '</b><span>' + escH(names.slice(0, LIM).map(function(x){ return x.length > 40 ? x.slice(0, 40) + '…' : x; }).join(', '))
          + (names.length > LIM ? '<span class="nnb-rest" hidden>' + escH(', ' + names.slice(LIM, 300).join(', ')) + '</span> <button type="button" class="nnb-more">외 ' + (names.length - LIM).toLocaleString('ko-KR') + '개</button>' : '') + '</span></div>';
      });
      h += '</details>';
    });
    var t = [];
    if (p.set) t.push('화면 설정과 받아 둔 값 ' + p.set + '칸도 ' + (p.mode === 'replace' ? '파일 것으로 바뀌어요' : '함께 넣어요'));
    t.push(!p.fileKeys ? '연결 키는 파일에 없어요. 이 기기에 넣어 둔 것을 그대로 써요' : p.keys ? '연결 키 ' + p.keys + '개도 파일 것으로 넣어요' : '연결 키는 그대로예요');
    return h + '<div class="nnb-say">' + t.join('. ') + '.</div>';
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
      + '<div class="nnb-pv" aria-live="polite"></div>'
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
        + '.nnb-imp .nnd-note{margin-top:12px;font-size:12px;color:rgba(240,237,230,.55)}'
        + '.nnb-imp .bga-card{width:min(560px,94vw);max-width:94vw;max-height:90vh;display:flex;flex-direction:column}'
        + '.nnb-imp .bga-card>*{flex:none}.nnb-imp .bga-btns{margin-top:16px}.nnb-imp .bga-sub{font-size:12px;color:rgba(240,237,230,.6)}'
        + '.nnb-imp .nnb-pv{flex:0 1 auto;min-height:110px;overflow-y:auto;overscroll-behavior:contain;margin-top:14px;padding:14px;border-radius:12px;background:rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.1);font-family:Pretendard,sans-serif;color:rgba(240,237,230,.78)}'
        + '.nnb-n{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px;text-align:center}'
        + '.nnb-n b{display:block;font-size:24px;font-weight:700;line-height:1.25;font-variant-numeric:tabular-nums}.nnb-n span{font-size:12.5px;color:rgba(240,237,230,.7)}'
        + '.nnb-n .a b,.nnb-d.a i{color:#4ade80}.nnb-n .c b,.nnb-d.c i{color:#ffc47e}.nnb-n .d b,.nnb-d.d i{color:#f87171}.nnb-n .z b{color:rgba(240,237,230,.4)}.nnb-d.k i{color:rgba(240,237,230,.45)}'
        + '.nnb-d{border-top:1px solid rgba(255,255,255,.1)}.nnb-d summary{cursor:pointer;padding:11px 2px;font-size:14px;font-weight:700;color:#f0ede6;list-style:none;display:flex;align-items:center;gap:8px}.nnb-d summary::-webkit-details-marker{display:none}'
        + '.nnb-d summary i{width:8px;height:8px;border-radius:50%;background:currentColor}.nnb-d summary em{font-style:normal;font-weight:600;color:rgba(240,237,230,.6)}.nnb-d summary::after{content:"펼치기";margin-left:auto;font-size:12px;font-weight:600;color:rgba(240,237,230,.55)}.nnb-d[open] summary::after{content:"접기"}'
        + '.nnb-d p{margin:0 0 6px 18px;font-size:12.5px;line-height:1.6}.nnb-r{display:grid;grid-template-columns:104px minmax(0,1fr);gap:10px;padding:5px 2px 9px 18px;font-size:13px;line-height:1.65}.nnb-r b{font-weight:600;color:rgba(240,237,230,.9)}.nnb-r span{overflow-wrap:anywhere}'
        + '.nnb-more{cursor:pointer;background:none;border:0;padding:0;font:600 13px Pretendard,sans-serif;color:#e8c47e;text-decoration:underline;text-underline-offset:3px}'
        + '.nnb-say{padding-top:10px;border-top:1px solid rgba(255,255,255,.1);font-size:12.5px;line-height:1.65;color:rgba(240,237,230,.65)}'
        + '.nnb-imp summary:focus-visible,.nnb-imp button:focus-visible{outline:2px solid #e8c47e;outline-offset:2px}'
        + '@media (max-width:560px){.nnb-imp{padding:10px}.nnb-imp .bga-card{padding:18px 16px}.nnb-r{grid-template-columns:1fr;gap:1px}.nnb-imp .bga-btn{flex:1;padding:13px}.nnb-imp .bga-ic{display:none}}';
      document.head.appendChild(css);
    }
    document.body.appendChild(ov);
    var closed = false;
    function close(){ if(closed) return; closed = true; ov.classList.remove('show'); setTimeout(function(){ if(ov.parentNode) ov.remove(); }, 220); }
    ov.querySelector('.bga-cancel').onclick = close;
    ov.addEventListener('click', function(e){ if(e.target === ov) close(); });
    ov.addEventListener('keydown', function(e){ if(e.key === 'Escape'){ e.preventDefault(); close(); } });
    var saveB = ov.querySelector('.bga-save'), shown = '';
    function modeNow(){ var r = ov.querySelector('input[name="nnbImp"]:checked'); return (r && r.value === 'replace') ? 'replace' : 'merge'; }
    function show(){                              /* 고른 방식대로 넣으면 무엇이 달라지는지 → 그 셈의 지문 */
      var p, box = ov.querySelector('.nnb-pv');
      try { p = preview(map, modeNow()); } catch(e) { shown = 'x'; box.innerHTML = '<div class="nnb-say">미리 보기를 만들지 못했어요. 파일이 아주 오래됐거나 손상됐을 수 있어요.</div>'; return shown; }
      box.innerHTML = previewHTML(p); box.scrollTop = 0;
      [].forEach.call(box.querySelectorAll('.nnb-more'), function(b){ b.onclick = function(){ var s = b.previousSibling; while (s && s.nodeType !== 1) s = s.previousSibling; if (s) s.hidden = false; b.remove(); }; });
      saveB.classList.toggle('nnd-danger', !!p.del);
      saveB.textContent = p.del ? p.del.toLocaleString('ko-KR') + '개 지우고 넣기' : '넣기';
      return (shown = JSON.stringify([p.add, p.chg, p.del, p.set, p.keys]));
    }
    show();
    [].forEach.call(ov.querySelectorAll('input[name="nnbImp"]'), function(i){ i.addEventListener('change', show); });
    saveB.onclick = function(){
      var mode = modeNow(), was = shown;
      if (show() !== was){                       /* 창을 연 사이 다른 기기의 기록이 들어왔다 — 본 것과 다르게 넣지 않는다 */
        if (window.__nnToast) window.__nnToast('그사이 기록이 바뀌어 다시 세었어요 — 확인하고 한 번 더 눌러 주세요');
        return;
      }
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
    askImport: askImport, applyImport: applyImport, mergeMaps: mergeMaps, preview: preview
  };
  window.__nnBackupList    = list;
  window.__nnBackupRestore = restore;
})();
