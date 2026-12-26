/* ══════════════════════════════════════════════════════════════════════
   NEWNORMAL — 내 종목 (nn-mystock.js)   2026-12-27 신설 · '종목을 한 곳에' (§0-CA)

   왜 만들었나
     종목 하나를 보려면 네 곳을 돌아야 했다 — 주가는 MACRO 관심종목, 재무 · 공시는 RESEARCH 팔로업,
     공부와 논거는 NOTES 종목 분석, 수량과 손익은 ASSETS. 매매 기록은 메뉴에도 없었다.
     이제 왼쪽에 내 종목을 다 모으고, 고르면 오른쪽 '한 장'에서 다 본다.

   저장하는 것은 없다
     흩어진 저장소를 열 때마다 읽어 모은다. 고치는 일은 원래 창(매매 기록 창 · 논거 창 · 공부 페이지)이 그대로 한다.
     팔로업의 재무 · 실적 · 공시 · 뉴스는 nn-follow.js 의 embed 를 끼워 쓴다(같은 자료를 두 번 만들지 않는다).

   한 장의 순서 — 지금 얼마인가 → 내 돈 → 그림(주가 위에 내가 사고판 점) → 왜 샀나(논거) → 무엇을 했나(매매) → 무엇을 알아냈나(공부 · 메모)
     칸 셋: 한눈에 · 숫자와 소식 · 기록 전부

   보유 · 관심 · 공부 · 논거 · 다 판
     보유 = ASSETS 에 수량이 있다(window.__nnPos)     관심 = MACRO 관심종목 · 리서치 팔로업(같은 목록)
     공부 = NOTES › 종목 분석 목록에 있거나 공부 페이지가 있다     논거 = 투자 논거가 있다     다 판 = 자산 줄은 있는데 0주

   여는 곳: 메뉴 PORTFOLIO › MY STOCKS · 주소 #/mystock/TSLA · window.__nnMine.open('TSLA')
     (검색창 · 매매 기록 카드의 티커 · ASSETS 의 ↗ · MACRO 종목 창 · 팔로업 · 종목 분석의 [종목 한 장] 이 모두 여기로 온다)

   로딩 순서: … → nn-ticker.js → … → nn-follow.js → nn-mystock.js → nn-calm.js → nn-notes.js
   window.__nnMine = { open(tk), pop(tk), close(), current(), items(), refresh(), sheet(root, tk) }
   ══════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if (window.__nnMine) return;

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }
  function up(s){ return String(s == null ? '' : s).trim().toUpperCase(); }
  function rd(k, d){ try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch(e) { return d; } }
  function isNum(v){ return typeof v === 'number' && isFinite(v); }
  function plain(h){ return String(h || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); }
  function today(){ var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function dot(s){ return String(s || '').slice(0, 10).replace(/-/g, '.'); }
  function toast(m, o){ if (window.__nnToast) window.__nnToast(m, o || {}); }
  function P(){ return window.__nnPos; }
  function T(){ return window.__nnTicker; }

  /* ── 숫자 옷 입히기 ── */
  function px(v, c){
    if (!isNum(v)) return '—';
    if (c === 'KRW') return '₩' + Math.round(v).toLocaleString('ko-KR');
    var a = Math.abs(v), d = a >= 1 || a === 0 ? 2 : 4;
    return (v < 0 ? '−' : '') + (c && c !== 'USD' ? c + ' ' : '$') + a.toLocaleString('en-US', { minimumFractionDigits:d, maximumFractionDigits:d });
  }
  function won(v){ if (!isNum(v)) return '—'; var a = Math.abs(Math.round(v)); return (v < 0 && a ? '−' : '') + '₩' + a.toLocaleString('ko-KR'); }
  function wonS(v){ if (!isNum(v)) return '—'; var a = Math.abs(Math.round(v)); return (a ? (v > 0 ? '+' : '−') : '') + '₩' + a.toLocaleString('ko-KR'); }
  function pct(v){ if (!isNum(v)) return '—'; var s = Math.abs(v).toFixed(2); return (+s === 0 ? '' : v > 0 ? '+' : '−') + s + '%'; }
  function cls(v){ return !isNum(v) || Math.abs(v) < 0.005 ? '' : v > 0 ? 'up' : 'dn'; }
  function shTxt(n, c){ return isNum(n) ? n.toLocaleString('ko-KR', { maximumFractionDigits:8 }) + (c ? '개' : '주') : '—'; }

  /* ══════════ 내 종목 모으기 ══════════ */
  var WMEMO = 'nn_wl_memo_v1';
  function items(){
    var M = {}, tick = T();
    function ent(tk, o){
      tk = up(tk).replace(/^[A-Z]+:/, ''); if (!tk || tk.length > 16) return null;
      var e = M[tk] || (M[tk] = { tk:tk, nm:'', market:'' });
      if (o) Object.keys(o).forEach(function(k){ if (o[k] && !e[k]) e[k] = o[k]; });
      return e;
    }
    var A = rd('nn_assets_v1', {}) || {};
    (A.stocks || []).forEach(function(s){
      if (!s || !s.ticker) return;
      var h = P() ? P().isHeld(s) : true, e = ent(s.ticker, { nm:s.name, market:s.ccy === 'KRW' ? 'kr' : '' }); if (!e) return;
      if (h) e.held = true; else e.sold0 = true;
    });
    (rd('nn_watchlist_v1', []) || []).forEach(function(w){ if (w && w.sym) ent(w.sym, { watch:w.market || 'us', market:w.market || '' }); });
    ((window.HOLDINGS && window.HOLDINGS.length) ? window.HOLDINGS : rd('nn_hold_v2', []) || []).forEach(function(h){
      if (!h || !h.tk) return;
      var ex = String(h.sym || '').split(':')[0];
      ent(h.tk, { nm:h.nm, study:true, market:/^(KRX|KOSPI|KOSDAQ)$/.test(ex) ? 'kr' : /^(BINANCE|COINBASE|BITSTAMP|KRAKEN|UPBIT|BITHUMB)$/.test(ex) ? 'crypto' : '' });
    });
    try { ((window.KnowledgeNotes && window.KnowledgeNotes.data && window.KnowledgeNotes.data.stock) || []).forEach(function(n){ if (n && n.tk) ent(n.tk, { nm:n.nm, study:true }); }); } catch(e) {}
    try { (window.__nnConv ? window.__nnConv.all() : []).forEach(function(c){ if (c && c.asset && ok(c.asset)) ent(c.asset, { conv:true }); }); } catch(e) {}
    try { (window.__nnJournal ? window.__nnJournal.all() : []).forEach(function(j){ if (j && j.asset && ok(j.asset)) ent(j.asset, { trade:true }); }); } catch(e) {}
    return Object.keys(M).map(function(k){
      var e = M[k], r = tick && tick.get(k);
      if (!e.nm && r) e.nm = r.name || '';
      if (up(e.nm) === e.tk) e.nm = '';
      if (!e.market) e.market = /^\d{6}$/.test(k) ? 'kr' : 'us';
      e.sold = !e.held && !!e.sold0;
      e.grp = e.held ? 'held' : e.watch ? 'watch' : e.sold ? 'sold' : (e.study || e.conv) ? 'study' : 'etc';
      return e;
    });
  }
  /* 논거 · 매매 기록의 종목 칸에는 '미국 국채' 같은 말도 적힌다 — 종목 이름처럼 생긴 것만 */
  function ok(a){ return /^[A-Za-z0-9.\-:]{1,16}$/.test(String(a).trim()); }
  function itemOf(tk){ tk = up(tk); return items().filter(function(x){ return x.tk === tk; })[0] || { tk:tk, nm:(T() && T().get(tk) || {}).name || '', market:/^\d{6}$/.test(tk) ? 'kr' : 'us', grp:'etc' }; }
  function symOf(it){ return it.market === 'crypto' ? it.tk.toLowerCase() : it.tk; }

  /* ── 시세 — 목록과 한 장이 같은 값을 쓴다(1분) ── */
  var Q = {}, qBusy = false, qAt = 0;
  function qOf(it){ return Q[it.market + ':' + symOf(it)] || null; }
  function loadQ(list, force){
    var D = window.__rxData; if (!D || !D.quotes) return Promise.resolve();
    var need = list.filter(function(it){ var q = qOf(it); return force || !q || Date.now() - q.at > 55e3; });
    if (!need.length) return Promise.resolve();
    return D.quotes(need.map(function(it){ return { market:it.market, sym:symOf(it) }; })).then(function(j){
      need.forEach(function(it){ var o = j && j[it.market] && j[it.market][symOf(it)]; if (o && isNum(+o.price) && +o.price > 0) Q[it.market + ':' + symOf(it)] = { p:+o.price, chg:o.chg == null ? null : +o.chg, cur:o.cur || (it.market === 'kr' ? 'KRW' : 'USD'), nm:o.name || '', at:Date.now() }; });
    }, function(){});
  }
  /* 내 돈 — 자산의 수량 · 평단에 지금 시세를 얹는다. 시세를 못 받으면 자산에 적힌 현재가 */
  function mineOf(it){
    if (!P()) return null;
    var s = P().summary(it.tk), q = qOf(it), p = q && (q.cur === s.ccy) ? q.p : null;
    s.live = !!p; s.now = p || s.cur || null;
    if (s.held && s.sh > 0 && p){
      s.val = s.sh * p; s.valWon = s.ccy === 'KRW' ? s.val : s.val * s.fx;
      if (isNum(s.avg)){ var cost = s.sh * s.avg, was = s.ccy === 'KRW' ? cost : (s.plWon != null && s.pl != null ? null : null); s.pl = s.val - cost; s.plp = cost > 0 ? (p / s.avg - 1) * 100 : 0; s.plWon = s.ccy === 'KRW' ? s.pl : s.valWon - costWon(s); }
      s.day = q.chg != null ? s.valWon - s.valWon / (1 + q.chg / 100) : null;
    }
    return s;
  }
  function costWon(s){
    var t = 0;
    s.rows.forEach(function(r){ if ((r.ccy || 'USD') !== s.ccy) return; var n = P().num(r.shares) || 0, a = P().num(r.avgPrice) || 0, f = P().num(r.buyFx) || s.fx; t += n * a * f; });
    return t;
  }

  /* ══════════ 한 장 ══════════ */
  var RNG = [['1m','1개월'],['6m','6개월'],['1y','1년'],['5y','5년']];
  var CH = {};                                                    /* 'us:TSLA|1y' → 시세 줄 · null(못 받음) */
  function Sheet(root, tk, opt){
    opt = opt || {};
    var S = { tk:up(tk), tab:'now', rng:'1y' }, dead = false, it = itemOf(tk);
    function alive(){ return !dead && document.documentElement.contains(root); }
    function gone(fn){ if (opt.leave) opt.leave(fn); else fn(); }
    function trades(){ return (window.__nnJournal ? window.__nnJournal.forAsset(S.tk) : []).slice().sort(function(a, b){ return String(b.date || '').localeCompare(String(a.date || '')) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')); }); }
    function conv(){ var C = window.__nnConv; if (!C) return []; try { return (C.forAssetSorted || C.forAsset)(S.tk) || []; } catch(e) { return []; } }

    function head(m){
      var q = qOf(it), p = (q && q.p) || (m && m.now) || null, c = (q && q.cur) || (m && m.ccy) || (it.market === 'kr' ? 'KRW' : 'USD'), fx = P() ? P().fxNow() : 0;
      var tags = [];
      if (m && m.held) tags.push(['보유', 1]); else if (it.sold) tags.push(['다 팔았음', 0]);
      if (it.watch) tags.push(['관심', 0]);
      if (it.study) tags.push(['공부', 0]);
      var isCode = /^\d{6}$/.test(it.tk);
      return '<div class="ms-h">'
        + (opt.back ? '<button type="button" class="ms-back" data-m="back">‹ 내 종목</button>' : '')
        + '<div class="ms-id"><div class="ms-tk">' + esc(isCode && it.nm ? it.nm : it.tk) + '</div><div class="ms-nm">' + esc(isCode && it.nm ? it.tk : (it.nm || (q && q.nm) || '')) + '</div>'
        +   (tags.length ? '<div class="ms-tags">' + tags.map(function(t){ return '<span class="' + (t[1] ? 'on' : '') + '">' + esc(t[0]) + '</span>'; }).join('') + '</div>' : '') + '</div>'
        + '<div class="ms-px"><b>' + px(p, c) + '</b>' + (c !== 'KRW' && p && fx ? '<em>약 ' + won(p * fx) + '</em>' : '')
        +   '<span class="' + (q ? cls(q.chg) : '') + '">' + (q && q.chg != null ? pct(q.chg) + ' 오늘' : '') + '</span>'
        +   '<i>' + (q ? new Date(q.at).toLocaleTimeString('ko-KR', { hour:'2-digit', minute:'2-digit' }) + ' 시세' : p ? '자산에 적힌 가격' : '시세 받는 중') + '</i></div>'
        + (opt.close ? '<button type="button" class="ms-x" data-m="close" aria-label="닫기">✕</button>' : '')
        + '</div>';
    }
    function acts(){
      return '<div class="ms-ac"><button type="button" class="pri" data-m="trade">＋ 매매 적기</button>'
        + '<button type="button" data-m="day">오늘 이어 쓰기</button>'
        + (it.market !== 'crypto' ? '<button type="button" data-m="conv">＋ 논거</button>' : '')
        + '<button type="button" data-m="watch">' + (it.watch ? '관심에서 빼기' : '관심에 담기') + '</button></div>';
    }
    function money(m){
      var R = P() ? P().realized(S.tk) : [], r = P() ? P().sum(R) : { n:0 };
      var cell = function(k, v, sub, c){ return '<div><span>' + k + '</span><b class="' + (c || '') + '">' + v + '</b>' + (sub ? '<em>' + sub + '</em>' : '') + '</div>'; };
      var gain = cell('팔아서 남긴 돈', r.n ? wonS(r.won) : '—', r.n ? r.n + '번 팔았어요' + (r.approx ? ' · 어림값' : '') : '아직 없어요', r.n ? cls(r.won) : '');
      if (!m || !m.held) return r.n || it.sold ? '<div class="ms-mny two">' + cell('지금 가진 수량', '0주', '다 팔았어요') + gain + '</div>' : '';
      var coin = it.market === 'crypto';
      return '<div class="ms-mny">'
        + cell('가진 수량', m.sh > 0 ? shTxt(m.sh, coin) : '적지 않음', m.linked ? '매매 ' + m.linked + '건 반영' : '자산에 적은 값')
        + cell('평균 단가', isNum(m.avg) ? px(m.avg, m.ccy) : '적지 않음', isNum(m.avg) && m.ccy !== 'KRW' ? '약 ' + won(m.avg * m.fx) : '')
        + cell('지금 가치', m.sh > 0 && m.valWon ? won(m.valWon) : '—', m.ccy !== 'KRW' && m.sh > 0 ? px(m.val, m.ccy) : '')
        + cell('손익', isNum(m.plWon) ? wonS(m.plWon) : '—', isNum(m.plp) ? pct(m.plp) + (m.ccy !== 'KRW' ? ' · 환율 변화 포함' : '') : '평균 단가를 적으면 보여요', cls(m.plWon))
        + gain + '</div>';
    }

    /* ── 그림: 주가 위에 내가 사고판 날과 평균 단가 ── */
    function ckey(){ return it.market + ':' + it.tk + '|' + S.rng; }
    function chart(m){
      var s = CH[ckey()], body;
      if (s === undefined) body = '<div class="ms-msg">주가를 받는 중이에요</div>';
      else if (!s || !s.t || s.t.length < 2) body = '<div class="ms-msg">주가 그림을 받지 못했어요. 인터넷이 끊겼거나 이 종목의 시세가 없어요.</div>';
      else body = svg(s, m);
      return '<section class="ms-c ms-ch"><div class="ms-ct"><b>주가와 내가 사고판 날</b><span class="ms-rng">' + RNG.map(function(r){ return '<button type="button" data-m="rng" data-v="' + r[0] + '" class="' + (S.rng === r[0] ? 'on' : '') + '">' + r[1] + '</button>'; }).join('') + '</span></div>'
        + '<div class="ms-plot">' + body + '</div></section>';
    }
    function svg(s, m){
      var n = s.t.length, W = 1000, H = 260, v = s.c, avg = m && m.held && isNum(m.avg) ? m.avg : null, cur = (s.meta && s.meta.cur) || (it.market === 'kr' ? 'KRW' : 'USD');
      if (avg != null && m.ccy !== cur) avg = null;
      var mn = Math.min.apply(null, v), mx = Math.max.apply(null, v), span0 = mx - mn;
      if (avg != null && avg > mn - span0 * 0.6 && avg < mx + span0 * 0.6){ mn = Math.min(mn, avg); mx = Math.max(mx, avg); } else avg = null;
      var pad = (mx - mn) * 0.08 || mx * 0.02 || 1; mn -= pad; mx += pad;
      var X = function(i){ return i / (n - 1) * W; }, Y = function(p){ return H - (p - mn) / (mx - mn) * H; };
      var gmt = (s.meta && s.meta.gmt) || 0, day = function(t){ var d = new Date((t + gmt) * 1000); return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); };
      var days = s.t.map(day), pts = v.map(function(x, i){ return X(i).toFixed(1) + ',' + Y(x).toFixed(1); });
      var dots = [], bi = 0, si = 0;
      trades().slice().reverse().forEach(function(j){
        var a = window.__nnJournal.actionOf(j.action), buy = j.action === 'buy' || j.action === 'add', sell = j.action === 'trim' || j.action === 'sell'; if (!buy && !sell) return;
        var d = String(j.date || ''); if (!d || d < days[0]) return;
        var at = n - 1; for (var i = 0; i < n; i++) if (days[i] >= d){ at = i; break; }
        if (buy) bi++; else si++;
        dots.push('<button type="button" class="ms-dot ' + (buy ? 'b' : 's') + '" data-m="jn" data-id="' + esc(j.id) + '" style="left:' + (X(at) / W * 100).toFixed(2) + '%;top:' + (Y(v[at]) / H * 100).toFixed(2) + '%" title="' + esc(dot(d) + ' ' + a.lb + ' ' + (j.qty ? j.qty + '주' : '') + (j.price ? ' · ' + j.price : '')) + '" aria-label="' + esc(dot(d) + ' ' + a.lb) + '">' + (buy ? '삼' : '팖') + '</button>');
      });
      var ax = [mx - pad, (mx + mn) / 2, mn + pad].map(function(p){ return '<span style="top:' + (Y(p) / H * 100).toFixed(1) + '%">' + px(p, cur) + '</span>'; }).join('');
      var ch = (v[n - 1] / v[0] - 1) * 100;
      return '<div class="ms-in"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="msG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5cc8c0" stop-opacity=".22"/><stop offset="1" stop-color="#5cc8c0" stop-opacity="0"/></linearGradient></defs>'
        + '<path d="M' + pts.join(' L') + ' L' + W + ',' + H + ' L0,' + H + ' Z" fill="url(#msG)"/><polyline points="' + pts.join(' ') + '" fill="none" stroke="#8fe0d9" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>'
        + (avg != null ? '<line x1="0" x2="' + W + '" y1="' + Y(avg).toFixed(1) + '" y2="' + Y(avg).toFixed(1) + '" stroke="rgba(240,237,230,.6)" stroke-width="1" stroke-dasharray="5 5" vector-effect="non-scaling-stroke"/>' : '') + '</svg>'
        + (avg != null ? '<div class="ms-avg" style="top:' + (Y(avg) / H * 100).toFixed(1) + '%">평균 단가 ' + px(avg, cur) + '</div>' : '') + dots.join('') + '</div>'
        + '<div class="ms-ax">' + ax + '</div><div class="ms-xa"><span>' + dot(days[0]) + '</span><span>이 기간 <b class="' + cls(ch) + '">' + pct(ch) + '</b></span><span>' + dot(days[n - 1]) + '</span></div>';
    }

    /* ── 논거 · 매매 · 공부 · 메모 ── */
    function card(t, sub, body, btn){ return '<section class="ms-c"><div class="ms-ct"><b>' + t + '</b>' + (sub ? '<i>' + sub + '</i>' : '') + (btn || '') + '</div>' + body + '</section>'; }
    function convCard(){
      var L = conv(), x = L[0];
      if (!x) return card('왜 샀나', '투자 논거', '<p class="ms-e">아직 논거가 없어요. 왜 믿는지, 무엇이 깨지면 팔지를 적어 두면 흔들릴 때 다시 볼 수 있어요.</p>', '<button type="button" data-m="conv">＋ 논거</button>');
      var s = window.__nnConv.statusOf(x.status), br = (x.breaks || []).slice(0, 2), due = x.nextReview && !/^(broken|closed)$/.test(x.status) && String(x.nextReview) <= today();
      return card('왜 샀나', '투자 논거' + (L.length > 1 ? ' ' + L.length + '개' : ''),
        '<div class="ms-cv" style="--c:' + esc(s.c) + '"><span class="st">' + esc(s.lb) + '</span>' + (due ? '<span class="due">점검할 때가 됐어요 · ' + esc(dot(x.nextReview)) + '</span>' : '')
        + '<div class="t">' + esc(x.title || '제목 없는 논거') + '</div>' + (x.summary ? '<p>' + esc(x.summary) + '</p>' : '')
        + (br.length ? '<div class="br"><span>이러면 판다</span>' + br.map(function(b){ return '<div>' + esc(b) + '</div>'; }).join('') + '</div>' : '') + '</div>',
        '<button type="button" data-m="convgo" data-id="' + esc(x.id) + '">열기</button>');
    }
    function tradeRow(j, G){
      var a = window.__nnJournal.actionOf(j.action), F = window.__nnJnFmt, g = G[j.id], sell = j.action === 'trim' || j.action === 'sell', buy = j.action === 'buy' || j.action === 'add';
      var amt = j.action === 'split' ? '1주가 ' + (j.ratio || '?') + '주로' : F ? F.px(j) : [j.price, j.qty].filter(Boolean).join(' × ');
      return '<button type="button" class="ms-tr" data-m="jn" data-id="' + esc(j.id) + '"><span class="d">' + esc(dot(j.date).slice(2)) + '</span><span class="a ' + (buy ? 'up' : sell ? 'dn' : '') + '">' + esc(a.lb) + '</span><span class="q">' + esc(amt) + '</span>'
        + '<span class="g ' + (g ? cls(g.won) : '') + '">' + (g ? (g.approx ? '약 ' : '') + wonS(g.won) : (j.pos ? '' : (buy || sell) ? '기록만' : '')) + '</span></button>';
    }
    function gainMap(){ var m = {}; if (P()) P().realized(S.tk).forEach(function(g){ m[g.id] = g; }); return m; }
    function tradeCard(all){
      var L = trades(), G = gainMap();
      if (!L.length) return card('무엇을 했나', '매매 기록', '<p class="ms-e">아직 적은 매매가 없어요. 한 번 적으면 수량과 평균 단가, 손익이 자산에도 같이 바뀌어요.</p>', '<button type="button" data-m="trade">＋ 매매 적기</button>');
      return card('무엇을 했나', '매매 기록 ' + L.length + '건', '<div class="ms-trs">' + L.slice(0, all ? 200 : 5).map(function(j){ return tradeRow(j, G); }).join('') + '</div>' + (!all && L.length > 5 ? '<button type="button" class="ms-more" data-m="tab" data-v="all">나머지 ' + (L.length - 5) + '건 더 보기</button>' : ''), '<button type="button" data-m="trade">＋ 매매 적기</button>');
    }
    function studyCard(d){
      var n = d.stk.slice().sort(function(a, b){ return (+b.mtime || 0) - (+a.mtime || 0); })[0];
      if (!n) return card('무엇을 알아냈나', '공부 페이지', '<p class="ms-e">공부 페이지가 아직 없어요. [오늘 이어 쓰기]를 누르면 오늘 날짜와 주가가 붙은 첫 칸이 열려요.</p>', '<button type="button" data-m="day">오늘 이어 쓰기</button>');
      var t = plain(n.content), hs = []; String(n.content || '').replace(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi, function(_, x){ x = plain(x); if (x) hs.push(x); return ''; });
      return card('무엇을 알아냈나', '공부 페이지' + (d.stk.length > 1 ? ' ' + d.stk.length + '편' : ''), '<button type="button" class="ms-pg" data-m="page"><span class="t">' + esc(String(n.title || '').trim() || S.tk + ' 공부 페이지') + '</span>'
        + '<span class="x">' + esc(t.length > 170 ? t.slice(0, 170) + '…' : t || '아직 비어 있어요') + '</span>' + (hs.length ? '<span class="h">' + hs.slice(-4).map(function(h){ return '<i>' + esc(h) + '</i>'; }).join('') + '</span>' : '') + '</button>', '<button type="button" data-m="day">오늘 이어 쓰기</button>');
    }
    function memoCard(){
      var k = it.market + ':' + symOf(it), M = rd(WMEMO, {}) || {}, al = (rd('nn_wl_alert_v1', {}) || {})[k];
      return card('짧은 메모', '관심종목 메모와 같은 칸', '<textarea class="ms-memo" data-k="' + esc(k) + '" placeholder="확인할 것, 실적 발표 때 볼 숫자. 적으면 저절로 저장돼요.">' + esc(M[k] || M[S.tk] || '') + '</textarea>'
        + (al && (al.lo != null || al.hi != null) ? '<p class="ms-al">가격 알림 ' + [al.lo != null ? esc(al.lo) + ' 아래' : '', al.hi != null ? esc(al.hi) + ' 위' : ''].filter(Boolean).join(' · ') + '</p>' : ''));
    }

    /* ── 기록 전부 ── */
    function listCard(t, sub, rows){ return rows.length ? card(t, sub, '<div class="ms-ls">' + rows.join('') + '</div>') : ''; }
    function row(at, a, b, r){ return '<button type="button" class="ms-r" ' + at + '><span class="l"><b>' + a + '</b>' + (b ? '<em>' + b + '</em>' : '') + '</span>' + (r ? '<span class="rt">' + r + '</span>' : '') + '</button>'; }
    function mk(sn){ return esc(sn.pre) + '<mark>' + esc(sn.w) + '</mark>' + esc(sn.post); }
    function allTab(d){
      var h = tradeCard(true), C = window.__nnConv, LB = { books:'책', lexicon:'용어', media:'미디어', economics:'경제', thesis:'논지' };
      h += listCard('투자 논거', conv().length + '개', conv().map(function(x){ var s = C.statusOf(x.status); return row('data-m="convgo" data-id="' + esc(x.id) + '"', esc(x.title || '제목 없는 논거'), esc(x.summary || ''), '<span style="color:' + esc(s.c) + '">' + esc(s.lb) + '</span>'); }));
      h += listCard('공부 페이지', d.stk.length + '편', d.stk.map(function(n){ var t = plain(n.content); return row('data-m="note" data-id="' + esc(n.id) + '"', esc(String(n.title || '').trim() || S.tk + ' 공부 페이지'), esc(t.slice(0, 120)), esc(dot(n.day))); }));
      h += listCard('이 종목이 나온 일기', d.diary.length + '편', d.diary.slice(0, 40).map(function(x){ return row('data-m="diary" data-day="' + esc(x.day) + '" data-id="' + esc(x.n.id) + '"', esc(dot(x.day) || '날짜 없음'), mk(x.sn)); }));
      h += listCard('다른 노트', d.notes.length + '곳', d.notes.slice(0, 40).map(function(x){ return row('data-m="other" data-type="' + esc(x.type) + '" data-id="' + esc(x.n.id) + '"', esc(x.n.title || '제목 없음'), mk(x.sn), esc(LB[x.type] || '')); }));
      var I = d.intel || {}, im = (I.memos || []).slice().reverse(), nw = (I.news || []).slice().reverse();
      if (im.length || nw.length) h += card('예전 리서치 메모', '메모 ' + im.length + ' · 뉴스 ' + nw.length, '<div class="ms-ls">' + im.map(function(m){ return '<div class="ms-r"><span class="l"><em>' + esc(m.text) + '</em></span><span class="rt">' + esc(m.date || '') + '</span></div>'; }).join('')
        + nw.map(function(n){ var u = /^https?:\/\//i.test(n.url || ''); return '<div class="ms-r"><span class="l"><b>' + (u ? '<a href="' + esc(n.url) + '" target="_blank" rel="noopener">' + esc(n.title) + ' ↗</a>' : esc(n.title)) + '</b></span></div>'; }).join('') + '</div>');
      if (d.paper.length) h += card('모의 투자', '', '<div class="ms-ls">' + d.paper.map(function(s){ return '<div class="ms-r"><span class="l"><b>' + esc(s.shares) + '주 · 평균 ' + esc(px(P() ? P().num(s.avgPrice) : +s.avgPrice, s.ccy)) + '</b></span></div>'; }).join('') + '</div>');
      if (d.tb && d.tb.memo) h += card('텐베거 후보 메모', '', '<p class="ms-e">' + esc(d.tb.memo) + '</p>');
      h += listCard('이어 둔 맥락', d.rel.length + '개', d.rel.slice(0, 20).map(function(x, i){ return row('data-m="rel" data-i="' + i + '"', esc(x.target.title), esc(x.memo || ''), esc(x.target.label || '')); }));
      return '<div class="ms-one">' + h + '</div>';
    }

    var data = null;
    function draw(){
      if (!alive()) return; hide();
      var ae = document.activeElement; if (ae && root.contains(ae) && ae.classList.contains('ms-memo') && root.querySelector('.ms-c')) { paintHead(); return; }   /* 메모를 쓰는 동안은 다시 그리지 않는다 */
      it = itemOf(S.tk); data = T() && T().gather ? T().gather(S.tk) : { stk:[], diary:[], notes:[], rel:[], paper:[], intel:null, tb:null };
      var m = mineOf(it);
      var TABS = [['now','한눈에'],['num','숫자와 소식'],['all','기록 전부']];
      root.innerHTML = '<div class="ms-s"><div class="ms-top">' + head(m) + '</div>' + acts() + '<div class="ms-tabs" role="tablist">' + TABS.map(function(t){ return '<button type="button" role="tab" data-m="tab" data-v="' + t[0] + '" aria-selected="' + (S.tab === t[0]) + '" class="' + (S.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div><div class="ms-b">'
        + (S.tab === 'num' ? '<div class="ms-one"><section class="ms-c"><div class="ms-ct"><b>숫자</b><i>지표 · 실적 발표 · 재무제표</i></div><div class="ms-e1"></div></section><section class="ms-c"><div class="ms-ct"><b>소식</b><i>뉴스' + (it.market === 'us' ? ' · 공시' : '') + '</i></div><div class="ms-e2"></div></section></div>'
          : S.tab === 'all' ? allTab(data)
          : '<div class="ms-m0">' + money(m) + '</div><div class="ms-c0">' + chart(m) + '</div><div class="ms-two">' + convCard() + tradeCard() + studyCard(data) + memoCard() + '</div>')
        + foot() + '</div></div>';
      if (S.tab === 'num' && window.__rxFollow && window.__rxFollow.embed){
        var o = { market:it.market, sym:symOf(it) };
        window.__rxFollow.embed(root.querySelector('.ms-e1'), o, 'num'); window.__rxFollow.embed(root.querySelector('.ms-e2'), o, 'feed');
      }
      if (S.tab === 'now') loadChart();
    }
    function foot(){
      return '<div class="ms-ft"><span>다른 화면에서 보기</span>' + (it.study ? '<button type="button" data-m="stock">종목 분석</button>' : '<button type="button" data-m="add">종목 분석에 넣기</button>') + (it.watch ? '<button type="button" data-m="follow">리서치 팔로업</button>' : '') + (it.market === 'us' ? '<button type="button" data-m="co">기업 한 장</button>' : '') + ((it.held || it.sold) ? '<button type="button" data-m="assets">자산</button>' : '') + '<button type="button" data-m="cap">일기에 한 줄</button></div>';
    }
    function paintHead(){
      var m = mineOf(it), a = root.querySelector('.ms-top'), b = root.querySelector('.ms-m0');
      if (a) a.innerHTML = head(m); if (b) b.innerHTML = money(m);
    }
    function paintChart(){ var c = root.querySelector('.ms-c0'); if (c && alive()) c.innerHTML = chart(mineOf(it)); }
    function loadChart(){
      var k = ckey(), D = window.__rxData; if (CH[k] !== undefined) return;
      if (!D || !D.chart){ CH[k] = null; paintChart(); return; }
      D.chart({ market:it.market, sym:symOf(it) }, S.rng).then(function(s){ CH[k] = s || null; }, function(){ CH[k] = null; setTimeout(function(){ if (CH[k] === null) delete CH[k]; }, 60e3); }).then(function(){ if (ckey() === k) paintChart(); });
    }

    function click(e){
      var b = e.target.closest ? e.target.closest('[data-m]') : null; if (!b || !root.contains(b)) return;
      var a = b.getAttribute('data-m'), v = b.getAttribute('data-v'), id = b.getAttribute('data-id'), sw = window.switchPage, ST = window.__nnStocks, K = window.KnowledgeNotes;
      switch (a){
        case 'tab': S.tab = v; draw(); if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block:'start' }); break;
        case 'rng': S.rng = v; paintChart(); loadChart(); break;
        case 'back': if (opt.back) opt.back(); break;
        case 'close': if (opt.close) opt.close(); break;
        case 'trade': if (window.__nnJnEditor) window.__nnJnEditor(null, { asset:S.tk, price:'' }); break;
        case 'jn': gone(function(){ sw('journal'); setTimeout(function(){ if (window.__nnJnOpen) window.__nnJnOpen(id); }, 260); }); break;
        case 'conv': if (window.__nnConvEditor) window.__nnConvEditor(null, { asset:S.tk }); break;
        case 'convgo': gone(function(){ if (window.__nnConvOpen) window.__nnConvOpen(id); }); break;
        case 'day': case 'page':
          if (!ST) break;
          if (!it.study){ gone(function(){ if (ST.addTicker) ST.addTicker(S.tk, it.nm || ''); }); break; }        /* 공부 목록에 없는 종목 — 추가 창이 채워져 열린다 */
          var pg = ST.page(S.tk);
          gone(function(){
            if (pg) ST.openNote(pg.id); else ST.open(S.tk);                                       /* 목록에서 뺀 종목의 페이지도 openNote 가 되살린다 */
            if (a === 'day') setTimeout(function(){ ST.today(S.tk); }, pg ? 900 : 420); else if (!pg) setTimeout(function(){ ST.openPage(S.tk); }, 420);
          }); break;
        case 'add': gone(function(){ if (ST && ST.addTicker) ST.addTicker(S.tk, it.nm || ''); }); break;
        case 'note': gone(function(){ if (ST) ST.openNote(id); }); break;
        case 'stock': gone(function(){ if (ST) ST.open(S.tk); }); break;
        case 'follow': gone(function(){ sw('research'); setTimeout(function(){ var R = window.__nnResearch; if (R && R.setMode) R.setMode('follow'); if (window.__rxFollow) window.__rxFollow.select(it.market + ':' + symOf(it)); }, 260); }); break;
        case 'co': if (window.__nnCompany) window.__nnCompany.open(S.tk, it.nm || ''); break;
        case 'assets': gone(function(){ sw('assets'); setTimeout(function(){ var x = document.querySelector('#asNav .as-navbtn[data-sec="stocks"]'); if (x) x.click(); }, 260); }); break;
        case 'cap': if (window.__nnCapture){ window.__nnCapture.open(); setTimeout(function(){ var ta = document.querySelector('#capOv textarea'); if (ta && !ta.value){ ta.value = S.tk + ' '; try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch(x) {} } }, 80); } break;
        case 'diary': gone(function(){ sw('daily'); var dd = b.getAttribute('data-day'); setTimeout(function(){ try { if (dd && window.__nnDaily) window.__nnDaily.open(dd); else K.select('daily', id); } catch(x) {} }, 220); }); break;
        case 'other': var ty = b.getAttribute('data-type'); gone(function(){ sw(ty); setTimeout(function(){ try { if (ty === 'thesis' && window.ThesisApp) window.ThesisApp.open(id); else K.select(ty, id); } catch(x) {} }, 280); }); break;
        case 'rel': var r = data && data.rel[+b.getAttribute('data-i')]; if (r && r.target && r.target.open) gone(function(){ r.target.open(); }); break;
        case 'watch':
          var F = window.__rxFollow; if (!F) break; var k = it.market + ':' + symOf(it);
          if (it.watch) F.remove(k); else { var q = qOf(it); F.add({ market:it.market, sym:symOf(it), name:it.nm, px:q ? q.p : undefined, src:'mine' }); }
          draw(); if (opt.changed) opt.changed(); break;
      }
    }
    var tm = 0;
    function input(e){
      var t = e.target; if (!t.classList || !t.classList.contains('ms-memo')) return;
      clearTimeout(tm); tm = setTimeout(function(){ save(t); }, 500);
    }
    function save(t){
      var M = rd(WMEMO, {}) || {}, k = t.getAttribute('data-k'), old = k.slice(k.indexOf(':') + 1).toUpperCase(), v = t.value; if ((M[k] || M[old] || '') === (v.trim() ? v : '')) return;
      delete M[old];                                                           /* 시장 이름 없이 적혀 있던 옛 메모는 지금 칸으로 옮긴다 */
      if (v.trim()) M[k] = v; else delete M[k];
      try { localStorage.setItem(WMEMO, JSON.stringify(M)); } catch(x) { toast('메모를 저장하지 못했어요 · 저장 공간을 확인해 주세요', { kind:'del' }); }
    }
    function blur(e){ if (e.target.classList && e.target.classList.contains('ms-memo')){ clearTimeout(tm); save(e.target); } }
    root.addEventListener('click', click); root.addEventListener('input', input); root.addEventListener('focusout', blur);
    draw();
    loadQ([it]).then(function(){ if (alive()) { paintHead(); if (S.tab === 'now') paintChart(); } });
    return {
      tk:function(){ return S.tk; },
      set:function(tk){ var t = root.querySelector('.ms-memo'); if (t){ clearTimeout(tm); save(t); } S.tk = up(tk); it = itemOf(tk); S.tab = S.tab === 'all' ? 'now' : S.tab; draw(); loadQ([it]).then(function(){ if (alive() && S.tk === up(tk)) { paintHead(); if (S.tab === 'now') paintChart(); } }); },
      draw:draw, head:paintHead,
      off:function(){ dead = true; root.removeEventListener('click', click); root.removeEventListener('input', input); root.removeEventListener('focusout', blur); }
    };
  }

  /* ══════════ 화면 '내 종목' ══════════ */
  var G = { flt:'all', q:'', sel:'', mob:'list', sheet:null };
  var FL = [['all','전체'],['held','보유'],['watch','관심'],['study','공부'],['conv','논거'],['sold','다 판']];
  var GN = { held:'보유', watch:'관심', study:'공부', sold:'다 판 종목', etc:'매매 기록만' }, GO = ['held','watch','study','sold','etc'];
  function fit(e, f){ return f === 'all' ? true : f === 'held' ? !!e.held : f === 'watch' ? !!e.watch : f === 'study' ? !!e.study : f === 'conv' ? !!e.conv : f === 'sold' ? e.sold : true; }
  function find(e, q){ q = q.toLowerCase(); return e.tk.toLowerCase().indexOf(q) >= 0 || String(e.nm).toLowerCase().indexOf(q) >= 0; }
  function shown(){
    var L = items().filter(function(e){ return G.q ? find(e, G.q) : fit(e, G.flt); });
    L.forEach(function(e){ e.m = e.held ? mineOf(e) : null; });
    return L.sort(function(a, b){ return GO.indexOf(a.grp) - GO.indexOf(b.grp) || ((b.m && b.m.valWon) || 0) - ((a.m && a.m.valWon) || 0) || a.tk.localeCompare(b.tk); });
  }
  function sumHtml(){
    var L = items().filter(function(e){ return e.held; }), val = 0, pl = 0, day = 0, kn = true, kd = 0;
    L.forEach(function(e){ var m = mineOf(e); if (!m) return; val += m.valWon || 0; if (isNum(m.plWon)) pl += m.plWon; else kn = false; if (isNum(m.day)){ day += m.day; kd++; } });
    var y = today().slice(0, 4), R = P() ? P().sum(P().realized().filter(function(s){ return String(s.date).slice(0, 4) === y; })) : { n:0, won:0 };
    if (!L.length && !R.n) return '';
    var c = function(k, v, s, z){ return '<div><span>' + k + '</span><b class="' + (z || '') + '">' + v + '</b><em>' + (s || '') + '</em></div>'; };
    return c('가진 종목', L.length + '개', '') + c('지금 가치', won(val), '') + c('오늘', kd ? wonS(day) : '—', kd && val - day > 0 ? pct(day / (val - day) * 100) : '시세 받는 중', kd ? cls(day) : '')
      + c('손익', wonS(pl), kn ? (val - pl > 0 ? pct(pl / (val - pl) * 100) : '') : '평균 단가를 적은 종목만', cls(pl)) + c(y + '년에 팔아서 남긴 돈', R.n ? wonS(R.won) : '—', R.n ? R.n + '번' : '아직 없어요', R.n ? cls(R.won) : '');
  }
  function rowHtml(e){
    var q = qOf(e), m = e.m, code = /^\d{6}$/.test(e.tk) && e.nm, tags = [];
    if (e.grp !== 'watch' && e.watch) tags.push('관심'); if (e.grp !== 'study' && e.study) tags.push('공부'); if (e.conv) tags.push('논거');
    var p = q ? q.p : m && m.now, c = q ? q.cur : m && m.ccy;
    return '<button type="button" class="ms-i' + (e.tk === G.sel ? ' on' : '') + '" data-tk="' + esc(e.tk) + '"><span class="a"><b class="' + (code ? 'ko' : '') + '">' + esc(code ? e.nm : e.tk) + '</b><em>' + esc(code ? e.tk : e.nm) + '</em></span>'
      + '<span class="b">' + (p ? px(p, c) : '') + '</span>'
      + '<span class="t">' + (m && m.sh > 0 ? esc(shTxt(m.sh, e.market === 'crypto')) + (isNum(m.plp) ? ' · <u class="' + cls(m.plp) + '">' + pct(m.plp) + '</u>' : '') : esc(tags.join(' · '))) + '</span>'
      + '<span class="c ' + (q ? cls(q.chg) : '') + '">' + (q && q.chg != null ? pct(q.chg) : '') + '</span></button>';
  }
  function listHtml(){
    var L = shown(), h = '', g = '';
    L.forEach(function(e){ if (!G.q && G.flt === 'all' && e.grp !== g){ g = e.grp; h += '<div class="ms-g">' + GN[g] + '</div>'; } h += rowHtml(e); });
    var t = up(G.q);
    if (G.q && ok(G.q) && !L.some(function(e){ return e.tk === t; })) h += '<button type="button" class="ms-i new" data-tk="' + esc(t) + '"><span class="a"><b>' + esc(t) + '</b><em>내 목록에 없는 종목이에요. 눌러서 한 장 열기</em></span></button>';
    if (!L.length && !h) h = '<p class="ms-e">' + (G.q ? '찾는 종목이 없어요.' : G.flt === 'all' ? '아직 종목이 없어요. 위 칸에 티커(예: TSLA)를 적어 보세요.' : '이 칸에 해당하는 종목이 없어요.') + '</p>';
    return h;
  }
  function page(){ return document.getElementById('page-mystock'); }
  function active(){ var p = page(); return !!(p && p.classList.contains('active')); }
  /* ASSETS 의 '금액 가리기'(nn_assets_v1.blur)를 여기서도 따른다 — 켜고 끄는 곳은 ASSETS 하나 */
  function hide(){ var on = !!(rd('nn_assets_v1', {}) || {}).blur; document.documentElement.classList.toggle('ms-hide', on); }
  function paintList(){
    var b = document.getElementById('msList'), s = document.getElementById('msSum'), f = document.getElementById('msFlt'); if (!b) return;
    hide(); var y = b.scrollTop; b.innerHTML = listHtml(); b.scrollTop = y;
    s.innerHTML = sumHtml(); s.hidden = !s.innerHTML;
    var all = items(); f.innerHTML = FL.map(function(x){ var n = all.filter(function(e){ return fit(e, x[0]); }).length; return x[0] !== 'all' && !n ? '' : '<button type="button" data-f="' + x[0] + '" class="' + (G.flt === x[0] && !G.q ? 'on' : '') + '">' + x[1] + ' <i>' + n + '</i></button>'; }).join('');
  }
  function build(){
    var h = document.getElementById('ms-body'); if (!h || h.__ms) return h; h.__ms = 1;
    h.innerHTML = '<div class="ms-sum" id="msSum"></div><div class="ms-w"><aside class="ms-l"><input id="msFind" type="search" placeholder="티커나 이름으로 찾기" autocomplete="off" aria-label="종목 찾기"><div class="ms-flt" id="msFlt"></div><div class="ms-list" id="msList"></div></aside><div class="ms-d" id="msDet"></div></div>';
    h.addEventListener('click', function(e){
      var b = e.target.closest ? e.target.closest('[data-tk],[data-f]') : null; if (!b || document.getElementById('msDet').contains(b)) return;
      if (b.hasAttribute('data-f')){ G.flt = b.getAttribute('data-f'); G.q = ''; document.getElementById('msFind').value = ''; paintList(); return; }
      if (G.q){ G.q = ''; document.getElementById('msFind').value = ''; }        /* 찾아서 골랐으면 목록은 원래대로 */
      select(b.getAttribute('data-tk'), true);
      var on = document.querySelector('#msList .ms-i.on'), L0 = document.getElementById('msList'); if (on && (on.offsetTop < L0.scrollTop || on.offsetTop > L0.scrollTop + L0.clientHeight - 40)) L0.scrollTop = on.offsetTop - 60;
    });
    var f = document.getElementById('msFind');
    f.addEventListener('input', function(){ G.q = f.value.trim(); paintList(); });
    f.addEventListener('keydown', function(e){ if (e.key === 'Enter'){ var b = document.querySelector('#msList .ms-i'); if (b){ e.preventDefault(); b.click(); } } });
    return h;
  }
  function mobCls(){ var b = document.getElementById('ms-body'), w = b && b.querySelector('.ms-w'); if (w){ w.className = 'ms-w mob-' + G.mob; b.classList.toggle('det', G.mob === 'det'); } }
  function select(tk, user){
    G.sel = up(tk); if (user) G.mob = 'det';
    mobCls();
    var det = document.getElementById('msDet');
    if (!G.sheet) G.sheet = Sheet(det, G.sel, { back:function(){ G.mob = 'list'; mobCls(); route(true); var b = document.querySelector('#msList .ms-i.on'); if (b) b.scrollIntoView({ block:'center' }); }, changed:paintList });
    else G.sheet.set(G.sel);
    paintList();
    if (user){ route(true); if (det.getBoundingClientRect().top < 0 || window.innerWidth < 900) det.scrollIntoView({ block:'start' }); }
  }
  function route(push){ if (window.__nnRoute) setTimeout(function(){ window.__nnRoute.sync(!!push); }, 0); }
  function current(){ return active() && G.sel && (G.mob === 'det' || window.innerWidth >= 900) ? G.sel : ''; }
  function render(want){
    if (!build()) return;
    var L = shown();
    if (want){ G.mob = 'det'; }
    var s = want || G.sel || (L[0] && L[0].tk) || '';
    if (s) select(s, false); else { paintList(); document.getElementById('msDet').innerHTML = '<div class="ms-s"><p class="ms-e">왼쪽에서 종목을 고르거나, 티커를 적어 찾아보세요.</p></div>'; }
    refreshQ();
  }
  function refreshQ(){
    if (qBusy || !active() || document.hidden) return;
    qBusy = true; loadQ(items()).then(function(){ qBusy = false; if (!active()) return; paintList(); if (G.sheet) G.sheet.head(); }, function(){ qBusy = false; });
  }
  setInterval(refreshQ, 60e3);
  function open(tk){
    tk = up(tk); if (!tk) return;
    popClose();
    if (active()) { select(tk, true); return; }
    G.want = tk; if (typeof window.switchPage === 'function') window.switchPage('mystock');
  }

  /* 주소로 들어오거나 뒤로 가기 — tk 가 없으면 목록 */
  function go(tk){
    popClose(); tk = up(tk); G.mob = tk ? 'det' : 'list';
    if (active()){ if (tk) select(tk, false); else mobCls(); return; }
    G.want = tk; if (typeof window.switchPage === 'function') window.switchPage('mystock');
  }

  /* ══════════ 다른 화면 위에 뜨는 창 (다른 안) ══════════ */
  var ov = null, ps = null, lastF = null;
  function pop(tk){
    tk = up(tk); if (!tk) return;
    if (ov){ ps.set(tk); ov.scrollTop = 0; return; }
    lastF = document.activeElement;
    ov = document.createElement('div'); ov.id = 'msOv'; ov.innerHTML = '<div class="ms-pop" role="dialog" aria-modal="true" aria-label="종목 한 장"></div>';
    document.body.appendChild(ov);
    ov.addEventListener('mousedown', function(e){ if (e.target === ov) popClose(); });
    ps = Sheet(ov.firstChild, tk, { close:popClose, leave:function(fn){ popClose(); setTimeout(fn, 200); } });
    requestAnimationFrame(function(){ if (ov) ov.classList.add('show'); });
    setTimeout(function(){ var x = ov && ov.querySelector('.ms-x'); if (x) x.focus({ preventScroll:true }); }, 60);
  }
  function popClose(){
    if (!ov) return; var o = ov; ov = null; ps.off(); ps = null; o.classList.remove('show');
    setTimeout(function(){ if (o.parentNode) o.parentNode.removeChild(o); }, 220);
    try { if (lastF && lastF.focus) lastF.focus({ preventScroll:true }); } catch(e) {}
  }
  document.addEventListener('keydown', function(e){ if (ov && e.key === 'Escape' && !document.querySelector('.hub-modal-ov')){ e.preventDefault(); popClose(); } });

  /* ── 바뀌면 다시 ── */
  var t0 = 0;
  function again(){ clearTimeout(t0); t0 = setTimeout(function(){ if (T() && T().refresh) T().refresh(); if (active() && document.getElementById('msList')){ paintList(); if (G.sheet) G.sheet.draw(); } if (ps) ps.draw(); }, 120); }
  ['nn:journal','nn:assets','nn:thesis','nn:sync'].forEach(function(k){ window.addEventListener(k, again); });
  window.addEventListener('storage', function(e){ if (!e || /^nn_(assets|journal|conviction|watchlist|hold|wl_memo)/.test(e.key || '')) again(); });
  document.addEventListener('visibilitychange', function(){ if (!document.hidden) refreshQ(); });

  /* ── 모양 (상징색 옥빛 — 다른 탭과 겹치지 않고, 상승 빨강 · 하락 파랑과도 섞이지 않는다) ── */
  var Z = '#page-mystock ', CSS = [
  '.cove-line.ms-line{background:linear-gradient(90deg,#3fb3aa,transparent)!important}',
  Z + '.as-eyebrow{color:#7fded6!important;text-shadow:0 2px 6px rgba(0,0,0,.9),0 0 16px rgba(63,179,170,.5)!important}',
  Z + '.as-h1{text-shadow:0 0 22px rgba(63,179,170,.3)!important}',
  Z + '.as-hsub{color:rgba(127,222,214,.55)!important}',
  '#nav-mystock,#nav-journal{color:#f8f8fa!important}',
  '#nav-mystock:hover,#nav-mystock.active{color:#7fded6!important;text-shadow:0 0 3px rgba(0,0,0,.85),0 1px 4px rgba(0,0,0,.6),0 0 9px rgba(63,179,170,.8)!important}',
  '#nav-mystock .sh{background:linear-gradient(90deg,transparent,#3fb3aa,transparent)!important}',
  '#nav-journal:hover,#nav-journal.active{color:#d8c3a2!important;text-shadow:0 0 3px rgba(0,0,0,.85),0 1px 4px rgba(0,0,0,.6),0 0 9px rgba(206,188,161,.8)!important}',
  '#nav-journal .sh{background:linear-gradient(90deg,transparent,#c8a87e,transparent)!important}',
  '#ms-body{margin-top:34px;font-family:var(--nn-font);color:var(--nn-ink)}',
  '#ms-body button,.ms-pop button{font-family:inherit;cursor:pointer}',
  '.ms-sum{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:0;margin-bottom:22px;border-radius:18px;background:rgba(10,12,12,.86);border:1px solid rgba(255,255,255,.08)}',
  '.ms-sum[hidden]{display:none}',
  '.ms-sum>div{padding:20px 22px;border-left:1px solid rgba(255,255,255,.07);min-width:0}.ms-sum>div:first-child{border-left:0}',
  '.ms-sum span,.ms-mny span{display:block;font-size:12px;color:var(--nn-ink-3)}',
  '.ms-sum b{display:block;margin-top:8px;font-size:19px;font-weight:700;font-variant-numeric:tabular-nums;letter-spacing:-.01em}',
  '.ms-sum em{display:block;margin-top:4px;min-height:17px;font-style:normal;font-size:12px;color:var(--nn-ink-3);font-variant-numeric:tabular-nums}',
  '.ms-w{display:grid;grid-template-columns:320px minmax(0,1fr);gap:22px;align-items:start}',
  '.ms-l{position:sticky;top:76px;padding:18px 14px 14px;border-radius:18px;background:rgba(10,12,12,.86);border:1px solid rgba(255,255,255,.08)}',
  '#msFind{width:100%;box-sizing:border-box;padding:12px 14px;border-radius:11px;border:1px solid rgba(255,255,255,.13);background:rgba(0,0,0,.35);color:var(--nn-ink);font:500 14px var(--nn-font)}',
  '#msFind:focus{outline:0;border-color:rgba(127,222,214,.6)}',
  '.ms-flt{display:flex;flex-wrap:wrap;gap:6px;margin:14px 0 8px}',
  '.ms-flt button{padding:7px 11px;border-radius:999px;border:1px solid rgba(255,255,255,.1);background:transparent;color:var(--nn-ink-2);font-size:12.5px;font-weight:600}',
  '.ms-flt button i{font-style:normal;color:var(--nn-ink-4);margin-left:2px;font-weight:500}',
  '.ms-flt button.on{background:#7fded6;border-color:#7fded6;color:#06201e}.ms-flt button.on i{color:rgba(6,32,30,.6)}',
  '.ms-list{position:relative;max-height:calc(100vh - 230px);overflow-y:auto;margin:0 -6px;padding:0 6px}',
  '.ms-g{padding:18px 10px 8px;font-size:12px;font-weight:700;color:var(--nn-ink-3)}',
  '.ms-i{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:5px 10px;width:100%;padding:13px 12px;border:0;border-radius:12px;background:transparent;color:inherit;text-align:left}',
  '.ms-i:hover{background:rgba(255,255,255,.045)}.ms-i.on{background:rgba(127,222,214,.1);box-shadow:inset 3px 0 0 #7fded6}',
  '.ms-i .a{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ms-i .a b{font:700 14px Orbitron,var(--nn-font);letter-spacing:.02em}.ms-i .a b.ko{font:700 14.5px var(--nn-font)}',
  '.ms-i .a em{font-style:normal;margin-left:8px;font-size:12.5px;color:var(--nn-ink-3)}',
  '.ms-i .b{text-align:right;font-size:14px;font-weight:600;font-variant-numeric:tabular-nums}.ms-i .c{text-align:right;font-size:12.5px;font-weight:600;font-variant-numeric:tabular-nums}',
  '.ms-i .t{font-size:12.5px;color:var(--nn-ink-3);font-variant-numeric:tabular-nums}.ms-i .t u{text-decoration:none}',
  '.ms-i.new{border:1px dashed rgba(127,222,214,.4);margin-top:8px;grid-template-columns:1fr}.ms-i.new .a{white-space:normal}.ms-i.new em{display:block;margin:5px 0 0}',
  '.ms-s{padding:30px 32px 26px;border-radius:20px;background:rgba(10,12,12,.88);border:1px solid rgba(255,255,255,.08);color:var(--nn-ink);font-family:var(--nn-font)}',
  '.ms-h{display:flex;align-items:flex-start;gap:20px;position:relative}',
  '.ms-id{min-width:0;flex:1}.ms-tk{font:700 32px/1.1 Orbitron,var(--nn-font);letter-spacing:.02em}.ms-nm{margin-top:8px;font-size:15px;color:var(--nn-ink-2)}',
  '.ms-tags{display:flex;gap:6px;margin-top:12px}.ms-tags span{padding:4px 11px;border-radius:999px;font-size:12px;font-weight:600;color:var(--nn-ink-2);border:1px solid rgba(255,255,255,.14)}.ms-tags .on{color:#06201e;background:#7fded6;border-color:#7fded6}',
  '.ms-px{text-align:right;font-variant-numeric:tabular-nums}.ms-px b{display:block;font-size:30px;line-height:1.1;font-weight:700;letter-spacing:-.01em}.ms-px em{display:block;margin-top:6px;font-style:normal;font-size:13px;color:var(--nn-ink-3)}.ms-px span{display:inline-block;margin-top:8px;font-size:14px;font-weight:700}.ms-px i{font-style:normal;margin-left:10px;font-size:12px;color:var(--nn-ink-4)}',
  '.ms-x{flex:none;width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.16);background:transparent;color:var(--nn-ink-2);font-size:15px}.ms-x:hover{color:#fff;border-color:rgba(255,255,255,.4)}',
  '.ms-back{display:none}','#msDet{scroll-margin-top:76px}',
  '.ms-ac{display:flex;flex-wrap:wrap;gap:9px;margin-top:24px}',
  '.ms-ac button,.ms-ct button{padding:11px 17px;border-radius:11px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);color:var(--nn-ink);font-size:13.5px;font-weight:600;white-space:nowrap}',
  '.ms-ac button:hover,.ms-ct button:hover{background:rgba(255,255,255,.1)}.ms-ac .pri{background:#7fded6;border-color:#7fded6;color:#06201e;font-weight:700}.ms-ac .pri:hover{background:#9ae8e1}',
  '.ms-tabs{display:flex;gap:26px;margin:30px 0 24px;border-bottom:1px solid rgba(255,255,255,.1)}',
  '.ms-tabs button{padding:0 2px 14px;margin-bottom:-1px;border:0;border-bottom:2px solid transparent;background:transparent;color:var(--nn-ink-3);font-size:15px;font-weight:600}.ms-tabs button.on{color:var(--nn-ink);border-bottom-color:#7fded6}',
  '.ms-mny{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:22px 18px;margin-bottom:26px}.ms-mny.two{grid-template-columns:repeat(2,minmax(0,1fr))}',
  '.ms-mny b{display:block;margin-top:8px;font-size:18px;font-weight:700;font-variant-numeric:tabular-nums;letter-spacing:-.01em;overflow-wrap:anywhere}.ms-mny em{display:block;margin-top:5px;font-style:normal;font-size:12px;line-height:1.5;color:var(--nn-ink-3);font-variant-numeric:tabular-nums}',
  '.ms-c{padding:22px 24px;border-radius:16px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.07);min-width:0}',
  '.ms-ct{display:flex;align-items:center;gap:10px;margin-bottom:16px;min-height:34px}.ms-ct b{font-size:15.5px;font-weight:700;white-space:nowrap}.ms-ct i{font-style:normal;font-size:12.5px;color:var(--nn-ink-3);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ms-ct>button{margin-left:auto;padding:8px 13px;font-size:12.5px;border-radius:10px}',
  '.ms-rng{margin-left:auto;display:flex;gap:4px}.ms-ct .ms-rng button{padding:7px 11px;border:0;background:transparent;color:var(--nn-ink-3);font-size:12.5px;border-radius:9px}.ms-ct .ms-rng button.on{background:rgba(127,222,214,.16);color:#a9ece6}',
  '.ms-plot{position:relative;height:290px;padding:6px 78px 32px 0;box-sizing:border-box}.ms-in{position:relative;height:100%}.ms-in svg{display:block;width:100%;height:100%;overflow:visible}',
  '.ms-msg{display:grid;place-items:center;height:100%;font-size:13.5px;color:var(--nn-ink-3);text-align:center;padding-left:78px}',
  '.ms-ax{position:absolute;right:0;top:6px;bottom:32px;width:70px}.ms-ax span{position:absolute;right:0;transform:translateY(-50%);font-size:12px;color:var(--nn-ink-3);font-variant-numeric:tabular-nums}',
  '.ms-xa{position:absolute;left:0;right:78px;bottom:0;display:flex;justify-content:space-between;font-size:12px;color:var(--nn-ink-3);font-variant-numeric:tabular-nums}',
  '.ms-avg{position:absolute;left:0;transform:translateY(-130%);font-size:12px;font-weight:600;color:var(--nn-ink-2);background:rgba(10,12,12,.7);padding:1px 6px;border-radius:6px;pointer-events:none}',
  '.ms-dot{position:absolute;transform:translate(-50%,-50%);width:26px;height:26px;padding:0;border-radius:50%;border:2px solid #0c0e0e;color:#fff;font-size:11px;font-weight:800;line-height:1;z-index:1}.ms-dot.b{background:var(--nn-up)}.ms-dot.s{background:var(--nn-dn)}.ms-dot:hover,.ms-dot:focus{z-index:2;outline:2px solid rgba(255,255,255,.7)}',
  '.ms-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;margin-top:18px}.ms-one{display:grid;gap:18px}',
  '.ms-e{margin:0;font-size:13.5px;line-height:1.75;color:var(--nn-ink-3)}',
  '.ms-cv .st{display:inline-block;padding:4px 11px;border-radius:999px;font-size:12px;font-weight:700;color:var(--c);border:1px solid var(--c)}.ms-cv .due{margin-left:10px;font-size:12.5px;font-weight:600;color:var(--nn-warn)}.ms-cv .t{margin-top:13px;font-size:16px;font-weight:700;line-height:1.5}.ms-cv p{margin:6px 0 0;font-size:13.5px;line-height:1.7;color:var(--nn-ink-2)}',
  '.ms-cv .br{margin-top:16px;padding-left:14px;border-left:2px solid var(--c)}.ms-cv .br span{font-size:12px;font-weight:700;color:var(--nn-ink-3)}.ms-cv .br div{margin-top:6px;font-size:13.5px;line-height:1.6}',
  '.ms-tr{display:grid;grid-template-columns:66px 62px minmax(0,1fr) auto;gap:8px;align-items:center;width:100%;padding:12px 2px;border:0;border-top:1px solid rgba(255,255,255,.07);background:transparent;color:inherit;text-align:left;font-size:13.5px;font-variant-numeric:tabular-nums}.ms-tr:first-child{border-top:0}.ms-tr:hover{background:rgba(255,255,255,.04)}.ms-tr .d{color:var(--nn-ink-3)}.ms-tr .a{font-weight:700}.ms-tr .g{font-weight:700}.ms-tr .g:not(.up):not(.dn){font-weight:500;font-size:12px;color:var(--nn-ink-4)}',
  '.ms-more{width:100%;margin-top:10px;padding:11px;border-radius:10px;border:1px solid rgba(255,255,255,.1);background:transparent;color:var(--nn-ink-2);font-size:13px}',
  '.ms-pg{display:block;width:100%;padding:0;border:0;background:transparent;color:inherit;text-align:left}.ms-pg .t{display:block;font-size:15px;font-weight:700}.ms-pg:hover .t{text-decoration:underline;text-underline-offset:4px}.ms-pg .x{display:block;margin-top:8px;font-size:13.5px;line-height:1.75;color:var(--nn-ink-2)}.ms-pg .h{display:flex;flex-wrap:wrap;gap:6px;margin-top:14px}.ms-pg .h i{font-style:normal;font-size:12px;padding:4px 10px;border-radius:8px;background:rgba(255,255,255,.06);color:var(--nn-ink-2)}',
  '.ms-memo{width:100%;box-sizing:border-box;min-height:104px;padding:13px 14px;border-radius:11px;border:1px solid rgba(255,255,255,.12);background:rgba(0,0,0,.3);color:var(--nn-ink);font:400 13.5px/1.7 var(--nn-font);resize:vertical}.ms-memo:focus{outline:0;border-color:rgba(127,222,214,.6)}.ms-al{margin:10px 0 0;font-size:12.5px;color:var(--nn-ink-3)}',
  '.ms-ls{display:block}.ms-r{display:flex;align-items:flex-start;gap:14px;width:100%;box-sizing:border-box;padding:13px 2px;border:0;border-top:1px solid rgba(255,255,255,.07);background:transparent;color:inherit;text-align:left}.ms-r:first-child{border-top:0}button.ms-r:hover{background:rgba(255,255,255,.04)}.ms-r .l{flex:1;min-width:0}.ms-r b{display:block;font-size:14px;font-weight:600;line-height:1.6}.ms-r em{display:block;font-style:normal;font-size:13px;line-height:1.7;color:var(--nn-ink-3);overflow-wrap:anywhere}.ms-r mark{background:rgba(127,222,214,.18);color:#a9ece6;border-radius:3px;padding:0 2px}.ms-r .rt{flex:none;font-size:12.5px;color:var(--nn-ink-3)}.ms-r a{color:#a9ece6}',
  '.ms-ft{display:flex;flex-wrap:wrap;align-items:center;gap:8px 18px;margin-top:26px;padding-top:20px;border-top:1px solid rgba(255,255,255,.08);font-size:13px;color:var(--nn-ink-4)}.ms-ft button{padding:4px 0;border:0;background:transparent;color:var(--nn-ink-2);font-size:13px;text-decoration:underline;text-decoration-color:rgba(255,255,255,.25);text-underline-offset:4px}.ms-ft button:hover{color:#fff}',
  '.ms-s .up,.ms-sum .up,.ms-i .up{color:var(--nn-up)!important}.ms-s .dn,.ms-sum .dn,.ms-i .dn{color:var(--nn-dn)!important}',
  /* MACRO 종목 창의 단추 */
  '.wd-sheet{display:block;width:100%;padding:14px 16px;border-radius:12px;cursor:pointer;text-align:left;font:700 14px var(--nn-font);color:#a9ece6;background:rgba(127,222,214,.1);border:1px solid rgba(127,222,214,.45)}.wd-sheet span{display:block;margin-top:5px;font-weight:500;font-size:12.5px;color:rgba(240,237,230,.6)}.wd-sheet:hover{background:rgba(127,222,214,.18)}',
  '.ms-hide .ms-sum b,.ms-hide .ms-mny b,.ms-hide .ms-mny em,.ms-hide .ms-i .t,.ms-hide .ms-tr .q,.ms-hide .ms-tr .g,.ms-hide .ms-avg{filter:blur(8px)}',
  /* 끼워 온 팔로업 자료 — 형광 연두 대신 이 화면의 옥빛 */
  '.fu-emb .fu-kpi{grid-template-columns:repeat(auto-fill,minmax(190px,1fr));margin-top:0}.fu-emb .fu-fin tr.grp td{color:#7fded6}.fu-emb .fu-er{border-color:rgba(127,222,214,.24);background:rgba(127,222,214,.04)}.fu-emb .fu-qb .c i{background:linear-gradient(180deg,#7fded6,rgba(127,222,214,.35))}.fu-emb .fu-qb .c i.last{background:linear-gradient(180deg,#fff,#7fded6)}.fu-emb .fu-flg a.e b{color:#7fded6}.fu-emb .fu-flg{margin-top:14px}',
  '#msOv{position:fixed;inset:0;z-index:var(--nn-z-sheet,2900000);overflow-y:auto;overscroll-behavior:contain;padding:5vh 18px 40px;background:rgba(4,4,6,.66);-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px);opacity:0;transition:opacity .2s ease}#msOv.show{opacity:1}',
  '.ms-pop{width:min(980px,100%);margin:0 auto}.ms-pop .ms-s{background:#0d1010;box-shadow:var(--nn-shadow-lg)}',
  '@media (max-width:1180px){.ms-w{grid-template-columns:280px minmax(0,1fr)}.ms-mny{grid-template-columns:repeat(3,minmax(0,1fr))}.ms-sum{grid-template-columns:repeat(3,minmax(0,1fr))}.ms-sum>div:nth-child(4){border-left:0}.ms-two{grid-template-columns:1fr}}',
  '@media (max-width:899px){#ms-body.det .ms-sum{display:none}.ms-w{grid-template-columns:minmax(0,1fr)}.ms-l{position:static}.ms-list{max-height:none}.ms-w.mob-list .ms-d{display:none}.ms-w.mob-det .ms-l{display:none}.ms-w.mob-det .ms-back{display:block}.ms-w:not(.mob-det) .ms-d{display:none}',
  '  .ms-back{position:absolute;left:0;top:-2px;padding:6px 0;border:0;background:transparent;color:var(--nn-ink-2);font-size:14px}.ms-w.mob-det .ms-h{padding-top:42px}}',
  '@media (max-width:640px){.ms-s{padding:22px 18px 20px;border-radius:16px}.ms-tk{font-size:25px}.ms-px b{font-size:23px}.ms-px i{display:block;margin:5px 0 0}.ms-sum{grid-template-columns:repeat(2,minmax(0,1fr))}.ms-sum>div{padding:15px 16px;border-left:0}.ms-sum b{font-size:16.5px}.ms-sum>div:last-child{grid-column:1/-1}.ms-mny{grid-template-columns:repeat(2,minmax(0,1fr))}',
  '  .ms-c{padding:18px 16px}.ms-ch .ms-ct{flex-wrap:wrap}.ms-rng{margin-left:0}.ms-plot{height:230px;padding-right:0}.ms-ax{width:auto}.ms-ax span{background:rgba(10,12,12,.6);padding:0 4px;border-radius:4px}.ms-xa{right:0}.ms-msg{padding-left:0}.ms-ac button{flex:1 1 40%;padding:13px 10px}.ms-tr{grid-template-columns:62px minmax(0,1fr) auto;gap:4px 10px}.ms-tr .d{grid-row:1/3;align-self:start;padding-top:1px}.ms-tr .q{grid-column:2;grid-row:2;color:var(--nn-ink-2)}.ms-tr .g{grid-column:3;grid-row:1/3}.ms-ax span:nth-child(2){display:none}.ms-sum em{min-height:0}#msOv{padding:0}}',
  '@media (prefers-reduced-motion:reduce){#msOv{transition:none}}'
  ].join('\n');
  var st = document.createElement('style'); st.id = 'nnMineCss'; st.textContent = CSS; (document.head || document.documentElement).appendChild(st);

  window.__nnMine = { open:open, go:go, pop:pop, close:popClose, current:current, items:items, refresh:again, sheet:Sheet, render:function(){ var w = G.want; G.want = ''; render(w); },
                      list:function(){ G.mob = 'list'; } };
})();
