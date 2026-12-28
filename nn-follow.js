/* ══════════════════════════════════════════════════════════════════
   NEWNORMAL — 리서치 탭 [팔로업 FOLLOW-UP] 데스크 (nn-follow.js)   2026-11-30 · §11-R
   찾은 종목을 담아 두고 실시간 주가 · 재무제표 · 실적 발표 · 공시 · 뉴스 · 메모를 한곳에서.

   목록은 MACRO 의 MY WATCHLIST 와 하나다 (nn_watchlist_v1 — 담으면 양쪽에 같이 보인다).
     단계 · 담은 날 · 담을 때 가격 · 담은 곳 = nn_rx_follow_v1 { 'us:AAPL': { st, added, addPx, src, nm } }  (클라우드 동기화)
     메모 = MACRO 관심종목 메모와 같은 칸 nn_wl_memo_v1['us:AAPL']
   단계: 관찰 → 공부 중 → 논거 → 보유. 그 종목의 투자 논거가 있으면 '논거', ASSETS 에 수량이 있으면 '보유'로 저절로 올라간다(공부 목록 HOLDINGS 는 보지 않는다 · 2026-12-27).
   예전 '텐베거 추적 목록'(nn_tb_watch)은 처음 한 번 '관찰'로 옮긴다(메모 · 등록가 유지 · 원본은 지우지 않음).
   미국 종목은 탭 6개(주가 · 재무제표 · 실적 발표 · 공시 · 뉴스 · 메모 · 논거), 한국 · 코인은 주가 · 뉴스 · 메모.
   2026-12-28 — 뉴스를 못 받으면 쉬운 말로 알리고 [다시 받기]로 그 자리에서 다시 묻는다(§0-CE).
     중계 서버는 '구글이 거절함'과 '기사가 정말 없음'을 똑같이 빈 목록으로 준다 → 문구도 둘 다일 수 있다고 적는다.
   window.__rxFollow = { list, has, add, remove, select, show, hide, count, stageOf, embed(root, {market, sym}, 'num'|'feed') }
   ══════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if (window.__rxFollow) return;
  var D = window.__rxData;
  if (!D) return;
  var WL = 'nn_watchlist_v1', MK = 'nn_rx_follow_v1', MEMO = 'nn_wl_memo_v1';
  var STAGES = [['watch', '관찰', '#7cc4ff'], ['study', '공부 중', '#e3c07a'], ['thesis', '논거', '#f5a0c2'], ['hold', '보유', '#c79bf2']];
  var STI = { watch: 0, study: 1, thesis: 2, hold: 3 };
  var MINUS = '−';
  var F = { host: null, shown: false, sel: null, tab: 'price', rng: '1y', finMode: 'A', flt: 'all', fl: 'all', newsHl: 'ko', mob: 'list', q: {}, qAt: 0, sub: {}, fin: {}, chart: {}, yq: {}, spy: null, cik: {}, newsRe: {}, news: {}, timer: 0, sig: '', err: {} };

  function esc(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function isNum(v){ return typeof v === 'number' && isFinite(v); }
  function sgn(v, d){ if (!isNum(v)) return '—'; var a = Math.abs(v).toFixed(d == null ? 1 : d); if (+a === 0) return a; return (v > 0 ? '+' : MINUS) + a; }
  function pct(v, d){ return isNum(v) ? sgn(v, d) + '%' : '—'; }
  function money(v, cur){ if (!isNum(v)) return '—'; var a = Math.abs(v), s = v < 0 ? MINUS : '', c = (!cur || cur === 'USD') ? '$' : ''; var t = cur && cur !== 'USD' ? ' ' + cur : ''; if (a >= 1e12) return s + c + (a / 1e12).toFixed(2) + 'T' + t; if (a >= 1e9) return s + c + (a / 1e9).toFixed(a >= 1e11 ? 0 : 1) + 'B' + t; if (a >= 1e6) return s + c + (a / 1e6).toFixed(0) + 'M' + t; return s + c + Math.round(a).toLocaleString('en-US') + t; }
  function fmtPx(v, cur){ if (!isNum(v)) return '—'; if (cur === 'KRW') return '₩' + Math.round(v).toLocaleString('ko-KR'); var d = Math.abs(v) < 1 ? 4 : 2; return (cur && cur !== 'USD' ? cur + ' ' : '$') + v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function today(){ var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function dd(s){ return String(s || '').slice(5).replace('-', '/'); }
  function daysTo(ds){ var t = Date.parse(ds + 'T12:00:00'); return isFinite(t) ? Math.round((t - Date.now()) / 864e5) : null; }
  function agoTxt(s){ var t = Date.parse(s); if (!isFinite(t)) return ''; var m = (Date.now() - t) / 60000; if (m < 60) return Math.max(1, Math.round(m)) + '분 전'; if (m < 1440) return Math.round(m / 60) + '시간 전'; return Math.round(m / 1440) + '일 전'; }
  function toast(m, o){ if (window.__nnToast) window.__nnToast(m, o || {}); }
  function ls(k, d){ return D.lsGet(k, d); }
  function lsSet(k, v){ return D.lsSet(k, v); }

  /* ════════ 목록 · 메타 ════════ */
  function list(){ var a = ls(WL, []); return Array.isArray(a) ? a.filter(function(x){ return x && x.sym && /^(us|kr|crypto)$/.test(x.market); }) : []; }
  function keyOf(it){ return it.market + ':' + it.sym; }
  function metaAll(){ var o = ls(MK, {}); return (o && typeof o === 'object') ? o : {}; }
  function metaSave(o){ o._t = Date.now(); lsSet(MK, o); }
  function meta(k){ return metaAll()[k] || {}; }
  function has(k){ return list().some(function(it){ return keyOf(it) === k; }); }
  function normSym(market, sym){ sym = String(sym || '').trim(); return market === 'crypto' ? sym.toLowerCase() : sym.toUpperCase(); }
  function macroRender(){ try { if (window.__wlRender) window.__wlRender(); } catch(e){} }
  function changed(){ F.sig = sigNow(); updateCount(); if (F.shown) render(); }
  function sigNow(){ try { return (localStorage.getItem(WL) || '') + '|' + (localStorage.getItem(MK) || '').length; } catch(e){ return ''; } }
  function updateCount(){ if (window.__nnResearch && window.__nnResearch.followCount) window.__nnResearch.followCount(list().length); }

  function add(o){
    var market = o.market || 'us', sym = normSym(market, o.sym);
    if (!sym) return false;
    var k = market + ':' + sym, a = list(), fresh = !a.some(function(it){ return keyOf(it) === k; });
    if (fresh){ a.push({ market: market, sym: sym }); lsSet(WL, a); }
    var M = metaAll(), m = M[k] || {};
    if (!m.st) m.st = 'watch';
    if (!m.added) m.added = today();
    if (isNum(o.px) && !m.addPx) m.addPx = o.px;
    if (o.src && !m.src) m.src = o.src;
    if (o.name) m.nm = String(o.name).slice(0, 80);
    M[k] = m; metaSave(M);
    macroRender(); changed();
    if (fresh){
      toast('✓ ' + (market === 'us' ? sym : (o.name || sym)) + ' 팔로업에 담았어요 — 관찰 단계');
      if (!m.addPx) priceNow(market, sym).then(function(p){ if (!isNum(p)) return; var M2 = metaAll(); if (M2[k] && !M2[k].addPx){ M2[k].addPx = p; metaSave(M2); if (F.shown) render(); } });
    }
    return fresh;
  }
  function priceNow(market, sym){ return D.quotes([{ market: market, sym: sym }]).then(function(j){ var o = (j[market] || {})[sym]; return o && isNum(o.price) ? o.price : null; }, function(){ return null; }); }
  function remove(k){
    var a = list(), at = -1;
    a.forEach(function(it, i){ if (keyOf(it) === k) at = i; });
    if (at < 0) return;
    var rm = a[at], M = metaAll(), keep = M[k];
    a.splice(at, 1); lsSet(WL, a);
    delete M[k]; metaSave(M);
    if (F.sel === k) F.sel = null;
    macroRender(); changed();
    toast('🗑 ' + rm.sym.toUpperCase() + ' 을(를) 팔로업에서 뺐어요 (MACRO 관심종목에서도)', { kind: 'del', undo: function(){
      var b = list(); if (b.some(function(it){ return keyOf(it) === k; })) return;
      b.splice(Math.min(at, b.length), 0, rm); lsSet(WL, b);
      var M2 = metaAll(); if (keep) M2[k] = keep; metaSave(M2);
      macroRender(); changed();
    } });
  }
  function setStage(k, st){ var M = metaAll(); M[k] = M[k] || { added: today() }; M[k].st = st; metaSave(M); changed(); }
  /* 단계 — 손으로 정한 것과 저절로(논거 · 보유) 중 높은 것 */
  function heldSet(){
    /* 2026-12-27: 정말 수량이 있는 것만. 예전에는 공부 목록(HOLDINGS)에만 있어도 '보유'로 올라갔다 */
    var s = {};
    try { if (window.__nnPos) Object.keys(window.__nnPos.heldMap()).forEach(function(t){ s[t] = 1; }); } catch(e){}
    return s;
  }
  function theses(sym){ try { return (window.__nnConv && window.__nnConv.forAsset) ? window.__nnConv.forAsset(sym) : []; } catch(e){ return []; } }
  function stageOf(it, held){
    var k = keyOf(it), m = meta(k), man = STI[m.st] != null ? m.st : 'watch', auto = null;
    held = held || heldSet();
    var S2 = String(it.sym).toUpperCase();
    if (held[S2]) auto = 'hold';
    else if (theses(S2).length) auto = 'thesis';
    var eff = (auto && STI[auto] > STI[man]) ? auto : man;
    return { st: eff, man: man, auto: auto && STI[auto] > STI[man] ? auto : null };
  }
  function stLabel(st){ var s = STAGES[STI[st] || 0]; return s; }

  /* 예전 텐베거 추적 목록 → 관찰 (옮긴 티커는 _tbMig 에 남겨 다시 넣지 않는다 · 원본은 그대로) */
  function migrate(){
    var tb = ls('nn_tb_watch', []);
    if (!Array.isArray(tb) || !tb.length) return;
    var M = metaAll(), done = {}, a = list(), memo = ls(MEMO, {}) || {}, n = 0, chgM = false;
    (M._tbMig || []).forEach(function(s){ done[s] = 1; });
    tb.forEach(function(x){
      if (!x || !x.sym) return;
      var sym = String(x.sym).toUpperCase(), k = 'us:' + sym;
      if (done[sym]) return;
      if (!a.some(function(it){ return keyOf(it) === k; })){ a.push({ market: 'us', sym: sym }); n++; }
      var m = M[k] || {};
      if (!m.st) m.st = 'watch';
      if (!m.added && x.addedAt){ var d = new Date(x.addedAt); if (!isNaN(d)) m.added = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
      if (!m.addPx && isNum(x.addedPrice)) m.addPx = x.addedPrice;
      if (!m.src) m.src = 'tb';
      if (x.name && !m.nm) m.nm = String(x.name).slice(0, 80);
      M[k] = m;
      if (x.memo && !memo[k]){ memo[k] = x.memo; chgM = true; }
      done[sym] = 1;
    });
    M._tbMig = Object.keys(done);
    lsSet(WL, a); metaSave(M); if (chgM) lsSet(MEMO, memo);
    if (n){ macroRender(); toast('텐베거 추적 목록의 ' + n + '종목을 팔로업(관찰)으로 옮겼어요'); }
  }

  /* ════════ 모양 ════════ */
  var CSS = [
    '.fu-sum{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 18px 62px}',
    '.fu-sum span{padding:7px 12px;border-radius:999px;font-size:12px;color:rgba(240,237,230,.8);background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.09)}',
    '.fu-sum span b{font-weight:700;color:#f5f2ec}.fu-sum span.e{border-color:rgba(255,154,82,.45);color:#ffb37a}.fu-sum span.n{border-color:rgba(124,196,255,.45);color:#9fd3ff}',
    '.fu-sum b.up,.fu-row .up,.fu-dh .up{color:#8fe0a6!important}.fu-sum b.dn,.fu-row .dn,.fu-dh .dn{color:#ff9d8a!important}',
    '.fu{display:grid;grid-template-columns:340px minmax(0,1fr);gap:16px;align-items:start}',
    '.fu-list{padding:14px 12px;border-radius:18px;border:1px solid rgba(255,255,255,.08);background:rgba(8,8,8,.7);position:sticky;top:76px;max-height:calc(100vh - 96px);overflow:auto}',
    '.fu-flt{display:flex;flex-wrap:wrap;gap:6px;padding:0 2px 12px;border-bottom:1px solid rgba(255,255,255,.07);margin-bottom:8px}',
    '.fu-flt button{padding:5px 10px;border-radius:999px;font-size:11.5px;color:rgba(240,237,230,.65);border:1px solid rgba(255,255,255,.1);background:transparent}',
    '.fu-flt button.on{background:#ccff00;color:#0a0a0e;border-color:#ccff00;font-weight:700}',
    '.fu-row{position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;width:100%;padding:11px 12px 11px 14px;border-radius:12px;margin-bottom:4px;border:0;background:transparent;color:inherit;text-align:left}',
    '.fu-row:hover{background:rgba(255,255,255,.035)}',
    '.fu-row.on{background:rgba(204,255,0,.06);box-shadow:inset 3px 0 0 #ccff00}',
    '.fu-row .tk{font:700 13.5px Orbitron,sans-serif;color:#fff}.fu-row .nm{font-size:11.5px;color:rgba(240,237,230,.5);margin-left:6px;font-family:Pretendard}',
    '.fu-row .l1{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.fu-row .px{text-align:right;font-size:13.5px;font-weight:700;font-variant-numeric:tabular-nums}',
    '.fu-row .sb{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;font-size:11px;color:rgba(240,237,230,.5)}',
    '.fu-row .dc{text-align:right;font-size:11.5px;font-weight:700;font-variant-numeric:tabular-nums}',
    '.fu-row .mk{font:700 9px Orbitron,sans-serif;padding:1px 5px;border-radius:5px;border:1px solid rgba(255,255,255,.2);color:rgba(240,237,230,.6);margin-right:5px;vertical-align:1px}',
    '.fu-st{display:inline-flex;align-items:center;gap:5px}.fu-st i{width:7px;height:7px;border-radius:50%}',
    '.fu-tag{padding:2px 7px;border-radius:999px;font-size:10.5px;font-weight:700}',
    '.fu-tag.ern{color:#0b0b0b;background:#ff9a52}.fu-tag.new{color:#0b0b0b;background:#7cc4ff}',
    '.fu-add{margin-top:8px;padding:10px;border-radius:12px;border:1px dashed rgba(255,255,255,.14)}',
    '.fu-add .r{display:flex;gap:6px}',
    '.fu-add input{flex:1;min-width:0;padding:8px 10px;border-radius:9px;border:1px solid rgba(255,255,255,.14);background:#0c0d0c;color:#fff;font:600 12.5px Pretendard,sans-serif}',
    '.fu-add button{padding:8px 12px;border-radius:9px;border:1px solid rgba(204,255,0,.4);background:transparent;color:#ccff00;font-size:12px;white-space:nowrap}',
    '.fu-add p{margin:8px 2px 0;font-size:11px;line-height:1.5;color:rgba(240,237,230,.45)}',
    '.fu-add .lnk{border:0;padding:0;color:rgba(240,237,230,.7);text-decoration:underline;text-underline-offset:3px;font-size:11px}',
    '.fu-d{padding:22px 24px 20px;border-radius:18px;border:1px solid rgba(255,255,255,.08);background:rgba(8,8,8,.74);min-width:0}',
    '.fu-back{display:none;margin:0 0 14px;padding:0;border:0;background:transparent;font-size:13px;color:rgba(240,237,230,.75)}',
    '.fu-dh{display:flex;align-items:flex-start;gap:18px;flex-wrap:wrap}',
    '.fu-dh .tk{font:700 30px Orbitron,sans-serif;letter-spacing:.03em;color:#ccff00;line-height:1}',
    '.fu-dh .nm{margin-top:6px;font-size:13px;color:rgba(240,237,230,.6);max-width:340px}',
    '.fu-dh .px{margin-left:12px}',
    '.fu-dh .px b{display:block;font-size:26px;font-weight:700;font-variant-numeric:tabular-nums;color:#f5f2ec;line-height:1}',
    '.fu-dh .px span{display:block;margin-top:6px;font-size:12.5px;font-weight:700}',
    '.fu-dh .px em{display:block;margin-top:3px;font-style:normal;font-size:11.5px;color:rgba(240,237,230,.5);max-width:360px}',
    '.fu-dh .ac{margin-left:auto;display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px;max-width:380px}',
    '.fu-dh .ac button,.fu-dh .ac select{padding:7px 11px;border-radius:9px;font-size:12px;border:1px solid rgba(255,255,255,.14);color:rgba(240,237,230,.85);background:transparent;white-space:nowrap;font-family:inherit}',
    '.fu-dh .ac select{background:#111311;border-color:rgba(227,192,122,.55);color:#e3c07a}',
    '.fu-dh .ac .go{border-color:rgba(224,112,156,.5);color:#f5a0c2}',
    '.fu-dh .ac .rm{color:rgba(255,157,138,.85)}',
    '.fu-auto{width:100%;font-size:11px;color:rgba(240,237,230,.45);text-align:right}',
    '.fu-tabs{display:flex;gap:4px;margin:20px 0 16px;border-bottom:1px solid rgba(255,255,255,.08);overflow-x:auto}',
    '.fu-tabs button{padding:10px 14px;font-size:13px;font-weight:600;color:rgba(240,237,230,.55);border:0;border-bottom:2px solid transparent;margin-bottom:-1px;background:transparent;white-space:nowrap}',
    '.fu-tabs button.on{color:#f5f2ec;border-bottom-color:#ccff00}',
    '.fu-tabs button em{font-style:normal;font-size:10.5px;margin-left:5px;padding:1px 6px;border-radius:999px;background:#7cc4ff;color:#0b0b0b}',
    '.fu-rng{display:flex;gap:4px;margin-bottom:8px}',
    '.fu-rng button{padding:5px 10px;border-radius:8px;font-size:11.5px;color:rgba(240,237,230,.6);border:0;background:transparent}.fu-rng button.on{background:rgba(255,255,255,.08);color:#fff}',
    '.fu-chart{position:relative;height:240px;border-radius:12px;background:rgba(255,255,255,.02);border:1px solid rgba(255,255,255,.06);padding:12px 54px 22px 10px}',
    '.fu-chart svg{display:block;width:100%;height:100%;overflow:visible}',
    '.fu-chart .ax{position:absolute;right:8px;top:12px;bottom:22px;display:flex;flex-direction:column;justify-content:space-between;font-size:10.5px;color:rgba(240,237,230,.42);text-align:right;font-variant-numeric:tabular-nums}',
    '.fu-chart .xa{position:absolute;left:10px;right:54px;bottom:4px;display:flex;justify-content:space-between;font-size:10.5px;color:rgba(240,237,230,.4)}',
    '.fu-chart .tip{position:absolute;top:6px;padding:5px 8px;border-radius:8px;background:rgba(10,11,10,.92);border:1px solid rgba(255,255,255,.14);font-size:11.5px;color:#f0ede6;white-space:nowrap;pointer-events:none;transform:translateX(-50%)}',
    '.fu-chart .msg{display:grid;place-items:center;height:100%;font-size:12.5px;color:rgba(240,237,230,.45)}',
    '.fu-kpi{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:14px}',
    '.fu-kpi>div{padding:12px 14px;border-radius:12px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);min-width:0}',
    '.fu-kpi span{display:block;font-size:11px;color:rgba(240,237,230,.5)}',
    '.fu-kpi b{display:block;margin-top:4px;font-size:15.5px;font-weight:700;font-variant-numeric:tabular-nums;color:#f5f2ec}',
    '.fu-kpi em{display:block;margin-top:3px;font-style:normal;font-size:11px;color:rgba(240,237,230,.48)}',
    '.fu-rngbar{position:relative;height:5px;margin:9px 0 4px;border-radius:3px;background:linear-gradient(90deg,rgba(255,157,138,.6),rgba(143,224,166,.6))}',
    '.fu-rngbar i{position:absolute;top:-4px;width:3px;height:13px;margin-left:-1px;border-radius:2px;background:#fff}',
    '.fu-seg{display:inline-flex;gap:3px;padding:3px;border-radius:10px;background:rgba(255,255,255,.05);margin-bottom:12px}',
    '.fu-seg button{padding:6px 14px;border-radius:8px;font-size:12px;color:rgba(240,237,230,.6);border:0;background:transparent}.fu-seg button.on{background:rgba(255,255,255,.1);color:#fff;font-weight:700}',
    '.fu-finw{overflow-x:auto}',
    '.fu-fin{width:100%;border-collapse:collapse;font-size:12.5px;font-variant-numeric:tabular-nums}',
    '.fu-fin th{font-weight:600;font-size:11.5px;color:rgba(240,237,230,.5);text-align:right;padding:8px 10px;border-bottom:1px solid rgba(255,255,255,.1);white-space:nowrap}',
    '.fu-fin th small{display:block;font-weight:500;font-size:10px;color:rgba(240,237,230,.35)}',
    '.fu-fin th:first-child,.fu-fin td:first-child{text-align:left;white-space:nowrap}',
    '.fu-fin td{padding:8px 10px;text-align:right;color:#f0ede6;border-bottom:1px solid rgba(255,255,255,.05);white-space:nowrap}',
    '.fu-fin td a{color:inherit;text-decoration:none}.fu-fin td a:hover{text-decoration:underline;text-underline-offset:3px}',
    '.fu-fin td small{display:block;font-size:10.5px;color:rgba(240,237,230,.45);margin-top:1px}',
    '.fu-fin td.ng a,.fu-fin td.ng{color:#ff9d8a}.fu-fin td small.up{color:#8fe0a6}.fu-fin td small.dn{color:#ff9d8a}',
    '.fu-fin td sup{font-size:9px;color:rgba(240,237,230,.45)}',
    '.fu-fin tr.grp td{padding-top:14px;font-size:10.5px;font-weight:700;letter-spacing:.12em;color:#ccff00;border-bottom:0}',
    '.fu-src{margin-top:10px;font-size:11px;line-height:1.55;color:rgba(240,237,230,.42)}',
    '.fu-er{padding:18px 18px 16px;border-radius:14px;border:1px solid rgba(204,255,0,.22);background:rgba(204,255,0,.03)}',
    '.fu-er .eh{display:flex;align-items:baseline;flex-wrap:wrap;gap:6px 12px}',
    '.fu-er .eh b{font-size:16px;color:#f5f2ec}.fu-er .eh span{font-size:12px;color:rgba(240,237,230,.55)}',
    '.fu-er .eh em{margin-left:auto;font-style:normal;font-size:11.5px;padding:4px 9px;border-radius:999px;background:rgba(143,224,166,.12);color:#8fe0a6;border:1px solid rgba(143,224,166,.35)}',
    '.fu-er .eh em.dn{background:rgba(255,157,138,.1);color:#ff9d8a;border-color:rgba(255,157,138,.35)}',
    '.fu-er .kp{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:14px 0}',
    '.fu-er .kp>div{padding:12px 14px;border-radius:12px;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.07)}',
    '.fu-er .kp span{display:block;font-size:11px;color:rgba(240,237,230,.5)}',
    '.fu-er .kp b{display:block;margin-top:4px;font-size:18px;font-weight:700;font-variant-numeric:tabular-nums;color:#f5f2ec}',
    '.fu-er .kp em{display:block;margin-top:4px;font-style:normal;font-size:11.5px;color:rgba(240,237,230,.55)}',
    '.fu-er .lk{display:flex;flex-wrap:wrap;gap:6px}',
    '.fu-er .lk a{padding:7px 11px;border-radius:9px;font-size:12px;border:1px solid rgba(255,255,255,.14);color:rgba(240,237,230,.85);text-decoration:none}',
    '.fu-er .lk a.ai{border-color:rgba(255,255,255,.3);color:#fff}',
    '.fu-next{display:flex;align-items:center;gap:10px;margin:14px 0 6px;padding:11px 14px;border-radius:12px;background:rgba(255,154,82,.06);border:1px solid rgba(255,154,82,.3);font-size:12.5px;color:rgba(255,214,180,.92)}',
    '.fu-q{margin-top:14px}',
    '.fu-q .qh{font-size:12px;color:rgba(240,237,230,.55);margin-bottom:10px}',
    '.fu-qb{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:10px;align-items:end;height:130px}',
    '.fu-qb .c{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:5px}',
    '.fu-qb .c i{width:62%;border-radius:4px 4px 2px 2px;background:linear-gradient(180deg,#ccff00,rgba(204,255,0,.35))}',
    '.fu-qb .c i.last{background:linear-gradient(180deg,#fff,#ccff00)}',
    '.fu-qb .c b{font-size:11px;font-weight:700;color:#f0ede6;font-variant-numeric:tabular-nums}',
    '.fu-ql{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:10px;margin-top:6px;text-align:center;font-size:10.5px;color:rgba(240,237,230,.5)}',
    '.fu-ql em{font-style:normal;display:block}.fu-ql em.up{color:#8fe0a6}.fu-ql em.dn{color:#ff9d8a}',
    '.fu-flg{margin-top:16px;display:grid;gap:6px}',
    '.fu-flg a{display:grid;grid-template-columns:86px 54px minmax(0,1fr) auto;gap:10px;align-items:center;padding:9px 12px;border-radius:10px;background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.06);font-size:12px;color:rgba(240,237,230,.78);text-decoration:none}',
    '.fu-flg a:hover{border-color:rgba(255,255,255,.18)}',
    '.fu-flg a b{font:700 11px Orbitron,sans-serif;color:#9fd3ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.fu-flg a em{font-style:normal;font-size:11px;color:rgba(240,237,230,.45)}',
    '.fu-flg a span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.fu-flg a.w b{color:#ffb36b}.fu-flg a.e b{color:#ccff00}',
    '.fu-flg a i{font-style:normal;font-size:10.5px;font-weight:700;padding:1px 7px;border-radius:999px;background:#7cc4ff;color:#0b0b0b}',
    '.fu-news{display:grid;gap:6px}',
    '.fu-news a{display:block;padding:11px 14px;border-radius:11px;background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.06);text-decoration:none;color:#f0ede6;font-size:13px;line-height:1.5}',
    '.fu-news a:hover{border-color:rgba(255,255,255,.18)}',
    '.fu-news a small{display:block;margin-top:3px;font-size:11px;color:rgba(240,237,230,.45)}',
    '.fu-memo textarea{width:100%;min-height:150px;padding:14px;border-radius:12px;border:1px solid rgba(255,255,255,.12);background:rgba(0,0,0,.35);color:#f0ede6;font:13.5px/1.6 Pretendard,sans-serif;resize:vertical}',
    '.fu-memo textarea:focus{outline:0;border-color:rgba(204,255,0,.45)}',
    '.fu-memo .ms{margin-top:6px;font-size:11px;color:rgba(240,237,230,.42)}',
    '.fu-th{margin-top:18px;display:grid;gap:8px}',
    '.fu-th .hh{display:flex;align-items:center;gap:10px;font-size:13px;font-weight:700;color:#f5f2ec}',
    '.fu-th .hh button{margin-left:auto;padding:7px 12px;border-radius:9px;border:1px solid rgba(224,112,156,.5);background:transparent;color:#f5a0c2;font-size:12px}',
    '.fu-th .it{display:flex;align-items:center;gap:10px;padding:11px 14px;border-radius:11px;background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.06);font-size:12.5px;color:rgba(240,237,230,.85)}',
    '.fu-th .it button{margin-left:auto;padding:5px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.16);background:transparent;color:rgba(240,237,230,.85);font-size:11.5px}',
    '.fu-empty{padding:40px 22px;border-radius:18px;border:1px dashed rgba(255,255,255,.14);text-align:center;font-size:13.5px;line-height:1.7;color:rgba(240,237,230,.62)}',
    '.fu-note{padding:16px 18px;border-radius:12px;border:1px dashed rgba(255,255,255,.12);font-size:12.5px;line-height:1.6;color:rgba(240,237,230,.6)}',
    '.fu-ld{padding:26px;text-align:center;font-size:12.5px;color:rgba(240,237,230,.5)}',
    '.fu-nofeed b{color:rgba(240,237,230,.92)}.fu-re{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin-top:12px}.fu-re span{font-size:11.5px;color:rgba(240,237,230,.5)}',
    '.fu-re button{min-height:40px;padding:0 18px;border-radius:10px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.07);color:#f5f2ec;font:600 13px Pretendard,sans-serif;cursor:pointer}.fu-re button:hover{background:rgba(255,255,255,.14)}',
    '.fu-tog{display:inline-flex;gap:3px;padding:3px;border-radius:10px;background:rgba(255,255,255,.05);margin:0 0 12px}',
    '.fu-tog button{padding:5px 12px;border-radius:8px;font-size:12px;color:rgba(240,237,230,.6);border:0;background:transparent}.fu-tog button.on{background:rgba(255,255,255,.1);color:#fff;font-weight:700}',
    '@media (max-width:1100px){.fu-kpi{grid-template-columns:repeat(2,minmax(0,1fr))}}',
    '@media (max-width:760px){',
    '  .fu-sum{margin-left:0}',
    '  .fu{grid-template-columns:1fr}',
    '  .fu-list{position:static;max-height:none}',
    '  .fu.mob-list .fu-d{display:none}.fu.mob-det .fu-list{display:none}.fu.mob-det .fu-back{display:block}',
    '  .fu-d{padding:18px 16px}.fu-dh .ac{margin-left:0;justify-content:flex-start}.fu-dh .px{margin-left:0}',
    '  .fu-er .kp{grid-template-columns:repeat(2,minmax(0,1fr))}',
    '  .fu-qb,.fu-ql{gap:4px}.fu-qb .c b{font-size:9.5px}',
    '  .fu-flg a{grid-template-columns:70px 44px minmax(0,1fr)}.fu-flg a i{display:none}',
    '}'
  ].join('\n');
  var st = document.createElement('style'); st.id = 'nnFuCss'; st.textContent = CSS; document.head.appendChild(st);

  /* ════════ 자료 ════════ */
  function usItems(){ return list().filter(function(it){ return it.market === 'us'; }); }
  function loadQuotes(force){
    var items = list();
    if (!items.length) return Promise.resolve();
    if (!force && Date.now() - F.qAt < 50e3) return Promise.resolve();
    return D.quotes(items).then(function(j){ F.q = j || {}; F.qAt = Date.now(); F.qErr = null; }, function(e){ F.qErr = (e && e.message) || 'error'; });
  }
  function quoteOf(it){ var o = (F.q[it.market] || {})[it.sym]; return o || null; }
  function cikFor(sym){
    if (F.cik[sym] !== undefined) return Promise.resolve(F.cik[sym]);
    return D.cikOf(sym).then(function(x){ F.cik[sym] = x; return x; }, function(){ return null; });   /* 못 받은 것은 기억하지 않는다 — 다음에 다시 묻게 (2026-12-27) */
  }
  function subFor(sym){
    return cikFor(sym).then(function(x){ if (!x) return null; return D.submissions(x.cik).then(function(s){ F.sub[sym] = { s: s, fl: D.filingsOf(s), at: Date.now() }; return F.sub[sym]; }); }).catch(function(e){ F.err['sub:' + sym] = (e && e.message) || 'error'; return null; });
  }
  function finFor(sym){
    return cikFor(sym).then(function(x){ if (!x) return null; return D.finData(x.cik).then(function(T){ F.fin[sym] = T; return T; }); }).catch(function(e){ F.err['fin:' + sym] = (e && e.message) || 'error'; return null; });
  }
  function spyHist(){ if (F.spy) return Promise.resolve(F.spy); return D.hist(['SPY'], '5y', '1wk', 6 * 3600e3).then(function(h){ F.spy = h.SPY || null; return F.spy; }); }
  function spyChange(fromDate){
    var s = F.spy; if (!s || !fromDate) return null;
    var t0 = Date.parse(fromDate + 'T23:59:59Z') / 1000, base = -1;
    for (var i = s.t.length - 1; i >= 0; i--){ if (s.t[i] <= t0){ base = i; break; } }
    if (base < 0) return null;
    var spyNow = (F.q.us && F.q.us.SPY && isNum(F.q.us.SPY.price)) ? F.q.us.SPY.price : s.c[s.c.length - 1];
    return (spyNow / s.c[base] - 1) * 100;
  }
  /* 실적 발표일: Yahoo(/yq)가 되면 회사 일정, 아니면 지난 8-K(2.02) 간격으로 추정 */
  function earnInfo(sym){
    var y = F.yq[sym];
    if (y && isNum(y.et) && y.et * 1000 > Date.now() - 864e5){ var d = new Date(y.et * 1000); return { date: d.toISOString().slice(0, 10), src: 'yahoo', est: !!y.est }; }
    var sb = F.sub[sym];
    if (sb){ var ne = D.nextEarnEstimate(sb.fl); if (ne) return { date: ne.date, src: 'est', gap: ne.gap, last: ne.last, n: ne.n }; }
    return null;
  }
  function newFilings(sym, days){ var sb = F.sub[sym]; if (!sb) return []; return sb.fl.filter(function(f){ var d = daysTo(f.date); return d != null && d >= -(days || 3) && /^(8-K|10-Q|10-K|S-1|S-3|424B|4$|20-F|6-K|SC 13|SCHEDULE 13)/.test(f.form); }); }
  var bgBusy = false;
  function background(){
    if (bgBusy) return;
    bgBusy = true;
    var us = usItems().map(function(it){ return it.sym; });
    var p1 = D.probe().then(function(pb){ if (!pb.eps['/yq'] || !us.length) return; return D.yq(us.concat(['SPY'])).then(function(d){ if (d) Object.keys(d).forEach(function(k){ F.yq[k] = d[k]; }); }); });
    var p2 = Promise.all(us.slice(0, 25).map(function(s){ return subFor(s); }));   /* 공시 목록 — 많아도 25종목까지(SEC 초당 10회 규칙 · 30분 기억) */
    var p3 = spyHist();
    Promise.all([p1, p2, p3]).then(function(){ bgBusy = false; if (F.shown) render(); }, function(){ bgBusy = false; });
  }

  /* ════════ 그리기 ════════ */
  function sinceAdd(it, q){
    var m = meta(keyOf(it));
    if (!isNum(m.addPx) || !q || !isNum(q.price)) return null;
    return (q.price / m.addPx - 1) * 100;
  }
  /* 데스크가 열린 동안 목록에 새로 생긴 종목(검색으로 담기 · 다른 탭 등) — 방금 담은 것이니 담은 날 · 가격을 적어 둔다 */
  function noteNew(items){
    var keys = items.map(keyOf);
    if (F.keys){
      var M = metaAll(), fresh = keys.filter(function(k){ return F.keys.indexOf(k) < 0 && !M[k]; });
      if (fresh.length){
        fresh.forEach(function(k){ M[k] = { st: 'watch', added: today(), src: 'macro' }; });
        metaSave(M);
        fresh.forEach(function(k){ var it = items.filter(function(x){ return keyOf(x) === k; })[0]; if (!it) return; priceNow(it.market, it.sym).then(function(p){ if (!isNum(p)) return; var M2 = metaAll(); if (M2[k] && !M2[k].addPx){ M2[k].addPx = p; metaSave(M2); } }); });
      }
    }
    F.keys = keys;
  }
  function render(){
    var host = F.host; if (!host) return;
    var items = list(), held = heldSet();
    noteNew(items);
    if (!items.length){
      host.innerHTML = head(0) + '<div class="fu-empty">아직 담은 종목이 없어요.<br>발굴의 갈래 카드 · 터미널 · 기업 한 장에서 <b>＋ 팔로업</b>을 누르거나, 아래에 티커를 넣어 바로 담아 보세요.' + addBox() + '</div>';
      return;
    }
    if (!F.sel || !items.some(function(it){ return keyOf(it) === F.sel; })) F.sel = keyOf(items[0]);
    var sel = items.filter(function(it){ return keyOf(it) === F.sel; })[0];
    host.innerHTML = head(items.length) + summary(items) + '<div class="fu ' + (F.mob === 'det' ? 'mob-det' : 'mob-list') + '">' + listHTML(items, held) + '<div class="fu-d" id="fuDet">' + detailHTML(sel, held) + '</div></div>';
    afterDetail(sel);
  }
  function head(n){
    return '<div class="rx-h"><span class="n">FU</span><span class="t">팔로업 데스크</span><span class="r">' + n + '종목 · MACRO 관심종목과 같은 목록 · 이 기기와 클라우드에 저장</span></div>'
      + '<div class="rx-hs">리서치에서 찾은 종목을 담아 두고 실시간 주가 · 재무제표 · 실적 발표 · 공시를 한곳에서 따라가요.</div>';
  }
  function summary(items){
    var chg = [], best = null, ern = null, nf = null;
    items.forEach(function(it){
      var q = quoteOf(it);
      if (q && isNum(q.chg)) chg.push(q.chg);
      var s = sinceAdd(it, q); if (s != null && (!best || s > best.v)) best = { v: s, tk: it.sym.toUpperCase() };
      if (it.market === 'us'){
        var e = earnInfo(it.sym); if (e){ var dd2 = daysTo(e.date); if (dd2 != null && dd2 >= 0 && dd2 <= 14 && (!ern || dd2 < ern.d)) ern = { d: dd2, tk: it.sym, est: e.src === 'est' }; }
        var n = newFilings(it.sym, 3).length; if (n && (!nf || n > nf.n)) nf = { n: n, tk: it.sym };
      }
    });
    var avg = chg.length ? chg.reduce(function(a, b){ return a + b; }, 0) / chg.length : null;
    var h = '<div class="fu-sum"><span>담은 ' + items.length + '종목' + (avg != null ? ' · 오늘 평균 <b class="' + (avg >= 0 ? 'up' : 'dn') + '">' + pct(avg, 2) + '</b>' : '') + '</span>';
    if (ern) h += '<span class="e">실적 발표 임박 · ' + esc(ern.tk) + ' D-' + ern.d + (ern.est ? ' (예상)' : '') + '</span>';
    if (nf) h += '<span class="n">새 공시 ' + nf.n + ' · ' + esc(nf.tk) + '</span>';
    if (best) h += '<span>담은 뒤 가장 많이 오른 종목 · ' + esc(best.tk) + ' <b class="' + (best.v >= 0 ? 'up' : 'dn') + '">' + pct(best.v) + '</b></span>';
    if (F.qErr) h += '<span class="e">시세를 받지 못했어요 — Worker 연결 확인</span>';
    return h + '</div>';
  }
  function listHTML(items, held){
    var cnt = { all: items.length, watch: 0, study: 0, thesis: 0, hold: 0 }, stg = {};
    items.forEach(function(it){ var s = stageOf(it, held); stg[keyOf(it)] = s; cnt[s.st]++; });
    var flt = '<div class="fu-flt" role="tablist">' + [['all', '전체']].concat(STAGES).map(function(s){ return '<button type="button" data-fu="flt" data-v="' + s[0] + '" class="' + (F.flt === s[0] ? 'on' : '') + '">' + s[1] + ' ' + cnt[s[0]] + '</button>'; }).join('') + '</div>';
    var rows = items.filter(function(it){ return F.flt === 'all' || stg[keyOf(it)].st === F.flt; }).map(function(it){
      var k = keyOf(it), q = quoteOf(it), m = meta(k), s = stg[k], lb = stLabel(s.st);
      var cur = q && q.cur ? q.cur : (it.market === 'kr' ? 'KRW' : 'USD');
      var nm = (q && q.name) || m.nm || '';
      var since = sinceAdd(it, q);
      var tags = '';
      if (it.market === 'us'){
        var e = earnInfo(it.sym), d2 = e ? daysTo(e.date) : null;
        if (d2 != null && d2 >= 0 && d2 <= 7) tags += '<span class="fu-tag ern">실적 D-' + d2 + '</span>';
        var nf = newFilings(it.sym, 3).length; if (nf) tags += '<span class="fu-tag new">새 공시 ' + nf + '</span>';
      }
      return '<button type="button" class="fu-row' + (k === F.sel ? ' on' : '') + '" data-fu="sel" data-k="' + esc(k) + '">'
        + '<div class="l1">' + (it.market !== 'us' ? '<span class="mk">' + (it.market === 'kr' ? 'KR' : 'COIN') + '</span>' : '') + '<span class="tk">' + esc(it.market === 'crypto' ? it.sym.toUpperCase() : it.sym) + '</span><span class="nm">' + esc(nm) + '</span></div>'
        + '<div class="px">' + (q ? fmtPx(q.price, cur) : '—') + '</div>'
        + '<div class="sb"><span class="fu-st"><i style="background:' + lb[2] + '"></i>' + lb[1] + '</span>' + (since != null ? '·<span>담은 뒤 <b class="' + (since >= 0 ? 'up' : 'dn') + '">' + pct(since) + '</b></span>' : '') + tags + '</div>'
        + '<div class="dc ' + (q && q.chg > 0 ? 'up' : q && q.chg < 0 ? 'dn' : '') + '">' + (q ? pct(q.chg, 2) : '') + '</div></button>';
    }).join('');
    return '<div class="fu-list">' + flt + (rows || '<div class="fu-ld">이 단계에 담은 종목이 없어요</div>') + addBox() + '</div>';
  }
  function addBox(){
    return '<div class="fu-add"><div class="r"><input id="fuAddIn" placeholder="티커로 바로 담기 — 예: NVDA, 005930, BTC" autocomplete="off" aria-label="티커로 담기"><button type="button" data-fu="addq">담기</button></div>'
      + '<p>숫자 6자리는 한국 주식, BTC · ETH 같은 코인 기호는 암호화폐로 담아요. 이름으로 찾으려면 <button type="button" class="lnk" data-fu="addm">검색으로 담기</button></p></div>';
  }
  var COINS = { BTC: 1, ETH: 1, SOL: 1, XRP: 1, ADA: 1, DOGE: 1, BNB: 1, TRX: 1, DOT: 1, LINK: 1, LTC: 1, AVAX: 1, SHIB: 1, SUI: 1, APT: 1, NEAR: 1, XLM: 1, XMR: 1, UNI: 1, PEPE: 1, HYPE: 1, TON: 1 };
  function quickAdd(){
    var el = document.getElementById('fuAddIn'); if (!el) return;
    var v = String(el.value || '').trim(); if (!v) return;
    var market = /^\d{6}$/.test(v) ? 'kr' : COINS[v.toUpperCase()] ? 'crypto' : 'us';
    if (market === 'us' && !/^[A-Za-z][A-Za-z0-9.\-]{0,9}$/.test(v)){ toast('티커 모양이 아니에요 — 예: AAPL', { kind: 'del' }); return; }
    var k = market + ':' + normSym(market, v);
    if (has(k)){ F.sel = k; F.mob = 'det'; render(); toast('이미 담은 종목이에요'); return; }
    add({ market: market, sym: v, src: 'manual' });
    F.sel = k; F.mob = 'det'; render();
  }

  /* ── 상세 ── */
  function detailHTML(it, held){
    if (!it) return '';
    var k = keyOf(it), q = quoteOf(it), m = meta(k), s = stageOf(it, held);
    var cur = q && q.cur ? q.cur : (it.market === 'kr' ? 'KRW' : 'USD');
    var sym = it.market === 'crypto' ? it.sym.toUpperCase() : it.sym;
    var sb = it.market === 'us' ? F.sub[it.sym] : null;
    var nm = (q && q.name) || m.nm || (sb && sb.s && sb.s.name) || '';
    var sub = [];
    if (sb && sb.s){ if (sb.s.exchanges && sb.s.exchanges[0]) sub.push(sb.s.exchanges[0]); if (sb.s.sicDescription) sub.push(sb.s.sicDescription); }
    else if (it.market === 'kr') sub.push('한국 주식'); else if (it.market === 'crypto') sub.push('암호화폐');
    var since = sinceAdd(it, q), spy = m.added ? spyChange(m.added) : null;
    var chgAbs = q && isNum(q.price) && isNum(q.chg) ? q.price - q.price / (1 + q.chg / 100) : null;
    var line2 = [];
    line2.push('시세 ' + (F.qAt ? new Date(F.qAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) + ' 받음' : '받는 중') + ' · 몇 초~몇 분 늦을 수 있어요');
    if (m.added) line2.push('담은 날(' + dd(m.added) + ') 뒤 ' + (since != null ? pct(since) : '—') + (spy != null ? ' · 같은 기간 S&P 500 ' + pct(spy) : ''));
    else line2.push('MACRO 에서 담은 종목 — 담은 날 기록 없음');
    var opts = STAGES.map(function(x){ return '<option value="' + x[0] + '"' + (s.man === x[0] ? ' selected' : '') + '>단계: ' + x[1] + '</option>'; }).join('');
    var ac = '<select data-fu="stage" aria-label="단계">' + opts + '</select>'
      + (it.market !== 'crypto' ? '<button type="button" class="go" data-fu="thesis">논거 쓰기 →</button>' : '')
      + (it.market === 'us' ? '<button type="button" data-fu="term">터미널</button><button type="button" data-fu="co">기업 한 장</button>' : '')
      + '<button type="button" data-fu="sheet">종목 한 장</button><button type="button" class="rm" data-fu="rm">빼기</button>'
      + (s.auto ? '<div class="fu-auto">지금 단계: ' + stLabel(s.st)[1] + ' — ' + (s.auto === 'hold' ? 'ASSETS 에 수량이 있어 저절로' : '투자 논거가 있어 저절로') + '</div>' : '');
    var T = it.market === 'us' ? [['price', '주가'], ['fin', '재무제표'], ['ern', '실적 발표'], ['filing', '공시', newFilings(it.sym, 7).length], ['news', '뉴스'], ['memo', '메모 · 논거']] : [['price', '주가'], ['news', '뉴스'], ['memo', '메모 · 논거']];
    if (!T.some(function(t){ return t[0] === F.tab; })) F.tab = 'price';
    return '<button type="button" class="fu-back" data-fu="back">‹ 팔로업 목록</button>'
      + '<div class="fu-dh"><div><div class="tk">' + esc(sym) + '</div><div class="nm">' + esc([nm].concat(sub).filter(Boolean).join(' · ')) + '</div></div>'
      + '<div class="px"><b>' + (q ? fmtPx(q.price, cur) : '—') + '</b><span class="' + (q && q.chg >= 0 ? 'up' : 'dn') + '">' + (q && isNum(q.chg) ? (isNum(chgAbs) ? (chgAbs >= 0 ? '+' : MINUS) + fmtPx(Math.abs(chgAbs), cur).replace(/^\$/, '$') + ' ' : '') + '(' + pct(q.chg, 2) + ') 오늘' : '') + '</span><em>' + esc(line2.join(' · ')) + '</em></div>'
      + '<div class="ac">' + ac + '</div></div>'
      + '<div class="fu-tabs" role="tablist">' + T.map(function(t){ return '<button type="button" data-fu="tab" data-v="' + t[0] + '" class="' + (F.tab === t[0] ? 'on' : '') + '" aria-selected="' + (F.tab === t[0]) + '">' + t[1] + (t[2] ? '<em>' + t[2] + '</em>' : '') + '</button>'; }).join('') + '</div>'
      + '<div id="fuTab">' + tabHTML(it) + '</div>';
  }
  function tabHTML(it){
    switch (F.tab){
      case 'fin': return finHTML(it);
      case 'ern': return ernHTML(it);
      case 'filing': return filingHTML(it);
      case 'news': return newsHTML(it);
      case 'memo': return memoHTML(it);
      default: return priceHTML(it);
    }
  }
  /* 주가 탭 */
  function chartKey(it){ return keyOf(it) + '|' + F.rng; }
  function priceHTML(it){
    var R = [['1d', '1일'], ['1m', '1개월'], ['6m', '6개월'], ['1y', '1년'], ['5y', '5년']];
    var c = F.chart[chartKey(it)];
    var body = c === undefined ? '<div class="msg">차트 받는 중…</div>' : c === null ? '<div class="msg">차트 자료를 받지 못했어요</div>' : chartSvg(c, it);
    return '<div class="fu-rng">' + R.map(function(r){ return '<button type="button" data-fu="rng" data-v="' + r[0] + '" class="' + (F.rng === r[0] ? 'on' : '') + '">' + r[1] + '</button>'; }).join('') + '</div>'
      + '<div class="fu-chart" id="fuChart">' + body + '</div>' + kpiHTML(it);
  }
  function chartSvg(s, it){
    var n = s.t.length; if (n < 2) return '<div class="msg">차트 자료가 모자라요</div>';
    var v = s.c, mn = Math.min.apply(null, v), mx = Math.max.apply(null, v), sp = (mx - mn) || mx * 0.01 || 1;
    var W2 = 1000, H2 = 200, up = v[n - 1] >= v[0], col = up ? '#8fe0a6' : '#ff9d8a';
    var pts = v.map(function(x, i){ return (i / (n - 1) * W2).toFixed(1) + ',' + (H2 - (x - mn) / sp * H2).toFixed(1); });
    var cur = (s.meta && s.meta.cur) || 'USD';
    var ax = [mx, mn + sp * 2 / 3, mn + sp / 3, mn].map(function(x){ return '<span>' + fmtPx(x, cur) + '</span>'; }).join('');
    var gmt = (s.meta && s.meta.gmt) || 0, fd = function(t){ var d = new Date((t + gmt) * 1000); return F.rng === '1d' ? (d.getUTCMonth() + 1) + '/' + d.getUTCDate() + ' ' + ('0' + d.getUTCHours()).slice(-2) + ':' + ('0' + d.getUTCMinutes()).slice(-2) : d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); };
    var chg = (v[n - 1] / v[0] - 1) * 100;
    return '<svg viewBox="0 0 ' + W2 + ' ' + H2 + '" preserveAspectRatio="none" data-n="' + n + '" aria-label="주가 그래프 ' + pct(chg) + '"><defs><linearGradient id="fuCg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + col + '" stop-opacity=".25"/><stop offset="1" stop-color="' + col + '" stop-opacity="0"/></linearGradient></defs>'
      + '<path d="M' + pts.join(' L') + ' L' + W2 + ',' + H2 + ' L0,' + H2 + ' Z" fill="url(#fuCg)"/><polyline points="' + pts.join(' ') + '" fill="none" stroke="' + col + '" stroke-width="1.8" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>'
      + '<line class="cx" x1="0" x2="0" y1="0" y2="' + H2 + '" stroke="rgba(255,255,255,.35)" stroke-width="1" vector-effect="non-scaling-stroke" style="display:none"/></svg>'
      + '<div class="ax">' + ax + '</div><div class="xa"><span>' + fd(s.t[0]) + '</span><span>' + (F.rng !== '1d' ? '기간 ' + pct(chg) : '') + '</span><span>' + fd(s.t[n - 1]) + '</span></div><div class="tip" hidden></div>';
  }
  function bindChart(it){
    var box = document.getElementById('fuChart'); if (!box) return;
    var svg = box.querySelector('svg'), tip = box.querySelector('.tip'), s = F.chart[chartKey(it)];
    if (!svg || !tip || !s) return;
    var cx = svg.querySelector('.cx'), cur = (s.meta && s.meta.cur) || 'USD', gmt = (s.meta && s.meta.gmt) || 0;
    var move = function(e){
      var r = svg.getBoundingClientRect(), x = Math.max(0, Math.min(1, ((e.touches ? e.touches[0].clientX : e.clientX) - r.left) / r.width));
      var i = Math.round(x * (s.t.length - 1)), d = new Date((s.t[i] + gmt) * 1000);
      cx.setAttribute('x1', (i / (s.t.length - 1) * 1000).toFixed(1)); cx.setAttribute('x2', cx.getAttribute('x1')); cx.style.display = '';
      tip.hidden = false; tip.style.left = (r.left - box.getBoundingClientRect().left + x * r.width) + 'px';
      tip.textContent = (F.rng === '1d' ? (d.getUTCMonth() + 1) + '/' + d.getUTCDate() + ' ' + ('0' + d.getUTCHours()).slice(-2) + ':' + ('0' + d.getUTCMinutes()).slice(-2) : d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2)) + ' · ' + fmtPx(s.c[i], cur);
    };
    svg.addEventListener('pointermove', move); svg.addEventListener('pointerdown', move);
    svg.addEventListener('pointerleave', function(){ tip.hidden = true; cx.style.display = 'none'; });
  }
  function kpiHTML(it){
    var y1 = F.chart[keyOf(it) + '|1y'], q = quoteOf(it), M = D.M;
    var cur = (q && q.cur) || (it.market === 'kr' ? 'KRW' : 'USD');
    var box = function(lb, val, sub, extra){ return '<div><span>' + lb + '</span><b>' + val + '</b>' + (extra || '') + (sub ? '<em>' + sub + '</em>' : '') + '</div>'; };
    var out = [];
    var price = q && isNum(q.price) ? q.price : (y1 ? y1.c[y1.c.length - 1] : null);
    var mc = null, mcSrc = '';
    if (it.market === 'us'){
      var T = F.fin[it.sym], y = F.yq[it.sym];
      var shRow = T && T.rows && T.rows.shOut;
      if (y && isNum(y.mcap) && y.mcap > 0){ mc = y.mcap; mcSrc = 'Yahoo'; }
      else if (T && price){ var sh = latestShares(T); if (sh){ var f = y1 ? M.splitFactor(y1.spl, sh.end) : 1; mc = sh.v * f * price; mcSrc = 'SEC 주식 수 ' + dd(sh.end) + ' × 주가'; } }
      out.push(box('시가총액', money(mc), mcSrc || (T ? '' : T === null ? '재무 자료를 받지 못했어요' : '재무 자료 받는 중')));
      var ttm = T ? ttmOf(T) : null;
      out.push(box('PSR (최근 4분기)', mc && ttm && ttm.rev > 0 ? (mc / ttm.rev).toFixed(1) + '배' : '—', ttm && ttm.rev ? '매출 ' + money(ttm.rev) + (ttm.annual ? ' (연간)' : '') : ''));
      out.push(box('PER (최근 4분기)', mc && ttm && isNum(ttm.ni) ? (ttm.ni > 0 ? (mc / ttm.ni).toFixed(1) + '배' : '적자') : '—', ttm && isNum(ttm.ni) ? '순이익 ' + money(ttm.ni) + (ttm.annual ? ' (연간)' : '') : ''));
    }
    var rg = y1 ? M.range52(y1) : null;
    if (rg && price){ var pos = Math.max(0, Math.min(100, (price - rg.lo) / ((rg.hi - rg.lo) || 1) * 100)); out.push(box('52주 범위', fmtPx(rg.lo, cur) + ' ~ ' + fmtPx(rg.hi, cur), '고점보다 ' + pct((price / rg.hi - 1) * 100), '<div class="fu-rngbar"><i style="left:' + pos.toFixed(0) + '%"></i></div>')); }
    else out.push(box('52주 범위', '—', y1 === undefined ? '받는 중' : ''));
    var vo = y1 ? M.volD(y1, 252) : null;
    out.push(box('변동성 (1년)', vo != null ? (vo * 100).toFixed(0) + '%' : '—', '일간 수익률 × √252 · S&P 500 보통 15~20%'));
    if (it.market !== 'crypto'){
      var tv = y1 ? M.turnover(y1) : null;
      out.push(box('거래대금 (20일 평균)', tv ? (cur === 'KRW' ? '₩' + Math.round(tv.d20 / 1e8).toLocaleString('ko-KR') + '억' : money(tv.d20)) : '—', tv ? '1년 평균의 ' + tv.r.toFixed(1) + '배' : ''));
    }
    var ma = y1 ? M.sma(y1.c, 200) : null;
    out.push(box('200일 이동평균', ma != null ? fmtPx(ma, cur) : '—', ma != null && price ? '주가가 ' + Math.abs((price / ma - 1) * 100).toFixed(0) + '% ' + (price >= ma ? '위' : '아래') : ''));
    if (it.market === 'us'){
      var e = earnInfo(it.sym);
      out.push(box('다음 실적 발표', e ? e.date : '—', e ? (e.src === 'yahoo' ? (e.est ? '회사 일정(예상) · Yahoo' : '회사 일정 · Yahoo') : '예상 · 지난 ' + e.n + '번 간격 중앙값 ' + e.gap + '일') : (F.sub[it.sym] ? '추정할 자료가 모자라요' : '공시 목록 받는 중')));
    }
    return '<div class="fu-kpi">' + out.join('') + '</div><div class="fu-src">주가 Yahoo · 52주 · 변동성 · 이동평균은 최근 1년 일봉으로 계산 · 재무 숫자는 SEC 공시 원본</div>';
  }
  /* 시가총액용 주식 수 — 표지(dei) 최신값, 단 희석 가중평균(최근 분기)과 25% 넘게 다르면(한 종류만 적은 경우 등) 가중평균 */
  function latestShares(T){
    var last = function(id){ var r = T.rows[id]; if (!r) return null; var o = r.kind === 'inst' ? r.I : r.Q, b = null; Object.keys(o || {}).forEach(function(e){ if (o[e].v > 0 && (!b || e > b.end)) b = { v: o[e].v, end: e, id: id }; }); return b; };
    var d = last('shOut'), w = last('sh');
    if (d && w && Math.abs(d.v / w.v - 1) > 0.25 && D.S.days(w.end, d.end) < 200) return w;
    if (d && w) return d.end >= w.end ? d : w;
    return d || w;
  }
  /* 최근 4분기 합 — 분기 4개가 다 있어야(4분기 계산값 포함). 없으면 최근 연간 */
  function ttmOf(T){
    var cols = T.colsQ.slice(-4), get = function(id, mode, e){ var x = D.finGet(T, id, mode, e); return x ? x.v : null; };
    var sum = function(id){ if (cols.length < 4) return null; var s = 0; for (var i = 0; i < 4; i++){ var v = get(id, 'Q', cols[i]); if (!isNum(v)) return null; s += v; } return s; };
    var rev = sum('rev'), ni = sum('ni');
    if (rev != null && ni != null && cols.length === 4 && D.S.days(cols[0], cols[3]) < 300) return { rev: rev, ni: ni };
    var a = T.colsA[T.colsA.length - 1];
    if (!a) return null;
    return { rev: get('rev', 'A', a), ni: get('ni', 'A', a), annual: 1 };
  }
  /* 재무제표 탭 */
  function finHTML(it){
    var T = F.fin[it.sym];
    if (T === undefined) return '<div class="fu-ld">SEC 공시(XBRL) 받는 중… 큰 회사는 몇 초 걸려요</div>';
    if (!T) return '<div class="fu-note">SEC 재무 자료를 받지 못했어요. ' + esc(errText(F.err['fin:' + it.sym])) + '<br>해외 기업 ADR 은 20-F(연간)만 내서 숫자가 적을 수 있어요.</div>';
    var mode = F.finMode, cols = mode === 'A' ? T.colsA : T.colsQ;
    if (!cols.length) return '<div class="fu-note">표로 만들 만큼 숫자가 없어요(매출 · 순이익 항목을 찾지 못함).</div>';
    var revMax = 0; cols.forEach(function(e){ var r = D.finGet(T, 'rev', mode, e); if (r) revMax = Math.max(revMax, Math.abs(r.v)); });
    var big = revMax >= 1e10, div = big ? 1e9 : 1e6, unit = (T.cur === 'USD' ? '$' : T.cur + ' ') + (big ? 'B' : 'M');
    var fmtN = function(v){ if (!isNum(v)) return '—'; var x = v / div, s = Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: big ? 2 : 0, maximumFractionDigits: big ? 2 : 0 }); return (x < 0 ? MINUS : '') + s; };
    var link = function(x, txt){ if (!x || !x.accn) return txt; var c = F.cik[it.sym]; return c ? '<a href="' + D.S.accUrl(c.cik, x.accn) + '" target="_blank" rel="noopener" title="' + esc((x.form || '') + ' · 공시 ' + (x.filed || '') + (x.alt ? ' · 항목 ' + x.alt : '')) + '">' + txt + '</a>' : txt; };
    var cmpIdx = function(i){ return mode === 'A' ? i - 1 : i - 4; };
    var yoyTxt = function(cur, prev, kind){ if (!isNum(cur) || !isNum(prev)) return ''; if (kind === 'pp') return sgn((cur - prev) * 100, 1) + '%p'; if (prev <= 0 && cur > 0) return '흑자 전환'; if (prev < 0 && cur < 0) return cur > prev ? '적자 축소' : '적자 확대'; if (prev > 0 && cur <= 0) return '적자 전환'; return sgn((cur / prev - 1) * 100, 0) + '%'; };
    var rowV = function(id){ return cols.map(function(e){ return D.finGet(T, id, mode, e); }); };
    var line = function(nm, vals, fmt, kind, noYoy){
      return '<tr><td>' + nm + '</td>' + vals.map(function(x, i){
        var v = x ? x.v : null, j = cmpIdx(i), pv = j >= 0 && vals[j] ? vals[j].v : null;
        var y = noYoy ? '' : yoyTxt(v, pv, kind), cls = y ? (/^\+|흑자|축소/.test(y) ? 'up' : /^−|적자/.test(y) ? 'dn' : '') : '';
        return '<td class="' + (isNum(v) && v < 0 ? 'ng' : '') + '">' + link(x, fmt(v)) + (x && x.derived ? '<sup>˚</sup>' : '') + '<small class="' + cls + '">' + (y || '&nbsp;') + '</small></td>';
      }).join('') + '</tr>';
    };
    var ratio = function(a, b){ return a.map(function(x, i){ return x && b[i] && b[i].v ? { v: x.v / b[i].v, accn: x.accn, form: x.form, filed: x.filed } : null; }); };
    var rev = rowV('rev'), gp = rowV('gp'), oi = rowV('oi'), ni = rowV('ni'), eps = rowV('eps'), ocf = rowV('ocf'), cx = rowV('capex'), cash = rowV('cash'), ltd = rowV('ltd'), sh = rowV('sh');
    var fcf = ocf.map(function(x, i){ return x && cx[i] ? { v: x.v - cx[i].v, accn: x.accn, form: x.form, filed: x.filed, derived: x.derived || cx[i].derived } : null; });
    var pctF = function(v){ return isNum(v) ? (v * 100).toFixed(1) + '%' : '—'; };
    var epsF = function(v){ return isNum(v) ? (v < 0 ? MINUS : '') + (T.cur === 'USD' ? '$' : '') + Math.abs(v).toFixed(2) : '—'; };
    var shF = function(v){ return isNum(v) ? (v / 1e6).toLocaleString('en-US', { maximumFractionDigits: 1 }) : '—'; };
    var head = cols.map(function(e){ return '<th>' + (mode === 'A' ? D.fyLabel(e) : "’" + e.slice(2, 4) + '.' + e.slice(5, 7)) + '<small>' + e.slice(0, 7) + ' 끝</small></th>'; }).join('');
    var lastFiled = '';
    ['rev', 'ni'].forEach(function(id){ var r = T.rows[id]; if (!r) return; ['A', 'Q'].forEach(function(mm){ var o = r[mm]; Object.keys(o || {}).forEach(function(e){ if (String(o[e].filed) > lastFiled) lastFiled = String(o[e].filed); }); }); });
    return '<div class="fu-seg"><button type="button" data-fu="finm" data-v="A" class="' + (mode === 'A' ? 'on' : '') + '">연간</button><button type="button" data-fu="finm" data-v="Q" class="' + (mode === 'Q' ? 'on' : '') + '">분기</button></div>'
      + '<span style="margin-left:10px;font-size:11.5px;color:rgba(240,237,230,.45)">단위 ' + esc(unit) + ' · 작은 글씨는 ' + (mode === 'A' ? '전년' : '전년 동기') + ' 대비' + (T.ifrs ? ' · IFRS(해외 기업)' : '') + '</span>'
      + '<div class="fu-finw"><table class="fu-fin"><thead><tr><th>항목</th>' + head + '</tr></thead><tbody>'
      + '<tr class="grp"><td colspan="' + (cols.length + 1) + '">손익</td></tr>'
      + line('매출', rev, fmtN) + line('매출총이익률', ratio(gp, rev), pctF, 'pp') + line('영업이익', oi, fmtN) + line('영업이익률', ratio(oi, rev), pctF, 'pp') + line('순이익', ni, fmtN) + line('EPS (희석)', eps, epsF)
      + '<tr class="grp"><td colspan="' + (cols.length + 1) + '">현금흐름</td></tr>'
      + line('영업현금흐름', ocf, fmtN) + line('잉여현금흐름 (FCF)', fcf, fmtN)
      + '<tr class="grp"><td colspan="' + (cols.length + 1) + '">재무상태 · 주식</td></tr>'
      + line('현금성 자산', cash, fmtN, '', true) + line('장기 차입금', ltd, fmtN, '', true) + line('희석 주식 수 (백만 주)', sh, shF)
      + '</tbody></table></div>'
      + '<div class="fu-src">출처: SEC 정기 보고서(10-K · 10-Q)의 XBRL 원본 숫자 — 위임장(DEF 14A) · 8-K 숫자는 쓰지 않아요 · 같은 기간을 정정해 다시 낸 숫자가 있으면 가장 나중 것 · 마지막 공시 ' + esc(lastFiled || '—') + ' · 숫자를 누르면 그 공시 원문<br>˚ 표시 = 10-Q 가 누적(3 · 6 · 9개월)으로만 적어 빼기로 만든 분기 값 · EPS · 주식 수는 빼기로 만들지 않아 4분기가 비어요 · 장기 차입금은 회사가 적은 항목 그대로(유동 부분 포함 여부가 회사마다 달라요)</div>';
  }
  function errText(e){ if (!e) return ''; if (e === 'sec_forbidden') return 'SEC 가 요청을 막았어요 — Worker 의 SEC_UA 를 확인해 주세요.'; if (e === 'not_found' || e === 'http_404') return 'SEC 에 이 회사의 XBRL 숫자가 없어요.'; if (e === 'timeout') return '시간이 너무 걸렸어요 — 다시 열어 보세요.'; return '(' + e + ')'; }
  /* 실적 발표 탭 */
  function ernHTML(it){
    var T = F.fin[it.sym], sb = F.sub[it.sym], c = F.cik[it.sym];
    if (T === undefined || sb === undefined) return '<div class="fu-ld">SEC 공시 받는 중…</div>';
    var h = '';
    if (T && T.colsQ.length){
      var cols = T.colsQ, n = cols.length, e0 = cols[n - 1], ePrev = cols[n - 2], eYoy = cols[n - 5];
      var g = function(id, e){ var x = e ? D.finGet(T, id, 'Q', e) : null; return x ? x.v : null; };
      var rev = g('rev', e0), revY = g('rev', eYoy), revP = g('rev', ePrev);
      var opm = isNum(g('oi', e0)) && rev ? g('oi', e0) / rev : null, opmY = isNum(g('oi', eYoy)) && revY ? g('oi', eYoy) / revY : null;
      var eps = g('eps', e0), epsY = g('eps', eYoy);
      var fcf = isNum(g('ocf', e0)) && isNum(g('capex', e0)) ? g('ocf', e0) - g('capex', e0) : null, fcfY = isNum(g('ocf', eYoy)) && isNum(g('capex', eYoy)) ? g('ocf', eYoy) - g('capex', eYoy) : null;
      var better = isNum(rev) && isNum(revY) ? rev > revY : null;
      var earn8k = sb ? sb.fl.filter(function(f){ return f.earn; })[0] : null;
      var q10 = sb ? sb.fl.filter(function(f){ return /^(10-Q|10-K|20-F)$/.test(f.form); })[0] : null;
      var nm = (sb && sb.s && sb.s.name) || it.sym;
      var prompt = encodeURIComponent(nm + '(' + it.sym + ')의 가장 최근 분기 실적 발표(' + e0 + ' 끝난 분기)를 요약해줘 — 매출 · 영업이익률 · EPS · 가이던스 · 경영진 코멘트 · 리스크를 전년 동기와 비교해서');
      h += '<div class="fu-er"><div class="eh"><b>' + esc(e0) + ' 끝난 분기 실적</b><span>' + (earn8k ? esc(earn8k.date) + ' 발표 · 8-K' : '10-Q 기준') + '</span>' + (better != null ? '<em class="' + (better ? '' : 'dn') + '">매출 전년 동기보다 ' + (better ? '늘어남' : '줄어듦') + '</em>' : '') + '</div>'
        + '<div class="kp"><div><span>매출</span><b>' + money(rev, T.cur) + '</b><em>' + (isNum(revY) && revY > 0 && isNum(rev) ? pct((rev / revY - 1) * 100, 0) + ' 전년 동기' : '') + (isNum(revP) && revP > 0 && isNum(rev) ? ' · 직전 분기 ' + pct((rev / revP - 1) * 100, 0) : '') + '</em></div>'
        + '<div><span>영업이익률</span><b>' + (isNum(opm) ? (opm * 100).toFixed(1) + '%' : '—') + '</b><em>' + (isNum(opmY) && isNum(opm) ? '전년 동기 ' + (opmY * 100).toFixed(1) + '% → ' + sgn((opm - opmY) * 100, 1) + '%p' : '') + '</em></div>'
        + '<div><span>EPS (희석)</span><b>' + (isNum(eps) ? (eps < 0 ? MINUS : '') + '$' + Math.abs(eps).toFixed(2) : '—') + '</b><em>' + (isNum(epsY) ? '전년 동기 ' + (epsY < 0 ? MINUS : '') + '$' + Math.abs(epsY).toFixed(2) : '') + '</em></div>'
        + '<div><span>잉여현금흐름</span><b>' + money(fcf, T.cur) + '</b><em>' + (isNum(fcfY) ? '전년 동기 ' + money(fcfY, T.cur) : '') + '</em></div></div>'
        + '<div class="lk">' + (earn8k && c ? '<a href="' + esc(earn8k.url) + '" target="_blank" rel="noopener">실적 보도자료 원문 (8-K) ↗</a>' : '') + (q10 ? '<a href="' + esc(q10.doc || q10.url) + '" target="_blank" rel="noopener">' + esc(q10.form) + ' 보고서 ↗</a>' : '')
        + (sb && sb.s && (sb.s.investorWebsite || sb.s.website) ? '<a href="' + esc(/^https?:/.test(sb.s.investorWebsite || sb.s.website) ? (sb.s.investorWebsite || sb.s.website) : 'https://' + (sb.s.investorWebsite || sb.s.website)) + '" target="_blank" rel="noopener">IR 페이지 ↗</a>' : '')
        + '<a class="ai" href="https://claude.ai/new?q=' + prompt + '" target="_blank" rel="noopener">AI에게 요약 부탁: Claude ↗</a><a class="ai" href="https://chatgpt.com/?q=' + prompt + '" target="_blank" rel="noopener">ChatGPT ↗</a><a class="ai" href="https://gemini.google.com/app?q=' + prompt + '" target="_blank" rel="noopener">Gemini ↗</a></div></div>';
      var e = earnInfo(it.sym);
      if (e) h += '<div class="fu-next">다음 실적 발표 — ' + esc(e.date) + (e.src === 'yahoo' ? (e.est ? ' 예상 (Yahoo 회사 일정)' : ' (Yahoo 회사 일정)') : ' 예상 (지난 ' + e.n + '번의 발표 간격 중앙값 ' + e.gap + '일로 추정 · 회사가 날짜를 알리면 그 날짜로 바뀌어요)') + '</div>';
      /* 최근 8분기 매출 막대 */
      var q8 = cols.slice(-8), vals = q8.map(function(e2){ return g('rev', e2); }), mx = Math.max.apply(null, vals.filter(isNum).concat([1]));
      h += '<div class="fu-q"><div class="qh">최근 ' + q8.length + '분기 매출 (' + (T.cur === 'USD' ? '$' : T.cur + ' ') + 'M) · 아래는 전년 동기 대비</div><div class="fu-qb" style="grid-template-columns:repeat(' + q8.length + ',minmax(0,1fr))">'
        + q8.map(function(e2, i){ var v = vals[i]; return '<div class="c"><b>' + (isNum(v) ? Math.round(v / 1e6).toLocaleString('en-US') : '—') + '</b><i class="' + (i === q8.length - 1 ? 'last' : '') + '" style="height:' + (isNum(v) && v > 0 ? Math.max(3, v / mx * 92) : 2).toFixed(0) + 'px"></i></div>'; }).join('')
        + '</div><div class="fu-ql" style="grid-template-columns:repeat(' + q8.length + ',minmax(0,1fr))">' + q8.map(function(e2, i){ var j = cols.indexOf(e2) - 4, v = vals[i], pv = j >= 0 ? g('rev', cols[j]) : null, y = isNum(v) && isNum(pv) && pv > 0 ? (v / pv - 1) * 100 : null; return '<span>’' + e2.slice(2, 4) + '.' + e2.slice(5, 7) + '<em class="' + (y > 0 ? 'up' : y < 0 ? 'dn' : '') + '">' + (y != null ? pct(y, 0) : '&nbsp;') + '</em></span>'; }).join('') + '</div></div>';
    } else h += '<div class="fu-note">분기 실적 숫자를 찾지 못했어요. ' + (T && T.ifrs ? '해외 기업은 분기 XBRL 을 내지 않아요 — 공시 탭의 6-K 를 보세요.' : esc(errText(F.err['fin:' + it.sym]))) + '</div>';
    if (sb) h += '<div class="fu-flg">' + sb.fl.slice(0, 3).map(filingRow).join('') + '</div>';
    return h;
  }
  function filingRow(f){
    var d = daysTo(f.date), fresh = d != null && d >= -7;
    return '<a href="' + esc(f.doc || f.url) + '" target="_blank" rel="noopener" class="' + (f.dilution || f.insider ? 'w' : f.earn ? 'e' : '') + '"><b>' + esc(f.form) + '</b><em>' + esc(dd(f.date)) + '</em><span title="' + esc(f.desc) + '">' + esc(f.desc) + (f.dilution ? ' — 희석 주의' : '') + '</span>' + (fresh ? '<i>새로</i>' : '<em></em>') + '</a>';
  }
  /* 공시 탭 */
  function filingHTML(it){
    var sb = F.sub[it.sym];
    if (sb === undefined) return '<div class="fu-ld">SEC 공시 목록 받는 중…</div>';
    if (!sb) return '<div class="fu-note">공시 목록을 받지 못했어요. ' + esc(errText(F.err['sub:' + it.sym])) + '</div>';
    var FL = [['all', '전체'], ['main', '실적 · 정기'], ['ins', '내부자'], ['dil', '증자 · 희석'], ['etc', '기타']];
    var pick = sb.fl.filter(function(f){
      if (F.fl === 'main') return f.earn || /^(10-K|10-Q|20-F|40-F|6-K|10-K\/A|10-Q\/A)$/.test(f.form);
      if (F.fl === 'ins') return f.insider;
      if (F.fl === 'dil') return f.dilution;
      if (F.fl === 'etc') return !f.earn && !f.insider && !f.dilution && !/^(10-K|10-Q|20-F|40-F|6-K)/.test(f.form);
      return true;
    }).slice(0, 60);
    return '<div class="fu-tog">' + FL.map(function(x){ return '<button type="button" data-fu="fl" data-v="' + x[0] + '" class="' + (F.fl === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>'
      + '<div class="fu-flg" style="margin-top:0">' + (pick.map(filingRow).join('') || '<div class="fu-ld">해당 공시가 없어요</div>') + '</div>'
      + '<div class="fu-src">SEC EDGAR 제출 목록(거의 실시간 · 30분마다 다시 받음) · 내부자 거래(Form 4)는 원문에서 수량 · 가격을 보세요 · S-1 · S-3 · 424B 는 새 주식 발행(희석) 가능성이 있는 신고예요</div>';
  }
  /* 뉴스 탭 */
  function newsQuery(it){
    var q = quoteOf(it), m = meta(keyOf(it)), sb = F.sub[it.sym];
    var nm = (q && q.name) || m.nm || (sb && sb.s && sb.s.name) || '';
    nm = String(nm).replace(/,?\s+(Inc\.?|Corp\.?|Corporation|Holdings?|Ltd\.?|plc|PLC|N\.V\.|S\.A\.|Co\.?|Company|Class [A-C])\b.*$/i, '').trim();
    if (it.market === 'kr') return nm || it.sym;
    if (it.market === 'crypto') return (nm || it.sym.toUpperCase()) + (F.newsHl === 'ko' ? ' 코인' : ' crypto');
    var ko = koName(it.sym);
    if (F.newsHl === 'ko') return (ko || nm || it.sym) + ' 주가';
    return (nm ? '"' + nm + '" OR ' : '') + it.sym + ' stock';
  }
  function koName(sym){ var m = window.__koTickerMap; if (!m) return ''; var best = ''; Object.keys(m).forEach(function(k){ if (m[k] === sym && (!best || k.length > best.length)) best = k; }); return best; }
  function newsHTML(it){
    var key = F.newsHl + ':' + newsQuery(it), items = F.news[key];
    var tog = '<div class="fu-tog"><button type="button" data-fu="hl" data-v="ko" class="' + (F.newsHl === 'ko' ? 'on' : '') + '">한국어</button><button type="button" data-fu="hl" data-v="en" class="' + (F.newsHl === 'en' ? 'on' : '') + '">English</button></div>';
    if (items === undefined) return tog + '<div class="fu-ld">뉴스 받는 중…</div>';
    if (!items || !items.length){
      if (!hasWorker()) return tog + '<div class="fu-note"><b>아직 뉴스를 받아 올 수 없어요.</b> 먼저 MACRO › 연결 설정을 마쳐 주세요.</div>';
      return tog + '<div class="fu-note fu-nofeed" role="status"><b>뉴스를 받지 못했어요.</b> '
        + (F.newsRe[key] ? '방금 다시 받아 봤지만 이번에도 오지 않았어요. 조금 뒤에 한 번 더 눌러 주세요.' : '구글 뉴스가 잠깐 답하지 않았거나, 이 종목의 새 기사가 없을 때 이렇게 나와요.')
        + '<div class="fu-re"><button type="button" data-fu="renews">다시 받기</button><span>찾은 말: ' + esc(newsQuery(it)) + '</span></div></div>';
    }
    return tog + '<div class="fu-news">' + items.slice(0, 15).map(function(n){ return '<a href="' + esc(n.link) + '" target="_blank" rel="noopener">' + esc(n.title) + '<small>' + esc(n.src || '') + (n.pub ? ' · ' + esc(agoTxt(n.pub)) : '') + '</small></a>'; }).join('') + '</div>'
      + '<div class="fu-src">구글 뉴스 검색 결과(검색어: ' + esc(newsQuery(it)) + ') · 제목을 누르면 기사 원문 · 기사 내용은 이 사이트가 확인하지 않아요</div>';
  }
  function hasWorker(){ try { return !!(localStorage.getItem('nn_worker_url') || '').trim(); } catch(e){ return false; } }
  /* [다시 받기] — 지금 말(한국어 · English)의 '못 받음' 표시만 지운다. 그다음 그리기 · 받기는 부른 쪽이 늘 하던 대로 */
  function newsAgain(it){ var key = F.newsHl + ':' + newsQuery(it); F.newsRe[key] = 1; delete F.news[key]; }
  /* 메모 · 논거 탭 */
  function memoHTML(it){
    var k = keyOf(it), memo = (ls(MEMO, {}) || {})[k] || '';
    var th = it.market !== 'crypto' ? theses(String(it.sym).toUpperCase()) : [];
    var STN = (window.__nnConv && window.__nnConv.STATUS) || null;
    var stName = function(s){ if (!STN) return s; var x = Array.isArray(STN) ? STN.filter(function(z){ return z && (z.id === s || z.k === s); })[0] : STN[s]; return (x && (x.lb || x.label || x.name || x.ko)) || s; };
    return '<div class="fu-memo"><textarea id="fuMemo" placeholder="왜 관심이 갔는지 · 확인할 것 · 실적 발표 때 볼 숫자 — 자동 저장 (MACRO 관심종목 메모와 같은 칸)">' + esc(memo) + '</textarea><div class="ms" id="fuMemoSt">' + (memo ? '저장됨' : '') + '</div></div>'
      + (it.market !== 'crypto' ? '<div class="fu-th"><div class="hh">이 종목의 투자 논거 ' + th.length + '<button type="button" data-fu="thesis">＋ 논거 쓰기</button></div>'
        + (th.length ? th.map(function(x){ return '<div class="it"><span>' + esc(x.title || x.asset) + '</span><span style="color:rgba(240,237,230,.45);font-size:11.5px">' + esc(stName(x.status)) + ' · ' + esc(String(x.updatedAt || '').slice(0, 10)) + '</span><button type="button" data-fu="open-th" data-id="' + esc(x.id) + '">열기</button></div>'; }).join('') : '<div class="fu-note">아직 논거가 없어요. "나는 왜 이걸 사는가"와 깨지는 조건을 적어 두면 단계가 <b>논거</b>로 올라가요.</div>')
        + '</div>' : '');
  }

  /* 상세가 그려진 뒤 필요한 자료 받기 */
  function afterDetail(it){
    if (!it) return;
    bindChart(it);
    var memo = document.getElementById('fuMemo');
    if (memo){
      var t = 0;
      memo.addEventListener('input', function(){
        clearTimeout(t);
        var stEl = document.getElementById('fuMemoSt'); if (stEl) stEl.textContent = '입력 중…';
        t = setTimeout(function(){ var m = ls(MEMO, {}) || {}, k = keyOf(it); if (memo.value.trim()) m[k] = memo.value; else delete m[k]; lsSet(MEMO, m); if (stEl) stEl.textContent = '저장됨 · ' + new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }); }, 500);
      });
    }
    var need = needOf(it);
    if (!need.length) return;
    var selAt = F.sel, tabAt = F.tab;
    Promise.all(need).then(function(){ if (F.shown && F.sel === selAt && F.tab === tabAt) redrawDetail(); else if (F.shown) render(); });
  }
  /* 지금 칸(F.tab)에 아직 없는 자료를 받는다 — 받는 중인 약속들 */
  function needOf(it){
    var k = keyOf(it), need = [];
    var ck = chartKey(it);
    if (F.tab === 'price' && F.chart[ck] === undefined) need.push(D.chart(it, F.rng).then(function(s){ F.chart[ck] = s || null; }, function(){ F.chart[ck] = null; }));
    if (F.tab === 'price' && F.chart[k + '|1y'] === undefined && F.rng !== '1y') need.push(D.chart(it, '1y').then(function(s){ F.chart[k + '|1y'] = s || null; }, function(){ F.chart[k + '|1y'] = null; }));
    if (it.market === 'us'){
      if (F.fin[it.sym] === undefined && (F.tab === 'fin' || F.tab === 'ern' || F.tab === 'price')) need.push(finFor(it.sym).then(function(T){ if (T === undefined) F.fin[it.sym] = null; else if (!T) F.fin[it.sym] = null; }));
      if (F.sub[it.sym] === undefined && (F.tab === 'ern' || F.tab === 'filing' || F.tab === 'price' || F.tab === 'news')) need.push(subFor(it.sym).then(function(s){ if (!s) F.sub[it.sym] = null; }));
    }
    if (F.tab === 'news'){
      var nk = F.newsHl + ':' + newsQuery(it);
      if (F.news[nk] === undefined) need.push(D.news(newsQuery(it), F.newsHl).then(function(a){ F.news[nk] = a || []; }, function(){ F.news[nk] = null; }));
    }
    return need;
  }

  /* ════════ 다른 화면에 끼우기 (2026-12-27 · '내 종목' 한 장) ════════
     팔로업에 담지 않은 종목도 같은 자료(지표 · 실적 발표 · 재무제표 · 뉴스 · 공시)를 보여 준다.
     팔로업 화면의 '지금 칸'(F.tab · F.rng)은 건드리지 않는다 — 그리는 동안만 바꿨다가 되돌린다. */
  var EMB = { num: [['price', '지표'], ['ern', '실적 발표'], ['fin', '재무제표']], feed: [['news', '뉴스'], ['filing', '공시']] };
  function embed(root, it, grp){
    var T = (EMB[grp] || EMB.num).filter(function(t){ return it.market === 'us' || t[0] === 'price' || t[0] === 'news'; }), E = { tab: T[0][0] }, id = {};
    it = { market: it.market, sym: normSym(it.market, it.sym) };
    root.__fuEmb = id;
    var as = function(fn){ var t0 = F.tab, r0 = F.rng; F.tab = E.tab; F.rng = '1y'; try { return fn(); } finally { F.tab = t0; F.rng = r0; } };
    var alive = function(){ return root.__fuEmb === id && document.documentElement.contains(root); };
    var paint = function(){
      if (!alive()) return;
      root.innerHTML = (T.length > 1 ? '<div class="fu-tog" role="tablist">' + T.map(function(t){ return '<button type="button" role="tab" data-fe="' + t[0] + '" aria-selected="' + (E.tab === t[0]) + '" class="' + (E.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>' : '')
        + '<div class="fu-emb">' + as(function(){ return E.tab === 'price' ? kpiHTML(it) : tabHTML(it); }) + '</div>';
    };
    var load = function(){
      var need = as(function(){ return needOf(it); }), at = E.tab;
      if (!quoteOf(it)) need.push(D.quotes([it]).then(function(j){ var m = it.market; F.q[m] = F.q[m] || {}; if (j && j[m] && j[m][it.sym]) F.q[m][it.sym] = j[m][it.sym]; }, function(){}));
      if (need.length) Promise.all(need).then(function(){ if (E.tab === at) paint(); }, function(){ if (E.tab === at) paint(); });
    };
    root.onclick = function(e){
      var b = e.target.closest ? e.target.closest('[data-fe],[data-fu]') : null; if (!b || !root.contains(b)) return;
      var v = b.getAttribute('data-v');
      if (b.hasAttribute('data-fe')) E.tab = b.getAttribute('data-fe');
      else { var a = b.getAttribute('data-fu'); if (a === 'finm') F.finMode = v; else if (a === 'fl') F.fl = v; else if (a === 'hl') F.newsHl = v; else if (a === 'renews') newsAgain(it); else return; }
      paint(); load();
    };
    paint(); load();
  }
  function redrawDetail(){
    var items = list(), sel = items.filter(function(it){ return keyOf(it) === F.sel; })[0], box = document.getElementById('fuDet');
    if (!sel || !box){ render(); return; }
    var y = window.scrollY;
    box.innerHTML = detailHTML(sel, heldSet());
    afterDetail(sel);
    window.scrollTo(0, y);
  }

  /* ════════ 누름 ════════ */
  function onClick(e){
    var b = e.target.closest ? e.target.closest('[data-fu]') : null;
    if (!b || !F.host || !F.host.contains(b)) return;
    var a = b.getAttribute('data-fu'), items = list(), sel = items.filter(function(it){ return keyOf(it) === F.sel; })[0];
    switch (a){
      case 'flt': F.flt = b.getAttribute('data-v'); render(); break;
      case 'sel': F.sel = b.getAttribute('data-k'); F.mob = 'det'; render(); if (window.innerWidth < 760) F.host.scrollIntoView({ block: 'start' }); break;
      case 'back': F.mob = 'list'; render(); break;
      case 'tab': F.tab = b.getAttribute('data-v'); redrawDetail(); break;
      case 'rng': F.rng = b.getAttribute('data-v'); redrawDetail(); break;
      case 'finm': F.finMode = b.getAttribute('data-v'); redrawDetail(); break;
      case 'fl': F.fl = b.getAttribute('data-v'); redrawDetail(); break;
      case 'hl': F.newsHl = b.getAttribute('data-v'); redrawDetail(); break;
      case 'renews': if (sel){ newsAgain(sel); redrawDetail(); } break;
      case 'addq': quickAdd(); break;
      case 'addm': if (window.__wlAdd) window.__wlAdd(); break;
      case 'rm': if (sel) remove(keyOf(sel)); break;
      case 'term': if (sel && window.openResearch) window.openResearch(sel.sym); break;
      case 'co': if (sel && window.__nnCompany) window.__nnCompany.open(sel.sym, meta(keyOf(sel)).nm || ''); break;
      case 'sheet': if (sel && window.__nnMine) window.__nnMine.open(sel.sym); break;      /* 2026-12-27 · 내 손익 · 논거 · 매매까지 한 장 */
      case 'thesis':   /* 그 자리에서 편집 창 — 저장하면 nn:thesis 를 듣고 아래 목록을 다시 그린다 */
        if (!sel) break;
        if (window.__nnConvEditor) window.__nnConvEditor(null, { asset: String(sel.sym).toUpperCase() });
        break;
      case 'open-th': if (window.__nnConvOpen) window.__nnConvOpen(b.getAttribute('data-id')); break;   /* → 그 종목 페이지의 논거 카드 (2026-12-01) */
    }
  }
  function onChange(e){
    var t = e.target;
    if (t.matches && t.matches('select[data-fu="stage"]')){ if (F.sel) setStage(F.sel, t.value); }
  }
  function onKey(e){ if (e.key === 'Enter' && e.target && e.target.id === 'fuAddIn'){ e.preventDefault(); quickAdd(); } }

  /* ════════ 보이기 · 숨기기 · 실시간 ════════ */
  function tick(){
    if (!F.shown || document.hidden) return;
    var s = sigNow();
    if (s !== F.sig){ F.sig = s; render(); }
    loadQuotes().then(function(){ if (!F.shown) return; var box = document.getElementById('fuDet'); var scrollY = window.scrollY; var a = document.activeElement; if (a && (a.id === 'fuMemo' || a.id === 'fuAddIn' || a.tagName === 'SELECT')) return; render(); window.scrollTo(0, scrollY); });
  }
  function show(host){
    if (!host) return;
    F.host = host; F.shown = true;
    if (!host.__fuBound){ host.addEventListener('click', onClick); host.addEventListener('change', onChange); host.addEventListener('keydown', onKey); host.__fuBound = true; }
    migrate();
    F.sig = sigNow();
    render();
    loadQuotes(true).then(function(){ if (F.shown) render(); });
    background();
    clearInterval(F.timer); F.timer = setInterval(tick, 60e3);
  }
  function hide(){ F.shown = false; F.keys = null; clearInterval(F.timer); F.timer = 0; }
  document.addEventListener('visibilitychange', function(){ if (!document.hidden && F.shown){ F.qAt = 0; tick(); } });
  window.addEventListener('storage', function(e){ if (e.key === WL || e.key === MK){ updateCount(); if (F.shown) render(); } });
  window.addEventListener('nn:sync', function(){ setTimeout(function(){ migrate(); updateCount(); if (F.shown){ var s = sigNow(); if (s !== F.sig){ F.sig = s; render(); } } }, 300); });
  /* 논거를 세우거나 고치면(편집 창은 이 자리에서 열린다) '메모 · 논거' 칸의 목록을 바로 다시 (2026-12-01) */
  window.addEventListener('nn:thesis', function(){ try { if (F.shown && F.tab === 'memo') redrawDetail(); } catch(e) {} });

  window.__rxFollow = {
    list: list, has: has, add: add, remove: remove, stageOf: stageOf, setStage: setStage,
    count: function(){ return list().length; },
    select: function(k){ F.sel = k; F.mob = 'det'; F.tab = 'price'; if (F.shown) render(); },
    show: show, hide: hide, migrate: migrate, embed: embed, _F: F,
    /* 홈의 '내 종목 소식'이 쓰는 것 (2026-12-27 · nn-morning.js) — 여기서 받아 둔 것을 함께 쓴다 */
    peek: { sub: subFor, earn: earnInfo, filings: newFilings, earnLoad: function(us){ return D.yq(us).then(function(d){ if (d) Object.keys(d).forEach(function(k){ F.yq[k] = d[k]; }); return !!d; }); },
      query: function(it, nm){ var ko = it.market === 'us' ? koName(it.sym) : ''; return it.market === 'kr' ? (nm || it.sym) : it.market === 'crypto' ? (nm || it.sym.toUpperCase()) + ' 코인' : (ko || nm || it.sym) + ' 주가'; }, ko: koName, daysTo: daysTo, ago: agoTxt }
  };
  function boot(){ migrate(); updateCount(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(boot, 50); });
  else setTimeout(boot, 50);
})();
