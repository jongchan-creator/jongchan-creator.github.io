/* ══════════════════════════════════════════════════════════════════
   NEWNORMAL — 리서치 탭 [발굴 DISCOVER] (nn-research.js)   2026-11-30 · §11-R
   위에서 아래로: 검색 한 줄 → 01 어떤 종목을 찾으세요?(갈래 4개) → 02 직접 찾기 도구(접힘)
   · 갈래: 꾸준한 복리형 · 텐베거 도전형 · 지금 주목받는 테마 · 구루들의 선택
   · 점수 없음 — 객관 지표만. 기준은 켜고 끄고 숫자를 바꿀 수 있다(nn_rx_crit_v1 · 클라우드)
   · 후보 고르기는 '자동 + 직접 고정' (📌 고정 · 빼기 · 되살리기 — nn_rx_pins_v1 · 클라우드)
   · 숫자는 nn-rx-data.js 가 원본(SEC · Yahoo)에서 받아 계산한다. 이 파일은 그리기만.
   · v2(2026-11-30): 카드마다 [숫자 근거 · 원문](접힘) — 계산식 · 기간 · Yahoo 비교 기준 · 10-K 원문 링크 / 갈래 패널 4개를 거의 불투명한 어두운 유리로
   [팔로업 FOLLOW-UP] 화면은 nn-follow.js (window.__rxFollow)
   window.__nnResearch = { mode(), setMode(m, o), lane(id), refresh(lane) }
   ══════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if (window.__nnResearch) return;
  var D = window.__rxData;
  var root = document.getElementById('rxRoot');
  if (!D || !root) return;

  var PK = 'nn_rx_pins_v1', LK = 'nn_rx_lane_v1';
  var ORDER = ['comp', 'ten', 'theme', 'guru'];
  var S = { mode: 'discover', lane: D.lsGet(LK, 'comp'), crit: false, page: {}, gtab: 'all', res: {}, busy: {}, prog: {}, err: {}, newN: D.lsGet('nn_rx_newn_v1', {}) || {}, rankOpen: false, menu: null, hidOpen: false, daily: {}, bOpen: {} };
  if (ORDER.indexOf(S.lane) < 0) S.lane = 'comp';

  function esc(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function isNum(v){ return typeof v === 'number' && isFinite(v); }
  var MINUS = '\u2212';
  function sgn(v, d){ if (!isNum(v)) return '—'; var a = Math.abs(v).toFixed(d == null ? 1 : d); if (+a === 0) return a; return (v > 0 ? '+' : MINUS) + a; }
  function pct(v, d){ return isNum(v) ? sgn(v, d) + '%' : '—'; }
  function pctU(v, d){ if (!isNum(v)) return '—'; var a = Math.abs(v).toFixed(d == null ? 0 : d); return (v < 0 && +a !== 0 ? MINUS : '') + a + '%'; }
  function money(v){ if (!isNum(v)) return '—'; var a = Math.abs(v), s = v < 0 ? MINUS : ''; if (a >= 1e12) return s + '$' + (a / 1e12).toFixed(2) + 'T'; if (a >= 1e9) return s + '$' + (a / 1e9).toFixed(a >= 1e11 ? 0 : 1) + 'B'; if (a >= 1e6) return s + '$' + (a / 1e6).toFixed(0) + 'M'; return s + '$' + Math.round(a).toLocaleString('en-US'); }
  function px(v, cur){ if (!isNum(v)) return '—'; if (cur && cur !== 'USD') return v.toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' ' + cur; return '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function md(t){ if (!t) return ''; var d = new Date(t * 1000); return (d.getMonth() + 1) + '/' + d.getDate(); }
  function ago(ms){ if (!ms) return ''; var s = (Date.now() - ms) / 1000; if (s < 90) return '방금'; if (s < 3600) return Math.round(s / 60) + '분 전'; if (s < 86400) return Math.round(s / 3600) + '시간 전'; return Math.round(s / 86400) + '일 전'; }
  function toast(m, o){ if (window.__nnToast) window.__nnToast(m, o || {}); }

  /* ════════ 모양 ════════ */
  var CSS = [
    '#page-research .rx{max-width:1300px;margin:0 auto;padding:6px 2.5rem 120px;font-family:Pretendard,sans-serif;color:#f0ede6;word-break:keep-all;overflow-wrap:anywhere}',
    '.rx *{box-sizing:border-box}',
    '.rx button{font-family:inherit;cursor:pointer}',
    '.rx [hidden]{display:none!important}',
    '.rx-mode{display:flex;align-items:center;gap:6px;margin:0 0 30px;padding:5px;border-radius:14px;background:rgba(0,0,0,.42);border:1px solid rgba(255,255,255,.1);width:max-content;max-width:100%}',
    '.rx-mode button{display:flex;align-items:center;gap:8px;padding:10px 20px;border:0;border-radius:10px;font-size:14px;font-weight:700;color:rgba(240,237,230,.6);background:transparent;transition:background .2s,color .2s}',
    '.rx-mode button:hover{color:#f0ede6}',
    '.rx-mode button small{font:600 10.5px Orbitron,sans-serif;letter-spacing:.12em;opacity:.7}',
    '.rx-mode button.on{color:#0a0a0e;background:#ccff00}',
    '.rx-mode button b{font:700 11px Orbitron,sans-serif;padding:2px 7px;border-radius:999px;background:rgba(204,255,0,.16);color:#ccff00}',
    '.rx-mode button.on b{background:rgba(0,0,0,.18);color:#0a0a0e}',
    /* 검색 한 줄 */
    '.rx-search{display:flex;align-items:center;gap:14px;margin:0 0 50px}',
    '.rx-search .lb{font-size:12px;color:rgba(240,237,230,.5);white-space:nowrap}',
    '.rx-sbox-wrap{position:relative;flex:1;min-width:0}',
    '.rx-sbox{display:flex;align-items:center;gap:10px;height:48px;padding:0 6px 0 16px;border-radius:13px;background:rgba(0,0,0,.42);border:1px solid rgba(255,255,255,.12);transition:border-color .2s}',
    '.rx-sbox:focus-within{border-color:rgba(204,255,0,.45)}',
    '.rx-sbox svg{width:17px;height:17px;color:rgba(240,237,230,.45);flex-shrink:0}',
    '.rx-sbox input{flex:1;min-width:0;background:transparent;border:0;outline:0;color:#fff;font-size:14px;font-family:inherit}',
    '.rx-sbox input::placeholder{color:rgba(240,237,230,.38)}',
    '.rx-sbox button{height:36px;padding:0 20px;border-radius:9px;border:0;background:#ccff00;color:#0a0a0e;font:700 12px Orbitron,sans-serif;letter-spacing:.08em}',
    '.rx-sbox-wrap #rsRecent{position:absolute;left:0;right:0;top:100%;z-index:40}',
    '.rx-recent{display:flex;gap:6px;flex-wrap:wrap}',
    '.rx-recent button{padding:6px 11px;border-radius:999px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);font:700 11.5px Orbitron,sans-serif;letter-spacing:.04em;color:rgba(240,237,230,.75)}',
    '.rx-recent button:hover{border-color:rgba(204,255,0,.45);color:#ccff00}',
    /* 칸 머리 */
    '.rx-h{display:flex;align-items:flex-end;gap:16px;margin:0 0 6px}',
    '.rx-h .n{font:400 15px "Bebas Neue",sans-serif;letter-spacing:.14em;color:#ccff00;padding:3px 10px;border:1px solid rgba(204,255,0,.32);border-radius:8px;background:rgba(204,255,0,.05)}',
    '.rx-h .t{font-size:21px;font-weight:700;letter-spacing:-.01em;color:#f5f2ec}',
    '.rx-h .r{margin-left:auto;font-size:11.5px;color:rgba(240,237,230,.42)}',
    '.rx-hs{margin:0 0 22px 62px;font-size:13px;color:rgba(240,237,230,.6)}',
    '.rx-steps{display:flex;gap:8px;margin:0 0 18px 62px;font-size:12px;color:rgba(240,237,230,.55)}',
    '.rx-steps b{color:rgba(240,237,230,.9);font-weight:600}.rx-steps i{font-style:normal;color:rgba(240,237,230,.3)}',
    /* 문 */
    '.rx-doors{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}',
    /* 사진 배경 위에서도 또렷하게 — 거의 불투명한 어두운 유리(2026-11-30 '너무 연하다' 의견) */
    '.rx-door{position:relative;display:flex;flex-direction:column;text-align:left;padding:20px 20px 18px;border-radius:18px;border:1px solid rgba(255,255,255,.14);background:linear-gradient(160deg,rgba(34,38,36,.95),rgba(14,16,15,.95) 62%);-webkit-backdrop-filter:blur(14px) saturate(120%);backdrop-filter:blur(14px) saturate(120%);box-shadow:inset 0 1px 0 rgba(255,255,255,.07),0 14px 34px -20px rgba(0,0,0,.9);color:inherit;transition:border-color .2s,transform .2s,box-shadow .2s}',
    '.rx-door:hover{border-color:rgba(255,255,255,.28);transform:translateY(-1px)}',
    '.rx-door.on{border-color:var(--lc);box-shadow:0 0 0 1px color-mix(in srgb,var(--lc) 45%,transparent),inset 0 1px 0 rgba(255,255,255,.08),0 18px 40px -20px color-mix(in srgb,var(--lc) 55%,transparent);background:linear-gradient(160deg,color-mix(in srgb,var(--lc) 24%,#151816),rgba(14,16,15,.96) 72%)}',
    '.rx-door.on::after{content:"";position:absolute;left:50%;bottom:-11px;width:16px;height:16px;margin-left:-8px;transform:rotate(45deg);background:#0d0f0d;border-right:1px solid var(--lc);border-bottom:1px solid var(--lc)}',
    '.rx-door .ic{width:38px;height:38px;border-radius:11px;display:grid;place-items:center;color:var(--lc);background:color-mix(in srgb,var(--lc) 16%,#121513);border:1px solid color-mix(in srgb,var(--lc) 38%,transparent)}',
    '.rx-door .ic svg{width:21px;height:21px}',
    '.rx-door .nw{position:absolute;right:16px;top:18px;font:700 10px Orbitron,sans-serif;letter-spacing:.06em;color:#0b0b0b;background:var(--lc);padding:3px 7px;border-radius:999px}',
    '.rx-door .tt{margin:16px 0 6px;font-size:17px;font-weight:700;color:#f7f4ee}',
    '.rx-door .sb{flex:1;font-size:12.8px;line-height:1.55;color:rgba(240,237,230,.8)}',
    '.rx-door .mt{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:14px;padding-top:12px;border-top:1px solid rgba(255,255,255,.1);font-size:11.5px;color:rgba(240,237,230,.7)}',
    '.rx-dots{display:inline-flex;gap:3px;margin:0 5px;vertical-align:1px}',
    '.rx-dots i{width:6px;height:6px;border-radius:50%;background:rgba(255,255,255,.16)}.rx-dots i.f{background:var(--lc)}',
    /* 갈래 판 */
    '.rx-lane{margin-top:22px;padding:26px 28px 22px;border-radius:22px;border:1px solid color-mix(in srgb,var(--lc) 38%,transparent);background:linear-gradient(180deg,rgba(13,15,13,.9),rgba(8,8,8,.82));box-shadow:0 30px 70px -40px rgba(0,0,0,.95)}',
    '.rx-lh{display:flex;align-items:baseline;gap:12px}',
    '.rx-lh .tt{font-size:19px;font-weight:700;color:var(--lc);white-space:nowrap}',
    '.rx-lh .pp{font-size:13px;color:rgba(240,237,230,.72)}',
    '.rx-crit{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:14px 0 4px}',
    '.rx-crit .lb{font-size:12px;color:rgba(240,237,230,.5)}',
    '.rx-crit .c{padding:6px 11px;border-radius:999px;font-size:12px;color:rgba(240,237,230,.85);background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.09)}',
    '.rx-crit .c b{color:var(--lc);font-weight:700;margin-right:4px}',
    '.rx-crit .c i{font-style:normal;color:rgba(240,237,230,.45);margin-left:5px}',
    '.rx-crit .adj{padding:6px 12px;border-radius:999px;font-size:12px;font-weight:600;color:var(--lc);background:transparent;border:1px dashed color-mix(in srgb,var(--lc) 55%,transparent)}',
    '.rx-crit .adj span{opacity:.7;font-weight:500}',
    '.rx-bar2{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;margin:8px 0 0;font-size:11.5px;color:rgba(240,237,230,.48)}',
    '.rx-bar2 select{padding:5px 8px;border-radius:8px;border:1px solid rgba(255,255,255,.14);background:#111311;color:rgba(240,237,230,.85);font:inherit;font-size:12px}',
    '.rx-bar2 .pool{margin-left:auto;text-align:right}',
    '.rx-bar2 .rf{padding:4px 9px;border-radius:8px;border:1px solid rgba(255,255,255,.14);background:transparent;color:rgba(240,237,230,.75);font-size:12px}',
    '.rx-cards{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;margin-top:18px}',
    '.rx-card{position:relative;display:flex;flex-direction:column;min-width:0;padding:16px 16px 14px;border-radius:16px;border:1px solid rgba(255,255,255,.085);background:linear-gradient(160deg,rgba(255,255,255,.05),rgba(255,255,255,.012) 60%)}',
    '.rx-card.out{opacity:.72}',
    '.rx-card .top{display:flex;align-items:baseline;gap:8px;min-width:0}',
    '.rx-card .tk{font:700 15px Orbitron,sans-serif;letter-spacing:.04em;color:#fff}',
    '.rx-card .nm{font-size:12px;color:rgba(240,237,230,.55);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1}',
    '.rx-card .mn{margin-left:auto;color:rgba(240,237,230,.5);font-size:15px;line-height:1;letter-spacing:.1em;background:transparent;border:0;padding:2px 4px;border-radius:6px}',
    '.rx-card .mn:hover{background:rgba(255,255,255,.08);color:#fff}',
    '.rx-card .bdg{position:absolute;left:16px;top:-9px;display:flex;gap:5px}',
    '.rx-card .bdg span{font:700 9.5px Orbitron,sans-serif;letter-spacing:.06em;padding:3px 7px;border-radius:999px}',
    '.rx-card .bdg .nw{color:#0b0b0b;background:var(--lc)}.rx-card .bdg .pn{color:var(--lc);background:#101210;border:1px solid var(--lc)}.rx-card .bdg .ot{color:#ffb9a8;background:#1a1110;border:1px solid rgba(255,157,138,.5)}',
    '.rx-spark{display:block;width:100%;margin:12px 0 10px}',
    '.rx-nospark{height:44px;margin:12px 0 10px;border-radius:8px;background:rgba(255,255,255,.025);display:grid;place-items:center;font-size:11px;color:rgba(240,237,230,.35)}',
    '.rx-m{display:grid;gap:7px;padding:11px 0;border-top:1px solid rgba(255,255,255,.07)}',
    '.rx-m>div{display:flex;align-items:baseline;justify-content:space-between;gap:8px}',
    '.rx-m .l{font-size:11.5px;color:rgba(240,237,230,.55)}',
    '.rx-m .v{font-size:15px;font-weight:700;font-variant-numeric:tabular-nums;color:#f5f2ec;white-space:nowrap}',
    '.rx-m .v.up{color:#8fe0a6}.rx-m .v.dn{color:#ff9d8a}.rx-m .v.na{color:rgba(240,237,230,.35);font-weight:500;font-size:13px}',
    '.rx-yr{padding:10px 0 4px;border-top:1px solid rgba(255,255,255,.07)}',
    '.rx-yr .yh{display:flex;justify-content:space-between;font-size:11px;color:rgba(240,237,230,.5);margin-bottom:6px}',
    '.rx-yr .yh b{color:rgba(240,237,230,.85);font-weight:600}',
    '.rx-yr .yb{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;height:44px;position:relative}',
    '.rx-yr .yb::after{content:"";position:absolute;left:0;right:0;top:30px;height:1px;background:rgba(255,255,255,.14)}',
    '.rx-yr .col{position:relative;height:44px}',
    '.rx-yr .col i{position:absolute;left:18%;right:18%;border-radius:2px}',
    '.rx-yr .col i.u{bottom:14px;background:#8fe0a6}.rx-yr .col i.d{top:30px;background:#ff9d8a}',
    '.rx-yr .yl{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;margin-top:4px;text-align:center;font-size:10px;font-variant-numeric:tabular-nums;color:rgba(240,237,230,.6)}',
    '.rx-yr .yl span b{display:block;font-weight:600;color:rgba(240,237,230,.42);font-size:9.5px}',
    '.rx-why{margin:10px 0 8px;font-size:11.8px;line-height:1.5;color:rgba(240,237,230,.66);flex:1}',
    '.rx-src{margin:0 0 10px;font-size:10.5px;line-height:1.45;color:rgba(240,237,230,.36)}',
    '.rx-bs{margin:-2px 0 10px}',
    '.rx-bs summary{display:inline-flex;align-items:center;gap:5px;cursor:pointer;list-style:none;font-size:11px;font-weight:600;color:rgba(240,237,230,.58);padding:2px 0}',
    '.rx-bs summary::-webkit-details-marker{display:none}',
    '.rx-bs summary::before{content:"";width:0;height:0;border-left:5px solid var(--lc);border-top:4px solid transparent;border-bottom:4px solid transparent;transition:transform .15s}',
    '.rx-bs[open] summary::before{transform:rotate(90deg)}',
    '.rx-bs summary:hover{color:#f0ede6}',
    '.rx-bs .bd{display:grid;gap:9px;margin-top:8px;padding:10px 11px;border-radius:10px;background:rgba(0,0,0,.32);border:1px solid rgba(255,255,255,.07);font-size:11px;line-height:1.6;color:rgba(240,237,230,.72);font-variant-numeric:tabular-nums}',
    '.rx-bs .bd p{margin:0}',
    '.rx-bs .bd b{color:#f5f2ec;font-weight:600}',
    '.rx-bs .bd i{font-style:normal;color:rgba(240,237,230,.45)}',
    '.rx-bs .bd a{color:var(--lc);text-decoration:underline;text-underline-offset:2px}',
    '.rx-bs .bd .fx{color:#ffd28a}',
    '.rx-who{display:flex;flex-wrap:wrap;gap:4px;margin:10px 0 2px}',
    '.rx-who span{min-width:26px;height:26px;padding:0 6px;border-radius:999px;display:inline-grid;place-items:center;font:700 10.5px Orbitron,sans-serif;color:#0b0b0b;background:var(--lc)}',
    '.rx-who span.n{background:transparent;color:var(--lc);border:1px solid var(--lc)}',
    '.rx-btns{display:flex;gap:6px}',
    '.rx-btns button{flex:1;height:32px;border-radius:9px;font:600 12px Pretendard,sans-serif}',
    '.rx-btns .g{background:transparent;border:1px solid rgba(255,255,255,.16);color:rgba(240,237,230,.85)}',
    '.rx-btns .g:hover{border-color:rgba(255,255,255,.35);color:#fff}',
    '.rx-btns .p{background:color-mix(in srgb,var(--lc) 16%,transparent);border:1px solid color-mix(in srgb,var(--lc) 55%,transparent);color:var(--lc)}',
    '.rx-btns .p.on{background:transparent;border-style:dashed}',
    '.rx-lf{display:flex;align-items:center;flex-wrap:wrap;gap:10px 14px;margin-top:16px;font-size:12px;color:rgba(240,237,230,.5)}',
    '.rx-lf button{padding:7px 14px;border-radius:9px;border:1px solid rgba(255,255,255,.14);background:transparent;color:rgba(240,237,230,.85);font-size:12px}',
    '.rx-lf button:disabled{opacity:.35;cursor:default}',
    '.rx-lf .lnk{padding:0;border:0;text-decoration:underline;text-underline-offset:3px;color:rgba(240,237,230,.7)}',
    '.rx-lf .disc{margin-left:auto;font-size:11px;color:rgba(240,237,230,.38)}',
    '.rx-fb{margin-top:10px;font-size:11.5px;color:rgba(240,237,230,.45);line-height:1.6}',
    '.rx-fb b{color:rgba(240,237,230,.7);font-weight:600}',
    '.rx-hid{margin-top:10px;display:flex;flex-wrap:wrap;gap:6px}',
    '.rx-hid button{padding:5px 10px;border-radius:999px;border:1px dashed rgba(255,255,255,.2);background:transparent;color:rgba(240,237,230,.75);font:700 11px Orbitron,sans-serif}',
    '.rx-menu{position:absolute;right:10px;top:38px;z-index:20;min-width:150px;padding:6px;border-radius:12px;background:#121412;border:1px solid rgba(255,255,255,.14);box-shadow:0 18px 40px rgba(0,0,0,.6)}',
    '.rx-menu button{display:block;width:100%;text-align:left;padding:8px 10px;border:0;border-radius:8px;background:transparent;color:rgba(240,237,230,.88);font-size:12.5px}',
    '.rx-menu button:hover{background:rgba(255,255,255,.07)}',
    /* 진행 · 안내 */
    '.rx-prog{margin-top:18px;padding:14px 16px;border-radius:14px;background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.07);font-size:12.5px;color:rgba(240,237,230,.7)}',
    '.rx-prog .bar{height:4px;margin-top:10px;border-radius:2px;background:rgba(255,255,255,.07);overflow:hidden}',
    '.rx-prog .bar i{display:block;height:100%;width:0;background:var(--lc);transition:width .3s}',
    '.rx-skel{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;margin-top:14px}',
    '.rx-skel div{height:270px;border-radius:16px;background:linear-gradient(100deg,rgba(255,255,255,.03) 30%,rgba(255,255,255,.07) 50%,rgba(255,255,255,.03) 70%);background-size:300% 100%;animation:rxSk 1.6s ease-in-out infinite}',
    '@keyframes rxSk{0%{background-position:100% 0}100%{background-position:0 0}}',
    '.rx-msg{margin-top:18px;padding:16px 18px;border-radius:14px;border:1px solid rgba(255,190,120,.35);background:rgba(255,170,80,.06);font-size:13px;line-height:1.6;color:rgba(255,222,190,.92)}',
    '.rx-msg b{color:#ffd9b0}',
    '.rx-msg button{margin-top:10px;padding:7px 14px;border-radius:9px;border:1px solid rgba(255,214,170,.5);background:transparent;color:#ffd9b0;font-size:12px}',
    '.rx-warn{margin-top:10px;font-size:11.5px;color:rgba(255,200,150,.8)}',
    '.rx-empty{margin-top:18px;padding:22px;border-radius:14px;border:1px dashed rgba(255,255,255,.14);text-align:center;font-size:13px;color:rgba(240,237,230,.6);line-height:1.6}',
    /* 기준 설명 · 조절 */
    '.rx-crp{margin-top:16px;padding:18px 18px 8px;border-radius:16px;background:rgba(255,255,255,.022);border:1px solid rgba(255,255,255,.08)}',
    '.rx-crp-h{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;margin-bottom:14px;font-size:12.5px;color:rgba(240,237,230,.65)}',
    '.rx-crp-h b{font-size:14px;color:#f5f2ec}',
    '.rx-crp-h button{margin-left:auto;padding:6px 11px;border-radius:8px;border:1px solid rgba(255,255,255,.14);background:transparent;color:rgba(240,237,230,.8);font-size:12px}',
    '.rx-crg{margin-bottom:14px}',
    '.rx-crg .gh{font:700 11px Pretendard,sans-serif;letter-spacing:.14em;color:var(--lc);margin:0 0 8px 2px}',
    '.rx-crs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}',
    '.rx-cr{padding:13px 15px 12px;border-radius:13px;background:rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.07)}',
    '.rx-cr.on{border-color:color-mix(in srgb,var(--lc) 40%,transparent);background:color-mix(in srgb,var(--lc) 5%,rgba(0,0,0,.28))}',
    '.rx-cr .hd{display:flex;align-items:center;flex-wrap:wrap;gap:8px 10px}',
    '.rx-sw{position:relative;width:30px;height:17px;border-radius:999px;background:rgba(255,255,255,.14);flex-shrink:0;border:0;padding:0}',
    '.rx-sw::after{content:"";position:absolute;top:2px;left:2px;width:13px;height:13px;border-radius:50%;background:#bbb;transition:left .18s}',
    '.rx-sw.on{background:var(--lc)}.rx-sw.on::after{left:15px;background:#0b0b0b}',
    '.rx-sw.show{background:rgba(255,255,255,.06);border:1px dashed rgba(255,255,255,.28);cursor:default}.rx-sw.show::after{display:none}',
    '.rx-cr .nm{font-size:13.5px;font-weight:700;color:#f3f0ea}',
    '.rx-val{margin-left:auto;display:inline-flex;align-items:center;gap:5px;padding:4px 8px;border-radius:9px;font-size:12px;font-weight:600;color:var(--lc);background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);white-space:nowrap}',
    '.rx-cr:not(.on) .rx-val{color:rgba(240,237,230,.6)}',
    '.rx-val input{width:58px;padding:3px 5px;border-radius:6px;border:1px solid rgba(255,255,255,.18);background:#0c0d0c;color:#fff;font:600 12.5px Pretendard,sans-serif;text-align:right;font-variant-numeric:tabular-nums}',
    '.rx-val input:focus{outline:0;border-color:var(--lc)}',
    '.rx-val .op{opacity:.75}',
    '.rx-cr dl{display:grid;grid-template-columns:52px 1fr;gap:5px 10px;margin:10px 0 0;font-size:12px;line-height:1.55}',
    '.rx-cr dt{color:rgba(240,237,230,.42);font-weight:600}',
    '.rx-cr dd{margin:0;color:rgba(240,237,230,.78)}',
    '.rx-cr .ft{margin-top:8px;font-size:11px;color:rgba(240,237,230,.4)}',
    '.rx-cr .ft b{color:rgba(240,237,230,.6);font-weight:600}',
    /* 테마 */
    '.rx-themes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-top:18px}',
    '.rx-th{padding:18px 20px 16px;border-radius:16px;border:1px solid rgba(255,255,255,.085);background:linear-gradient(160deg,rgba(255,255,255,.05),rgba(255,255,255,.012) 60%);min-width:0}',
    '.rx-th .rk{display:flex;align-items:center;flex-wrap:wrap;gap:8px;font:700 12px Orbitron,sans-serif;color:var(--lc)}',
    '.rx-th .rk em{font-style:normal;font:600 11px Pretendard,sans-serif;color:rgba(240,237,230,.55)}',
    '.rx-th .rk em.up{color:#8fe0a6}.rx-th .rk em.dn{color:#ff9d8a}.rx-th .rk em.nw{color:#0b0b0b;background:var(--lc);padding:1px 7px;border-radius:999px}',
    '.rx-th .nm{margin:8px 0 2px;font-size:18px;font-weight:700;color:#f7f4ee}',
    '.rx-th .etf{font-size:11.5px;color:rgba(240,237,230,.5)}',
    '.rx-bars{margin:12px 0 4px;display:grid;gap:6px}',
    '.rx-bar{display:grid;grid-template-columns:44px 1fr 56px;align-items:center;gap:8px;font-size:11.5px;color:rgba(240,237,230,.6)}',
    '.rx-bar .tr{height:6px;border-radius:3px;background:rgba(255,255,255,.07);overflow:hidden;position:relative}',
    '.rx-bar .tr i{position:absolute;top:0;bottom:0;border-radius:3px;background:linear-gradient(90deg,color-mix(in srgb,var(--lc) 50%,transparent),var(--lc))}',
    '.rx-bar .tr i.n{background:#ff9d8a}',
    '.rx-bar .v{text-align:right;font-weight:700;color:#8fe0a6;font-variant-numeric:tabular-nums}.rx-bar .v.dn{color:#ff9d8a}',
    '.rx-th .vs{font-size:11.5px;color:rgba(240,237,230,.55);margin:2px 0 10px}.rx-th .vs b{color:#8fe0a6}.rx-th .vs b.dn{color:#ff9d8a}',
    '.rx-q{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:0 0 12px}',
    '.rx-q div{padding:7px 6px;border-radius:9px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07);text-align:center}',
    '.rx-q span{display:block;font-size:10px;color:rgba(240,237,230,.48)}',
    '.rx-q b{display:block;margin-top:2px;font-size:12.5px;color:#f3f0ea}',
    '.rx-q b.hot{color:#ffb36b}.rx-q b.no{color:#ff9d8a}',
    '.rx-tks{display:flex;flex-wrap:wrap;gap:6px;padding-top:12px;border-top:1px solid rgba(255,255,255,.07)}',
    '.rx-tks .l{width:100%;font-size:10.5px;color:rgba(240,237,230,.45);margin-bottom:2px}',
    '.rx-tks button,.rx-tks span.x{padding:5px 9px;border-radius:8px;font:700 11px Orbitron,sans-serif;letter-spacing:.04em;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);color:rgba(240,237,230,.85)}',
    '.rx-tks button:hover{border-color:var(--lc);color:var(--lc)}',
    '.rx-tks span.x{font:600 11px Pretendard,sans-serif;color:rgba(240,237,230,.6)}',
    '.rx-tks i{font-style:normal;font:500 10px Pretendard,sans-serif;color:rgba(240,237,230,.45);margin-left:4px}',
    '.rx-allth{margin-top:14px}',
    '.rx-allth>button{width:100%;text-align:left;padding:12px 16px;border-radius:12px;border:1px dashed rgba(255,255,255,.14);background:transparent;font-size:12.5px;color:rgba(240,237,230,.68)}',
    '.rx-rank{width:100%;margin-top:10px;border-collapse:collapse;font-size:12px;font-variant-numeric:tabular-nums}',
    '.rx-rank th{font-weight:600;font-size:11px;color:rgba(240,237,230,.5);text-align:right;padding:7px 8px;border-bottom:1px solid rgba(255,255,255,.1);white-space:nowrap}',
    '.rx-rank td{padding:7px 8px;text-align:right;border-bottom:1px solid rgba(255,255,255,.05);color:#f0ede6;white-space:nowrap}',
    '.rx-rank th:nth-child(2),.rx-rank td:nth-child(2){text-align:left}',
    '.rx-rank td.up{color:#8fe0a6}.rx-rank td.dn{color:#ff9d8a}.rx-rank td.ok{color:var(--lc)}.rx-rank td.no{color:rgba(240,237,230,.35)}',
    '.rx-rankw{overflow-x:auto}',
    /* 구루 탭 */
    '.rx-gtabs{display:flex;flex-wrap:wrap;gap:6px;margin-top:14px}',
    '.rx-gtabs button{padding:7px 13px;border-radius:999px;border:1px solid rgba(255,255,255,.12);background:transparent;color:rgba(240,237,230,.7);font-size:12px}',
    '.rx-gtabs button.on{background:var(--lc);border-color:var(--lc);color:#0b0b0b;font-weight:700}',
    /* 도구 */
    '.rx-sec{margin-top:90px}',
    '.rx-tools{display:grid;gap:10px}',
    '.rx-tool{border-radius:14px;border:1px solid rgba(255,255,255,.13);background:linear-gradient(160deg,rgba(30,34,32,.93),rgba(14,16,15,.93) 62%);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}',
    '.rx-tool>button.hd{display:flex;align-items:center;gap:16px;width:100%;padding:16px 20px;border:0;background:transparent;color:inherit;text-align:left}',
    '.rx-tool .tt{font-size:14.5px;font-weight:700;color:#f3f0ea}.rx-tool .ds{font-size:12px;color:rgba(240,237,230,.68);margin-top:3px}',
    '.rx-tool .op{margin-left:auto;font-size:12px;padding:8px 14px;border-radius:9px;border:1px solid rgba(204,255,0,.35);color:#ccff00;white-space:nowrap}',
    '.rx-tool-body{max-height:0;overflow:hidden;transition:max-height .45s ease}',
    '.rx-tool.open .rx-tool-body{max-height:none;overflow:visible}',
    '.rx-tool-body>.macro-card{margin:0 12px 14px!important}',
    /* 휴대폰 */
    '@media (max-width:1100px){.rx-cards,.rx-skel{grid-template-columns:repeat(3,minmax(0,1fr))}.rx-themes{grid-template-columns:repeat(2,minmax(0,1fr))}}',
    '@media (max-width:760px){',
    '  #page-research .rx{padding:0 16px 90px}',
    '  .rx-mode{width:100%}.rx-mode button{flex:1;justify-content:center;padding:10px 8px}.rx-mode button small{display:none}',
    '  .rx-search{flex-wrap:wrap;margin-bottom:34px}.rx-search .lb,.rx-recent{display:none}',
    '  .rx-h .t{font-size:18px}.rx-h .r{display:none}.rx-hs,.rx-steps{margin-left:0}',
    '  .rx-steps{flex-wrap:wrap}',
    '  .rx-doors{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}',
    '  .rx-door{padding:16px 14px 14px}.rx-door .sb{font-size:12px}.rx-door .mt{flex-direction:column;gap:4px}',
    '  .rx-door.on::after{display:none}',
    '  .rx-lane{padding:20px 16px 18px;border-radius:18px}.rx-lh{flex-direction:column;gap:4px}',
    '  .rx-cards{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:10px;padding-bottom:6px}',
    '  .rx-cards>.rx-card{flex:0 0 78%;scroll-snap-align:start}',
    '  .rx-skel{grid-template-columns:1fr}.rx-skel div:nth-child(n+2){display:none}',
    '  .rx-themes{grid-template-columns:1fr}',
    '  .rx-crs{grid-template-columns:1fr}',
    '  .rx-bar2 .pool{margin-left:0;text-align:left;width:100%}',
    '  .rx-lf .disc{margin-left:0}',
    '}'
  ].join('\n');
  var st = document.createElement('style'); st.id = 'nnRxCss'; st.textContent = CSS; document.head.appendChild(st);

  var ICON = {
    comp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19 L9 13 L13 15 L21 6"/><path d="M15 6 H21 V12"/></svg>',
    ten: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20 L7 12 L10 16 L14 7 L17 12 L21 3"/><path d="M16.5 3 H21 V7.5"/></svg>',
    theme: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 12 L17.5 6.5"/><circle cx="12" cy="12" r="3.2"/><path d="M12 3.5 V5.5 M20.5 12 H18.5 M12 20.5 V18.5 M3.5 12 H5.5"/></svg>',
    guru: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><path d="M2.5 19c.8-3 3-4.5 5.5-4.5s4.7 1.5 5.5 4.5"/><path d="M13.6 15.2c.7-.5 1.5-.7 2.4-.7 2.5 0 4.7 1.5 5.5 4.5"/></svg>'
  };

  /* ════════ 작은 그림 ════════ */
  var SPK = 0;
  function spark(vals, col, w, h){
    vals = (vals || []).filter(isNum);
    if (vals.length < 3) return '<div class="rx-nospark">그래프 자료 없음</div>';
    var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), sp = (mx - mn) || 1, id = 'rxg' + (++SPK);
    var pts = vals.map(function(v, i){ return [(i / (vals.length - 1) * w).toFixed(1), (h - 3 - (v - mn) / sp * (h - 8)).toFixed(1)]; });
    var d = 'M' + pts.map(function(p){ return p.join(','); }).join(' L');
    return '<svg class="rx-spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" style="height:' + h + 'px" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + col + '" stop-opacity=".28"/><stop offset="1" stop-color="' + col + '" stop-opacity="0"/></linearGradient></defs>'
      + '<path d="' + d + ' L' + w + ',' + h + ' L0,' + h + ' Z" fill="url(#' + id + ')"/><path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="1.6" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>';
  }
  function dots(n){ var h = ''; for (var i = 1; i <= 3; i++) h += '<i class="' + (i <= n ? 'f' : '') + '"></i>'; return '<span class="rx-dots">' + h + '</span>'; }
  function yrBars(years){
    var up = years.filter(function(x){ return x.r > 0; }).length, have = years.filter(function(x){ return x.r != null; }).length;
    return '<div class="rx-yr"><div class="yh"><span>연도별 수익률</span><b>' + (have === years.length ? years.length + '년 중 ' + up + '년 상승' : '자료 ' + have + '년') + '</b></div><div class="yb">'
      + years.map(function(x){ if (x.r == null) return '<div class="col"></div>'; var v = x.r * 100, hgt = Math.max(2, Math.min(1, Math.abs(v) / 40) * (v > 0 ? 30 : 14)); return '<div class="col" title="' + x.y + '년 ' + pct(v) + '"><i class="' + (v > 0 ? 'u' : 'd') + '" style="height:' + hgt.toFixed(0) + 'px"></i></div>'; }).join('')
      + '</div><div class="yl">' + years.map(function(x){ return '<span>' + (x.r == null ? '—' : sgn(x.r * 100, 0)) + '<b>’' + String(x.y).slice(2) + '</b></span>'; }).join('') + '</div></div>';
  }

  /* ════════ 고정 · 빼기 ════════ */
  function pins(lane){ var all = D.lsGet(PK, {}) || {}, p = all[lane] || {}; return { pin: (p.pin || []).slice(), hide: (p.hide || []).slice() }; }
  function pinSave(lane, p){ var all = D.lsGet(PK, {}) || {}; all[lane] = { pin: p.pin, hide: p.hide }; all._t = Date.now(); D.lsSet(PK, all); }
  function pinToggle(lane, key, kind){
    var p = pins(lane), other = kind === 'pin' ? 'hide' : 'pin';
    var i = p[kind].indexOf(key);
    if (i >= 0) p[kind].splice(i, 1); else { p[kind].unshift(key); var j = p[other].indexOf(key); if (j >= 0) p[other].splice(j, 1); }
    pinSave(lane, p);
    return i < 0;
  }

  /* ════════ 문 · 갈래 판 ════════ */
  function renderDoors(){
    var host = document.getElementById('rxDoors'); if (!host) return;
    host.innerHTML = ORDER.map(function(k){
      var L = D.LANES[k], nn = S.newN[k];
      return '<button type="button" class="rx-door' + (k === S.lane ? ' on' : '') + '" data-lane="' + k + '" style="--lc:' + L.c + '" aria-pressed="' + (k === S.lane) + '">'
        + '<div class="ic">' + ICON[k] + '</div>' + (nn ? '<span class="nw">NEW ' + nn + '</span>' : '')
        + '<div class="tt">' + esc(L.nm) + '</div><div class="sb">' + esc(L.sub) + '</div>'
        + '<div class="mt"><span>변동성' + dots(L.risk) + esc(L.rl) + '</span><span>' + esc(L.hold) + '</span></div></button>';
    }).join('');
  }
  function critChips(lane){
    var C = D.CRIT[lane], cs = D.critState(lane), onL = C.filter(function(c){ return cs[c.id].on; });
    var chip = function(c){ return '<span class="c"><b>✓</b>' + esc(c.nm.replace(/ \(.*\)$/, '')) + '<i>' + esc(valText(c, cs[c.id])) + '</i></span>'; };
    return '<div class="rx-crit"><span class="lb">기준</span>' + onL.slice(0, 6).map(chip).join('') + (onL.length > 6 ? '<span class="c">+' + (onL.length - 6) + '</span>' : '')
      + (onL.length ? '' : '<span class="c">켜 둔 기준 없음 — 모두 보여 줘요</span>')
      + '<button type="button" class="adj" data-act="crit" aria-expanded="' + S.crit + '">기준 설명 · 조절 ' + (S.crit ? '▴' : '▾') + ' <span>(' + C.length + '개 중 ' + onL.length + '개 사용)</span></button></div>';
  }
  function fmtV(v, c){ if (!isNum(v)) return '—'; var d = (c.step && c.step < 1) ? (c.step < 0.5 ? 1 : 1) : 0; if (c.unit === '$B' && v < 10 && v % 1) d = 1; var s = (Math.round(v * 10) / 10).toString(); if (d === 0) s = String(Math.round(v * 100) / 100); return s.replace('-', MINUS); }
  function valText(c, s){
    if (c.op === 'bool' || (!c.op && c.vtxt)) return c.vtxt || '';
    if (c.op === 'range') return '$' + fmtV(s.v[0], c) + 'B ~ $' + fmtV(s.v[1], c) + 'B';
    var u = c.unit === '$B' ? 'B' : (c.unit || ''), pre = c.unit === '$B' ? '$' : '';
    if (c.tpl) return c.tpl.replace('{v}', fmtV(s.v, c));
    return (c.op === '>=' ? '≥ ' : c.op === '<=' ? '≤ ' : '') + pre + fmtV(s.v, c) + u;
  }
  function valEditor(c, s, lane){
    if (c.show && !c.adj) return '<span class="rx-val">' + esc(c.vtxt || '') + '</span>';
    if (c.op === 'bool') return '<span class="rx-val">' + esc(c.vtxt || '') + '</span>';
    var inp = function(v, k){ return '<input type="number" inputmode="decimal" data-cid="' + c.id + '" data-k="' + k + '" step="' + (c.step || 1) + '" min="' + c.min + '" max="' + c.max + '" value="' + (isNum(v) ? (Math.round(v * 100) / 100) : '') + '" aria-label="' + esc(c.nm) + ' 값">'; };
    if (c.op === 'range') return '<span class="rx-val">$' + inp(s.v[0], 0) + '<span class="op">~</span>$' + inp(s.v[1], 1) + '<span>B</span></span>';
    var u = c.unit === '$B' ? 'B' : (c.unit || ''), pre = c.unit === '$B' ? '$' : '';
    if (c.tpl){ var parts = c.tpl.split('{v}'); return '<span class="rx-val">' + esc(parts[0]) + inp(s.v, 'v') + esc(parts[1] || '') + '</span>'; }
    return '<span class="rx-val"><span class="op">' + (c.op === '>=' ? '≥' : '≤') + '</span>' + pre + inp(s.v, 'v') + '<span>' + esc(u) + '</span></span>';
  }
  function critPanel(lane){
    var C = D.CRIT[lane], cs = D.critState(lane), groups = [], by = {}, res = S.res[lane];
    C.forEach(function(c){ if (!by[c.g]){ by[c.g] = []; groups.push(c.g); } by[c.g].push(c); });
    return '<div class="rx-crp"><div class="rx-crp-h"><b>기준 고르기 · 설명</b><span>켜 둔 기준을 모두 통과한 종목만 보여요. 숫자 칸을 바꾸면 바로 다시 걸러요. 점선 단추는 거르지 않고 카드에 표시만 해요.</span><button type="button" data-act="reset">처음 값으로</button></div>'
      + groups.map(function(g){
        return '<div class="rx-crg"><div class="gh">' + esc(g) + '</div><div class="rx-crs">' + by[g].map(function(c){
          var s = cs[c.id], on = s.on;
          var ft = '';
          if (res && res.fails && (res.fails[c.id] || res.nas[c.id])) ft = '<div class="ft">지난 계산에서 이 기준으로 빠진 종목 <b>' + (res.fails[c.id] || 0) + '</b>' + (res.nas[c.id] ? ' · 자료 부족 <b>' + res.nas[c.id] + '</b>' : '') + '</div>';
          return '<div class="rx-cr' + (on ? ' on' : '') + '" data-cid="' + c.id + '"><div class="hd">'
            + (c.show ? '<span class="rx-sw show" title="거르지 않고 표시만"></span>' : '<button type="button" class="rx-sw' + (on ? ' on' : '') + '" data-act="sw" data-cid="' + c.id + '" aria-pressed="' + on + '" aria-label="' + esc(c.nm) + ' 켜기"></button>')
            + '<span class="nm">' + esc(c.nm) + '</span>' + valEditor(c, s, lane) + '</div>'
            + '<dl><dt>무엇</dt><dd>' + esc(c.w) + '</dd><dt>왜 중요</dt><dd>' + esc(c.y) + '</dd><dt>주의</dt><dd>' + esc(c.n) + '</dd></dl>'
            + '<div class="ft">출처 · ' + esc(c.src || '') + '</div>' + ft + '</div>';
        }).join('') + '</div></div>';
      }).join('') + '</div>';
  }
  function poolLine(lane, res){
    if (!res) return '';
    var p = [];
    if (lane === 'theme'){ p.push('테마 ETF ' + D.THEMES.length + '개'); if (res.ranked) p.push('기준 통과 ' + res.passed.length); if (res.pxAt) p.push('주가 ' + md(res.pxAt) + ' 종가'); }
    else if (lane === 'guru'){ p.push('구루 ' + (res.gurus || 0) + '명의 최신 13F' + (res.gone ? '(신고가 끊긴 ' + res.gone + '명 뺌)' : '')); if (res.periods){ var ks = Object.keys(res.periods).sort(); if (ks.length) p.push('분기 말 ' + ks[ks.length - 1]); } p.push('통과 ' + (res.passed || []).length); }
    else { p.push('후보군 ' + res.pool + '개'); if (res.priced != null) p.push('주가 자료 ' + res.priced); p.push('기준 통과 ' + res.passed.length); if (res.pxAt) p.push('주가 ' + md(res.pxAt)); if (res.F) p.push('재무 SEC 회사별 최근 10-K(대부분 FY' + res.F.fy + (res.F.next ? ' · ' + res.F.next + '개사는 FY' + (res.F.fy + 1) : '') + ') · 분기 ' + res.F.q.replace('CY', '')); if (res.niChk && res.niChk.n) p.push('순이익 10-K 대조 ' + (res.niChk.n - res.niChk.fail) + '/' + res.niChk.n); }
    p.push(ago(res.at) + ' 계산');
    return p.join(' · ');
  }
  function warnLine(res){
    var W2 = { price_partial: '일부 종목의 주가를 받지 못했어요' + (res && res.pxFailed ? '(' + res.pxFailed + '개 · 다시 계산하면 이어 받아요)' : ''), sec_tickers: 'SEC 상장사 목록을 받지 못했어요', sec_forbidden: 'SEC 가 요청을 막았어요 — Worker 설정의 SEC_UA(이름 · 이메일)를 확인해 주세요', sec_partial: 'SEC 재무 자료 일부를 받지 못했어요(다시 계산하면 이어 받아요)', rf: '무위험 금리(FRED)를 받지 못해 샤프 비율은 자료 부족이에요', yq_off: '', ni_unchk: '순이익 일부(' + (res && res.niChk ? res.niChk.fail : 0) + '종목)를 10-K 와 대조하지 못했어요 — 그 카드의 ROE 는 SEC 집계 값(위임장 숫자일 수 있음)이에요 · 다시 계산하면 이어서 확인해요' };
    var w = (res && res.warn || []).map(function(k){ return W2[k]; }).filter(Boolean);
    return w.length ? '<div class="rx-warn">⚠ ' + w.map(esc).join(' · ') + '</div>' : '';
  }
  function errBox(code){
    if (code === 'no_worker') return '<div class="rx-msg"><b>Worker 주소가 필요해요.</b> MACRO › 연결 설정에 내 Worker 주소를 넣으면 실제 자료(SEC 공시 · 주가)로 후보를 보여 드려요. 가짜 숫자는 보여 드리지 않아요.<br><button type="button" data-act="go-macro">MACRO 연결 설정 열기</button></div>';
    if (code === 'worker_old') return '<div class="rx-msg"><b>Worker 를 v17 로 바꿔 주세요.</b> 새 갈래는 Worker 의 새 주소(/hist · /sec)로 SEC 공시와 주가를 받아요. 대시보드 › Workers › 내 Worker › Edit code 에 새 worker.js 를 통째로 붙여 넣고 Deploy(약 3분) — 새로 넣을 설정값은 없어요(SEC_UA 그대로).<br><button type="button" data-act="reprobe">다시 확인</button></div>';
    if (code === 'no_masters') return '<div class="rx-msg"><b>SUPER INVESTORS 가 아직 준비되지 않았어요.</b> 홈의 SUPER INVESTORS 가 13F 를 받아 오면 여기에 모여요.</div>';
    if (code === 'no_13f') return '<div class="rx-msg"><b>최신 13F 를 아직 받지 못했어요.</b> 홈 › SUPER INVESTORS 에서 구루들의 13F 가 받아지면(Worker 필요) 여기서 함께 담은 종목을 모아 보여 드려요. 예시 값은 쓰지 않아요.</div>';
    return '<div class="rx-msg"><b>자료를 받지 못했어요.</b> 잠시 뒤 다시 계산해 주세요. (' + esc(code) + ')<br><button type="button" data-act="refresh">다시 계산</button></div>';
  }
  function progBox(lane){
    var p = S.prog[lane] || {}, L = D.LANES[lane];
    var PH = { price: '주가 기록', sec: 'SEC 재무 자료', sec2: '결산일 자기자본', ni: '순이익 10-K 원본 대조', daily: '일봉(200일선)', breadth: '대표 종목 주가' };
    var txt = p.ph ? (PH[p.ph] || p.ph) + ' ' + p.d + '/' + p.t + ' 받는 중…' : '준비 중…';
    var w = p.t ? Math.round(p.d / p.t * 100) : 4;
    return '<div class="rx-prog">' + esc(txt) + ' <span style="color:rgba(240,237,230,.42)">처음 한 번은 조금 걸려요 · 다음부터는 저장해 둔 자료로 바로 보여요</span><div class="bar"><i style="width:' + w + '%"></i></div></div>'
      + '<div class="rx-skel">' + (lane === 'theme' ? '<div></div><div></div><div></div>' : '<div></div><div></div><div></div><div></div><div></div>') + '</div>';
  }

  /* ── 종목 카드 ── */
  function followed(tk){ var F = window.__rxFollow; return !!(F && F.has && F.has('us:' + tk)); }
  function sourceLine(lane, r){
    var a = [];
    if (r.pxT) a.push('주가 Yahoo ' + md(r.pxT));
    if (r.mcapSrc) a.push('시총 ' + (r.mcapSrc.kind === 'yahoo' ? 'Yahoo' : 'SEC 주식 수(' + String(r.mcapSrc.end || '').slice(5).replace('-', '/') + ')×주가'));
    if (r.fd && (r.fd.src.rev || r.fd.src.roe)) a.push('재무 SEC 10-K' + (r.fd.fyEnd ? '(' + r.fd.fyEnd.slice(0, 7) + ' 결산)' : '') + (r.fd.revMixed ? ' (매출 항목 섞임)' : '') + (r.niUnchk ? ' · 순이익 대조 전' : ''));
    return a.join(' · ');
  }
  /* ── 숫자 근거 (접어 둠) — 카드의 숫자를 원본(Yahoo · SEC 공시 원문)과 직접 맞춰 볼 수 있게 계산식 · 기간 · 원문 링크 ── */
  function mny(v){ if (!isNum(v)) return '—'; var a = Math.abs(v), s = v < 0 ? MINUS : ''; return s + '$' + (a >= 1e7 ? Math.round(a / 1e6).toLocaleString('en-US') + 'M' : Math.round(a).toLocaleString('en-US')); }
  function shs(n){ if (!isNum(n)) return '—'; return n >= 1e8 ? (n / 1e8).toFixed(2) + '억 주' : Math.round(n / 1e4).toLocaleString('en-US') + '만 주'; }
  function secA(cik, x, txt){ if (!x || !x.accn || cik == null) return esc(txt); return '<a href="' + esc(D.S.accUrl(cik, x.accn)) + '" target="_blank" rel="noopener">' + esc(txt) + '</a>'; }
  var NITAG = { NetIncomeLossAvailableToCommonStockholdersBasic: '보통주 귀속 순이익 항목', ProfitLoss: '연결 순이익(비지배지분 없음)', 'ProfitLoss−NCI': '연결 순이익 − 비지배지분' };
  function growP(nm, v, pair, cik){
    if (!pair || !pair[0] || !pair[1] || !isNum(v)) return '';
    return '<p><b>' + esc(nm) + ' ' + pct(v, 1) + '</b> = ' + secA(cik, pair[0], mny(pair[0].v) + '(' + pair[0].end + ')') + ' → ' + secA(cik, pair[1], mny(pair[1].v) + '(' + pair[1].end + ')') + '</p>';
  }
  function basisHTML(lane, r){
    var m = r.m || {}, fd = r.fd || {}, src = fd.src || {}, L = [], cg = r.cagr, cik = r.cik;
    if (lane === 'comp' && cg && cg.from){
      L.push('<p><b>5년 연평균 ' + pct(cg.v * 100, 1) + '</b> = ' + cg.from.y + '-' + (cg.from.m < 10 ? '0' : '') + cg.from.m + ' 말 → ' + md(cg.to.t) + ' 수정 종가(배당 재투자 · 분할 반영) · ' + cg.yrs.toFixed(2) + '년'
        + '<br>누적 ' + pct(cg.cum * 100, 1) + ' = Yahoo ‘5-Year Return’ 기준'
        + (isNum(cg.pv) ? '<br>배당 빼고 주가만: 연 ' + pct(cg.pv * 100, 1) + '(Yahoo 차트 5Y)' : '') + '</p>');
    }
    if (lane === 'comp'){
      if (src.roe && src.roe[0] && src.roe[1]){
        var ni = src.roe[0], eq = src.roe[1], chk = fd.niChk && !fd.niChk.none;
        L.push('<p><b>ROE ' + (isNum(fd.roe) ? (fd.roe * 100).toFixed(1) + '%' : '자기자본 마이너스') + '</b> = 순이익 ' + mny(ni.v) + ' ÷ 자기자본 ' + mny(eq.v) + ' (' + esc(ni.end) + ' 결산)'
          + '<br>순이익 ' + (chk ? secA(cik, ni, (ni.form || '10-K') + ' ' + (ni.filed || '')) + (NITAG[ni.tag] ? ' · ' + esc(NITAG[ni.tag]) : '') : 'SEC 집계 값(10-K 대조 전)')
          + ' · 자기자본 ' + secA(cik, eq, (eq.form || '공시') + ' ' + eq.end)
          + (eq.tag === 'Total−NCI' ? '<br><i>지배주주 자본을 따로 적지 않는 회사라 자본총계 ' + mny(eq.total) + ' − 비지배지분 ' + mny(eq.nci) + '로 계산</i>' : '')
          + (fd.niWas ? '<br><span class="fx">SEC 집계(frames)에 올라 있던 다른 서류(주로 위임장 DEF 14A)의 숫자 ' + mny(fd.niWas.v) + ' 대신 ' + esc(ni.form || '10-K') + ' 숫자로 계산했어요</span>' : '')
          + '<br><i>Yahoo ROE(ttm)는 최근 4분기 ÷ 평균 자기자본이라 달라요</i></p>');
      } else if (fd.niChk && fd.niChk.none) L.push('<p><b>ROE 자료 부족</b> — 10-K 에서 그 해 순이익 항목을 찾지 못했어요(위임장 숫자로는 계산하지 않아요).</p>');
      L.push(growP('매출 5년 연평균', m.rev5, src.rev5, cik));
      if (isNum(m.ni5)) L.push(growP('순이익 5년 연평균', m.ni5, src.ni5, cik));
    } else {
      L.push(growP('매출 3년 연평균', m.rev3, src.rev3, cik));
      L.push(growP('최근 분기 매출(전년 동기 대비)', m.revq, src.revq, cik));
      if (isNum(m.gm) && src.rev) L.push('<p><b>매출총이익률 ' + m.gm.toFixed(1) + '%</b> = ' + (fd.gmCalc ? '(매출 − 매출원가 ' + mny(src.gm && src.gm.v) + ')' : '매출총이익 ' + mny(src.gm && src.gm.v)) + ' ÷ 매출 ' + secA(cik, src.rev, mny(src.rev.v) + '(' + src.rev.end + ')') + '</p>');
    }
    var ms = r.mcapSrc;
    if (ms && isNum(m.mcap)){
      var mcTxt = ms.kind === 'yahoo' ? 'Yahoo 시가총액(해외 기업 · 주식 비율이 달라 SEC 숫자로 계산하지 않음)'
        : '주가 ' + esc(px(r.px, r.cur)) + ' × ' + shs(ms.sh) + ' — ' + secA(cik, ms, (ms.kind === 'dei' ? 'SEC 공시 표지 발행주식수 ' : 'SEC 희석 가중평균 주식 수(분기) ') + (ms.end || ''));
      L.push('<p><b>시가총액 ' + money(m.mcap) + '</b> = ' + mcTxt + '</p>');
    }
    L = L.filter(Boolean);
    if (!L.length) return '';
    return '<details class="rx-bs"' + (S.bOpen[r.tk] ? ' open' : '') + ' data-tk="' + esc(r.tk) + '"><summary>숫자 근거 · 원문</summary><div class="bd">' + L.join('') + '</div></details>';
  }
  function stockCard(lane, r, opt){
    var L = D.LANES[lane], m = r.m || {}, rows, why = [], tk = r.tk;
    if (lane === 'comp'){
      rows = [['5년 연평균 수익률', pct(m.cagr5), m.cagr5 >= 0.05 ? 'up' : m.cagr5 <= -0.05 ? 'dn' : ''], ['최대 낙폭 (5년)', pctU(m.mdd5), m.mdd5 <= -0.5 ? 'dn' : ''], ['변동성 (연)', isNum(m.vol5) ? m.vol5.toFixed(0) + '%' : '—', '']];
      if (isNum(m.rev5)) why.push('매출 5년 연 ' + pct(m.rev5, 0));
      if (isNum(m.roe)) why.push('ROE ' + m.roe.toFixed(0) + '%'); else if (r.fd && r.fd.roeNeg) why.push('자기자본 마이너스');
      if (r.upM) why.push('60개월 중 ' + r.upM.up + '개월 상승');
      if (m.ma200 === true) why.push('200일선 위');
      if (isNum(m.divy) && m.divy > 0) why.push('배당 ' + m.divy + (r.divCapped ? '년+' : '년') + ' 연속');
    } else {
      rows = [['매출 성장 (3년 연평균)', pct(m.rev3, 0), m.rev3 > 0 ? 'up' : m.rev3 < 0 ? 'dn' : ''], ['최근 분기 매출 성장', pct(m.revq, 0), m.revq > 0 ? 'up' : m.revq < 0 ? 'dn' : ''], ['매출총이익률', isNum(m.gm) ? m.gm.toFixed(0) + '%' : '—', ''], ['시가총액', money(m.mcap), '']];
      var dd = S.daily[tk];
      if (dd && isNum(dd.vol1)) why.push('변동성(1년) ' + dd.vol1.toFixed(0) + '%');
      if (dd && isNum(dd.dd52)) why.push('52주 고점보다 ' + pctU(dd.dd52, 0));
      if (m.runway === Infinity) why.push('현금 흑자(잉여현금흐름 +)'); else if (isNum(m.runway)) why.push('현금 여력 ' + m.runway.toFixed(1) + '년');
      if (isNum(m.streak) && m.streak > 0) why.push('매출 ' + m.streak + (r.streakOpen ? '년 이상' : '년') + ' 연속 증가');
    }
    rows = rows.map(function(x){ return x[1] === '—' ? [x[0], '자료 부족', 'na'] : x; });
    var badges = (r.isNew ? '<span class="nw">NEW</span>' : '') + (opt.pinned ? '<span class="pn">고정</span>' : '') + (opt.out ? '<span class="ot">기준 밖</span>' : '');
    var fol = followed(tk);
    return '<div class="rx-card' + (opt.out ? ' out' : '') + '" style="--lc:' + L.c + '" data-tk="' + esc(tk) + '">' + (badges ? '<div class="bdg">' + badges + '</div>' : '')
      + '<div class="top"><span class="tk">' + esc(tk) + '</span><span class="nm" title="' + esc(r.name) + '">' + esc(r.name) + '</span><button type="button" class="mn" data-act="menu" data-key="' + esc(tk) + '" aria-label="' + esc(tk) + ' 메뉴">⋯</button></div>'
      + spark(r.spark, L.c, 200, 44)
      + '<div class="rx-m">' + rows.map(function(x){ return '<div><span class="l">' + esc(x[0]) + '</span><span class="v ' + x[2] + '">' + esc(x[1]) + '</span></div>'; }).join('') + '</div>'
      + (lane === 'comp' && r.years ? yrBars(r.years) : '')
      + '<div class="rx-why">' + esc(why.join(' · ') || ' ') + '</div>'
      + '<div class="rx-src">' + esc(sourceLine(lane, r)) + '</div>'
      + basisHTML(lane, r)
      + '<div class="rx-btns"><button type="button" class="g" data-act="deep" data-tk="' + esc(tk) + '" data-nm="' + esc(r.name) + '">깊이 보기</button>'
      + '<button type="button" class="p' + (fol ? ' on' : '') + '" data-act="follow" data-tk="' + esc(tk) + '">' + (fol ? '✓ 팔로업 중' : '＋ 팔로업') + '</button></div>'
      + (S.menu === tk ? menuHTML(lane, tk) : '') + '</div>';
  }
  function menuHTML(lane, key){
    var p = pins(lane), isPin = p.pin.indexOf(key) >= 0;
    return '<div class="rx-menu" role="menu"><button type="button" data-act="pin" data-key="' + esc(key) + '">' + (isPin ? '📌 고정 풀기' : '📌 맨 앞에 고정') + '</button>'
      + '<button type="button" data-act="hide" data-key="' + esc(key) + '">🙈 이 갈래에서 빼기</button>'
      + (/^N:/.test(key) ? '' : '<button type="button" data-act="term" data-tk="' + esc(key) + '">터미널에서 보기</button>') + '</div>';
  }
  /* 고정한 것 맨 앞(기준 밖이어도) · 뺀 것 제외 */
  function listFor(lane, res){
    var p = pins(lane), hide = {}, out = [], seen = {};
    p.hide.forEach(function(k){ hide[k] = 1; });
    var keyOf = function(r){ return r.tk || r.key; };
    var pool = lane === 'guru' ? (S.gtab === 'newp' ? res.tabs.newp : S.gtab === 'add' ? res.tabs.add : res.passed) : res.passed;
    p.pin.forEach(function(k){
      var r = (res.rows || []).filter(function(x){ return keyOf(x) === k; })[0];
      if (r && !r.noPx){ out.push({ r: r, pinned: 1, out: !r.pass && pool.indexOf(r) < 0 }); seen[k] = 1; }
    });
    pool.forEach(function(r){ var k = keyOf(r); if (seen[k] || hide[k]) return; out.push({ r: r }); seen[k] = 1; });
    return out;
  }

  /* ── 구루 카드 ── */
  function initials(en){ var p = String(en || '').replace(/[^A-Za-z ]/g, ' ').trim().split(/\s+/); return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); }
  function guruCard(r, res, opt){
    var L = D.LANES.guru, m = r.m, tk = r.tk, key = r.tk || r.key;
    var chgTxt = [];
    if (r.newBy.length) chgTxt.push('신규 ' + r.newBy.length + '명');
    if (r.addBy.length) chgTxt.push('늘림 ' + r.addBy.length + '명');
    if (r.cutBy.length) chgTxt.push('줄임 ' + r.cutBy.length + '명');
    var rows = [['함께 담은 구루', res.gurus + '명 중 ' + m.cnt + '명', ''], ['평균 비중', m.avgw.toFixed(1) + '%', ''], ['이번 분기 변화', chgTxt.join(' · ') || '그대로', r.newBy.length || r.addBy.length ? 'up' : '']];
    var why = r.by.map(function(b){ return (b.kr || b.en) + ' ' + (b.pct != null ? b.pct.toFixed(1) + '%' : '') + (b.chg === 'new' ? ' (신규)' : isNum(b.chg) ? ' (' + sgn(b.chg, 0) + '%)' : ''); }).join(' · ');
    var sp = S.daily['G:' + tk];
    var fol = tk && followed(tk);
    var badges = (opt.pinned ? '<span class="pn">고정</span>' : '') + (opt.out ? '<span class="ot">기준 밖</span>' : '') + (r.newBy.length ? '<span class="nw">NEW</span>' : '');
    return '<div class="rx-card' + (opt.out ? ' out' : '') + '" style="--lc:' + L.c + '" data-tk="' + esc(tk) + '">' + (badges ? '<div class="bdg">' + badges + '</div>' : '')
      + '<div class="top"><span class="tk">' + esc(tk || '—') + '</span><span class="nm" title="' + esc(r.nm) + '">' + esc(r.nm) + '</span><button type="button" class="mn" data-act="menu" data-key="' + esc(key) + '" aria-label="메뉴">⋯</button></div>'
      + (tk ? spark(sp, L.c, 200, 44) : '<div class="rx-nospark">티커를 찾지 못한 종목</div>')
      + '<div class="rx-who">' + r.by.map(function(b){ return '<span class="' + (b.chg === 'new' ? 'n' : '') + '" title="' + esc((b.kr || '') + ' ' + b.en) + '">' + esc(initials(b.en)) + '</span>'; }).join('') + '</div>'
      + '<div class="rx-m">' + rows.map(function(x){ return '<div><span class="l">' + esc(x[0]) + '</span><span class="v ' + x[2] + '">' + esc(x[1]) + '</span></div>'; }).join('') + '</div>'
      + '<div class="rx-why">' + esc(why) + '</div>'
      + '<div class="rx-src">SEC 13F · 분기 말 ' + esc(r.by.map(function(b){ return b.period; }).filter(function(p, i, a){ return p && a.indexOf(p) === i; }).sort().reverse().join(' · ')) + ' · 비중 상위 20종목 기준</div>'
      + '<div class="rx-btns">' + (tk ? '<button type="button" class="g" data-act="deep" data-tk="' + esc(tk) + '" data-nm="' + esc(r.nm) + '">깊이 보기</button><button type="button" class="p' + (fol ? ' on' : '') + '" data-act="follow" data-tk="' + esc(tk) + '">' + (fol ? '✓ 팔로업 중' : '＋ 팔로업') + '</button>' : '<button type="button" class="g" data-act="deep" data-tk="" data-nm="' + esc(r.nm) + '">기업 한 장</button>') + '</div>'
      + (S.menu === key ? menuHTML('guru', key) : '') + '</div>';
  }

  /* ── 테마 카드 ── */
  function themeCard(r){
    var L = D.LANES.theme, m = r.m, mx = 0;
    ['r3', 'r6', 'r12'].forEach(function(k){ if (isNum(m[k])) mx = Math.max(mx, Math.abs(m[k])); });
    mx = Math.max(mx, 10);
    var mv = '';
    if (r.prevRank){ var dlt = r.prevRank - r.rank; mv = dlt > 0 ? '<em class="up">▲' + dlt + ' 지난주보다</em>' : dlt < 0 ? '<em class="dn">▼' + (-dlt) + ' 지난주보다</em>' : '<em>— 지난주와 같음</em>'; }
    if (r.isNewTop) mv += '<em class="nw">NEW</em>';
    var bar = function(lb, v){ if (!isNum(v)) return '<div class="rx-bar"><span>' + lb + '</span><span class="tr"></span><span class="v">—</span></div>'; var w = Math.min(100, Math.abs(v) / mx * 100); return '<div class="rx-bar"><span>' + lb + '</span><span class="tr"><i class="' + (v < 0 ? 'n' : '') + '" style="left:0;width:' + w.toFixed(0) + '%"></i></span><span class="v' + (v < 0 ? ' dn' : '') + '">' + pct(v, 0) + '</span></div>'; };
    var hot = isNum(m.rsi) && m.rsi >= ((D.critState('theme').rsi || {}).v || 70);
    var q = [['추세 정렬', m.align == null ? '—' : m.align ? '✓' : '✗', m.align === false ? 'no' : ''], ['거래대금', isNum(m.tvr) ? m.tvr.toFixed(1) + '배' : '—', ''], ['상승의 넓이', isNum(m.breadth) ? Math.round(m.breadth) + '%' : '—', ''], ['RSI', isNum(m.rsi) ? Math.round(m.rsi) + (hot ? ' 과열' : '') : '—', hot ? 'hot' : '']];
    var h = r.hold || { h: [] };
    return '<div class="rx-th" style="--lc:' + L.c + '"><div class="rk">' + r.rank + '위 ' + mv + '</div>'
      + '<div class="nm">' + esc(r.nm) + '</div><div class="etf">대표 ETF ' + esc(r.etf) + ' · ' + esc(r.en) + '</div>' + spark(r.spark, L.c, 300, 42)
      + '<div class="rx-bars">' + bar('3개월', m.r3) + bar('6개월', m.r6) + bar('12개월', m.r12) + '</div>'
      + '<div class="vs">12개월 시장(S&amp;P 500 · SPY) 대비 <b class="' + (m.xs12 < 0 ? 'dn' : '') + '">' + (isNum(m.xs12) ? sgn(m.xs12, 0) + '%p' : '—') + '</b></div>'
      + '<div class="rx-q">' + q.map(function(x){ return '<div><span>' + x[0] + '</span><b class="' + x[2] + '">' + esc(x[1]) + '</b></div>'; }).join('') + '</div>'
      + '<div class="rx-tks"><div class="l">ETF 상위 보유 종목 · ' + esc(h.asof || '') + ' ' + esc(h.src || '') + (h.live ? '' : ' 확인') + ' · 누르면 기업 한 장</div>'
      + (h.h || []).slice(0, 8).map(function(x){
          var us = x[0] && /^[A-Z][A-Z.\-]{0,6}$/.test(x[0]) && x[0].indexOf('.') < 0;
          if (us) return '<button type="button" data-act="deep" data-tk="' + esc(x[0]) + '" data-nm="' + esc(x[1]) + '" title="' + esc(x[1]) + (x[2] != null ? ' · ' + x[2] + '%' : '') + '">' + esc(x[0]) + '</button>';
          return '<span class="x" title="' + esc(x[0] || '') + (x[2] != null ? ' · ' + x[2] + '%' : '') + '">' + esc(x[1]) + '</span>';
        }).join('') + '</div></div>';
  }
  function rankTable(res){
    var cs = D.critState('theme');
    var head = '<tr><th>순위</th><th>테마 (ETF)</th><th>3개월</th><th>6개월</th><th>12개월</th><th>평균</th><th>시장 대비</th><th>정렬</th><th>거래대금</th><th>넓이</th><th>RSI</th><th>기준</th></tr>';
    var cell = function(v, d, suf){ return '<td class="' + (v > 0 ? 'up' : v < 0 ? 'dn' : '') + '">' + (isNum(v) ? sgn(v, d) + (suf || '%') : '—') + '</td>'; };
    var body = res.ranked.map(function(r){
      var m = r.m;
      return '<tr><td>' + r.rank + '</td><td>' + esc(r.nm) + ' <span style="color:rgba(240,237,230,.45)">' + esc(r.etf) + '</span></td>' + cell(m.r3, 0) + cell(m.r6, 0) + cell(m.r12, 0) + cell(m.rs, 1) + cell(m.xs12, 0, '%p')
        + '<td class="' + (m.align ? 'ok' : 'no') + '">' + (m.align == null ? '—' : m.align ? '✓' : '✗') + '</td><td>' + (isNum(m.tvr) ? m.tvr.toFixed(2) + '배' : '—') + '</td><td>' + (isNum(m.breadth) ? Math.round(m.breadth) + '%' : '—') + '</td><td>' + (isNum(m.rsi) ? Math.round(m.rsi) : '—') + '</td>'
        + '<td class="' + (r.pass ? 'ok' : 'no') + '">' + (r.pass ? '통과' : (r.nas.length ? '자료 부족' : '미달')) + '</td></tr>';
    }).join('');
    return '<div class="rx-rankw"><table class="rx-rank"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>';
  }

  function failBreak(lane, res){
    if (!res || !res.fails) return '';
    var C = D.CRIT[lane], arr = [];
    C.forEach(function(c){ var n = (res.fails[c.id] || 0); if (n) arr.push([c.nm.replace(/ \(.*\)$/, ''), n]); });
    arr.sort(function(a, b){ return b[1] - a[1]; });
    var na = res.naRows || 0;
    if (!arr.length && !na) return '';
    return '<div class="rx-fb">' + (arr.length ? '가장 많이 걸러 낸 기준: ' + arr.slice(0, 4).map(function(x){ return '<b>' + esc(x[0]) + '</b> ' + x[1]; }).join(' · ') : '')
      + (na ? (arr.length ? ' · ' : '') + '다른 기준은 맞는데 자료가 없어 빠진 종목 <b>' + na + '</b>(SEC 숫자 없음 · 해외 기업 등)' : '') + ' — 기준 숫자를 바꿔 보세요.</div>';
  }

  function renderLane(){
    var host = document.getElementById('rxLane'); if (!host) return;
    var lane = S.lane, L = D.LANES[lane], res = S.res[lane];
    var h = '<div class="rx-lane" style="--lc:' + L.c + '"><div class="rx-lh"><span class="tt">' + esc(L.nm) + '</span><span class="pp">' + esc(L.purpose) + '</span></div>';
    h += critChips(lane);
    var sorts = L.sorts || [], cs = D.critState(lane);
    h += '<div class="rx-bar2">' + (sorts.length ? '<label>정렬 <select data-act="sort" aria-label="정렬 기준">' + sorts.map(function(s){ return '<option value="' + s[0] + '"' + (cs._sort === s[0] ? ' selected' : '') + '>' + esc(s[1]) + '</option>'; }).join('') + '</select></label>' : '')
      + '<span class="pool">' + esc(poolLine(lane, res)) + '</span><button type="button" class="rf" data-act="refresh" title="새로 계산(받아 둔 자료가 오래됐으면 새로 받아요)">↻</button></div>';
    if (S.crit) h += critPanel(lane);
    if (S.err[lane] && !res) h += errBox(S.err[lane]);
    else if (S.busy[lane] && !res) h += progBox(lane);
    else if (res){
      if (S.busy[lane]) h += '<div class="rx-prog" style="padding:9px 14px">다시 계산하는 중… (지금 보이는 것은 바로 전 결과)</div>';
      h += warnLine(res);
      if (lane === 'theme') h += themeBody(res);
      else if (lane === 'guru') h += guruBody(res);
      else h += stockBody(lane, res);
    }
    h += '</div>';
    host.innerHTML = h;
  }
  function pager(lane, total){
    var pg = S.page[lane] || 0, pages = Math.ceil(total / 5);
    return '<button type="button" data-act="prev"' + (pg <= 0 ? ' disabled' : '') + '>‹ 이전</button><button type="button" data-act="next"' + (pg >= pages - 1 ? ' disabled' : '') + '>다음 5개 ›</button>'
      + '<span>' + (total ? (pg * 5 + 1) + '–' + Math.min(total, pg * 5 + 5) + ' / ' + total : '') + '</span>';
  }
  function hiddenLine(lane){
    var p = pins(lane);
    var s = (p.pin.length ? '고정 ' + p.pin.length : '') + (p.hide.length ? (p.pin.length ? ' · ' : '') + '뺀 종목 ' + p.hide.length + ' <button type="button" class="lnk" data-act="hidlist">' + (S.hidOpen ? '닫기' : '되살리기') + '</button>' : '');
    return s ? '<span>' + s + '</span>' : '';
  }
  function hiddenList(lane){
    if (!S.hidOpen) return '';
    var p = pins(lane); if (!p.hide.length) return '';
    return '<div class="rx-hid">' + p.hide.map(function(k){ return '<button type="button" data-act="unhide" data-key="' + esc(k) + '" title="되살리기">↺ ' + esc(k.replace(/^N:/, '')) + '</button>'; }).join('') + '</div>';
  }
  var DISC = '<span class="disc">공부용 후보예요 · 사라는 뜻이 아니에요 · 지난 성과가 앞으로를 보장하지 않아요</span>';
  function stockBody(lane, res){
    var list = listFor(lane, res), pg = S.page[lane] || 0;
    if (pg * 5 >= list.length && pg > 0){ pg = 0; S.page[lane] = 0; }
    var h = '';
    if (!list.length) h += '<div class="rx-empty">켜 둔 기준을 모두 통과한 종목이 없어요.<br>위 <b>기준 설명 · 조절</b>에서 숫자를 조금 풀어 보세요.</div>';
    else h += '<div class="rx-cards">' + list.slice(pg * 5, pg * 5 + 5).map(function(x){ return stockCard(lane, x.r, x); }).join('') + '</div>';
    h += '<div class="rx-lf">' + pager(lane, list.length) + hiddenLine(lane) + DISC + '</div>' + hiddenList(lane) + failBreak(lane, res);
    return h;
  }
  function guruBody(res){
    var T = [['all', '함께 담은 종목', res.passed.length], ['newp', '이번 분기 신규 편입', res.tabs.newp.length], ['add', '주식 수 크게 늘림', res.tabs.add.length]];
    var h = '<div class="rx-gtabs" role="tablist">' + T.map(function(t){ return '<button type="button" data-act="gtab" data-tab="' + t[0] + '" class="' + (S.gtab === t[0] ? 'on' : '') + '" aria-selected="' + (S.gtab === t[0]) + '">' + t[1] + ' ' + t[2] + '</button>'; }).join('') + '</div>';
    var list = listFor('guru', res), pg = S.page.guru || 0;
    if (pg * 5 >= list.length && pg > 0){ pg = 0; S.page.guru = 0; }
    if (!list.length) h += '<div class="rx-empty">' + (S.gtab === 'all' ? '켜 둔 기준을 모두 통과한 종목이 없어요. 함께 담은 구루 수나 평균 비중 기준을 낮춰 보세요.' : '이번 분기에 해당하는 종목이 없어요.') + '</div>';
    else h += '<div class="rx-cards">' + list.slice(pg * 5, pg * 5 + 5).map(function(x){ return guruCard(x.r, res, x); }).join('') + '</div>';
    h += '<div class="rx-lf">' + pager('guru', list.length) + hiddenLine('guru') + DISC + '</div>' + hiddenList('guru');
    h += '<div class="rx-fb">13F 는 분기 끝 45일 안에 공개돼 지금 보유와 다를 수 있어요 · 미국 상장 주식의 롱 포지션만 나와요 · 구루 목록은 홈 SUPER INVESTORS 에서 바꿔요.</div>';
    return h;
  }
  function themeBody(res){
    var h = '';
    var top = res.passed.slice(0, 3);
    if (!top.length) h += '<div class="rx-empty">켜 둔 기준을 모두 통과한 테마가 없어요 — 시장이 약할 때 흔해요.<br>아래 전체 순위에서 상대 강도 순서를 보거나, 기준을 조금 풀어 보세요.</div>';
    else h += '<div class="rx-themes">' + top.map(themeCard).join('') + '</div>';
    if (res.ranked && res.ranked.length){
      var rest = res.ranked.filter(function(r){ return top.indexOf(r) < 0; }).slice(0, 3).map(function(r){ return r.rank + '위 ' + r.nm; }).join(' · ');
      h += '<div class="rx-allth"><button type="button" data-act="rank" aria-expanded="' + S.rankOpen + '">전체 테마 ' + res.ranked.length + '개 순위 ' + (S.rankOpen ? '접기 ▴' : '보기 ▾') + (rest && !S.rankOpen ? ' — ' + esc(rest) + ' …' : '') + '</button>' + (S.rankOpen ? rankTable(res) : '') + '</div>';
    }
    h += '<div class="rx-lf">' + DISC + '</div>';
    h += '<div class="rx-fb">테마 순위는 매번 주가로 다시 매겨요(하드코딩 없음) · ▲▼ 는 이 기기에 남은 지난주 순위와 비교 · 수익률은 배당 포함 수정 주가 기준이에요.</div>';
    return h;
  }

  /* ════════ 계산 돌리기 ════════ */
  var seq = {};
  function run(lane, force){
    if (S.busy[lane] && !force) return;
    var my = (seq[lane] = (seq[lane] || 0) + 1);
    S.busy[lane] = true; S.prog[lane] = {};
    if (lane === S.lane) renderLane();
    var onProg = function(ph, d, t){ if (seq[lane] !== my) return; S.prog[lane] = { ph: ph, d: d, t: t }; if (lane === S.lane && !S.res[lane]) throttleRender(); };
    var p = lane === 'theme' ? D.screenThemes(onProg) : lane === 'guru' ? D.screenGuru() : D.screenStocks(lane, onProg, { pins: pins(lane).pin });
    p.then(function(res){
      if (seq[lane] !== my) return;
      S.busy[lane] = false;
      if (res.err){ S.err[lane] = res.err; if (!S.res[lane] || res.err === 'no_worker' || res.err === 'worker_old') S.res[lane] = null; }
      else {
        S.err[lane] = null; S.res[lane] = res;
        if (lane === 'comp' || lane === 'ten'){ S.newN[lane] = D.markNew(lane, res.passed); }
        if (lane === 'theme'){ S.newN.theme = (res.ranked || []).filter(function(r){ return r.isNewTop; }).length; }
        if (lane === 'guru'){ S.newN.guru = (res.tabs && res.tabs.newp) ? res.tabs.newp.length : 0; }
        D.lsSet('nn_rx_newn_v1', S.newN);
      }
      if (lane === S.lane){ renderLane(); afterRender(lane); }
      renderDoors();
    }, function(e){
      if (seq[lane] !== my) return;
      S.busy[lane] = false; S.err[lane] = (e && e.message) || 'error';
      if (lane === S.lane) renderLane();
    });
  }
  var rT = 0;
  function throttleRender(){ if (rT) return; rT = setTimeout(function(){ rT = 0; renderLane(); }, 250); }
  /* 화면에 보이는 카드만 일봉(텐베거: 변동성 · 고점 대비) · 월봉(구루: 작은 그래프)을 더 받는다 */
  function afterRender(lane){
    var res = S.res[lane]; if (!res) return;
    var pg = S.page[lane] || 0;
    if (lane === 'ten'){
      var tks = listFor(lane, res).slice(pg * 5, pg * 5 + 5).map(function(x){ return x.r.tk; }).filter(function(t){ return !S.daily[t]; });
      if (!tks.length) return;
      D.hist(tks, '1y', '1d', 45 * 60e3).then(function(H){
        tks.forEach(function(t){ var s = H[t]; if (!s) { S.daily[t] = {}; return; } var rg = D.M.range52(s), v = D.M.volD(s, 252); S.daily[t] = { vol1: v != null ? v * 100 : null, dd52: rg ? (s.c[s.c.length - 1] / rg.hi - 1) * 100 : null }; });
        if (S.lane === lane) renderLane();
      });
    }
    if (lane === 'guru'){
      var gt = listFor('guru', res).slice(pg * 5, pg * 5 + 5).map(function(x){ return x.r.tk; }).filter(function(t){ return t && !S.daily['G:' + t]; });
      if (!gt.length) return;
      D.hist(gt, '10y', '1mo', 12 * 3600e3).then(function(H){
        gt.forEach(function(t){ var s = H[t]; S.daily['G:' + t] = s ? D.M.sparkM(D.M.months(s), 61) : []; });
        if (S.lane === lane) renderLane();
      });
    }
  }

  /* ════════ 누름 · 입력 ════════ */
  var critT = 0;
  function recompute(lane){
    clearTimeout(critT);
    critT = setTimeout(function(){
      if (lane === 'guru'){ run('guru', true); return; }
      run(lane, true);
    }, 350);
  }
  function setLane(k){
    if (ORDER.indexOf(k) < 0) return;
    S.lane = k; S.menu = null; S.hidOpen = false; D.lsSet(LK, k);
    renderDoors(); renderLane();
    if (!S.res[k] && !S.busy[k]) run(k);
    else afterRender(k);
  }
  function deep(tk, nm){
    if (window.__nnCompany && window.__nnCompany.open) window.__nnCompany.open(tk || '', nm || '');
    else if (tk && window.openResearch) window.openResearch(tk);
  }
  function rowByTk(lane, tk){ var res = S.res[lane]; if (!res) return null; return (res.rows || []).filter(function(r){ return r.tk === tk; })[0] || null; }
  root.addEventListener('click', function(e){
    /* 숫자 근거 펼치기 — 클릭하는 순간 기억(펼침은 클릭 처리 뒤에 바뀐다: 지금 open 은 바뀌기 전 값) */
    var sm = e.target.closest ? e.target.closest('details.rx-bs > summary') : null;
    if (sm){ var bd = sm.parentNode, bk = bd.getAttribute('data-tk'); if (bd.open) delete S.bOpen[bk]; else S.bOpen[bk] = 1; return; }
    var b = e.target.closest ? e.target.closest('[data-act],[data-lane],[data-mode]') : null;
    if (!b || !root.contains(b)) { if (S.menu){ S.menu = null; renderLane(); } return; }
    if (b.hasAttribute('data-mode')){ setMode(b.getAttribute('data-mode')); return; }
    if (b.hasAttribute('data-lane') && !b.hasAttribute('data-act')){ setLane(b.getAttribute('data-lane')); return; }
    var act = b.getAttribute('data-act'), lane = S.lane;
    if (act !== 'menu' && S.menu && act !== 'pin' && act !== 'hide' && act !== 'term') S.menu = null;
    switch (act){
      case 'crit': S.crit = !S.crit; renderLane(); break;
      case 'reset': D.critSave(lane, '_reset'); renderLane(); recompute(lane); toast('기준을 처음 값으로 되돌렸어요'); break;
      case 'sw': {
        var cid = b.getAttribute('data-cid'), s = D.critState(lane)[cid];
        D.critSave(lane, cid, { on: !s.on }); renderLane(); recompute(lane); break;
      }
      case 'refresh': run(lane, true); break;
      case 'reprobe': D.probe(true).then(function(){ S.err[lane] = null; run(lane, true); }); break;
      case 'go-macro': if (window.switchPage) window.switchPage('macro'); setTimeout(function(){ var el = document.getElementById('workerUrlMacro'); if (el){ el.scrollIntoView({ block: 'center', behavior: 'smooth' }); try { el.focus(); } catch(x){} } }, 400); break;
      case 'prev': S.page[lane] = Math.max(0, (S.page[lane] || 0) - 1); renderLane(); afterRender(lane); break;
      case 'next': S.page[lane] = (S.page[lane] || 0) + 1; renderLane(); afterRender(lane); break;
      case 'menu': { var k = b.getAttribute('data-key'); S.menu = S.menu === k ? null : k; renderLane(); e.stopPropagation(); break; }
      case 'pin': { var k2 = b.getAttribute('data-key'); var onp = pinToggle(lane, k2, 'pin'); S.menu = null; renderLane(); toast(onp ? '📌 ' + k2.replace(/^N:/, '') + ' 고정 — 늘 맨 앞에 보여요' : '고정을 풀었어요'); break; }
      case 'hide': {
        var k3 = b.getAttribute('data-key'); pinToggle(lane, k3, 'hide'); S.menu = null; renderLane();
        toast('🙈 ' + k3.replace(/^N:/, '') + ' 을(를) 이 갈래에서 뺐어요', { kind: 'del', undo: function(){ var p = pins(lane), i = p.hide.indexOf(k3); if (i >= 0){ p.hide.splice(i, 1); pinSave(lane, p); renderLane(); } } });
        break;
      }
      case 'hidlist': S.hidOpen = !S.hidOpen; renderLane(); break;
      case 'unhide': { var k4 = b.getAttribute('data-key'), p4 = pins(lane), i4 = p4.hide.indexOf(k4); if (i4 >= 0){ p4.hide.splice(i4, 1); pinSave(lane, p4); } renderLane(); break; }
      case 'term': S.menu = null; renderLane(); if (window.openResearch) window.openResearch(b.getAttribute('data-tk')); break;
      case 'deep': deep(b.getAttribute('data-tk'), b.getAttribute('data-nm')); break;
      case 'follow': {
        var tk = b.getAttribute('data-tk'), F = window.__rxFollow;
        if (!F) break;
        if (F.has('us:' + tk)){ setMode('follow'); if (F.select) F.select('us:' + tk); break; }
        var r = rowByTk(lane, tk);
        F.add({ market: 'us', sym: tk, src: lane, px: r && isNum(r.px) ? r.px : null, name: r ? r.name : '' });
        renderLane();
        break;
      }
      case 'gtab': S.gtab = b.getAttribute('data-tab'); S.page.guru = 0; renderLane(); afterRender('guru'); break;
      case 'rank': S.rankOpen = !S.rankOpen; renderLane(); break;
      case 'tool': {
        var t = b.closest('.rx-tool'); if (!t) break;
        var open = !t.classList.contains('open'); t.classList.toggle('open', open); b.setAttribute('aria-expanded', open);
        var op = b.querySelector('.op'); if (op) op.textContent = open ? '접기 ▴' : '펼치기 ▾';
        if (open && t.getAttribute('data-tool') === 'scr'){ setTimeout(function(){ try { window.dispatchEvent(new Event('scroll')); } catch(x){} }, 60); }
        break;
      }
      case 'recent': if (window.openResearch) window.openResearch(b.getAttribute('data-tk')); break;
    }
  });
  root.addEventListener('change', function(e){
    var t = e.target;
    if (t.matches && t.matches('select[data-act="sort"]')){
      var lane = S.lane; D.critSave(lane, '_sort', t.value); S.page[lane] = 0;
      var res = S.res[lane];
      if (res && lane !== 'guru' && lane !== 'theme'){ D.sortRows(lane, res.passed, t.value); res.sort = t.value; renderLane(); afterRender(lane); }
      else if (lane === 'guru') run('guru', true);
      return;
    }
    if (t.matches && t.matches('.rx-val input')) commitInput(t, true);
  });
  root.addEventListener('input', function(e){ var t = e.target; if (t.matches && t.matches('.rx-val input')) commitInput(t, false); });
  /* 숫자 근거를 펼친 카드는 다시 그려도 펼친 채로 */
  root.addEventListener('toggle', function(e){ var t = e.target; if (t && t.matches && t.matches('details.rx-bs')){ var k = t.getAttribute('data-tk'); if (t.open) S.bOpen[k] = 1; else delete S.bOpen[k]; } }, true);
  root.addEventListener('keydown', function(e){ var t = e.target; if (e.key === 'Enter' && t.matches && t.matches('.rx-val input')){ e.preventDefault(); commitInput(t, true); t.blur(); } });
  var inT = 0;
  function commitInput(t, now){
    clearTimeout(inT);
    var go = function(){
      var lane = S.lane, cid = t.getAttribute('data-cid'), k = t.getAttribute('data-k');
      var c = D.CRIT[lane].filter(function(x){ return x.id === cid; })[0]; if (!c) return;
      var v = parseFloat(String(t.value).replace(',', '.'));
      if (!isFinite(v)) return;
      v = Math.max(c.min, Math.min(c.max, v));
      var s = D.critState(lane)[cid];
      if (c.op === 'range'){ var r = s.v.slice(); r[+k] = v; if (r[0] > r[1]){ if (+k === 0) r[1] = r[0]; else r[0] = r[1]; } D.critSave(lane, cid, { v: r }); }
      else D.critSave(lane, cid, { v: v });
      if (now && String(t.value) !== String(v)) t.value = v;
      var on = s.on || c.adj;
      var chips = root.querySelector('.rx-crit');
      if (chips){ var tmp = document.createElement('div'); tmp.innerHTML = critChips(lane); chips.parentNode.replaceChild(tmp.firstChild, chips); }
      if (on) recompute(lane);
    };
    if (now) go(); else inT = setTimeout(go, 700);
  }
  document.addEventListener('click', function(e){ if (S.menu && !(e.target.closest && e.target.closest('#rxRoot'))){ S.menu = null; renderLane(); } });

  /* ════════ 검색 한 줄 · 최근 칩 ════════ */
  function renderRecent(){
    var host = document.getElementById('rxRecentChips'); if (!host) return;
    var r = D.lsGet('nn_recent_v1', []) || [];
    host.innerHTML = r.slice(0, 3).map(function(x){ return '<button type="button" data-act="recent" data-tk="' + esc(x.t) + '">' + esc(x.t) + '</button>'; }).join('');
  }

  /* ════════ 발굴 · 팔로업 ════════ */
  function setMode(m, o){
    o = o || {};
    if (m !== 'follow') m = 'discover';
    S.mode = m;
    var dv = document.getElementById('rxDiscover'), fv = document.getElementById('rxFollow');
    if (dv) dv.hidden = m !== 'discover';
    if (fv) fv.hidden = m !== 'follow';
    root.querySelectorAll('#rxMode [data-mode]').forEach(function(b){ var on = b.getAttribute('data-mode') === m; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    if (m === 'follow'){ if (window.__rxFollow && window.__rxFollow.show) window.__rxFollow.show(fv); }
    else { if (window.__rxFollow && window.__rxFollow.hide) window.__rxFollow.hide(); boot(); }
    if (!o.noRoute && window.__nnRoute && window.__nnRoute.sync) window.__nnRoute.sync(true);
    if (!o.noScroll){ var mo = document.getElementById('rxMode'); if (mo && mo.getBoundingClientRect().top < 0) mo.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  }
  function followCount(n){ var b = document.getElementById('rxFuN'); if (b) b.textContent = n; }
  var booted = false;
  function boot(){
    if (booted) return;
    booted = true;
    renderDoors(); renderLane(); renderRecent();
    run(S.lane);
  }
  /* 텐베거 랩의 ＋ → 팔로업으로 (예전 텐베거 추적 목록 대신) */
  window.__tbAdd = function(sym, nameEnc, price){
    sym = String(sym || '').toUpperCase().trim(); if (!sym) return;
    var F = window.__rxFollow; if (!F) return;
    var nm = ''; try { nm = nameEnc ? decodeURIComponent(nameEnc) : ''; } catch(e){ nm = ''; }
    if (F.has('us:' + sym)){ toast('이미 팔로업 중: ' + sym); return; }
    F.add({ market: 'us', sym: sym, src: 'tb', px: price > 0 ? price : null, name: nm });
  };
  /* 리서치 탭이 처음 보일 때 계산을 시작한다(다른 탭에 있을 때는 받지 않는다) */
  var page = document.getElementById('page-research');
  function visible(){ return page && page.classList.contains('active'); }
  function maybeBoot(){
    if (!visible()) return;
    renderRecent();
    if (S.mode !== 'discover') return;
    if (!booted){ boot(); return; }
    /* 오래 열어 둔 화면 — 계산한 지 6시간이 지났으면 지금 보이는 결과는 두고 뒤에서 다시 계산(자료는 기억 기간이 지난 것만 새로 받음) */
    var r = S.res[S.lane];
    if (r && Date.now() - r.at > 6 * 3600e3 && !S.busy[S.lane]) run(S.lane, true);
  }
  document.addEventListener('visibilitychange', function(){ if (!document.hidden) maybeBoot(); });
  if (page && window.MutationObserver){ new MutationObserver(maybeBoot).observe(page, { attributes: true, attributeFilter: ['class'] }); }
  window.addEventListener('storage', function(e){
    if (e.key === 'nn_rx_crit_v1' || e.key === 'nn_rx_pins_v1'){ if (booted){ renderLane(); if (e.key === 'nn_rx_crit_v1') recompute(S.lane); } }
    if (e.key === 'nn_recent_v1') renderRecent();
  });
  setTimeout(maybeBoot, 0);

  window.__nnResearch = {
    mode: function(){ return S.mode; },
    setMode: setMode,
    lane: function(k){ if (k) setLane(k); return S.lane; },
    refresh: function(lane){ run(lane || S.lane, true); },
    followCount: followCount,
    renderRecent: renderRecent,
    rerender: function(){ if (booted){ renderLane(); } },
    _S: S
  };
})();
