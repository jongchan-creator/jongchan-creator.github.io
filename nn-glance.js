/* ══════════════════════════════════════════════════════════════════════
   NEWNORMAL — 홈 QUICK GLANCE · 지금 시장 한눈에 (nn-glance.js · 2026-12-01)

   무엇을
     투자 일기 MARKET SNAPSHOT 과 같은 8개 지표를 홈에서 바로 본다.
       나스닥 · S&P 500 · 코스피 · 미 10년물 · 원/달러 · WTI 유가 · 금 · 비트코인
     칸마다 — 이름 · 지금 값 · 전일 대비 · 최근 30거래일 흐름(작은 선, 끝 점 = 오늘 방향 색)
     칸을 누르면 그 지표의 TradingView 차트가 새 탭으로 열린다.
     10년물은 % 대신 bp(0.01%p)로 움직임을 적는다 — '+0.42%' 를 금리가 0.42%p 올랐다고 읽는 오해를 막는다.

   어디서 받나 — 일기와 같은 받기 함수 window.__nnDailyMarket.fetch({spark:true})
     → 두 곳의 숫자가 늘 같은 출처 · 같은 값이다.
     spark:true 는 Worker /quote 가 원래 주던 30일 종가(spark)를 버리지 않고 같이 받는 것뿐이라 추가 호출이 없다
     (코스피 흐름만 ^KS11 한 종목을 더 묻는다 · 코스피 값 자체는 일기처럼 /kr 네이버).
     Worker 가 없으면 일기와 같은 대체 경로(코인게코 · 환율 API · FMP)로 채울 수 있는 칸만 채우고,
     나머지는 '—' 와 함께 MACRO 탭에서 연결하라는 한 줄을 보여 준다.

   언제 받나
     · 처음엔 이 기기에 남겨 둔 마지막 값(nn_qg_cache_v1)을 바로 그린다 — 몇 시 기준인지 함께 적는다.
     · 1분 넘게 지난 값이면 홈을 열 때 새로 받는다.
     · 보드가 화면에 보이는 동안 5분마다 새로. 다른 탭에 있거나 창이 가려져 있으면 받지 않는다.
     · 머리 줄의 ↻ 로 언제든 다시.
     nn_qg_cache_v1 은 이 기기 전용 임시 값이다 — 클라우드 동기화 목록(index.html SYNC 'misc')에 넣지 않는다.
     이번에 못 받은 칸은 직전 값을 남기되 흐리게, 마우스를 올리면 그 값의 시각을 보여 준다.

   예전 링크 버튼(nn_macrowatch_v1 · nn-core.js 'QUICK GLANCE — 자주 보는 지표 바로가기' 블록)은 그대로 산다.
     · 보기 모드 — 보드 아래 '바로 가기' 한 줄의 작은 칩.
                   보드와 같은 지표로 가는 링크(기본값의 10년물 · WTI · 비트코인)는 겹치므로 숨긴다 → has(url)
     · ✎ 편집 — 예전처럼 칸 모양으로 펼쳐져 추가 · 삭제 · 끌어서 순서 변경. 보드 8칸은 고정이다.
   ══════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if(window.__nnGlance) return;

  var CACHE = 'nn_qg_cache_v1',
      STALE = 60 * 1000,          /* 홈을 열 때 이보다 오래된 값이면 새로 받는다 */
      EVERY = 5 * 60 * 1000,      /* 보이는 동안 새로 받는 간격 */
      OLD   = 30 * 60 * 1000;     /* 이번에 못 받아 남겨 둔 값 — 이만큼 지나면 흐리게 */

  /* 일기 ITEMS 와 같은 키 · 같은 순서. 홈은 더 간단하게(소수 자릿수를 줄이고 영문 부제는 뺀다) */
  var ITEMS = [
    {k:'ixic', lb:'나스닥',    full:'나스닥 종합지수',      dec:2,           tv:'NASDAQ-IXIC'},
    {k:'spx',  lb:'S&P 500',  full:'S&P 500 지수',        dec:2,           tv:'SP-SPX'},
    {k:'kospi',lb:'코스피',    full:'코스피 지수',          dec:2,           tv:'KRX-KOSPI'},
    {k:'tnx',  lb:'미 10년물', full:'미국 10년물 국채 금리', dec:2, suf:'%',  tv:'TVC-US10Y', bp:true},
    {k:'krw',  lb:'원/달러',   full:'원/달러 환율',         dec:1, suf:'원', tv:'FX_IDC-USDKRW'},
    {k:'wti',  lb:'WTI 유가',  full:'WTI 원유 선물',        dec:2, pre:'$',  tv:'TVC-USOIL'},
    {k:'gold', lb:'금',        full:'금 선물 (1온스)',      dec:1, pre:'$',  tv:'TVC-GOLD'},
    {k:'btc',  lb:'비트코인',  full:'비트코인 (달러)',      dec:0, pre:'$',  tv:'BTCUSD'}
  ];
  /* 같은 지표로 가는 TradingView 주소들 — 예전 바로 가기와 겹치는지 볼 때만 쓴다 */
  var ALIAS = {
    ixic:['NASDAQ-IXIC','IXIC'], spx:['SP-SPX','TVC-SPX','SPX'], kospi:['KRX-KOSPI','TVC-KOSPI','KOSPI'],
    tnx:['TVC-US10Y','US10Y'], krw:['FX_IDC-USDKRW','FX-USDKRW','USDKRW'],
    wti:['TVC-USOIL','USOIL','NYMEX-CL1!'], gold:['TVC-GOLD','COMEX-GC1!','OANDA-XAUUSD','XAUUSD','GOLD'],
    btc:['BTCUSD','BITSTAMP-BTCUSD','COINBASE-BTCUSD','CRYPTO-BTCUSD','INDEX-BTCUSD','BINANCE-BTCUSDT']
  };
  function tvUrl(x){ return 'https://www.tradingview.com/symbols/' + x.tv + '/'; }

  var MINUS = '−';
  function $(id){ return document.getElementById(id); }
  function esc(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function pad(n){ return (n < 10 ? '0' : '') + n; }
  function num(v){ v = (typeof v === 'string') ? parseFloat(v) : v; return (v == null || isNaN(v)) ? null : Number(v); }

  /* ── 겹치는 바로 가기 판별 ── */
  var BOARD = {};
  ITEMS.forEach(function(x){ (ALIAS[x.k] || [x.tv]).forEach(function(a){ BOARD['tradingview.com/symbols/' + a.toLowerCase()] = x.k; }); });
  function norm(u){
    u = String(u || '').trim().toLowerCase();
    u = u.replace(/^https?:\/\//, '').replace(/[?#].*$/, '').replace(/\/+$/, '');
    u = u.replace(/^(?:www\.|[a-z]{2}\.)?tradingview\.com/, 'tradingview.com');
    return u.replace(/^www\./, '');
  }
  function has(u){ return !!BOARD[norm(u)]; }

  /* ── 이 기기에 남겨 둔 마지막 값 ── */
  function load(){
    try{ var o = JSON.parse(localStorage.getItem(CACHE) || 'null'); if(o && o.at && o.items && typeof o.items === 'object') return o; }catch(e){}
    return null;
  }
  function save(o){ try{ localStorage.setItem(CACHE, JSON.stringify(o)); }catch(e){} }

  /* 시세 임시 값은 기록이 아니다 — 백업에서 되돌릴 때 옛 시세로 덮지 않게 '기기에만 두는 칸'에 올린다 */
  try{ if(window.__nnLocalOnlyKeys) window.__nnLocalOnlyKeys[CACHE] = 1; }catch(e){}

  var st = { data: load(), busy: false, fail: false, seen: false, wait: false, tried: 0 };

  /* ── 숫자 ── */
  function fmtV(x, v){
    if(!v || v.p == null) return '<span class="qg-na">—</span>';
    var s = v.p.toLocaleString('en-US', {minimumFractionDigits: x.dec, maximumFractionDigits: x.dec});
    return (x.pre ? '<small class="qg-pre">' + x.pre + '</small>' : '') + s + (x.suf ? '<small class="qg-suf">' + x.suf + '</small>' : '');
  }
  function plainV(x, v){
    if(!v || v.p == null) return '';
    return (x.pre || '') + v.p.toLocaleString('en-US', {minimumFractionDigits: x.dec, maximumFractionDigits: x.dec}) + (x.suf || '');
  }
  /* 전일 대비 — 반올림한 값으로 부호와 색을 정한다(−0.00% 같은 표시를 막는다) */
  function fmtC(x, v){
    if(!v || v.p == null || v.c == null || isNaN(v.c)) return {t: '', cls: 'qg-flat'};
    var r, t;
    if(x.bp){
      var prev = v.p / (1 + v.c / 100);
      r = Math.round((v.p - prev) * 100 * 10) / 10;               /* 1bp = 0.01%p */
      t = Math.abs(r).toFixed(1) + 'bp';
    } else {
      r = Math.round(v.c * 100) / 100;
      t = Math.abs(r).toFixed(2) + '%';
    }
    return {t: (r > 0 ? '+' : (r < 0 ? MINUS : '')) + t, cls: r > 0 ? 'qg-up' : (r < 0 ? 'qg-dn' : 'qg-flat')};
  }
  function hhmm(ms){
    var d = new Date(ms), now = new Date();
    var same = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
    return (same ? '' : pad(d.getMonth() + 1) + '.' + pad(d.getDate()) + ' ') + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  /* ── 30거래일 흐름 — 축 없는 가는 선 + 옅은 면 + 끝 점 ── */
  function spark(k, a){
    if(!Array.isArray(a) || a.length < 3) return '<span class="qg-sp qg-sp-none" aria-hidden="true"></span>';
    var W = 100, H = 32, P = 3, lo = Math.min.apply(null, a), hi = Math.max.apply(null, a), rg = (hi - lo) || 1;
    var pts = a.map(function(v, i){
      return [i / (a.length - 1) * W, P + (1 - (v - lo) / rg) * (H - P * 2)];
    });
    var line = pts.map(function(p){ return p[0].toFixed(2) + ',' + p[1].toFixed(2); }).join(' ');
    var last = pts[pts.length - 1], gid = 'qgFade-' + k;
    return '<span class="qg-sp" aria-hidden="true">'
      + '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" focusable="false">'
      +   '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1">'
      +     '<stop offset="0" stop-color="currentColor" stop-opacity=".16"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/>'
      +   '</linearGradient></defs>'
      +   '<path class="qg-area" fill="url(#' + gid + ')" d="M0,' + H + ' L' + line.split(' ').join(' L') + ' L' + W + ',' + H + ' Z"/>'
      +   '<polyline class="qg-line" points="' + line + '" vector-effect="non-scaling-stroke"/>'
      + '</svg>'
      + '<i class="qg-dot" style="top:' + (last[1] / H * 100).toFixed(1) + '%"></i>'
      + '</span>';
  }

  /* ── 52주 고점 대비 (2026-12-21) ──
     '고점에서 얼마나 내려와 있나'를 칸마다 한 줄로. 고점 = 최근 1년 종가 중 가장 높은 값(Worker /quote · 야후 일봉).
     10년물은 % 대신 bp(0.01%p) — 금리 4.18% 가 고점 4.80% 보다 '−62bp' 낮다. 지금 값이 고점 이상이면 '52주 신고가'.
     반올림한 값이 0 이면(−0.0%) 신고가와 헷갈리지 않게 '고점 근처'. 값 · 고점 중 하나라도 없으면 줄을 비운다. */
  function fmtH(x, v){
    if(!v || v.p == null || v.h == null || !(v.h > 0)) return null;
    var p = v.p, h = v.h;
    if(p >= h) return {t: '52주 신고가', cls: 'qg-h-top', tip: '52주 신고가 (최근 1년 종가 기준)'};
    var r, t;
    if(x.bp){ r = Math.round((p - h) * 100); t = MINUS + Math.abs(r) + 'bp'; }
    else { r = Math.round((p / h - 1) * 1000) / 10; t = MINUS + Math.abs(r).toFixed(1) + '%'; }
    var hs = (x.pre || '') + h.toLocaleString('en-US', {minimumFractionDigits: x.dec, maximumFractionDigits: x.dec}) + (x.suf || '');
    if(r === 0) return {t: '52주 고점 근처', cls: 'qg-h-near', tip: '52주 고점 ' + hs + ' 근처'};
    return {t: '52주 고점 ' + t, cls: '', tip: '52주 고점 ' + hs + ' 대비 ' + t.replace(MINUS, '-') + ' (최근 1년 종가 기준)'};
  }

  /* ── 언제 값인가 (2026-12-24) ── 장이 닫혀 있으면 '12/23 종가'. Worker v23 부터 — 모르면 빈 글 */
  function whenTxt(k){
    var M = window.__nnMk, v = st.data && st.data.items && st.data.items[k];
    if(!M || !v || !v.w) return '';
    var w = M.when(v.w); return w.txt || '';
  }

  /* ── 한 칸 ── */
  function tile(x, v, at){
    var c = fmtC(x, v), has = !!(v && v.p != null), hd = has ? fmtH(x, v) : null;
    var old = has && v.t && at && (at - v.t > OLD);
    var tip = x.full + (has ? ' · ' + plainV(x, v) + (c.t ? ' (' + c.t.replace(MINUS, '-') + ')' : '') : ' · 아직 값이 없습니다')
      + (has && x.k !== 'btc' && whenTxt(x.k) ? ' · ' + whenTxt(x.k) : '')
      + (v && v.via ? ' · ' + v.via + ' 시세로 대신 표시' : '')
      + (old ? ' · ' + hhmm(v.t) + ' 에 받은 값' : '')
      + (hd ? ' · ' + hd.tip : '')
      + (v && v.s ? ' · 작은 선 = 최근 30거래일' : '')
      + ' · 누르면 TradingView 차트';
    return '<a class="qg-t ' + c.cls + (has ? '' : ' qg-none') + (old ? ' qg-old' : '') + '" data-k="' + x.k + '"'
      + ' href="' + tvUrl(x) + '" target="_blank" rel="noopener" title="' + esc(tip) + '">'
      + '<span class="qg-l">'
      +   '<span class="qg-n">' + esc(x.lb) + (v && v.via ? '<i class="qg-via">' + esc(v.via) + '</i>' : '') + '</span>'
      +   '<span class="qg-v">' + fmtV(x, v) + '</span>'
      +   '<span class="qg-c">' + (c.t || '&nbsp;') + '</span>'
      +   (hd ? '<span class="qg-h ' + hd.cls + '">' + esc(hd.t) + '</span>' : '')
      + '</span>'
      + spark(x.k, v && v.s)
      + '</a>';
  }
  function skeleton(x){
    return '<span class="qg-t qg-sk" data-k="' + x.k + '"><span class="qg-l"><span class="qg-n">' + esc(x.lb) + '</span>'
      + '<span class="qg-v"><i class="qg-bar"></i></span><span class="qg-c"><i class="qg-bar qg-bar-s"></i></span></span>'
      + '<span class="qg-sp qg-sp-none"></span></span>';
  }

  function worker(){ try{ return (localStorage.getItem('nn_worker_url') || '').trim(); }catch(e){ return ''; } }

  /* ── 그리기 ── */
  function render(prev){
    var host = $('ddGlance'); if(!host) return;
    var d = st.data, items = (d && d.items) || {};
    var h = '<div class="qg-g">';
    ITEMS.forEach(function(x){
      h += (!d && (st.busy || st.wait)) ? skeleton(x) : tile(x, items[x.k], d && d.at);
    });
    h += '</div>';
    var miss = ITEMS.filter(function(x){ return !(items[x.k] && items[x.k].p != null); });
    if(miss.length && !worker() && !(!d && (st.busy || st.wait))){
      h += '<div class="qg-hint">' + (miss.length === ITEMS.length ? '8개 지표' : miss.map(function(x){ return esc(x.lb); }).join(' · '))
        + ' — <button type="button" class="qg-go" data-go="macro">MACRO 탭에서 Worker 를 연결</button>하면 채워집니다.</div>';
    }
    host.innerHTML = h;

    /* 값이 바뀐 칸만 잠깐 반짝 — 직전 그림이 있을 때만 */
    if(prev && prev.items){
      ITEMS.forEach(function(x){
        var a = prev.items[x.k], b = items[x.k];
        if(!a || !b || a.p == null || b.p == null || a.p === b.p) return;
        var el = host.querySelector('.qg-t[data-k="' + x.k + '"]');
        if(el) el.classList.add(b.p > a.p ? 'qg-fl-up' : 'qg-fl-dn');
      });
    }
    paintMeta();
  }

  function paintMeta(){
    var at = $('ddGlanceAt'), dot = $('ddGlanceLive'), rf = $('ddGlanceRf');
    var d = st.data, age = d ? Date.now() - d.at : Infinity;
    if(at){
      var s, W = window.__nnMk && window.__nnMk.why;
      if(st.busy) s = d ? hhmm(d.at) + ' 기준 · 받는 중…' : '시세 받는 중…';
      else if(d){
        s = hhmm(d.at) + ' 기준';
        if(st.fail) s += ' · 새로 받지 못함';
        else { var wu = whenTxt('spx'), wk = whenTxt('kospi'); if(wu && wu === wk) s += ' · ' + wu; else { if(wu) s += ' · 미국 ' + wu; if(wk) s += ' · 한국 ' + wk; } }
      }
      else s = st.fail ? '시세를 받지 못했습니다' : (worker() ? '시세 준비 중' : 'Worker 연결 전');
      at.textContent = s;
      at.title = st.fail && W ? (navigator.onLine === false ? W.off : W.net) : '';
    }
    if(dot) dot.classList.toggle('on', !!d && age < 10 * 60 * 1000 && !st.fail);
    if(rf){ rf.classList.toggle('spin', st.busy); rf.disabled = st.busy; }
  }

  /* ── 받기 ── */
  function refresh(force){
    var M = window.__nnDailyMarket;
    if(st.busy || !M || typeof M.fetch !== 'function') return;
    if(!force && st.data && Date.now() - st.data.at < STALE) return;
    st.busy = true; st.fail = false; st.tried = Date.now();
    if(!st.data) render(); else paintMeta();
    var done = false;
    var guard = setTimeout(function(){ finish(null); }, 20000);   /* 받기 함수가 끝나지 않는 경우 대비 */
    function finish(items){
      if(done) return; done = true; clearTimeout(guard);
      st.busy = false;
      var now = Date.now(), got = items && Object.keys(items).length;
      if(!got){ st.fail = true; render(); return; }
      var old = st.data, prevItems = (old && old.items) || {}, next = {};
      ITEMS.forEach(function(x){
        var n = items[x.k], o = prevItems[x.k];
        if(n && num(n.p) != null){
          next[x.k] = {p: num(n.p), c: num(n.c), t: now};
          if(n.via) next[x.k].via = n.via;
          if(n.w) next[x.k].w = n.w;                                 /* 언제 값인가 (2026-12-24) */
          if(Array.isArray(n.s) && n.s.length >= 3) next[x.k].s = n.s;
          else if(o && o.s && !n.via) next[x.k].s = o.s;           /* 흐름만 못 받았으면 직전 흐름을 쓴다 */
          if(num(n.h) != null) next[x.k].h = num(n.h);              /* 52주 고점 · 저점 — 이번에 못 받았으면 직전 값 */
          else if(o && o.h != null && !n.via) next[x.k].h = o.h;
          if(num(n.l) != null) next[x.k].l = num(n.l);
          else if(o && o.l != null && !n.via) next[x.k].l = o.l;
        } else if(o && o.p != null){
          next[x.k] = o;                                            /* 이번에 못 받은 칸 — 직전 값(받은 시각 t 유지) */
          if(!o.t) o.t = old.at;
        }
      });
      st.data = {at: now, items: next};
      save(st.data);
      render(old);
    }
    try{
      M.fetch({spark: true}).then(finish, function(){ finish(null); });
    }catch(e){ finish(null); }
  }

  /* 보드가 화면에 있고 창이 보일 때만 */
  function tick(){
    if(!st.seen || document.visibilityState === 'hidden') return;
    var now = Date.now();
    if(now - st.tried < EVERY) return;                 /* 실패했어도 5분 안에는 다시 조르지 않는다 */
    if(!st.data || now - st.data.at >= EVERY) refresh(true);
  }

  function boot(){
    var host = $('ddGlance'); if(!host) return;
    /* 다른 탭 주소(#/notes/… 등)로 바로 들어왔으면 홈 시세는 홈을 열 때 받는다 — 라우터(nn-route)는 조금 뒤에 화면을 바꾼다 */
    var deep = /^#\/(?!home)[a-z]/i.test(location.hash || '');
    st.wait = !st.data && !deep && !!window.__nnDailyMarket;
    render();

    var rf = $('ddGlanceRf');
    if(rf) rf.addEventListener('click', function(e){ e.preventDefault(); refresh(true); });
    host.addEventListener('click', function(e){
      var g = e.target && e.target.closest ? e.target.closest('.qg-go') : null;
      if(!g) return;
      e.preventDefault();
      if(typeof window.switchPage === 'function') window.switchPage(g.getAttribute('data-go'));
    });

    if('IntersectionObserver' in window){
      new IntersectionObserver(function(es){
        es.forEach(function(en){ st.seen = en.isIntersecting; });
        tick();
      }, {threshold: 0}).observe(host);
    } else st.seen = true;
    document.addEventListener('visibilitychange', tick);
    setInterval(tick, 30 * 1000);

    /* ══ 환율 한 곳(__nnFx, nn-daily.js)이 새 값을 받으면 원/달러 칸만 그 값으로 (2026-12-20) ══
       MACRO · ASSETS 에서 새로 받아도 홈이 5분 동안 옛 값을 들고 있지 않게. 흐름(s) · 52주 고점(h · l)은 그대로 둔다 */
    window.addEventListener('nn:fx', function(e){
      var u = e && e.detail && e.detail.pairs && e.detail.pairs.usdkrw;
      if(!u || !(u.p > 0) || !st.data || st.busy) return;
      var old = st.data, prevItems = old.items || {}, o = prevItems.krw, items = {};
      if(o && o.p === u.p && o.c === u.c) return;
      Object.keys(prevItems).forEach(function(k){ items[k] = prevItems[k]; });
      items.krw = {p: u.p, c: (u.c == null ? null : u.c), t: e.detail.at};
      if(u.src === 'ecb') items.krw.via = 'ECB'; else if(u.src === 'er') items.krw.via = '일 1회';
      if(o && o.s) items.krw.s = o.s;
      if(o && o.h != null) items.krw.h = o.h;                     /* 52주 고점 · 저점도 그대로 (2026-12-21) */
      if(o && o.l != null) items.krw.l = o.l;
      st.data = {at: old.at, items: items};
      save(st.data);
      render(old);
    });

    /* 홈이 열려 있으면 처음 한 번은 화면에 들어오기 전에 미리 받아 둔다(남겨 둔 값이 1분 안쪽이면 그대로) */
    setTimeout(function(){
      st.wait = false;
      var home = $('page-home');
      if(!home || home.classList.contains('active')) refresh(false);
      if(!st.busy) render();
    }, 150);

    /* 바로 가기 목록이 이 판별(has)을 쓰도록 한 번 더 그리게 한다 */
    if(window.__nnQuickLinks && typeof window.__nnQuickLinks.render === 'function'){
      try{ window.__nnQuickLinks.render(); }catch(e){}
    }
  }

  window.__nnGlance = {
    refresh: function(){ refresh(true); },
    render: function(){ render(); },
    has: has,
    items: ITEMS,
    url: function(k){ var x = ITEMS.filter(function(i){ return i.k === k; })[0]; return x ? tvUrl(x) : ''; },
    state: function(){ return st; }
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

/* ══════════ QUICK GLANCE 보드 · 바로 가기 칩 — 스타일 ══════════ */
(function(){
  'use strict';
  if(document.getElementById('nnGlanceCss')) return;
  var L = 'html.nn-bgmode-hero:not(.nn-bgscroll-dark) ';   /* 첫 화면만 + 흰 바탕(종이) 모드 */
  var C = '#ddMacroCard:not(.ddm-editing) ';                 /* 보기 모드 */
  var css = [
    /* 색 — 어두운 바탕 기본 / 종이 모드에서 잉크색으로 */
    '#ddMacroCard{--qg-ink:#f3f0e8;--qg-ink2:rgba(255,255,255,.58);--qg-ink3:rgba(255,255,255,.36);--qg-rule:rgba(255,255,255,.075);',
    '  --qg-up:#4ade80;--qg-dn:#ff5b5b;--qg-line:rgba(236,232,222,.6);--qg-hov:rgba(255,255,255,.035);--qg-acc:#e8c47e;--qg-chip:rgba(255,255,255,.03);--qg-chipb:rgba(255,255,255,.1)}',
    L + '#ddMacroCard{--qg-ink:#14120F;--qg-ink2:#575145;--qg-ink3:#948C7D;--qg-rule:rgba(20,18,15,.1);',
    '  --qg-up:#15803d;--qg-dn:#c0392b;--qg-line:rgba(20,18,15,.5);--qg-hov:rgba(138,106,36,.05);--qg-acc:#8A6A24;--qg-chip:transparent;--qg-chipb:rgba(20,18,15,.16)}',

    /* 머리 줄 — '몇 시 기준 · ↻' 는 편집 버튼 바로 왼쪽 */
    '#ddMacroCard .qg-meta{margin-left:auto;display:inline-flex;align-items:center;gap:7px;font-variant-numeric:tabular-nums;white-space:nowrap;',
    '  font-size:11px;font-weight:400;color:rgba(255,255,255,.5)}',
    '#ddMacroCard .qg-live{width:5px;height:5px;border-radius:50%;background:var(--qg-ink3);opacity:.6;flex:none;display:inline-block}',
    '#ddMacroCard .qg-live.on{background:#3ddc84;opacity:1;box-shadow:0 0 7px rgba(61,220,132,.8);animation:liveFxBlink 1.8s ease-in-out infinite}',
    L + '#ddMacroCard .qg-live.on{background:var(--lp-forest,#14453B);box-shadow:0 0 0 3px rgba(20,69,59,.14)}',
    '#ddMacroCard .qg-rf{background:none;border:0;color:inherit;font:600 13px/1 "Pretendard",sans-serif;padding:3px 5px;border-radius:6px;cursor:pointer;opacity:.8;transition:color .15s,background .15s,opacity .15s}',
    '#ddMacroCard .qg-rf:hover{opacity:1;color:var(--qg-acc);background:var(--qg-hov)}',
    '#ddMacroCard .qg-rf:disabled{cursor:default}',
    '#ddMacroCard .qg-rf.spin{animation:qgSpin .9s linear infinite}',
    '@keyframes qgSpin{to{transform:rotate(360deg)}}',

    /* 보드 — 상자 없이 실선 괘선만. 글자 시작선은 머리 줄 제목과 맞춘다(음수 여백 = 칸 안쪽 여백) */
    '#ddGlance{margin-top:2px}',
    '.qg-g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));margin:0 -14px}',
    '.qg-t{position:relative;display:flex;align-items:center;gap:12px;min-width:0;padding:13px 14px 12px;min-height:76px;box-sizing:border-box;',
    '  text-decoration:none;color:inherit;border-left:1px solid var(--qg-rule);transition:background .16s ease;outline:none}',
    '.qg-t:nth-child(4n+1){border-left:0}',
    /* 줄 사이 괘선 — 칸은 양옆으로 14px 삐져나가 있으니, 바깥 칸에서는 그만큼 들여서 제목 괘선 · 바로 가기 괘선과 길이를 맞춘다 */
    '.qg-t:nth-child(n+5)::before{content:"";position:absolute;top:0;left:0;right:0;height:1px;background:var(--qg-rule);pointer-events:none}',
    '.qg-t:nth-child(4n+1)::before{left:14px}',
    '.qg-t:nth-child(4n)::before{right:14px}',
    'a.qg-t:hover{background:var(--qg-hov)}',
    'a.qg-t:focus-visible{box-shadow:inset 0 0 0 1px var(--qg-acc)}',
    'a.qg-t::after{content:"\\2197";position:absolute;top:8px;right:10px;font:500 10px/1 "Pretendard",sans-serif;color:var(--qg-ink3);opacity:0;transition:opacity .16s}',
    'a.qg-t:hover::after{opacity:1}',
    '.qg-l{display:flex;flex-direction:column;gap:3px;min-width:0;flex:0 1 auto}',
    '.qg-n{display:flex;align-items:center;gap:6px;font:500 12px/1.2 "Pretendard",sans-serif;color:var(--qg-ink2);letter-spacing:-.005em;white-space:nowrap}',
    '.qg-via{font:600 8.5px/1 "Pretendard",sans-serif;font-style:normal;letter-spacing:.04em;color:var(--qg-ink3);border:1px solid var(--qg-rule);border-radius:4px;padding:2px 4px}',
    '.qg-v{font:600 19.5px/1.15 "Pretendard",sans-serif;color:var(--qg-ink);letter-spacing:-.02em;font-variant-numeric:tabular-nums;white-space:nowrap}',
    '.qg-v small{font-size:.6em;font-weight:500;color:var(--qg-ink2);letter-spacing:0}',
    '.qg-v .qg-pre{margin-right:1px}',
    '.qg-v .qg-suf{margin-left:2px}',
    '.qg-na{color:var(--qg-ink3);font-weight:400}',
    '.qg-c{font:600 11.5px/1.2 "Pretendard",sans-serif;font-variant-numeric:tabular-nums;color:var(--qg-ink3);white-space:nowrap;min-height:14px}',
    /* 52주 고점 대비 — 전일 대비 아래 옅은 한 줄(방향 색 없음 · 신고가만 금빛) */
    '.qg-h{font:500 10.5px/1.2 "Pretendard",sans-serif;font-variant-numeric:tabular-nums;color:var(--qg-ink3);white-space:nowrap;letter-spacing:-.005em;margin-top:1px}',
    '.qg-h-top{color:var(--qg-acc);font-weight:600}',
    '.qg-up .qg-c{color:var(--qg-up)}',
    '.qg-dn .qg-c{color:var(--qg-dn)}',

    /* 흐름 선 */
    '.qg-sp{position:relative;flex:1 1 auto;min-width:40px;max-width:124px;height:34px;margin-left:auto;color:var(--qg-line);transition:color .16s}',
    '.qg-sp svg{display:block;width:100%;height:100%;overflow:visible}',
    '.qg-line{fill:none;stroke:currentColor;stroke-width:1.4;stroke-linejoin:round;stroke-linecap:round}',
    '.qg-dot{position:absolute;right:0;width:5px;height:5px;border-radius:50%;background:currentColor;transform:translate(50%,-50%)}',
    '.qg-up .qg-dot{background:var(--qg-up);box-shadow:0 0 0 3px color-mix(in srgb,var(--qg-up) 20%,transparent)}',
    '.qg-dn .qg-dot{background:var(--qg-dn);box-shadow:0 0 0 3px color-mix(in srgb,var(--qg-dn) 20%,transparent)}',
    'a.qg-t:hover .qg-sp{color:var(--qg-acc)}',
    '.qg-sp-none{visibility:hidden}',
    '.qg-none .qg-n{opacity:.75}',
    '.qg-old{opacity:.55}',

    /* 값이 바뀌면 잠깐 */
    '.qg-fl-up{animation:qgFlUp 1.3s ease-out}',
    '.qg-fl-dn{animation:qgFlDn 1.3s ease-out}',
    '@keyframes qgFlUp{0%{background:color-mix(in srgb,var(--qg-up) 12%,transparent)}100%{background:transparent}}',
    '@keyframes qgFlDn{0%{background:color-mix(in srgb,var(--qg-dn) 12%,transparent)}100%{background:transparent}}',

    /* 처음 받는 중 */
    '.qg-bar{display:inline-block;width:72%;max-width:96px;height:15px;border-radius:4px;vertical-align:middle;',
    '  background:linear-gradient(90deg,var(--qg-rule) 0%,var(--qg-hov) 40%,var(--qg-rule) 80%);background-size:220% 100%;animation:qgShim 1.3s linear infinite}',
    '.qg-bar-s{width:44px;height:10px}',
    '@keyframes qgShim{0%{background-position:120% 0}100%{background-position:-120% 0}}',

    '.qg-hint{margin-top:10px;font:400 11px/1.6 "Pretendard",sans-serif;color:var(--qg-ink3)}',
    '.qg-go{background:none;border:0;padding:0;font:inherit;color:var(--qg-acc);text-decoration:underline;text-underline-offset:2px;cursor:pointer}',

    /* 편집 중 — 보드는 고정이라 흐리게, 바로 가기 칸만 손댄다 */
    '#ddMacroCard.ddm-editing #ddGlance{opacity:.3;pointer-events:none;filter:saturate(.5);transition:opacity .2s}',
    '#ddMacroCard.ddm-editing .dd-macro-grid{margin-top:14px}',
    '#ddMacroCard.ddm-editing .ddm-dup{opacity:.62}',
    '#ddMacroCard.ddm-editing .dd-macro-grid::before{content:"바로 가기 링크 — 끌어서 순서 변경 · ✕ 로 삭제 · 위 8개 지표는 고정";grid-column:1/-1;',
    '  font:500 11px/1.5 "Pretendard",sans-serif;color:var(--qg-ink3)}',

    /* 보기 모드의 바로 가기 — 보드 아래 한 줄 칩 */
    C + '.dd-macro-grid{display:flex!important;flex-wrap:wrap;align-items:center;gap:6px!important;margin-top:12px;padding-top:12px;border-top:1px solid var(--qg-rule)}',
    C + '.dd-macro-grid:empty{display:none!important}',
    C + '.dd-macro-grid::before{content:"바로 가기";font:600 10.5px/1 "Pretendard",sans-serif;letter-spacing:.02em;color:var(--qg-ink3);margin-right:6px}',
    C + '.ddm-item{gap:6px;padding:5px 11px 5px 9px;border-radius:999px;background:var(--qg-chip);border:1px solid var(--qg-chipb);transform:none!important;box-shadow:none!important}',
    C + '.ddm-item:hover{background:var(--qg-hov);border-color:color-mix(in srgb,var(--qg-acc) 55%,transparent)}',
    C + '.ddm-ic{font-size:12.5px;width:auto;filter:none!important}',
    C + '.ddm-txt{flex-direction:row;flex:0 1 auto}',
    C + '.ddm-txt i{display:none}',
    C + '.ddm-txt b{font-size:11.5px;font-weight:500;color:var(--qg-ink);opacity:.86;text-shadow:none!important}',
    C + '.ddm-item:hover .ddm-txt b{color:var(--qg-acc);opacity:1}',
    C + '.ddm-go{font-size:10px;color:var(--qg-ink3);text-shadow:none!important}',
    C + '.ddm-item:hover .ddm-go{color:var(--qg-acc);transform:none}',
    /* 종이 모드: nn-style 의 '상자 대신 괘선' 규칙(!important)을 칩에서만 되돌린다 */
    L + C + '.ddm-item{background:var(--qg-chip)!important;border:1px solid var(--qg-chipb)!important;border-radius:999px!important;padding:5px 11px 5px 9px!important}',
    L + C + '.ddm-item:hover{background:var(--qg-hov)!important;border-color:rgba(138,106,36,.5)!important}',
    L + C + '.ddm-txt b{font-size:11.5px!important;color:var(--qg-ink)!important}',
    L + C + '.ddm-item:hover .ddm-txt b{color:var(--qg-acc)!important}',

    /* 좁은 화면 — 2칸씩 4줄 */
    '@media (max-width:760px){',
    '  .qg-g{grid-template-columns:repeat(2,minmax(0,1fr));margin:0 -12px}',
    '  .qg-t{padding:11px 12px 10px;min-height:68px;gap:8px}',
    '  .qg-t:nth-child(4n+1){border-left:1px solid var(--qg-rule)}',
    '  .qg-t:nth-child(2n+1){border-left:0}',
    '  .qg-t:nth-child(n+3)::before{content:"";position:absolute;top:0;left:0;right:0;height:1px;background:var(--qg-rule);pointer-events:none}',
    '  .qg-t:nth-child(4n)::before{right:0}',
    '  .qg-t:nth-child(2n+1)::before{left:12px}',
    '  .qg-t:nth-child(2n)::before{right:12px}',
    '  .qg-v{font-size:17px}',
    '  .qg-sp{max-width:64px;min-width:34px;height:28px}',
    '  a.qg-t::after{display:none}',
    /* 칩 두 개가 '바로 가기' 와 한 줄에 들어가게 — 화살표를 빼고 조금 좁게 */
    '  ' + C + '.ddm-item{padding:4px 10px 4px 8px}',
    '  ' + L + C + '.ddm-item{padding:4px 10px 4px 8px!important}',
    '  ' + C + '.ddm-go{display:none}',
    '  ' + C + '.ddm-txt b{font-size:11px}',
    '  ' + L + C + '.ddm-txt b{font-size:11px!important}',
    '  #ddMacroCard .qg-meta{gap:5px;min-width:0;white-space:normal;text-align:right;word-break:keep-all}',
    '}',
    '@media (max-width:380px){ .qg-v{font-size:15.5px} .qg-n{font-size:11.5px} .qg-sp{max-width:50px} }',
    '@media (prefers-reduced-motion:reduce){ .qg-fl-up,.qg-fl-dn,.qg-bar,#ddMacroCard .qg-rf.spin,#ddMacroCard .qg-live.on{animation:none} }'
  ].join('\n');
  var s = document.createElement('style');
  s.id = 'nnGlanceCss';
  s.textContent = css;
  document.head.appendChild(s);
})();
