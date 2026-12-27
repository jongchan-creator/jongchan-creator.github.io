/* ══════════════════════════════════════════════════════════════════════
   NEWNORMAL — 매매 기록 · 분기 복기 (nn-journal.js)

   맥락의 ④ 보유한다 단계에서 실제로 벌어진 일을 남긴다.
   "무엇을 샀다"가 아니라 "왜 샀고, 무엇을 예상했고, 언제 다시 볼 것인가"를
   기록해 두어야 몇 년 뒤에 복기가 된다.

   저널 한 건은 논거(CONVICTION) 하나에 이어 붙일 수 있다.
   그래야 "이 판단이 실제 어떤 매매로 이어졌는가"를 되짚을 수 있다.

   로딩 순서: nn-core → nn-assets → nn-relations → nn-conviction → nn-journal → nn-modules
   ══════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if(window.__nnJournal) return;

  var KEY = 'nn_journal_v1';
  var RKEY = 'nn_review_v1';

  var ACTIONS = [
    { k:'buy',   lb:'매수',   c:'#5cae94', sign:'+' },
    { k:'add',   lb:'추가매수', c:'#4d8bff', sign:'+' },
    { k:'trim',  lb:'일부매도', c:'#e0a94a', sign:'−' },
    { k:'sell',  lb:'전량매도', c:'#d4677a', sign:'−' },
    { k:'hold',  lb:'그대로 둠', c:'#9ba8b5', sign:'·' },
    { k:'split', lb:'주식 분할', c:'#b28ad4', sign:'×' }      /* 2026-12-27 · 1주가 몇 주로(ratio) — 수량 × · 평단 ÷ */
  ];
  function actionOf(k){
    for(var i=0;i<ACTIONS.length;i++) if(ACTIONS[i].k === k) return ACTIONS[i];
    return ACTIONS[0];
  }

  /* 매도 이유 — 무엇 때문에 팔았는지가 나중에 가장 중요하다 */
  var SELL_WHY = [
    { k:'broken',  lb:'논거가 깨졌다' },
    { k:'value',   lb:'너무 비싸졌다' },
    { k:'risk',    lb:'위험이 커졌다' },
    { k:'rebal',   lb:'비중을 조정했다' },
    { k:'need',    lb:'현금이 필요했다' },
    { k:'other',   lb:'그 밖의 이유' }
  ];

  function load(){
    try{ var a = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(a) ? a : []; }
    catch(e){ return []; }
  }
  function save(a){
    try{ localStorage.setItem(KEY, JSON.stringify(a)); }catch(e){ return false; }
    try{ window.dispatchEvent(new CustomEvent('nn:journal')); }catch(e){}   /* 자산의 수량 · 평단을 다시 센다(nn-position.js) · 매매 기록을 보여 주는 화면이 듣는다 */
    return true;
  }
  function uid(){ return 'jn_' + Date.now().toString(36) + Math.random().toString(36).slice(2,6); }
  function ymdLocal(d){ d = d || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth()+1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }   /* 이 기기의 날짜 — toISOString 은 UTC 라 한국 0~9시에 어제가 됐다 (2026-12-24 · §0-BX) */
  function today(){ return ymdLocal(); }

  function byId(id){
    var a = load();
    for(var i=0;i<a.length;i++) if(a[i].id === id) return a[i];
    return null;
  }

  function create(seed){
    seed = seed || {};
    var a = load();
    var rec = {
      id: uid(),
      date: seed.date || today(),
      action: seed.action || 'buy',
      asset: (seed.asset || '').toUpperCase(),
      price: seed.price || '',
      qty: seed.qty || '',
      ccy: seed.ccy || '', fx: seed.fx || '', fee: seed.fee || '', ratio: seed.ratio || '',   /* 통화 · 그날 환율 · 수수료와 세금 · 분할 비율 (2026-12-27) */
      pos: seed.pos || '',             /* 자산에 반영할 줄의 id — 비어 있으면 자산을 건드리지 않는다(nn-position.js) */
      why: seed.why || [],             /* 왜 이렇게 했나 */
      sellWhy: seed.sellWhy || '',     /* 매도일 때 주된 이유 */
      conviction: seed.conviction || 3,
      risks: seed.risks || [],         /* 그때 예상한 위험 */
      reviewDate: seed.reviewDate || '',
      thesisId: seed.thesisId || '',   /* 어떤 논거에 근거했나 */
      outcome: '',                     /* 나중에 적는 결과 */
      lesson: '',                      /* 나중에 적는 배움 */
      createdAt: new Date().toISOString()
    };
    a.push(rec);
    return save(a) ? rec : null;
  }

  function update(id, patch){
    var a = load(), i = -1;
    for(var k=0;k<a.length;k++) if(a[k].id === id){ i = k; break; }
    if(i < 0) return null;
    Object.keys(patch || {}).forEach(function(key){
      if(key === 'id' || key === 'createdAt') return;
      a[i][key] = patch[key];
    });
    return save(a) ? a[i] : null;
  }

  function remove(id){
    var a = load(), i = -1;
    for(var k=0;k<a.length;k++) if(a[k].id === id){ i = k; break; }
    if(i < 0) return null;
    var gone = a.splice(i,1)[0];
    save(a);
    try{ if(window.__nnRel) window.__nnRel.removeAllOf('journal:' + id); }catch(e){}
    return gone;
  }

  /* ── 되돌리기 ──
     "그때의 생각"과 복기는 여기에만 남는다. 증권사에도 없다.
     한 번 지우면 되살릴 곳이 없으므로 실행취소를 둔다. */
  function restore(rec, at){
    if(!rec || !rec.id) return null;
    var a = load();
    for(var i=0;i<a.length;i++) if(a[i].id === rec.id) return a[i];
    if(typeof at === 'number' && at >= 0 && at <= a.length) a.splice(at, 0, rec);
    else a.push(rec);
    return save(a) ? rec : null;
  }
  function indexOf(id){
    var a = load();
    for(var i=0;i<a.length;i++) if(a[i].id === id) return i;
    return -1;
  }

  /* 최신순 */
  function all(){
    return load().slice().sort(function(a,b){
      return (b.date || '').localeCompare(a.date || '') ||
             (b.createdAt || '').localeCompare(a.createdAt || '');
    });
  }
  function forAsset(tk){
    tk = String(tk || '').toUpperCase();
    return all().filter(function(x){ return (x.asset||'').toUpperCase() === tk; });
  }
  function forThesis(tid){
    return all().filter(function(x){ return x.thesisId === tid; });
  }
  /* 되돌아볼 때가 된 기록 */
  function dueList(){
    var t = today();
    return all().filter(function(x){
      return x.reviewDate && x.reviewDate <= t && !x.outcome;
    });
  }

  /* ── 분기 집계 ── */
  function quarterOf(dateStr){
    var d = String(dateStr || '').slice(0,10);
    if(!/^\d{4}-\d{2}/.test(d)) return null;
    var y = d.slice(0,4), m = parseInt(d.slice(5,7), 10);
    return y + '-Q' + Math.ceil(m / 3);
  }
  function quarters(){
    var set = {};
    all().forEach(function(x){ var q = quarterOf(x.date); if(q) set[q] = 1; });
    try{
      var k = window.KnowledgeNotes;
      if(k && k.data){
        ['books','economics','media','lexicon','thesis'].forEach(function(t){
          (k.data[t] || []).forEach(function(n){
            var q = quarterOf(String(n.date || '').replace(/\./g,'-'));
            if(q) set[q] = 1;
          });
        });
      }
    }catch(e){}
    var cur = quarterOf(today()); if(cur) set[cur] = 1;
    return Object.keys(set).sort().reverse();
  }

  function inQuarter(dateStr, q){ return quarterOf(dateStr) === q; }

  function summary(q){
    var out = { quarter:q, books:0, notes:0, thesisNew:0, thesisBroken:0,
                buys:0, sells:0, journal:0, assets:{} };
    try{
      var k = window.KnowledgeNotes;
      if(k && k.data){
        (k.data.books || []).forEach(function(n){
          if(inQuarter(String(n.date||'').replace(/\./g,'-'), q)) out.books++;
        });
        ['economics','media','lexicon','thesis'].forEach(function(t){
          (k.data[t] || []).forEach(function(n){
            if(inQuarter(String(n.date||'').replace(/\./g,'-'), q)) out.notes++;
          });
        });
      }
    }catch(e){}
    try{
      var C = window.__nnConv;
      if(C){
        C.all().forEach(function(t){
          if(inQuarter(String(t.createdAt||'').slice(0,10), q)) out.thesisNew++;
          (t.history || []).forEach(function(h){
            if(h.status === 'broken' && inQuarter(h.date, q)) out.thesisBroken++;
          });
        });
      }
    }catch(e){}
    all().forEach(function(j){
      if(!inQuarter(j.date, q)) return;
      out.journal++;
      if(j.action === 'buy' || j.action === 'add') out.buys++;
      if(j.action === 'sell' || j.action === 'trim') out.sells++;
      if(j.asset) out.assets[j.asset] = (out.assets[j.asset] || 0) + 1;
    });
    return out;
  }

  /* ── 분기 회고 (직접 작성) ── */
  function loadReviews(){
    try{ var o = JSON.parse(localStorage.getItem(RKEY)); return (o && typeof o==='object') ? o : {}; }
    catch(e){ return {}; }
  }
  function saveReviews(o){
    try{ localStorage.setItem(RKEY, JSON.stringify(o)); return true; }catch(e){ return false; }
  }
  function reviewOf(q){
    var r = loadReviews()[q] || {};
    return { best:r.best||'', worst:r.worst||'', learned:r.learned||'', next:r.next||'' };
  }
  function setReview(q, data){
    var o = loadReviews();
    o[q] = {
      best: String(data.best||'').slice(0,200),
      worst: String(data.worst||'').slice(0,200),
      learned: String(data.learned||'').slice(0,600),
      next: String(data.next||'').slice(0,400)
    };
    if(!o[q].best && !o[q].worst && !o[q].learned && !o[q].next) delete o[q];
    return saveReviews(o);
  }

  window.__nnJournal = {
    ACTIONS:ACTIONS, actionOf:actionOf, SELL_WHY:SELL_WHY,
    all:all, byId:byId, create:create, update:update, remove:remove,
    restore:restore, indexOf:indexOf,
    forAsset:forAsset, forThesis:forThesis, dueList:dueList,
    quarters:quarters, quarterOf:quarterOf, summary:summary,
    reviewOf:reviewOf, setReview:setReview, ymd:ymdLocal
  };
})();

/* ══════════════════════════════════════════════════════════════════════
   화면 — 일지 목록 · 기록하기 · 분기 복기
   ══════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var J = window.__nnJournal;
  if(!J) return;

  function esc(x){ return String(x==null?'':x)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function stars(n){ return '★'.repeat(n) + '☆'.repeat(5-n); }
  function lines(v){ return String(v||'').split('\n').map(function(s){ return s.trim(); }).filter(Boolean); }
  function host(){ return document.getElementById('jn-body'); }

  /* 2026-09-15 — 일기는 NOTES 안 '일기' 칸(nn-daily.js)으로 옮겼다.
     여기 남은 것은 돈이 움직였을 때 쓰는 매매 기록과 분기 복기 둘뿐이고,
     매매 기록은 CONVICTION 종목 상세에서도 바로 보인다(nn-tradelog.js). */
  var view = 'log';   /* log | review */
  var curQ = null;

  /* 가격 × 수량 — 숫자로 읽히면 통화까지, 아니면 적힌 그대로 */
  function pxOf(x){
    var P = window.__nnPos, p = P ? P.num(x.price) : null, q = P ? P.num(x.qty) : null, c = x.ccy || (P ? P.ccyOf(x.asset) : 'USD');
    if(x.action === 'split') return x.ratio ? '1주 → ' + x.ratio + '주' : '';
    var a = p == null ? String(x.price || '') : (c === 'KRW' ? '₩' + Math.round(p).toLocaleString('ko-KR') : '$' + p.toLocaleString('en-US', { minimumFractionDigits:2, maximumFractionDigits:4 }));
    var b = q == null ? String(x.qty || '') : (q > 0 ? q.toLocaleString('ko-KR', { maximumFractionDigits:8 }) + '주' : '');
    return [a, b].filter(Boolean).join(' × ');
  }
  function won(v){ return (v > 0 ? '+' : (v < 0 ? '−' : '')) + '₩' + Math.abs(Math.round(v)).toLocaleString('ko-KR'); }
  function usd(v, c){ return c === 'KRW' ? won(v) : (v > 0 ? '+' : (v < 0 ? '−' : '')) + '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits:2, maximumFractionDigits:2 }); }
  function gains(){ var m = {}; try{ if(window.__nnPos) window.__nnPos.realized().forEach(function(s){ m[s.id] = s; }); }catch(e){} return m; }
  function gainTxt(s){ return usd(s.gain, s.ccy) + (s.ccy === 'KRW' ? '' : ' (' + (s.approx ? '약 ' : '') + won(s.won) + ')'); }
  /* 맨 위 한 줄 — 올해 확정한 손익 */
  function gainBar(){
    var P = window.__nnPos; if(!P) return '';
    var L = P.realized(); if(!L.length) return '';
    var y = J.ymd().slice(0, 4), a = P.sum(L.filter(function(s){ return String(s.date).slice(0, 4) === y; })), b = P.sum(L);
    function one(lb, o){ return '<span>' + lb + ' <b class="' + (o.won >= 0 ? 'up' : 'dn') + '">' + (o.approx ? '약 ' : '') + won(o.won) + '</b><i>' + o.n + '번</i></span>'; }
    return '<div class="jn-gain">' + one('올해 확정한 손익', a) + (b.n > a.n ? one('지금까지', b) : '') + '</div>';
  }

  function thesisTitle(id){
    try{
      var C = window.__nnConv;
      var t = C && C.byId ? C.byId(id) : null;
      return t ? t.title : '';
    }catch(e){ return ''; }
  }

  /* ── 목록 ── */
  /* 일기 화면은 nn-diary.js 가 그린다.
     저장소는 따로 두되(성격이 다르다) 탭만 한 자리에 모은다. */
  function diaryBox(){ return document.getElementById('dy-body'); }
  function showDiary(on){
    var d = diaryBox();
    if(d) d.style.display = on ? '' : 'none';
  }

  function render(){
    var el = host(); if(!el) return;
    var list = J.all();
    var due = J.dueList();
    var G = gains();

    var h = '<div class="jn-tabs">'
      + '<button type="button" class="jn-tab' + (view==='log'?' on':'') + '" data-v="log">매매 기록</button>'
      + '<button type="button" class="jn-tab' + (view==='review'?' on':'') + '" data-v="review">분기 복기</button>'
      + (view==='log' ? '<button type="button" class="jn-new" id="jnNew">＋ 기록하기</button>' : '')
      + '</div>';

    showDiary(false);

    if(view === 'review'){ el.innerHTML = h + reviewHTML(); bindReview(el); return; }

    h += gainBar();
    if(due.length){
      h += '<div class="jn-due"><b>돌아볼 때가 된 기록 ' + due.length + '건</b>'
         + '<span>' + due.map(function(x){ return esc(x.asset || '종목 미상') + ' · ' + esc(x.date); }).join(' / ') + '</span></div>';
    }

    if(!list.length){
      h += '<div class="jn-empty">'
        + '<div class="jn-e-t">아직 기록이 없습니다</div>'
        + '<div class="jn-e-d">사고팔 때 <b>“왜 그렇게 했는지”</b>를 남겨 두는 곳입니다.<br>'
        + '가격과 수량은 증권사에도 남지만, <b>그때의 생각은 여기에만</b> 남습니다.<br>'
        + '1년 뒤 “내가 왜 이걸 샀지?”에 답할 수 있게 됩니다.</div>'
        + '<button type="button" class="jn-new" id="jnNew2">＋ 첫 기록 남기기</button></div>';
    } else {
      h += '<div class="jn-list">' + list.map(function(x){
        var a = J.actionOf(x.action);
        var overdue = x.reviewDate && x.reviewDate <= J.ymd() && !x.outcome;
        var th = thesisTitle(x.thesisId);
        return '<button type="button" class="jn-card" data-id="' + x.id + '">'
          + '<span class="jn-c-side" style="background:' + a.c + '"></span>'
          + '<span class="jn-c-main">'
          +   '<span class="jn-c-top">'
          +     '<span class="jn-c-act" style="color:' + a.c + ';border-color:' + a.c + '55">' + esc(a.lb) + '</span>'
          +     (x.asset ? '<span class="jn-c-tk">' + esc(x.asset) + '</span>' : '')
          +     '<span class="jn-c-date">' + esc(x.date) + '</span>'
          +     '<span class="jn-c-cv">' + stars(x.conviction || 3) + '</span>'
          +   '</span>'
          +   (x.why && x.why.length ? '<span class="jn-c-why">' + esc(x.why[0]) + (x.why.length>1 ? ' 외 ' + (x.why.length-1) + '가지' : '') + '</span>' : '')
          +   '<span class="jn-c-meta">'
          +     (pxOf(x) ? '<span>' + esc(pxOf(x)) + '</span>' : '')
          +     (G[x.id] ? '<span class="jn-gn ' + (G[x.id].gain >= 0 ? 'up' : 'dn') + '">' + esc(gainTxt(G[x.id])) + '</span>' : '')
          +     (x.pos ? '<span class="jn-in">자산 반영</span>' : '')
          +     (th ? '<span class="jn-c-th">논거 · ' + esc(th) + '</span>' : '')
          +     (x.reviewDate ? '<span class="' + (overdue?'jn-od':'') + '">복기 ' + esc(x.reviewDate) + '</span>' : '')
          +     (x.outcome ? '<span class="jn-done">복기함</span>' : '')
          +   '</span>'
          + '</span></button>';
      }).join('') + '</div>';
    }
    el.innerHTML = h;
    bindTabs(el);
    ['jnNew','jnNew2'].forEach(function(id){
      var b = el.querySelector('#' + id);
      if(b) b.onclick = function(){ if(window.__nnJnEditor) window.__nnJnEditor(null); };
    });
    el.querySelectorAll('.jn-card').forEach(function(b){
      b.onclick = function(){ openDetail(b.getAttribute('data-id')); };
    });
  }

  function bindTabs(el){
    el.querySelectorAll('.jn-tab').forEach(function(b){
      b.onclick = function(){ view = b.getAttribute('data-v'); render(); };
    });
  }

  /* ── 상세 ── */
  function openDetail(id){
    var x = J.byId(id); if(!x) return;
    var el = host(); if(!el) return;
    showDiary(false);
    var a = J.actionOf(x.action);
    var th = thesisTitle(x.thesisId);
    var gn = gains()[x.id];
    var sw = x.sellWhy ? (J.SELL_WHY.filter(function(s){ return s.k===x.sellWhy; })[0]||{}).lb : '';

    function blk(t, arr){
      if(!arr || !arr.length) return '';
      return '<div class="jn-blk"><div class="jn-blk-t">' + t + '</div><ul>'
           + arr.map(function(v){ return '<li>' + esc(v) + '</li>'; }).join('') + '</ul></div>';
    }

    var h = '<button type="button" class="jn-back" id="jnBack">← 목록으로</button>'
      + '<div class="jn-d-head">'
      +   '<div class="jn-d-line">'
      +     '<span class="jn-c-act" style="color:' + a.c + ';border-color:' + a.c + '55">' + esc(a.lb) + '</span>'
      +     (x.asset ? '<span class="jn-c-tk">' + esc(x.asset) + '</span>' : '')
      +     '<span class="jn-c-date">' + esc(x.date) + '</span>'
      +     '<span class="jn-c-cv">' + stars(x.conviction || 3) + '</span>'
      +   '</div>'
      +   (pxOf(x) ? '<div class="jn-d-px">' + esc(pxOf(x)) + (x.fee ? '<i> · 수수료 ' + esc(x.fee) + '</i>' : '') + (x.fx ? '<i> · 환율 ' + esc(x.fx) + '</i>' : '') + '</div>' : '')
      +   (gn ? '<div class="jn-d-gn ' + (gn.gain >= 0 ? 'up' : 'dn') + '">확정한 손익 <b>' + esc(gainTxt(gn)) + '</b></div>' : '')
      +   (x.action === 'hold' ? '' : '<div class="jn-d-pos">' + (x.pos ? '자산에 반영된 기록이에요 · 고치거나 지우면 자산도 다시 계산돼요' : '자산에는 반영하지 않은 기록이에요 · [고치기]에서 켤 수 있어요') + '</div>')
      +   (sw ? '<div class="jn-d-sw">판 이유 · <b>' + esc(sw) + '</b></div>' : '')
      + '</div>'
      + '<div class="jn-d-acts">'
      +   '<button type="button" class="jn-act" id="jnEdit">고치기</button>'
      +   '<button type="button" class="jn-act" id="jnOut">' + (x.outcome ? '복기 고치기' : '복기 남기기') + '</button>'
      +   '<button type="button" class="jn-act jn-del" id="jnDel">삭제</button>'
      + '</div>'
      + blk('그때 이렇게 생각했다', x.why)
      + blk('그때 예상한 위험', x.risks);

    if(th){
      h += '<div class="jn-blk"><div class="jn-blk-t">근거가 된 논거</div>'
         + '<button type="button" class="jn-th-go" data-t="' + esc(x.thesisId) + '">' + esc(th) + ' →</button></div>';
    }
    if(x.reviewDate){
      h += '<div class="jn-blk"><div class="jn-blk-t">복기 예정</div><div class="jn-rev">' + esc(x.reviewDate) + '</div></div>';
    }
    if(x.outcome || x.lesson){
      h += '<div class="jn-blk jn-out"><div class="jn-blk-t">돌아보니</div>'
         + (x.outcome ? '<div class="jn-out-t">' + esc(x.outcome) + '</div>' : '')
         + (x.lesson ? '<div class="jn-out-l"><b>배운 것</b> ' + esc(x.lesson) + '</div>' : '')
         + '</div>';
    }
    h += '<div id="jnRel"></div>';
    el.innerHTML = h;

    el.querySelector('#jnBack').onclick = render;
    el.querySelector('#jnEdit').onclick = function(){ if(window.__nnJnEditor) window.__nnJnEditor(id); };
    el.querySelector('#jnOut').onclick = function(){ if(window.__nnJnOutcome) window.__nnJnOutcome(id); };
    el.querySelector('#jnDel').onclick = function(){
      var run = function(){
        var at = J.indexOf(id);
        var rels = [];
        try{ if(window.__nnRel) rels = window.__nnRel.rawOf('journal:' + id); }catch(e){}

        var gone = J.remove(id);
        render();
        if(!gone) return;

        var lb = (gone.asset ? gone.asset + ' · ' : '') + (gone.date || '');
        if(window.__nnToast) window.__nnToast(
          '🗑 기록 "' + esc(lb || '날짜 미상') + '" 삭제됨',
          {kind:'del', undo:function(){
            J.restore(gone, at);
            try{ if(window.__nnRel) window.__nnRel.restore(rels); }catch(e){}
            openDetail(gone.id);
            if(window.__nnToast) window.__nnToast('✓ 되돌렸습니다 — 그때의 생각도 그대로입니다');
          }});
      };
      if(window.__nnConfirm) window.__nnConfirm({
        title:'이 기록을 삭제할까요?',
        msg:'그때의 생각과 복기가 함께 사라집니다.' + (x.pos ? ' 자산의 수량과 평단도 이 매매가 없던 것으로 다시 계산합니다.' : '') + ' 삭제 후 잠시 동안은 되돌리기로 복구할 수 있습니다.',
        ok:'삭제', onOk:run });
      else run();
    };
    var tg = el.querySelector('.jn-th-go');
    if(tg) tg.onclick = function(){   /* 2026-12-01: 그 종목 페이지의 논거 카드로 */
      if(window.__nnConvOpen) window.__nnConvOpen(tg.getAttribute('data-t'));
      else if(typeof switchPage === 'function') switchPage('conviction');
    };
    try{
      var rel = el.querySelector('#jnRel');
      if(rel && window.__nnRelPanel) rel.appendChild(window.__nnRelPanel('journal:' + id));
    }catch(e){}
  }

  /* ── 분기 복기 ── */
  function reviewHTML(){
    var qs = J.quarters();
    if(!curQ) curQ = qs[0] || J.quarterOf(J.ymd());
    var s = J.summary(curQ);
    var r = J.reviewOf(curQ);
    var top = Object.keys(s.assets).sort(function(a,b){ return s.assets[b]-s.assets[a]; }).slice(0,5);

    function stat(lb, v, sub){
      return '<div class="jn-st"><div class="jn-st-v">' + v + '</div>'
        + '<div class="jn-st-l">' + lb + '</div>'
        + (sub ? '<div class="jn-st-s">' + sub + '</div>' : '') + '</div>';
    }
    function field(k, lb, val, ph){
      return '<div class="jn-rf"><label class="jn-rf-l">' + lb + '</label>'
        + '<textarea class="jn-rf-i" data-k="' + k + '" rows="2" placeholder="' + ph + '">' + esc(val) + '</textarea></div>';
    }

    return '<div class="jn-qsel">' + qs.map(function(q){
        return '<button type="button" class="jn-q' + (q===curQ?' on':'') + '" data-q="' + q + '">' + q.replace('-',' ') + '</button>';
      }).join('') + '</div>'
      + '<div class="jn-stats">'
      +   stat('읽은 책', s.books, '권')
      +   stat('남긴 기록', s.notes, '개')
      +   stat('새 논거', s.thesisNew, '건')
      +   stat('논거 깨짐', s.thesisBroken, '건')
      +   stat('매수', s.buys, '회')
      +   stat('매도', s.sells, '회')
      + '</div>'
      + (top.length ? '<div class="jn-top">이 분기에 다룬 종목 · ' + top.map(function(t){
          return '<b>' + esc(t) + '</b>' + (s.assets[t]>1 ? '<i>' + s.assets[t] + '</i>' : '');
        }).join(' ') + '</div>' : '')
      + '<div class="jn-rform">'
      +   '<div class="jn-rf-head">이 분기를 돌아보며</div>'
      +   field('best','가장 잘한 판단', r.best, '예: 논거가 깨졌을 때 미루지 않고 정리한 것')
      +   field('worst','가장 아쉬운 판단', r.worst, '예: 깨진 줄 알면서 두 달 더 들고 있었던 것')
      +   field('learned','무엇을 배웠나', r.learned, '예: 깨지는 조건을 미리 적어두지 않으면 판단이 늦어진다')
      +   field('next','다음 분기에 할 것', r.next, '예: 모든 논거에 깨지는 조건을 반드시 적는다')
      +   '<button type="button" class="jn-rsave" id="jnRSave">저장</button>'
      + '</div>';
  }

  function bindReview(el){
    el.querySelectorAll('.jn-q').forEach(function(b){
      b.onclick = function(){ curQ = b.getAttribute('data-q'); render(); };
    });
    var sv = el.querySelector('#jnRSave');
    if(sv) sv.onclick = function(){
      var data = {};
      el.querySelectorAll('.jn-rf-i').forEach(function(t){ data[t.getAttribute('data-k')] = t.value; });
      if(!J.setReview(curQ, data)){
        if(window.__nnToast) window.__nnToast('저장하지 못했습니다 · 저장 공간을 확인해 주세요', {kind:'del'});
        return;
      }
      if(window.__nnToast) window.__nnToast('✓ ' + curQ + ' 복기를 저장했습니다');
    };
  }

  window.__nnJnRender = render;
  window.__nnJnFmt = { px:pxOf, gain:gainTxt, won:won, money:usd };
  window.__nnJnOpen = openDetail;
  /* date 를 주면 그 날짜로 새 기록 창까지 연다. 없으면 매매 기록 목록만 */
  window.__nnJnGoto = function(date){
    view = 'log';
    if(typeof switchPage === 'function') switchPage('journal');
    setTimeout(function(){
      try{
        render();
        if(date && window.__nnJnEditor) window.__nnJnEditor(null, { date:date });
      }catch(e){}
    }, 240);
  };
  /* 옛 이름 diary 로 불러도 매매 기록으로 (일기는 NOTES 로 갔다) */
  window.__nnJnSetView = function(v){ view = (v === 'review') ? 'review' : 'log'; render(); };
})();

/* ══════════════════════════════════════════════════════════════════════
   기록하기 / 고치기 · 복기 남기기
   ══════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var J = window.__nnJournal;
  if(!J) return;

  function esc(x){ return String(x==null?'':x)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function lines(v){ return String(v||'').split('\n').map(function(s){ return s.trim(); }).filter(Boolean); }

  function thesisOptions(sel){
    var out = '<option value="">연결 안 함</option>';
    try{
      var C = window.__nnConv;
      if(C) C.all().forEach(function(t){
        out += '<option value="' + esc(t.id) + '"' + (t.id===sel?' selected':'') + '>'
             + esc((t.asset ? t.asset + ' · ' : '') + (t.title||'제목 없음')) + '</option>';
      });
    }catch(e){}
    return out;
  }

  function P(){ return window.__nnPos; }
  function mon(v, ccy){
    if(v == null || !isFinite(v)) return '—';
    if(ccy === 'KRW') return '₩' + Math.round(v).toLocaleString('ko-KR');
    var d = Math.abs(v) > 0 && Math.abs(v) < 1 ? 4 : 2;
    return (v < 0 ? '−' : '') + '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits:2, maximumFractionDigits:d });
  }
  function sgnMon(v, ccy){ return (v > 0 ? '+' : (v < 0 ? '−' : '')) + mon(Math.abs(v), ccy); }
  function shTxt(n){ return (+n || 0).toLocaleString('ko-KR', { maximumFractionDigits:8 }) + '주'; }
  function daysAgo(d){ var a = Date.parse(J.ymd() + 'T12:00:00'), b = Date.parse(String(d) + 'T12:00:00'); return isFinite(b) ? Math.round((a - b) / 864e5) : 0; }

  /* seed 는 새로 쓸 때만 쓰는 초기값 { date, asset, action, qty }. 일기에서 날짜를, 종목 화면에서 종목을 넘겨준다.
     2026-12-27 — '자산에도 반영' 칸. 저장하면 ASSETS 의 수량 · 평단이 함께 바뀐다(셈은 nn-position.js).
       · 저장하기 전에 '15주 → 20주 · 평단 $320 → $340' 을 먼저 보여 준다.
       · 옛 기록을 고칠 때와, 나흘 넘게 지난 날짜로 새로 적을 때는 꺼 둔 채 시작한다 — 이미 적어 둔 수량에 들어 있을 수 있어서. */
  function openEditor(id, seed){
    var x = id ? J.byId(id) : null;
    seed = seed || {};
    var prev = document.getElementById('jnEd'); if(prev) prev.remove();
    var ov = document.createElement('div');
    ov.id = 'jnEd'; ov.className = 'hub-modal-ov';
    var v0 = function(k){ return esc(x ? (x[k] == null ? '' : x[k]) : (seed[k] || '')); };

    ov.innerHTML = '<div class="hub-modal jn-modal">'
      + '<div class="hm-title">' + (x ? '매매 기록 고치기' : '매매 기록') + '</div>'
      + '<div class="jn-hint">사고판 것을 한 번 적으면 자산의 수량과 평단도 함께 바뀝니다. '
      +   '아래에는 <b>그때의 생각</b>을 남기세요. 1년 뒤 가장 값진 부분이 됩니다.</div>'
      + '<div class="jn-form">'
      +   '<div class="jn-acts" id="jnActs"></div>'
      +   '<div class="jn-row2">'
      +     '<div><label class="hm-lb" for="jnA">종목</label><input class="hm-in" id="jnA" maxlength="12" placeholder="TSLA · 005930" value="' + v0('asset') + '"><div class="jn-bad" id="jnAE" role="alert" hidden></div></div>'
      +     '<div><label class="hm-lb" for="jnD">날짜</label><input class="hm-in" id="jnD" type="date" value="' + esc(x ? x.date : (seed.date || J.ymd())) + '"></div>'
      +   '</div>'
      +   '<div class="jn-row2 jn-trade">'
      +     '<div><label class="hm-lb" for="jnP">가격 <span class="hm-hint" id="jnPu"></span></label><input class="hm-in" id="jnP" inputmode="decimal" maxlength="16" placeholder="394.02" value="' + v0('price') + '"><div class="jn-bad" id="jnPE" role="alert" hidden></div><button type="button" class="jn-fill" id="jnPnow" hidden></button></div>'
      +     '<div><label class="hm-lb" for="jnQ">수량</label><input class="hm-in" id="jnQ" inputmode="decimal" maxlength="16" placeholder="10" value="' + v0('qty') + '"><div class="jn-bad" id="jnQE" role="alert" hidden></div><button type="button" class="jn-fill" id="jnQall" hidden></button></div>'
      +   '</div>'
      +   '<div class="jn-row2 jn-trade">'
      +     '<div id="jnFxBox"><label class="hm-lb" for="jnFx">그날 환율 <span class="hm-hint" id="jnFxH">(원화 손익용)</span></label><input class="hm-in" id="jnFx" inputmode="decimal" maxlength="10" placeholder="모르면 비워 두세요" value="' + v0('fx') + '"><div class="jn-bad" id="jnFxE" role="alert" hidden></div></div>'
      +     '<div><label class="hm-lb" for="jnFee">수수료 · 세금 <span class="hm-hint">(선택)</span></label><input class="hm-in" id="jnFee" inputmode="decimal" maxlength="12" placeholder="0" value="' + v0('fee') + '"><div class="jn-bad" id="jnFeeE" role="alert" hidden></div></div>'
      +   '</div>'
      +   '<div class="jn-split" style="display:none"><label class="hm-lb" for="jnRt">1주가 몇 주가 됐나 <span class="hm-hint">(3주로 나뉘면 3 · 10주가 1주로 합쳐지면 0.1)</span></label><input class="hm-in" id="jnRt" inputmode="decimal" maxlength="8" placeholder="3" value="' + v0('ratio') + '"><div class="jn-bad" id="jnRtE" role="alert" hidden></div></div>'
      +   '<div class="jn-pos" id="jnPos"></div>'
      +   '<div class="jn-sellwhy" id="jnSW" style="display:none">'
      +     '<label class="hm-lb">판 이유 <span class="hm-hint">(가장 큰 것 하나)</span></label>'
      +     '<div class="jn-sw-opts" id="jnSWOpts"></div>'
      +   '</div>'
      +   '<label class="hm-lb" for="jnW">그때 이렇게 생각했다 <span class="hm-hint">(한 줄에 하나씩)</span></label>'
      +   '<textarea class="hm-in jn-ta" id="jnW" rows="3" placeholder="20년 버틸 구조를 만들기로 했다&#10;기간이 수익률보다 크다는 것을 확인했다">' + esc(x ? (x.why||[]).join('\n') : '') + '</textarea>'
      +   '<label class="hm-lb" for="jnK">그때 예상한 위험</label>'
      +   '<textarea class="hm-in jn-ta jn-ta-risk" id="jnK" rows="2" placeholder="장기 횡보장에 들어설 가능성&#10;내가 하락장에서 못 버틸 가능성">' + esc(x ? (x.risks||[]).join('\n') : '') + '</textarea>'
      +   '<label class="hm-lb">그때의 확신</label>'
      +   '<div class="cv-stars" id="jnCv"></div>'
      +   '<div class="jn-row2">'
      +     '<div><label class="hm-lb" for="jnT">근거가 된 투자 논거 <span class="hm-hint">(선택)</span></label><select class="hm-in jn-sel" id="jnT">' + thesisOptions(x ? x.thesisId : (seed.thesisId || '')) + '</select></div>'
      +     '<div><label class="hm-lb" for="jnR">복기 예정 <span class="hm-hint">(선택)</span></label><input class="hm-in" id="jnR" type="date" value="' + esc(x ? x.reviewDate : '') + '"></div>'
      +   '</div>'
      + '</div>'
      + '<div class="hm-btns"><button type="button" class="hm-btn hm-cancel">취소</button>'
      + '<button type="button" class="hm-btn hm-save" id="jnOk">' + (x ? '저장' : '기록') + '</button></div></div>';
    document.body.appendChild(ov);
    function $(s){ return ov.querySelector(s); }
    function val(s){ return ($(s).value || '').trim(); }
    function tk(){ return val('#jnA').toUpperCase(); }

    /* 행동 선택 */
    var act = x ? x.action : (seed.action || (seed.asset && P() && P().held(seed.asset) ? 'add' : 'buy'));
    var actBox = $('#jnActs');
    var swBox = $('#jnSW');
    function paintActs(){
      actBox.innerHTML = J.ACTIONS.map(function(a){
        return '<button type="button" class="jn-a' + (a.k===act?' on':'') + '" data-k="' + a.k + '" aria-pressed="' + (a.k===act) + '"'
          + (a.k===act ? ' style="border-color:' + a.c + ';color:' + a.c + '"' : '') + '>' + a.lb + '</button>';
      }).join('');
      actBox.querySelectorAll('.jn-a').forEach(function(b){
        b.onclick = function(){ act = b.getAttribute('data-k'); paintActs(); toggleSW(); FLD.forEach(function(f){ mark(f.s, wrong(f)); }); paintPos(); if(act === 'sell' && !val('#jnQ') && !$('#jnQall').hidden) $('#jnQall').click(); };   /* 전량매도 — 가진 수량을 채워 준다 */
      });
      var tr = act === 'hold' || act === 'split' ? 'none' : '';
      ov.querySelectorAll('.jn-trade').forEach(function(el){ el.style.display = tr; });
      $('.jn-split').style.display = act === 'split' ? '' : 'none';
    }
    var sw = x ? x.sellWhy : '';
    function toggleSW(){
      var need = (act === 'sell' || act === 'trim');
      swBox.style.display = need ? '' : 'none';
      if(!need) return;
      var o = $('#jnSWOpts');
      o.innerHTML = J.SELL_WHY.map(function(s){
        return '<button type="button" class="jn-sw' + (s.k===sw?' on':'') + '" data-k="' + s.k + '">' + s.lb + '</button>';
      }).join('');
      o.querySelectorAll('.jn-sw').forEach(function(b){
        b.onclick = function(){ sw = b.getAttribute('data-k'); toggleSW(); };
      });
    }

    /* ── 숫자 칸 살피기 (2026-12-27 · §0-CB) ──
       '262.10.5' 처럼 숫자로 읽히지 않는 값을 적으면 알림 없이 기록만 남고 자산은 그대로였다. 환율 · 수수료 칸은 그 값만 조용히 버려졌다.
       이제 칸 아래에 바로 알려 주고, 고치기 전에는 저장하지 않는다. '1,000' · '$394.02' · '10주' 는 예전처럼 받는다.
       '262,10' 이나 '262 10' 은 쉼표 · 빈칸을 빼면 26210 이 되어 버리므로 되묻는다.
       옛 기록에 적혀 있던 글자('—' 같은 것)는 손대지 않았으면 그냥 둔다. */
    var FLD = [
      { s:'#jnP',   k:'price', lb:'가격',   ex:'262.10', tr:1 },
      { s:'#jnQ',   k:'qty',   lb:'수량',   ex:'10',     tr:1, pos:1 },
      { s:'#jnFx',  k:'fx',    lb:'환율',   ex:'1398.5', tr:1, pos:1, usd:1 },
      { s:'#jnFee', k:'fee',   lb:'수수료', ex:'2.5',    tr:1 },
      { s:'#jnRt',  k:'ratio', lb:'비율',   ex:'3',      sp:1, pos:1 }
    ];
    function readNum(v){                              /* 숫자 · null = 못 읽음 */
      var t = String(v).trim().replace(/^([+\-]?)\s*[$₩￦]\s*/, '$1').replace(/\s*(주|원|달러|개|USD|KRW)$/i, '');
      if(/[\d.,]\s+[\d.,]/.test(t)) return null;
      if(t.indexOf(',') >= 0 && !/^[+\-]?\d{1,3}(,\d{3})+(\.\d*)?$/.test(t)) return null;
      return P() ? P().num(v) : (isFinite(+t.replace(/,/g, '')) ? +t.replace(/,/g, '') : null);
    }
    function used(f){ return f.sp ? act === 'split' : (act !== 'hold' && act !== 'split' && !(f.usd && curCcy() === 'KRW')); }
    function wrong(f){                                /* 이 칸의 잘못 한 줄 · 없으면 '' */
      if(!used(f)) return '';
      var v = val(f.s); if(!v || (x && v === String(x[f.k] == null ? '' : x[f.k]).trim() && (x.action === 'split') === (act === 'split'))) return '';
      var n = readNum(v);
      if(n == null) return '숫자로 읽을 수 없어요. 예: ' + f.ex;
      if(n < 0) return '0보다 작을 수 없어요';
      if(f.pos && n === 0) return '0보다 커야 해요';
      return '';
    }
    function mark(sel, msg){
      var i = $(sel), e = $(sel + 'E');
      i.classList.toggle('jn-badin', !!msg); if(msg){ i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', e.id); } else { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); }
      e.hidden = !msg; e.textContent = msg || '';
    }
    /* 저장하기 전 — 잘못된 칸을 모두 표시하고 첫 칸을 돌려준다 */
    function firstBad(){
      var hit = null, trade = act !== 'hold' && act !== 'split';
      var a = !tk() && ((trade && (val('#jnP') || val('#jnQ'))) || (act === 'split' && val('#jnRt'))) ? '종목을 적어 주세요' : '';
      mark('#jnA', a); if(a) hit = { s:'#jnA', lb:'종목' };
      FLD.forEach(function(f){ var m = wrong(f); if(!m && f.sp && used(f) && tk() && !val(f.s)) m = '1주가 몇 주가 됐는지 적어 주세요'; mark(f.s, m); if(m && !hit) hit = f; });
      return hit;
    }
    FLD.forEach(function(f){
      $(f.s).addEventListener('blur', function(){ mark(f.s, wrong(f)); });
      $(f.s).addEventListener('input', function(){ if(!$(f.s + 'E').hidden) mark(f.s, wrong(f)); });
    });
    $('#jnA').addEventListener('input', function(){ mark('#jnA', ''); });

    /* ── 자산에도 반영 ── */
    var on = x ? !!x.pos : null;              /* null = 아직 사람이 안 고름(알아서 정함) */
    var pick = x ? (x.pos || '') : '', ccy = x && x.ccy ? x.ccy : '', last = null;
    function curCcy(){ return ccy || (P() ? P().ccyOf(tk()) : 'USD'); }
    function plan(){
      return P() ? P().plan({ id:x ? x.id : '', createdAt:x ? x.createdAt : '', action:act, asset:tk(), qty:val('#jnQ'), price:val('#jnP'), fee:val('#jnFee'), fx:curCcy()==='KRW' ? '' : val('#jnFx'), ratio:val('#jnRt'), date:val('#jnD'), ccy:curCcy(), pos:pick }) : null;
    }
    function autoOn(p){ return !x && !(p.row && p.from && p.from.sh > 0 && daysAgo(val('#jnD')) > 4); }
    function paintPos(){
      var box = $('#jnPos'), c = curCcy(), p = last = plan(), h = '';
      $('#jnPu').textContent = '(' + (c === 'KRW' ? '원' : '달러') + ')';
      $('#jnFxBox').style.visibility = c === 'KRW' ? 'hidden' : '';
      var q = $('#jnQall'), hv = p && p.from && p.from.sh > 0 ? p.from.sh : 0;
      if(p && !p.from && tk() && P()){ var sm = P().rowsOf(tk()).filter(P().isHeld)[0]; hv = sm ? (P().num(sm.shares) || 0) : 0; }
      q.hidden = !(hv > 0 && (act === 'sell' || act === 'trim') && P().num(val('#jnQ')) !== hv);
      if(!q.hidden){ q.textContent = '가진 ' + shTxt(hv) + ' 모두'; q.onclick = function(){ $('#jnQ').value = hv; paintPos(); }; }
      if(!p || p.why === 'none' || !tk()){ box.innerHTML = ''; box.className = 'jn-pos'; return; }
      var use = on == null ? autoOn(p) : on, can = !p.why && !p.old;
      var bw = FLD.filter(function(f){ return (f.k === 'price' || f.k === 'qty' || f.k === 'ratio') && wrong(f); });
      if(bw.length){ can = false; h = '<div class="jp-w">' + bw.map(function(f){ return f.lb + ' 칸(‘' + esc(val(f.s)) + '’)'; }).join('과 ') + '을 고치면 자산이 어떻게 바뀌는지 보여 드려요.</div>'; }
      else if(p.old) h = '<div class="jp-m">이 기록은 자산 수량을 직접 맞추시기 전 것이라, 고쳐도 지금 수량은 그대로예요.</div>';
      else if(p.why === 'nohold') h = '<div class="jp-m">ASSETS 에 가진 ' + esc(tk()) + '이(가) 없어서 자산은 바뀌지 않고, 기록만 남아요.</div>';
      else if(p.why) h = '<div class="jp-m">' + (act === 'split' ? '비율을' : '가격과 수량을') + ' 적으면 자산이 어떻게 바뀌는지 여기에 보여 드려요.</div>';
      else {
        h = '<button type="button" class="jp-sw' + (use ? ' on' : '') + '" role="switch" aria-checked="' + use + '" id="jnPosSw"><i></i><span>자산에도 반영</span></button>';
        if(p.rows.length > 1) h += '<select class="hm-in jp-row" id="jnPosRow" aria-label="반영할 자산 줄">' + p.rows.map(function(r){ return '<option value="' + esc(r.id) + '"' + (p.row && r.id === p.row.id ? ' selected' : '') + '>' + esc((r.name || r.ticker) + ' · ' + shTxt(P().num(r.shares) || 0)) + '</option>'; }).join('') + '</select>';
        if(use){
          h += '<div class="jp-c"><span>' + esc(tk()) + '</span><b>' + shTxt(p.from.sh) + '</b><em>→</em><b class="n">' + shTxt(p.to.sh) + '</b>'
            + (p.to.sh > 0 ? '<span class="s">평단</span><b>' + (p.from.avg ? mon(p.from.avg, p.ccy) : '—') + '</b><em>→</em><b class="n">' + (p.to.avg ? mon(p.to.avg, p.ccy) : '—') + '</b>' : '<span class="s">모두 정리</span>') + '</div>';
          if(p.sell && p.sell.gain != null){
            var w = p.sell.won != null ? p.sell.won : p.sell.gain * (p.sell.sfx || P().fxNow());
            h += '<div class="jp-g ' + (p.sell.gain >= 0 ? 'up' : 'dn') + '">이번에 확정되는 손익 <b>' + sgnMon(p.sell.gain, p.ccy) + '</b>' + (p.ccy === 'KRW' ? '' : ' <span>(' + (p.sell.won == null ? '약 ' : '') + sgnMon(w, 'KRW') + ')</span>') + '</div>';
          } else if(p.sell) h += '<div class="jp-m">ASSETS 에 평단이 비어 있어 손익은 계산하지 못해요.</div>';
          if(p.over) h += '<div class="jp-w">가진 ' + shTxt(p.from.sh) + '보다 많이 적으셨어요. 수량을 한 번 봐 주세요.</div>';
          h += '<div class="jp-m">현금 칸은 바꾸지 않아요.' + (p.isNew ? ' ASSETS 에 ' + esc(tk()) + ' 줄을 새로 만들어요.' : '') + '</div>';
        } else h += '<div class="jp-m">' + (on == null || x ? '지금 자산 ' + shTxt(p.from.sh) + '에 이미 들어 있는 매매라면 그대로 두세요. 아니면 켜 주세요.' : '기록만 남고 자산은 그대로예요.') + '</div>';
      }
      box.className = 'jn-pos show' + (can && use ? ' on' : '');
      box.innerHTML = h;
      var sb = $('#jnPosSw'); if(sb) sb.onclick = function(){ on = !use; paintPos(); };
      var rs = $('#jnPosRow'); if(rs) rs.onchange = function(){ pick = rs.value; paintPos(); };
    }
    paintActs(); toggleSW(); paintPos();
    ['#jnA','#jnP','#jnQ','#jnFx','#jnFee','#jnRt','#jnD'].forEach(function(s){ $(s).addEventListener('input', paintPos); });

    /* 지금 가격 · 그날 환율 — 받아지면 넣어 준다(적어 둔 값은 건드리지 않는다) */
    var fxMine = !!val('#jnFx'), askN = 0;
    $('#jnFx').addEventListener('input', function(){ fxMine = true; });
    function ask(){
      var t = tk(), n = ++askN, D = window.__rxData, pb = $('#jnPnow'), day = val('#jnD'), c = curCcy();
      pb.hidden = true;
      if(t && D && D.quotes && act !== 'hold' && act !== 'split' && daysAgo(day) <= 0){
        var m = c === 'KRW' ? 'kr' : 'us';
        D.quotes([{ market:m, sym:t }]).then(function(j){
          var o = j && j[m] && (j[m][t] || null); if(n !== askN || !o || !(o.price > 0) || val('#jnP')) return;
          pb.textContent = '지금 ' + mon(o.price, c) + ' 넣기'; pb.hidden = false;
          pb.onclick = function(){ $('#jnP').value = o.price; pb.hidden = true; paintPos(); };
        }, function(){});
      }
      if(c === 'KRW' || fxMine) return;
      var put = function(v, why){ if(n !== askN || fxMine || !(v > 0)) return; $('#jnFx').value = Math.round(v * 100) / 100; $('#jnFxH').textContent = why; paintPos(); };
      if(daysAgo(day) <= 0){ if(P()) put(P().fxNow(), '(지금 환율)'); return; }
      $('#jnFx').value = '';
      if(D && D.hist) D.hist(['KRW=X'], daysAgo(day) > 350 ? '10y' : '1y', daysAgo(day) > 350 ? '1wk' : '1d', 12 * 3600e3).then(function(h){
        var s = h && h['KRW=X']; if(!s || !s.t) return;
        var end = Date.parse(day + 'T23:59:59Z') / 1000, v = null;
        for(var i = 0; i < s.t.length && s.t[i] <= end; i++) v = s.c[i];
        put(v, '(그날 종가)');
      }, function(){});
    }
    var askT = 0;
    function askSoon(){ clearTimeout(askT); askT = setTimeout(ask, 450); }
    $('#jnA').addEventListener('change', function(){ setTimeout(function(){ paintPos(); askSoon(); }, 0); });
    $('#jnD').addEventListener('change', askSoon);
    if(!x || !x.fx) askSoon();

    /* 확신 별 */
    var cv = x ? (x.conviction || 3) : 3;
    var cvBox = ov.querySelector('#jnCv');
    function paintCv(){
      cvBox.innerHTML = [1,2,3,4,5].map(function(n){
        return '<button type="button" class="cv-star' + (n<=cv?' on':'') + '" data-n="' + n + '" aria-label="확신 ' + n + '">★</button>';
      }).join('') + '<span class="cv-star-lb">' + ['','거의 확신 없음','조금 믿는다','보통','꽤 믿는다','매우 확신한다'][cv] + '</span>';
      cvBox.querySelectorAll('.cv-star').forEach(function(b){
        b.onclick = function(){ cv = parseInt(b.getAttribute('data-n'),10); paintCv(); };
      });
    }
    paintCv();

    function close(){ clearTimeout(askT); askN++; ov.classList.remove('show'); setTimeout(function(){ if(ov.parentNode) ov.remove(); }, 200); }
    ov.querySelector('.hm-cancel').onclick = close;
    ov.onclick = function(e){ if(e.target === ov) close(); };
    ov.addEventListener('keydown', function(e){ if(e.key === 'Escape'){ e.preventDefault(); close(); } });

    ov.querySelector('#jnOk').onclick = function(){ save(false); };
    function save(sure){
      var trade = act !== 'hold' && act !== 'split', c = curCcy();
      var bad = firstBad();
      if(bad){
        var bi = $(bad.s); try{ bi.focus(); bi.select(); }catch(e){}
        if(window.__nnToast) window.__nnToast('아직 저장하지 않았어요 · ' + bad.lb + ' 칸을 봐 주세요', {kind:'del'});
        return;
      }
      if($('#jnD').validity && $('#jnD').validity.badInput){ $('#jnD').focus(); if(window.__nnToast) window.__nnToast('아직 저장하지 않았어요 · 날짜를 끝까지 적어 주세요', {kind:'del'}); return; }
      var payload = {
        date: ov.querySelector('#jnD').value || J.ymd(),
        action: act,
        asset: tk(),
        price: trade ? val('#jnP') : (x && act === 'hold' ? x.price : ''),
        qty: trade ? val('#jnQ') : (x && act === 'hold' ? x.qty : ''),
        ccy: act === 'hold' ? (x && x.ccy || '') : c,
        fx: trade && c !== 'KRW' ? val('#jnFx') : '',
        fee: trade ? val('#jnFee') : '',
        ratio: act === 'split' ? val('#jnRt') : '',
        why: lines(ov.querySelector('#jnW').value),
        risks: lines(ov.querySelector('#jnK').value),
        sellWhy: (act==='sell'||act==='trim') ? sw : '',
        conviction: cv,
        reviewDate: ov.querySelector('#jnR').value || '',
        thesisId: ov.querySelector('#jnT').value || ''
      };
      if(!payload.asset && !payload.why.length){
        if(window.__nnToast) window.__nnToast('종목이나 생각 중 하나는 적어 주세요', {kind:'del'});
        return;
      }
      /* 가격이나 수량을 비워 두면 자산이 안 바뀐다 — 모르고 지나가지 않게 한 번 묻는다(생각만 남기실 수도 있으니 막지는 않는다) */
      var hole = trade && payload.asset ? [!payload.price && '가격', !payload.qty && '수량'].filter(Boolean) : [];
      if(hole.length && !sure && window.__nnConfirm && !(x && !x.pos && x.price === payload.price && x.qty === payload.qty)){
        window.__nnConfirm({ icon:'✎', danger:false, title:hole.join('과 ') + '이 비어 있어요', msg:'이대로 저장하면 기록만 남고, 자산의 수량과 평균 단가는 ' + (x && x.pos ? '이 매매가 없던 것으로 돌아가요.' : '바뀌지 않아요.'), ok:'기록만 남기기', onOk:function(){ save(true); } });
        return;
      }
      paintPos();
      var p = last, made = null, use = p && !p.why && !p.old && (on == null ? autoOn(p) : on);
      if(p && p.old) payload.pos = x.pos;                                   /* 맞추기 전 기록 — 어디에 들어 있던 것인지는 남긴다 */
      else if(use){
        if(p.row) payload.pos = p.row.id;
        else { made = P().ensureRow(payload.asset, c, nameOf(payload.asset), P().num(payload.price)); payload.pos = made ? made.id : ''; }
      } else payload.pos = '';
      var old = x ? JSON.parse(JSON.stringify(x)) : null;
      var res = x ? J.update(x.id, payload) : J.create(payload);
      if(!res){ if(made && made.made) P().dropRow(made.id); if(window.__nnToast) window.__nnToast('저장하지 못했습니다 · 저장 공간을 확인해 주세요', {kind:'del'}); return; }
      close();
      if(window.__nnJnOpen) window.__nnJnOpen(res.id);
      var moved = use || (old && old.pos && old.pos !== payload.pos);
      if(window.__nnToast) window.__nnToast((x ? '✓ 저장했습니다' : '✓ 기록했습니다') + (use ? ' · 자산 ' + esc(payload.asset) + ' ' + shTxt(p.from.sh) + ' → ' + shTxt(p.to.sh) : (moved ? ' · 자산에서도 뺐습니다' : '')),
        moved ? { undo:function(){
          if(old){ var back = {}; Object.keys(payload).forEach(function(k){ back[k] = old[k] == null ? '' : old[k]; }); J.update(old.id, back); } else J.remove(res.id);
          if(made && made.made) P().dropRow(made.id);
          if(window.__nnJnRender) window.__nnJnRender();
          window.__nnToast('↩ 자산도 함께 되돌렸습니다');
        } } : undefined);
    }
    requestAnimationFrame(function(){ ov.classList.add('show');
      setTimeout(function(){ try{ var ae = document.activeElement; if(ae && ov.contains(ae)) return; ov.querySelector(tk() ? '#jnP' : '#jnA').focus(); }catch(e){} }, 120); });   /* 이미 다른 칸에 적기 시작했으면 커서를 옮기지 않는다 — 수량이 가격 칸에 섞이던 것 (2026-12-27) */
  }
  function nameOf(t){ try{ var e = window.__nnTicker && window.__nnTicker.get(t); return e && e.name || ''; }catch(e){ return ''; } }

  /* ── 복기 남기기 ── */
  function openOutcome(id){
    var x = J.byId(id); if(!x) return;
    var prev = document.getElementById('jnOu'); if(prev) prev.remove();
    var ov = document.createElement('div');
    ov.id = 'jnOu'; ov.className = 'hub-modal-ov';
    ov.innerHTML = '<div class="hub-modal jn-ou-modal">'
      + '<div class="hm-title">돌아보기</div>'
      + '<div class="jn-hint">' + esc(x.date) + ' · ' + esc(x.asset || '종목 미상')
      +   ' 기록을 되짚습니다. <b>맞았는지보다 왜 그렇게 판단했는지</b>가 중요합니다.</div>'
      + (x.why && x.why.length
          ? '<div class="jn-ou-was"><div class="jn-ou-k">그때 이렇게 생각했다</div><ul>'
            + x.why.map(function(v){ return '<li>' + esc(v) + '</li>'; }).join('') + '</ul></div>'
          : '')
      + '<label class="hm-lb">지금 보니 어떤가</label>'
      + '<textarea class="hm-in jn-ta" id="jnOT" rows="3" placeholder="예: 방향은 맞았지만 진입 시점을 서둘렀다">' + esc(x.outcome) + '</textarea>'
      + '<label class="hm-lb" style="margin-top:12px">무엇을 배웠나</label>'
      + '<textarea class="hm-in jn-ta" id="jnOL" rows="3" placeholder="예: 확신이 강할수록 나눠서 사야 한다">' + esc(x.lesson) + '</textarea>'
      + '<div class="hm-btns"><button type="button" class="hm-btn hm-cancel">취소</button>'
      + '<button type="button" class="hm-btn hm-save" id="jnOuOk">저장</button></div></div>';
    document.body.appendChild(ov);
    function close(){ ov.classList.remove('show'); setTimeout(function(){ if(ov.parentNode) ov.remove(); }, 200); }
    ov.querySelector('.hm-cancel').onclick = close;
    ov.onclick = function(e){ if(e.target === ov) close(); };
    ov.querySelector('#jnOuOk').onclick = function(){
      J.update(id, {
        outcome: (ov.querySelector('#jnOT').value || '').trim().slice(0,400),
        lesson: (ov.querySelector('#jnOL').value || '').trim().slice(0,400)
      });
      close();
      if(window.__nnJnOpen) window.__nnJnOpen(id);
      if(window.__nnToast) window.__nnToast('✓ 복기를 남겼습니다');
    };
    requestAnimationFrame(function(){ ov.classList.add('show'); });
  }

  window.__nnJnEditor = openEditor;

  /* 2026-12-27 — 새 칸의 모양(파일이 직접 주입 · nn-style.css 순서 불변) */
  var CSS = [
  '.jn-modal .jn-acts{margin:2px 0 4px}',
  '.jn-fill{margin-top:6px;cursor:pointer;font:600 11.5px Pretendard,sans-serif;padding:5px 10px;border-radius:999px;color:#e8c47e;background:rgba(232,196,126,.1);border:1px solid rgba(232,196,126,.35)}',
  '.jn-fill:hover{background:rgba(232,196,126,.2)}.jn-fill[hidden]{display:none}',
  '.jn-pos{display:none}.jn-pos.show{display:block;margin:14px 0 4px;padding:14px 16px;border-radius:12px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.1);font-family:Pretendard,sans-serif}',
  '.jn-pos.on{background:rgba(232,196,126,.06);border-color:rgba(232,196,126,.34)}',
  '.jp-sw{display:flex;align-items:center;gap:10px;padding:0;border:0;background:none;cursor:pointer;color:#f0ede6;font:600 13px Pretendard,sans-serif}',
  '.jp-sw i{position:relative;width:34px;height:20px;border-radius:999px;background:rgba(255,255,255,.18);transition:background .18s}',
  '.jp-sw i::after{content:"";position:absolute;left:3px;top:3px;width:14px;height:14px;border-radius:50%;background:#fff;transition:transform .18s}',
  '.jp-sw.on i{background:#c9a96e}.jp-sw.on i::after{transform:translateX(14px)}',
  '.jp-row{margin-top:10px}',
  '.jp-c{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 8px;margin-top:12px;font-size:13.5px;color:rgba(240,237,230,.62);font-variant-numeric:tabular-nums}',
  '.jp-c b{font-weight:600;color:rgba(240,237,230,.82)}.jp-c b.n{font-weight:700;color:#fff}.jp-c em{font-style:normal;color:rgba(240,237,230,.4)}.jp-c .s{margin-left:10px}',
  '.jp-g{margin-top:8px;font-size:13px;color:rgba(240,237,230,.7);font-variant-numeric:tabular-nums}.jp-g b{font-size:14.5px}',
  '.jp-g.up b,.jn-gain b.up,.jn-gn.up,.jn-d-gn.up b{color:var(--nn-up,#ff6b6b)!important}.jp-g.dn b,.jn-gain b.dn,.jn-gn.dn,.jn-d-gn.dn b{color:var(--nn-dn,#5b9dff)!important}',
  '.jp-m{margin-top:8px;font-size:12px;line-height:1.6;color:rgba(240,237,230,.52)}.jn-pos>.jp-m:first-child{margin-top:0}',
  '.jn-bad{margin-top:6px;font:500 12px/1.5 Pretendard,sans-serif;color:#ffb37a}.jn-bad[hidden]{display:none}.hm-in.jn-badin,.hm-in.jn-badin:focus{border-color:#ffb37a;box-shadow:0 0 0 3px rgba(255,179,122,.12)}',
  '.jn-pos>.jp-w:first-child{margin-top:0}',
  '.jp-w{margin-top:8px;font-size:12.5px;color:#ffb37a}',
  '.jn-gain{display:flex;flex-wrap:wrap;gap:8px 26px;margin:0 0 18px;padding:15px 20px;border-radius:12px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.09);font:500 13px Pretendard,sans-serif;color:rgba(240,237,230,.66)}',
  '.jn-gain b{margin-left:6px;font-size:17px;font-weight:700;font-variant-numeric:tabular-nums}.jn-gain i{font-style:normal;margin-left:7px;font-size:11.5px;color:rgba(240,237,230,.42)}',
  '.jn-gn{font-weight:700;font-variant-numeric:tabular-nums}.jn-in{color:#d8b97c!important}',
  '.jn-d-px i{font-style:normal;font-size:12.5px;color:rgba(240,237,230,.5)}',
  '.jn-d-gn{margin-top:8px;font:500 13.5px Pretendard,sans-serif;color:rgba(240,237,230,.7)}.jn-d-gn b{font-size:16px}',
  '.jn-d-pos{margin-top:8px;font:400 12px/1.6 Pretendard,sans-serif;color:rgba(240,237,230,.45)}'
  ].join('');
  var st = document.createElement('style'); st.id = 'nnJnPosCss'; st.textContent = CSS; document.head.appendChild(st);
  window.__nnJnOutcome = openOutcome;
})();

/* ══════════════════════════════════════════════════════════════════════
   첫 실행 시 예시 기록 두 건
   하나는 복기까지 끝난 것, 하나는 복기를 기다리는 것으로 만든다.
   ══════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var J = window.__nnJournal;
  if(!J) return;
  var FLAG = 'nn_jn_seed_v1';

  function pickAsset(){
    try{
      var H = window.HOLDINGS || (typeof HOLDINGS !== 'undefined' ? HOLDINGS : []);
      var PREF = ['INFQ','DRAM','VOO','SPY','QQQ','VTI'];
      for(var i=0;i<PREF.length;i++)
        for(var j=0;j<H.length;j++)
          if(String(H[j].tk).toUpperCase() === PREF[i]) return PREF[i];
      if(H.length) return String(H[0].tk).toUpperCase();
    }catch(e){}
    return 'VOO';
  }
  function thesisId(){
    try{
      var C = window.__nnConv;
      if(!C) return '';
      var all = C.all();
      for(var i=0;i<all.length;i++) if(/^\[예시\]/.test(all[i].title||'')) return all[i].id;
      return all.length ? all[0].id : '';
    }catch(e){ return ''; }
  }

  function seed(){
    try{
      if(localStorage.getItem(FLAG) === '1') return;
      if(J.all().length > 0){ localStorage.setItem(FLAG,'1'); return; }

      var tk = pickAsset();
      var tid = thesisId();
      var d = new Date();
      var iso = function(off){
        return J.ymd(new Date(d.getTime() + off*86400000));
      };

      /* ① 복기까지 끝난 기록 — 이 기능이 무엇을 남기는지 보여 준다 */
      var a = J.create({
        date: iso(-120),
        action: 'buy',
        asset: tk,
        price: '—',
        qty: '—',
        why: [
          '수익률보다 버틴 기간이 결과를 좌우한다는 것을 72의 법칙으로 확인했다',
          '개별 종목을 매일 확인하는 습관을 끊고 싶었다',
          '매달 같은 금액을 넣는 구조라면 시장을 보지 않아도 굴러간다'
        ],
        risks: [
          '진입 직후 하락하면 심리적으로 흔들릴 수 있다',
          '20년을 버틴다는 전제가 아직 검증되지 않았다'
        ],
        conviction: 4,
        reviewDate: iso(-30),
        thesisId: tid
      });
      if(a){
        J.update(a.id, {
          outcome: '방향은 맞았다. 다만 한 번에 큰 금액을 넣어 첫 하락 구간에서 계속 잔고를 확인하게 됐다. 결국 팔지는 않았지만 그 두 달은 불필요한 소모였다.',
          lesson: '확신이 강할수록 오히려 나눠서 사야 한다. 확신은 금액이 아니라 기간으로 표현하는 것이 맞다.'
        });
      }

      /* ② 아직 복기하지 않은 기록 — 알림이 어떻게 뜨는지 보여 준다 */
      J.create({
        date: iso(-25),
        action: 'add',
        asset: tk,
        price: '—',
        qty: '—',
        why: [
          '첫 매수 이후 원칙이 흔들리지 않았다 — 같은 방식을 이어간다',
          '지난번 배운 대로 이번에는 나눠서 넣는다'
        ],
        risks: ['평단이 올라가 하락 시 체감 손실이 커진다'],
        conviction: 4,
        reviewDate: iso(-3),
        thesisId: tid
      });

      /* 분기 회고도 한 건 채워 둔다 */
      try{
        var q = J.quarterOf(iso(-120));
        if(q) J.setReview(q, {
          best: '읽은 것을 숫자로 확인한 뒤에 샀다 — 남의 말이 아니라 내 계산으로 결정했다',
          worst: '확신이 크다고 한 번에 넣었다. 분할이라는 원칙을 스스로 어겼다',
          learned: '판단의 방향이 맞아도 실행 방식이 틀리면 불필요한 심리적 비용이 든다. 확신은 금액이 아니라 기간으로 표현하는 것이 맞다.',
          next: '모든 매수는 최소 3회로 나눈다. 논거마다 “깨지는 조건”을 반드시 먼저 적는다.'
        });
      }catch(e){}

      /* 맥락 연결 */
      try{
        var R = window.__nnRel;
        if(R && a && tid) R.add('thesis:' + tid, 'journal:' + a.id, '예시 · 논거 → 실행');
      }catch(e){}

      localStorage.setItem(FLAG,'1');
      if(window.__nnJnRender) window.__nnJnRender();
    }catch(e){}
  }

  (function ready(){
    if(window.__nnConv && window.__nnRel){ setTimeout(seed, 2400); return; }
    setTimeout(ready, 300);
  })();
})();
