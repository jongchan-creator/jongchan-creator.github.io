/* ══════════════════════════════════════════════════════════════════════
   NEWNORMAL — 투자 논거 (nn-conviction.js)

   맥락의 ③ 판단한다 단계를 종목 단위로 형식화한 것.
   "이 종목을 왜 들고 있는가"를 논거 하나로 묶고, 그 논거가
   시간에 따라 어떻게 변해 왔는지를 이력으로 남긴다.

   핵심은 상태 이력이다. 지금 생각이 아니라 "3개월 전 나는 이렇게
   생각했다"를 볼 수 있어야 복기가 된다.

   로딩 순서: nn-core → nn-assets → nn-relations → nn-conviction → nn-modules

   2026-12-01 v7 — CONVICTION 탭을 없애고 논거를 '종목 페이지'로 (회장님: "컨빅션이 '투자 일기'와 '종목 공부'를
     합친 느낌이라 애매하다" → 의견 A 로 결정)
     · 논거 한 장은 KNOWLEDGE › 종목에서 그 종목 맨 위 '투자 논거' 카드로 본다(nn-stocks.js v2 가 그린다).
       여러 종목을 한눈에 보는 목록 · 점검할 때 된 논거 · 논거 없이 들고 있는 종목은 FLOW(nn-flow.js v5).
     · 데이터(nn_conviction_v1)와 이 파일의 데이터 함수 · 편집 창 · 상태 창은 그대로.
     · 바뀐 것: 예전 CONVICTION 화면(#cv-body 목록 · 상세)을 그리던 부분을 걷었다.
         window.__nnConvOpen(id)  → 그 논거의 종목 페이지로 간다(__nnThesisGo · nn-stocks)
         window.__nnConvList()    → FLOW 의 논거 목록으로 간다(__nnThesisBoard · nn-flow)
         window.__nnConvRender()  → 다시 그리라는 알림만(아래)
         window.__nnConvDelete(id) 새로 — 확인 창 · 삭제 · 되돌리기(예전 상세 화면의 [삭제] 그대로)
     · 저장할 때마다 알림 'nn:thesis' {id, kind} — 논거를 보여 주는 곳(종목 카드 · FLOW · 리서치 팔로업)이 듣고 다시 그린다.
       편집 창 · 상태 창은 저장 뒤 화면을 옮기지 않는다(어디서 열었든 그 자리에서 바로 바뀐 것이 보인다).

   2026-12-01 v8 — '30초 점검'(window.__nnConvCheck · 아래 맨 끝 묶음) · 데이터 함수 check · lastCheck.
     오늘 날짜를 이 기기 날짜로(예전 UTC — 한국 시각 0~9시에 하루 전 날짜가 찍혔다).
   ══════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if(window.__nnConv) return;

  var KEY = 'nn_conviction_v1';

  /* ── 상태 정의 ── */
  var STATUS = [
    { k:'idea',      lb:'아이디어',   c:'#9ba8b5', d:'떠올랐지만 아직 조사 전' },
    { k:'watching',  lb:'관찰 중',    c:'#7fa8d4', d:'지켜보는 중 · 아직 사지 않음' },
    { k:'active',    lb:'실행',       c:'#e0a94a', d:'실제로 매수해 보유 중' },
    { k:'intact',    lb:'논거 유효',  c:'#5cae94', d:'세운 근거가 지금도 맞다' },
    { k:'weakening', lb:'논거 약화',  c:'#d99b5f', d:'전제 일부가 흔들린다' },
    { k:'broken',    lb:'논거 깨짐',  c:'#d4677a', d:'근거가 더는 유효하지 않다' },
    { k:'closed',    lb:'종료',       c:'#8a8578', d:'정리했다 · 결론이 났다' }
  ];
  function statusOf(k){
    for(var i=0;i<STATUS.length;i++) if(STATUS[i].k === k) return STATUS[i];
    return STATUS[0];
  }

  /* ── 저장소 ── */
  function load(){
    try{ var a = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(a) ? a : []; }
    catch(e){ return []; }
  }
  /* 저장할 때마다 알린다 — 같은 틱 안의 여러 번 저장은 한 번으로 */
  var pend = null;
  function changed(id, kind){
    var first = !pend;
    pend = { id: id || (pend && pend.id) || null, kind: kind || (pend && pend.kind) || 'save' };
    if(!first) return;
    setTimeout(function(){
      var d = pend; pend = null;
      try{ window.dispatchEvent(new CustomEvent('nn:thesis', { detail: d })); }catch(e){}
    }, 0);
  }
  function save(a, id, kind){
    try{ localStorage.setItem(KEY, JSON.stringify(a)); changed(id, kind); return true; }
    catch(e){ return false; }
  }
  function uid(){ return 'cv_' + Date.now().toString(36) + Math.random().toString(36).slice(2,6); }
  /* 오늘 날짜 — 이 기기의 날짜로(2026-12-01 v8: 예전엔 UTC 라 한국 시각 0~9시에 하루 전 날짜가 찍혔다) */
  function today(){ var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function nowISO(){ return new Date().toISOString(); }

  function byId(id){
    var a = load();
    for(var i=0;i<a.length;i++) if(a[i].id === id) return a[i];
    return null;
  }

  /* ── 만들기 ── */
  function create(seed){
    seed = seed || {};
    var a = load();
    var rec = {
      id: uid(),
      title: seed.title || '',
      asset: (seed.asset || '').toUpperCase(),
      summary: seed.summary || '',
      conviction: seed.conviction || 3,        /* 1~5 */
      status: seed.status || 'idea',
      believe: seed.believe || [],             /* 왜 믿는가 */
      risks: seed.risks || [],                 /* 무엇이 위험한가 */
      breaks: seed.breaks || [],               /* 무엇이 사실이면 논거가 깨지는가 */
      nextReview: seed.nextReview || '',
      history: [{ status: seed.status || 'idea', date: today(), note: '논거를 세움' }],
      createdAt: nowISO(),
      updatedAt: nowISO()
    };
    a.push(rec);
    return save(a, rec.id, 'create') ? rec : null;
  }

  function update(id, patch){
    var a = load(), i = -1;
    for(var k=0;k<a.length;k++) if(a[k].id === id){ i = k; break; }
    if(i < 0) return null;
    Object.keys(patch || {}).forEach(function(key){
      if(key === 'id' || key === 'history' || key === 'createdAt') return;
      a[i][key] = patch[key];
    });
    a[i].updatedAt = nowISO();
    return save(a, id, 'update') ? a[i] : null;
  }

  /* ── 상태 바꾸기 (이력이 핵심) ── */
  function setStatus(id, next, note){
    var a = load(), i = -1;
    for(var k=0;k<a.length;k++) if(a[k].id === id){ i = k; break; }
    if(i < 0) return null;
    if(a[i].status === next) return a[i];
    a[i].status = next;
    a[i].updatedAt = nowISO();
    if(!Array.isArray(a[i].history)) a[i].history = [];
    a[i].history.push({ status: next, date: today(), note: String(note || '').slice(0,200) });
    return save(a, id, 'status') ? a[i] : null;
  }

  function remove(id){
    var a = load(), i = -1;
    for(var k=0;k<a.length;k++) if(a[k].id === id){ i = k; break; }
    if(i < 0) return null;
    var gone = a.splice(i,1)[0];
    save(a, id, 'delete');
    /* 맥락에서도 정리 */
    try{ if(window.__nnRel) window.__nnRel.removeAllOf('thesis:' + id); }catch(e){}
    return gone;
  }

  /* ── 되돌리기 ──
     논거 하나에는 수년치 상태 이력이 들어 있다.
     노트 한 장보다 훨씬 무거운 데이터이므로 실행취소가 있어야 한다.
     기록 순서를 흐트러뜨리지 않도록 원래 자리에 되돌린다. */
  function restore(rec, at){
    if(!rec || !rec.id) return null;
    var a = load();
    for(var i=0;i<a.length;i++) if(a[i].id === rec.id) return a[i];   /* 이미 있음 */
    if(typeof at === 'number' && at >= 0 && at <= a.length) a.splice(at, 0, rec);
    else a.push(rec);
    return save(a, rec.id, 'restore') ? rec : null;
  }

  /* 삭제 전 위치 — 되돌릴 때 같은 자리로 넣기 위해 */
  function indexOf(id){
    var a = load();
    for(var i=0;i<a.length;i++) if(a[i].id === id) return i;
    return -1;
  }

  /* ── 30초 점검 (2026-12-01 v8 · 회장님이 고른 제안) ──
     '이러면 판다' 조건마다 지금 어떤지(no 아직 아님 · near 가까워짐 · hit 일어남)와 한 줄 메모를 이력에 '점검' 한 칸으로 남기고
     다음 점검일(nextReview)을 다시 잡는다. 점검 칸에는 status 를 넣지 않는다 — 분기 복기의 '깨진 논거' 집계처럼
     status 이력을 세는 곳이 점검을 상태 변화로 세지 않게. 상태도 바꾸기로 했으면(o.to) 그 뒤에 보통의 상태 이력 한 칸을 더한다.
       점검 칸: { kind:'check', date, st(그때 상태), marks:[{c:조건 글, v}], note?, next? } · 논거에 lastCheck(날짜) */
  function check(id, o){
    o = o || {};
    var a = load(), i = -1;
    for(var k=0;k<a.length;k++) if(a[k].id === id){ i = k; break; }
    if(i < 0) return null;
    var x = a[i], t = today();
    if(!Array.isArray(x.history)) x.history = [];
    var marks = (Array.isArray(o.marks) ? o.marks : []).slice(0, 20).map(function(m){
      var v = m && m.v; return { c: String((m && m.c) || '').slice(0, 200), v: (v === 'near' || v === 'hit') ? v : 'no' };
    });
    var e = { kind:'check', date: t, st: x.status, marks: marks };
    var note = String(o.note || '').trim().slice(0, 200); if(note) e.note = note;
    if(o.next){ x.nextReview = String(o.next).slice(0, 10); e.next = x.nextReview; }
    x.history.push(e);
    x.lastCheck = t;
    if(o.to && o.to !== x.status){
      x.status = o.to;
      x.history.push({ status: o.to, date: t, note: String(o.toNote || '점검에서 바꿈').slice(0, 200) });
    }
    x.updatedAt = nowISO();
    return save(a, id, 'check') ? x : null;
  }
  /* 마지막 점검 칸 (없으면 null) */
  function lastCheck(x){
    var h = (x && Array.isArray(x.history)) ? x.history : [];
    for(var i=h.length-1;i>=0;i--) if(h[i] && h[i].kind === 'check') return h[i];
    return null;
  }

  /* ── 검토 시점이 지난 것 ── */
  function dueList(){
    var t = today();
    return load().filter(function(x){
      if(!x.nextReview) return false;
      if(['closed','broken'].indexOf(x.status) >= 0) return false;
      return x.nextReview <= t;
    });
  }

  /* ── 집계 ── */
  function stats(){
    var a = load(), by = {};
    STATUS.forEach(function(s){ by[s.k] = 0; });
    a.forEach(function(x){ if(by[x.status] !== undefined) by[x.status]++; });
    return { total:a.length, byStatus:by, due:dueList().length };
  }

  /* ── 종목으로 찾기 ── */
  function forAsset(tk){
    tk = String(tk || '').toUpperCase();
    return load().filter(function(x){ return (x.asset || '').toUpperCase() === tk; });
  }

  /* 종목 하나의 논거 — 지금 살아 있는 것(정리 · 깨짐이 아닌 것) 먼저, 그 안에서는 최근에 고친 순 */
  var DONE = { closed:1, broken:1 };
  function forAssetSorted(tk){
    return forAsset(tk).sort(function(a, b){
      var da = DONE[a.status] ? 1 : 0, db = DONE[b.status] ? 1 : 0;
      if(da !== db) return da - db;
      return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
    });
  }

  window.__nnConv = {
    STATUS: STATUS, statusOf: statusOf,
    all: load, byId: byId, create: create, update: update,
    setStatus: setStatus, remove: remove, restore: restore, indexOf: indexOf,
    dueList: dueList, stats: stats, forAsset: forAsset, forAssetSorted: forAssetSorted,
    changed: changed, check: check, lastCheck: lastCheck, today: today
  };
})();

/* ══════════════════════════════════════════════════════════════════════
   화면으로 가는 길 · 삭제 (2026-12-01 v7)
   예전 CONVICTION 화면(#cv-body 목록 · 상세)은 없앴다. 논거 한 장은 종목 페이지의 '투자 논거' 카드(nn-stocks.js),
   여러 종목 목록은 FLOW(nn-flow.js). 다른 파일들이 부르던 이름은 그대로 살려 두고 새 자리로 보낸다.
   ══════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var C = window.__nnConv;
  if(!C) return;

  function esc(x){ return String(x==null?'':x)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  /* 논거 하나 → 그 종목 페이지의 카드 (종목이 없는 논거는 FLOW 목록에서 강조) */
  window.__nnConvOpen = function(id){
    if(window.__nnThesisGo) return window.__nnThesisGo(id);
    if(window.__nnThesisBoard) return window.__nnThesisBoard(id);
  };
  /* 논거 목록 → FLOW */
  window.__nnConvList = function(){ if(window.__nnThesisBoard) return window.__nnThesisBoard(); };
  /* 다시 그려 달라는 부탁 — 화면을 옮기지 않고 알림만 */
  window.__nnConvRender = function(){ C.changed(null, 'render'); };

  /* 삭제 — 확인 · 지우기 · 되돌리기(목록에서의 자리 · 걸려 있던 맥락까지) */
  window.__nnConvDelete = function(id){
    var x = C.byId(id); if(!x) return;
    var run = function(){
      var at = C.indexOf(id), rels = [];
      try{ if(window.__nnRel) rels = window.__nnRel.rawOf('thesis:' + id); }catch(e){}
      var gone = C.remove(id);
      if(!gone) return;
      if(window.__nnToast) window.__nnToast(
        '🗑 논거 "' + esc(gone.title || '제목 없는 논거') + '" 삭제됨',
        {kind:'del', undo:function(){
          C.restore(gone, at);
          try{ if(window.__nnRel) window.__nnRel.restore(rels); }catch(e){}
          if(window.__nnToast) window.__nnToast('✓ 되돌렸습니다 — 변해 온 기록도 그대로입니다');
        }});
    };
    if(window.__nnConfirm) window.__nnConfirm({
      title:'"' + (x.title || '제목 없는 논거') + '"를 삭제할까요?',
      msg:'변해 온 기록도 함께 사라집니다. 삭제 후 잠시 동안은 되돌리기로 복구할 수 있습니다.',
      ok:'삭제', onOk:run
    });
    else run();
  };
})();

/* ══════════════════════════════════════════════════════════════════════
   논거 세우기 / 고치기 · 상태 바꾸기
   ══════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var C = window.__nnConv;
  if(!C) return;

  function esc(x){ return String(x==null?'':x)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function lines(v){ return String(v||'').split('\n').map(function(s){ return s.trim(); }).filter(Boolean); }
  /* '논거 약화로' · '실행으로' — 받침이 있으면(ㄹ 받침 빼고) '으로' */
  function ro(w){ var c = String(w || '').charCodeAt(String(w || '').length - 1); if(c >= 0xAC00 && c <= 0xD7A3){ var j = (c - 0xAC00) % 28; return (j && j !== 8) ? '으로' : '로'; } return '로'; }

  /* ── 논거 세우기 / 고치기 ──
     seed 는 새로 세울 때만 쓰는 초기값이다.
     FLOW 의 "논거 없이 들고 있는 종목"에서 종목코드를 넘겨 준다. */
  function openEditor(id, seed){
    var x = id ? C.byId(id) : null;
    seed = seed || {};
    var prev = document.getElementById('cvEd'); if(prev) prev.remove();
    var ov = document.createElement('div');
    ov.id = 'cvEd'; ov.className = 'hub-modal-ov';

    ov.innerHTML = '<div class="hub-modal cv-modal">'
      + '<div class="hm-title">' + (x ? '논거 고치기' : '논거 세우기') + '</div>'
      + '<div class="cv-hint">종목 하나를 두고 “나는 왜 이걸 사는가”를 적습니다. '
      +   '<b>깨지는 조건</b>까지 적어 두면 나중에 판단이 흔들릴 때 큰 값을 합니다.</div>'
      + '<div class="cv-form">'
      +   '<label class="hm-lb">제목</label>'
      +   '<input class="hm-in" id="cvT" maxlength="60" placeholder="예: 엔비디아 — AI 인프라 성장" value="' + esc(x ? x.title : '') + '">'
      +   '<div class="cv-row2">'
      +     '<div><label class="hm-lb">종목 코드</label>'
      +       '<input class="hm-in" id="cvA" maxlength="12" placeholder="NVDA" value="' + esc(x ? x.asset : (seed.asset || '')) + '"></div>'
      +     '<div><label class="hm-lb">다음 검토일</label>'
      +       '<input class="hm-in" id="cvR" type="date" value="' + esc(x ? x.nextReview : '') + '"></div>'
      +   '</div>'
      +   '<label class="hm-lb">한 줄 요약</label>'
      +   '<input class="hm-in" id="cvS" maxlength="90" placeholder="예: AI 투자 증가에 따른 장기 성장" value="' + esc(x ? x.summary : '') + '">'
      +   '<label class="hm-lb">확신 정도</label>'
      +   '<div class="cv-stars" id="cvCv"></div>'
      +   '<label class="hm-lb">왜 믿는가 <span class="hm-hint">(한 줄에 하나씩)</span></label>'
      +   '<textarea class="hm-in cv-ta" id="cvB" rows="3" placeholder="AI CAPEX가 장기적으로 증가한다&#10;CUDA 생태계의 진입장벽이 유지된다">' + esc(x ? (x.believe||[]).join('\n') : '') + '</textarea>'
      +   '<label class="hm-lb">무엇이 위험한가</label>'
      +   '<textarea class="hm-in cv-ta" id="cvK" rows="3" placeholder="ASIC 경쟁 심화&#10;중국 수출 규제">' + esc(x ? (x.risks||[]).join('\n') : '') + '</textarea>'
      +   '<label class="hm-lb">무엇이 사실이면 이 논거가 깨지는가 <span class="hm-hint">(가장 중요)</span></label>'
      +   '<textarea class="hm-in cv-ta cv-ta-br" id="cvBr" rows="3" placeholder="빅테크 CAPEX 가이던스가 2분기 연속 하향된다&#10;데이터센터 매출 성장률이 한 자릿수로 떨어진다">' + esc(x ? (x.breaks||[]).join('\n') : '') + '</textarea>'
      + '</div>'
      + '<div class="hm-btns"><button type="button" class="hm-btn hm-cancel">취소</button>'
      + '<button type="button" class="hm-btn hm-save" id="cvOk">' + (x ? '저장' : '세우기') + '</button></div></div>';
    document.body.appendChild(ov);

    var picked = x ? (x.conviction || 3) : 3;
    var cvBox = ov.querySelector('#cvCv');
    function paintStars(){
      cvBox.innerHTML = [1,2,3,4,5].map(function(n){
        return '<button type="button" class="cv-star' + (n <= picked ? ' on' : '') + '" data-n="' + n + '">★</button>';
      }).join('') + '<span class="cv-star-lb">' + ['','거의 확신 없음','조금 믿는다','보통','꽤 믿는다','매우 확신한다'][picked] + '</span>';
      cvBox.querySelectorAll('.cv-star').forEach(function(b){
        b.onclick = function(){ picked = parseInt(b.getAttribute('data-n'),10); paintStars(); };
      });
    }
    paintStars();

    function close(){ ov.classList.remove('show'); setTimeout(function(){ if(ov.parentNode) ov.remove(); }, 200); }
    ov.querySelector('.hm-cancel').onclick = close;
    ov.onclick = function(e){ if(e.target === ov) close(); };
    ov.addEventListener('keydown', function(e){ if(e.key === 'Escape'){ e.preventDefault(); close(); } });

    ov.querySelector('#cvOk').onclick = function(){
      var title = (ov.querySelector('#cvT').value || '').trim();
      if(!title){ if(window.__nnToast) window.__nnToast('제목을 입력해 주세요', {kind:'del'}); return; }
      var payload = {
        title: title,
        asset: (ov.querySelector('#cvA').value || '').trim().toUpperCase(),
        nextReview: ov.querySelector('#cvR').value || '',
        summary: (ov.querySelector('#cvS').value || '').trim(),
        conviction: picked,
        believe: lines(ov.querySelector('#cvB').value),
        risks: lines(ov.querySelector('#cvK').value),
        breaks: lines(ov.querySelector('#cvBr').value)
      };
      var res = x ? C.update(x.id, payload) : C.create(payload);
      if(!res){ if(window.__nnToast) window.__nnToast('저장하지 못했습니다 · 저장 공간을 확인해 주세요', {kind:'del'}); return; }
      close();
      /* 화면을 옮기지 않는다 — 저장 알림(nn:thesis)을 듣는 곳(종목 카드 · FLOW · 리서치)이 바로 다시 그린다.
         seed.after 가 있으면(종목 한 장 · FLOW 의 '논거 없이 들고 있는 종목' 등) 그 길로 보낸다 */
      try{ if(!x && typeof seed.after === 'function') seed.after(res); }catch(e){}
      if(window.__nnToast) window.__nnToast(x ? '✓ 저장했습니다' : '✓ 논거를 세웠습니다');
    };
    requestAnimationFrame(function(){ ov.classList.add('show');
      setTimeout(function(){ try{ ov.querySelector('#cvT').focus(); }catch(e){} }, 120); });
  }

  /* ── 상태 바꾸기 ── */
  function openStatus(id){
    var x = C.byId(id); if(!x) return;
    var prev = document.getElementById('cvSt'); if(prev) prev.remove();
    var ov = document.createElement('div');
    ov.id = 'cvSt'; ov.className = 'hub-modal-ov';
    ov.innerHTML = '<div class="hub-modal cv-st-modal">'
      + '<div class="hm-title">지금은 어떤 상태인가요?</div>'
      + '<div class="cv-hint">바꾼 이유를 함께 적어 두면, 나중에 <b>생각이 어떻게 변했는지</b> 따라갈 수 있습니다.</div>'
      + '<div class="cv-st-list">' + C.STATUS.map(function(s){
          return '<button type="button" class="cv-st-opt' + (s.k === x.status ? ' cur' : '') + '" data-k="' + s.k + '">'
            + '<span class="cv-st-dot" style="background:' + s.c + '"></span>'
            + '<span class="cv-st-b"><span class="cv-st-n" style="color:' + s.c + '">' + esc(s.lb) + '</span>'
            + '<span class="cv-st-d">' + esc(s.d) + '</span></span>'
            + (s.k === x.status ? '<span class="cv-st-now">지금</span>' : '') + '</button>';
        }).join('') + '</div>'
      + '<label class="hm-lb" style="margin-top:12px">왜 바뀌었나요 <span class="hm-hint">(선택)</span></label>'
      + '<input class="hm-in" id="cvNote" maxlength="90" placeholder="예: 1분기 CAPEX 가이던스 상향 — 전제 유지">'
      + '<div class="hm-btns"><button type="button" class="hm-btn hm-cancel">취소</button>'
      + '<button type="button" class="hm-btn hm-save" id="cvStOk" disabled>기록</button></div></div>';
    document.body.appendChild(ov);

    var next = null;
    var okB = ov.querySelector('#cvStOk');
    ov.querySelectorAll('.cv-st-opt').forEach(function(b){
      b.onclick = function(){
        if(b.getAttribute('data-k') === x.status) return;
        next = b.getAttribute('data-k');
        ov.querySelectorAll('.cv-st-opt').forEach(function(o){ o.classList.remove('sel'); });
        b.classList.add('sel');
        okB.disabled = false;
      };
    });
    function close(){ ov.classList.remove('show'); setTimeout(function(){ if(ov.parentNode) ov.remove(); }, 200); }
    ov.querySelector('.hm-cancel').onclick = close;
    ov.onclick = function(e){ if(e.target === ov) close(); };
    okB.onclick = function(){
      if(!next) return;
      C.setStatus(id, next, (ov.querySelector('#cvNote').value || '').trim());
      close();
      if(window.__nnToast) window.__nnToast('✓ ' + C.statusOf(next).lb + ro(C.statusOf(next).lb) + ' 기록했습니다');
    };
    requestAnimationFrame(function(){ ov.classList.add('show'); });
  }

  window.__nnConvEditor = openEditor;
  window.__nnConvStatus = openStatus;
})();

/* ══════════════════════════════════════════════════════════════════════
   30초 점검 (2026-12-01 v8 · 회장님이 고른 제안)
   점검일이 되면 '상태 바꾸기'와 '고치기(다음 점검일 다시 입력)'를 따로 해야 해서 REVIEW DUE 가 밀리기 쉬웠다.
   창 하나에서 — '이러면 판다' 조건마다 [아직 아님 · 가까워짐 · 일어남] · 한 줄 메모 · 다음 점검(1 · 3 · 6달 뒤) → [점검 기록].
   · 조건을 다 고르면 기록할 수 있다. 바뀐 게 없으면 [모두 아직 아님] 한 번.
   · 가까워진 조건이 있으면 다음 점검을 1달 뒤로 당겨 둔다(직접 고르면 그대로).
   · 일어난(또는 가까워진) 조건이 있으면 '상태도 바꿀까요?'가 열린다 — 기본은 '그대로'. 사이트 원칙대로 권하지 않는다.
   · 점수를 매기지 않는다. 조건별로 지금 어떤지 기록만 남긴다(종목 카드의 '이러면 판다' 칸 옆에 마지막 점검이 붙는다).
   window.__nnConvCheck(id) — 종목 카드 · 홈 REVIEW DUE 에서 부른다.
   ══════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var C = window.__nnConv;
  if(!C) return;

  function esc(x){ return String(x==null?'':x)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function pad(n){ return (n < 10 ? '0' : '') + n; }
  function ymd(d){ return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function plusDays(n){ var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return ymd(d); }
  function dayOf(iso){ var p = String(iso || '').slice(0, 10).split('-'); return p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2]) : null; }
  function since(iso){ var d = dayOf(iso); if(!d || isNaN(d)) return null; var t = new Date(); t.setHours(0, 0, 0, 0); return Math.round((t - d) / 86400000); }
  function krDate(iso){ var d = dayOf(iso); if(!d || isNaN(d)) return ''; return d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate() + ' (' + '일월화수목금토'.charAt(d.getDay()) + ')'; }
  function ago(n){ return n == null ? '' : (n <= 0 ? '오늘' : (n < 60 ? n + '일 전' : (n < 730 ? Math.round(n / 30) + '달 전' : Math.round(n / 365) + '년 전'))); }
  function ro(w){ var c = String(w || '').charCodeAt(String(w || '').length - 1); if(c >= 0xAC00 && c <= 0xD7A3){ var j = (c - 0xAC00) % 28; return (j && j !== 8) ? '으로' : '로'; } return '로'; }

  var MK = [ { v:'no', lb:'아직 아님' }, { v:'near', lb:'가까워짐' }, { v:'hit', lb:'일어남' } ];
  var MKLB = { no:'아직 아님', near:'가까워짐', hit:'일어남' };
  var IV = [ { d:30, lb:'1달 뒤' }, { d:90, lb:'3달 뒤' }, { d:180, lb:'6달 뒤' } ];
  var TO = ['weakening', 'broken', 'closed'];

  var CSS = [
  '.cv-ck-modal{width:min(540px,94vw);padding:22px 22px 18px}',
  '.cv-ck-modal .hm-title{display:flex;align-items:center;gap:9px;margin-bottom:12px}',
  '.cv-ck-modal .hm-title::before{content:"";width:8px;height:8px;border-radius:50%;background:#6da4ff;box-shadow:0 0 0 4px rgba(77,139,255,.18);flex:none}',
  '.cv-ck-modal .hm-title i{margin-left:auto;font:500 11.5px/1 \'Pretendard\',sans-serif;font-style:normal;color:rgba(255,255,255,.38)}',
  '.cv-ck-sub{display:flex;align-items:baseline;gap:8px;min-width:0}',
  '.cv-ck-tk{flex:none;font:800 11.5px/1 \'Pretendard\',sans-serif;letter-spacing:.04em;color:#9dc0ff;border:1px solid rgba(77,139,255,.45);border-radius:6px;padding:3px 7px}',
  '.cv-ck-tt{min-width:0;font:700 14.5px/1.4 \'Pretendard\',sans-serif;color:#f3f0e8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.cv-ck-meta{margin:6px 0 16px;font:500 11.5px/1.5 \'Pretendard\',sans-serif;color:rgba(255,255,255,.45)}',
  '.cv-ck-meta b{color:var(--c);font-weight:700}',
  '.cv-ck-qh{display:flex;align-items:center;gap:10px;margin:0 0 9px;font:700 12px/1.4 \'Pretendard\',sans-serif;color:rgba(255,255,255,.75)}',
  '.cv-ck-allno{margin-left:auto;flex:none;cursor:pointer;font:600 11px/1 \'Pretendard\',sans-serif;padding:6px 10px;border-radius:999px;border:1px solid rgba(92,174,148,.45);background:transparent;color:#9fe0c8;transition:background-color .15s,color .15s}',
  '.cv-ck-allno:hover{background:rgba(92,174,148,.16);color:#d8f6ea}',
  '.cv-ck-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}',
  '.cv-ck-it{padding:11px 12px 10px;border-radius:11px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.08);transition:border-color .2s,background-color .2s}',
  '.cv-ck-it[data-v="no"]{border-color:rgba(92,174,148,.35)}',
  '.cv-ck-it[data-v="near"]{border-color:rgba(224,169,74,.5);background:rgba(224,169,74,.07)}',
  '.cv-ck-it[data-v="hit"]{border-color:rgba(255,107,107,.55);background:rgba(255,91,91,.08)}',
  '.cv-ck-c{font:500 13px/1.55 \'Pretendard\',sans-serif;color:rgba(255,236,232,.92);margin-bottom:9px;overflow-wrap:anywhere}',
  '.cv-ck-row{display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px}',
  '.cv-ck-seg{display:inline-flex;border:1px solid rgba(255,255,255,.15);border-radius:9px;overflow:hidden}',
  '.cv-ck-seg button{cursor:pointer;font:700 11.5px/1 \'Pretendard\',sans-serif;padding:7px 12px;background:transparent;border:0;color:rgba(255,255,255,.6);transition:background-color .15s,color .15s}',
  '.cv-ck-seg button + button{border-left:1px solid rgba(255,255,255,.1)}',
  '.cv-ck-seg button:hover{background:rgba(255,255,255,.07);color:#fff}',
  '.cv-ck-seg button:focus-visible{outline:2px solid rgba(109,164,255,.8);outline-offset:-2px}',
  '.cv-ck-seg button.on[data-v="no"]{background:rgba(92,174,148,.24);color:#b5ecd7}',
  '.cv-ck-seg button.on[data-v="near"]{background:rgba(224,169,74,.26);color:#ffd896}',
  '.cv-ck-seg button.on[data-v="hit"]{background:rgba(255,91,91,.3);color:#ffd0c8}',
  '.cv-ck-prev{font:500 11px/1.3 \'Pretendard\',sans-serif;color:rgba(255,255,255,.38)}',
  '.cv-ck-prev b{font-weight:700}',
  '.cv-ck-prev b.near{color:#e9bd6b}.cv-ck-prev b.hit{color:#ff9d92}.cv-ck-prev b.no{color:#8fcfb6}',
  '.cv-ck-empty{padding:12px 13px;border-radius:11px;border:1px dashed rgba(255,255,255,.16);font:500 12px/1.65 \'Pretendard\',sans-serif;color:rgba(255,255,255,.55)}',
  '.cv-ck-empty b{color:#ffa196}',
  '.cv-ck-to{margin-top:12px;padding:11px 12px;border-radius:11px;background:rgba(255,91,91,.06);border:1px dashed rgba(255,120,110,.42)}',
  '.cv-ck-to[hidden]{display:none}',
  '.cv-ck-toh{font:700 12px/1.5 \'Pretendard\',sans-serif;color:#ffc2b8;margin-bottom:8px}',
  '.cv-ck-toh i{font-style:normal;font-weight:500;color:rgba(255,255,255,.4);margin-left:4px}',
  '.cv-ck-tos{display:flex;flex-wrap:wrap;gap:6px}',
  '.cv-ck-tos button{cursor:pointer;display:inline-flex;align-items:center;gap:6px;font:700 11.5px/1 \'Pretendard\',sans-serif;padding:7px 11px;border-radius:999px;border:1px solid rgba(255,255,255,.16);background:transparent;color:rgba(255,255,255,.72);transition:.15s}',
  '.cv-ck-tos button i{width:7px;height:7px;border-radius:50%;background:var(--c,#9ba8b5);flex:none}',
  '.cv-ck-tos button:hover{border-color:rgba(255,255,255,.35);color:#fff}',
  '.cv-ck-tos button.on{border-color:var(--c,#9ba8b5);background:rgba(255,255,255,.08);color:#fff;box-shadow:inset 0 0 0 1px var(--c,#9ba8b5)}',
  '.cv-ck-nx{display:flex;align-items:center;flex-wrap:wrap;gap:8px 10px;margin-top:14px}',
  '.cv-ck-nxl{font:600 11px/1 \'Pretendard\',sans-serif;color:rgba(255,255,255,.6)}',
  '.cv-ck-ivs{display:inline-flex;gap:5px}',
  '.cv-ck-ivs button{cursor:pointer;font:700 11.5px/1 \'Pretendard\',sans-serif;padding:7px 11px;border-radius:999px;border:1px solid rgba(255,255,255,.15);background:transparent;color:rgba(255,255,255,.66);transition:.15s}',
  '.cv-ck-ivs button:hover{color:#fff;border-color:rgba(255,255,255,.32)}',
  '.cv-ck-ivs button.on{background:rgba(77,139,255,.22);border-color:rgba(77,139,255,.7);color:#d6e4ff}',
  '.cv-ck-nxd{font:600 12px/1 \'Pretendard\',sans-serif;color:rgba(255,255,255,.55);font-variant-numeric:tabular-nums}',
  '.cv-ck-modal .hm-btns{align-items:center}',
  '.cv-ck-left{margin-right:auto;font:500 11.5px/1.4 \'Pretendard\',sans-serif;color:rgba(255,255,255,.42)}',
  '.cv-ck-modal .hm-save:disabled{opacity:.42;cursor:default;box-shadow:none}',
  '@media (max-width:520px){.cv-ck-modal{padding:18px 15px 15px}.cv-ck-seg button{padding:7px 10px}.cv-ck-qh{flex-wrap:wrap}}'
  ].join('\n');
  function ensureCss(){
    if(document.getElementById('nnConvCkCss')) return;
    var st = document.createElement('style'); st.id = 'nnConvCkCss'; st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  function openCheck(id){
    var x = C.byId(id); if(!x) return;
    ensureCss();
    var prev = document.getElementById('cvCk'); if(prev) prev.remove();
    var conds = (Array.isArray(x.breaks) ? x.breaks : []).map(function(s){ return String(s || '').trim(); }).filter(Boolean);
    var lc = C.lastCheck(x), last = {};
    if(lc && lc.marks) lc.marks.forEach(function(m){ last[m.c] = m.v; });
    var marks = conds.map(function(){ return ''; });
    var st = C.statusOf(x.status), made = since(String(x.createdAt || '').slice(0, 10)), lcN = lc ? since(lc.date) : null;
    var iv = 90, ivPicked = false, to = '';

    var ov = document.createElement('div');
    ov.id = 'cvCk'; ov.className = 'hub-modal-ov';
    ov.innerHTML = '<div class="hub-modal cv-ck-modal" role="dialog" aria-modal="true" aria-labelledby="cvCkT">'
      + '<div class="hm-title" id="cvCkT">30초 점검<i>' + esc(krDate(C.today ? C.today() : ymd(new Date()))) + '</i></div>'
      + '<div class="cv-ck-sub">' + (x.asset ? '<b class="cv-ck-tk">' + esc(x.asset) + '</b>' : '') + '<span class="cv-ck-tt">' + esc(x.title || '제목 없는 논거') + '</span></div>'
      + '<div class="cv-ck-meta" style="--c:' + esc(st.c) + '"><b>' + esc(st.lb) + '</b>'
      +   (made != null ? ' · 세운 지 ' + made + '일' : '')
      +   (lc ? ' · 마지막 점검 ' + esc(ago(lcN)) : ' · 첫 점검')
      +   (x.nextReview ? ' · 예정했던 점검일 ' + esc(String(x.nextReview).slice(5).replace('-', '.')) : '') + '</div>'
      + (conds.length
          ? '<div class="cv-ck-qh"><span>‘이러면 판다’ 조건 — 지금은 어떤가요?</span><button type="button" class="cv-ck-allno">모두 아직 아님</button></div>'
            + '<ol class="cv-ck-list">' + conds.map(function(c, i){
                var pv = last[c];
                return '<li class="cv-ck-it" data-i="' + i + '"><div class="cv-ck-c">' + esc(c) + '</div><div class="cv-ck-row">'
                  + '<span class="cv-ck-seg" role="radiogroup" aria-label="' + esc(c) + '">' + MK.map(function(m){
                      return '<button type="button" role="radio" aria-checked="false" data-v="' + m.v + '">' + m.lb + '</button>';
                    }).join('') + '</span>'
                  + (pv ? '<span class="cv-ck-prev">지난 점검 <b class="' + pv + '">' + MKLB[pv] + '</b></span>' : '')
                  + '</div></li>';
              }).join('') + '</ol>'
          : '<div class="cv-ck-empty">아직 <b>‘이러면 판다’</b> 조건이 없어요 — [고치기]에서 적어 두면 다음 점검이 훨씬 빨라져요. 오늘은 메모와 다음 점검일만 남길 수 있어요.</div>')
      + '<div class="cv-ck-to" hidden><div class="cv-ck-toh"></div><div class="cv-ck-tos">'
      +   '<button type="button" class="on" data-to="" style="--c:' + esc(st.c) + '"><i></i>그대로 · ' + esc(st.lb) + '</button>'
      +   TO.filter(function(k){ return k !== x.status; }).map(function(k){ var s = C.statusOf(k); return '<button type="button" data-to="' + k + '" style="--c:' + esc(s.c) + '"><i></i>' + esc(s.lb) + '</button>'; }).join('')
      + '</div></div>'
      + '<label class="hm-lb" for="cvCkN">한 줄 메모 <span class="hm-hint">(선택)</span></label>'
      + '<input class="hm-in" id="cvCkN" maxlength="120" autocomplete="off" placeholder="예: 2분기 가이던스 유지 — 전제 그대로">'
      + '<div class="cv-ck-nx"><span class="cv-ck-nxl">다음 점검</span><span class="cv-ck-ivs">' + IV.map(function(o){
          return '<button type="button" data-d="' + o.d + '">' + o.lb + '</button>'; }).join('') + '</span><span class="cv-ck-nxd"></span></div>'
      + '<div class="hm-btns"><span class="cv-ck-left" aria-live="polite"></span><button type="button" class="hm-btn hm-cancel">취소</button>'
      + '<button type="button" class="hm-btn hm-save" id="cvCkOk">점검 기록</button></div></div>';
    document.body.appendChild(ov);

    var okB = ov.querySelector('#cvCkOk'), left = ov.querySelector('.cv-ck-left'), toBox = ov.querySelector('.cv-ck-to');
    function paint(){
      ov.querySelectorAll('.cv-ck-it').forEach(function(li){
        var i = +li.getAttribute('data-i'), v = marks[i];
        if(v) li.setAttribute('data-v', v); else li.removeAttribute('data-v');
        li.querySelectorAll('.cv-ck-seg button').forEach(function(b){
          var on = b.getAttribute('data-v') === v; b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
        });
      });
      var hit = marks.indexOf('hit') >= 0, near = marks.indexOf('near') >= 0;
      /* 가까워진 조건이 있으면 다음 점검을 1달 뒤로 당겨 둔다(직접 골랐으면 그대로) */
      if(!ivPicked) iv = (hit || near) ? 30 : 90;
      ov.querySelectorAll('.cv-ck-ivs button').forEach(function(b){ b.classList.toggle('on', +b.getAttribute('data-d') === iv); });
      ov.querySelector('.cv-ck-nxd').textContent = krDate(plusDays(iv));
      toBox.hidden = !(hit || near);
      if(!(hit || near)) to = '';
      ov.querySelector('.cv-ck-toh').innerHTML = hit ? '일어난 조건이 있어요 — 상태도 바꿀까요?<i>선택 · 기본은 그대로</i>' : '가까워진 조건이 있어요 — 상태도 바꿀까요?<i>선택 · 기본은 그대로</i>';
      ov.querySelectorAll('.cv-ck-tos button').forEach(function(b){ b.classList.toggle('on', (b.getAttribute('data-to') || '') === to); });
      var miss = marks.filter(function(v){ return !v; }).length;
      okB.disabled = miss > 0;
      left.textContent = miss ? '조건 ' + marks.length + '개 중 ' + miss + '개 남았어요' : '';
    }
    ov.addEventListener('click', function(e){
      var t = e.target.closest ? e.target.closest('button') : null;
      if(e.target === ov){ close(); return; }
      if(!t) return;
      if(t.parentNode && t.parentNode.classList.contains('cv-ck-seg')){
        var li = t.closest('.cv-ck-it'); marks[+li.getAttribute('data-i')] = t.getAttribute('data-v'); paint(); return;
      }
      if(t.classList.contains('cv-ck-allno')){ marks = marks.map(function(){ return 'no'; }); paint(); return; }
      if(t.parentNode && t.parentNode.classList.contains('cv-ck-ivs')){ iv = +t.getAttribute('data-d'); ivPicked = true; paint(); return; }
      if(t.parentNode && t.parentNode.classList.contains('cv-ck-tos')){ to = t.getAttribute('data-to') || ''; paint(); return; }
      if(t.classList.contains('hm-cancel')){ close(); return; }
      if(t === okB){ save(); return; }
    });
    ov.addEventListener('keydown', function(e){
      if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); close(); }
      else if(e.key === 'Enter' && e.target && e.target.id === 'cvCkN'){ e.preventDefault(); if(!okB.disabled) save(); }
    });
    function close(){ ov.classList.remove('show'); setTimeout(function(){ if(ov.parentNode) ov.remove(); }, 200); }
    function save(){
      if(okB.disabled) return;
      var memo = (ov.querySelector('#cvCkN').value || '').trim();
      var firstHit = -1; for(var i = 0; i < marks.length; i++) if(marks[i] === 'hit'){ firstHit = i; break; }
      var toNote = memo || (firstHit >= 0 ? '점검 — ‘' + conds[firstHit].slice(0, 60) + '’ 일어남' : '점검에서 바꿈');
      var res = C.check(id, { marks: conds.map(function(c, i){ return { c: c, v: marks[i] }; }), note: memo, next: plusDays(iv), to: to || null, toNote: toNote });
      if(!res){ if(window.__nnToast) window.__nnToast('기록하지 못했습니다 · 저장 공간을 확인해 주세요', {kind:'del'}); return; }
      close();
      var nd = dayOf(res.nextReview);
      if(window.__nnToast) window.__nnToast('✓ 점검했어요 — 다음 점검 ' + (nd ? (nd.getMonth() + 1) + '월 ' + nd.getDate() + '일' : '')
        + (to ? ' · ' + esc(C.statusOf(to).lb) + ro(C.statusOf(to).lb) + ' 바꿨어요' : ''));
    }
    paint();
    requestAnimationFrame(function(){
      ov.classList.add('show');
      setTimeout(function(){ try { var f = ov.querySelector('.cv-ck-allno') || ov.querySelector('#cvCkN'); if(f) f.focus(); } catch(e) {} }, 120);
    });
  }

  window.__nnConvCheck = openCheck;
})();

/* ══════════════════════════════════════════════════════════════════════
   첫 실행 시 예시 논거 하나
   맥락 예시(복리와 시간 → 장기 인덱스)와 이어지는 내용으로 만든다.
   ══════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var C = window.__nnConv;
  if(!C) return;
  var FLAG = 'nn_conv_seed_v1';
  var EX_ID = 'cv_example_1';

  function pickAsset(){
    try{
      var H = window.HOLDINGS || (typeof HOLDINGS !== 'undefined' ? HOLDINGS : []);
      var PREF = ['INFQ','DRAM','VOO','SPY','QQQ','VTI'];
      for(var i=0;i<PREF.length;i++)
        for(var j=0;j<H.length;j++)
          if(String(H[j].tk).toUpperCase() === PREF[i]) return PREF[i];
      for(var k=0;k<H.length;k++)
        if(/ETF|인덱스|지수/i.test(String(H[k].nm||''))) return String(H[k].tk).toUpperCase();
      if(H.length) return String(H[0].tk).toUpperCase();
    }catch(e){}
    return 'VOO';
  }

  function seed(){
    try{
      if(localStorage.getItem(FLAG) === '1') return;
      if(C.all().length > 0){ localStorage.setItem(FLAG,'1'); return; }

      var tk = pickAsset();
      var d = new Date();
      var iso = function(off){
        var x = new Date(d.getTime() + off*86400000);
        return x.getFullYear() + '-' + ('0' + (x.getMonth()+1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2);
      };

      var rec = C.create({
        title: '[예시] ' + tk + ' — 20년을 버틸 구조로 간다',
        asset: tk,
        summary: '수익률을 좇기보다, 20년 동안 손대지 않을 수 있는 구조를 만든다',
        conviction: 4,
        status: 'idea',
        believe: [
          '복리는 후반부에 가속된다 — 기간 10년이 수익률 2%p보다 크다 (72의 법칙으로 확인)',
          '개별 기업 위험이 없어 한 회사가 무너져도 원칙이 흔들리지 않는다',
          '보수가 낮아 20년이면 원금의 10% 이상을 아낀다',
          '매일 확인하지 않아도 되므로 팔고 싶어지는 순간이 줄어든다'
        ],
        risks: [
          '20년 이상 실질 수익이 없는 장기 횡보장에 들어설 가능성',
          '보수 인상으로 비용 우위가 사라질 가능성',
          '내가 하락장을 버틸 수 있다고 과신했을 가능성'
        ],
        breaks: [
          '빅테크·주요국 성장률이 구조적으로 꺾였다는 근거가 2년 이상 누적된다',
          '보수가 현재의 두 배 이상으로 오른다',
          '내가 실제로 하락장에서 팔았다 — 전제 자체가 틀렸음이 드러난다'
        ],
        nextReview: iso(90)
      });
      if(!rec) return;

      /* 상태 이력을 만들어 둔다 — 이 기능의 핵심이 무엇인지 보여야 한다 */
      C.setStatus(rec.id, 'watching', '3개월 지켜보며 내가 정말 안 팔고 버티는지 확인');
      C.setStatus(rec.id, 'active',   '매달 같은 금액 자동 매수 시작');
      C.setStatus(rec.id, 'intact',   '첫 하락 구간에서 팔지 않았다 — 전제 유지');

      /* 맥락에는 넣지 않는다.
         논거는 갈래의 '결론'이지 중간 기록이 아니다.
         맥락 갈래에 끼워 넣으면 THESIS 칸이 두 번 나오고
         제목 대신 내부 id 가 노출되는 문제가 있었다. */

      localStorage.setItem(FLAG,'1');
      if(window.__nnConvRender) window.__nnConvRender();
    }catch(e){}
  }

  (function ready(){
    if(window.__nnRel){ setTimeout(seed, 2000); return; }
    setTimeout(ready, 300);
  })();
})();
