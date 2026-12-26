/* ══════════════════════════════════════════════════════════════════════
   NEWNORMAL — 매매 기록 ↔ 자산 잇기 (nn-position.js)   2026-12-27 신설 · '종목을 한 곳에' (§0-CA)

   왜 만들었나
     매매 기록(nn_journal_v1)에 'TSLA 10주 매수'를 적어도 ASSETS 의 수량 · 평단은 그대로였다. 같은 일을 두 번 적어야 했고,
     팔고 난 뒤의 손익은 어디에도 남지 않았다.

   어떻게 잇나 — 더하지 않고, 늘 처음부터 다시 센다
     자산 줄(nn_assets_v1.stocks[i])에 '출발점'을 적어 둔다.
       led  : { b:{sh, avg, fx}, x:{매매id: 1 | [그때 평단, 그때 매입환율]} }
              b = 출발점(그 줄에 이미 적혀 있던 수량 · 평단 · 매입환율)   x = 출발점에 이미 들어 있는 매매(다시 더하지 않는다)
       ledo : { sh, avg, fx, i:[계산에 넣은 매매 id] }  = 마지막으로 계산해 적어 준 값
     매매 기록에는 pos(= 반영할 자산 줄의 id)를 적는다. pos 가 없는 기록은 셈에 넣지 않는다.
       수량 = 출발점 + pos 가 이 줄인 매매를 날짜순으로.   그 결과를 shares · avgPrice · buyFx 에 적는다(예전 화면도 그대로 읽는다).

   그래서
     · 옛 매매 기록은 pos 가 없으니 저절로 더해지는 일이 없다. 이미 적어 둔 수량이 출발점이다.
     · 두 기기가 따로 적어도, 같은 것을 두 번 받아도 답이 같다(누가 먼저 더했는지 상관없다).
     · 매매를 고치거나 지우면 다시 세어 되돌아간다. 반영한 매매를 모두 빼면 출발점 그대로 돌아가고 led 도 걷는다.
     · 자산에서 수량을 손으로 고치면(이 판에서든 옛 화면에서든) ledo 와 달라진다 → 그 값이 새 출발점이 되고,
       그때까지 센 매매는 x 로 간다. 증권사 숫자와 맞추는 길이다.

   셈하는 법
     평단은 이동평균(증권사 앱의 '매입 단가'와 같은 방식). 수수료 · 세금은 평단에 넣지 않고 실현 손익에서 뺀다.
     팔 때 실현 손익 = (판 가격 − 그때 평단) × 수량 − 수수료. 원화 손익은 살 때 환율과 팔 때 환율을 모두 알 때만 정확히,
     모르면 지금 환율로 바꾼 어림값(approx).
     분할은 기록 한 줄(split · ratio '1주가 몇 주로') — 수량 × 비율, 평단 ÷ 비율.
     평단이 비어 있으면(모름) 손익을 지어내지 않는다.
     현금 칸은 건드리지 않는다(어느 통장에서 나갔는지 모른다).

   ⚠ 셈(calc)은 순수 함수 — 시험(p50pos.mjs)이 브라우저 없이 부른다.
   ⚠ 새 자산 줄의 id 는 'tr_티커_통화' — 두 기기가 같은 종목을 동시에 처음 사도 줄이 하나가 되게.
   로딩 순서: … → nn-conviction.js → nn-journal.js → nn-position.js → nn-flow.js → …
   window.__nnPos = { calc, sync, heldMap, held, rowsOf, num, plan, ensureRow, realized, summary, ccyOf, posId, tradesOf }
   ══════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if(window.__nnPos) return;

  var AK = 'nn_assets_v1', EPS = 1e-9;

  function up(s){ return String(s == null ? '' : s).trim().toUpperCase(); }
  function has(o, k){ return !!o && Object.prototype.hasOwnProperty.call(o, k); }
  function r8(n){ return Math.round(n * 1e8) / 1e8; }
  function ymd(){ var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function rAvg(n){ var a = Math.abs(n), d = a >= 1 ? 1e4 : 1e8; return Math.round(n * d) / d; }

  /* 사람이 적은 글자 → 숫자. '1,000' · '$394.02' · '₩70,000' · '10주' 는 받고, '—' · '약 10' 처럼 모르는 것은 null */
  function num(v){
    if(typeof v === 'number') return isFinite(v) ? v : null;
    var s = String(v == null ? '' : v).replace(/[,\s$₩￦]/g, '').replace(/(주|원|달러|개|USD|KRW)$/i, '');
    if(!/^[+\-]?(\d+\.?\d*|\.\d+)$/.test(s)) return null;
    var n = parseFloat(s);
    return isFinite(n) ? n : null;
  }
  function n0(v){ var n = num(v); return n == null ? 0 : n; }

  /* ══════════ 셈 ══════════ */
  var KIND = { buy:'buy', add:'buy', trim:'sell', sell:'sell', split:'split' };
  /* 매매 기록 한 줄 → 셈에 쓸 것. 못 쓰는 줄이면 null */
  function toTrade(j){
    var k = KIND[j && j.action]; if(!k) return null;
    if(k === 'split'){ var r = num(j.ratio); return r > 0 ? { id:j.id, k:k, r:r, date:j.date || '', at:j.createdAt || '' } : null; }
    var q = num(j.qty), p = num(j.price);
    if(!(q > 0) || p == null || p < 0) return null;
    var fee = num(j.fee), fx = num(j.fx);
    return { id:j.id, k:k, q:q, p:p, fee:fee > 0 ? fee : 0, fx:fx > 0 ? fx : null, date:j.date || '', at:j.createdAt || '' };
  }
  function order(a, b){
    return String(a.date).localeCompare(String(b.date)) || String(a.at).localeCompare(String(b.at)) || String(a.id).localeCompare(String(b.id));
  }
  /* b = {sh, avg, fx} (avg · fx 는 모르면 null) · ts = toTrade 한 것들 · krw = 원화 종목인가 */
  function calc(b, ts, krw){
    var sh = b.sh > 0 ? b.sh : 0;
    var cost = sh > EPS ? (b.avg > 0 ? sh * b.avg : null) : 0;                       /* 그 종목 통화로 든 돈 */
    var won = sh > EPS ? (krw ? cost : (cost != null && b.fx > 0 ? cost * b.fx : null)) : 0;   /* 원화로 든 돈 */
    var out = { sells:[], over:[], fees:0 };
    ts.slice().sort(order).forEach(function(t){
      if(t.k === 'split'){ sh *= t.r; return; }
      var fx = krw ? 1 : t.fx;
      if(t.k === 'buy'){
        if(sh <= EPS){ sh = 0; cost = 0; won = 0; }
        var cost0 = cost;
        cost = cost == null ? null : cost + t.q * t.p;
        var f1 = fx || (cost0 > 0 && won > 0 ? won / cost0 : null);            /* 환율을 안 적었으면 그때까지의 평균 환율로 본다 — 적어 둔 매입환율을 지우지 않게 */
        won = (won == null || !f1) ? null : won + t.q * t.p * f1;
        sh += t.q; out.fees += t.fee;
        return;
      }
      var q = Math.min(t.q, sh);
      if(t.q > sh + 1e-7) out.over.push(t.id);
      if(q <= EPS) return;
      var avg = cost == null ? null : cost / sh, wavg = won == null ? null : won / sh;
      out.sells.push(sellOf(t, q, avg, (avg > 0 && wavg != null) ? wavg / avg : null, krw));
      sh -= q;
      if(sh <= EPS){ sh = 0; cost = 0; won = 0; }
      else { if(cost != null) cost -= avg * q; if(won != null) won -= wavg * q; }
    });
    out.sh = r8(sh);
    out.avg = sh > EPS && cost != null ? rAvg(cost / sh) : null;
    out.fx = (!krw && sh > EPS && cost > 0 && won != null) ? Math.round(won / cost * 100) / 100 : null;
    return out;
  }
  function sellOf(t, q, avg, bfx, krw){
    var g = avg == null ? null : (t.p - avg) * q - t.fee, w = null;
    if(g != null){
      if(krw) w = g;
      else if(t.fx && bfx) w = t.p * q * t.fx - avg * q * bfx - t.fee * t.fx;
    }
    return { id:t.id, date:t.date, q:q, p:t.p, fee:t.fee, avg:avg, fx:bfx, sfx:t.fx, gain:g, won:w };
  }

  /* ══════════ 저장소 ══════════ */
  function J(){ return window.__nnJournal; }
  function readA(){ try{ var o = JSON.parse(localStorage.getItem(AK)); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; }catch(e){ return null; } }
  function writeA(o){
    try{ localStorage.setItem(AK, JSON.stringify(o)); }catch(e){ return false; }
    try{ window.dispatchEvent(new CustomEvent('nn:assets')); }catch(e){}
    return true;
  }
  function isKrw(row){ return (row.ccy || 'USD') === 'KRW'; }
  function vals(row){
    var a = num(row.avgPrice), f = num(row.buyFx);
    return { sh:Math.max(0, n0(row.shares)), avg:a > 0 ? a : null, fx:f > 0 ? f : null };
  }
  function near(a, b){ a = a || 0; b = b || 0; return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)); }
  function same(a, b){ return near(a.sh, b.sh) && near(a.avg, b.avg) && near(a.fx, b.fx); }
  function allTrades(){ var j = J(); try{ return j ? j.all() : []; }catch(e){ return []; } }
  function tradesOf(rowId, list){ return (list || allTrades()).filter(function(x){ return x && x.pos === rowId; }); }
  function usable(list, skip){ var o = []; list.forEach(function(x){ if(skip && has(skip, x.id)) return; var t = toTrade(x); if(t) o.push(t); }); return o; }

  /* 손으로 고친 값을 새 출발점으로 — 지금까지 센 매매는 x 로(판 것은 그때 평단을 적어 실현 손익을 지킨다) */
  function reanchor(row, cur, ts){
    var L = row.led, seen = {}, x = {};
    Object.keys(L.x || {}).forEach(function(id){ x[id] = L.x[id]; });
    ((row.ledo && row.ledo.i) || []).forEach(function(id){ seen[id] = 1; });
    var old = calc(L.b, usable(ts.filter(function(t){ return seen[t.id]; }), L.x), isKrw(row)), sold = {};
    old.sells.forEach(function(s){ sold[s.id] = s.avg == null ? 1 : [s.avg, s.fx || 0]; });
    Object.keys(seen).forEach(function(id){ if(!has(x, id)) x[id] = sold[id] || 1; });
    row.led = { b:cur, x:x };
  }
  /* 한 줄 다시 세기 → 바뀌었으면 true */
  function settle(row, ts){
    var before = JSON.stringify([row.shares, row.avgPrice, row.buyFx, row.led, row.ledo]);
    if(!row.led && !ts.length) return false;
    var cur = vals(row);
    if(!row.led) row.led = { b:cur, x:{} };
    else if(row.ledo && !same(cur, row.ledo)) reanchor(row, cur, ts);
    var live = usable(ts, row.led.x), b = row.led.b;
    if(!live.length && !Object.keys(row.led.x).length){          /* 반영한 매매가 하나도 없다 — 출발점으로 되돌리고 걷는다 */
      if(row.ledo) put(row, b);
      delete row.led; delete row.ledo;
    } else {
      var r = live.length ? calc(b, live, isKrw(row)) : b;
      put(row, r);
      var v = vals(row);
      row.ledo = { sh:v.sh, avg:v.avg, fx:v.fx, i:live.map(function(t){ return t.id; }).sort() };
    }
    return before !== JSON.stringify([row.shares, row.avgPrice, row.buyFx, row.led, row.ledo]);
  }
  function put(row, r){
    var c = vals(row);
    if(!near(c.sh, r.sh)) row.shares = r.sh;
    if(!near(c.avg, r.avg)) row.avgPrice = r.avg == null ? '' : r.avg;
    if(!near(c.fx, r.fx)) row.buyFx = r.fx == null ? '' : r.fx;
  }
  /* 모두 다시 세기. opt.far = 다른 기기 · 다른 창에서 온 것(매매가 아직 안 왔을 수 있어 '없어진 매매'는 조금 기다렸다 센다) */
  var farTimer = 0;
  function sync(opt){
    if(window.__nnFrozenKeys) return false;
    var A = readA(); if(!A || !Array.isArray(A.stocks) || !A.stocks.length || !J()) return false;
    var by = {}, any = false, all = allTrades(), known = {};
    all.forEach(function(x){ known[x.id] = 1; if(x.pos){ (by[x.pos] = by[x.pos] || []).push(x); any = true; } });
    if(!any && !A.stocks.some(function(s){ return s && s.led; })) return false;
    var ch = false, wait = false;
    A.stocks.forEach(function(row){
      if(!row || !row.id) return;
      if(opt && opt.far && row.ledo && (row.ledo.i || []).some(function(id){ return !known[id]; })){ wait = true; return; }
      if(settle(row, by[row.id] || [])) ch = true;
    });
    if(wait){ clearTimeout(farTimer); farTimer = setTimeout(function(){ sync(); }, 8000); }
    return ch ? writeA(A) : false;
  }

  /* ══════════ 화면이 묻는 것 ══════════ */
  function ccyOf(tk){
    tk = up(tk);
    var A = readA(), row = A && (A.stocks || []).filter(function(s){ return s && up(s.ticker) === tk; })[0];
    if(row && row.ccy) return row.ccy;
    return /^\d[0-9A-Z]{5}$/.test(tk) ? 'KRW' : 'USD';
  }
  function posId(tk, ccy){ return 'tr_' + up(tk).replace(/[^A-Z0-9.\-가-힣]/g, '') + '_' + (ccy || 'USD'); }
  function rowsOf(tk){ tk = up(tk); var A = readA(); return tk && A ? (A.stocks || []).filter(function(s){ return s && s.id && up(s.ticker) === tk; }) : []; }
  /* 정말 갖고 있는가 — ASSETS 에 수량이 있는 것. 수량 칸을 한 번도 안 채운 줄은 예전처럼 '갖고 있음'으로 본다(0 은 아님) */
  function isHeld(s){ var raw = String(s.shares == null ? '' : s.shares).trim(); return raw === '' ? !s.led : n0(s.shares) > 0; }
  function heldMap(){
    var A = readA(), m = {};
    ((A && A.stocks) || []).forEach(function(s){ var t = up(s && s.ticker); if(!t || !isHeld(s)) return; if(!m[t]) m[t] = s; });
    return m;
  }
  function held(tk){ return !!heldMap()[up(tk)]; }

  /* 저장하기 전에 미리 보기. c = { id?, action, asset, qty, price, fee, fx, ratio, date, ccy, pos? }
     → { rows, row, isNew, from:{sh,avg}, to:{sh,avg}, sell, over, old(손으로 맞추기 전 기록), why(못 하는 까닭) } */
  function plan(c){
    var ccy = c.ccy || ccyOf(c.asset), rows = rowsOf(c.asset).filter(function(r){ return (r.ccy || 'USD') === ccy; });
    var row = rows.filter(function(r){ return r.id === c.pos; })[0] || rows.filter(isHeld)[0] || rows[0] || null;
    var out = { rows:rows, row:row, isNew:!row, ccy:ccy, why:'' };
    var k = KIND[c.action];
    if(!k){ out.why = 'none'; return out; }
    if(!up(c.asset)){ out.why = 'asset'; return out; }
    var ts = row ? tradesOf(row.id).filter(function(x){ return x.id !== c.id; }) : [];
    var copy = row ? JSON.parse(JSON.stringify(row)) : { shares:0, avgPrice:'', buyFx:'', ccy:ccy };
    if(c.id && row && row.led && has(row.led.x, c.id)){ out.old = true; out.from = out.to = vals(row); return out; }
    settle(copy, ts); out.from = vals(copy);
    var me = { id:c.id || '~', action:c.action, asset:c.asset, qty:c.qty, price:c.price, fee:c.fee, fx:c.fx, ratio:c.ratio, date:c.date || ymd(), createdAt:c.createdAt || new Date().toISOString() };
    var t = toTrade(me);
    if(!t){ out.why = k === 'split' ? 'ratio' : 'num'; return out; }
    if(k !== 'buy' && !(out.from.sh > 0)){ out.why = 'nohold'; return out; }
    var b = copy.led ? copy.led.b : vals(copy), r = calc(b, usable(ts, copy.led && copy.led.x).concat([t]), ccy === 'KRW');
    out.to = { sh:r.sh, avg:r.avg, fx:r.fx };
    out.sell = r.sells.filter(function(s){ return s.id === me.id; })[0] || null;
    out.over = r.over.indexOf(me.id) >= 0;
    return out;
  }
  /* 처음 사는 종목 — ASSETS 에 빈 줄을 하나 만든다. 같은 이름의 줄을 지웠다가 다시 만들면 예전 매매는 다시 세지 않는다 */
  function ensureRow(tk, ccy, name, price){
    var A = readA() || {}, id = posId(tk, ccy);
    if(!Array.isArray(A.stocks)) A.stocks = [];
    if(A.stocks.some(function(s){ return s && s.id === id; })) return { id:id, made:false };
    var x = {}; tradesOf(id).forEach(function(t){ x[t.id] = 1; });
    var row = { id:id, ticker:up(tk), name:name || '', ccy:ccy || 'USD', shares:0, avgPrice:'', curPrice:price > 0 ? price : '', buyFx:'', sector:'', divPerShare:'', led:{ b:{ sh:0, avg:null, fx:null }, x:x } };
    A.stocks.push(row);
    return writeA(A) ? { id:id, made:true } : null;
  }
  function dropRow(id){
    var A = readA(); if(!A || !Array.isArray(A.stocks)) return;
    var n = A.stocks.length;
    A.stocks = A.stocks.filter(function(s){ return !(s && s.id === id && !(n0(s.shares) > 0) && !tradesOf(id).length); });
    if(A.stocks.length !== n) writeA(A);
  }

  /* 실현 손익 — 자산에 반영한 매도만. [{id, date, tk, ccy, q, p, avg, gain, won, approx}] 새것부터 */
  function fxNow(A){ var o = window.__nnFx && window.__nnFx.peek && window.__nnFx.peek(), u = o && o.pairs && o.pairs.usdkrw; return u && u.p > 0 ? u.p : (n0(A && A.fx) || 1380); }
  function realized(tk){
    var A = readA(), out = []; if(!A) return out;
    var all = allTrades(), fx = fxNow(A); tk = up(tk);
    (A.stocks || []).forEach(function(row){
      if(!row || !row.led || (tk && up(row.ticker) !== tk)) return;
      var krw = isKrw(row), ts = tradesOf(row.id, all);
      var L = calc(row.led.b, usable(ts, row.led.x), krw).sells;
      ts.forEach(function(j){
        var z = row.led.x[j.id]; if(!Array.isArray(z)) return;
        var t = toTrade(j); if(t && t.k === 'sell') L.push(sellOf(t, t.q, z[0], z[1] || null, krw));
      });
      L.forEach(function(s){
        if(s.gain == null) return;
        s.tk = up(row.ticker); s.nm = row.name || ''; s.ccy = row.ccy || 'USD'; s.row = row.id;
        if(s.won == null){ s.won = s.gain * (s.sfx || fx); s.approx = true; }
        out.push(s);
      });
    });
    return out.sort(function(a, b){ return String(b.date).localeCompare(String(a.date)); });
  }
  function sumOf(L){ var o = { n:L.length, won:0, approx:false }; L.forEach(function(s){ o.won += s.won; if(s.approx) o.approx = true; }); return o; }

  /* 한 종목의 보유 한 장 — 줄이 여럿이면 더한다(같은 통화끼리) */
  function summary(tk){
    var A = readA(), rows = rowsOf(tk), fx = fxNow(A), out = { held:false, sh:0, ccy:'', rows:rows, linked:0, fx:fx };
    if(!rows.length) return out;
    var ccy = (rows.filter(isHeld)[0] || rows[0]).ccy || 'USD', cost = 0, known = true, val = 0, bw = 0, bk = true;
    rows.forEach(function(s){
      if((s.ccy || 'USD') !== ccy) return;
      var v = vals(s), cur = n0(s.curPrice) || v.avg || 0;
      out.sh += v.sh; val += v.sh * cur;
      if(v.sh > 0){ if(v.avg) cost += v.sh * v.avg; else known = false; if(v.avg && v.fx) bw += v.sh * v.avg * v.fx; else bk = false; }
      if(s.ledo) out.linked += (s.ledo.i || []).length + Object.keys(s.led.x).length;
      if(isHeld(s)) out.held = true;
    });
    out.ccy = ccy; out.sh = r8(out.sh); out.val = val;
    out.avg = out.sh > 0 && known ? cost / out.sh : null;
    out.cur = out.sh > 0 ? val / out.sh : n0(rows[0].curPrice);
    out.valWon = ccy === 'KRW' ? val : val * fx;
    if(out.sh > 0 && known){
      out.pl = val - cost; out.plp = cost > 0 ? (val / cost - 1) * 100 : 0;
      out.plWon = ccy === 'KRW' ? out.pl : val * fx - (bk ? bw : cost * fx); out.noFx = ccy !== 'KRW' && !bk;
    }
    return out;
  }

  window.__nnPos = { calc:calc, toTrade:toTrade, sync:sync, settle:settle, heldMap:heldMap, held:held, isHeld:isHeld, rowsOf:rowsOf, num:num, plan:plan, ensureRow:ensureRow, dropRow:dropRow,
                     realized:realized, sum:sumOf, summary:summary, ccyOf:ccyOf, posId:posId, tradesOf:tradesOf, fxNow:function(){ return fxNow(readA()); } };

  /* ── 언제 다시 세나 ── */
  window.addEventListener('nn:journal', function(){ sync(); });                                      /* 이 화면에서 매매를 적거나 고치거나 지움 */
  window.addEventListener('storage', function(e){ if(!e || e.key === AK || e.key === 'nn_journal_v1') far(); });   /* 다른 창 · 다른 기기 */
  window.addEventListener('nn:sync', function(){ far(); });
  var t1 = 0;
  function far(){ clearTimeout(t1); t1 = setTimeout(function(){
    var C = window.__nnCloud; try{ if(C && C.state && C.state().checking) return far(); }catch(e){}
    sync({ far:true });
  }, 500); }
  setTimeout(far, 4000);
})();
