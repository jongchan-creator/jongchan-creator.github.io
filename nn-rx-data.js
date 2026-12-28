/* ══════════════════════════════════════════════════════════════════
   NEWNORMAL — 리서치 자료 엔진 (nn-rx-data.js)   2026-11-30 · §11-R 리서치 탭 개편
   발굴(갈래 4개) · 팔로업 데스크가 쓰는 숫자를 '믿을 만한 원본'에서 받아 계산한다.

   원본 (모두 회장님 Worker v17 을 거친다 — 브라우저는 SEC 를 직접 부를 수 없다: SEC 문서 'CORS 미지원')
     · 주가      Yahoo v8 차트 — 수정 주가(배당 · 분할 반영) · 거래량 · 배당 · 분할 기록       /hist
     · 재무      SEC EDGAR XBRL 원본 — frames(같은 기간 모든 회사) · companyfacts(한 회사 전부) /sec
     · 공시      SEC EDGAR 제출 목록(submissions — SEC 문서: 1초 안팎으로 갱신)               /sec
     · 실시간    지금 MACRO 관심종목이 쓰는 /quote (Yahoo · 네이버 · CryptoCompare)
     · 선택      /yq · /yh (Yahoo 시가총액 · 실적 발표일 · ETF 보유) — 막히면 SEC 숫자로 계산
   숫자 원칙
     · 이 파일은 숫자를 지어내지 않는다. 자료가 없으면 null → 화면은 '자료 부족'
     · 같은 기간 숫자가 여러 번 공시되면(정정) 가장 늦게 낸 값 (SEC frames 규칙도 'last filed')
     · 기간 길이를 확인한다(연간 300~400일 · 분기 70~110일) — fy/fp 칸은 '공시한 해'라 기간 판단에 쓰지 않는다
     · 주당 숫자(EPS · 주식 수)는 주식 분할 전후로 기준이 달라 5년 비교에 쓰지 않는다
     · 시가총액 = 주가 × SEC 발행주식수(분할 뒤면 비율만큼 고침). 10-Q 를 내는 회사만 — ADR(해외 기업)은 주식 비율이 달라 Yahoo 값이 있을 때만
     · 재무 숫자는 정기 보고서(10-K · 10-Q · 20-F · 40-F)에서만 — 위임장(DEF 14A)의 순이익은 쓰지 않는다 (v2 · 2026-11-30 실제 숫자 대조로 찾음)
     · 연간 숫자는 회사마다 '가장 최근 10-K' 회계연도 (6 · 9월 결산 회사는 기준 해보다 한 해 뒤일 수 있다 — cfyOf)
   자동 갱신 — 기억(IndexedDB 'nn_rx')에 받은 시각을 같이 적고, 오래되면 다시 받는다
     월봉 12시간 · 일봉 45분 · 재무 frames 1~2일(옛 기간 14일) · 순이익 확인 7일(새 10-K 가 나오면 바로) · 공시 목록 30분 · 실시간 시세 1분
   window.__rxData = { … }  (아래 맨 끝)
   로딩: … → nn-masters.js → nn-rx-data.js → nn-research.js → nn-follow.js → nn-notes.js
   ══════════════════════════════════════════════════════════════════ */
(function(root){
  'use strict';
  if (root.__rxData) return;
  var DAY = 864e5, HOUR = 3600e3;

  /* ── 기본 도우미 ── */
  function lsGet(k, d){ try { var s = root.localStorage.getItem(k); if (s == null) return d; var v = JSON.parse(s); return v == null ? d : v; } catch(e){ return d; } }
  function lsSet(k, v){ try { root.localStorage.setItem(k, JSON.stringify(v)); return true; } catch(e){ return false; } }
  function W(){ try { return (root.localStorage.getItem('nn_worker_url') || '').trim().replace(/\/+$/, ''); } catch(e){ return ''; } }
  function isNum(v){ return typeof v === 'number' && isFinite(v); }
  function uniq(a){ var s = {}, o = []; (a || []).forEach(function(x){ if (x && !s[x]){ s[x] = 1; o.push(x); } }); return o; }
  function chunk(a, n){ var o = []; for (var i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; }
  function pad2(n){ return (n < 10 ? '0' : '') + n; }
  function todayStr(){ var d = new Date(); return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()); }

  /* ── 기억 (IndexedDB · 안 되면 메모리만) ── */
  var DBN = 'nn_rx', ST = 'kv', dbp = null, MEM = {}, INF = {};
  function db(){
    if (dbp) return dbp;
    dbp = new Promise(function(res){
      try {
        if (!root.indexedDB){ res(null); return; }
        var rq = root.indexedDB.open(DBN, 1);
        rq.onupgradeneeded = function(){ try { rq.result.createObjectStore(ST); } catch(e){} };
        rq.onsuccess = function(){ res(rq.result); };
        rq.onerror = function(){ res(null); };
        rq.onblocked = function(){ res(null); };
      } catch(e){ res(null); }
    });
    return dbp;
  }
  function cget(k){
    if (MEM[k]) return Promise.resolve(MEM[k]);
    return db().then(function(d){
      if (!d) return null;
      return new Promise(function(res){
        try {
          var rq = d.transaction(ST, 'readonly').objectStore(ST).get(k);
          rq.onsuccess = function(){ var v = rq.result || null; if (v) MEM[k] = v; res(v); };
          rq.onerror = function(){ res(null); };
        } catch(e){ res(null); }
      });
    });
  }
  function cset(k, v){
    var rec = { at: Date.now(), v: v };
    MEM[k] = rec;
    return db().then(function(d){
      if (!d) return;
      return new Promise(function(res){
        try { var tx = d.transaction(ST, 'readwrite'); tx.objectStore(ST).put(rec, k); tx.oncomplete = function(){ res(); }; tx.onerror = function(){ res(); }; tx.onabort = function(){ res(); }; }
        catch(e){ res(); }
      });
    });
  }
  /* 오래된 기억 지우기 (60일) — 하루 한 번 */
  function cprune(){
    var last = lsGet('nn_rx_prune_v1', 0);
    if (Date.now() - last < DAY) return;
    lsSet('nn_rx_prune_v1', Date.now());
    db().then(function(d){
      if (!d) return;
      try {
        var os = d.transaction(ST, 'readwrite').objectStore(ST);
        var rq = os.openCursor();
        rq.onsuccess = function(){ var c = rq.result; if (!c) return; try { if (!c.value || Date.now() - c.value.at > 60 * DAY) c.delete(); } catch(e){} c.continue(); };
      } catch(e){}
    });
  }
  /* 기억에 있고 ttl 안이면 그대로, 아니면 loader. 받기에 실패하면 옛 값(_stale 표시) */
  function cached(key, ttl, loader){
    if (INF[key]) return INF[key];
    var p = cget(key).then(function(c){
      if (c && Date.now() - c.at < ttl) return c.v;
      return loader().then(function(v){ cset(key, v); return v; }, function(e){
        if (c && c.v){ try { c.v._stale = c.at; } catch(x){} return c.v; }
        throw e;
      });
    });
    INF[key] = p;
    var done = function(){ delete INF[key]; };
    p.then(done, done);
    return p;
  }
  function cachedAt(key){ var m = MEM[key]; return m ? m.at : 0; }

  /* ── 받기 ── */
  function getJSON(u, ms){
    var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var to = setTimeout(function(){ try { if (ctl) ctl.abort(); } catch(e){} }, ms || 30000);
    return fetch(u, ctl ? { signal: ctl.signal } : undefined).then(function(r){
      clearTimeout(to);
      return r.text().then(function(t){
        var j = null; try { j = JSON.parse(t); } catch(e){}
        if (!r.ok){ var err = new Error((j && j.error) || ('http_' + r.status)); err.status = r.status; err.body = j; throw err; }
        if (j == null){ var e2 = new Error('bad_json'); e2.status = r.status; throw e2; }
        return j;
      });
    }, function(e){
      clearTimeout(to);
      var err = new Error(e && e.name === 'AbortError' ? 'timeout' : 'network'); err.status = 0; throw err;
    });
  }
  function getText(u, ms){
    var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var to = setTimeout(function(){ try { if (ctl) ctl.abort(); } catch(e){} }, ms || 30000);
    return fetch(u, ctl ? { signal: ctl.signal } : undefined).then(function(r){
      clearTimeout(to);
      if (!r.ok){ var err = new Error('http_' + r.status); err.status = r.status; throw err; }
      return r.text();
    }, function(){ clearTimeout(to); var err = new Error('network'); err.status = 0; throw err; });
  }
  /* 동시에 n 개까지만 (SEC 는 초당 10회 규칙 — 3개씩이면 넉넉히 아래) */
  function limiter(n){
    var q = [], act = 0;
    function next(){
      if (act >= n || !q.length) return;
      act++;
      var it = q.shift();
      var fin = function(){ act--; next(); };
      Promise.resolve().then(it.fn).then(function(v){ fin(); it.res(v); }, function(e){ fin(); it.rej(e); });
    }
    return function(fn){ return new Promise(function(res, rej){ q.push({ fn: fn, res: res, rej: rej }); next(); }); };
  }
  var limY = limiter(3), limS = limiter(3);

  /* Worker 가 v17 인지(주소 목록) — 6시간 기억 */
  var probeP = null, probeW = '';
  function probe(force){
    var w = W();
    if (!w) return Promise.resolve({ url: '', v: 0, eps: {}, err: 'no_worker' });
    if (probeP && !force && probeW === w) return probeP;
    var c = lsGet('nn_rx_probe_v1', null);
    probeW = w;
    if (!force && c && c.url === w && Date.now() - c.at < 6 * HOUR && c.v >= 17){ probeP = Promise.resolve(c); return probeP; }   /* 옛 Worker 는 기억하지 않는다 — 바꿔 붙이면 바로 알아본다 */
    probeP = getJSON(w + '/', 12000).then(function(j){
      var o = { url: w, v: j.v || 0, eps: {}, secUa: !!j.secUa, at: Date.now() };
      (j.endpoints || []).forEach(function(e){ o.eps[e] = 1; });
      lsSet('nn_rx_probe_v1', o);
      return o;
    }, function(){ return { url: w, v: 0, eps: {}, err: 'unreachable', at: Date.now() }; });
    return probeP;
  }

  /* ════════════════ 주가 기록 (Yahoo /hist) ════════════════ */
  /* 줄 하나의 날짜 — 봉의 시각(자정 · 장 시작)에 거래소 시차 + 6시간을 더해 날짜를 읽는다(서머타임 1시간 차이에도 날짜가 안 바뀌게) */
  function barDate(ts, gmt){ var d = new Date((ts + (gmt || 0) + 21600) * 1000); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; }
  function timeDate(ts, gmt){ var d = new Date((ts + (gmt || 0)) * 1000); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; }

  /* /hist 한 종목 → 정리: 시간순 · 같은 날(월봉은 같은 달) 두 줄이면 뒤의 것 · 수정 종가 빈칸은 가까운 줄의 비율로 */
  function normSeries(x, iv){
    var m = x.meta || {}, gmt = m.gmt || 0, n = (x.t || []).length;
    var idx = []; for (var k = 0; k < n; k++){ if (isNum(x.c[k]) && isNum(x.t[k])) idx.push(k); }
    idx.sort(function(p, q){ return x.t[p] - x.t[q]; });
    var keyOf = function(ts){ var d = barDate(ts, gmt); return iv === '1mo' ? d.y * 100 + d.m : (iv === '1d' || iv === '1wk') ? d.y * 10000 + d.m * 100 + d.d : ts; };
    var o = { meta: m, iv: iv, t: [], c: [], a: [], h: [], l: [], v: [], div: x.div || [], spl: x.spl || [] }, lastKey = null;
    idx.forEach(function(k){
      var key = keyOf(x.t[k]);
      var row = [x.t[k], x.c[k], isNum(x.a && x.a[k]) ? x.a[k] : null, isNum(x.h && x.h[k]) ? x.h[k] : null, isNum(x.l && x.l[k]) ? x.l[k] : null, isNum(x.v && x.v[k]) ? x.v[k] : null];
      if (key === lastKey && o.t.length){
        var j = o.t.length - 1;
        o.t[j] = row[0]; o.c[j] = row[1]; o.a[j] = row[2]; o.v[j] = row[5];
        if (row[3] != null) o.h[j] = (o.h[j] == null) ? row[3] : Math.max(o.h[j], row[3]);
        if (row[4] != null) o.l[j] = (o.l[j] == null) ? row[4] : Math.min(o.l[j], row[4]);
      } else { o.t.push(row[0]); o.c.push(row[1]); o.a.push(row[2]); o.h.push(row[3]); o.l.push(row[4]); o.v.push(row[5]); }
      lastKey = key;
    });
    /* 수정 종가가 빈 줄 — 가장 가까운 줄의 (수정 종가 ÷ 종가) 비율을 곱한다. 하나도 없으면 종가 그대로(adjMissing 표시) */
    var anyA = o.a.some(function(v){ return v != null; });
    if (!anyA){ o.a = o.c.slice(); o.adjMissing = 1; }
    else {
      for (var i = 0; i < o.a.length; i++){
        if (o.a[i] != null) continue;
        var f = null;
        for (var dlt = 1; dlt < o.a.length && f == null; dlt++){
          if (i + dlt < o.a.length && o.a[i + dlt] != null && o.c[i + dlt]) f = o.a[i + dlt] / o.c[i + dlt];
          else if (i - dlt >= 0 && o.a[i - dlt] != null && o.c[i - dlt]) f = o.a[i - dlt] / o.c[i - dlt];
        }
        o.a[i] = f == null ? o.c[i] : o.c[i] * f;
      }
    }
    return o;
  }
  function hkey(s, r, i){ return 'h1:' + r + ':' + i + ':' + s; }
  function histSize(r, i){ return i === '1mo' ? 20 : i === '1wk' ? 10 : (i === '1d' && /^(5y|10y|max)$/.test(r)) ? 4 : i === '1d' ? 10 : 5; }
  /* hist(['AAPL',…], '10y', '1mo', ttl, onProg) → { AAPL: series|null } — 기억 먼저, 모자란 것만 받는다 */
  function hist(syms, r, i, ttl, onProg){
    syms = uniq((syms || []).map(function(s){ return String(s || '').trim().toUpperCase(); }).filter(function(s){ return /^[A-Z0-9.\-^=]{1,20}$/.test(s); }));
    var out = {}, need = [], w = W();
    return Promise.all(syms.map(function(s){
      return cget(hkey(s, r, i)).then(function(c){
        if (c && c.v && Date.now() - c.at < ttl) out[s] = c.v;
        else { need.push(s); if (c && c.v){ out[s] = c.v; out[s]._stale = c.at; } }
      });
    })).then(function(){
      if (!need.length || !w){ if (onProg) onProg(syms.length, syms.length); return out; }
      var done = syms.length - need.length, errs = 0, retry = [];
      if (onProg) onProg(done, syms.length);
      /* 한 묶음 받기 — Yahoo 가 잠깐 막은(429 · 5xx · 연결) 종목은 retry 로 모아 한 번 더 */
      var getBatch = function(b, second){
        return limY(function(){ return getJSON(w + '/hist?s=' + encodeURIComponent(b.join(',')) + '&r=' + r + '&i=' + i, 40000); }).then(function(j){
          var d = (j && j.data) || {};
          b.forEach(function(s){
            var x = d[s];
            if (x && x.ok && x.t && x.t.length){ var ser = normSeries(x, i); out[s] = ser; cset(hkey(s, r, i), ser); }
            else {
              if (!second && x && /^(http_429|http_5\d\d|fetch)$/.test(String(x.error || ''))) retry.push(s);
              else if (!out[s]) out[s] = null;
            }
          });
        }, function(e){ if (!second){ Array.prototype.push.apply(retry, b); } else errs++; if (e && e.status === 404) out._noHist = 1; })
          .then(function(){ if (!second){ done += b.length; if (onProg) onProg(done, syms.length); } });
      };
      return Promise.all(chunk(need, histSize(r, i)).map(function(b){ return getBatch(b, false); })).then(function(){
        if (!retry.length) return;
        return new Promise(function(res){ setTimeout(res, 1500); }).then(function(){ return Promise.all(chunk(retry, 5).map(function(b){ return getBatch(b, true); })); });
      }).then(function(){
        var failed = need.filter(function(s){ return !out[s] || out[s]._stale; }).length;
        if (failed) out._failed = failed;
        if (errs) out._errs = errs;
        return out;
      });
    });
  }

  /* ════════════════ 계산 (순수 함수 — 시험 p12 가 숫자로 확인) ════════════════ */
  var M = {};
  M.barDate = barDate; M.timeDate = timeDate;
  M.ym = function(y, m){ return y * 12 + (m - 1); };
  /* 월봉 → [{y,m,a,c,t,partial}] — 이번 달(거래소 시각 기준)은 아직 끝나지 않은 달 */
  M.months = function(s){
    if (!s || !s.t || !s.t.length) return [];
    var gmt = (s.meta && s.meta.gmt) || 0, lastT = s.t[s.t.length - 1];
    var nowT = (s.meta && isNum(s.meta.pxT)) ? Math.max(s.meta.pxT, lastT) : lastT;
    var nl = timeDate(nowT, gmt), out = [];
    for (var k = 0; k < s.t.length; k++){
      var p = barDate(s.t[k], gmt);
      out.push({ y: p.y, m: p.m, a: s.a[k], c: s.c[k], t: s.t[k], partial: (p.y === nl.y && p.m === nl.m) });
    }
    return out;
  };
  M.lastPoint = function(s){
    if (!s || !s.t || !s.t.length) return null;
    var k = s.t.length - 1, t = s.t[k];
    if (s.meta && isNum(s.meta.pxT) && s.meta.pxT > t) t = s.meta.pxT;
    return { a: s.a[k], c: s.c[k], t: t };
  };
  /* 연평균 수익률: 'years'년 전 달의 월말 수정 종가 → 지금. 실제 날수로 나눈다 */
  M.cagrM = function(ms, years, last){
    if (!ms || !ms.length || !last || !(last.a > 0)) return null;
    var cur = ms[ms.length - 1], want = M.ym(cur.y, cur.m) - years * 12, base = null;
    for (var k = ms.length - 1; k >= 0; k--){ var ix = M.ym(ms[k].y, ms[k].m); if (ix === want){ base = ms[k]; break; } if (ix < want) break; }
    if (!base || base.partial || !(base.a > 0)) return null;
    var tBase = Date.UTC(base.y, base.m, 0) / 1000 + 72000;          /* 그 달 마지막 날 20:00 UTC(≈ 뉴욕 장 마감) */
    var yrs = (last.t - tBase) / (365.25 * 86400);
    if (!(yrs > years - 0.15)) return null;
    /* pv: 배당을 뺀 주가만(Yahoo 차트 · 분할만 반영한 종가) — 비교용 */
    var pv = (base.c > 0 && last.c > 0) ? Math.pow(last.c / base.c, 1 / yrs) - 1 : null;
    return { v: Math.pow(last.a / base.a, 1 / yrs) - 1, pv: pv, cum: last.a / base.a - 1, yrs: yrs, from: { y: base.y, m: base.m, a: base.a, c: base.c }, to: { t: last.t, a: last.a, c: last.c } };
  };
  /* 달력 연도 수익률(12월 말 → 12월 말) */
  M.calYears = function(ms, lastY, n){
    var dec = {};
    (ms || []).forEach(function(x){ if (x.m === 12 && !x.partial && x.a > 0) dec[x.y] = x.a; });
    var out = [];
    for (var y = lastY - n + 1; y <= lastY; y++){ var a0 = dec[y - 1], a1 = dec[y]; out.push({ y: y, r: (a0 > 0 && a1 > 0) ? a1 / a0 - 1 : null }); }
    return out;
  };
  /* 끝난 달 n 개의 월간 수익률 — 중간에 빠진 달이 있으면 null */
  M.mRets = function(ms, n){
    var c = (ms || []).filter(function(x){ return !x.partial && x.a > 0; });
    if (c.length < n + 1) return null;
    var out = [];
    for (var k = c.length - n; k < c.length; k++){
      var p0 = c[k - 1], p1 = c[k];
      if (M.ym(p1.y, p1.m) - M.ym(p0.y, p0.m) !== 1) return null;
      out.push({ y: p1.y, m: p1.m, r: p1.a / p0.a - 1 });
    }
    return out;
  };
  M.mean = function(a){ if (!a.length) return null; var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s / a.length; };
  M.std = function(a){ var n = a.length; if (n < 2) return null; var mu = M.mean(a), v = 0; for (var i = 0; i < n; i++) v += (a[i] - mu) * (a[i] - mu); return Math.sqrt(v / (n - 1)); };
  /* 변동성(연) — 월간 수익률 표준편차 × √12 (모닝스타 방식) */
  M.volM = function(ms, n){ var r = M.mRets(ms, n); if (!r) return null; var sd = M.std(r.map(function(x){ return x.r; })); return sd == null ? null : sd * Math.sqrt(12); };
  M.upMonths = function(ms, n){ var r = M.mRets(ms, n); if (!r) return null; return { up: r.filter(function(x){ return x.r > 0; }).length, n: n }; };
  /* 최대 낙폭 — 'months'개월 전 달 말부터 지금까지 월말 수정 종가의 고점 대비 최저 */
  M.mddM = function(ms, months){
    if (!ms || ms.length < 2) return null;
    var cur = ms[ms.length - 1], want = M.ym(cur.y, cur.m) - months;
    var pts = ms.filter(function(x){ return M.ym(x.y, x.m) >= want && x.a > 0; });
    if (!pts.length || M.ym(pts[0].y, pts[0].m) !== want || pts[0].partial) return null;
    var peak = pts[0], mdd = 0, pk = null, tr = null;
    pts.forEach(function(x){ if (x.a > peak.a) peak = x; var dd = x.a / peak.a - 1; if (dd < mdd){ mdd = dd; pk = peak; tr = x; } });
    return { v: mdd, peak: pk ? { y: pk.y, m: pk.m } : null, trough: tr ? { y: tr.y, m: tr.m } : null };
  };
  /* 샤프 비율 — (월 초과수익 평균 × 12) ÷ (월 초과수익 표준편차 × √12). 무위험 = 그 달 3개월 국채(연 %, FRED TB3MS) */
  M.sharpeM = function(ms, n, rf){
    var r = M.mRets(ms, n); if (!r || !rf) return null;
    var ex = [];
    for (var k = 0; k < r.length; k++){ var v = rf[r[k].y + '-' + pad2(r[k].m)]; if (!isNum(v)) return null; ex.push(r[k].r - v / 100 / 12); }
    var mu = M.mean(ex), sd = M.std(ex);
    if (!sd) return null;
    return (mu * 12) / (sd * Math.sqrt(12));
  };
  /* 배당을 준 달력 연도가 lastY 부터 거꾸로 몇 해 이어지나 */
  M.divYears = function(s, lastY){
    if (!s || !s.t || !s.t.length) return null;
    var gmt = (s.meta && s.meta.gmt) || 0, yrs = {};
    (s.div || []).forEach(function(d){ if (d && isNum(d[0]) && d[1] > 0) yrs[barDate(d[0], gmt).y] = 1; });
    var first = barDate(s.t[0], gmt).y, n = 0;
    for (var y = lastY; y >= first; y--){ if (yrs[y]) n++; else break; }
    return { n: n, capped: n > 0 && (lastY - n + 1) <= first };
  };
  /* ── 일봉 ── */
  M.sma = function(arr, n, end){ end = end == null ? arr.length : end; if (end < n) return null; var s = 0; for (var k = end - n; k < end; k++){ if (!isNum(arr[k])) return null; s += arr[k]; } return s / n; };
  /* RSI 14 — 웰스 와일더 방식(첫 14일 단순 평균 → 이후 지수 평활) */
  M.rsi = function(cl, n){
    n = n || 14;
    if (!cl || cl.length < n + 1) return null;
    var g = 0, l = 0, k, d;
    for (k = 1; k <= n; k++){ d = cl[k] - cl[k - 1]; if (d > 0) g += d; else l -= d; }
    g /= n; l /= n;
    for (k = n + 1; k < cl.length; k++){ d = cl[k] - cl[k - 1]; g = (g * (n - 1) + (d > 0 ? d : 0)) / n; l = (l * (n - 1) + (d < 0 ? -d : 0)) / n; }
    if (l === 0) return g === 0 ? 50 : 100;
    return 100 - 100 / (1 + g / l);
  };
  /* n개월 수익률(수정 종가) — 마지막 봉 날짜에서 달력으로 n개월 전 그날(없으면 그 전 거래일) */
  M.retD = function(s, months){
    if (!s || !s.t || s.t.length < 2) return null;
    var gmt = (s.meta && s.meta.gmt) || 0, k = s.t.length - 1, ld = barDate(s.t[k], gmt);
    var ty = ld.y, tm = ld.m - months; while (tm <= 0){ tm += 12; ty--; }
    var dim = new Date(Date.UTC(ty, tm, 0)).getUTCDate(), key = ty * 10000 + tm * 100 + Math.min(ld.d, dim), base = -1;
    for (var j = k - 1; j >= 0; j--){ var p = barDate(s.t[j], gmt); if (p.y * 10000 + p.m * 100 + p.d <= key){ base = j; break; } }
    if (base < 0) return null;
    var pb = barDate(s.t[base], gmt), gap = (Date.UTC(ty, tm - 1, Math.min(ld.d, dim)) - Date.UTC(pb.y, pb.m - 1, pb.d)) / DAY;
    if (gap > 10) return null;                                        /* 그 무렵 자료가 비어 있으면 계산하지 않는다 */
    var a0 = s.a[base], a1 = s.a[k];
    return (a0 > 0 && a1 > 0) ? { v: a1 / a0 - 1, from: s.t[base] } : null;
  };
  /* 52주 고가 · 저가(장중) — 최근 252거래일 */
  M.range52 = function(s){
    if (!s || !s.t || !s.t.length) return null;
    var k = s.t.length, n = Math.min(252, k), hi = -Infinity, lo = Infinity;
    for (var j = k - n; j < k; j++){ var h = isNum(s.h[j]) ? s.h[j] : s.c[j], l = isNum(s.l[j]) ? s.l[j] : s.c[j]; if (h > hi) hi = h; if (l < lo) lo = l; }
    return isFinite(hi) && isFinite(lo) ? { hi: hi, lo: lo, n: n } : null;
  };
  /* 거래대금 = 종가 × 거래량 — 최근 20일 평균 ÷ 최근 1년 평균 */
  M.turnover = function(s){
    if (!s || !s.t || s.t.length < 60) return null;
    var dv = [];
    for (var j = 0; j < s.t.length; j++) dv.push(isNum(s.v[j]) && isNum(s.c[j]) ? s.c[j] * s.v[j] : null);
    var avg = function(n){ var a = dv.slice(-n).filter(isNum); return a.length >= n * 0.8 ? M.mean(a) : null; };
    var d20 = avg(20), dy = avg(Math.min(252, dv.length));
    return (d20 != null && dy) ? { r: d20 / dy, d20: d20, dy: dy } : null;
  };
  /* 변동성(1년) — 일간 수익률 표준편차 × √252 */
  M.volD = function(s, n){
    n = n || 252;
    if (!s || !s.t || s.t.length < Math.min(n, 120) + 1) return null;
    var k = s.t.length, from = Math.max(1, k - n), r = [];
    for (var j = from; j < k; j++){ var a0 = s.a[j - 1], a1 = s.a[j]; if (a0 > 0 && a1 > 0) r.push(a1 / a0 - 1); }
    if (r.length < 100) return null;
    return M.std(r) * Math.sqrt(252);
  };
  /* 최대 낙폭(일간 종가) — 최근 years 년 */
  M.mddD = function(s, years){
    if (!s || !s.t || s.t.length < 20) return null;
    var k = s.t.length, t0 = s.t[k - 1] - years * 365.25 * 86400, from = 0;
    while (from < k && s.t[from] < t0) from++;
    if (from >= k - 1) return null;
    var peak = s.a[from], pkT = s.t[from], mdd = 0, at = null, pAt = null;
    for (var j = from; j < k; j++){ if (s.a[j] > peak){ peak = s.a[j]; pkT = s.t[j]; } var dd = s.a[j] / peak - 1; if (dd < mdd){ mdd = dd; at = s.t[j]; pAt = pkT; } }
    return { v: mdd, peakT: pAt, troughT: at, full: s.t[0] <= t0 + 7 * 86400 };
  };
  /* 분할 비율 — date(YYYY-MM-DD) 뒤에 있었던 분할을 모두 곱한다 */
  M.splitFactor = function(spl, dateStr){
    var t0 = Date.parse(dateStr + 'T23:59:59Z') / 1000, f = 1;
    if (!isFinite(t0)) return 1;
    (spl || []).forEach(function(x){ if (x && x[0] > t0 && x[1] > 0 && x[2] > 0) f *= x[1] / x[2]; });
    return f;
  };
  M.splitBetween = function(spl, aStr, bStr){
    var ta = Date.parse(aStr + 'T00:00:00Z') / 1000, tb = Date.parse(bStr + 'T23:59:59Z') / 1000;
    return (spl || []).some(function(x){ return x && x[0] > ta && x[0] <= tb && x[1] > 0 && x[2] > 0 && x[1] !== x[2]; });
  };
  /* 작은 그래프용 — 월봉 끝 61개(5년 + 이번 달) 수정 종가 */
  M.sparkM = function(ms, n){ n = n || 61; return (ms || []).slice(-n).map(function(x){ return x.a; }).filter(isNum); };

  /* ════════════════ SEC (재무 · 공시) ════════════════ */
  var S = {};
  /* 기준 회계연도: 4월부터는 지난해(12월 결산 10-K 마감 3월 말), 그 전엔 재작년 */
  S.fyBase = function(d){ d = d || new Date(); var y = d.getUTCFullYear(), m = d.getUTCMonth() + 1; return m >= 4 ? y - 1 : y - 2; };
  /* 기준 분기: 10-Q 마감(분기 끝 40~45일) 뒤. 4분기는 10-K 에 분기 숫자가 따로 없어 건너뛴다 */
  S.qBase = function(d){
    d = d || new Date();
    var y = d.getUTCFullYear(), md = (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
    if (md >= 1115) return { y: y, q: 3 };
    if (md >= 815) return { y: y, q: 2 };
    if (md >= 515) return { y: y, q: 1 };
    return { y: y - 1, q: 3 };
  };
  S.qAdd = function(Q, n){ var i = Q.y * 4 + (Q.q - 1) + n; return { y: Math.floor(i / 4), q: (i % 4 + 4) % 4 + 1 }; };
  S.perA = function(y){ return 'CY' + y; };
  S.perQ = function(Q){ return 'CY' + Q.y + 'Q' + Q.q; };
  S.perI = function(Q){ return 'CY' + Q.y + 'Q' + Q.q + 'I'; };
  S.days = function(a, b){ return (Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / DAY; };
  /* 날짜에서 가장 가까운 분기 말 (SEC 의 시점 frames 가 이렇게 묶는다 — 예: 7월 31일 표지 주식 수 → CY…Q2I) */
  S.nearestQ = function(ds){
    var t = Date.parse(ds + 'T00:00:00Z'); if (!isFinite(t)) return null;
    var y = new Date(t).getUTCFullYear(), best = null, bd = Infinity;
    [y - 1, y, y + 1].forEach(function(yy){
      [[3, 31], [6, 30], [9, 30], [12, 31]].forEach(function(e, i){ var dd = Math.abs(Date.UTC(yy, e[0] - 1, e[1]) - t); if (dd < bd){ bd = dd; best = { y: yy, q: i + 1 }; } });
    });
    return best;
  };
  S.secTk = function(t){ return String(t || '').toUpperCase().replace(/[.\/ ]/g, '-'); };
  S.cik10 = function(c){ return ('0000000000' + String(c).replace(/\D/g, '')).slice(-10); };
  S.accUrl = function(cik, accn){ var a = String(accn || ''); if (!a) return ''; return 'https://www.sec.gov/Archives/edgar/data/' + parseInt(cik, 10) + '/' + a.replace(/-/g, '') + '/' + a + '-index.htm'; };

  var REV = ['Revenues', 'RevenueFromContractWithCustomerExcludingAssessedTax', 'RevenueFromContractWithCustomerIncludingAssessedTax'];
  var CAPEX = ['PaymentsToAcquirePropertyPlantAndEquipment', 'PaymentsToAcquireProductiveAssets'];
  S.REV = REV;
  /* 정기 보고서(사업 · 분기 보고서와 그 정정) — 재무 숫자는 이 서류에서만 쓴다.
     위임장(DEF 14A · DEF 14C)의 '보수와 성과' 표도 순이익을 XBRL 로 적는데, 10-K 보다 늦게 내서 SEC 가 '가장 나중 숫자'로 고른다.
     대개 10-K 와 같지만(반올림), 비지배지분이 있는 회사는 연결 순이익을 적어 크게 다르다(2026-11-30 확인: LNG 2025 — 10-K 53.3억 달러 · 위임장 67.9억).
     8-K(사업부 재작성 등)도 빼고 원래 공시 숫자를 쓴다 */
  var PERIODIC = /^(10-K|10-Q|10-KT|10-QT|20-F|40-F|6-K)(\/A)?$/;
  S.PERIODIC = PERIODIC;

  /* SEC 상장사 목록: 티커 → [CIK, 이름] — 7일 기억 */
  function tickerMap(){
    return cached('sec:tk1', 7 * DAY, function(){
      return limS(function(){ return getJSON(W() + '/sec?p=' + encodeURIComponent('files/company_tickers.json'), 60000); }).then(function(j){
        var m = {}, n = 0;
        Object.keys(j || {}).forEach(function(k){ var o = j[k]; if (o && o.ticker && o.cik_str != null){ var t = String(o.ticker).toUpperCase(); if (!m[t]){ m[t] = [o.cik_str, String(o.title || '')]; n++; } } });
        if (n < 1000) throw new Error('tickers_format');
        return m;
      });
    });
  }

  function fr(tag, per, unit, tx){ return { tx: tx || 'us-gaap', tag: tag, unit: unit || 'USD', per: per }; }
  function fid(f){ return f.tx + '/' + f.tag + '/' + f.unit + '/' + f.per; }
  function frameTtl(per){ var y = parseInt(per.slice(2, 6), 10), fy = S.fyBase(); return y < fy ? 14 * DAY : (per.length === 6 ? 2 * DAY : DAY); }
  /* frames 한 장 → { by: { cik: [값, 끝, 시작, 공시번호] }, n } — 그 기간에 그 항목을 낸 회사가 없으면 SEC 가 404 → 빈 장 */
  function loadFrame(f){
    return cached('f1:' + fid(f), frameTtl(f.per), function(){
      return limS(function(){ return getJSON(W() + '/sec?p=' + encodeURIComponent('api/xbrl/frames/' + fid(f) + '.json'), 60000); }).then(function(j){
        var by = {}, n = 0;
        (j.data || []).forEach(function(d){ if (d && d.cik != null && isNum(d.val)){ by[d.cik] = [d.val, d.end || '', d.start || '', d.accn || '']; n++; } });
        return { n: n, by: by, per: f.per };
      }, function(e){ if (e && e.status === 404) return { n: 0, by: {}, per: f.per, none: 1 }; throw e; });
    });
  }
  function loadFrames(list, F, onProg, errs){
    var todo = list.filter(function(f){ return !F[fid(f)]; }), done = 0;
    if (onProg) onProg(0, todo.length);
    return Promise.all(todo.map(function(f){
      return loadFrame(f).then(function(fx){ F[fid(f)] = fx; }, function(e){ F[fid(f)] = { n: 0, by: {}, per: f.per, err: 1 }; if (errs) errs.push((e && e.message) || 'sec_error'); })
        .then(function(){ done++; if (onProg) onProg(done, todo.length); });
    }));
  }
  /* 한 값 꺼내기 */
  function fv(F, tag, per, cik, unit, tx){
    var f = F[(tx || 'us-gaap') + '/' + tag + '/' + (unit || 'USD') + '/' + per];
    var x = f && f.by[cik];
    if (!x) return null;
    /* 기간 길이 확인(시작일이 있을 때) — 연간 300~400일 · 분기 70~110일 */
    if (x[2] && x[1]){ var dd = S.days(x[2], x[1]); if (per.length === 6 ? (dd < 300 || dd > 400) : (/Q\dI?$/.test(per) && !/I$/.test(per) && (dd < 70 || dd > 110))) return null; }
    return { v: x[0], end: x[1], start: x[2], accn: x[3], tag: tag, per: per };
  }
  function sameEnd(a, b){ return !!(a && b && Math.abs(S.days(a.end, b.end)) <= 7); }
  /* 매출: 회사마다 항목 이름이 달라 — 기간을 가장 많이 덮는 항목 하나를 고르고(같으면 Revenues 먼저) 빈 기간만 다른 항목으로 채운다 */
  function revPick(F, cik, pers){
    var best = null, bestN = 0;
    REV.forEach(function(t){ var vals = pers.map(function(p){ return fv(F, t, p, cik); }), n = vals.filter(Boolean).length; if (n > bestN){ best = { tag: t, vals: vals }; bestN = n; } });
    if (!best) return null;
    if (bestN < pers.length){
      var mixed = false;
      best.vals = best.vals.map(function(x, i){ if (x) return x; for (var k = 0; k < REV.length; k++){ var y = fv(F, REV[k], pers[i], cik); if (y){ mixed = true; return y; } } return null; });
      best.mixed = mixed;
    }
    return best;
  }
  S.cagrF = function(a, b){
    if (!a || !b || !(a.v > 0) || !(b.v > 0)) return null;
    var yrs = S.days(a.end, b.end) / 365.25;
    if (!(yrs > 0.5)) return null;
    return Math.pow(b.v / a.v, 1 / yrs) - 1;
  };
  function capexOf(F, per, cik, ref){ for (var k = 0; k < CAPEX.length; k++){ var x = fv(F, CAPEX[k], per, cik); if (x && (!ref || sameEnd(x, ref))) return x; } return null; }

  /* 기준에 필요한 frames 목록 — 연간 기간은 한 해 뒤 것도 같이 받는다(회사마다 최근 회계연도가 한 해 뒤일 수 있어서 — cfyOf) */
  function framesFor(needs, ctx){
    var fy = ctx.fy, Q = ctx.Q, Qp = ctx.Qp, Q4 = ctx.Q4, L = [];
    function add(tag, per, unit, tx){
      L.push(fr(tag, per, unit, tx));
      if (/^CY\d{4}$/.test(per)) L.push(fr(tag, S.perA(parseInt(per.slice(2), 10) + 1), unit, tx));
    }
    function revA(y){ REV.forEach(function(t){ add(t, S.perA(y)); }); }
    function revQ(q){ REV.forEach(function(t){ add(t, S.perQ(q)); }); }
    var y;
    if (needs.rev5){ revA(fy); revA(fy - 5); }
    if (needs.rev3){ revA(fy); revA(fy - 3); }
    if (needs.streak){ var sn = Math.max(1, Math.min(5, isNum(needs.streak) ? needs.streak : 3)); for (y = fy - sn; y <= fy; y++) revA(y); }   /* 기준 n년이면 n+1 개 기간만 */
    if (needs.revq || needs.accel){ revQ(Q); revQ(Q4); }
    if (needs.accel || needs.r40){ revA(fy); revA(fy - 1); }
    if (needs.gm){ revA(fy); add('GrossProfit', S.perA(fy)); add('CostOfRevenue', S.perA(fy)); add('CostOfGoodsAndServicesSold', S.perA(fy)); }
    if (needs.opm || needs.opmup){ revA(fy); add('OperatingIncomeLoss', S.perA(fy)); }
    if (needs.opmup){ revA(fy - 1); add('OperatingIncomeLoss', S.perA(fy - 1)); }
    if (needs.ni5){ add('NetIncomeLoss', S.perA(fy)); add('NetIncomeLoss', S.perA(fy - 5)); }
    if (needs.roe) add('NetIncomeLoss', S.perA(fy));
    if (needs.fcf5){ for (y = fy - 4; y <= fy; y++){ add('NetCashProvidedByUsedInOperatingActivities', S.perA(y)); CAPEX.forEach(function(t){ add(t, S.perA(y)); }); } }
    if (needs.fcf1 || needs.runway || needs.r40){ add('NetCashProvidedByUsedInOperatingActivities', S.perA(fy)); CAPEX.forEach(function(t){ add(t, S.perA(fy)); }); }
    if (needs.runway){ add('CashAndCashEquivalentsAtCarryingValue', S.perI(Q)); add('CashAndCashEquivalentsAtCarryingValue', S.perI(Qp)); add('CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents', S.perI(Q)); }
    if (needs.debt){ [Q, Qp].forEach(function(q){ add('Liabilities', S.perI(q)); add('StockholdersEquity', S.perI(q)); }); }
    if (needs.shares || needs.psr){
      [S.qAdd(Q, 1), Q, Qp].forEach(function(q){ add('EntityCommonStockSharesOutstanding', S.perI(q), 'shares', 'dei'); });
      [Q, Qp].forEach(function(q){ add('WeightedAverageNumberOfDilutedSharesOutstanding', S.perQ(q), 'shares'); });
    }
    if (needs.psr) revA(fy);
    if (needs.dil){ add('WeightedAverageNumberOfDilutedSharesOutstanding', S.perA(fy), 'shares'); add('WeightedAverageNumberOfDilutedSharesOutstanding', S.perA(fy - 1), 'shares'); }
    var seen = {};
    return L.filter(function(f){ var k = fid(f); if (seen[k]) return false; seen[k] = 1; return true; });
  }
  /* 회사별 '최근 회계연도' — 기준 해(fy) 다음 해 frames 에 연간 숫자가 있으면(6월 · 9월 결산처럼 다음 10-K 를 이미 낸 회사) 그 해를 쓴다.
     SEC 는 연간 숫자를 가장 가까운 달력 연도에 묶는다 — 2025-07-01~2026-06-30 → CY2026 · 2025-10-01~2026-09-30 → CY2026 (2026-11-30 PH · COR 로 확인).
     1~3월에는 12월 결산 회사도 10-K 를 내는 대로 새 해로 넘어간다 */
  var ANCHOR = REV.concat(['NetCashProvidedByUsedInOperatingActivities', 'OperatingIncomeLoss', 'GrossProfit', 'NetIncomeLoss']);
  function cfyOf(F, cik, fy){
    var nx = S.perA(fy + 1);
    for (var i = 0; i < ANCHOR.length; i++){
      var a = fv(F, ANCHOR[i], nx, cik);
      if (!a) continue;
      var b = fv(F, ANCHOR[i], S.perA(fy), cik);
      if (!b || a.end > b.end) return fy + 1;
    }
    return fy;
  }
  /* 회사의 최근 회계연도 끝날 — 매출 · 순이익 · 영업현금흐름 가운데 있는 것 */
  function fyEndOf(F, cik, fy){
    var p = S.perA(fy), tags = REV.concat(['NetIncomeLoss', 'NetCashProvidedByUsedInOperatingActivities', 'OperatingIncomeLoss']);
    for (var i = 0; i < tags.length; i++){ var x = fv(F, tags[i], p, cik); if (x && x.end) return x.end; }
    return '';
  }
  /* ROE 의 자기자본 — 각 회사의 결산일에 가장 가까운 분기 시점 frames 만 받는다 (세 번째 인자: ctx 또는 기준 해 숫자) */
  function roeEqFrames(F, ciks, ctx){
    var fy0 = typeof ctx === 'number' ? ctx : ctx.fy, set = {};
    ciks.forEach(function(c){
      var end = fyEndOf(F, c, cfyOf(F, c, fy0));
      if (!end) return;
      var q = S.nearestQ(end); if (q) set[S.perI(q)] = 1;
    });
    return Object.keys(set).map(function(p){ return fr('StockholdersEquity', p); });
  }
  /* 결산일의 자기자본(frames) — 끝날이 ±7일 안일 때만 */
  function eqAt(F, cik, end){
    var q = S.nearestQ(end), eq = q ? fv(F, 'StockholdersEquity', S.perI(q), cik) : null;
    return (eq && Math.abs(S.days(eq.end, end)) <= 7) ? eq : null;
  }

  /* 한 회사의 재무 지표 (frames 에서) — 값마다 근거(항목 · 기간 · 공시번호)를 같이 */
  function fundOne(F, cik, needs, ctx){
    var o = { src: {} }, fy = cfyOf(F, cik, ctx.fy), rp = null, R = function(){ return null; }, y;
    o.fy = fy; o.fyEnd = fyEndOf(F, cik, fy);
    var wantRev = needs.rev5 || needs.rev3 || needs.streak || needs.accel || needs.r40 || needs.psr || needs.gm || needs.opm || needs.opmup;
    if (wantRev){
      var pers = []; for (y = fy - 5; y <= fy; y++) pers.push(S.perA(y));
      rp = revPick(F, cik, pers);
      if (rp){
        R = function(yy){ return rp.vals[yy - (fy - 5)] || null; };
        o.revTag = rp.tag; o.revMixed = !!rp.mixed;
        if (R(fy)){ o.rev = R(fy).v; o.src.rev = R(fy); }
        if (needs.rev5){ o.rev5 = S.cagrF(R(fy - 5), R(fy)); if (o.rev5 != null) o.src.rev5 = [R(fy - 5), R(fy)]; }
        if (needs.rev3){ o.rev3 = S.cagrF(R(fy - 3), R(fy)); if (o.rev3 != null) o.src.rev3 = [R(fy - 3), R(fy)]; }
        if (needs.streak && R(fy)){
          var k = 0, open = false;
          for (y = fy; y > fy - 5; y--){ var a = R(y), b = R(y - 1); if (!a || !b || !(b.v > 0)){ open = true; break; } if (a.v > b.v) k++; else break; }
          o.streak = k; o.streakOpen = open;                            /* open: 자료가 끊겨 멈춤(감소로 멈춘 게 아님) */
        }
        if (R(fy) && R(fy - 1) && R(fy - 1).v > 0){ var gy = S.days(R(fy - 1).end, R(fy).end); if (gy > 330 && gy < 400) o.revY = R(fy).v / R(fy - 1).v - 1; }
      }
    }
    if (needs.revq || needs.accel){
      var qp = revPick(F, cik, [S.perQ(ctx.Q4), S.perQ(ctx.Q)]);
      if (qp && qp.vals[0] && qp.vals[1] && qp.vals[0].v > 0){
        var dd = S.days(qp.vals[0].end, qp.vals[1].end);
        if (dd > 330 && dd < 400){ o.revq = qp.vals[1].v / qp.vals[0].v - 1; o.src.revq = [qp.vals[0], qp.vals[1]]; }
      }
      if (needs.accel && o.revq != null && o.revY != null) o.accel = o.revq > o.revY;
    }
    if (needs.gm && o.src.rev && o.rev > 0){
      var gp = fv(F, 'GrossProfit', S.perA(fy), cik), rv = o.src.rev;
      if (gp && sameEnd(gp, rv)){ o.gm = gp.v / rv.v; o.src.gm = gp; }
      else {
        var cr = fv(F, 'CostOfRevenue', S.perA(fy), cik); if (!(cr && sameEnd(cr, rv))) cr = fv(F, 'CostOfGoodsAndServicesSold', S.perA(fy), cik);
        if (cr && sameEnd(cr, rv)){ o.gm = (rv.v - cr.v) / rv.v; o.src.gm = cr; o.gmCalc = 1; }
      }
      if (o.gm != null && (o.gm > 1.0001 || o.gm < -5)){ o.gm = null; o.src.gm = null; }
    }
    if ((needs.opm || needs.opmup) && o.src.rev && o.rev > 0){
      var oi = fv(F, 'OperatingIncomeLoss', S.perA(fy), cik);
      if (oi && sameEnd(oi, o.src.rev)){ o.opm = oi.v / o.rev; o.src.opm = oi; }
      if (needs.opmup && o.opm != null){
        var oi0 = fv(F, 'OperatingIncomeLoss', S.perA(fy - 1), cik), r0 = R(fy - 1);
        if (oi0 && r0 && r0.v > 0 && sameEnd(oi0, r0)){ o.opm0 = oi0.v / r0.v; o.opmup = o.opm > o.opm0; }
      }
    }
    /* 순이익(ROE · 순이익 5년) — frames 값은 위임장 숫자일 수 있어 '미리 보기'다. 후보는 screenStocks 가 정기 보고서 숫자로 다시 계산한다(niVerify) */
    if (needs.ni5 || needs.roe) o.niF = fv(F, 'NetIncomeLoss', S.perA(fy), cik);
    if (needs.ni5){
      var n1 = o.niF, n0 = fv(F, 'NetIncomeLoss', S.perA(fy - 5), cik);
      o.ni5 = S.cagrF(n0, n1);
      if (n1 && n0 && (n0.v <= 0 || n1.v <= 0)) o.ni5Neg = 1;
      if (o.ni5 != null) o.src.ni5 = [n0, n1];
    }
    if (needs.roe){
      var ni = o.niF, eq = ni ? eqAt(F, cik, ni.end) : null;
      if (ni && eq){ if (eq.v > 0) o.roe = ni.v / eq.v; else o.roeNeg = 1; o.src.roe = [ni, eq]; }
    }
    if (needs.fcf5){
      var pos = 0, have = 0;
      for (y = fy - 4; y <= fy; y++){
        var ocf = fv(F, 'NetCashProvidedByUsedInOperatingActivities', S.perA(y), cik), cx = ocf ? capexOf(F, S.perA(y), cik, ocf) : null;
        if (ocf && cx){ have++; if (ocf.v - cx.v > 0) pos++; }
      }
      o.fcfPos = pos; o.fcfHave = have;
    }
    if (needs.fcf1 || needs.runway || needs.r40){
      var ocf1 = fv(F, 'NetCashProvidedByUsedInOperatingActivities', S.perA(fy), cik), cx1 = ocf1 ? capexOf(F, S.perA(fy), cik, ocf1) : null;
      if (ocf1 && cx1){ o.fcf = ocf1.v - cx1.v; o.src.fcf = [ocf1, cx1]; }
    }
    if (needs.runway && o.fcf != null){
      if (o.fcf >= 0) o.runway = Infinity;
      else {
        var cash = fv(F, 'CashAndCashEquivalentsAtCarryingValue', S.perI(ctx.Q), cik) || fv(F, 'CashAndCashEquivalentsAtCarryingValue', S.perI(ctx.Qp), cik) || fv(F, 'CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents', S.perI(ctx.Q), cik);
        if (cash && cash.v >= 0){ o.runway = cash.v / (-o.fcf); o.src.cash = cash; }
      }
    }
    if (needs.r40 && o.revY != null && o.fcf != null && o.rev > 0) o.r40 = o.revY * 100 + o.fcf / o.rev * 100;
    if (needs.debt){
      [ctx.Q, ctx.Qp].some(function(qq){
        var li = fv(F, 'Liabilities', S.perI(qq), cik), e2 = fv(F, 'StockholdersEquity', S.perI(qq), cik);
        if (li && e2 && li.end === e2.end){ if (e2.v > 0) o.debt = li.v / e2.v; else o.debtNeg = 1; o.src.debt = [li, e2]; return true; }
        return false;
      });
    }
    if (needs.shares || needs.psr){
      var wad = fv(F, 'WeightedAverageNumberOfDilutedSharesOutstanding', S.perQ(ctx.Q), cik, 'shares') || fv(F, 'WeightedAverageNumberOfDilutedSharesOutstanding', S.perQ(ctx.Qp), cik, 'shares');
      o.tenQ = !!wad;                                                   /* 분기 숫자를 낸다 = 10-Q 를 내는 회사(해외 20-F 는 분기 XBRL 이 없다) */
      if (wad && wad.v > 0) o.wad = wad;
      var deis = [S.perI(S.qAdd(ctx.Q, 1)), S.perI(ctx.Q), S.perI(ctx.Qp)].map(function(p){ return fv(F, 'EntityCommonStockSharesOutstanding', p, cik, 'shares', 'dei'); }).filter(function(x){ return x && x.v > 0; });
      deis.sort(function(a, b){ return a.end < b.end ? 1 : a.end > b.end ? -1 : 0; });
      if (deis[0] && S.days(deis[0].end, ctx.today) < 270) o.dei = deis[0];
    }
    if (needs.dil){
      var w1 = fv(F, 'WeightedAverageNumberOfDilutedSharesOutstanding', S.perA(fy), cik, 'shares'), w0 = fv(F, 'WeightedAverageNumberOfDilutedSharesOutstanding', S.perA(fy - 1), cik, 'shares');
      if (w1 && w0 && w0.v > 0) o.dilRaw = [w0, w1];
    }
    return o;
  }
  /* 시가총액 = 주가 × 주식 수(분할 뒤면 고침). 표지 주식 수(dei)가 희석 가중평균과 25% 넘게 다르면(한 종류만 적은 경우 등) 가중평균 */
  S.mcapOf = function(fd, px, spl){
    if (!fd || !fd.tenQ || !(px > 0)) return null;
    var w = fd.wad ? fd.wad.v * M.splitFactor(spl, fd.wad.end) : null;
    var d = fd.dei ? fd.dei.v * M.splitFactor(spl, fd.dei.end) : null;
    var use = null;
    if (d && w) use = Math.abs(d / w - 1) <= 0.25 ? { v: d, kind: 'dei', end: fd.dei.end, accn: fd.dei.accn } : { v: w, kind: 'wad', end: fd.wad.end, accn: fd.wad.accn };
    else if (d) use = { v: d, kind: 'dei', end: fd.dei.end, accn: fd.dei.accn };
    else if (w) use = { v: w, kind: 'wad', end: fd.wad.end, accn: fd.wad.accn };
    if (!use) return null;
    return { v: use.v * px, sh: use.v, kind: use.kind, end: use.end, accn: use.accn };
  };
  /* 주식 희석(1년) — 그 사이 분할이 있었으면 공시마다 기준이 달라 비교하지 않는다 */
  S.dilOf = function(fd, spl){
    if (!fd || !fd.dilRaw) return { v: null };
    var a = fd.dilRaw[0], b = fd.dilRaw[1];
    if (M.splitBetween(spl, a.start || a.end, b.end ? addDays(b.end, 150) : b.end)) return { v: null, split: 1 };
    return { v: b.v / a.v - 1 };
  };
  function addDays(ds, n){ var t = Date.parse(ds + 'T00:00:00Z') + n * DAY; var d = new Date(t); return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()); }
  function addYears(ds, n){ var y = parseInt(ds.slice(0, 4), 10) + n, md = ds.slice(5); if (md === '02-29') md = '02-28'; return y + '-' + md; }

  /* ════════ 순이익 다시 확인 — 회사 하나의 항목 하나(companyconcept) · 정기 보고서 숫자만 ════════
     frames 에는 서류 종류가 없어서, 순이익을 쓰는 후보는 회사별 원본으로 다시 확인한다.
     2026-11-30 표본 25개사 · 2020~2026: frames 순이익의 약 40% 가 위임장(DEF 14A · DEF 14C)에서 왔다 */
  function conceptA(cik, tag, key){
    return cached('cc1:' + S.cik10(cik) + ':' + tag + ':' + key, 7 * DAY, function(){
      return limS(function(){ return getJSON(W() + '/sec?p=' + encodeURIComponent('api/xbrl/companyconcept/CIK' + S.cik10(cik) + '/us-gaap/' + tag + '.json'), 30000); })
        .then(function(j){
          var u = (j && j.units && j.units.USD) || [], a = [];
          if (!j || !j.units) throw new Error('concept_format');
          u.forEach(function(x){
            if (!x || !isNum(x.val) || !x.end || !PERIODIC.test(String(x.form || ''))) return;
            if (x.start){ var d = S.days(x.start, x.end); if (d < 340 || d > 390) return; }      /* 연간(52 · 53주 포함)과 시점 값만 */
            a.push([x.start || '', x.end, x.val, x.form, x.filed || '', x.accn || '']);
          });
          return { a: a };
        }, function(e){ if (e && e.status === 404) return { a: [], none: 1 }; throw e; });   /* 그 항목을 한 번도 안 쓴 회사 */
    });
  }
  /* 끝날이 ±tol 일 안인 값 가운데 가장 나중에 낸 정기 보고서 것 (inst: 시점 값) */
  function pickA(c, end, tol, inst){
    var best = null;
    ((c && c.a) || []).forEach(function(x){
      if (inst ? x[0] : !x[0]) return;
      if (Math.abs(S.days(x[1], end)) > tol) return;
      if (!best || x[4] > best[4]) best = x;
    });
    return best ? { start: best[0], end: best[1], v: best[2], form: best[3], filed: best[4], accn: best[5] } : null;
  }
  /* 한 회사의 순이익(지배주주) — 회계연도 끝 end(± 7일) · back 년 전(± 12일, 52 · 53주 회계연도)
     항목 순서: NetIncomeLoss → NetIncomeLossAvailableToCommonStockholdersBasic(보통주 귀속 — 10-K 에 이것만 적는 회사, 예: PH)
               → ProfitLoss(연결) − 비지배지분 순이익(비지배지분 항목이 아예 없는 회사면 그대로) */
  function niAt(cik, end, back){
    var out = { cur: null, base: null, tried: [] }, key = end, bEnd = back ? addYears(end, -back) : '';
    var tags = ['NetIncomeLoss', 'NetIncomeLossAvailableToCommonStockholdersBasic'], i = 0;
    function step(){
      if (i >= tags.length || (out.cur && (!back || out.base))) return Promise.resolve();
      var tag = tags[i++];
      out.tried.push(tag);
      return conceptA(cik, tag, key).then(function(c){
        if (!out.cur){ var x = pickA(c, end, 7); if (x){ x.tag = tag; out.cur = x; } }
        if (back && !out.base){ var b = pickA(c, bEnd, 12); if (b){ b.tag = tag; out.base = b; } }
        return step();
      });
    }
    return step().then(function(){
      if (out.cur) return out;
      out.tried.push('ProfitLoss');
      return Promise.all([conceptA(cik, 'ProfitLoss', key), conceptA(cik, 'NetIncomeLossAttributableToNoncontrollingInterest', key)]).then(function(r){
        var pl = pickA(r[0], end, 7);
        if (!pl) return out;
        if (r[1].none){ pl.tag = 'ProfitLoss'; out.cur = pl; return out; }
        var nci = pickA(r[1], end, 7);
        if (nci){ pl.v = pl.v - nci.v; pl.tag = 'ProfitLoss−NCI'; pl.nci = nci.v; out.cur = pl; }
        return out;
      });
    });
  }
  /* 결산일 자기자본(지배주주) — frames 에 없을 때: StockholdersEquity → 자본총계 − 비지배지분.
     지배주주 자본을 따로 적지 않고 자본총계만 적는 회사가 있다(2026-11-30 확인: CAT · PG · UNH · V).
     그날 비지배지분(MinorityInterest) 숫자가 없으면 비지배지분이 없는 회사로 본다(연결 재무상태표에 따로 적어야 하는 항목) */
  function eqFromConcepts(cik, end, key){
    return conceptA(cik, 'StockholdersEquity', key).then(function(c){
      var e = pickA(c, end, 7, true);
      if (e){ e.tag = 'StockholdersEquity'; return e; }
      return Promise.all([conceptA(cik, 'StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest', key), conceptA(cik, 'MinorityInterest', key)]).then(function(r){
        var t = pickA(r[0], end, 7, true);
        if (!t) return null;
        var mi = pickA(r[1], end, 7, true);
        t.total = t.v; t.nci = mi ? mi.v : 0; t.v = t.total - t.nci; t.tag = 'Total−NCI';
        return t;
      });
    });
  }
  /* 후보들의 순이익을 다시 확인하고 ROE · 순이익 5년을 고친다 → { n, fixed, fail, miss } */
  function niVerify(rows, F, needs, onProg){
    var st = { n: rows.length, fixed: 0, fail: 0, miss: 0 }, done = 0;
    if (onProg) onProg(0, rows.length);
    return Promise.all(rows.map(function(row){
      var fd = row.fd, end = fd && fd.fyEnd;
      var fin = function(){ done++; if (onProg) onProg(done, rows.length); };
      if (!end){ fin(); return null; }
      return niAt(row.cik, end, needs.ni5 ? 5 : 0).then(function(r){
        var ni = r.cur, was = fd.niF ? fd.niF.v : null;
        fd.niChk = ni || { none: 1, tried: r.tried };
        if (!ni){
          /* 정기 보고서에서 그 해 순이익을 찾지 못함 — 위임장 숫자로는 계산하지 않는다(자료 부족) */
          st.miss++;
          fd.roe = null; fd.roeNeg = 0; fd.src.roe = null; fd.ni5 = null; fd.ni5Neg = 0; fd.src.ni5 = null;
          return;
        }
        if (was != null && Math.abs(ni.v - was) > Math.max(5e5, Math.abs(was) * 0.005)){ fd.niWas = fd.niF; st.fixed++; }
        if (needs.ni5){
          var b = r.base;
          fd.ni5 = S.cagrF(b, ni); fd.ni5Neg = (b && (b.v <= 0 || ni.v <= 0)) ? 1 : 0;
          fd.src.ni5 = fd.ni5 != null ? [b, ni] : null;
        }
        if (needs.roe){
          var setRoe = function(e){
            fd.roe = null; fd.roeNeg = 0; fd.src.roe = null;
            if (!e) return;
            if (e.v > 0) fd.roe = ni.v / e.v; else fd.roeNeg = 1;
            fd.src.roe = [ni, e];
          };
          var eq = eqAt(F, row.cik, ni.end);
          if (eq) setRoe(eq);
          else return eqFromConcepts(row.cik, ni.end, end).then(setRoe, function(){ setRoe(null); });
        }
      }).then(fin, function(){ row.niUnchk = 1; st.fail++; fin(); });   /* 못 받음 — frames 값(대개 10-K 와 같음)을 두고 표시만 */
    })).then(function(){ return st; });
  }

  /* 무위험 금리(월) — FRED TB3MS(3개월 국채 월평균, 연 %). Worker /fred 가 FRED 에 막히면 null */
  function rfMonthly(){
    return cached('rf:tb3ms', 3 * DAY, function(){
      var from = (new Date().getUTCFullYear() - 7) + '-01-01';
      return getText(W() + '/fred?id=TB3MS&from=' + from, 30000).then(function(t){
        if (!/^\s*(observation_date|DATE)\s*,/i.test(t)) throw new Error('fred_format');
        var m = {}, n = 0;
        t.split(/\r?\n/).slice(1).forEach(function(line){ var p = line.split(','); if (p.length < 2) return; var v = parseFloat(p[1]); if (/^\d{4}-\d{2}/.test(p[0]) && isFinite(v)){ m[p[0].slice(0, 7)] = v; n++; } });
        if (n < 24) throw new Error('fred_short');
        return m;
      });
    });
  }

  /* ════════════════ 기준 사전 (갈래별) ════════════════
     op: '>=' '<=' 'range' 'bool'  · show: 거르지 않고 표시만  · need: 필요한 SEC 계산  · src: 원본 표시 */
  var CRIT = {
    comp: [
      { id: 'cagr5', g: '주가 흐름', nm: '5년 연평균 수익률 (CAGR)', op: '>=', v: 8, unit: '%', step: 1, min: -50, max: 100, on: 1, src: 'Yahoo 수정 주가',
        w: '5년 전 그달 말 주가가 지금 주가가 되기까지 매년 같은 비율로 올랐다고 볼 때의 연 수익률이에요. 배당을 재투자하고 분할을 반영한 수정 주가로, 실제 날수로 나눠 계산해요. Yahoo 종목 화면의 ‘5-Year Return’(배당 포함 누적)을 연 단위로 바꾼 것과 같은 기준이에요(카드의 ‘숫자 근거’에 누적 값도 있어요).',
        y: '복리의 속도예요. 72의 법칙으로 연 8%면 약 9년, 연 12%면 약 6년에 두 배가 돼요. 미국 S&P 500의 장기 연평균(배당 포함)은 10% 안팎이에요.',
        n: '시작 · 끝 시점에 따라 크게 달라져요. 연도별 수익률과 함께 보세요.' },
      { id: 'upy', g: '주가 흐름', nm: '상승한 해', op: '>=', v: 4, unit: '년', tpl: '최근 5년 중 {v}년 이상', step: 1, min: 0, max: 5, on: 1, src: 'Yahoo 수정 주가',
        w: '최근 5개 달력 연도(12월 말 → 12월 말) 가운데 수익률이 플러스였던 해의 수예요.',
        y: '꾸준함을 점수가 아니라 사실로 보여 줘요. 연평균이 같아도 매년 고르게 오른 종목이 들고 가기 쉬워요.',
        n: '2022년처럼 시장 전체가 빠진 해에는 우량주도 마이너스일 수 있어요.' },
      { id: 'ma200', g: '주가 흐름', nm: '장기 추세 (200일 이동평균)', op: 'bool', vtxt: '주가가 200일선 위', on: 0, src: 'Yahoo 일봉', daily: 1,
        w: '지금 주가가 최근 200거래일(약 10개월) 종가 평균보다 높은지예요.',
        y: '장기 상승 추세가 살아 있는지를 보는, 가장 널리 쓰이는 기준이에요.',
        n: '추세를 볼 뿐 싸고 비싼 것과는 무관해요. 켜면 후보마다 일봉을 더 받아서 조금 느려져요.' },
      { id: 'mdd5', g: '위험', nm: '최대 낙폭 (5년)', op: '>=', v: -35, unit: '%', step: 1, min: -95, max: 0, on: 1, src: 'Yahoo 수정 주가 · 월말 종가',
        w: '5년 동안 고점에서 그 뒤 저점까지 가장 크게 떨어진 비율이에요. 월말 수정 종가로 재요.',
        y: '이 종목을 들고 있었다면 실제로 견뎌야 했던 최악의 평가손이에요. 장기 보유를 포기하게 만드는 건 수익률보다 낙폭이에요.',
        n: '월말 종가로 재서 한 달 안의 더 깊은 하락은 빠져요 — 실제 최악은 이보다 깊을 수 있어요(팔로업의 주가 탭은 일간 종가로 다시 재요).' },
      { id: 'vol5', g: '위험', nm: '변동성 (5년 · 연환산)', op: '<=', v: 30, unit: '%', step: 1, min: 5, max: 150, on: 1, src: 'Yahoo 수정 주가 · 월간 수익률',
        w: '최근 60개월 월간 수익률의 표준편차를 1년 기준으로 바꾼 값(× √12)이에요. 모닝스타 같은 펀드 평가사가 쓰는 방식이에요.',
        y: '낮을수록 경로가 매끄러워 계획대로 들고 가기 쉬워요. S&P 500은 장기적으로 대략 15~20%예요.',
        n: '오를 때의 흔들림과 내릴 때의 흔들림을 구분하지 않아요.' },
      { id: 'sharpe5', g: '위험', nm: '샤프 비율 (5년)', op: '>=', v: 0.6, step: 0.1, min: -3, max: 5, on: 0, src: 'Yahoo 수정 주가 · FRED 3개월 국채', rf: 1,
        w: '(월 수익률 − 그달 3개월 국채 금리)의 평균 × 12 ÷ (그 표준편차 × √12). 위험 한 단위로 얻은 초과 수익이에요.',
        y: '같은 수익이라면 덜 흔들리며 얻은 수익이 질이 좋아요. 보통 1 이상이면 우수하다고 봐요.',
        n: '무위험 금리는 미국 연준 자료(FRED TB3MS)예요. Worker 가 FRED 에 막히면 계산하지 못해요(자료 부족).' },
      { id: 'rev5', g: '성장', nm: '매출 5년 연평균 성장률', op: '>=', v: 5, unit: '%', step: 1, min: -50, max: 200, on: 1, need: ['rev5'], src: 'SEC XBRL',
        w: '5년 전 회계연도 → 최근 회계연도 매출의 연평균 증가율이에요. SEC 공시(10-K) 원본 숫자로, 정정된 숫자가 있으면 가장 나중 것을 써요.',
        y: '주가 상승이 실제 사업 성장에 근거하는지 확인해요. 매출 없이 오른 주가는 되돌림 위험이 커요.',
        n: '인수합병으로 매출이 한 번에 커진 해가 있으면 실제보다 높게 나와요. 해외 기업(20-F)은 SEC 에 달러 숫자가 없어 자료 부족으로 빠져요.' },
      { id: 'ni5', g: '성장', nm: '순이익 5년 연평균 성장률', op: '>=', v: 7, unit: '%', step: 1, min: -50, max: 200, on: 0, need: ['ni5'], src: 'SEC 10-K 원본(XBRL) — 후보마다 회사별 원본으로 다시 확인',
        w: '5년 전 회계연도 → 최근 회계연도 순이익(지배주주)의 연평균 증가율이에요. 순이익은 10-K 숫자만 써요(위임장 숫자는 쓰지 않음).',
        y: '장기적으로 주가는 이익이 커지는 속도를 따라가는 경향이 있어요. 주당이익(EPS)은 그사이 주식 분할이 있으면 공시마다 기준이 달라져 순이익으로 재요.',
        n: '시작 해나 끝 해에 적자면 계산하지 않아요(자료 부족).' },
      { id: 'roe', g: '수익성', nm: 'ROE (자기자본이익률)', op: '>=', v: 15, unit: '%', step: 1, min: -50, max: 200, on: 1, need: ['roe'], src: 'SEC 10-K 원본(XBRL) — 후보마다 회사별 원본으로 다시 확인',
        w: '최근 회계연도 순이익 ÷ 그해 결산일의 자기자본(지배주주)이에요. 주주 돈 100원으로 1년에 몇 원을 벌었는지예요. 회사마다 가장 최근 10-K 의 숫자예요(6 · 9월 결산 회사는 올해 낸 10-K).',
        y: '높은 ROE가 오래 유지되면 경쟁 우위(해자)의 흔적이에요. 워런 버핏이 중시하는 지표로 잘 알려져 있어요.',
        n: '부채가 많거나 자사주 매입으로 자기자본이 줄면 부풀려져요. 자기자본이 마이너스면 계산하지 않아요. Yahoo 의 ROE(ttm)는 최근 4분기 순이익 ÷ 평균 자기자본이라 이 숫자와 달라요.' },
      { id: 'opm', g: '수익성', nm: '영업이익률', op: '>=', v: 15, unit: '%', step: 1, min: -100, max: 100, on: 0, need: ['opm'], src: 'SEC XBRL',
        w: '최근 회계연도 영업이익 ÷ 매출이에요. 본업에서 남기는 비율이에요.',
        y: '원가가 올라도 값을 올릴 수 있는 힘(가격결정력)과 비용 통제력을 보여 줘요.',
        n: '업종마다 정상 수준이 달라요. 은행 · 보험은 영업이익 항목이 없어 자료 부족으로 빠져요.' },
      { id: 'fcf5', g: '수익성', nm: '잉여현금흐름 (FCF) 흑자', op: '>=', v: 5, unit: '년', tpl: '최근 5년 중 {v}년 이상', step: 1, min: 1, max: 5, on: 0, need: ['fcf5'], src: 'SEC XBRL',
        w: '영업현금흐름 − 설비투자. 회사가 실제로 손에 쥐는 현금이에요. 최근 5개 회계연도 가운데 플러스였던 해의 수를 세요.',
        y: '회계상 이익보다 꾸미기 어렵고, 배당 · 자사주 매입 · 재투자의 원천이에요.',
        n: '큰 설비투자를 하는 해에는 잠시 마이너스일 수 있어요.' },
      { id: 'debt', g: '재무 안정', nm: '부채비율 (부채 ÷ 자기자본)', op: '<=', v: 150, unit: '%', step: 10, min: 0, max: 2000, on: 0, need: ['debt'], src: 'SEC XBRL',
        w: '부채총계 ÷ 자기자본(지배주주). 가장 최근 분기 재무상태표로 재요. 한국에서 흔히 쓰는 부채비율과 같은 계산이에요.',
        y: '빚이 적을수록 금리 상승이나 불황을 버티기 쉬워요.',
        n: '은행 · 보험은 구조상 부채가 커서 이 기준으로 보지 않아요. 자기자본이 마이너스(자본잠식)면 통과하지 못해요. 부채총계를 따로 적지 않는 회사는 자료 부족이에요.' },
      { id: 'divy', g: '주주환원', nm: '배당 연속 지급', op: '>=', v: 5, unit: '년', step: 1, min: 1, max: 10, on: 0, src: 'Yahoo 배당 기록',
        w: '지난해부터 거슬러 올라가며 해마다 배당을 준 해가 몇 년 이어졌는지예요.',
        y: '이익과 현금흐름이 꾸준하다는 경영진의 자신감이에요.',
        n: '금액이 늘었는지가 아니라 지급했는지만 봐요 — 분할 · 특별배당 때문에 금액을 해마다 견주기 어려워요. 기록은 최근 10년까지만 봐요. 배당 없이 재투자로 크는 우량주는 빠지니 기본은 꺼 둬요.' },
      { id: 'mcap', g: '규모', nm: '시가총액', op: '>=', v: 10, unit: '$B', step: 1, min: 0, max: 5000, on: 1, need: ['shares'], src: '주가 × SEC 발행주식수',
        w: '주가 × 발행주식수예요. 주식 수는 SEC 공시(10-Q · 10-K 표지)의 숫자이고, 그 뒤 주식 분할이 있었으면 비율만큼 고쳐요.',
        y: '사업이 검증되고 거래가 풍부한 대형 우량주로 후보를 좁혀요.',
        n: '해외 기업 ADR 은 주식 비율이 달라 SEC 숫자로 계산하지 않아요 — Worker 가 Yahoo 시가총액을 받을 수 있을 때만 들어와요.' }
    ],
    ten: [
      { id: 'mcapr', g: '규모', nm: '시가총액', op: 'range', v: [0.3, 20], unit: '$B', step: 0.1, min: 0, max: 5000, on: 1, need: ['shares'], src: '주가 × SEC 발행주식수',
        w: '주가 × 발행주식수예요(SEC 공시 숫자 · 그 뒤 분할은 비율만큼 고침).',
        y: '10배는 출발점이 작아야 산술적으로 가능해요. $2B → $20B는 드물지 않지만 $500B → $5T는 매우 드물어요. 피터 린치가 말한 텐베거도 대부분 중소형주에서 나왔어요.',
        n: '$0.3B 아래는 거래가 적고 상장 유지 위험이 커서 빼요.' },
      { id: 'rev3', g: '성장', nm: '매출 3년 연평균 성장률', op: '>=', v: 25, unit: '%', step: 1, min: -50, max: 300, on: 1, need: ['rev3'], src: 'SEC XBRL',
        w: '3년 전 회계연도 → 최근 회계연도 매출의 연평균 증가율이에요.',
        y: '텐베거의 1차 연료예요. 연 25%씩 10년이면 매출이 약 9.3배가 돼요.',
        n: '작은 매출에서 나온 높은 성장률은 오래 유지되기 어려워요.' },
      { id: 'revq', g: '성장', nm: '최근 분기 매출 성장률 (전년 동기 대비)', op: '>=', v: 20, unit: '%', step: 1, min: -90, max: 500, on: 1, need: ['revq'], src: 'SEC XBRL (10-Q)',
        w: '가장 최근 분기(10-Q) 매출이 1년 전 같은 분기보다 얼마나 늘었는지예요.',
        y: '3년 평균이 높아도 최근에 꺾였을 수 있어요. 지금도 빠른지 확인해요.',
        n: '계절성이 큰 업종은 분기마다 들쭉날쭉해요. 4분기는 10-K 에 분기 숫자가 따로 없어 3분기까지만 봐요.' },
      { id: 'accel', g: '성장', nm: '성장 가속', op: 'bool', vtxt: '최근 분기 성장률 > 지난 회계연도 성장률', on: 0, need: ['accel'], src: 'SEC XBRL',
        w: '최근 분기 매출 성장률(전년 동기 대비)이 지난 회계연도 전체의 매출 성장률보다 높은지예요.',
        y: '주가는 성장의 속도보다 가속에 더 크게 반응하는 경향이 있어요.',
        n: '한두 분기의 가속은 일시적일 수 있어요.' },
      { id: 'streak', g: '성장', nm: '매출 연속 증가', op: '>=', v: 3, unit: '년', step: 1, min: 1, max: 5, on: 1, need: ['streak'], src: 'SEC XBRL',
        w: '연 매출이 전년보다 늘어난 해가 최근 회계연도부터 몇 년 이어졌는지예요.',
        y: '일회성 특수가 아니라 추세적인 성장인지 보여 줘요.',
        n: '상장한 지 얼마 안 된 회사는 기록이 짧아 빠질 수 있어요.' },
      { id: 'gm', g: '수익성', nm: '매출총이익률', op: '>=', v: 40, unit: '%', step: 1, min: -100, max: 100, on: 1, need: ['gm'], src: 'SEC XBRL',
        w: '(매출 − 매출원가) ÷ 매출(최근 회계연도). 회사가 매출총이익을 적지 않으면 매출원가로 계산해요.',
        y: '매출이 늘 때 이익이 얼마나 빠르게 따라붙을지(영업 레버리지)를 정해요. 소프트웨어는 70% 이상, 제조 · 하드웨어는 30~40%가 흔해요.',
        n: '업종이 다르면 단순 비교가 어려워요. 매출원가를 따로 적지 않는 회사는 자료 부족이에요.' },
      { id: 'opmup', g: '수익성', nm: '영업이익률 개선', op: 'bool', vtxt: '1년 전보다 높아짐', on: 0, need: ['opmup'], src: 'SEC XBRL',
        w: '최근 회계연도 영업이익률이 그 전 해보다 올랐는지예요.',
        y: '적자 성장주의 관건은 흑자 전환으로 가는 길이 보이는지예요.',
        n: '일회성 비용이 빠진 해는 실제보다 좋아 보일 수 있어요.' },
      { id: 'r40', g: '수익성', nm: 'Rule of 40', op: '>=', v: 40, step: 1, min: -100, max: 300, on: 0, need: ['r40'], src: 'SEC XBRL',
        w: '매출 성장률(%) + 잉여현금흐름 마진(%) — 둘 다 최근 회계연도.',
        y: '성장과 수익성의 균형을 한 숫자로 보는, 성장 기업(특히 소프트웨어) 업계의 대표 기준이에요.',
        n: '소프트웨어 밖의 업종에는 40이라는 기준선이 맞지 않을 수 있어요.' },
      { id: 'psr', g: '밸류에이션', nm: 'PSR (주가매출비율)', op: '<=', v: 15, unit: '배', step: 0.5, min: 0, max: 500, on: 0, need: ['shares', 'psr'], src: '시가총액 ÷ SEC 매출',
        w: '시가총액 ÷ 최근 회계연도 매출이에요.',
        y: '적자 기업도 잴 수 있는 밸류에이션이에요. 성장률에 비해 너무 높으면 기대가 이미 주가에 들어가 있어요.',
        n: '마진이 다른 업종끼리는 비교가 어려워요.' },
      { id: 'runway', g: '생존 · 희석', nm: '현금 여력 (런웨이)', op: '>=', v: 2, unit: '년', tpl: '흑자이거나 {v}년 이상', step: 0.5, min: 0, max: 20, on: 1, need: ['runway'], src: 'SEC XBRL',
        w: '현금성 자산(최근 분기) ÷ 지난 회계연도 잉여현금흐름 적자. 흑자(현금을 버는 회사)면 바로 통과예요.',
        y: '현금이 떨어지면 유상증자로 주주 지분이 희석돼요. 증자 없이 버틸 수 있는 기간이에요.',
        n: '단기투자 자산은 빼고 보수적으로 재요. 대출 · 증자 계획이 이미 잡혀 있으면 실제 여력은 달라요.' },
      { id: 'dil', g: '생존 · 희석', nm: '주식 희석', op: '<=', v: 5, unit: '%', step: 0.5, min: -50, max: 100, on: 0, need: ['dil'], src: 'SEC XBRL',
        w: '희석 가중평균 주식 수의 1년 증가율(최근 두 회계연도)이에요.',
        y: '회사가 커져도 주식 수가 늘면 주당 가치는 덜 커져요. 스톡옵션 · 유상증자가 원인이에요.',
        n: '그사이 주식 분할이 있었으면 공시마다 기준이 달라 비교하지 않아요(자료 부족).' },
      { id: 'dd52', g: '가격', nm: '52주 고점 대비', show: 1, vtxt: '카드에 표시만', src: 'Yahoo 일봉',
        w: '지난 1년 최고가(장중)에서 지금 얼마나 내려와 있는지예요.',
        y: '좋은 성장주를 조정 구간에서 볼 기회예요.',
        n: '하락에는 이유가 있을 수 있어요. 거르지 않고 표시만 해요.' },
      { id: 'vol1', g: '가격', nm: '변동성 (1년)', show: 1, vtxt: '카드에 표시만', src: 'Yahoo 일봉',
        w: '최근 1년 일간 수익률의 표준편차 × √252예요.',
        y: '이 갈래는 변동성이 50%를 넘는 일이 흔해요. 미리 알고 비중을 정하는 게 중요해요.',
        n: '거르지 않고 표시만 해요.' }
    ],
    theme: [
      { id: 'rs', g: '순위', nm: '상대 강도 (3 · 6 · 12개월)', show: 1, vtxt: '세 기간 평균으로 순위', src: 'Yahoo 수정 주가',
        w: '테마 ETF의 3 · 6 · 12개월 수익률(배당 포함)을 평균한 값으로 줄을 세워요. 세 기간을 평균해 한 기간의 우연을 줄여요.',
        y: '3~12개월 추세가 이어지는 경향(모멘텀 효과)은 제가디시 · 티트먼(1993) 이후 학계와 실무에서 가장 오래 관찰된 현상 가운데 하나예요.',
        n: '추세는 갑자기 꺾일 수 있어요(모멘텀 붕괴).' },
      { id: 'xs12', g: '추세의 질', nm: '시장 대비 초과 수익 (12개월)', op: '>=', v: 5, unit: '%p', step: 1, min: -100, max: 200, on: 1, src: 'Yahoo 수정 주가',
        w: '테마 ETF 12개월 수익률 − S&P 500(SPY) 12개월 수익률이에요.',
        y: '시장 전체가 오를 때 같이 오른 것인지, 시장을 앞선 것인지 구분해요.',
        n: '시장이 크게 빠진 해에는 덜 빠진 테마가 위로 올라와요.' },
      { id: 'align', g: '추세의 질', nm: '추세 정렬', op: 'bool', vtxt: '주가 > 50일선 > 200일선', on: 1, src: 'Yahoo 일봉',
        w: '단기(50일) · 장기(200일) 이동평균이 지금 주가 아래로 차례로 놓인 상태예요.',
        y: '짧은 추세와 긴 추세가 같은 방향이면 추세의 질이 좋다고 봐요.',
        n: '급등 직후에는 늦게 따라붙어요.' },
      { id: 'tvr', g: '추세의 질', nm: '거래대금 증가', op: '>=', v: 1.2, unit: '배', tpl: '최근 20일이 1년 평균의 {v}배 이상', step: 0.1, min: 0, max: 10, on: 1, src: 'Yahoo 일봉',
        w: '최근 20거래일 평균 거래대금(종가 × 거래량) ÷ 최근 1년 평균이에요.',
        y: '가격만 오르고 거래가 없으면 약한 추세예요. 돈이 실제로 몰리는지 확인해요.',
        n: '지수 편입 · 분기 말 리밸런싱 날에는 일시적으로 튀어요.' },
      { id: 'breadth', g: '추세의 질', nm: '상승의 넓이', op: '>=', v: 60, unit: '%', tpl: '대표 종목의 {v}% 이상이 50일선 위', step: 5, min: 0, max: 100, on: 1, src: 'ETF 상위 보유 종목 · Yahoo 일봉',
        w: 'ETF 상위 보유 종목 가운데 주가가 50일 이동평균 위에 있는 종목의 비율이에요.',
        y: '한두 종목이 끌어올린 테마인지, 고르게 오르는 테마인지 구분해요.',
        n: '상위 보유 종목은 Yahoo 에서 받고, 막히면 운용 자료 집계 사이트(stockanalysis.com)에서 확인해 둔 목록(날짜 표시)을 써요.' },
      { id: 'hi52', g: '추세의 질', nm: '52주 고점과의 거리', op: '>=', v: -10, unit: '%', tpl: '고점 대비 {v}% 이내', step: 1, min: -90, max: 0, on: 0, src: 'Yahoo 일봉',
        w: '지난 1년 최고가(장중)에서 얼마나 떨어져 있는지예요.',
        y: '강한 테마는 신고가 근처에서 움직이는 경향이 있어요.',
        n: '기본은 꺼 둬요.' },
      { id: 'rsi', g: '과열', nm: 'RSI (14일)', show: 1, v: 70, vtxt: '70 이상이면 과열 표시', src: 'Yahoo 일봉',
        w: '최근 14거래일의 상승폭과 하락폭 비율을 0~100으로 나타낸 지표예요(웰스 와일더). 70 이상은 단기 과열, 30 이하는 과매도로 흔히 봐요.',
        y: '좋은 테마도 단기 과열 구간에서는 쉬어 갈 수 있어요.',
        n: '거르지 않고 표시만 해요.' }
    ],
    guru: [
      { id: 'cnt', g: '합의', nm: '함께 담은 구루 수', op: '>=', v: 2, unit: '명', step: 1, min: 1, max: 30, on: 1, src: 'SEC 13F',
        w: '내 SUPER INVESTORS 목록 가운데 이 종목을 보유한 사람 수예요(각자 비중 상위 20종목 안에서 세요 · 옵션은 빼요).',
        y: '투자 방식이 다른 여러 구루가 같은 결론에 이르렀다면 공부해 볼 가치가 커요.',
        n: '인덱스처럼 담는 대형주는 자주 겹쳐요.' },
      { id: 'avgw', g: '확신', nm: '평균 비중', op: '>=', v: 3, unit: '%', step: 0.5, min: 0, max: 100, on: 1, src: 'SEC 13F',
        w: '그 종목이 담은 구루 각자의 13F 포트폴리오에서 차지하는 비중의 평균이에요.',
        y: '작은 맛보기가 아니라 확신을 걸었는지 보여 줘요.',
        n: '운용 규모가 큰 기관은 비중이 낮게 나와요.' },
      { id: 'cont', g: '확신', nm: '2분기 연속 보유', op: '>=', v: 2, unit: '명', tpl: '직전 분기에도 갖고 있던 구루 {v}명 이상', step: 1, min: 1, max: 30, on: 0, src: 'SEC 13F',
        w: '이번 분기와 직전 분기 13F 모두에 들어 있던 구루의 수예요.',
        y: '단기 매매가 아니라 이어지는 확신인지 구분해요.',
        n: '기본은 꺼 둬요.' },
      { id: 'newp', g: '변화', nm: '이번 분기 신규 편입', show: 1, vtxt: '탭으로 보기', src: 'SEC 13F',
        w: '직전 13F에는 없고 이번 13F에 처음 나온 종목이에요.',
        y: '구루의 새 아이디어예요. 첫 매수는 비중이 작다가 늘어나는 경우가 많아요.',
        n: '짧게 사고파는 매매일 수도 있어요.' },
      { id: 'add', g: '변화', nm: '주식 수 크게 늘림', show: 1, v: 50, unit: '%', tpl: '+{v}% 이상 · 탭으로 보기', step: 5, min: 5, max: 1000, src: 'SEC 13F', adj: 1,
        w: '직전 분기보다 보유 주식 수를 늘린 비율이에요.',
        y: '확신이 커졌다는 신호로 읽어요.',
        n: '주가가 많이 빠진 뒤 비중을 맞추려 산 것일 수도 있어요.' },
      { id: 'lim', g: '13F 읽는 법', nm: '13F 의 한계', show: 1, vtxt: '늘 표시', src: 'SEC 13F',
        w: '운용자산 1억 달러 이상 기관이 분기 말 기준 보유를 45일 안에 공개하는 보고서예요.',
        y: '공개된 숫자 가운데 구루의 실제 포트폴리오에 가장 가까운 자료예요.',
        n: '최대 4개월 반 늦은 정보이고, 미국 상장 주식의 롱 포지션만 나와요(공매도 · 현금 · 대부분의 해외 주식은 빠짐).' }
    ]
  };
  var LANES = {
    comp: { nm: '꾸준한 복리형', sub: '느릴 순 있어도 실적 성장을 바탕으로 장기 우상향해 온 우량주', c: '#8fd6a0', risk: 1, rl: '낮음', hold: '권장 보유 5년 이상',
      purpose: '5년 이상 실적과 주가가 함께 꾸준히 오른 대형 우량주 가운데, 켜 둔 기준을 모두 통과한 종목만 보여 줘요.',
      sorts: [['cagr5', '5년 연평균 수익률', -1], ['sharpe5', '샤프 비율', -1], ['mdd5', '최대 낙폭 작은 순', -1], ['vol5', '변동성 낮은 순', 1], ['rev5', '매출 5년 성장률', -1], ['roe', 'ROE', -1], ['mcap', '시가총액', -1]] },
    ten: { nm: '텐베거 도전형', sub: '높은 성장성을 바탕으로 짧은 기간에 큰 폭의 주가 상승을 노릴 수 있는 고성장주', c: '#ff9a52', risk: 3, rl: '높음', hold: '권장 보유 3~10년',
      purpose: '작은 시가총액에서 매출이 빠르게 커지는 회사를 골라요. 변동성이 높은 갈래라 비중 조절이 중요해요.',
      sorts: [['rev3', '매출 3년 성장률', -1], ['revq', '최근 분기 성장률', -1], ['gm', '매출총이익률', -1], ['mcap', '시가총액 작은 순', 1], ['psr', 'PSR 낮은 순', 1]] },
    theme: { nm: '지금 주목받는 테마', sub: '최근 3~12개월 자금이 몰리며 시장보다 강한 흐름을 보이는 테마와 그 대표 종목', c: '#7cc4ff', risk: 2, rl: '중간', hold: '추세가 이어지는 동안',
      purpose: '테마 ETF의 상대 강도로 지금 돈이 몰리는 테마를 고르고, 추세의 질(정렬 · 거래대금 · 넓이)로 한 번 더 걸러요.', sorts: [] },
    guru: { nm: '구루들의 선택', sub: '검증된 투자 구루들이 13F 공시로 함께 담거나 새로 산 종목', c: '#e3c07a', risk: 2, rl: '중간', hold: '구루의 보유 기간 따라',
      purpose: '내 SUPER INVESTORS 의 최신 13F에서 여럿이 함께 담았거나 이번 분기에 새로 사고 늘린 종목을 모아요.',
      sorts: [['cnt', '함께 담은 구루 수', -1], ['avgw', '평균 비중', -1], ['chg', '이번 분기 변화', -1]] }
  };

  /* ── 테마 ETF 13개 — 상위 보유 종목은 Yahoo(/yh)에서 받고, 막히면 아래 확인해 둔 목록(날짜 · 출처)을 쓴다
     2026-11-30 확인: stockanalysis.com 의 ETF 보유 종목 페이지(자료 Finnhub) · GRID 는 Yahoo Finance 보유 종목 페이지
     기호는 Yahoo 형식(해외 상장은 .TO 토론토 · .L 런던 · .T 도쿄 · .AX 호주 · .JO 남아공 · .SW 스위스 · .SZ 선전 · .SS 상하이 · .MC 마드리드 · .SA 브라질 · .CO 코펜하겐 · .KS 한국 · .F 프랑크푸르트 · .PA 파리 · .DE 독일 · .MI 밀라노) */
  var THEMES = [
    { id: 'smh', nm: '반도체', etf: 'SMH', en: 'VanEck Semiconductor ETF', asof: '2026-11-26', src: 'stockanalysis.com', h: [['NVDA', 'NVIDIA', 18.22], ['TSM', 'TSMC', 9.98], ['AVGO', 'Broadcom', 6.42], ['TXN', 'Texas Instruments', 6.34], ['AMD', 'AMD', 5.32], ['QCOM', 'Qualcomm', 4.91], ['ADI', 'Analog Devices', 4.90], ['ASML', 'ASML', 4.63], ['KLAC', 'KLA', 4.50], ['AMAT', 'Applied Materials', 4.07]] },
    { id: 'igv', nm: '소프트웨어', etf: 'IGV', en: 'iShares Expanded Tech-Software Sector ETF', asof: '2026-11-19', src: 'stockanalysis.com', h: [['PANW', 'Palo Alto Networks', 9.66], ['MSFT', 'Microsoft', 9.07], ['CRWD', 'CrowdStrike', 8.95], ['PLTR', 'Palantir', 8.11], ['ORCL', 'Oracle', 6.96], ['APP', 'AppLovin', 3.91], ['CRM', 'Salesforce', 3.56], ['ADBE', 'Adobe', 3.35], ['INTU', 'Intuit', 3.23], ['NOW', 'ServiceNow', 3.21]] },
    { id: 'cibr', nm: '사이버보안', etf: 'CIBR', en: 'First Trust NASDAQ Cybersecurity ETF', asof: '2026-11-24', src: 'stockanalysis.com', h: [['PANW', 'Palo Alto Networks', 7.83], ['CRWD', 'CrowdStrike', 7.74], ['CSCO', 'Cisco', 7.21], ['AVGO', 'Broadcom', 6.90], ['FTNT', 'Fortinet', 6.57], ['OKTA', 'Okta', 4.58], ['ZS', 'Zscaler', 4.56], ['NET', 'Cloudflare', 3.99], ['RBRK', 'Rubrik', 2.84], ['FFIV', 'F5', 2.81]] },
    { id: 'ura', nm: '우라늄 · 원자력', etf: 'URA', en: 'Global X Uranium ETF', asof: '2026-11-25', src: 'stockanalysis.com', h: [['CCJ', 'Cameco', 22.69], ['', 'Sprott Physical Uranium Trust', 9.38], ['NXE.TO', 'NexGen Energy', 6.63], ['KAP.L', 'Kazatomprom', 4.97], ['OKLO', 'Oklo', 4.39], ['UEC', 'Uranium Energy', 4.09], ['8001.T', 'ITOCHU', 3.42], ['ARE.TO', 'Aecon Group', 2.75], ['PDN.AX', 'Paladin Energy', 2.64], ['SSW.JO', 'Sibanye Stillwater', 2.57]] },
    { id: 'grid', nm: '전력망 인프라', etf: 'GRID', en: 'First Trust NASDAQ Clean Edge Smart Grid Infrastructure', asof: '2026-11-30', src: 'Yahoo Finance', h: [['JCI', 'Johnson Controls', 9.23], ['PWR', 'Quanta Services', 8.71], ['ETN', 'Eaton', 8.15], ['ABBN.SW', 'ABB', 7.53], ['SU.PA', 'Schneider Electric', 6.72], ['NG.L', 'National Grid', 4.40], ['EOAN.DE', 'E.ON', 4.26], ['PRY.MI', 'Prysmian', 3.82], ['NVT', 'nVent Electric', 2.63], ['HUBB', 'Hubbell', 2.48]] },
    { id: 'ita', nm: '방산 · 항공우주', etf: 'ITA', en: 'iShares U.S. Aerospace & Defense ETF', asof: '2026-10-21', src: 'stockanalysis.com', h: [['GE', 'GE Aerospace', 19.99], ['RTX', 'RTX', 16.81], ['BA', 'Boeing', 7.79], ['LMT', 'Lockheed Martin', 5.01], ['NOC', 'Northrop Grumman', 4.99], ['TDG', 'TransDigm', 4.79], ['GD', 'General Dynamics', 4.66], ['HWM', 'Howmet Aerospace', 4.27], ['HONA', 'Honeywell Aerospace', 4.03], ['LHX', 'L3Harris', 3.60]] },
    { id: 'botz', nm: '로봇 · AI 자동화', etf: 'BOTZ', en: 'Global X Robotics & Artificial Intelligence ETF', asof: '2026-10-22', src: 'stockanalysis.com', h: [['ISRG', 'Intuitive Surgical', 10.11], ['6861.T', 'Keyence', 8.83], ['6954.T', 'Fanuc', 8.40], ['NVDA', 'NVIDIA', 8.01], ['ABBN.SW', 'ABB', 7.44], ['6273.T', 'SMC', 4.62], ['6383.T', 'Daifuku', 3.41], ['300124.SZ', 'Shenzhen Inovance', 2.60], ['CGNX', 'Cognex', 2.51], ['AUR', 'Aurora Innovation', 2.26]] },
    { id: 'ibb', nm: '바이오테크', etf: 'IBB', en: 'iShares Biotechnology ETF', asof: '2026-10-22', src: 'stockanalysis.com', h: [['GILD', 'Gilead Sciences', 8.56], ['AMGN', 'Amgen', 8.29], ['VRTX', 'Vertex', 7.83], ['REGN', 'Regeneron', 5.72], ['MRNA', 'Moderna', 5.22], ['NTRA', 'Natera', 3.81], ['ARGX', 'argenx', 3.43], ['ILMN', 'Illumina', 2.86], ['BIIB', 'Biogen', 2.62], ['RVMD', 'Revolution Medicines', 2.55]] },
    { id: 'gdx', nm: '금광', etf: 'GDX', en: 'VanEck Gold Miners ETF', asof: '2026-10-24', src: 'stockanalysis.com', h: [['NEM', 'Newmont', 11.46], ['AEM.TO', 'Agnico Eagle', 11.44], ['ABX.TO', 'Barrick Mining', 8.15], ['WPM.TO', 'Wheaton Precious Metals', 5.49], ['FNV.TO', 'Franco-Nevada', 5.36], ['AU', 'AngloGold Ashanti', 4.79], ['EDG.F', 'Gold Fields', 3.98], ['K.TO', 'Kinross Gold', 3.91], ['NST.AX', 'Northern Star', 3.14], ['PAAS.TO', 'Pan American Silver', 2.61]] },
    { id: 'icln', nm: '클린에너지', etf: 'ICLN', en: 'iShares Global Clean Energy ETF', asof: '2026-10-22', src: 'stockanalysis.com', h: [['FSLR', 'First Solar', 8.02], ['NXT', 'Nextpower', 7.47], ['IBE.MC', 'Iberdrola', 6.57], ['BE', 'Bloom Energy', 6.31], ['600900.SS', 'China Yangtze Power', 5.55], ['AXIA3.SA', 'AXIA Energia', 5.30], ['VWS.CO', 'Vestas Wind', 3.18], ['EQTL3.SA', 'Equatorial', 3.13], ['ENPH', 'Enphase Energy', 2.92], ['ORA', 'Ormat Technologies', 2.86]] },
    { id: 'pave', nm: '미국 인프라 건설', etf: 'PAVE', en: 'Global X U.S. Infrastructure Development ETF', asof: '2026-10-16', src: 'stockanalysis.com', h: [['EMR', 'Emerson Electric', 3.64], ['FAST', 'Fastenal', 3.61], ['NUE', 'Nucor', 3.47], ['DE', 'Deere', 3.44], ['PH', 'Parker-Hannifin', 3.19], ['PWR', 'Quanta Services', 3.16], ['TT', 'Trane Technologies', 3.13], ['UNP', 'Union Pacific', 3.10], ['ETN', 'Eaton', 3.08], ['NSC', 'Norfolk Southern', 3.06]] },
    { id: 'ufo', nm: '우주 · 위성', etf: 'UFO', en: 'Procure Space ETF', asof: '2026-11-05', src: 'stockanalysis.com', h: [['SPCX', 'SpaceX', 14.29], ['SIRI', 'Sirius XM', 6.31], ['GRMN', 'Garmin', 5.77], ['ECHO', 'EchoStar', 5.37], ['TRMB', 'Trimble', 5.17], ['VSAT', 'Viasat', 4.39], ['RKLB', 'Rocket Lab', 4.07], ['GSAT', 'Globalstar', 3.64], ['MDA.TO', 'MDA Space', 3.29], ['IRDM', 'Iridium', 3.21]] },
    { id: 'lit', nm: '리튬 · 배터리', etf: 'LIT', en: 'Global X Lithium & Battery Tech ETF', asof: '2026-10-20', src: 'stockanalysis.com', h: [['RIO', 'Rio Tinto', 22.78], ['6752.T', 'Panasonic', 6.73], ['006400.KS', 'Samsung SDI', 6.65], ['002371.SZ', 'NAURA Technology', 6.29], ['6762.T', 'TDK', 5.80], ['373220.KS', 'LG Energy Solution', 5.27], ['TSLA', 'Tesla', 4.95], ['ALB', 'Albemarle', 4.04], ['BYDDF', 'BYD', 3.34], ['300014.SZ', 'EVE Energy', 3.17]] }
  ];
  var BENCH = 'SPY';

  /* 기준 상태 — 기본값 + 회장님이 바꾼 값(nn_rx_crit_v1 · 클라우드 동기화) */
  var CK = 'nn_rx_crit_v1';
  function critState(lane){
    var saved = (lsGet(CK, {}) || {})[lane] || {}, out = {};
    (CRIT[lane] || []).forEach(function(c){
      var s = saved[c.id] || {};
      var v = (s.v !== undefined && s.v !== null) ? s.v : c.v;
      if (c.op === 'range'){ if (!(v && v.length === 2 && isNum(v[0]) && isNum(v[1]))) v = c.v.slice(); }
      else if (c.v !== undefined && !isNum(v)) v = c.v;
      out[c.id] = { on: c.show ? false : (s.on !== undefined ? !!s.on : !!c.on), v: v };
    });
    out._sort = saved._sort || ((LANES[lane].sorts[0] || [])[0] || '');
    return out;
  }
  function critSave(lane, id, patch){
    var all = lsGet(CK, {}) || {};
    all[lane] = all[lane] || {};
    if (id === '_sort') all[lane]._sort = patch;
    else if (id === '_reset') all[lane] = {};
    else { all[lane][id] = all[lane][id] || {}; Object.keys(patch).forEach(function(k){ all[lane][id][k] = patch[k]; }); }
    all._t = Date.now();
    lsSet(CK, all);
  }
  function critPass(c, s, val){
    /* → true 통과 · false 탈락 · null 자료 없음 */
    if (c.op === 'bool') return val == null ? null : !!val;
    if (val == null || (typeof val === 'number' && isNaN(val))) return null;
    if (c.op === '>=') return val >= s.v - 1e-9;
    if (c.op === '<=') return val <= s.v + 1e-9;
    if (c.op === 'range') return val >= s.v[0] - 1e-9 && val <= s.v[1] + 1e-9;
    return null;
  }

  /* ════════════════ 후보군 ════════════════ */
  function universe(){
    var base = root.__tbUni || [];
    var extra = lsGet('nn_rx_univ_v1', []) || [];
    return uniq(base.map(function(x){ return x.sym || x; }).concat(extra.map(function(x){ return String(x).toUpperCase(); })))
      .filter(function(t){ return /^[A-Z][A-Z0-9.\-]{0,9}$/.test(t); });
  }

  /* ════════════════ 갈래 계산: 꾸준한 복리형 · 텐베거 도전형 ════════════════ */
  function ctxNow(){
    var Q = S.qBase(), fy = S.fyBase();
    return { fy: fy, Q: Q, Qp: S.qAdd(Q, -1), Q4: S.qAdd(Q, -4), today: todayStr() };
  }
  /* 지표 값 꺼내기 — 정렬 · 기준 판단에 같이 쓴다 (단위: 비율은 % 로 바꿔 둠) */
  function metricVal(row, id){
    var m = row.m || {};
    switch (id){
      case 'mcap': case 'mcapr': return m.mcap != null ? m.mcap / 1e9 : null;
      default: return m[id] !== undefined ? m[id] : null;
    }
  }
  function screenStocks(lane, onProg, opts){
    opts = opts || {};
    var C = CRIT[lane], cs = critState(lane), ctx = ctxNow(), warn = [];
    var on = function(id){ return cs[id] && cs[id].on; };
    var needs = {};
    if (lane === 'comp'){ needs.shares = 1; needs.rev5 = 1; needs.roe = 1; }           /* 카드 '왜 여기에' 줄에도 쓴다 */
    if (lane === 'ten'){ needs.shares = 1; needs.rev3 = 1; needs.revq = 1; needs.gm = 1; needs.runway = 1; needs.streak = 1; }
    C.forEach(function(c){ if (on(c.id) && c.need) c.need.forEach(function(n){ needs[n] = 1; }); });
    if (needs.streak) needs.streak = (cs.streak && isNum(cs.streak.v)) ? cs.streak.v : 3;
    var U = universe(), prog = function(ph, d, t){ if (onProg) onProg(ph, d, t); };
    var res = { lane: lane, at: Date.now(), pool: U.length, ctx: ctx, warn: warn, rows: [], passed: [], fails: {}, nas: {} };
    return probe().then(function(pb){
      res.probe = pb;
      if (!pb.url){ res.err = 'no_worker'; return res; }
      if (!pb.eps['/hist'] || !pb.eps['/sec']){ res.err = 'worker_old'; return res; }
      var H = {}, F = {}, TK = null, RF = null, secErr = [];
      return hist(U, '10y', '1mo', 12 * HOUR, function(d, t){ prog('price', d, t); }).then(function(h){
        H = h;
        if (h._errs || h._failed){ warn.push('price_partial'); res.pxFailed = h._failed || 0; }
        return tickerMap().then(function(m){ TK = m; }, function(e){ warn.push('sec_tickers'); secErr.push((e && e.message) || ''); });
      }).then(function(){
        var ciks = [];
        U.forEach(function(t){ var x = TK && TK[S.secTk(t)]; if (x) ciks.push(x[0]); });
        var list = framesFor(needs, ctx);
        return loadFrames(list, F, function(d, t){ prog('sec', d, t); }, secErr).then(function(){
          if (needs.roe){ var eqL = roeEqFrames(F, ciks, ctx.fy); return loadFrames(eqL, F, function(d, t){ prog('sec2', d, t); }, secErr); }
        });
      }).then(function(){
        if (secErr.length) warn.push(secErr.indexOf('sec_forbidden') >= 0 ? 'sec_forbidden' : 'sec_partial');
        if (on('sharpe5')) return rfMonthly().then(function(m){ RF = m; }, function(){ warn.push('rf'); });
      }).then(function(){
        var lastY = new Date().getUTCFullYear() - 1, pxMax = 0;
        U.forEach(function(t){
          var s = H[t];
          var row = { tk: t, name: '', m: {}, why: [] };
          var tkx = TK && TK[S.secTk(t)];
          if (tkx){ row.cik = tkx[0]; row.name = tkx[1]; }
          if (!s || !s.t || s.t.length < 3){ row.noPx = 1; res.rows.push(row); return; }
          var lp = M.lastPoint(s);
          var ageDays = (Date.now() / 1000 - lp.t) / 86400;
          if (ageDays > 12){ row.noPx = 1; row.stale = Math.round(ageDays); res.rows.push(row); return; }    /* 2주 가까이 거래 없음 — 상장 폐지 · 거래 정지 */
          if (s.meta && s.meta.type && s.meta.type !== 'EQUITY'){ row.noPx = 1; row.notEq = s.meta.type; res.rows.push(row); return; }
          if (!row.name && s.meta) row.name = s.meta.name || '';
          row.px = lp.c; row.pxT = lp.t; row.cur = (s.meta && s.meta.cur) || 'USD';
          if (lp.t > pxMax) pxMax = lp.t;
          var ms = M.months(s), m = row.m;
          var cg = M.cagrM(ms, 5, lp); m.cagr5 = cg ? cg.v * 100 : null; row.cagrFrom = cg ? cg.from : null; row.cagr = cg;
          row.years = M.calYears(ms, lastY, 5);
          var ups = row.years.filter(function(x){ return x.r != null; });
          m.upy = ups.length === 5 ? ups.filter(function(x){ return x.r > 0; }).length : null;
          var md = M.mddM(ms, 60); m.mdd5 = md ? md.v * 100 : null; row.mddAt = md;
          var vo = M.volM(ms, 60); m.vol5 = vo != null ? vo * 100 : null;
          if (RF){ var sh = M.sharpeM(ms, 60, RF); m.sharpe5 = sh; }
          var dy = M.divYears(s, lastY); m.divy = dy ? dy.n : null; row.divCapped = dy && dy.capped;
          var um = M.upMonths(ms, 60); row.upM = um;
          row.spark = M.sparkM(ms, 61);
          /* 재무 */
          if (row.cik != null){
            var fd = fundOne(F, row.cik, needs, ctx);
            row.fd = fd;
            ['rev5', 'rev3', 'revq', 'gm', 'opm', 'roe', 'ni5', 'r40', 'debt'].forEach(function(k){ if (fd[k] != null) m[k] = fd[k] * (k === 'r40' ? 1 : 100); });
            if (fd.streak != null){ var sthr = cs.streak ? cs.streak.v : 3; m.streak = (fd.streakOpen && fd.streak < sthr) ? null : fd.streak; row.streakOpen = fd.streakOpen; }
            if (fd.accel != null) m.accel = fd.accel;
            if (fd.opmup != null) m.opmup = fd.opmup;
            if (fd.runway != null) m.runway = fd.runway;
            if (needs.fcf5){ var fthr = cs.fcf5 ? cs.fcf5.v : 5; if (fd.fcfHave === 5 || fd.fcfPos >= fthr || fd.fcfPos + (5 - fd.fcfHave) < fthr) m.fcf5 = fd.fcfPos; }
            var mc = S.mcapOf(fd, lp.c, s.spl);
            if (mc){ m.mcap = mc.v; row.mcapSrc = mc; }
            if (needs.psr && m.mcap != null && fd.rev > 0) m.psr = m.mcap / fd.rev;
            if (needs.dil){ var dl = S.dilOf(fd, s.spl); if (dl.v != null) m.dil = dl.v * 100; else if (dl.split) row.dilSplit = 1; }
          }
          res.rows.push(row);
        });
        res.pxAt = pxMax;
        return yqFill(res.rows.filter(function(r){ return !r.noPx && r.m.mcap == null; }), warn);
      }).then(function(){
        /* 기준 판단 (일봉이 필요한 기준은 뒤에서) */
        var evalRow = function(row){
          if (row.noPx){ row.pass = false; return; }
          row.fails = []; row.nas = [];
          C.forEach(function(c){
            if (!on(c.id) || c.daily) return;
            var r = critPass(c, cs[c.id], metricVal(row, c.id));
            if (r === false) row.fails.push(c.id);
            else if (r === null) row.nas.push(c.id);
          });
          row.pass = !row.fails.length && !row.nas.length;
        };
        res.rows.forEach(evalRow);
        if (!(needs.roe || needs.ni5)) return;
        /* 순이익을 쓰는 지표(ROE · 순이익 5년)는 후보만 정기 보고서 숫자로 다시 계산 — 후보: 순이익 밖의 기준은 모두 통과 + 고정한 종목 */
        var NIC = { roe: 1, ni5: 1 }, pinned = {};
        (opts.pins || []).forEach(function(t){ pinned[t] = 1; });
        var cand = res.rows.filter(function(row){
          if (row.noPx || row.cik == null || !row.fd) return false;
          return pinned[row.tk] || row.fails.concat(row.nas).every(function(id){ return NIC[id]; });
        });
        return niVerify(cand, F, needs, function(d, t){ prog('ni', d, t); }).then(function(st){
          res.niChk = st;
          if (st.fail) warn.push('ni_unchk');
          cand.forEach(function(row){
            var fd = row.fd, m = row.m;
            m.roe = fd.roe != null ? fd.roe * 100 : null;
            m.ni5 = fd.ni5 != null ? fd.ni5 * 100 : null;
            evalRow(row);
          });
        });
      }).then(function(){
        var dailyC = C.filter(function(c){ return c.daily && on(c.id); });
        if (!dailyC.length) return;
        var cand = res.rows.filter(function(r){ return r.pass; }).map(function(r){ return r.tk; });
        return hist(cand, '1y', '1d', 45 * 60e3, function(d, t){ prog('daily', d, t); }).then(function(DH){
          res.rows.forEach(function(row){
            if (!row.pass) return;
            var s = DH[row.tk];
            var ma = s ? M.sma(s.c, 200) : null;
            row.m.ma200 = (ma != null && s) ? s.c[s.c.length - 1] > ma : null;
            row.ma200v = ma;
            dailyC.forEach(function(c){ var r = critPass(c, cs[c.id], row.m[c.id]); if (r === false) row.fails.push(c.id); else if (r === null) row.nas.push(c.id); });
            row.pass = !row.fails.length && !row.nas.length;
          });
        });
      }).then(function(){
        res.rows.forEach(function(row){
          if (row.noPx) return;
          (row.fails || []).forEach(function(id){ res.fails[id] = (res.fails[id] || 0) + 1; });
          (row.nas || []).forEach(function(id){ res.nas[id] = (res.nas[id] || 0) + 1; });
        });
        res.priced = res.rows.filter(function(r){ return !r.noPx; }).length;
        res.naRows = res.rows.filter(function(r){ return !r.noPx && r.nas && r.nas.length && !(r.fails && r.fails.length); }).length;   /* 다른 기준은 통과했는데 자료가 없어 빠진 종목 */
        res.passed = res.rows.filter(function(r){ return r.pass; });
        sortRows(lane, res.passed, cs._sort);
        res.sort = cs._sort;
        res.F = { fy: ctx.fy, q: S.perQ(ctx.Q), next: res.rows.filter(function(r){ return r.fd && r.fd.fy > ctx.fy; }).length };   /* next: 다음 해 10-K 를 이미 낸 회사 수 */
        return res;
      });
    });
  }
  function sortRows(lane, rows, key){
    var srt = (LANES[lane].sorts || []).filter(function(x){ return x[0] === key; })[0] || LANES[lane].sorts[0];
    if (!srt) return rows;
    var dir = srt[2];
    rows.sort(function(a, b){
      var va = metricVal(a, srt[0]), vb = metricVal(b, srt[0]);
      if (va == null && vb == null) return a.tk < b.tk ? -1 : 1;
      if (va == null) return 1;
      if (vb == null) return -1;
      return dir < 0 ? vb - va : va - vb;
    });
    return rows;
  }
  /* 해외 기업 등 SEC 로 시가총액을 못 낸 종목 — Worker /yq 가 되면 Yahoo 시가총액 */
  function yqFill(rows, warn){
    if (!rows.length) return Promise.resolve();
    return probe().then(function(pb){
      if (!pb.eps['/yq']) return;
      return yq(rows.map(function(r){ return r.tk; })).then(function(d){
        if (!d){ warn.push('yq_off'); return; }
        rows.forEach(function(r){ var o = d[r.tk]; if (o && o.mcap > 0 && (o.type === 'EQUITY' || !o.type)){ r.m.mcap = o.mcap; r.mcapSrc = { kind: 'yahoo', v: o.mcap }; if (r.fd && r.fd.rev > 0 && r.m.psr == null) r.m.psr = o.mcap / r.fd.rev; } });
      });
    });
  }
  /* Yahoo 시가총액 · 실적 발표일 — 10분 기억 · 막히면 null */
  function yq(syms){
    syms = uniq(syms.map(function(s){ return String(s).toUpperCase(); }));
    if (!syms.length) return Promise.resolve({});
    if (offGet('yq')) return Promise.resolve(null);
    var key = 'yq:' + syms.slice().sort().join(',');
    if (key.length > 400) key = 'yq:h' + hashStr(key);
    return cached(key, 10 * 60e3, function(){
      return Promise.all(chunk(syms, 50).map(function(b){ return limY(function(){ return getJSON(W() + '/yq?s=' + encodeURIComponent(b.join(',')), 20000); }); })).then(function(arr){
        var out = {}, okAny = false;
        arr.forEach(function(j){ if (j && j.ok){ okAny = true; Object.keys(j.data || {}).forEach(function(k){ out[k] = j.data[k]; }); } });
        if (!okAny) throw new Error('yq_off');
        return out;
      });
    }).then(function(v){ return v; }, function(){ offSet('yq'); return null; });
  }
  /* Yahoo 쿠키 · crumb 이 막히면 6시간 동안 다시 묻지 않는다(헛걸음 줄이기) */
  function offGet(k){ var o = lsGet('nn_rx_off_v1', {}) || {}; return o[k] && Date.now() - o[k] < 6 * HOUR; }
  function offSet(k){ var o = lsGet('nn_rx_off_v1', {}) || {}; o[k] = Date.now(); lsSet('nn_rx_off_v1', o); }
  function hashStr(s){ var h = 0; for (var i = 0; i < s.length; i++){ h = (h * 31 + s.charCodeAt(i)) | 0; } return (h >>> 0).toString(36); }

  /* ════════════════ 갈래 계산: 지금 주목받는 테마 ════════════════ */
  function holdingsFor(th){
    return probe().then(function(pb){
      if (!pb.eps['/yh'] || offGet('yh')) return null;
      return cached('yh:hold:' + th.etf, DAY, function(){
        return limY(function(){ return getJSON(W() + '/yh?s=' + th.etf + '&m=topHoldings', 20000); }).then(function(j){
          if (!j || !j.ok || !j.holdings || j.holdings.length < 3) throw new Error('yh_off');
          return { at: Date.now(), h: j.holdings.slice(0, 10).map(function(x){ return [String(x.s || '').toUpperCase(), x.n || x.s || '', x.w != null ? Math.round(x.w * 10000) / 100 : null]; }) };
        });
      }).then(function(v){ return v; }, function(e){ if (e && /crumb|auth|rate|yh_off/.test(String(e.message || ''))) offSet('yh'); return null; });
    }).then(function(live){
      if (live && live.h && live.h.length) return { live: 1, asof: new Date(live.at).toISOString().slice(0, 10), src: 'Yahoo', h: live.h };
      return { live: 0, asof: th.asof, src: th.src, h: th.h };
    });
  }
  function screenThemes(onProg){
    var cs = critState('theme'), warn = [], C = CRIT.theme;
    var on = function(id){ return cs[id] && cs[id].on; };
    var res = { lane: 'theme', at: Date.now(), warn: warn, rows: [], passed: [] };
    return probe().then(function(pb){
      res.probe = pb;
      if (!pb.url){ res.err = 'no_worker'; return res; }
      if (!pb.eps['/hist']){ res.err = 'worker_old'; return res; }
      var syms = THEMES.map(function(t){ return t.etf; }).concat([BENCH]);
      var H = null, HOLD = {};
      return hist(syms, '2y', '1d', 45 * 60e3, function(d, t){ if (onProg) onProg('price', d, t); }).then(function(h){
        H = h;
        return Promise.all(THEMES.map(function(th){ return holdingsFor(th).then(function(x){ HOLD[th.id] = x; }); }));
      }).then(function(){
        var hs = [];
        THEMES.forEach(function(th){ (HOLD[th.id].h || []).forEach(function(x){ if (x[0]) hs.push(x[0]); }); });
        return hist(uniq(hs), '6mo', '1d', 6 * HOUR, function(d, t){ if (onProg) onProg('breadth', d, t); });
      }).then(function(HH){
        var spy = H[BENCH], spy12 = spy ? M.retD(spy, 12) : null;
        res.spy12 = spy12 ? spy12.v * 100 : null;
        THEMES.forEach(function(th){
          var s = H[th.etf], row = { id: th.id, nm: th.nm, etf: th.etf, en: th.en, m: {}, hold: HOLD[th.id] };
          if (!s || s.t.length < 260){ row.noPx = 1; res.rows.push(row); return; }
          var lpT = M.lastPoint(s).t;
          if ((Date.now() / 1000 - lpT) / 86400 > 10){ row.noPx = 1; row.stale = 1; res.rows.push(row); return; }   /* 열흘 넘게 새 주가가 없으면(거래 정지 · 상장 폐지) 순위에서 뺀다 */
          var m = row.m, k = s.t.length - 1;
          var r3 = M.retD(s, 3), r6 = M.retD(s, 6), r12 = M.retD(s, 12);
          m.r3 = r3 ? r3.v * 100 : null; m.r6 = r6 ? r6.v * 100 : null; m.r12 = r12 ? r12.v * 100 : null;
          m.rs = (m.r3 != null && m.r6 != null && m.r12 != null) ? (m.r3 + m.r6 + m.r12) / 3 : null;
          m.xs12 = (m.r12 != null && res.spy12 != null) ? m.r12 - res.spy12 : null;
          var px = s.c[k], s50 = M.sma(s.c, 50), s200 = M.sma(s.c, 200);
          m.align = (s50 != null && s200 != null) ? (px > s50 && s50 > s200) : null;
          row.sma50 = s50; row.sma200 = s200; row.px = px; row.pxT = M.lastPoint(s).t;
          var tv = M.turnover(s); m.tvr = tv ? tv.r : null; row.tv = tv;
          var rg = M.range52(s); m.hi52 = rg ? (px / rg.hi - 1) * 100 : null;
          m.rsi = M.rsi(s.c.slice(-260), 14);
          /* 상승의 넓이 — 상위 보유 종목 중 50일선 위 비율(주가를 받은 종목만으로) */
          var up = 0, n = 0;
          (row.hold.h || []).forEach(function(x){ var hs2 = x[0] && HH[x[0]]; if (!hs2 || hs2.t.length < 51) return; var ma = M.sma(hs2.c, 50); if (ma == null) return; n++; if (hs2.c[hs2.c.length - 1] > ma) up++; });
          m.breadth = n >= 5 ? up / n * 100 : null; row.breadthN = n; row.breadthUp = up;
          row.spark = s.a.slice(-252);
          res.rows.push(row);
        });
        /* 순위: 상대 강도 높은 순 */
        var ranked = res.rows.filter(function(r){ return !r.noPx && r.m.rs != null; }).sort(function(a, b){ return b.m.rs - a.m.rs; });
        ranked.forEach(function(r, i){ r.rank = i + 1; });
        res.ranked = ranked;
        ranked.forEach(function(r){
          r.fails = []; r.nas = [];
          C.forEach(function(c){ if (!on(c.id)) return; var x = critPass(c, cs[c.id], r.m[c.id]); if (x === false) r.fails.push(c.id); else if (x === null) r.nas.push(c.id); });
          r.pass = !r.fails.length && !r.nas.length;
        });
        res.passed = ranked.filter(function(r){ return r.pass; });
        /* 지난주와 순위 비교 (이 기기 기록) */
        rankHistory(ranked);
        res.pxAt = Math.max.apply(null, ranked.map(function(r){ return r.pxT || 0; }).concat([0]));
        return res;
      });
    });
  }
  function isoWeek(d){ d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); var dn = d.getUTCDay() || 7; d.setUTCDate(d.getUTCDate() + 4 - dn); var y0 = new Date(Date.UTC(d.getUTCFullYear(), 0, 1)); return d.getUTCFullYear() + '-W' + pad2(Math.ceil(((d - y0) / DAY + 1) / 7)); }
  function rankHistory(ranked){
    var H = lsGet('nn_rx_hist_v1', {}) || {}, T = H.theme || {}, wk = isoWeek(new Date());
    if (T.wk !== wk){ T.prev = T.cur || null; T.prevWk = T.wk || ''; T.wk = wk; }
    T.cur = {}; ranked.forEach(function(r){ T.cur[r.id] = r.rank; });
    H.theme = T; lsSet('nn_rx_hist_v1', H);
    ranked.forEach(function(r){ var p = T.prev && T.prev[r.id]; r.prevRank = p || null; r.isNewTop = !!(T.prev && r.rank <= 3 && (!p || p > 3)); });
  }
  /* 종목 갈래의 NEW — 이번 주 통과했는데 지난주 기록엔 없던 종목 (이 기기 기록) */
  function markNew(lane, passed){
    var H = lsGet('nn_rx_hist_v1', {}) || {}, T = H[lane] || {}, wk = isoWeek(new Date());
    if (T.wk !== wk){ T.prev = T.cur || null; T.wk = wk; T.cur = []; }
    var cur = {}; (T.cur || []).forEach(function(t){ cur[t] = 1; });
    passed.forEach(function(r){ cur[r.tk] = 1; });
    T.cur = Object.keys(cur).slice(0, 400);
    H[lane] = T; lsSet('nn_rx_hist_v1', H);
    var prev = {}; (T.prev || []).forEach(function(t){ prev[t] = 1; });
    var n = 0;
    passed.forEach(function(r){ r.isNew = !!(T.prev && !prev[r.tk]); if (r.isNew) n++; });
    return n;
  }

  /* ════════════════ 갈래 계산: 구루들의 선택 ════════════════ */
  function screenGuru(){
    var cs = critState('guru'), C = CRIT.guru;
    var on = function(id){ return cs[id] && cs[id].on; };
    var MS = root.__nnMasters, res = { lane: 'guru', at: Date.now(), rows: [], passed: [], tabs: {} };
    if (!MS || typeof MS.views !== 'function'){ res.err = 'no_masters'; return Promise.resolve(res); }
    /* 2026-12-27 (§0-BZ) — 신고가 두 분기 넘게 끊긴 사람은 빼고(버리의 2025년 자료가 '이번 분기 신규'로 잡혔다),
       한 분기 늦은 사람은 '담은 수'에는 넣되 '신규 · 늘림'에는 넣지 않는다 */
    var L = MS.views().filter(function(v){ return v.mode === 'live' && v.rows && v.rows.length; });
    var V = L.filter(function(v){ return !(v.late > 1); });
    res.gone = L.length - V.length;
    res.gurus = V.length; res.total = MS.views().length;
    if (!V.length){ res.err = 'no_13f'; return Promise.resolve(res); }
    var agg = {}, periods = {};
    V.forEach(function(v){
      periods[v.period] = (periods[v.period] || 0) + 1;
      var seen = {};
      v.rows.forEach(function(r){
        if (r.pc) return;                                              /* 콜 · 풋 옵션은 뺀다 */
        var key = r.tk ? r.tk.toUpperCase() : ('N:' + String(r.nm || '').toUpperCase());
        if (seen[key]) return; seen[key] = 1;
        var a = agg[key] || (agg[key] = { tk: r.tk ? r.tk.toUpperCase() : '', nm: r.nm || '', key: key, by: [] });
        a.by.push({ id: v.id, en: v.en, kr: v.kr, pct: r.pct, chg: r.chg, period: v.period, late: v.late || 0 });
      });
    });
    var addV = cs.add ? cs.add.v : 50;
    Object.keys(agg).forEach(function(k){
      var a = agg[k], m = {};
      m.cnt = a.by.length;
      m.avgw = M.mean(a.by.map(function(b){ return b.pct || 0; }));
      m.cont = a.by.filter(function(b){ return b.chg !== 'new' && b.chg !== undefined && b.chg !== null; }).length;
      a.newBy = a.by.filter(function(b){ return b.chg === 'new' && !b.late; });
      a.addBy = a.by.filter(function(b){ return isNum(b.chg) && b.chg >= addV && !b.late; });
      a.cutBy = a.by.filter(function(b){ return isNum(b.chg) && b.chg < 0 && !b.late; });
      m.chg = a.newBy.length * 2 + a.addBy.length;
      a.m = m;
      a.fails = []; a.nas = [];
      C.forEach(function(c){ if (!on(c.id)) return; var x = critPass(c, cs[c.id], m[c.id]); if (x === false) a.fails.push(c.id); else if (x === null) a.nas.push(c.id); });
      a.pass = !a.fails.length && !a.nas.length;
      res.rows.push(a);
    });
    var srt = cs._sort || 'cnt';
    var cmp = function(a, b){ return (b.m[srt] || 0) - (a.m[srt] || 0) || (b.m.cnt - a.m.cnt) || (b.m.avgw - a.m.avgw); };
    res.passed = res.rows.filter(function(a){ return a.pass; }).sort(cmp);
    res.tabs.newp = res.rows.filter(function(a){ return a.newBy.length; }).sort(function(a, b){ return b.newBy.length - a.newBy.length || b.m.avgw - a.m.avgw; });
    res.tabs.add = res.rows.filter(function(a){ return a.addBy.length; }).sort(function(a, b){ return b.addBy.length - a.addBy.length || b.m.avgw - a.m.avgw; });
    res.periods = periods;
    res.sort = srt;
    return Promise.resolve(res);
  }

  /* ════════════════ 팔로업 데스크용 ════════════════ */
  /* 실시간 시세 — MACRO 관심종목과 같은 /quote (1분 기억) */
  function quotes(items){
    var us = [], kr = [], cr = [];
    (items || []).forEach(function(it){ if (!it || !it.sym) return; if (it.market === 'kr') kr.push(it.sym); else if (it.market === 'crypto') cr.push(it.sym); else us.push(String(it.sym).toUpperCase()); });
    var qs = [];
    if (us.length) qs.push('us=' + encodeURIComponent(uniq(us).join(',')));
    if (kr.length) qs.push('kr=' + encodeURIComponent(uniq(kr).join(',')));
    if (cr.length) qs.push('crypto=' + encodeURIComponent(uniq(cr).join(',')));
    if (!qs.length || !W()) return Promise.resolve({ us: {}, kr: {}, crypto: {} });
    var key = 'q:' + qs.join('&');
    var m = MEM[key];
    if (m && Date.now() - m.at < 55e3) return Promise.resolve(m.v);
    return getJSON(W() + '/quote?' + qs.join('&'), 25000).then(function(j){ MEM[key] = { at: Date.now(), v: j }; return j; });
  }
  function cikOf(tk){ return tickerMap().then(function(m){ var x = m[S.secTk(tk)]; return x ? { cik: x[0], title: x[1] } : null; }); }
  function submissions(cik){
    var c10 = S.cik10(cik);
    return cached('sub1:' + c10, 30 * 60e3, function(){
      return limS(function(){ return getJSON(W() + '/sec?p=' + encodeURIComponent('submissions/CIK' + c10 + '.json'), 45000); }).then(function(j){
        /* 필요한 칸만 남겨 기억을 가볍게 */
        var r = (j.filings && j.filings.recent) || {}, keep = {};
        ['accessionNumber', 'filingDate', 'reportDate', 'acceptanceDateTime', 'form', 'items', 'primaryDocument', 'primaryDocDescription'].forEach(function(k){ keep[k] = (r[k] || []).slice(0, 400); });
        return { cik: j.cik, name: j.name, tickers: j.tickers, exchanges: j.exchanges, sic: j.sic, sicDescription: j.sicDescription, fiscalYearEnd: j.fiscalYearEnd, website: j.website || '', investorWebsite: j.investorWebsite || '', category: j.category || '', recent: keep };
      });
    });
  }
  function news(q, hl){
    q = String(q || '').trim(); if (!q) return Promise.resolve([]);
    /* 구글 뉴스가 가끔 거절하면(503) Worker 는 빈 목록을 준다 — 한 번 더 묻고, 그래도 비면 '없음'이 아니라 '못 받음'으로 알린다(빈 답은 기억하지 않는다) */
    function ask(more){ return getJSON(W() + '/gnews?q=' + encodeURIComponent(q) + '&hl=' + (hl === 'en' ? 'en' : 'ko') + more, 20000).then(function(j){ return (j && j.items) || []; }); }
    return cached('n2:' + (hl || 'ko') + ':' + q, 15 * 60e3, function(){
      return ask('').then(function(a){ return a.length ? a : new Promise(function(ok){ setTimeout(ok, 1500); }).then(function(){ return ask('&t=' + Date.now()); }); })
        .then(function(a){ if (!a.length) throw new Error('news_empty'); return a; });
    });
  }
  function yh(sym, mods){ return probe().then(function(pb){ if (!pb.eps['/yh'] || offGet('yh')) return null; return cached('yh:' + mods + ':' + sym, 6 * HOUR, function(){ return getJSON(W() + '/yh?s=' + encodeURIComponent(sym) + '&m=' + mods, 20000).then(function(j){ if (!j || !j.ok) throw new Error('yh_off'); return j; }); }).then(function(v){ return v; }, function(){ return null; }); }); }

  /* ── companyfacts → 재무제표 표 (연간 5년 · 분기 8개) ──
     · 같은 기간(시작~끝)은 가장 늦게 공시한 값 · 기간 길이로 연간(300~400일) · 분기(70~110일)를 가른다
     · 현금흐름처럼 10-Q 가 누적(3 · 6 · 9개월)으로만 적는 항목은 빼기로 분기 값을 만든다(표시: 계산값)
     · EPS · 주식 수 같은 주당 · 평균 숫자는 빼기로 만들지 않는다(4분기는 비움) */
  var FIN = [
    { id: 'rev', nm: '매출', us: REV.concat(['SalesRevenueNet', 'RevenuesNetOfInterestExpense']), ifrs: ['Revenue', 'RevenueFromContractsWithCustomers'], kind: 'flow' },
    { id: 'gp', nm: '매출총이익', us: ['GrossProfit'], ifrs: ['GrossProfit'], kind: 'flow' },
    { id: 'oi', nm: '영업이익', us: ['OperatingIncomeLoss'], ifrs: ['ProfitLossFromOperatingActivities'], kind: 'flow' },
    { id: 'ni', nm: '순이익', us: ['NetIncomeLoss', 'NetIncomeLossAvailableToCommonStockholdersBasic'], ifrs: ['ProfitLossAttributableToOwnersOfParent', 'ProfitLoss'], kind: 'flow' },
    { id: 'eps', nm: 'EPS (희석)', us: ['EarningsPerShareDiluted'], ifrs: ['DilutedEarningsLossPerShare'], kind: 'flow', perShare: 1, noDerive: 1 },
    { id: 'ocf', nm: '영업현금흐름', us: ['NetCashProvidedByUsedInOperatingActivities'], ifrs: ['CashFlowsFromUsedInOperatingActivities'], kind: 'flow' },
    { id: 'capex', nm: '설비투자', us: CAPEX, ifrs: ['PurchaseOfPropertyPlantAndEquipmentClassifiedAsInvestingActivities', 'PurchaseOfPropertyPlantAndEquipment'], kind: 'flow' },
    { id: 'cash', nm: '현금성 자산', us: ['CashAndCashEquivalentsAtCarryingValue', 'CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents'], ifrs: ['CashAndCashEquivalents'], kind: 'inst' },
    { id: 'ltd', nm: '장기 차입금', us: ['LongTermDebt', 'LongTermDebtNoncurrent'], ifrs: ['NoncurrentPortionOfNoncurrentBorrowings', 'LongtermBorrowings'], kind: 'inst' },
    { id: 'eq', nm: '자기자본', us: ['StockholdersEquity'], ifrs: ['EquityAttributableToOwnersOfParent'], kind: 'inst' },
    { id: 'sh', nm: '희석 주식 수', us: ['WeightedAverageNumberOfDilutedSharesOutstanding'], ifrs: ['WeightedAverageNumberOfSharesOutstandingDiluted', 'AdjustedWeightedAverageShares'], kind: 'flow', shares: 1, noDerive: 1 }
  ];
  function unitPick(units, row, cur){
    var keys = Object.keys(units || {});
    if (row.shares) return keys.indexOf('shares') >= 0 ? 'shares' : null;
    if (row.perShare){ var ps = keys.filter(function(k){ return /\/shares$/i.test(k); }); if (cur){ var c1 = ps.filter(function(k){ return k.indexOf(cur + '/') === 0; })[0]; if (c1) return c1; } return ps[0] || null; }
    if (cur && keys.indexOf(cur) >= 0) return cur;
    if (keys.indexOf('USD') >= 0) return 'USD';
    return keys.filter(function(k){ return /^[A-Z]{3}$/.test(k); })[0] || null;
  }
  /* 한 항목의 사실들 → 기간별(시작|끝) 하나로: 가장 늦게 공시한 정기 보고서 값(위임장 · 8-K 는 뺀다 — PERIODIC) */
  function dedupe(arr){
    var by = {};
    (arr || []).forEach(function(f){
      if (!f || !isNum(f.val) || !f.end) return;
      if (f.form && !PERIODIC.test(String(f.form))) return;
      var k = (f.start || '') + '|' + f.end, o = by[k];
      if (!o || String(f.filed || '') > String(o.filed || '')) by[k] = f;
    });
    return Object.keys(by).map(function(k){ return by[k]; });
  }
  function dur(f){ return f.start ? S.days(f.start, f.end) : 0; }
  /* 분기 값 만들기: 직접 적힌 3개월 + 누적(같은 시작일)끼리 빼기 */
  function quarterize(facts, noDerive){
    var q = {};                                                         /* 끝날짜 → {v, start, end, accn, filed, derived} */
    facts.forEach(function(f){ var d = dur(f); if (d >= 70 && d <= 110){ var o = q[f.end]; if (!o || o.derived || String(f.filed) > String(o.filed)) q[f.end] = { v: f.val, start: f.start, end: f.end, accn: f.accn, filed: f.filed, form: f.form }; } });
    if (!noDerive){
      var byStart = {};
      facts.forEach(function(f){ var d = dur(f); if (!f.start || d < 70) return; (byStart[f.start] = byStart[f.start] || []).push(f); });
      Object.keys(byStart).forEach(function(st){
        var cum = byStart[st].filter(function(f){ var d = dur(f); return (d >= 70 && d <= 110) || (d >= 160 && d <= 200) || (d >= 250 && d <= 290) || (d >= 340 && d <= 380); })
          .sort(function(a, b){ return a.end < b.end ? -1 : 1; });
        for (var i = 1; i < cum.length; i++){
          var a = cum[i - 1], b = cum[i], gap = dur(b) - dur(a);
          if (gap < 70 || gap > 110) continue;
          if (q[b.end] && !q[b.end].derived) continue;
          q[b.end] = { v: b.val - a.val, start: addDays(a.end, 1), end: b.end, accn: b.accn, filed: b.filed, form: b.form, derived: 1 };
        }
      });
      /* 누적(9개월)이 없을 때 — 연간 − (1·2·3분기 직접 값). 세 분기가 연간의 시작부터 이어 붙어 있을 때만 */
      facts.forEach(function(A){
        var d = dur(A); if (d < 340 || d > 380 || q[A.end]) return;
        var chain = [], cur = A.start;
        for (var k = 0; k < 3; k++){
          var nx = null;
          Object.keys(q).forEach(function(e){ var x = q[e]; if (x.derived || !x.start) return; if (Math.abs(S.days(cur, x.start)) <= 4 && (!nx || x.end < nx.end)) nx = x; });
          if (!nx) return;
          chain.push(nx); cur = addDays(nx.end, 1);
        }
        var left = S.days(chain[2].end, A.end);
        if (left < 70 || left > 110) return;
        q[A.end] = { v: A.val - chain[0].v - chain[1].v - chain[2].v, start: addDays(chain[2].end, 1), end: A.end, accn: A.accn, filed: A.filed, form: A.form, derived: 1 };
      });
    }
    return q;
  }
  function finTables(cf){
    var facts = (cf && cf.facts) || {}, us = facts['us-gaap'] || {}, ifrs = facts['ifrs-full'] || {};
    var useIfrs = Object.keys(us).length < 20 && Object.keys(ifrs).length > 20;
    var tx = useIfrs ? ifrs : us, txn = useIfrs ? 'ifrs-full' : 'us-gaap';
    /* 통화: 매출 항목에 가장 많이 쓴 단위 */
    var cur = 'USD';
    if (useIfrs){ var cnt = {}; (FIN[0].ifrs).forEach(function(t){ var u = tx[t] && tx[t].units; Object.keys(u || {}).forEach(function(k){ if (/^[A-Z]{3}$/.test(k)) cnt[k] = (cnt[k] || 0) + u[k].length; }); }); var best = 0; Object.keys(cnt).forEach(function(k){ if (cnt[k] > best){ best = cnt[k]; cur = k; } }); }
    var rows = {};
    FIN.forEach(function(row){
      var tags = useIfrs ? row.ifrs : row.us, cands = [];
      tags.forEach(function(t, pi){
        var c = tx[t]; if (!c || !c.units) return;
        var u = unitPick(c.units, row, cur); if (!u) return;
        var ff = dedupe(c.units[u]);
        if (!ff.length) return;
        var last = ff.reduce(function(m, f){ return f.end > m ? f.end : m; }, '');
        cands.push({ tag: t, unit: u, facts: ff, last: last, pi: pi });
      });
      if (!cands.length){ rows[row.id] = null; return; }
      /* 가장 최근까지 적힌 항목을 주 항목으로(같으면 앞 순서) */
      cands.sort(function(a, b){ return a.last > b.last ? -1 : a.last < b.last ? 1 : a.pi - b.pi; });
      var main = cands[0], o = { tag: main.tag, unit: main.unit, kind: row.kind, nm: row.nm, id: row.id, A: {}, Q: {}, I: {} };
      var fill = function(target, fn){ cands.forEach(function(c, ci){ fn(c, ci === 0); }); };
      if (row.kind === 'flow'){
        fill(o, function(c, isMain){
          c.facts.forEach(function(f){ var d = dur(f); if (d >= 300 && d <= 400){ var ex = o.A[f.end]; if (!ex || (isMain && ex.alt)) o.A[f.end] = { v: f.val, start: f.start, end: f.end, accn: f.accn, filed: f.filed, form: f.form, alt: isMain ? 0 : c.tag }; } });
          var q = quarterize(c.facts, row.noDerive);
          Object.keys(q).forEach(function(e){ var ex = o.Q[e]; if (!ex || (isMain && ex.alt) || (ex.derived && !q[e].derived)){ q[e].alt = isMain ? 0 : c.tag; o.Q[e] = q[e]; } });
        });
      } else {
        fill(o, function(c, isMain){ c.facts.forEach(function(f){ if (f.start) return; var ex = o.I[f.end]; if (!ex || (isMain && ex.alt) || (String(f.filed) > String(ex.filed) && !ex.alt === !isMain)) o.I[f.end] = { v: f.val, end: f.end, accn: f.accn, filed: f.filed, form: f.form, alt: isMain ? 0 : c.tag }; }); });
      }
      rows[row.id] = o;
    });
    /* 표지(dei)의 발행주식수 — 시점 값. 여러 종류 주식을 따로 적는 회사는 여기 없다(그때는 희석 가중평균을 쓴다) */
    var dei = (facts.dei || {}).EntityCommonStockSharesOutstanding;
    if (dei && dei.units && dei.units.shares){
      var so = { tag: 'EntityCommonStockSharesOutstanding', unit: 'shares', kind: 'inst', nm: '발행주식수(표지)', id: 'shOut', A: {}, Q: {}, I: {} };
      dedupe(dei.units.shares).forEach(function(f){ if (!f.start && f.val > 0) so.I[f.end] = { v: f.val, end: f.end, accn: f.accn, filed: f.filed, form: f.form }; });
      rows.shOut = so;
    }
    /* 기둥(기간): 매출 → 없으면 순이익 기준. 연간 5개 · 분기 8개, 끝날짜가 너무 가까운(중복) 기간은 하나만 */
    var keyRow = rows.rev || rows.ni;
    function pickCols(obj, n, minGap){ var ends = Object.keys(obj || {}).sort().reverse(), out = []; ends.forEach(function(e){ if (out.length >= n) return; if (out.length && S.days(e, out[out.length - 1]) < minGap) return; out.push(e); }); return out.reverse(); }
    var colsA = keyRow ? pickCols(keyRow.A, 5, 300) : [];
    var colsQ = keyRow ? pickCols(keyRow.Q, 8, 70) : [];
    return { cur: cur, ifrs: useIfrs, tx: txn, rows: rows, colsA: colsA, colsQ: colsQ, name: cf.entityName || '', cik: cf.cik };
  }
  function nearEnd(obj, end){ if (!obj) return null; if (obj[end]) return obj[end]; var best = null, bd = 8; Object.keys(obj).forEach(function(e){ var d = Math.abs(S.days(e, end)); if (d < bd){ bd = d; best = obj[e]; } }); return best; }
  function finGet(T, id, mode, end){ var r = T && T.rows[id]; if (!r) return null; if (r.kind === 'inst') return nearEnd(r.I, end); return nearEnd(mode === 'A' ? r.A : r.Q, end); }
  /* 한 회사 재무표 — companyfacts(수 MB)를 받아 표에 필요한 것만 남겨 12시간 기억 */
  function finData(cik){
    var c10 = S.cik10(cik);
    return cached('fin1:' + c10, 12 * HOUR, function(){
      return limS(function(){ return getJSON(W() + '/sec?p=' + encodeURIComponent('api/xbrl/companyfacts/CIK' + c10 + '.json'), 90000); }).then(function(cf){ return finTables(cf); });
    });
  }
  /* FY 이름: 끝나는 해(1월 첫 주에 끝나는 52/53주 회계연도는 그 전 해) */
  function fyLabel(end){ var y = parseInt(end.slice(0, 4), 10), m = parseInt(end.slice(5, 7), 10), d = parseInt(end.slice(8, 10), 10); if (m === 1 && d <= 7) y--; return 'FY' + y; }
  /* 공시 목록 정리 */
  var ITEM = { '1.01': '중요 계약 체결', '1.02': '중요 계약 종료', '1.03': '파산 · 회생', '1.05': '사이버 보안 사고', '2.01': '인수 · 매각 완료', '2.02': '실적 발표', '2.03': '차입 · 채무 발생', '2.04': '채무 조기상환 사유', '2.05': '구조조정 비용', '2.06': '자산 손상', '3.01': '상장 기준 미달 통지 · 이전', '3.02': '비등록 증권 발행', '3.03': '주주 권리 변경', '4.01': '회계법인 교체', '4.02': '재무제표 정정(이전 숫자 신뢰 불가)', '5.01': '지배권 변경', '5.02': '임원 · 이사 변동', '5.03': '정관 · 회계연도 변경', '5.07': '주주총회 결과', '5.08': '주주 제안 일정', '7.01': '공정 공시(Reg FD)', '8.01': '기타 중요 사항', '9.01': '재무제표 · 첨부' };
  var FORM = { '10-K': '연간 보고서', '10-K/A': '연간 보고서 정정', '10-Q': '분기 보고서', '10-Q/A': '분기 보고서 정정', '8-K': '수시 공시', '8-K/A': '수시 공시 정정', '20-F': '연간 보고서(해외 기업)', '40-F': '연간 보고서(캐나다 기업)', '6-K': '수시 공시(해외 기업)',
    '4': '내부자 거래 신고', '3': '내부자 최초 보유 신고', '5': '내부자 연간 신고', '144': '내부자 매도 예정 신고', 'S-1': '증권 신고(상장 · 증자)', 'S-1/A': '증권 신고 정정', 'S-3': '증권 일괄 신고(증자 가능)', 'S-3ASR': '증권 일괄 신고(증자 가능)', 'S-8': '임직원 주식 보상 등록',
    'F-1': '증권 신고(해외 기업)', 'F-3': '증권 일괄 신고(해외 기업)', 'DEF 14A': '주주총회 안건(위임장)', 'DEFA14A': '주주총회 추가 자료', 'SC 13D': '5% 이상 보유(경영 참여)', 'SC 13G': '5% 이상 보유(단순 투자)', 'SC 13D/A': '5% 보유 변동(경영 참여)', 'SC 13G/A': '5% 보유 변동(단순 투자)',
    'SCHEDULE 13D': '5% 이상 보유(경영 참여)', 'SCHEDULE 13G': '5% 이상 보유(단순 투자)', 'SCHEDULE 13D/A': '5% 보유 변동(경영 참여)', 'SCHEDULE 13G/A': '5% 보유 변동(단순 투자)', '11-K': '임직원 주식 계획 연간 보고', 'SD': '분쟁 광물 보고', 'ARS': '주주 연차 보고서', '10-KT': '연간 보고서(결산 변경)', 'NT 10-K': '연간 보고서 지연 통지', 'NT 10-Q': '분기 보고서 지연 통지' };
  function filingsOf(sub){
    var r = (sub && sub.recent) || {}, out = [], n = (r.form || []).length;
    for (var i = 0; i < n; i++){
      var form = r.form[i] || '', acc = r.accessionNumber[i] || '';
      var items = String((r.items && r.items[i]) || '').split(',').map(function(x){ return x.trim(); }).filter(Boolean);
      var desc = FORM[form] || (/^424B/.test(form) ? '증권 발행 설명서(증자 · 채권)' : '') || (r.primaryDocDescription && r.primaryDocDescription[i]) || form;
      if (form === '8-K' || form === '8-K/A'){ var it = items.filter(function(x){ return x !== '9.01'; }).map(function(x){ return ITEM[x] || ('항목 ' + x); }); if (it.length) desc = it.join(' · '); }
      out.push({ form: form, date: r.filingDate[i] || '', period: (r.reportDate && r.reportDate[i]) || '', acc: acc, items: items, desc: desc,
        url: S.accUrl(sub.cik, acc), doc: (r.primaryDocument && r.primaryDocument[i]) ? ('https://www.sec.gov/Archives/edgar/data/' + parseInt(sub.cik, 10) + '/' + acc.replace(/-/g, '') + '/' + r.primaryDocument[i]) : '',
        dilution: /^(S-1|S-1\/A|S-3|S-3ASR|F-1|F-3|424B\d?)$/.test(form), insider: /^(3|4|5|144)$/.test(form), earn: items.indexOf('2.02') >= 0 });
    }
    return out;
  }
  /* 다음 실적 발표: 지난 8-K(2.02) 날짜 간격의 중앙값으로 추정 */
  function nextEarnEstimate(fl){
    var ds = fl.filter(function(f){ return f.earn && (f.form === '8-K'); }).map(function(f){ return f.date; }).sort().reverse();
    var u = []; ds.forEach(function(d){ if (!u.length || S.days(d, u[u.length - 1]) >= 30) u.push(d); });   /* 같은 분기 정정(8-K/A 등)은 하나로 */
    if (u.length < 3) return null;
    var gaps = []; for (var i = 0; i < Math.min(4, u.length - 1); i++) gaps.push(S.days(u[i + 1], u[i]));
    gaps.sort(function(a, b){ return a - b; });
    var med = gaps.length % 2 ? gaps[(gaps.length - 1) / 2] : (gaps[gaps.length / 2 - 1] + gaps[gaps.length / 2]) / 2;
    var next = addDays(u[0], Math.round(med));
    return { date: next, last: u[0], gap: Math.round(med), n: gaps.length };
  }

  /* 차트용 주가 (팔로업 주가 탭) */
  var RANGES = { '1d': ['5d', '5m', 5 * 60e3], '1m': ['1mo', '1d', 45 * 60e3], '6m': ['6mo', '1d', 45 * 60e3], '1y': ['1y', '1d', 45 * 60e3], '5y': ['5y', '1wk', 6 * HOUR] };
  function chartSym(it){
    if (!it) return '';
    if (it.market === 'kr') return it.sym + '.KS';
    if (it.market === 'crypto'){ var MAP = { bitcoin: 'BTC', ethereum: 'ETH', solana: 'SOL', ripple: 'XRP', cardano: 'ADA', dogecoin: 'DOGE', binancecoin: 'BNB', tron: 'TRX', polkadot: 'DOT', chainlink: 'LINK', litecoin: 'LTC', 'avalanche-2': 'AVAX', avalanche: 'AVAX', 'shiba-inu': 'SHIB', sui: 'SUI', aptos: 'APT', near: 'NEAR', stellar: 'XLM', monero: 'XMR', uniswap: 'UNI', pepe: 'PEPE', hyperliquid: 'HYPE', toncoin: 'TON', 'the-open-network': 'TON' }; var s = String(it.sym).toLowerCase(); return (MAP[s] || s.toUpperCase()) + '-USD'; }
    return String(it.sym).toUpperCase();
  }
  function chart(it, rk){
    var R = RANGES[rk] || RANGES['1y'], sym = chartSym(it);
    return hist([sym], R[0], R[1], R[2]).then(function(h){
      var s = h[sym];
      if ((!s || !s.t.length) && it.market === 'kr'){ var s2 = it.sym + '.KQ'; return hist([s2], R[0], R[1], R[2]).then(function(h2){ return h2[s2] || null; }); }
      return s || null;
    });
  }

  root.__rxData = {
    v: 2, W: W, probe: probe, hist: hist, normSeries: normSeries, M: M, S: S, CRIT: CRIT, LANES: LANES, THEMES: THEMES,
    critState: critState, critSave: critSave, critPass: critPass, universe: universe, metricVal: metricVal, sortRows: sortRows,
    screenStocks: screenStocks, screenThemes: screenThemes, screenGuru: screenGuru, markNew: markNew,
    tickerMap: tickerMap, cikOf: cikOf, frames: { load: loadFrame, list: framesFor, one: fundOne, fv: fv, revPick: revPick, roeEq: roeEqFrames, cfy: cfyOf, fyEnd: fyEndOf, eqAt: eqAt },
    niAt: niAt, niVerify: niVerify, conceptA: conceptA,
    quotes: quotes, finData: finData, finTables: finTables, finGet: finGet, submissions: submissions, fyLabel: fyLabel, filingsOf: filingsOf, nextEarnEstimate: nextEarnEstimate,
    news: news, yq: yq, yh: yh, chart: chart, chartSym: chartSym, holdingsFor: holdingsFor, cachedAt: cachedAt, ctxNow: ctxNow, lsGet: lsGet, lsSet: lsSet, _cset: cset, _cget: cget, _mem: MEM
  };
  try { setTimeout(cprune, 8000); } catch(e){}
})(typeof window !== 'undefined' ? window : globalThis);
