/* ══════════════════════════════════════════════════════════════════════
   NEWNORMAL — 지식에서 자본까지 (nn-flow.js)

   "나는 왜 이 자산을 갖고 있는가"에 답하는 화면.
   1~3단계에서 쌓인 것들(기록·맥락·논거·일지)을 한 장으로 모아
   내 지식이 어디까지 흘러갔는지 보여 준다.

   숫자를 세는 데 그치지 않는다. 각 단계를 눌러 실제 기록으로 갈 수 있고,
   자산 하나를 고르면 그 자산에 닿은 갈래를 거슬러 올라간다.

   2026-11-30 — '종목 분석'이 KNOWLEDGE › 종목(공부하는 종목 목록 · 보유 여부와 무관)으로 옮겨 갔다.
     · '보유한다'는 ASSETS › 주식(nn_assets_v1.stocks)만 센다. 종목 분석 목록(HOLDINGS)은 '공부'라 세지 않는다(2026-12-27).
     · 종목 공부 노트도 '기록한다'에 센다(내용이 있는 것만) · 자산별 역추적에 '공부 노트 n'.

   2026-12-01 v5 — CONVICTION 탭이 없어졌다(논거 한 장은 KNOWLEDGE › 종목의 그 종목 맨 위 카드).
     · 여러 종목의 논거를 한눈에 보는 자리는 여기 — '투자 논거' 목록(#flThesis): 상태별 칩(골라 보기) ·
       점검할 때 된 논거 · 줄마다 상태 · 종목 · 제목 · 확신 · 다음 점검 → 누르면 그 종목 페이지의 카드로.
       [＋ 논거 세우기] · [분기 복기](JOURNAL 복기 화면 — 예전 CONVICTION 목록 맨 위 버튼을 옮김).
     · '판단한다' 단계 · 옛 switchPage('conviction') · 주소 #/conviction · 팔레트 '투자 논거' → 이 목록(window.__nnThesisBoard).
     · '논거 없이 들고 있는 종목' → 그 종목 페이지로 가서 편집 창(__nnStocks.newThesis).
     · 점수(유효 비율 따위)는 매기지 않는다 — ABOUT '점수 매기지 않습니다'. 상태별 개수만.
     · 논거가 바뀌면(nn:thesis) FLOW 가 열려 있을 때 다시 그린다.

   로딩 순서: … → nn-conviction.js → nn-journal.js → nn-flow.js → nn-modules.js
   ══════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if(window.__nnFlow) return;

  function esc(x){ return String(x==null?'':x)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  /* ── 단계별 집계 ── */
  function counts(){
    var out = { books:0, notes:0, threads:0, thesis:0, journal:0, assets:0, linked:0 };
    try{
      var k = window.KnowledgeNotes;
      if(k && k.data){
        out.books = (k.data.books || []).length;
        ['economics','media','lexicon','thesis'].forEach(function(t){
          out.notes += (k.data[t] || []).length;
        });
        /* 2026-11-23 (개선제안 S-3): 일기도 '기록한다'에 센다 — 내용이 있는 것만
           2026-11-30: 종목 공부 노트도 (KNOWLEDGE › 종목) */
        (k.data.daily || []).concat(k.data.stock || []).forEach(function(n){
          if(n && n.id && String(n.content || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim()) out.notes++;
        });
      }
    }catch(e){}
    try{
      var R = window.__nnRel;
      if(R){
        var all = R.all();
        out.linked = all.length;
        /* 갈래(뿌리) 수 = 서로 다른 뿌리의 개수 */
        var roots = {};
        all.forEach(function(x){ roots[R.rootOf(x.from)] = 1; });
        out.threads = Object.keys(roots).length;
      }
    }catch(e){}
    try{ if(window.__nnConv) out.thesis = window.__nnConv.all().length; }catch(e){}
    try{ if(window.__nnJournal) out.journal = window.__nnJournal.all().length; }catch(e){}
    try{ out.assets = heldAssets().length; }catch(e){}
    return out;
  }

  /* ── 실제로 들고 있는 것 모으기 ──
     실제 수량·평단이 든 곳은 ASSETS(nn_assets_v1)의 stocks 다.
     HOLDINGS(KNOWLEDGE › 종목 분석 목록)는 2026-11-30 부터 '공부하는 종목' 목록이라
     안 가진 종목도 들어 있다 — 그래서 HOLDINGS 는 세지 않는다.
     (2026-12-27: 예전에는 ASSETS 가 비어 있으면 HOLDINGS 로 대신해, 산 적 없는 종목이 '보유 8종목'으로 나왔다) */
  function heldAssets(){
    var map = {}, order = [];

    function put(tk, nm, src, extra){
      tk = String(tk || '').trim().toUpperCase();
      if(!tk) return;
      if(!map[tk]){
        map[tk] = { tk:tk, nm:'', src:{}, shares:0, ccy:'' };
        order.push(tk);
      }
      var m = map[tk];
      if(!m.nm && nm) m.nm = String(nm).trim();
      m.src[src] = 1;
      if(extra){
        if(extra.shares) m.shares += extra.shares;
        if(extra.ccy && !m.ccy) m.ccy = extra.ccy;
      }
    }

    try{
      var S = JSON.parse(localStorage.getItem('nn_assets_v1') || '{}');
      (S.stocks || []).forEach(function(s){
        if(window.__nnPos && !window.__nnPos.isHeld(s)) return;      /* 다 판 종목(0주)은 '보유'가 아니다 (2026-12-27) */
        var n = parseFloat(s.shares);
        put(s.ticker, s.name, 'assets', { shares: isNaN(n) ? 0 : n, ccy: s.ccy || '' });
      });
    }catch(e){}

    return order.map(function(k){ return map[k]; });
  }

  /* ── 논거 없이 들고 있는 종목 ──
     이 사이트가 던질 수 있는 가장 날카로운 질문.
     종료(closed)된 논거만 남은 것도 '없음'으로 본다 —
     정리한 논거를 근거로 계속 들고 있을 수는 없기 때문이다. */
  function gapList(){
    return heldAssets().filter(function(a){
      try{
        if(!window.__nnConv) return true;
        var live = window.__nnConv.forAsset(a.tk).filter(function(x){
          return x.status !== 'closed';
        });
        return live.length === 0;
      }catch(e){ return true; }
    });
  }

  /* ── 자산별 역추적 ──
     이 자산에 닿은 갈래를 거슬러, 어떤 기록에서 시작했는지 찾는다. */
  function traceAsset(tk){
    var out = { asset:tk, chain:[], thesis:[], journal:[], notes:[] };
    try{
      var R = window.__nnRel;
      if(R){
        var ref = 'asset:' + String(tk).toUpperCase();
        var line = R.lineOf(ref);
        out.chain = line;
      }
    }catch(e){}
    try{
      if(window.__nnConv) out.thesis = window.__nnConv.forAsset(tk);
    }catch(e){}
    try{
      if(window.__nnJournal) out.journal = window.__nnJournal.forAsset(tk);
    }catch(e){}
    try{
      if(window.__nnStocks) out.notes = window.__nnStocks.notesOf(tk);   /* 종목 공부 노트 (KNOWLEDGE › 종목) */
    }catch(e){}
    return out;
  }

  /* ── 자산 목록 (연결된 것 우선) ── */
  function assetList(){
    return heldAssets().map(function(h){
      var t = traceAsset(h.tk);
      return {
        tk: h.tk, nm: h.nm || '',
        src: h.src, shares: h.shares, ccy: h.ccy,
        chainLen: t.chain.length,
        thesisN: t.thesis.length,
        journalN: t.journal.length,
        notesN: t.notes.length,
        linked: !!(t.chain.length > 1 || t.thesis.length || t.journal.length || t.notes.length)
      };
    }).sort(function(a,b){
      if(a.linked !== b.linked) return a.linked ? -1 : 1;
      return (b.chainLen + b.thesisN + b.journalN + b.notesN) - (a.chainLen + a.thesisN + a.journalN + a.notesN);
    });
  }

  window.__nnFlow = { counts:counts, traceAsset:traceAsset, assetList:assetList,
                      heldAssets:heldAssets, gapList:gapList };
})();

/* ══════════════════════════════════════════════════════════════════════
   화면 — 흐름 요약 · 자산별 역추적
   ══════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var F = window.__nnFlow;
  if(!F) return;

  function esc(x){ return String(x==null?'':x)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function host(){ return document.getElementById('fl-body'); }

  var openTk = null;
  var thFlt = '';                      /* 투자 논거 목록 — 고른 상태(빈 값 = 전부) */
  var DONE = { closed:1, broken:1 };
  var ORDER = { active:0, intact:1, weakening:2, watching:3, idea:4, broken:5, closed:6 };
  function today(){ var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function dayDiff(iso){ var a = new Date(today() + 'T00:00:00'), b = new Date(String(iso) + 'T00:00:00'); var n = Math.round((b - a) / 86400000); return isFinite(n) ? n : null; }
  function dots(n){ var h = ''; for(var i = 1; i <= 5; i++) h += i <= n ? '●' : '○'; return h; }

  /* ── 투자 논거 목록 (2026-12-01 · 예전 CONVICTION 목록이 여기로) ── */
  function thesisBoard(){
    var C = window.__nnConv; if(!C) return '';
    var all = C.all(), due = {}, t = today();
    try{ C.dueList().forEach(function(x){ due[x.id] = 1; }); }catch(e){}
    var rows = all.slice().sort(function(a, b){
      var da = due[a.id] ? 0 : 1, db = due[b.id] ? 0 : 1; if(da !== db) return da - db;
      var oa = ORDER[a.status] != null ? ORDER[a.status] : 9, ob = ORDER[b.status] != null ? ORDER[b.status] : 9; if(oa !== ob) return oa - ob;
      return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
    });
    var h = '<div class="fl-th" id="flThesis">'
      + '<div class="fl-th-h"><span class="fl-th-t">투자 논거</span><span class="fl-th-en">CONVICTION</span>'
      +   '<span class="fl-th-d">종목마다 한 장 — 누르면 그 종목 페이지(KNOWLEDGE › 종목)의 논거 카드로 갑니다</span>'
      +   '<span class="fl-th-btns"><button type="button" data-flth="new">＋ 논거 세우기</button><button type="button" data-flth="review" title="매매 기록 전체를 분기 단위로 돌아봅니다">분기 복기</button></span></div>';
    if(!all.length){
      return h + '<div class="fl-th-empty">아직 세운 논거가 없어요. 종목 하나를 두고 <b>“나는 왜 이걸 사는가”</b>를 — 왜 믿는지 · 무엇이 위험한지 · <b>이러면 판다</b>까지 한 장으로 남겨 두는 곳입니다.</div></div>';
    }
    var dueN = rows.filter(function(x){ return due[x.id]; }).length;
    if(dueN) h += '<div class="fl-th-due"><b>점검할 때가 된 논거 ' + dueN + '건</b> — 맨 위에 모았습니다. 그때 세운 근거가 지금도 맞는지 한 번 보세요.</div>';
    var chips = '<button type="button" class="fl-th-chip' + (thFlt ? '' : ' on') + '" data-flt="">전체 <i>' + all.length + '</i></button>';
    C.STATUS.forEach(function(st){
      var n = all.filter(function(x){ return x.status === st.k; }).length;
      if(n) chips += '<button type="button" class="fl-th-chip' + (thFlt === st.k ? ' on' : '') + '" data-flt="' + st.k + '" style="--c:' + esc(st.c) + '"><span></span>' + esc(st.lb) + ' <i>' + n + '</i></button>';
    });
    h += '<div class="fl-th-chips">' + chips + '</div>';
    var shown = thFlt ? rows.filter(function(x){ return x.status === thFlt; }) : rows;
    if(thFlt && !shown.length){ thFlt = ''; shown = rows; }
    h += '<div class="fl-th-list">' + shown.map(function(x){
      var st = C.statusOf(x.status), cv = Math.max(1, Math.min(5, parseInt(x.conviction, 10) || 3));
      var rv = '';
      if(x.nextReview && !DONE[x.status]){
        var n = dayDiff(x.nextReview);
        rv = (n != null && n <= 0) ? '<span class="fl-th-rv od">' + (n === 0 ? '오늘 점검' : '점검 지남 ' + (-n) + '일') + '</span>'
                                    : '<span class="fl-th-rv">점검 ' + esc(x.nextReview.slice(5).replace('-', '.')) + '</span>';
      }
      return '<button type="button" class="fl-th-row' + (DONE[x.status] ? ' done' : '') + '" data-cv="' + esc(x.id) + '" style="--c:' + esc(st.c) + '">'
        + '<span class="fl-th-st">' + esc(st.lb) + '</span>'
        + '<b class="fl-th-tk">' + (x.asset ? esc(x.asset) : '종목 없음') + '</b>'
        + '<span class="fl-th-tt">' + esc(x.title || '제목 없는 논거') + '</span>'
        + '<span class="fl-th-cv" title="확신 ' + cv + '/5">' + dots(cv) + '</span>'
        + rv + '</button>';
    }).join('') + '</div>';
    return h + '</div>';
  }
  function bindBoard(el){
    var box = el.querySelector('#flThesis'); if(!box) return;
    box.querySelectorAll('[data-flt]').forEach(function(b){ b.onclick = function(){ thFlt = b.getAttribute('data-flt') || ''; render(); }; });
    box.querySelectorAll('.fl-th-row').forEach(function(b){
      b.onclick = function(){
        var id = b.getAttribute('data-cv'), x = window.__nnConv && window.__nnConv.byId(id);
        if(x && !x.asset){ if(window.__nnConvEditor) window.__nnConvEditor(id); return; }   /* 종목이 없는 논거 — 종목을 넣도록 편집 창 */
        if(window.__nnThesisGo) window.__nnThesisGo(id);
      };
    });
    var nb = box.querySelector('[data-flth="new"]');
    if(nb) nb.onclick = function(){
      if(window.__nnConvEditor) window.__nnConvEditor(null, { after: function(res){ if(res && res.asset && window.__nnThesisGo) setTimeout(function(){ window.__nnThesisGo(res.id); }, 60); } });
    };
    var rb = box.querySelector('[data-flth="review"]');
    if(rb) rb.onclick = function(){
      if(typeof switchPage === 'function') switchPage('journal');
      setTimeout(function(){ try{ if(window.__nnJnSetView) window.__nnJnSetView('review'); }catch(e){} }, 120);
    };
  }
  function toBoard(id){
    var box = document.getElementById('flThesis'); if(!box) return;
    try{ window.scrollTo({ top: Math.max(0, window.pageYOffset + box.getBoundingClientRect().top - 84), behavior: 'smooth' }); }catch(e){}
    if(id){
      var row = box.querySelector('.fl-th-row[data-cv="' + String(id).replace(/"/g, '') + '"]');
      if(row){ row.classList.remove('hl'); void row.offsetWidth; row.classList.add('hl'); }
    }
  }
  /* 다른 곳에서 '논거 목록'을 연다 — FLOW 로 와서 목록까지 내려간다 */
  window.__nnThesisBoard = function(id){
    var pg = document.getElementById('page-flow');
    if(pg && pg.classList.contains('active')){ render(); setTimeout(function(){ toBoard(id); }, 60); return; }
    window.__nnFlowFocus = 'board'; window.__nnFlowFocusId = id || null;
    if(typeof switchPage === 'function') switchPage('flow');
  };

  var STAGES = [
    { k:'books',   lb:'읽는다',   sub:'BOOKS',      unit:'권', c:'#c9a96e', go:'books' },
    { k:'notes',   lb:'기록한다', sub:'NOTES',      unit:'개', c:'#8fb98f', go:'economics' },
    { k:'threads', lb:'잇는다',   sub:'THREAD',     unit:'갈래', c:'#7ee8c8', go:null },
    { k:'thesis',  lb:'판단한다', sub:'CONVICTION', unit:'건', c:'#4d8bff', go:'board' },
    { k:'journal', lb:'실행한다', sub:'JOURNAL',    unit:'건', c:'#3fc4b0', go:'journal' },
    { k:'assets',  lb:'보유한다', sub:'ASSETS',     unit:'종목', c:'#b28ad4', go:'assets' }
  ];

  function render(){
    var el = host(); if(!el) return;
    var c = F.counts();
    var list = F.assetList();
    var linkedN = list.filter(function(a){ return a.linked; }).length;

    var h = '<div class="fl-stages">' + STAGES.map(function(s, i){
        var n = c[s.k] || 0;
        return (i ? '<span class="fl-ar">→</span>' : '')
          + '<button type="button" class="fl-st' + (n ? '' : ' zero') + '"'
          + (s.go ? ' data-go="' + s.go + '"' : '') + '>'
          +   '<span class="fl-st-bar" style="background:' + s.c + '"></span>'
          +   '<span class="fl-st-n">' + n + '<i>' + s.unit + '</i></span>'
          +   '<span class="fl-st-lb">' + s.lb + '</span>'
          +   '<span class="fl-st-sub">' + s.sub + '</span>'
          + '</button>';
      }).join('') + '</div>';

    /* 한 줄 요약 */
    var gaps = F.gapList();
    h += '<div class="fl-sum">'
      + (linkedN
          ? '보유 ' + c.assets + '종목 중 <b>' + linkedN + '종목</b>이 내 기록과 이어져 있습니다.'
          : '아직 기록과 이어진 자산이 없습니다. 맥락에서 <b>기록과 종목을 이어</b> 보세요.')
      + (gaps.length ? ' 논거 없이 들고 있는 종목이 <b>' + gaps.length + '개</b> 있습니다.' : '')
      + '</div>';

    /* 논거 없이 들고 있는 종목 — 이 화면에서 가장 값진 한 칸 */
    if(c.assets){
      if(gaps.length){
        h += '<div class="fl-gap">'
          + '<div class="fl-gap-h"><span class="fl-gap-t">논거 없이 들고 있는 종목</span>'
          +   '<span class="fl-gap-n">' + gaps.length + '</span></div>'
          + '<div class="fl-gap-d">왜 갖고 있는지 적어 두지 않은 종목입니다. '
          +   '지금 한 줄이라도 남겨 두면, 나중에 판단이 흔들릴 때 무엇을 다시 봐야 하는지 알 수 있습니다.</div>'
          + '<div class="fl-gap-list">' + gaps.map(function(g){
              return '<button type="button" class="fl-gap-i" data-tk="' + esc(g.tk) + '">'
                + '<b>' + esc(g.tk) + '</b>'
                + (g.nm ? '<span>' + esc(g.nm) + '</span>' : '')
                + '<i>＋ 논거 세우기</i></button>';
            }).join('') + '</div>'
          + '</div>';
      } else {
        h += '<div class="fl-gap fl-gap-ok">'
          + '<div class="fl-gap-h"><span class="fl-gap-t">보유한 모든 종목에 논거가 있습니다</span></div>'
          + '<div class="fl-gap-d">왜 갖고 있는지가 전부 기록으로 남아 있습니다.</div>'
          + '</div>';
      }
    }

    /* 투자 논거 목록 (2026-12-01 · 예전 CONVICTION 탭) */
    h += thesisBoard();

    /* 자산별 */
    h += '<div class="fl-sec-t">나는 왜 이걸 갖고 있는가</div>';
    if(!list.length){
      h += '<div class="fl-empty">보유 종목이 없습니다.</div>';
    } else {
      h += '<div class="fl-assets">' + list.map(function(a){
        /* 어디에 들어 있는 종목인지 — 표시용 목록인지 실제 보유 자산인지 */
        var srcLb = (a.src && a.src.assets)
          ? (a.shares ? '보유 ' + (Math.round(a.shares * 100) / 100) + '주' : 'ASSETS')
          : '';
        return '<button type="button" class="fl-as' + (a.linked ? ' on' : '') + (openTk===a.tk ? ' open' : '') + '" data-tk="' + esc(a.tk) + '">'
          + '<span class="fl-as-tk">' + esc(a.tk)
          +   (srcLb ? '<i class="fl-as-src">' + esc(srcLb) + '</i>' : '') + '</span>'
          + (a.nm ? '<span class="fl-as-nm">' + esc(a.nm) + '</span>' : '')
          + (a.linked
              ? '<span class="fl-as-tag">' + [a.chainLen > 1 ? a.chainLen + '칸 갈래' : '',
                  a.thesisN ? '논거 ' + a.thesisN : '', a.journalN ? '매매 기록 ' + a.journalN : '',
                  a.notesN ? '공부 노트 ' + a.notesN : ''].filter(Boolean).join(' · ') + '</span>'
              : '<span class="fl-as-none">아직 이어진 기록 없음</span>')
          + '</button>';
      }).join('') + '</div>';
      if(openTk) h += '<div id="flTrace"></div>';
    }
    el.innerHTML = h;

    el.querySelectorAll('.fl-st[data-go]').forEach(function(b){
      b.onclick = function(){
        var p = b.getAttribute('data-go');
        if(p === 'board'){ toBoard(); return; }          /* '판단한다' — 같은 화면의 투자 논거 목록으로 */
        if(typeof switchPage === 'function') switchPage(p);
        /* '보유한다' → ASSETS 의 주식 칸 */
        if(p === 'assets') setTimeout(function(){
          var sb = document.querySelector('#asNav .as-navbtn[data-sec="stocks"]');
          if(sb && !sb.classList.contains('active')) sb.click();
        }, 320);
      };
    });
    el.querySelectorAll('.fl-as').forEach(function(b){
      b.onclick = function(){
        var tk = b.getAttribute('data-tk');
        openTk = (openTk === tk) ? null : tk;
        render();
      };
    });
    /* 논거 없는 종목 → 그 종목 페이지로 가서 종목코드가 채워진 논거 세우기 창 (2026-12-01) */
    el.querySelectorAll('.fl-gap-i').forEach(function(b){
      b.onclick = function(){
        var tk = b.getAttribute('data-tk');
        if(window.__nnStocks && window.__nnStocks.newThesis) window.__nnStocks.newThesis(tk);
        else if(window.__nnConvEditor) window.__nnConvEditor(null, {asset:tk});
      };
    });
    bindBoard(el);
    if(openTk) drawTrace(openTk);
    if(window.__nnFlowFocus === 'board'){
      var fid = window.__nnFlowFocusId || null;
      window.__nnFlowFocus = null; window.__nnFlowFocusId = null;
      setTimeout(function(){ toBoard(fid); }, 80);
    }
  }

  function drawTrace(tk){
    var box = document.getElementById('flTrace'); if(!box) return;
    var t = F.traceAsset(tk);

    var h = '<div class="fl-tr">';
    h += '<div class="fl-tr-h">' + esc(tk) + ' 까지 이어진 길</div>';

    if(t.chain.length > 1){
      h += '<div class="fl-tr-chain">' + t.chain.map(function(n, i){
        return '<div class="fl-tr-step' + (n.kind === 'asset' ? ' last' : '') + '">'
          + '<span class="fl-tr-no">' + (i+1) + '</span>'
          + '<span class="fl-tr-tag" style="color:' + esc(n.color) + '">' + esc(n.label) + '</span>'
          + '<button type="button" class="fl-tr-t" data-ref="' + esc(n.ref) + '">' + esc(n.title) + '</button>'
          + '</div>';
      }).join('') + '</div>';
    } else {
      h += '<div class="fl-tr-none">이 종목으로 이어진 갈래가 없습니다.<br>'
         + '기록에서 <b>맥락 잇기</b>로 이 종목을 연결해 보세요.</div>';
    }

    if(t.thesis.length){
      h += '<div class="fl-tr-sub">투자 논거</div><div class="fl-tr-cards">'
        + t.thesis.map(function(x){
            var st = window.__nnConv ? window.__nnConv.statusOf(x.status) : {lb:'',c:'#999'};
            return '<button type="button" class="fl-tr-c" data-cv="' + esc(x.id) + '">'
              + '<span class="fl-tr-c-st" style="color:' + esc(st.c) + '">' + esc(st.lb) + '</span>'
              + '<span class="fl-tr-c-t">' + esc(x.title) + '</span></button>';
          }).join('') + '</div>';
    }
    if(t.notes && t.notes.length){
      h += '<div class="fl-tr-sub">종목 공부 노트 ' + t.notes.length + '편</div><div class="fl-tr-cards">'
        + t.notes.slice(0,4).map(function(x){
            var ttl = String(x.title || '').trim() || '제목 없는 노트';
            return '<button type="button" class="fl-tr-c" data-stk="' + esc(x.id) + '">'
              + '<span class="fl-tr-c-st" style="color:#ff8a7a">노트</span>'
              + '<span class="fl-tr-c-t">' + esc(x.day || '') + ' · ' + esc(ttl) + '</span></button>';
          }).join('') + '</div>';
    }
    if(t.journal.length){
      h += '<div class="fl-tr-sub">매매 기록 ' + t.journal.length + '건</div><div class="fl-tr-cards">'
        + t.journal.slice(0,4).map(function(x){
            var a = window.__nnJournal ? window.__nnJournal.actionOf(x.action) : {lb:'',c:'#999'};
            return '<button type="button" class="fl-tr-c" data-jn="' + esc(x.id) + '">'
              + '<span class="fl-tr-c-st" style="color:' + esc(a.c) + '">' + esc(a.lb) + '</span>'
              + '<span class="fl-tr-c-t">' + esc(x.date) + (x.why && x.why[0] ? ' · ' + esc(x.why[0]) : '') + '</span></button>';
          }).join('') + '</div>';
    }
    h += '</div>';
    box.innerHTML = h;

    box.querySelectorAll('.fl-tr-t').forEach(function(b){
      b.onclick = function(){
        try{
          var info = window.__nnRel.resolve(b.getAttribute('data-ref'));
          if(info && info.open) info.open();
        }catch(e){}
      };
    });
    box.querySelectorAll('[data-cv]').forEach(function(b){
      b.onclick = function(){ if(window.__nnConvOpen) window.__nnConvOpen(b.getAttribute('data-cv')); };   /* → 그 종목 페이지의 논거 카드 */
    });
    box.querySelectorAll('[data-jn]').forEach(function(b){
      b.onclick = function(){
        if(typeof switchPage === 'function') switchPage('journal');
        setTimeout(function(){ if(window.__nnJnOpen) window.__nnJnOpen(b.getAttribute('data-jn')); }, 260);
      };
    });
    box.querySelectorAll('[data-stk]').forEach(function(b){
      b.onclick = function(){
        if(window.__nnStocks && window.__nnStocks.openNote) window.__nnStocks.openNote(b.getAttribute('data-stk'));
      };
    });
  }

  window.__nnFlowRender = render;

  /* 논거가 바뀌면 — FLOW 가 열려 있을 때만 다시 (다른 기기에서 들어온 것은 nn:sync 뒤 바뀌었을 때만) */
  window.addEventListener('nn:thesis', function(){
    var pg = document.getElementById('page-flow');
    if(pg && pg.classList.contains('active')){ try{ render(); }catch(e){} }
  });
  var cvRaw = null;
  try{ cvRaw = localStorage.getItem('nn_conviction_v1'); }catch(e){}
  window.addEventListener('nn:sync', function(){ setTimeout(function(){
    try{
      var r = localStorage.getItem('nn_conviction_v1'); if(r === cvRaw) return; cvRaw = r;
      var pg = document.getElementById('page-flow');
      if(pg && pg.classList.contains('active')) render();
    }catch(e){}
  }, 300); });
})();

/* ── 투자 논거 목록 모양 (2026-12-01 · 파일이 직접 주입 — nn-style.css 순서 불변) ── */
(function(){
  'use strict';
  if(document.getElementById('nnFlowThCss')) return;
  var css = [
    '.fl-th{margin:0 0 30px;padding:16px 18px 14px;border-radius:12px;background:rgba(77,139,255,.06);border:1px solid rgba(77,139,255,.22);font-family:\'Pretendard\',sans-serif;scroll-margin-top:84px}',
    '.fl-th-h{display:flex;align-items:baseline;flex-wrap:wrap;gap:6px 10px;margin-bottom:10px}',
    '.fl-th-t{font-size:13.5px;font-weight:800;color:#f0ede6}',
    '.fl-th-en{font-family:\'Bebas Neue\',sans-serif;font-size:11px;letter-spacing:.2em;color:rgba(140,180,255,.75)}',
    '.fl-th-d{font-size:11.5px;color:rgba(255,255,255,.45)}',
    '.fl-th-btns{margin-left:auto;display:inline-flex;gap:6px}',
    '.fl-th-btns button{cursor:pointer;font:600 11.5px/1 \'Pretendard\',sans-serif;padding:6px 12px;border-radius:999px;color:#cfe0ff;background:rgba(77,139,255,.14);border:1px solid rgba(77,139,255,.45);transition:.15s}',
    '.fl-th-btns button:hover{background:rgba(77,139,255,.26);border-color:#4d8bff;color:#fff}',
    '.fl-th-due{font-size:12px;color:rgba(255,255,255,.62);line-height:1.6;padding:8px 12px;margin-bottom:10px;border-radius:8px;background:rgba(255,91,91,.08);border:1px solid rgba(255,91,91,.3)}',
    '.fl-th-due b{color:#ffb4a8}',
    '.fl-th-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}',
    '.fl-th-chip{cursor:pointer;display:inline-flex;align-items:center;gap:6px;font:600 11px/1 \'Pretendard\',sans-serif;padding:6px 10px;border-radius:999px;color:rgba(255,255,255,.7);background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.12);transition:.15s}',
    '.fl-th-chip span{width:6px;height:6px;border-radius:50%;background:var(--c,#fff)}',
    '.fl-th-chip i{font-style:normal;font-family:\'Orbitron\',sans-serif;font-size:10px;color:rgba(255,255,255,.5)}',
    '.fl-th-chip:hover{border-color:rgba(255,255,255,.3);color:#fff}',
    '.fl-th-chip.on{color:#fff;border-color:var(--c,#4d8bff);background:rgba(255,255,255,.09)}',
    '.fl-th-list{display:flex;flex-direction:column;gap:5px}',
    '.fl-th-row{display:flex;align-items:center;gap:10px;width:100%;text-align:left;cursor:pointer;padding:9px 12px;border-radius:9px;font-family:\'Pretendard\',sans-serif;',
    '  background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.08);border-left:3px solid var(--c);transition:.15s}',
    '.fl-th-row:hover{background:rgba(255,255,255,.07);border-color:rgba(255,255,255,.18);border-left-color:var(--c);transform:translateX(2px)}',
    '.fl-th-row.done{opacity:.6}',
    '.fl-th-row.hl{animation:flThHl 1.6s ease-out}',
    '@keyframes flThHl{0%{background:rgba(77,139,255,.28)}100%{background:rgba(255,255,255,.035)}}',
    '.fl-th-st{flex:none;min-width:58px;font-size:11px;font-weight:700;color:var(--c)}',
    '.fl-th-tk{flex:none;font-family:\'Orbitron\',sans-serif;font-size:11.5px;font-weight:700;color:#f0ede6;letter-spacing:.03em;min-width:52px}',
    '.fl-th-tt{flex:1;min-width:0;font-size:12.5px;color:rgba(255,255,255,.82);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.fl-th-cv{flex:none;font-size:9px;letter-spacing:1px;color:rgba(255,255,255,.55)}',
    '.fl-th-rv{flex:none;font-size:11px;color:rgba(255,255,255,.5);font-variant-numeric:tabular-nums}',
    '.fl-th-rv.od{color:#ffb4a8;font-weight:700}',
    '.fl-th-empty{font-size:12.5px;color:rgba(255,255,255,.55);line-height:1.75}',
    '.fl-th-empty b{color:#cfe0ff;font-weight:600}',
    '@media (max-width:620px){',
    '  .fl-th{padding:14px 13px 12px}',
    '  .fl-th-btns{margin-left:0;flex:1 1 100%}',
    '  .fl-th-row{flex-wrap:wrap;gap:4px 10px}',
    '  .fl-th-tt{flex:1 1 100%;order:5;white-space:normal}',
    '}',
    '@media (prefers-reduced-motion:reduce){ .fl-th-row.hl{animation:none} }'
  ].join('\n');
  var s = document.createElement('style'); s.id = 'nnFlowThCss'; s.textContent = css; document.head.appendChild(s);
})();
