/* ══════════════════════════════════════════════════════════════════
   NEWNORMAL — 종목 명부 · 종목 한 장 · 일기와 논거 잇기 (nn-ticker.js)
   2026-11 신설 · 개선제안 S-6 · R-3

   ① 종목 명부 (S-6)
      종목을 적어 두는 곳이 10군데이고 서로 몰랐다(보유 종목 · 주식 평가액 · 모의 투자 · 관심 종목 · 텐베거 후보 ·
      논거 · 매매 기록 · 인텔 메모 …). 새 저장소를 만들지 않고, 열 때마다 그 저장소들을 읽어 '명부'를 만든다.
        티커 · 이름(여러 개) · 거래소 · 통화 · 어디에 있는지
      · 종목을 적는 칸(논거 · 매매 기록 · 주식 · 종목 추가 · 모의 투자 · 텐베거)에 자동완성 목록을 붙인다.
      · 논거 · 매매 기록 · 주식 칸에 'Tsla' · '테슬라'처럼 적으면 저장 직전에 'TSLA'로 맞추고 알려 준다
        — 같은 종목이 다른 글자로 적혀 연결이 끊기던 일을 막는다.

   ② 종목 한 장 (S-6) — 2026-12-27 부터 그리는 일은 nn-mystock.js('내 종목'). 여기는 모으는 일(gather)과 여는 이름(open)만.
      종목 하나에 대해 흩어져 있던 것을 한 장에 모은다.
        보유(수량 · 평단 · 평가액 · 손익) · 논거와 상태 · 매매 기록 · 그 종목이 나온 일기 · 다른 노트 ·
        인텔 메모 · 관심 종목 메모와 알림 · 텐베거 메모 · 이어 둔 맥락
      여는 곳: 검색창(Ctrl+K)에 티커나 이름 · 논거/매매 기록 카드의 티커 · 종목 분석 제목 옆 · 일기의 종목 칩

   ③ 일기와 논거 잇기 (R-3)
      일기를 쓰는 동안 본문에 보유 · 논거 · 매매 기록이 있는 종목의 티커나 이름이 나오면,
      맥락 칸 아래에 [＋ NVDA 논거와 잇기] 칩이 뜬다. 누르면 그 논거와 이어지고(되돌리기 가능),
      논거 화면의 맥락 칸에 이 일기가 나타난다. 논거가 없는 종목은 [NVDA ↗](종목 한 장)만 보인다.

   ⑤ 2026-11-30 — 종목 공부 노트(KNOWLEDGE › 종목 · nn-stocks.js)
      · 명부에 노트가 있는 종목도 넣는다(목록에서 뺀 종목이라도 찾힌다)
      · 한 장에 '종목 공부 노트' 칸 — 본문에 티커를 안 적어도 그 종목 노트는 다 모인다(누르면 그 노트로)
      · 단추: 목록에 있으면 [종목 분석 열기] [공부 노트 쓰기], 없으면 [종목 분석에 넣기](추가 창이 채워져 열린다)

   ④ 2026-11-23 더한 것
      · 논거 화면에 '이 종목이 나온 일기'를 날짜순으로 모은다 (R-3 마무리) — 줄마다 [＋ 잇기] · 누르면 그 일기로
      · 자동완성을 종목 분석(Tenbagger Lab) 칸에도 (S-6)
      · 관심 종목 추가 · 마퀴 종목 편집의 검색칸 아래에 '내 종목' 칩 — 쳐 넣은 글자로 걸러지고, 누르면 티커 칸이 채워진다
        (그 두 칸은 Worker 검색 결과 목록이 따로 있어 브라우저 자동완성 목록을 붙이면 목록이 둘이 된다 — 그래서 칩으로)

   window.__nnTicker = { list, get, resolve, mentions, open, close, refresh, diaries, diaryBlock, gather }
   색과 크기는 nn-tokens.css 의 이름표만 쓴다(V-6).
   로딩 순서: … → nn-capture.js → nn-ticker.js → nn-notes.js
   ══════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if (window.__nnTicker) return;

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]; }); }
  function rd(k, d){ try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch(e) { return d; } }
  function KN(){ return window.KnowledgeNotes; }
  function sp(s){ return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function up(s){ return sp(s).toUpperCase(); }
  function num(v){ var x = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(x) ? x : 0; }
  function strip(h){ var d = document.createElement('div'); d.innerHTML = String(h || ''); return sp(d.textContent || ''); }
  function toast(msg, o){ if (window.__nnToast) window.__nnToast(msg, o || {}); }

  /* ══════════ ① 종목 명부 ══════════ */
  var cache = null, cacheAt = 0;
  function build(){
    var M = {};
    function ent(tk){
      tk = up(tk).replace(/^[A-Z]+:/, function(p){ return /^(NASDAQ|NYSE|AMEX|CBOE|KRX|KOSDAQ|KOSPI|TSE|HKEX|LSE|BATS|ARCA):$/.test(p) ? '' : p; });
      if (!tk || tk.length > 16) return null;
      return M[tk] || (M[tk] = { tk:tk, name:'', names:{}, exch:'', ccy:'', sym:'', src:{} });
    }
    function nm(e, n){
      n = sp(n); if (!e || !n || n.toUpperCase() === e.tk) return;
      if (!e.name) e.name = n;
      e.names[n.toLowerCase()] = n;
    }
    /* 종목 분석 목록 (KNOWLEDGE › 종목 — 공부하는 종목) */
    var H = (window.HOLDINGS && window.HOLDINGS.length) ? window.HOLDINGS : rd('nn_hold_v2', []);
    (H || []).forEach(function(h){
      var e = ent(h && h.tk); if (!e) return;
      e.src.hold = 1; e.sym = h.sym || e.sym;
      if (h.sym && h.sym.indexOf(':') > 0) e.exch = h.sym.split(':')[0];
      nm(e, h.nm);
    });
    /* 종목 공부 노트 — 목록에서 뺀 종목의 노트도 남아 있다 */
    try {
      var SN = (KN() && KN().data && KN().data.stock) || [];
      SN.forEach(function(n){
        var e = ent(n && n.tk); if (!e) return;
        e.src.stk = (e.src.stk || 0) + 1;
        if (!e.sym && n.sym) e.sym = n.sym;
        if (!e.exch && n.sym && n.sym.indexOf(':') > 0) e.exch = n.sym.split(':')[0];
        nm(e, n.nm);
      });
    } catch(x) {}
    /* 주식 평가액 · 모의 투자 */
    var A = rd('nn_assets_v1', {}) || {};
    (A.stocks || []).forEach(function(s){ var e = ent(s && s.ticker); if (!e) return; if (!window.__nnPos || window.__nnPos.isHeld(s)) e.src.stock = 1; else e.src.sold = 1; if (s.ccy) e.ccy = s.ccy; nm(e, s.name); });
    ((A.paper && A.paper.positions) || []).forEach(function(s){ var e = ent(s && s.ticker); if (!e) return; e.src.paper = 1; if (s.ccy && !e.ccy) e.ccy = s.ccy; nm(e, s.name); });
    /* 관심 종목 (MACRO) */
    var WN = rd('nn_wl_names_v1', {}) || {};
    (rd('nn_watchlist_v1', []) || []).forEach(function(w){
      var e = ent(w && w.sym); if (!e) return;
      e.src.watch = 1; e.market = w.market || e.market;
      if (w.market === 'kr' && !e.ccy) e.ccy = 'KRW';
      nm(e, WN[w.sym]);
    });
    /* 텐베거 후보 */
    (rd('nn_tb_watch', []) || []).forEach(function(t){ var e = ent(t && t.sym); if (!e) return; e.src.tb = 1; nm(e, t.name); });
    /* 논거 · 매매 기록 */
    var CV = window.__nnConv ? window.__nnConv.all() : rd('nn_conviction_v1', []);
    (CV || []).forEach(function(c){ var e = ent(c && c.asset); if (e) e.src.conv = (e.src.conv || 0) + 1; });
    var JN = window.__nnJournal ? window.__nnJournal.all() : rd('nn_journal_v1', []);
    (JN || []).forEach(function(j){ var e = ent(j && j.asset); if (e) e.src.journal = (e.src.journal || 0) + 1; });
    /* 인텔 메모 */
    try {
      var hi = KN() && KN().data && KN().data.holdIntel;
      if (hi) Object.keys(hi).forEach(function(t){
        var it = hi[t]; if (!it) return;
        if ((it.memos || []).length || (it.news || []).length){ var e = ent(t); if (e) e.src.intel = 1; }
      });
    } catch(e) {}
    /* 이름 사전 — 세계 시총 상위(엔비디아 · 애플 …). 내 기록에 없어도 자동완성과 이름 맞추기에 쓴다 */
    (window.MEGACAPS || []).forEach(function(m){ if (!m || !m.s) return; var e = ent(m.s); if (!e) return; if (!Object.keys(e.src).length) e.src.mega = 1; nm(e, m.n); });
    return M;
  }
  function reg(){
    if (!cache || Date.now() - cacheAt > 2500){ cache = build(); cacheAt = Date.now(); }
    return cache;
  }
  window.addEventListener('storage', function(){ cache = null; });
  var RANK = ['stock','conv','journal','hold','paper','watch','tb','intel','mega'];   /* 가진 것 먼저 (2026-12-27 — hold 는 '공부 목록') */
  function rank(e){ for (var i = 0; i < RANK.length; i++) if (e.src[RANK[i]]) return i; return RANK.length; }
  function list(){
    var M = reg();
    return Object.keys(M).map(function(k){ return M[k]; }).sort(function(a, b){ return rank(a) - rank(b) || a.tk.localeCompare(b.tk); });
  }
  function get(tk){ return reg()[up(tk)] || null; }
  /* 글자 → 티커. 티커(대소문자 무관)나 알려진 이름과 똑같을 때만 */
  function resolve(text){
    var t = sp(text); if (!t) return '';
    var M = reg(), U = t.toUpperCase();
    if (M[U]) return U;
    var L = t.toLowerCase();
    var keys = Object.keys(M);
    for (var i = 0; i < keys.length; i++){ if (M[keys[i]].names[L]) return keys[i]; }
    return '';
  }
  /* 글 속에 나온 종목 — 내 기록이 있는 종목만(보유 · 주식 · 논거 · 매매 기록) */
  function mine(e){ return e.src.hold || e.src.stock || e.src.sold || e.src.conv || e.src.journal; }
  function reEsc(s){ return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function hit(text, e){
    if (/^[A-Z0-9.\-]{2,12}$/.test(e.tk) && new RegExp('(^|[^A-Za-z0-9])' + reEsc(e.tk) + '(?![A-Za-z0-9])').test(text)) return e.tk;
    var ns = Object.keys(e.names);
    for (var i = 0; i < ns.length; i++){
      var n = e.names[ns[i]];
      if (/[가-힣]/.test(n)){ if (n.length >= 2 && text.indexOf(n) >= 0) return n; }
      else if (n.length >= 4 && new RegExp('(^|[^A-Za-z0-9])' + reEsc(n) + '(?![A-Za-z0-9])', 'i').test(text)) return n;
    }
    return '';
  }
  function mentions(text, all){
    var out = [], M = reg();
    Object.keys(M).forEach(function(k){ var e = M[k]; if (!all && !mine(e)) return; var w = hit(text, e); if (w) out.push({ tk:k, word:w }); });
    return out;
  }

  /* ── 자동완성 · 이름 맞추기 ── */
  var DL_ID = 'nnTkList';
  var LIST_IDS = { cvA:1, jnA:1, haTk:1, pmBuyTk:1, twAdd:1, wlSymIn:1, researchInput:1 };
  var NORM_IDS = { cvA:1, jnA:1 };
  function tickerInput(el){
    if (!el || el.tagName !== 'INPUT') return 0;
    if (NORM_IDS[el.id]) return 2;
    if (el.getAttribute('placeholder') === 'TICKER' && el.closest && el.closest('#page-assets')) return 2;   /* ASSETS › 주식 표 */
    if (LIST_IDS[el.id]) return 1;
    return 0;
  }
  var SRC_LB = { hold:'공부', stock:'보유', conv:'논거', journal:'매매 기록', paper:'모의', watch:'관심', tb:'텐베거', intel:'인텔', mega:'' };
  function fillList(){
    var dl = document.getElementById(DL_ID);
    if (!dl){ dl = document.createElement('datalist'); dl.id = DL_ID; document.body.appendChild(dl); }
    var h = list().map(function(e){
      var tags = RANK.filter(function(r){ return e.src[r] && SRC_LB[r]; }).map(function(r){ return SRC_LB[r]; }).slice(0, 3).join(' · ');
      return '<option value="' + esc(e.tk) + '" label="' + esc((e.name || '') + (tags ? (e.name ? ' · ' : '') + tags : '')) + '"></option>';
    }).join('');
    if (dl.__h !== h){ dl.innerHTML = h; dl.__h = h; }
  }
  document.addEventListener('focusin', function(e){
    var t = e.target; if (!tickerInput(t)) return;
    try { fillList(); t.setAttribute('list', DL_ID); t.setAttribute('autocomplete', 'off'); } catch(x) {}
  }, true);
  /* 값이 바뀌어 저장되기 직전(change 를 먼저 받는다) — 이름이나 소문자로 적은 것을 티커로 */
  function normalize(t){
    if (tickerInput(t) !== 2) return;
    var v = sp(t.value); if (!v) return;
    var tk = resolve(v);
    if (tk && tk !== v){
      t.value = tk;
      if (tk !== v.toUpperCase()) toast('“' + esc(v) + '” → <b>' + esc(tk) + '</b> 로 맞췄습니다 · 종목 명부');
    }
  }
  document.addEventListener('change', function(e){ normalize(e.target); }, true);
  /* 논거 · 매매 기록 창은 저장 단추가 값을 바로 읽는다 — 단추를 누르기 직전에도 한 번 */
  document.addEventListener('mousedown', function(e){
    var b = e.target && e.target.closest ? e.target.closest('#cvEd button, #jnEd button') : null; if (!b) return;
    ['cvA','jnA'].forEach(function(id){ var i = document.getElementById(id); if (i) normalize(i); });
  }, true);

  /* ══════════ ② 종목 한 장 ══════════ */
  var CSS = [
  /* 카드 위의 티커 — 누르면 종목 한 장 */
  '.cv-c-tk,.jn-c-tk{cursor:pointer}.cv-c-tk:hover,.jn-c-tk:hover{text-decoration:underline;text-underline-offset:2px}',
  /* 종목 분석 제목 옆 단추 */
  '#tkHoldBtn{margin-left:10px;cursor:pointer;font:600 var(--nn-fs-sm) var(--nn-font);padding:5px 10px;border-radius:var(--nn-r);vertical-align:2px;',
  '  color:var(--nn-ink-2);background:rgba(255,255,255,.05);border:1px solid var(--nn-line-2);letter-spacing:0;text-shadow:none}',
  '#tkHoldBtn:hover{color:var(--nn-ink);background:rgba(255,255,255,.1)}',
  /* ③ 일기의 종목 칩 — 편집기 바탕이 흰색 */
  '.dl-tks{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:10px 0 14px;font-family:var(--nn-font)}',
  '.dl-tks .dlt-h{font-size:var(--nn-fs-sm);font-weight:700;color:var(--nn-paper-ink-3);margin-right:2px}',
  '.dl-tks button{cursor:pointer;font:600 var(--nn-fs-sm) var(--nn-font);padding:6px 11px;border-radius:999px;line-height:1.2;',
  '  color:var(--nn-gold-ink);background:rgba(232,196,126,.14);border:1px solid rgba(138,106,36,.35);transition:background-color .15s}',
  '.dl-tks button:hover{background:rgba(232,196,126,.26)}',
  '.dl-tks button.done{color:#1d7a46;background:rgba(74,222,128,.1);border-color:rgba(29,122,70,.3)}',
  '.dl-tks button.tk{color:var(--nn-paper-ink-2);background:transparent;border-color:var(--nn-paper-line)}',
  '.dl-tks button.tk:hover{color:var(--nn-paper-ink);border-color:rgba(0,0,0,.3)}',

  /* 논거 화면 — 이 종목이 나온 일기 */
  '.cv-dy-n{margin-left:8px;font-weight:500;letter-spacing:0;color:var(--nn-ink-3)}',
  '.cv-dy-list{display:flex;flex-direction:column}',
  '.cv-dy-row{display:flex;align-items:flex-start;gap:10px;padding:9px 0;border-bottom:1px solid var(--nn-line)}',
  '.cv-dy-row:last-child{border-bottom:none}',
  '.cv-dy-open{flex:1;min-width:0;display:flex;gap:12px;align-items:baseline;text-align:left;cursor:pointer;background:none;border:none;padding:0;color:var(--nn-ink);font:400 var(--nn-fs-md)/1.6 var(--nn-font)}',
  '.cv-dy-open:hover .cv-dy-s{color:var(--nn-ink)}',
  '.cv-dy-d{flex:none;font:600 var(--nn-fs-sm) var(--nn-font);color:var(--nn-ink-2);font-variant-numeric:tabular-nums;min-width:86px}',
  '.cv-dy-s{min-width:0;color:var(--nn-ink-2);overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}',
  '.cv-dy-s mark{background:rgba(232,196,126,.22);color:inherit;border-radius:3px;padding:0 2px}',
  '.cv-dy-link{flex:none;cursor:pointer;font:600 var(--nn-fs-xs) var(--nn-font);padding:5px 9px;border-radius:999px;white-space:nowrap;',
  '  color:var(--nn-gold-2);background:var(--nn-gold-soft);border:1px solid rgba(232,196,126,.35)}',
  '.cv-dy-link:hover{background:rgba(232,196,126,.24)}',
  '.cv-dy-link.on{color:var(--nn-good);background:var(--nn-good-soft);border-color:rgba(74,222,128,.35)}',
  '.cv-dy-more{margin-top:8px;cursor:pointer;font:600 var(--nn-fs-sm) var(--nn-font);color:var(--nn-gold-2);background:none;border:none;padding:0}',
  '.cv-dy-empty{font:400 var(--nn-fs-md)/1.6 var(--nn-font);color:var(--nn-ink-3)}',
  /* 검색칸 아래 '내 종목' 칩 */
  '.tk-mine{display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin:6px 0 2px}',
  '.tk-mine[hidden]{display:none}',
  '.tk-mine > span{font:600 var(--nn-fs-xs) var(--nn-font);color:var(--nn-ink-3);margin-right:2px}',
  '.tk-mine button{cursor:pointer;display:inline-flex;align-items:baseline;gap:5px;font:500 var(--nn-fs-sm) var(--nn-font);padding:4px 9px;border-radius:999px;',
  '  color:var(--nn-ink-2);background:var(--nn-surface-3);border:1px solid var(--nn-line-2)}',
  '.tk-mine button b{font-weight:800;color:var(--nn-ink)}',
  '.tk-mine button:hover,.tk-mine button.on{border-color:var(--nn-gold-line);background:var(--nn-gold-soft)}'
  ].join('\n');
  function injectCss(){
    if (document.getElementById('nnTickerCss')) return;
    var st = document.createElement('style'); st.id = 'nnTickerCss'; st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  /* 한 장에 모을 것 */
  function gather(tk){
    tk = up(tk);
    var e = get(tk) || { tk:tk, name:'', names:{}, src:{} };
    var aliases = [tk].concat(Object.keys(e.names).map(function(k){ return e.names[k]; }));
    var d = { tk:tk, e:e, aliases:aliases };
    /* 보유 */
    var H = (window.HOLDINGS && window.HOLDINGS.length) ? window.HOLDINGS : rd('nn_hold_v2', []);
    d.hold = (H || []).filter(function(h){ return h && up(h.tk) === tk; })[0] || null;
    var A = rd('nn_assets_v1', {}) || {};
    d.stocks = (A.stocks || []).filter(function(s){ return s && up(s.ticker) === tk; });
    d.paper = ((A.paper && A.paper.positions) || []).filter(function(s){ return s && up(s.ticker) === tk; });
    var fxo = window.__nnFx && window.__nnFx.peek(), fxu = fxo && fxo.pairs && fxo.pairs.usdkrw;   /* 홈 · MACRO · ASSETS 와 같은 환율 (2026-12-24) */
    d.fx = (fxu && num(fxu.p) > 0) ? num(fxu.p) : (num(A.fx) || 1380);
    /* 논거 · 매매 기록 */
    d.conv = window.__nnConv ? window.__nnConv.forAsset(tk) : [];
    d.jn = (window.__nnJournal ? window.__nnJournal.forAsset(tk) : []).slice().sort(function(a, b){ return String(b.date || '').localeCompare(String(a.date || '')); });
    /* 종목 공부 노트 — 그 종목에 붙은 노트는 본문에 티커가 없어도 전부 */
    d.stk = [];
    try { d.stk = window.__nnStocks ? window.__nnStocks.notesOf(tk) : []; } catch(x) { d.stk = []; }
    /* 일기 · 다른 노트에 나온 곳 */
    d.diary = []; d.notes = [];
    var k = KN();
    if (k && k.data){
      Object.keys(k.data).forEach(function(type){
        if (type === 'stock') return;               /* 위 '종목 공부 노트' 칸에 따로 모았다 */
        var arr = k.data[type]; if (!Array.isArray(arr)) return;
        arr.forEach(function(n){
          if (!n || !n.id) return;
          var text = strip(n.content), w = hit(text, e);
          if (!w){ text = sp(n.title); w = hit(text, e); }
          if (!w) return;
          var at = text.indexOf(w); if (at < 0) at = text.toLowerCase().indexOf(w.toLowerCase());
          var s0 = Math.max(0, at - 38), s1 = Math.min(text.length, at + w.length + 60);
          var sn = { pre:(s0 > 0 ? '…' : '') + text.slice(s0, at), w:text.substr(at, w.length), post:text.slice(at + w.length, s1) + (s1 < text.length ? '…' : '') };
          if (type === 'daily') d.diary.push({ n:n, day:n.day || '', sn:sn });
          else d.notes.push({ n:n, type:type, sn:sn });
        });
      });
    }
    d.diary.sort(function(a, b){ return String(b.day).localeCompare(String(a.day)); });
    /* 인텔 메모 */
    d.intel = (k && k.data && k.data.holdIntel && k.data.holdIntel[tk]) || null;
    /* 관심 종목 · 텐베거 */
    var W = rd('nn_watchlist_v1', []) || [], memo = rd('nn_wl_memo_v1', {}) || {}, al = rd('nn_wl_alert_v1', {}) || {};
    d.watch = W.filter(function(w){ return w && up(w.sym) === tk; }).map(function(w){ return { w:w, memo:memo[w.sym] || memo[tk] || '', alert:al[w.market + ':' + w.sym] || null }; });
    d.tb = (rd('nn_tb_watch', []) || []).filter(function(t){ return t && up(t.sym) === tk; })[0] || null;
    /* 이어 둔 맥락 */
    d.rel = [];
    try {
      var R = window.__nnRel;
      if (R){
        var seen = {};
        ['asset:' + tk, 'holding:' + tk].forEach(function(ref){ R.of(ref).forEach(function(x){ if (!seen[x.ref]){ seen[x.ref] = 1; d.rel.push(x); } }); });
      }
    } catch(x) {}
    return d;
  }

  function hl(sn){ return esc(sn.pre) + '<mark>' + esc(sn.w) + '</mark>' + esc(sn.post); }

  /* 한 장은 '내 종목'(nn-mystock.js)이 그린다 (2026-12-27 · §0-CA — 예전의 뜨는 창 #tkOv 는 없앴다) */
  function open(tk){ tk = up(tk); if (tk && window.__nnMine) window.__nnMine.open(tk); }
  function close(){ if (window.__nnMine) window.__nnMine.close(); }

  /* 논거 · 매매 기록 카드의 티커 → 종목 한 장 (카드를 여는 클릭보다 먼저 받는다) */
  document.addEventListener('click', function(e){
    var t = e.target && e.target.closest ? e.target.closest('.cv-c-tk, .jn-c-tk') : null; if (!t) return;
    var tk = up(t.textContent); if (!tk) return;
    e.preventDefault(); e.stopPropagation();
    open(tk);
  }, true);
  /* 종목 분석 제목 옆 */
  function holdBtn(){
    var ttl = document.getElementById('holdTitle'); if (!ttl || document.getElementById('tkHoldBtn')) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'tkHoldBtn'; b.textContent = '종목 한 장';
    b.title = '이 종목의 보유 · 논거 · 매매 기록 · 일기를 한 번에';
    ttl.parentNode.insertBefore(b, ttl.nextSibling);
    b.addEventListener('click', function(){
      var sym = window.__holdCur, H = window.HOLDINGS || [], tk = '';
      for (var i = 0; i < H.length; i++) if (H[i].sym === sym){ tk = H[i].tk; break; }
      if (!tk && H[0]) tk = H[0].tk;
      if (tk) open(tk);
    });
  }

  /* ══════════ ③ 일기와 논거 잇기 (R-3) ══════════ */
  var dlTimer = 0;
  function activeDaily(){
    var k = KN(); if (!k || !k.data || !k.activeIds) return null;
    var id = k.activeIds.daily, arr = k.data.daily || [];
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
    return null;
  }
  function paintDiary(){
    var main = document.getElementById('daily-editor-main'); if (!main) return;
    var body = main.querySelector('.note-editable-body'); if (!body) return;
    var note = activeDaily(); if (!note) return;
    injectCss();
    var bar = main.querySelector('.dl-tks');
    var text = sp(body.textContent || '') + ' ' + sp(note.title || '');
    var found = mentions(text, false);
    var R = window.__nnRel, C = window.__nnConv, me = R ? R.makeRef('note', 'daily', note.id) : '';
    var chips = [];
    found.forEach(function(f){
      var th = C ? C.forAsset(f.tk) : [];
      if (th.length && R){
        th.slice(0, 2).forEach(function(c){
          var ref = 'thesis:' + c.id, on = R.exists(me, ref);
          var lb = th.length > 1 ? f.tk + ' 논거(' + (c.title || '').replace(/^\[예시\]\s*/, '').slice(0, 12) + ')' : f.tk + ' 논거';
          chips.push('<button type="button" class="' + (on ? 'done' : '') + '" data-tk="' + esc(f.tk) + '" data-th="' + esc(c.id) + '" title="' + esc(c.title || '') + '">' + (on ? '✓ ' + esc(lb) + '와 이어짐' : '＋ ' + esc(lb) + '와 잇기') + '</button>');
        });
      } else chips.push('<button type="button" class="tk" data-open="' + esc(f.tk) + '" title="종목 한 장">' + esc(f.tk) + ' ↗</button>');
    });
    if (!chips.length){ if (bar) bar.remove(); return; }
    var h = '<span class="dlt-h">글에 나온 종목</span>' + chips.join('');
    if (!bar){
      bar = document.createElement('div'); bar.className = 'dl-tks';
      var panel = main.querySelector('.rl-panel');
      if (panel && panel.parentNode) panel.parentNode.insertBefore(bar, panel.nextSibling);
      else body.parentNode.insertBefore(bar, body);
      bar.addEventListener('click', onDiaryChip);
    }
    if (bar.__h !== h){ bar.innerHTML = h; bar.__h = h; }
  }
  function repaintPanel(ref){
    try {
      var old = document.querySelector('#daily-editor-main .rl-panel[data-ref="' + ref + '"]');
      if (old && window.__nnRelPanel) old.parentNode.replaceChild(window.__nnRelPanel(ref), old);
    } catch(e) {}
  }
  function onDiaryChip(e){
    var b = e.target.closest ? e.target.closest('button') : null; if (!b) return;
    var op = b.getAttribute('data-open'); if (op){ open(op); return; }
    var thId = b.getAttribute('data-th'), tk = b.getAttribute('data-tk'), note = activeDaily(), R = window.__nnRel;
    if (!thId || !note || !R) return;
    var me = R.makeRef('note', 'daily', note.id), ref = 'thesis:' + thId;
    if (R.exists(me, ref)){ open(tk); return; }
    var rec = R.add(me, ref, '일기에서 ' + tk + ' 언급');
    var th = window.__nnConv ? window.__nnConv.byId(thId) : null;
    paintDiary(); repaintPanel(me);
    toast('📔 이 일기를 <b>' + esc((th && th.title) || tk + ' 논거') + '</b>에 이었습니다 — 논거 화면의 맥락 칸에 보입니다', { undo: function(){
      if (rec && rec.id && R.remove) R.remove(rec.id);
      paintDiary(); repaintPanel(me);
    }});
  }
  function hookDiary(){
    var k = KN();
    if (!k || !k.renderEditor) return false;
    if (k.renderEditor.__tkWrapped) return true;
    var orig = k.renderEditor;
    var w = function(type){
      var r = orig.apply(this, arguments);
      if (type === 'daily') setTimeout(paintDiary, 30);
      return r;
    };
    try { Object.keys(orig).forEach(function(p){ if (!(p in w)) w[p] = orig[p]; }); } catch(e) {}
    w.__tkWrapped = true; k.renderEditor = w;
    return true;
  }
  document.addEventListener('input', function(e){
    var t = e.target; if (!t || !t.closest || !t.closest('#daily-editor-main')) return;
    clearTimeout(dlTimer); dlTimer = setTimeout(paintDiary, 1200);
  }, true);

  function boot(){
    injectCss();
    (function wait(n){ if (hookDiary() || n > 60) return; setTimeout(function(){ wait(n + 1); }, 200); })(0);
    /* 종목 분석 화면은 열 때 만들어진다 */
    setInterval(function(){ if (document.visibilityState !== 'hidden') holdBtn(); }, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(boot, 0); });
  else setTimeout(boot, 0);

  /* ── ④ 논거 화면: 이 종목이 나온 일기 (날짜순) ── */
  function diaryHits(tk){
    tk = up(tk); if (!tk) return [];
    var e = get(tk) || { tk:tk, name:'', names:{}, src:{} }, out = [], k = KN();
    ((k && k.data && k.data.daily) || []).forEach(function(n){
      if (!n || !n.id) return;
      var text = strip(n.content), w = hit(text, e);
      if (!w){ text = sp(n.title); w = hit(text, e); }
      if (!w) return;
      var at = text.indexOf(w); if (at < 0) at = text.toLowerCase().indexOf(w.toLowerCase());
      var s0 = Math.max(0, at - 30), s1 = Math.min(text.length, at + w.length + 70);
      out.push({ id:n.id, day:n.day || '', title:n.title || '',
        sn:{ pre:(s0 > 0 ? '…' : '') + text.slice(s0, at), w:text.substr(at, w.length), post:text.slice(at + w.length, s1) + (s1 < text.length ? '…' : '') } });
    });
    out.sort(function(a, b){ return String(b.day).localeCompare(String(a.day)); });
    return out;
  }
  var DY_MAX = 12;
  function diaryBlock(tk, thId){
    injectCss();
    tk = up(tk);
    var box = document.createElement('div');
    box.className = 'cv-blk cv-dy'; box.setAttribute('data-tk', tk);
    var paint = function(all){
      var R = window.__nnRel, me = 'thesis:' + thId, e = get(tk);
      var list = all ? box.__hits : box.__hits.slice(0, DY_MAX);
      var h = '<div class="cv-blk-t">이 종목이 나온 일기<span class="cv-dy-n">' + box.__hits.length + '편 · 최근부터</span></div>';
      if (!box.__hits.length){
        h += '<div class="cv-dy-empty">아직 ' + esc(tk) + (e && e.name ? ' · ' + esc(e.name) : '') + ' 이(가) 나온 일기가 없습니다. 일기에 티커나 이름을 적으면 여기에 날짜순으로 모입니다.</div>';
      } else {
        h += '<div class="cv-dy-list">' + list.map(function(x){
          var on = !!(R && thId && R.exists(R.makeRef('note', 'daily', x.id), me));
          return '<div class="cv-dy-row" data-id="' + esc(x.id) + '" data-day="' + esc(x.day) + '">'
            + '<button type="button" class="cv-dy-open" title="이 일기 열기"><span class="cv-dy-d">' + esc(x.day || x.title) + '</span><span class="cv-dy-s">' + hl(x.sn) + '</span></button>'
            + (R && thId ? '<button type="button" class="cv-dy-link' + (on ? ' on' : '') + '" aria-pressed="' + on + '">' + (on ? '✓ 이어짐' : '＋ 잇기') + '</button>' : '')
            + '</div>';
        }).join('') + '</div>';
        if (!all && box.__hits.length > DY_MAX) h += '<button type="button" class="cv-dy-more">그 밖에 ' + (box.__hits.length - DY_MAX) + '편 더 보기</button>';
      }
      box.innerHTML = h;
    };
    box.__hits = diaryHits(tk);
    paint(false);
    box.addEventListener('click', function(ev){
      var t = ev.target.closest ? ev.target.closest('button') : null; if (!t) return;
      if (t.classList.contains('cv-dy-more')){ paint(true); return; }
      var row = t.closest('.cv-dy-row'); if (!row) return;
      var id = row.getAttribute('data-id'), day = row.getAttribute('data-day');
      if (t.classList.contains('cv-dy-open')){
        if (typeof switchPage === 'function') switchPage('daily');
        setTimeout(function(){ try { if (day && window.__nnDaily && window.__nnDaily.open) window.__nnDaily.open(day); else if (KN()) KN().select('daily', id); } catch(x) {} }, 200);
        return;
      }
      if (t.classList.contains('cv-dy-link')){
        var R = window.__nnRel; if (!R || !thId) return;
        var me = R.makeRef('note', 'daily', id), ref = 'thesis:' + thId;
        if (R.exists(me, ref)){ toast('이미 이어져 있습니다 — 아래 맥락 칸에서 끊을 수 있습니다'); return; }
        var rec = R.add(me, ref, '일기에서 ' + tk + ' 언급');
        paint(false); repaintThesisRel(ref);
        toast('📔 ' + esc(day) + ' 일기를 이 논거에 이었습니다', { undo: function(){ if (rec && rec.id && R.remove) R.remove(rec.id); paint(false); repaintThesisRel(ref); } });
      }
    });
    return box;
  }
  function repaintThesisRel(ref){
    try {
      var old = document.querySelector('#stkThesis .rl-panel[data-ref="' + ref + '"], #page-conviction .rl-panel[data-ref="' + ref + '"]');   /* 2026-12-01: 종목 페이지 논거 카드 */
      if (old && window.__nnRelPanel) old.parentNode.replaceChild(window.__nnRelPanel(ref), old);
    } catch(e) {}
  }

  /* ── ④ 검색칸 아래 '내 종목' 칩 (관심 종목 추가 · 마퀴 종목 편집) ── */
  var MINE_FOR = { wlSearchIn:{ sym:'wlSymIn' }, tkSearch:{ sym:'tkSym', name:'tkName' } };
  function minePaint(inp){
    var cfg = MINE_FOR[inp.id]; if (!cfg) return;
    injectCss();
    var box = inp.__tkMine;
    if (!box || !box.parentNode){
      box = document.createElement('div'); box.className = 'tk-mine'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', '내 종목에서 고르기');
      inp.parentNode.insertBefore(box, inp.nextSibling);
      inp.__tkMine = box;
      box.addEventListener('mousedown', function(e){ e.preventDefault(); });   /* 칩을 눌러도 검색칸 초점이 그대로 */
      box.addEventListener('click', function(e){
        var b = e.target.closest ? e.target.closest('button[data-tk]') : null; if (!b) return;
        var tk = b.getAttribute('data-tk'), ent = get(tk) || {};
        var root = inp.closest('.hub-modal') || document;
        var symIn = root.querySelector('#' + cfg.sym);
        if (cfg.sym === 'wlSymIn'){
          var m = /^\d{6}$/.test(tk) ? 'kr' : 'us';
          var mb = root.querySelector('.wl-mkt-opt[data-m="' + m + '"]'); if (mb) mb.click();
        }
        if (symIn){ symIn.value = tk; try { symIn.dispatchEvent(new Event('input', { bubbles:true })); } catch(x) {} }
        if (cfg.name){ var nmIn = root.querySelector('#' + cfg.name); if (nmIn && !nmIn.value) nmIn.value = ent.name || tk; }
        box.querySelectorAll('button').forEach(function(x){ x.classList.toggle('on', x === b); });
        if (symIn) try { symIn.focus(); } catch(x) {}
      });
    }
    var q = sp(inp.value).toLowerCase();
    var rows = list().filter(function(e){ return !e.src.mega || Object.keys(e.src).length > 1; });   /* 시총 상위 목록에서만 온 것은 '내 종목'이 아니다 */
    if (q) rows = rows.filter(function(e){
      if (e.tk.toLowerCase().indexOf(q) >= 0) return true;
      return Object.keys(e.names).some(function(n){ return n.indexOf(q) >= 0; });
    });
    rows = rows.slice().sort(function(a, b){ return (rank(a) - rank(b)) || (a.tk < b.tk ? -1 : a.tk > b.tk ? 1 : 0); }).slice(0, 8);   /* 보유 · 논거 먼저 */
    if (!rows.length){ box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    var h = '<span>내 종목</span>' + rows.map(function(e){
      return '<button type="button" data-tk="' + esc(e.tk) + '" title="' + esc((e.name || e.tk) + ' — 티커 칸에 넣기') + '"><b>' + esc(e.tk) + '</b>' + (e.name ? esc(String(e.name).slice(0, 12)) : '') + '</button>';
    }).join('');
    if (box.__h !== h){ box.innerHTML = h; box.__h = h; }
  }
  document.addEventListener('focusin', function(e){ var t = e.target; if (t && MINE_FOR[t.id]) { try { minePaint(t); } catch(x) {} } }, true);
  document.addEventListener('input', function(e){ var t = e.target; if (t && MINE_FOR[t.id]) { try { minePaint(t); } catch(x) {} } }, true);

  window.__nnTicker = { list:list, get:get, resolve:resolve, mentions:mentions, open:open, close:close, refresh:function(){ cache = null; },
                        diaries:diaryHits, diaryBlock:diaryBlock, gather:gather };
})();
