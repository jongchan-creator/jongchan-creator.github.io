/* ══════════════════════════════════════════════════════════════════════
   NEWNORMAL — 아침에 열면 내 것부터 (nn-morning.js)   2026-12-27 신설 (§0-CB)

   왜 만들었나
     홈을 열면 시계와 책 카드뿐이고, 한 번 내려도 시장 이야기부터 나왔다. 정작 궁금한 '내 돈이 밤사이 어떻게 됐나',
     '내 종목에 무슨 일이 있었나'는 MY STOCKS 와 팔로업을 따로 열어야 보였다.

   무엇
     ① 첫 화면 유리판(#hmMine) — 책 카드와 짝을 이뤄 왼쪽 아래에. 오늘 손익 · 등락률 · 많이 움직인 종목 · 소식 수.
        누르면 바로 아래 칸으로 내려간다. 시계 · 바로 가기 · 책 카드는 건드리지 않는다.
     ② DAILY DESK 맨 위 칸(#ddMine) — 왼쪽에 내 손익과 종목별로 번 돈 · 잃은 돈, 오른쪽에 내 종목 소식.
        다른 칸처럼 접고 옮길 수 있다(nn-desk.js 의 'mine').

   숫자는 새로 셈하지 않는다 — MY STOCKS 와 같은 셈(__nnMine.totals)을 그대로 쓴다. 두 화면의 답이 늘 같다.
     장이 닫혀 있으면 '오늘'이라고 하지 않고 '12/24 종가'. 미국 장과 한국 장의 날짜가 다르면 나라별로 한 줄씩.
     환율이 움직인 몫은 넣지 않는다(주가가 움직인 몫만) — MY STOCKS 와 같다.
     시세를 못 받은 종목은 빼고 셈하고, 몇 개를 뺐는지 적는다. 지어내지 않는다.

   소식은 네 가지 — 정해 둔 가격에 닿음 · 실적 발표(7일 안) · 새 공시(3일 안) · 뉴스(이틀 안, 제목에 그 회사 이름이 있는 것만)
     팔로업(nn-follow.js)이 받는 길과 기억을 함께 쓴다. 제목은 그대로 옮기고 내용은 확인하지 않는다.

   첫 로딩을 늦추지 않게
     · 이 기기에 남겨 둔 마지막 시세(nn_mine_q_v1)로 먼저 그린다. 새 시세는 화면이 다 뜬 뒤 한 번에 묻는다.
     · 소식은 다 뜨고 4초 뒤부터 받는다. 홈이 아니면 아무것도 받지 않는다.
     · 보이는 동안 시세는 2분마다, 소식은 15분마다.
   금액 가리기는 ASSETS 의 설정(nn_assets_v1.blur) 하나를 함께 쓴다. 여기 [가리기]를 눌러도 ASSETS · MY STOCKS 가 같이 바뀐다.

   로딩 순서: … → nn-follow.js → nn-mystock.js → nn-morning.js → nn-calm.js → …
   window.__nnMorn = { refresh, render, state, news }
   ══════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if(window.__nnMorn) return;

  var CK = 'nn_mine_q_v1', EVERY = 2 * 60e3, NEWS = 15 * 60e3, TOP = 5, NMAX = 5;
  var HERO = true;                                             /* 첫 화면 유리판 */
  var S = { busy:false, fail:'', at:0, tried:0, seen:false, news:null, nBusy:false, nAt:0, more:false, nOff:0 };

  try{ if(window.__nnLocalOnlyKeys) window.__nnLocalOnlyKeys[CK] = 1; }catch(e){}      /* 시세 임시 값 — 이 기기에만 */

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }
  function rd(k, d){ try{ var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; }catch(e){ return d; } }
  function num(v){ return typeof v === 'number' && isFinite(v); }
  function $(id){ return document.getElementById(id); }
  function M(){ return window.__nnMine; }
  function won(v){ if(!num(v)) return '—'; var a = Math.abs(Math.round(v)); return (v < 0 && a ? '−' : '') + '₩' + a.toLocaleString('ko-KR'); }
  function wonS(v){ if(!num(v)) return '—'; var a = Math.abs(Math.round(v)); return (a ? (v > 0 ? '+' : '−') : '') + '₩' + a.toLocaleString('ko-KR'); }
  function pct(v){ if(!num(v)) return '—'; var s = Math.abs(v).toFixed(2); return (+s === 0 ? '' : v > 0 ? '+' : '−') + s + '%'; }
  function cls(v){ return !num(v) || Math.abs(v) < 0.005 ? '' : v > 0 ? 'up' : 'dn'; }
  function px(v, c){ return c === 'KRW' ? '₩' + Math.round(v).toLocaleString('ko-KR') : '$' + v.toLocaleString('en-US', { minimumFractionDigits:2, maximumFractionDigits:2 }); }
  function home(){ var p = $('page-home'); return !!p && p.classList.contains('active'); }
  function hidden(){ return !!(rd('nn_assets_v1', {}) || {}).blur; }
  function code(tk){ return /^\d{6}$/.test(tk); }
  function label(e){ return code(e.tk) ? (e.nm || e.tk) : e.tk; }
  function clock(ms){ return window.__nnMk ? window.__nnMk.clock(ms) : ''; }
  var MKN = { us:'미국', kr:'한국', crypto:'코인' };

  /* ── 가진 종목 · 없으면 지켜보는 종목 ── */
  function mineList(){ var a = M() ? M().items() : [], h = a.filter(function(e){ return e.held; }); return h.length ? { held:true, L:h } : { held:false, L:a.filter(function(e){ return e.watch; }).slice(0, 12) }; }

  /* 언제 값인가 — 모두 같은 날이면 한 마디, 다르면 나라별 */
  function whenOf(T){
    var ks = ['us', 'kr', 'crypto'].filter(function(k){ return T.mk[k]; }), stock = ks.filter(function(k){ return k !== 'crypto'; }), use = stock.length ? stock : ks;
    var t = {}, one = '';
    use.forEach(function(k){ var w = T.mk[k].w, x = !w || !w.txt ? '' : w.k === 'open' ? (k === 'crypto' ? '지금' : '장중') : w.txt; t[x] = 1; one = x; });
    return { same:Object.keys(t).length <= 1, txt:Object.keys(t).length <= 1 ? one : '', open:T.op > 0, ks:ks };
  }
  /* '하루 손익 · 12/24 종가' · '오늘 손익 · 장중' · 나라마다 다르면 '마지막 거래일 손익' */
  function cap(T, W){
    if(!T.kd) return S.fail ? '시세를 받지 못했어요' : '시세 받는 중';
    return (T.op ? '오늘 손익' : W.same ? '하루 손익' : '마지막 거래일 손익') + (W.txt ? ' · ' + W.txt : '');
  }

  /* ══════════ ② DAILY DESK 칸 ══════════ */
  function box(){
    var d = document.querySelector('.daily-desk'); if(!d) return null;
    var b = $('ddMine'); if(b) return b;
    b = document.createElement('div'); b.id = 'ddMine'; b.className = 'dd-card dd-mine'; b.hidden = true;
    b.innerHTML = '<div class="dd-head"><span class="dd-label">MY STOCKS</span><span class="mm-meta"><span id="mmAt"></span>'
      + '<button type="button" class="mm-ic" data-mm="rf" title="지금 시세로 다시 받기" aria-label="시세 새로 받기">↻</button></span>'
      + '<button type="button" class="mm-eye" data-mm="eye"></button><button type="button" class="mm-all" data-mm="all">모두 보기</button></div><div id="mmBody"></div>';
    var f = null; Array.prototype.some.call(d.children, function(c){ if(/^(ddWeekly|ddBrief)$/.test(c.id)){ f = c; return true; } return false; });
    d.insertBefore(b, f || d.firstChild);
    b.addEventListener('click', click);
    return b;
  }
  function rows(T){
    var L = T.by.filter(function(e){ return num(e.day); }).sort(function(a, b){ return Math.abs(b.day) - Math.abs(a.day); }), mx = L.length ? Math.abs(L[0].day) || 1 : 1;
    var h = L.slice(0, TOP).map(function(e){
      var w = Math.max(1.5, Math.abs(e.day) / mx * 100);
      return '<button type="button" class="mm-r" data-mm="go" data-tk="' + esc(e.tk) + '"><span class="n"><b>' + esc(label(e)) + '</b></span><span class="p ' + cls(e.chg) + '">' + pct(e.chg) + '</span>'
        + '<span class="g" aria-hidden="true"><i class="' + (e.day < 0 ? 'dn' : 'up') + '" style="width:' + (w / 2).toFixed(1) + '%"></i></span><span class="w mm-won ' + cls(e.day) + '">' + wonS(e.day) + '</span></button>';
    }).join('');
    var rest = L.slice(TOP), s = rest.reduce(function(a, e){ return a + e.day; }, 0);
    if(rest.length) h += '<button type="button" class="mm-rest" data-mm="all">나머지 ' + rest.length + '종목 <span class="mm-won ' + cls(s) + '">' + wonS(s) + '</span></button>';
    return h;
  }
  function left(T){
    var W = whenOf(T), p = T.base > 0 ? T.day / T.base * 100 : null;
    var h = '<div class="mm-k">' + esc(cap(T, W)) + '</div>'
      + '<div class="mm-big"><b class="mm-won ' + (T.kd ? cls(T.day) : 'na') + '">' + (T.kd ? wonS(T.day) : '—') + '</b>' + (T.kd && num(p) ? '<span class="' + cls(p) + '">' + pct(p) + '</span>' : '') + '</div>';
    if(!W.same) h += '<div class="mm-mk">' + W.ks.map(function(k){ var g = T.mk[k], w = g.w; return '<span>' + MKN[k] + ' <b class="mm-won ' + cls(g.day) + '">' + wonS(g.day) + '</b><i>' + esc(w && w.txt ? w.txt : '') + '</i></span>'; }).join('') + '</div>';
    h += '<div class="mm-sub"><span>지금 가치 <b class="mm-won">' + won(T.val) + '</b></span><span>산 값보다 <b class="mm-won ' + cls(T.pl) + '">' + wonS(T.pl) + '</b>' + (T.val - T.pl > 0 && T.kn ? ' <i class="' + cls(T.pl) + '">' + pct(T.pl / (T.val - T.pl) * 100) + '</i>' : '') + '</span></div>';
    h += '<div class="mm-rows">' + rows(T) + '</div>';
    if(T.miss.length && T.kd) h += '<div class="mm-note">시세를 받지 못해 손익에서 뺀 종목: ' + esc(T.miss.slice(0, 3).join(', ')) + (T.miss.length > 3 ? ' 외 ' + (T.miss.length - 3) + '종목' : '') + '</div>';
    if(!T.kd && S.fail) h += '<div class="mm-note">' + esc(S.fail) + ' 지금 가치는 ASSETS 에 마지막으로 적힌 가격으로 셈했어요. <button type="button" data-mm="' + (worker() ? 'rf' : 'macro') + '">' + (worker() ? '다시 받기' : 'MACRO 에서 연결하기') + '</button></div>';
    return h;
  }
  /* 가진 수량을 적지 않았을 때 — 지켜보는 종목의 등락만 */
  function leftWatch(L){
    var A = L.map(function(e){ var q = M().q(e); return { e:e, q:q }; }), G = A.filter(function(x){ return x.q && num(x.q.chg); }).sort(function(a, b){ return Math.abs(b.q.chg) - Math.abs(a.q.chg); });
    var w = {}, one = ''; G.forEach(function(x){ if(x.e.market !== 'crypto'){ one = x.q.w && x.q.w.txt || ''; w[one] = 1; } });
    return '<div class="mm-k">' + (G.length ? '지켜보는 종목' + (Object.keys(w).length === 1 && one ? ' · ' + esc(one) : '') : S.fail ? '시세를 받지 못했어요' : '시세 받는 중') + '</div><div class="mm-rows wt">'
      + G.slice(0, 6).map(function(x){ return '<button type="button" class="mm-r" data-mm="go" data-tk="' + esc(x.e.tk) + '"><span class="n"><b>' + esc(label(x.e)) + '</b></span><span class="w">' + px(x.q.p, x.q.cur) + '</span><span class="p ' + cls(x.q.chg) + '">' + pct(x.q.chg) + '</span></button>'; }).join('') + '</div>'
      + '<div class="mm-note">ASSETS 에 가진 수량을 적거나 매매를 한 번 적으면, 여기에 내 손익이 나와요. <button type="button" data-mm="trade">매매 적기</button></div>';
  }
  var BN = { alert:'가격', earn:'실적', file:'공시', news:'뉴스' };
  function right(){
    var N = S.news, h = '<div class="mm-k">내 종목 소식</div>';
    if(!N) return h + '<div class="mm-msg">' + (worker() ? '소식을 받는 중이에요' : '중계 서버를 연결하면 소식이 나와요') + '</div>';
    if(!N.length) return h + '<div class="mm-msg">' + (!S.nOff ? '이틀 안에 나온 소식이 없어요.' : S.nOff >= S.nAsk ? '소식을 받지 못했어요. 잠시 뒤에 다시 받아요.' : '받은 것 중에는 새 소식이 없어요. 일부는 받지 못했어요.') + '</div>';
    var L = S.more ? N : N.slice(0, NMAX);
    h += '<div class="mm-ns">' + L.map(function(n){
      var inn = '<i class="k ' + n.k + '">' + BN[n.k] + '</i><span class="t"><b>' + esc(n.lb) + '</b>' + (n.t.indexOf(n.lb) === 0 ? esc(n.t.slice(n.lb.length)) : ' ' + esc(n.t)) + (n.s ? '<em>' + esc(n.s) + '</em>' : '') + '</span>';
      return n.u && /^https?:\/\//i.test(n.u) ? '<a class="mm-n" href="' + esc(n.u) + '" target="_blank" rel="noopener">' + inn + '</a>' : '<button type="button" class="mm-n" data-mm="go" data-tk="' + esc(n.tk) + '">' + inn + '</button>';
    }).join('') + '</div>';
    if(N.length > NMAX) h += '<button type="button" class="mm-more" data-mm="more">' + (S.more ? '접기' : (N.length - NMAX) + '개 더 보기') + '</button>';
    if(S.nOff && S.nOff < S.nAsk) h += '<div class="mm-note">일부 소식은 받지 못했어요.</div>';
    return h;
  }

  /* ══════════ ① 첫 화면 유리판 ══════════ */
  function plate(){
    if(!HERO) return null;
    var h = $('homeTickers'); if(!h) return null;
    var b = $('hmMine'); if(b) return b;
    b = document.createElement('div'); b.id = 'hmMine'; b.hidden = true; h.appendChild(b); b.addEventListener('click', click); return b;
  }
  function plateHtml(X, T){
    var W = whenOf(T), p = T.base > 0 ? T.day / T.base * 100 : null, L, n = S.news ? S.news.length : 0;
    L = T.by.filter(function(e){ return num(e.chg); }).sort(function(a, b){ return Math.abs(b.chg) - Math.abs(a.chg); }).slice(0, 3);
    var top = S.news && S.news[0];
    return '<div class="hm-e"><span>MY STOCKS</span><i>' + esc(cap(T, W)) + '</i></div>'
      + '<button type="button" class="hm-m" data-mm="down" aria-label="내 종목 자세히 보기"><b class="mm-won ' + (T.kd ? cls(T.day) : 'na') + '">' + (T.kd ? wonS(T.day) : '—') + '</b>' + (T.kd && num(p) ? '<span class="' + cls(p) + '">' + pct(p) + '</span>' : '') + '</button>'
      + '<div class="hm-l">' + L.map(function(e){ return '<button type="button" data-mm="go" data-tk="' + esc(e.tk) + '">' + esc(label(e)) + ' <b class="' + cls(e.chg) + '">' + pct(e.chg) + '</b></button>'; }).join('') + '</div>'
      + '<button type="button" class="hm-n" data-mm="down">' + (top ? '<i class="k ' + top.k + '">' + BN[top.k] + '</i><span>' + esc(top.t.indexOf(top.lb) === 0 ? top.t : top.lb + ' ' + top.t) + '</span>' + (n > 1 ? '<em>외 ' + (n - 1) + '개</em>' : '') : '<span class="q">' + (!S.news ? '소식 받는 중' : S.nOff && S.nOff >= S.nAsk ? '소식을 받지 못했어요' : '새 소식은 없어요') + '</span>') + '</button>'
      + '<button type="button" class="hm-eye" data-mm="eye" title="' + (hidden() ? '금액 보이기' : '금액 가리기') + '" aria-label="' + (hidden() ? '금액 보이기' : '금액 가리기') + '" aria-pressed="' + hidden() + '">' + eye(hidden()) + '</button>';
  }
  function eye(off){ return '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10z"/><circle cx="10" cy="10" r="2.4"/>' + (off ? '<path d="M3.5 16.5l13-13"/>' : '') + '</svg>'; }

  /* ── 그리기 ── */
  function worker(){ try{ return (localStorage.getItem('nn_worker_url') || '').trim(); }catch(e){ return ''; } }
  function put(el, h){ if(el && el.__h !== h){ el.innerHTML = h; el.__h = h; } }
  function render(){
    if(!M() || !M().totals) return;
    var X = mineList(), b = box(), pl = plate(); if(!b) return;
    var off = hidden(); document.documentElement.classList.toggle('ms-hide', off);
    b.hidden = !X.L.length; if(pl) pl.hidden = !X.held;
    if(!X.L.length) return;
    var T = M().totals(), ey = b.querySelector('.mm-eye');
    put(ey, eye(off) + '<span>' + (off ? '금액 보이기' : '금액 가리기') + '</span>'); ey.setAttribute('aria-pressed', off); ey.hidden = !X.held;
    put($('mmBody'), '<div class="mm-g"><div class="mm-l">' + (X.held ? left(T) : leftWatch(X.L)) + '</div><div class="mm-d">' + right() + '</div></div>');
    if(pl && X.held) put(pl, plateHtml(X, T));
    meta();
  }
  function meta(){
    var a = $('mmAt'), r = document.querySelector('#ddMine [data-mm="rf"]'), t = S.at ? clock(S.at) : '';
    if(a) a.textContent = S.busy ? (t ? t + ' 받음 · 다시 받는 중' : '받는 중') : S.fail ? (t ? t + ' 받은 값 · 새로 받지 못함' : '받지 못함') : t ? t + ' 받음' : '';
    if(r){ r.classList.toggle('spin', S.busy); r.disabled = S.busy; }
  }

  /* ══════════ 받기 ══════════ */
  function keep(){                                              /* 마지막 시세를 이 기기에 — 다음에 열 때 먼저 그린다 */
    var X = mineList(), Q = M().quotes(), o = {}; X.L.forEach(function(e){ var k = e.market + ':' + M().sym(e); if(Q[k]) o[k] = { p:Q[k].p, chg:Q[k].chg, cur:Q[k].cur, nm:Q[k].nm, at:Q[k].at, r:Q[k].r }; });
    try{ localStorage.setItem(CK, JSON.stringify(o)); }catch(e){}
  }
  function lastAt(){ var X = mineList(), m = 0; X.L.forEach(function(e){ var q = M().q(e); if(q && q.at > m) m = q.at; }); return m; }
  function refresh(force){
    if(S.busy || !M() || !M().totals) return;
    var X = mineList(); if(!X.L.length){ render(); return; }
    if(!worker()){ S.fail = '시세를 받으려면 중계 서버 주소가 필요해요.'; render(); return; }
    S.busy = true; S.tried = Date.now(); meta();
    var done = false, end = function(r){
      if(done) return; done = true; S.busy = false;
      var ok = r && (r.need === 0 || r.got > 0), W = window.__nnMk && window.__nnMk.why;
      S.fail = ok ? '' : (navigator.onLine === false ? '인터넷에 연결되어 있지 않아요.' : '중계 서버가 시세를 주지 않았어요.');
      S.at = lastAt(); if(ok) keep(); render();
    };
    setTimeout(function(){ end(null); }, 25000);
    M().load(X.L, !!force).then(end, function(){ end(null); });
  }
  function tick(){
    if(document.hidden || !home() || !S.ready) return;
    if(Date.now() - S.tried >= EVERY) refresh(false);
    if((S.seen || HERO) && S.nReady && Date.now() - S.nAt >= NEWS) news(false);
  }

  /* ── 소식 ── */
  var MAIN = /^(8-K|10-K|10-Q|20-F|40-F|6-K|S-1|S-3|F-1|F-3|424B|SC 13|SCHEDULE 13)/;
  function md(s){ var a = String(s).split('-'); return (+a[1]) + '/' + (+a[2]); }
  function news(force){
    var F = window.__rxFollow && window.__rxFollow.peek, D = window.__rxData; if(S.nBusy || !F || !D || !worker()) return;
    var X = mineList(); if(!X.L.length) return;
    S.nBusy = true; S.nAt = Date.now();
    /* 많이 가진 것부터 여덟 종목까지만 묻는다 */
    var val = {}; M().totals().by.forEach(function(e){ val[e.tk] = e.val; });
    var L = X.L.slice().sort(function(a, b){ return (val[b.tk] || 0) - (val[a.tk] || 0); }).slice(0, 8), us = L.filter(function(e){ return e.market === 'us'; });
    var out = [], ask = 0, off = 0, jobs = [];
    function paint(last){
      if(!out.length && !last) return;
      var rk = { alert:0, earn:1, file:2, news:3 }, per = {};
      S.news = out.slice().sort(function(a, b){ return rk[a.k] - rk[b.k] || (a.k === 'earn' ? a.d - b.d : (b.at || 0) - (a.at || 0)); }).filter(function(n){ var c = per[n.tk] = (per[n.tk] || 0) + 1; return n.k === 'alert' || n.k === 'earn' || c <= 3; });
      S.nAsk = ask; S.nOff = off; render();
    }
    function job(p, fn){ ask++; jobs.push(p.then(function(v){ if(v == null){ off++; return; } fn(v); paint(false); }, function(){ off++; })); }
    alerts().forEach(function(n){ out.push(n); });
    if(us.length){
      F.earnLoad(us.map(function(e){ return e.tk; })).then(function(ok){ if(!ok) return; us.forEach(function(e){ for(var i = out.length - 1; i >= 0; i--) if(out[i].k === 'earn' && out[i].tk === e.tk) out.splice(i, 1); earnRow(e, F, out); }); paint(false); }, function(){});   /* 못 받으면 아래 공시 간격으로 어림한 날(예상)이 남는다 */
      us.forEach(function(e){ job(F.sub(e.tk).then(function(v){ return v || D.cikOf(e.tk).then(function(x){ return x ? null : {}; }); }), function(){   /* SEC 명부에 없는 종목(외국 회사 · 펀드)은 '못 받음'이 아니다 */
       
        if(!out.some(function(n){ return n.k === 'earn' && n.tk === e.tk; })) earnRow(e, F, out);
        F.filings(e.tk, 3).filter(function(f){ return MAIN.test(f.form); }).slice(0, 2).forEach(function(f){ out.push({ k:'file', tk:e.tk, lb:label(e), t:f.desc || f.form, s:f.form + ' · ' + md(f.date) + (f.dilution ? ' · 새 주식 발행 가능성' : ''), u:f.doc || f.url, at:Date.parse(f.date + 'T21:00:00Z') }); });
      }); });
    }
    L.slice(0, 6).forEach(function(e){ var nm = e.nm || (M().q(e) || {}).nm || ''; job(D.news(F.query({ market:e.market, sym:e.market === 'crypto' ? M().sym(e) : e.tk }, nm), 'ko'), function(a){ pick(e, nm, a, F).forEach(function(n){ out.push(n); }); }); });
    Promise.all(jobs).then(function(){ S.nBusy = false; paint(true); });
  }
  function earnRow(e, F, out){
    var i = F.earn(e.tk), d = i ? F.daysTo(i.date) : null; if(d == null || d < 0 || d > 7) return;
    out.push({ k:'earn', tk:e.tk, lb:label(e), t:'실적 발표 ' + (d === 0 ? '오늘' : d === 1 ? '내일' : d + '일 뒤'), s:'미국 날짜 ' + md(i.date) + (i.src === 'est' || i.est ? ' · 예상' : ''), d:d });
  }
  /* 뉴스 — 이틀 안에 나왔고 제목에 그 회사 이름이나 티커가 있는 것만, 한 종목에 둘까지 */
  function pick(e, nm, a, F){
    var keys = [F.ko(e.tk), nm, String(nm).split(/[\s,]/)[0], e.tk].filter(function(x){ return x && String(x).length >= 2; }).map(function(x){ return String(x).toLowerCase(); }), seen = {}, o = [];
    (a || []).map(function(n){ return { n:n, at:Date.parse(n.pub) || 0 }; }).filter(function(x){ return x.at && Date.now() - x.at < 48 * 3600e3; }).sort(function(x, y){ return y.at - x.at; }).forEach(function(x){
      var t = String(x.n.title || ''), l = t.toLowerCase(), k = l.replace(/[^0-9a-z가-힣]/g, '').slice(0, 16); if(o.length >= 2 || seen[k] || !keys.some(function(z){ return l.indexOf(z) >= 0; })) return; seen[k] = 1;
      if(x.n.src && t.slice(-(x.n.src.length + 3)) === ' - ' + x.n.src) t = t.slice(0, -(x.n.src.length + 3));
      o.push({ k:'news', tk:e.tk, lb:label(e), t:t, s:(x.n.src ? x.n.src + ' · ' : '') + F.ago(x.n.pub), u:x.n.link, at:x.at });
    });
    return o;
  }
  /* 정해 둔 가격에 닿았나 — 울리는 일은 MACRO 관심종목이 한다. 여기서는 보여 주기만 */
  function alerts(){
    var A = rd('nn_wl_alert_v1', {}) || {}, o = [];
    M().items().forEach(function(e){ var a = A[e.market + ':' + M().sym(e)] || A[e.market + ':' + e.tk], q = a && M().q(e); if(!q) return;
      if(num(a.hi) && q.p >= a.hi) o.push({ k:'alert', tk:e.tk, lb:label(e), t:'정해 둔 ' + px(a.hi, q.cur) + ' 위로 올라왔어요', s:'지금 ' + px(q.p, q.cur) });
      if(num(a.lo) && q.p <= a.lo) o.push({ k:'alert', tk:e.tk, lb:label(e), t:'정해 둔 ' + px(a.lo, q.cur) + ' 아래로 내려왔어요', s:'지금 ' + px(q.p, q.cur) }); });
    return o;
  }

  /* ── 누름 ── */
  function click(e){
    var b = e.target.closest ? e.target.closest('[data-mm]') : null; if(!b) return;
    var a = b.getAttribute('data-mm'); e.stopPropagation();
    if(a === 'go' && M()) M().open(b.getAttribute('data-tk'));
    else if(a === 'all') window.switchPage('mystock');
    else if(a === 'macro') window.switchPage('macro');
    else if(a === 'rf'){ refresh(true); news(true); }
    else if(a === 'more'){ S.more = !S.more; render(); }
    else if(a === 'trade'){ if(window.__nnJnEditor) window.__nnJnEditor(null); }
    else if(a === 'eye') toggleHide();
    else if(a === 'down'){ var c = $('ddMine'); if(!c) return; var n = document.querySelector('.nav'), y = c.getBoundingClientRect().top + window.pageYOffset - (n ? n.getBoundingClientRect().height : 53) - 16; try{ window.scrollTo({ top:y, behavior:matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }catch(x){ window.scrollTo(0, y); } }
  }
  function toggleHide(){
    var A = rd('nn_assets_v1', null); if(!A || typeof A !== 'object') return;
    A.blur = !A.blur; try{ localStorage.setItem('nn_assets_v1', JSON.stringify(A)); }catch(e){ return; }
    try{ window.dispatchEvent(new CustomEvent('nn:assets')); }catch(e){} render();
  }

  /* ── 언제 다시 ── */
  var t0 = 0; function again(){ clearTimeout(t0); t0 = setTimeout(function(){ if(home()) render(); }, 160); }
  ['nn:journal', 'nn:assets', 'nn:sync', 'nn:fx'].forEach(function(k){ window.addEventListener(k, again); });
  window.addEventListener('storage', function(e){ if(!e || /^nn_(assets|journal|watchlist|wl_alert)/.test(e.key || '')) again(); });
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) tick(); });
  function hook(){
    var sw = window.switchPage; if(typeof sw !== 'function' || sw.__mmWrapped) return;
    var w = function(n){ var r = sw.apply(this, arguments); if(n === 'home') setTimeout(function(){ if(home()){ render(); tick(); } }, 80); return r; };
    try{ Object.keys(sw).forEach(function(p){ if(!(p in w)) w[p] = sw[p]; }); }catch(e){}
    w.__mmWrapped = true; window.switchPage = w;
  }
  function boot(){
    if(!M() || !M().totals || !document.querySelector('.daily-desk')) return;
    M().prime(rd(CK, {})); S.at = lastAt(); render(); hook(); setTimeout(hook, 1500);
    var c = $('ddMine'); try{ new IntersectionObserver(function(es){ es.forEach(function(x){ S.seen = x.isIntersecting; }); if(S.seen) tick(); }, { rootMargin:'0px' }).observe(c); }catch(e){ S.seen = true; }
    setTimeout(function(){ S.ready = true; if(!/^#\/(?!home)[a-z]/i.test(location.hash || '')) tick(); }, 700);
    setTimeout(function(){ S.nReady = true; tick(); }, 4000);
    setInterval(tick, 30e3);
  }

  /* ══════════ 모양 ══════════ */
  var P = 'html.nn-bgmode-hero:not(.nn-bgscroll-dark) ';      /* 밝은 종이 바탕 */
  var CSS = [
  '#ddMine{--mk:#f3f0e8;--mk2:rgba(240,237,230,.72);--mk3:rgba(240,237,230,.5);--ml:rgba(255,255,255,.08);--mh:rgba(255,255,255,.045);--ma:#7fded6;--mu:var(--nn-up);--md:var(--nn-dn);font-family:Pretendard,sans-serif;color:var(--mk)}',
  P + '#ddMine{--mk:#14120F;--mk2:#4d473c;--mk3:#7d7567;--ml:rgba(20,18,15,.13);--mh:rgba(20,18,15,.04);--ma:#0f766e;--mu:var(--nn-up-ink);--md:var(--nn-dn-ink)}',
  '#ddMine[hidden],#hmMine[hidden]{display:none!important}',
  '#ddMine button{font-family:inherit;cursor:pointer}',
  '#ddMine .up{color:var(--mu)}#ddMine .dn{color:var(--md)}',
  '#ddMine .mm-meta{margin-left:auto;display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--mk3);font-variant-numeric:tabular-nums;white-space:nowrap}',
  '#ddMine .mm-ic{width:26px;height:26px;padding:0;border:0;border-radius:7px;background:none;color:inherit;font-size:14px;line-height:1}#ddMine .mm-ic:hover{background:var(--mh);color:var(--mk)}#ddMine .mm-ic.spin{animation:qgSpin .9s linear infinite}',
  '#ddMine .mm-meta,#ddMine .mm-eye,#ddMine .mm-all{align-self:center}',
  '#ddMine .mm-eye,#ddMine .mm-all{box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;height:30px;margin-left:8px;padding:0 12px;border-radius:999px;border:1px solid var(--ml);background:transparent;color:var(--mk2);font-size:12px;font-weight:600;white-space:nowrap}',
  '#ddMine .mm-eye[hidden]{display:none}#ddMine .mm-eye svg{width:15px;height:15px}#ddMine .mm-eye:hover,#ddMine .mm-all:hover{color:var(--mk);background:var(--mh)}',
  '#ddMine .mm-g{display:grid;grid-template-columns:minmax(0,1.08fr) minmax(0,1fr);gap:0 44px;padding:10px 4px 6px}',
  '#ddMine .mm-d{position:relative}#ddMine .mm-d::before{content:"";position:absolute;left:-22px;top:4px;bottom:4px;width:1px;background:var(--ml)}',
  '#ddMine .mm-k{font-size:13px;font-weight:600;color:var(--mk2);line-height:1.4}',
  '#ddMine .mm-big{display:flex;align-items:baseline;gap:14px;margin-top:10px;font-variant-numeric:tabular-nums}#ddMine .mm-big b{font-size:36px;line-height:1.1;font-weight:700;letter-spacing:-.025em}#ddMine .mm-big span{font-size:17px;font-weight:700}#ddMine .mm-big .na{color:var(--mk3)}',
  '#ddMine .mm-mk{display:flex;flex-wrap:wrap;gap:6px 22px;margin-top:12px;font-size:13px;color:var(--mk2);font-variant-numeric:tabular-nums}#ddMine .mm-mk b{font-weight:700;margin:0 6px 0 3px}#ddMine .mm-mk i{font-style:normal;font-size:12px;color:var(--mk3)}',
  '#ddMine .mm-sub{display:flex;flex-wrap:wrap;gap:4px 20px;margin-top:12px;font-size:13px;color:var(--mk3);font-variant-numeric:tabular-nums}#ddMine .mm-sub b{margin-left:4px;font-weight:600;color:var(--mk)}#ddMine .mm-sub b.up,#ddMine .mm-sub i.up{color:var(--mu)}#ddMine .mm-sub b.dn,#ddMine .mm-sub i.dn{color:var(--md)}#ddMine .mm-sub i{font-style:normal}',
  '#ddMine .mm-rows{margin:20px -10px 0}',
  '#ddMine .mm-r{display:grid;grid-template-columns:minmax(0,1.1fr) 66px minmax(60px,1.2fr) minmax(86px,auto);align-items:center;gap:12px;width:100%;padding:10px;border:0;border-radius:10px;background:none;color:inherit;text-align:right;font-size:13.5px;font-variant-numeric:tabular-nums}',
  '#ddMine .mm-r:hover{background:var(--mh)}#ddMine .mm-r .n{text-align:left;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#ddMine .mm-r .n b{font-weight:700;font-size:14px}#ddMine .mm-r .p,#ddMine .mm-r .w{font-weight:600;white-space:nowrap}',
  '#ddMine .wt .mm-r{grid-template-columns:minmax(0,1fr) auto 72px}#ddMine .wt .w{color:var(--mk2)}',
  /* 가운데 기준선에서 번 돈은 오른쪽, 잃은 돈은 왼쪽 */
  '#ddMine .g{position:relative;height:8px}#ddMine .g::before{content:"";position:absolute;left:50%;top:-6px;bottom:-6px;width:1px;background:var(--ml)}#ddMine .g i{position:absolute;top:0;height:8px;border-radius:0 3px 3px 0;left:50%;background:var(--mu)}#ddMine .g i.dn{left:auto;right:50%;border-radius:3px 0 0 3px;background:var(--md)}',
  '#ddMine .mm-rest{display:flex;justify-content:space-between;width:100%;padding:10px;border:0;background:none;color:var(--mk3);font-size:13px;font-variant-numeric:tabular-nums}#ddMine .mm-rest:hover{color:var(--mk)}',
  '#ddMine .mm-ns{margin:8px -10px 0}',
  '#ddMine .mm-n{display:flex;align-items:flex-start;gap:12px;width:100%;box-sizing:border-box;padding:11px 10px;border:0;border-radius:10px;background:none;color:inherit;text-align:left;text-decoration:none;font-size:13.5px;line-height:1.55}#ddMine .mm-n:hover{background:var(--mh)}',
  '.mm-n .k,.hm-n .k{flex:none;font:700 11px/1 Pretendard,sans-serif;font-style:normal;padding:5px 8px;border-radius:6px;color:var(--mk2);background:var(--mh);box-shadow:inset 0 0 0 1px var(--ml)}#ddMine .k.earn,#ddMine .k.alert{color:var(--ma);box-shadow:inset 0 0 0 1px var(--ma)}',
  '#ddMine .mm-n .t{min-width:0;color:var(--mk2);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}#ddMine .mm-n .t b{color:var(--mk);font-weight:700}#ddMine .mm-n:hover .t{color:var(--mk)}#ddMine .mm-n em{display:block;margin-top:3px;font-style:normal;font-size:12px;color:var(--mk3)}',
  '#ddMine .mm-more{margin-top:6px;padding:8px 0;border:0;background:none;color:var(--mk2);font-size:13px;font-weight:600;text-decoration:underline;text-decoration-color:var(--ml);text-underline-offset:4px}#ddMine .mm-more:hover{color:var(--mk)}',
  '#ddMine .mm-msg{margin-top:16px;font-size:13.5px;color:var(--mk3)}#ddMine .mm-note{margin-top:12px;font-size:12.5px;line-height:1.6;color:var(--mk3)}#ddMine .mm-note button{padding:0;border:0;background:none;color:var(--ma);font-size:12.5px;font-weight:600;text-decoration:underline;text-underline-offset:3px}',
  '.ms-hide .mm-won{filter:blur(9px)}',
  '#ddMine button:focus-visible,#ddMine a:focus-visible,#hmMine button:focus-visible{outline:2px solid var(--ma,#7fded6);outline-offset:2px}',
  /* 첫 화면 유리판 — 책 카드와 같은 높이 · 같은 바탕, 테두리만 이 화면의 옥빛 */
  '#hmMine{--mk2:rgba(240,237,230,.78);--mh:rgba(255,255,255,.08);--ml:rgba(255,255,255,.16);position:absolute;left:2vw;bottom:0;width:440px;max-width:44vw;height:190px;box-sizing:border-box;padding:17px 22px 14px;pointer-events:auto;display:flex;flex-direction:column;border-radius:15px;background:rgba(6,9,9,.7);border:1px solid rgba(127,222,214,.26);box-shadow:0 18px 48px -20px rgba(0,0,0,.85),inset 0 1px 0 rgba(255,255,255,.05);font-family:Pretendard,sans-serif;color:#f3f0e8;text-align:left}',
  '#hmMine button{font-family:inherit;cursor:pointer;border:0;background:none;padding:0;color:inherit;text-align:left}',
  '#hmMine .up{color:var(--nn-up)}#hmMine .dn{color:var(--nn-dn)}',
  '#hmMine .hm-e{display:flex;align-items:center;gap:12px;padding-right:34px}#hmMine .hm-e span{font:600 11px/1 Orbitron,sans-serif;letter-spacing:.22em;color:#9be6e0}#hmMine .hm-e i{font-style:normal;font-size:12.5px;color:rgba(240,237,230,.68)}',
  '#hmMine .hm-eye{position:absolute;right:14px;top:9px;width:30px;height:30px;display:grid;place-items:center;border-radius:8px;color:rgba(240,237,230,.62)}#hmMine .hm-eye svg{width:17px;height:17px}#hmMine .hm-eye:hover{color:#fff;background:rgba(255,255,255,.09)}',
  '#hmMine .hm-m{display:flex;align-items:baseline;gap:13px;margin-top:13px;font-variant-numeric:tabular-nums}#hmMine .hm-m b{font-size:32px;line-height:1.15;font-weight:700;letter-spacing:-.025em}#hmMine .hm-m span{font-size:16.5px;font-weight:700}#hmMine .hm-m .na{color:rgba(240,237,230,.5)}',
  '#hmMine .hm-l{display:flex;gap:18px;margin-top:9px;font-size:13px;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden}#hmMine .hm-l button{font-size:13px;font-weight:600;color:rgba(240,237,230,.86)}#hmMine .hm-l button:hover{color:#fff}#hmMine .hm-l b{margin-left:3px;font-weight:700}',
  '#hmMine .hm-n{display:flex;align-items:center;gap:10px;width:100%;min-width:0;margin-top:auto;padding-top:11px;border-top:1px solid rgba(127,222,214,.2);font-size:13px;color:rgba(240,237,230,.82)}#hmMine .hm-n span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#hmMine .hm-n .q{color:rgba(240,237,230,.58)}#hmMine .hm-n em{flex:none;margin-left:auto;font-style:normal;font-size:12px;color:rgba(240,237,230,.6)}#hmMine .hm-n:hover{color:#fff}',
  '@media (max-width:960px){#hmMine{left:14px;right:14px;width:auto;max-width:none;height:auto;min-height:172px;bottom:92px;padding:16px 18px 13px}#hmMine .hm-m b{font-size:29px}#hmMine .hm-eye{width:40px;height:40px;right:6px;top:4px}#hmMine .hm-l{gap:15px;margin:10px 0 13px}}',
  '@media (max-width:860px){#ddMine .mm-g{grid-template-columns:minmax(0,1fr);gap:26px}#ddMine .mm-d::before{left:0;right:0;top:-13px;bottom:auto;width:auto;height:1px}}',
  '@media (max-width:760px){#ddMine .mm-eye{margin-left:4px;width:36px;height:36px;padding:0;justify-content:center;border:0}#ddMine .mm-eye span{display:none}#ddMine .mm-eye svg{width:18px;height:18px}#ddMine .mm-all{margin-left:0;height:34px}#ddMine .mm-meta .mm-ic{display:none}#ddMine .mm-big b{font-size:32px}#ddMine .mm-r{grid-template-columns:minmax(0,1fr) 62px minmax(88px,auto);padding:12px 10px}#ddMine .mm-r .g{display:none}}',
  '@media (prefers-reduced-motion:reduce){#ddMine .mm-ic.spin{animation:none}}'
  ].join('\n');
  var st = document.createElement('style'); st.id = 'nnMornCss'; st.textContent = CSS; (document.head || document.documentElement).appendChild(st);

  window.__nnMorn = { refresh:refresh, render:render, news:news, state:function(){ return S; }, hero:function(on){ HERO = !!on; var p = $('hmMine'); if(p && !on) p.remove(); render(); } };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(boot, 0); }); else setTimeout(boot, 0);
})();
