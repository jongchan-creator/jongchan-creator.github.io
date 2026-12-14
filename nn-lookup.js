/* ══════════════════════════════════════════════════════════════════════
   NEWNORMAL — 사전 바로 찾기 (nn-lookup.js, 2026-11-11)

   2026-12-14 v11 — 우리말샘 (§0-AV)
     표준국어대사전에 없는 신어 · 외래어 · 전문어(레퍼럴 · 리밸런싱 …)를 국립국어원 '우리말샘'에서도 찾는다.
     표준국어대사전과 같은 방식 — 무료 인증키(nn_opendict_key · 계정에 동기화) + 내 Worker v18 의 /opendict (없으면 직접).
     원어가 영어면 제목에 같이 적고(레퍼럴 (referral)) 🔊 로 그 영어를 읽는다. 북한어 · 옛말 · 지역어 뜻은
     다른 뜻이 하나도 없을 때만. 분야가 경제 · 금융 · 경영 …이면 '경제' 그룹을 미리 골라 둔다.
     옛 Worker 가 모르는 주소에 주는 404 {error:'unknown path'} 를 '인증키 오류'로 읽던 것도 고쳤다(표준국어대사전 포함).

   2026-12-10 v10 — 찾기 정확도 · 영어 발음 (§0-AU)
     회장님: "룩업의 단어 검색 정확성이 좀 많이 떨어지네(‘레퍼럴’ → 비트코인 ATM · WCW 월드 태그팀 챔피언십). 확실하게 보완해봐."
     원인: 위키백과를 '본문 전체 검색'으로 불러 그대로 보여 줬다 — 본문 어딘가에 그 말이 한 번만 나와도 맨 위에 떴다.
     이제 결과마다 '얼마나 맞는가'(relScore)를 매겨 세 층으로 나눈다.
       · 일치 — 제목이 같음 · 괄호 앞이 같음(듀레이션 (금융)) · 괄호 속 원어가 같음(듀레이션(Duration)) · 넘겨주기 · 낱말꼴(천착하다)
       · 비슷한 제목 — 제목이 그 말로 시작하거나 그 말을 품음(레퍼럴 마케팅)
       · 본문에 나옴 — 제목엔 없지만 첫 두 문장에 그 말이 있음(영어는 낱말 경계로만)
       · 어디에도 없으면 버린다 — 예전 '비트코인 ATM' 같은 것
     보여 주기: 일치가 하나라도 있으면 일치만 카드로, 나머지는 아래 '관련 항목' 칩(누르면 그 말로 다시 찾기).
               일치가 없으면 가까운 것 3개까지만 카드로 + "꼭 맞는 항목이 없어 가까운 것을 보여 드려요".
               검색 엔진이 고쳐 준 말이 있으면 "혹시 ‘…’?" 단추.
     위키백과는 ① 제목 그대로(넘겨주기 따라감) ② 검색 → 위 점수로 거르고 줄 세운 뒤 ③ 남은 문서의 첫 문단만 받아 온다.
     ★ 외래어의 영어 원어 (srcLoan) — '레퍼럴'처럼 영어를 한글로 적은 말은 국어 · 경제 사전 · 위키백과에 없을 때가 많다.
       다른 사전에 일치가 없을 때만 한→영 번역(MyMemory)으로 원어 후보를 받고, 한글 소리와 영어 철자의 '자음 뼈대'가
       맞고(레퍼럴 R-P-R ↔ referral R-P-R) 영어 사전에 실제로 있는 낱말일 때만 '영어 원어' 카드(한글 뜻 · 발음 · 영영 풀이)로 보여 준다.
       뜻만 같은 다른 말(주식 → stock) · 소리만 옮긴 로마자(repeoreol)는 걸러진다.
     🔊 영어 발음 — 영어 결과에 [미국] [영국] 단추 + 발음기호 (nn-say.js). 원어민 녹음이 있으면 녹음, 없으면 기기 음성.
       받아 온 녹음 주소는 이 기기에 기억해 두어 내 단어 카드 · VOCAB QUIZ 의 🔊 도 같은 녹음을 쓴다.

   2026-12-08 v9 — 겹치는 단어 (§0-AT): 이미 내 사전에 있는 말을 저장하려 하면 바로 만들지 않고
     [기존 카드에 뜻 더하기] [따로 새 카드로] [그 카드 보기] 중에서 고르게 한다. 같은 말로 보는 기준(dupOf)은
     띄어쓰기 · 대소문자 · 가운뎃점 · 하이픈 · 마침표 · 빗금 · 따옴표를 빼고 같거나, 괄호 앞 부분이 같을 때.
     window.__nnLookup.dup(title, 빼고 볼 id) — 단어 카드(nn-srs) · 글에서 고른 낱말(nn-capture)도 이것을 쓴다.

   왜 만들었나
     LEXICON 에 단어 하나를 넣으려면 ① 네이버·구글을 따로 열어 뜻을 찾고
     ② 읽고 ③ 다시 뉴노멀로 돌아와 옮겨 적어야 했다.
     이제 LEXICON 안에서 찾고, 고치고, 한 번 눌러 카드로 저장한다.

   어디서 찾나 — 검색어를 보고 알아서 고른다
     ┌ 영어(알파벳)  → 영어 사전: 한국어 뜻(MyMemory) + 발음·품사별 영영 풀이·예문(Free Dictionary)
     ├ 모든 검색어   → 한국은행 경제용어사전 (ECOS StatisticWord · 매크로 탭에 넣어 둔 인증키 사용)
     ├ 한글 검색어   → 표준국어대사전 (국립국어원 Open API · 무료 인증키 nn_stdict_key) — 낱말 뜻
     ├ 한글 검색어   → 우리말샘 (국립국어원 Open API · 무료 인증키 nn_opendict_key) — 신어 · 외래어 · 전문어 (v11)
     └ 모든 검색어   → 한국어 위키백과 요약 (개념·시사·경제 일반)
     못 찾았을 때를 위해 네이버 사전·지식백과·구글로 가는 바로가기도 항상 같이 띄운다.

   ⚠ 한국은행 경제용어·표준국어대사전은 프록시(worker.js v14 의 /ecosword · /stdict)를 거친다.
     (두 곳 모두 브라우저에서 직접 부르는 것을 허용하지 않는다)
     인증키를 공용 프록시(allorigins 등)로 흘리지 않으려고, 이 파일은
     '내 프록시 → 한국은행 직접' 두 길만 쓴다. 둘 다 안 되면 그 칸만 조용히 빠진다.

   저장
     결과마다 제목·뜻을 고칠 수 있는 칸이 있고, LEXICON 의 실제 그룹(경제·일반·영어 …)이
     버튼으로 뜬다. 출처에 맞는 그룹이 미리 골라져 있다.
     LEXICON 카드의 뜻은 '줄바꿈 없는 글'이라(nn-core _buildLexCard) 한 문단으로 다듬어 넣는다.
     2026-11-26 — '담을 내용 고르기': 뜻을 조각(문장 · 뜻 번호 · 한글 뜻)으로 나눠 누르면 넣고 빼고,
     아래 칸에 만들어지는 글을 바로 고쳐 쓴 뒤 한 번에 저장한다(단어장에서 다시 고칠 필요 없게).
     저장한 뒤에 다시 고르거나 고치면 새 카드를 만들지 않고 '저장한 카드에 반영'.

   로딩 순서: … → nn-tradelog.js → nn-lookup.js → nn-notes.js
   ══════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if(window.__nnLookup) return;

  var RECENT = 'nn_lookup_recent_v1';
  var seq = 0;                       /* 늦게 도착한 옛 검색 결과가 화면을 덮지 않게 */
  var results = [];                  /* 지금 화면의 결과들 */
  var lastQ = '';

  function KN(){ return window.KnowledgeNotes; }
  function $(id){ return document.getElementById(id); }
  function ls(k){ try{ return (localStorage.getItem(k) || '').trim(); }catch(e){ return ''; } }
  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }
  function clean(s){
    /* 2026-11-26: 표준국어대사전은 책 이름 · 편 이름을 <월세가(越世家)> 처럼 꺾쇠로 감싸 보낸다.
       예전에는 이것을 HTML 태그로 알고 지워서 '≪사기≫의 와 ≪십팔사략≫' 처럼 말이 빠졌다.
       한글 · 한자로 시작하는 꺾쇠는 태그가 아니므로 〈 〉 로 바꿔 남긴다(태그는 영문자나 / 로 시작한다). */
    return String(s || '').replace(/<([가-힣㐀-鿿][^<>]*)>/g, '〈$1〉').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ')
      .replace(/&lt;/g, '‹').replace(/&gt;/g, '›').replace(/&amp;/g, '&')
      .replace(/[<>]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function isEnglish(q){ return /^[A-Za-z][A-Za-z\s\-'.]*$/.test(q); }
  function hasHangul(s){ return /[가-힣]/.test(s); }

  /* ════════ 얼마나 맞는 결과인가 (2026-12-10 v10 · §0-AU) ════════
     점수: 100 제목이 같음 · 92 괄호 앞이 같음 · 90 괄호 속 원어 · 낱말꼴(…하다) · 넘겨주기 ·
           70 제목이 그 말로 시작 · 60 제목이 그 말을 품음 · 45 찾은 말이 제목을 품음(기준금리 인하 ⊃ 기준금리) ·
           30 첫 두 문장에 나옴 · 0 버림.  88 이상 = 일치 · 45 이상 = 비슷한 제목 · 그 아래 = 본문에 나옴 */
  function isLatin(q){ return /^[A-Za-z][A-Za-z0-9\s\-'.&]*$/.test(String(q || '').trim()); }
  function escRe(s){ return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function wordRe(q){
    return new RegExp('(^|[^a-z0-9])' + escRe(String(q).toLowerCase().trim()).replace(/\s+/g, '[\\s\\-]+') + '(?=$|[^a-z0-9])');
  }
  /* 글 속에 그 말이 있나 — 영어는 낱말 경계로(art ≠ start), 한글은 띄어쓰기 · 문장부호를 빼고 */
  function hasTerm(text, q){
    if (!text || !q) return false;
    if (isLatin(q)) return wordRe(q).test(String(text).toLowerCase());
    var nq = normT(q);
    return nq.length >= 1 && normT(text).indexOf(nq) >= 0;
  }
  var DERIV = /^(하다|되다|시키다|히|이|적|스럽다|롭다|거리다|대다)$/;
  function relScore(title, q){
    var nt = normT(title), nq = normT(q);
    if (!nt || !nq) return 0;
    if (nt === nq) return 100;
    var bt = baseT(title);
    if (bt && bt === nq) return 92;
    var par = /[(（\[]\s*([^)）\]]+?)\s*[)）\]]/.exec(String(title));
    if (par && normT(par[1]) === nq) return 90;
    var lat = isLatin(q);
    if (!lat && nt.indexOf(nq) === 0 && DERIV.test(nt.slice(nq.length))) return 90;
    if (lat ? wordRe(q).test(String(title).toLowerCase()) : nt.indexOf(nq) >= 0) return nt.indexOf(nq) === 0 ? 70 : 60;
    if (bt.length >= 2 && nq.indexOf(bt) >= 0) return 45;
    return 0;
  }
  function tierOf(s){ return s >= 88 ? 'exact' : (s >= 45 ? 'near' : 'mention'); }

  /* 앞에서 n 문장만 — 카드에 넣기 좋은 길이로 */
  function brief(text, n, max){
    var t = clean(text), out = '', m, re = /[^.!?。]+[.!?。]+(?:\s|$)|[^.!?。]+$/g, i = 0;
    while((m = re.exec(t)) && i < n){ out += m[0]; i++; if(out.length >= max) break; }
    out = out.trim() || t;
    return out.length > max ? out.slice(0, max).replace(/\s+\S*$/, '') + '…' : out;
  }

  /* ════════ 담을 내용 고르기 (2026-11-26) ════════
     회장님: "찾아서 나온 설명 중에 넣고 싶은 것과 넣고 싶지 않은 것이 있는데, 지금은 일단 단어장에 넣고
             단어장에서 다시 고쳐 저장해야 해서 불편하다."
     → 결과마다 뜻을 '조각'(문장 · 뜻 번호 · 한글 뜻 하나하나)으로 나눠 보여 주고, 누르면 넣고 뺀다.
       아래 칸에는 고른 조각으로 만든 글이 바로 보이고, 거기서 고쳐 써도 된다. 저장은 한 번.
     조각: 표준국어대사전 — 뜻(①②…)마다 문장으로 · 영어 사전 — 한글 뜻 하나하나 + 발음 · 영영 풀이 · 예문
           위키백과 · 한국은행 경제용어 — 문장으로
     처음 골라 두는 것(예전 '짧게'와 같은 자리): 국어사전은 앞의 두 뜻의 첫 문장(와신상담의 긴 유래 이야기는 빠진다),
           영어는 한글 뜻 전부, 위키 · 경제용어는 앞의 두 문장. */
  var NUM = ['①','②','③','④','⑤','⑥','⑦','⑧'];
  /* 문장으로 나누기 — 마침표 · 물음표 뒤에 빈칸(또는 끝)이 올 때만 자른다(3.5% 같은 숫자는 그대로). 아주 짧은 토막은 앞 문장에 붙인다 */
  function sents(text, max){
    var t = clean(text), out = [], re = /[\s\S]*?[.!?。](?=\s|$)/g, m, last = 0;
    function put(s){ s = s.trim(); if(!s) return; if(out.length && s.length < 6) out[out.length - 1] += ' ' + s; else out.push(s); }
    while((m = re.exec(t))){ put(m[0]); last = re.lastIndex; }
    put(t.slice(last));
    if(max && out.length > max) out = out.slice(0, max);
    return out;
  }
  /* 국어사전 모양(뜻마다 ①② · 품사 꼬리표) — 표준국어대사전 · 우리말샘(v11) */
  function isDict(r){ return !!r && (r.src === 'std' || r.src === 'odict'); }
  /* 고른 조각으로 글 만들기 */
  function compose(r, sel){
    sel = sel || r.sel || [];
    var pcs = r.pcs || [];
    if(isDict(r)){
      var by = {}, order = [];
      pcs.forEach(function(pc, i){ if(!sel[i]) return; if(!by[pc.s]){ by[pc.s] = []; order.push(pc.s); } by[pc.s].push(pc.t); });
      var ss = order.map(function(s){ var pos = (r.spos || [])[s]; return (pos ? '[' + pos + '] ' : '') + by[s].join(' '); });
      return ss.length === 1 ? ss[0] : ss.map(function(x, k){ return (NUM[k] || (k + 1) + '.') + ' ' + x; }).join(' ');
    }
    if(r.src === 'en'){
      var ko = [], rest = [];
      pcs.forEach(function(pc, i){
        if(!sel[i]) return;
        if(pc.k === 'ko') ko.push(pc.t);
        else if(pc.k === 'def') rest.push((pc.pos ? '[' + pc.pos + '] ' : '') + pc.t);
        else if(pc.k === 'ex') rest.push('예) ' + pc.t);
        else rest.push(pc.t);
      });
      return (ko.length ? [ko.join(', ')] : []).concat(rest).join(' · ');
    }
    return pcs.filter(function(pc, i){ return sel[i]; }).map(function(pc){ return pc.t; }).join(' ');
  }
  /* 결과 하나에 처음 고를 것 · 짧은 글을 정해 둔다 (sel0 은 '처음대로' 단추가 되돌아갈 자리) */
  function prep(r, sel0){
    r.sel0 = sel0; r.sel = sel0.slice();
    if(r.pcs && r.pcs.length && !sel0.some(Boolean)) r.sel0[0] = r.sel[0] = true;
    r.short = compose(r) || r.short || '';
    return r;
  }

  function getJSON(url, ms){
    return new Promise(function(res){
      var done = false, ctl = (typeof AbortController === 'function') ? new AbortController() : null;
      var t = setTimeout(function(){ if(done) return; done = true; try{ if(ctl) ctl.abort(); }catch(e){} res(null); }, ms || 8000);
      fetch(url, ctl ? {signal: ctl.signal} : undefined)
        .then(function(r){ return r.text(); })
        .then(function(tx){ if(done) return; done = true; clearTimeout(t); var j = null; try{ j = JSON.parse(tx); }catch(e){} res(j); })
        .catch(function(){ if(done) return; done = true; clearTimeout(t); res(null); });
    });
  }

  /* ════════ 출처 ① 한국은행 경제용어사전 ════════ */
  function srcEcos(q){
    var key = ls('nn_ecos_key');
    if(!key) return Promise.resolve({list: [], note: 'nokey'});
    var W = ls('nn_worker_url').replace(/\/+$/, '');
    var direct = 'https://ecos.bok.or.kr/api/StatisticWord/' + encodeURIComponent(key) + '/json/kr/1/10/' + encodeURIComponent(q);
    function good(j){ return j && (j.StatisticWord || j.RESULT); }
    var first = W ? getJSON(W + '/ecosword?key=' + encodeURIComponent(key) + '&q=' + encodeURIComponent(q)) : Promise.resolve(null);
    return first.then(function(j){
      return good(j) ? j : getJSON(direct);
    }).then(function(j){
      if(!good(j)) return {list: [], note: 'unreachable'};
      var rows = (j.StatisticWord && j.StatisticWord.row) || [];
      if(!Array.isArray(rows)) rows = [rows];
      /* 2026-12-10: 표제어가 그 말과 맞는 것만(점수) — 표제어엔 없고 풀이 첫 두 문장에만 나오면 '본문에 나옴', 그 밖은 버린다 */
      var list = rows.map(function(r){
        return { word: clean(r.WORD || r.word || ''), text: clean(r.CONTENT || r.content || '') };
      }).filter(function(r){ return r.word && r.text; }).map(function(r){
        r.sc = relScore(r.word, q);
        if(!r.sc && normT(q).length >= 2 && hasTerm(sents(r.text, 2).join(' '), q)) r.sc = 30;
        return r;
      }).filter(function(r){ return r.sc > 0; });
      /* 잘 맞는 말이 먼저, 같으면 짧은 말 */
      list.sort(function(a, b){ return b.sc - a.sc || a.word.length - b.word.length; });
      return {list: list.slice(0, 4).map(function(r){
        var it = { src: 'ecos', badge: '한국은행 경제용어', kind: 'econ', title: r.word, score: r.sc,
                   full: r.text, short: brief(r.text, 2, 240),
                   url: 'https://www.bok.or.kr/portal/ecEdu/ecWordDicary/search.do?menuNo=200688' };
        it.pcs = sents(r.text, 10).map(function(s){ return {t: s}; });
        return prep(it, it.pcs.map(function(pc, j){ return j < 2; }));
      })};
    });
  }

  /* ════════ 출처 ② 한국어 위키백과 — 2026-12-10 v10 다시 씀 ════════
     예전: 본문 전체 검색(generator=search) 결과를 순서대로 그대로 → '레퍼럴'에 본문 어딘가에 그 말이 한 번 나온
           '비트코인 ATM' · 'WCW 월드 태그팀 챔피언십'이 떴다.
     이제: ① 제목 그대로 찾기(넘겨주기를 따라감 — '양적완화' → '양적 완화')
           ② 검색 결과 12개 — 제목 · 넘겨주기 제목으로 점수(relScore). 제목에 없는 것은 앞 6개만 후보로 두고
           ③ 후보들의 첫 문단을 한 번에 받아, 제목에 없던 것은 첫 두 문장에 그 말이 있을 때만 남긴다(본문에 나옴 · 30점).
           동음이의 안내 문서는 뺀다. 검색 엔진이 고친 말(suggestion · rewrittenquery)은 '혹시 …?' 로 쓴다. */
  function srcWiki(q, n){
    q = String(q || '').replace(/[|#<>\[\]{}]/g, ' ').replace(/\s+/g, ' ').trim();
    var API = 'https://ko.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*';
    var EX = '&prop=extracts%7Cinfo%7Cpageprops&inprop=url&ppprop=disambiguation&exintro=1&explaintext=1&exsentences=4&exlimit=max&redirects=1';
    function arr(p){ return !p ? [] : (Array.isArray(p) ? p : Object.keys(p).map(function(k){ return p[k]; })); }
    function disamb(p, t){ return !!(p.pageprops && p.pageprops.disambiguation != null) || /(다음을 가리킨다|다른 뜻은 다음과 같다|다음 뜻으로 쓰인다|동음이의)/.test(t); }
    if(!q) return Promise.resolve({list: []});
    var pT = getJSON(API + '&titles=' + encodeURIComponent(q) + EX);
    var pS = getJSON(API + '&list=search&srsearch=' + encodeURIComponent(q) + '&srlimit=12&srnamespace=0'
                     + '&srprop=redirecttitle%7Csectiontitle&srinfo=suggestion%7Crewrittenquery&srenablerewrites=1');
    return Promise.all([pT, pS]).then(function(r){
      var jT = r[0], jS = r[1];
      if(!jT && !jS) return {list: [], note: 'unreachable'};
      var cand = {}, order = [];
      function put(title, sc, i, page){
        var k = String(title || ''); if(!k) return;
        var c = cand[k];
        if(!c){ c = cand[k] = {title: k, sc: sc, i: i, page: page || null}; order.push(c); }
        else { if(sc > c.sc) c.sc = sc; if(i < c.i) c.i = i; if(page && !c.page) c.page = page; }
      }
      /* ① 제목 그대로 */
      var qT = jT && jT.query;
      if(qT){
        var redir = arr(qT.redirects);
        arr(qT.pages).forEach(function(p){
          if(!p || p.missing != null && p.missing !== false || p.invalid) return;
          var via = redir.some(function(x){ return x && x.to === p.title && normT(x.from) === normT(q); });
          put(p.title, relScore(p.title, q) || (via ? 90 : 0), -1, p);
        });
      }
      /* ② 검색 */
      var qS = jS && jS.query, sug = '';
      if(qS){
        var si = qS.searchinfo || {};
        sug = String(si.suggestion || si.rewrittenquery || '');
        arr(qS.search).forEach(function(s, i){
          if(!s || !s.title) return;
          var sc = relScore(s.title, q);
          if(!sc && s.redirecttitle && relScore(s.redirecttitle, q) >= 88) sc = 88;     /* 그 말에서 넘어오는 문서 */
          if(!sc && i >= 6) return;
          put(s.title, sc, i, null);
        });
      }
      /* ③ 남은 후보의 첫 문단 */
      var need = order.filter(function(c){ return !c.page; }).map(function(c){ return c.title; }).slice(0, 12);
      var pX = need.length ? getJSON(API + '&titles=' + encodeURIComponent(need.join('|')) + EX) : Promise.resolve(null);
      return pX.then(function(jX){
        var qX = jX && jX.query;
        if(qX){
          var rd = arr(qX.redirects), nm = arr(qX.normalized);
          arr(qX.pages).forEach(function(p){
            if(!p || p.missing != null && p.missing !== false) return;
            var c = cand[p.title];
            if(!c) rd.concat(nm).forEach(function(x){ if(!c && x && x.to === p.title && cand[x.from]) c = cand[x.from]; });
            if(c && !c.page) c.page = p;
          });
        }
        var list = [], nq = normT(q), seen = {};
        order.forEach(function(c){
          var p = c.page; if(!p || seen[p.title]) return;
          var t = clean(p.extract);
          if(!t || t.length < 20 || disamb(p, t)) return;
          var sc = Math.max(c.sc, relScore(p.title, q));
          if(!sc){
            if(nq.length < 2 || !hasTerm(sents(t, 2).join(' '), q)) return;   /* 첫 두 문장에 그 말이 없으면 버린다 */
            sc = 30;
          }
          seen[p.title] = 1;
          var it = { src: 'wiki', badge: '위키백과', kind: 'general', title: clean(p.title), score: sc, wi: c.i,
                     full: t, short: brief(t, 2, 240),
                     url: p.fullurl || ('https://ko.wikipedia.org/wiki/' + encodeURIComponent(p.title)) };
          it.pcs = sents(t, 8).map(function(s){ return {t: s}; });
          list.push(prep(it, it.pcs.map(function(pc, j){ return j < 2; })));
        });
        list.sort(function(a, b){ return b.score - a.score || a.wi - b.wi; });
        return {list: list.slice(0, Math.max(n || 3, 5)), suggest: sug};
      });
    });
  }

  /* ════════ 출처 ②-2 표준국어대사전 (국립국어원) ════════
     search.do 응답: {channel:{total,item:[{word,sup_no,pos,sense:{definition,link,type}}]}}
     word 에는 형태소 경계 '-' 와 띄어쓰기 표시 '^' 가 섞여 온다(천착-하다) → 지우고 보여 준다.
     같은 말이 어깨번호(sup_no)만 달리 여러 번 오므로 한 카드에 ①②③ 으로 모은다. */
  function srcStd(q){
    var key = ls('nn_stdict_key');
    if(!key) return Promise.resolve({list: [], note: 'nokey'});
    var W = ls('nn_worker_url').replace(/\/+$/, '');
    var direct = 'https://stdict.korean.go.kr/api/search.do?key=' + encodeURIComponent(key) + '&q=' + encodeURIComponent(q) + '&req_type=json&num=10';
    function good(j){ return j && (j.channel || (j.error && typeof j.error === 'object')); }   /* v11: 옛 Worker 404 {error:'unknown path'} 는 키 오류가 아니다 */
    var first = W ? getJSON(W + '/stdict?key=' + encodeURIComponent(key) + '&q=' + encodeURIComponent(q)) : Promise.resolve(null);
    return first.then(function(j){
      return good(j) ? j : getJSON(direct);
    }).then(function(j){
      if(!good(j)) return {list: [], note: 'unreachable'};
      if(j.error) return {list: [], note: 'badkey'};
      var items = (j.channel && j.channel.item) || [];
      if(!Array.isArray(items)) items = [items];
      var byWord = {}, order = [];
      items.forEach(function(it){
        var w = clean(it.word).replace(/[\-\^]/g, '');
        var senses = Array.isArray(it.sense) ? it.sense : (it.sense ? [it.sense] : []);
        senses.forEach(function(sn){
          var d = clean(sn.definition);
          if(!w || !d) return;
          if(!byWord[w]){ byWord[w] = {defs: [], senses: [], link: sn.link || ''}; order.push(w); }
          var pos = it.pos && it.pos !== '품사 없음' ? clean(it.pos) : '';
          byWord[w].defs.push((pos ? '[' + pos + '] ' : '') + d);
          byWord[w].senses.push({pos: pos, text: d});
        });
      });
      /* 찾은 말과 똑같은 표제어를 먼저 — 2026-12-10: 점수로(천착 100 · 천착하다 90 · 그 밖 30) */
      var scOf = {};
      order.forEach(function(w){ scOf[w] = relScore(w, q) || 30; });
      order.sort(function(a, b){ return scOf[b] - scOf[a]; });
      return {list: order.slice(0, 3).map(function(w){
        var d = byWord[w].defs;
        function join(n){ return d.length === 1 ? d[0] : d.slice(0, n).map(function(x, i){ return NUM[i] + ' ' + x; }).join(' '); }
        var it = { src: 'std', badge: '표준국어대사전', kind: 'general', title: w, score: scOf[w],
                   full: join(6), short: join(2),
                   url: 'https://stdict.korean.go.kr/search/searchResult.do?searchKeyword=' + encodeURIComponent(w) };
        /* 조각: 뜻(최대 6개)마다 문장으로. s = 몇 번째 뜻, lead = 그 뜻의 첫 문장 */
        var ss = byWord[w].senses.slice(0, 6);
        it.spos = ss.map(function(x){ return x.pos; });
        it.pcs = [];
        ss.forEach(function(x, si){ sents(x.text).forEach(function(s, j){ it.pcs.push({t: s, s: si, lead: j === 0}); }); });
        return prep(it, it.pcs.map(function(pc){ return pc.lead && pc.s < 2; }));
      })};
    });
  }

  /* ════════ 출처 ②-3 우리말샘 (국립국어원 · 2026-12-14 v11) ════════
     api/search 응답: {channel:{total,item:[{word, sense:[{definition, pos, link, type, cat, origin, …}]}]}}
     표준국어대사전에 없는 신어 · 외래어 · 전문어가 많다(레퍼럴 · 리밸런싱). word 의 '^'(띄어쓰기) · '-'(형태소 경계)를 다듬고
     같은 말은 한 카드에 ①②… 로 모은다. 북한어 · 옛말 · 지역어(방언) 뜻은 다른 뜻이 하나도 없을 때만 쓴다. */
  var ECON_CAT = /경제|금융|경영|회계|무역|재정|증권|보험|투자|세무|부동산|통계/;
  var SIDE_TYPE = /북한어|옛말|지역어|방언/;
  function srcOpen(q){
    var key = ls('nn_opendict_key');
    if(!key) return Promise.resolve({list: [], note: 'nokey'});
    var W = ls('nn_worker_url').replace(/\/+$/, '');
    var direct = 'https://opendict.korean.go.kr/api/search?key=' + encodeURIComponent(key) + '&q=' + encodeURIComponent(q)
               + '&req_type=json&part=word&num=20&advanced=y&method=start';
    function good(j){ return j && (j.channel || (j.error && typeof j.error === 'object')); }
    var first = W ? getJSON(W + '/opendict?key=' + encodeURIComponent(key) + '&q=' + encodeURIComponent(q)) : Promise.resolve(null);
    return first.then(function(j){
      return good(j) ? j : getJSON(direct);
    }).then(function(j){
      if(!good(j)) return {list: [], note: 'unreachable'};
      if(j.error) return {list: [], note: 'badkey'};
      var items = (j.channel && j.channel.item) || [];
      if(!Array.isArray(items)) items = [items];
      var byWord = {}, order = [];
      items.forEach(function(it){
        if(!it) return;
        var w = clean(it.word).replace(/\^/g, ' ').replace(/-/g, '').replace(/\s+/g, ' ').trim();
        var senses = Array.isArray(it.sense) ? it.sense : (it.sense ? [it.sense] : []);
        senses.forEach(function(sn){
          var d = clean(sn.definition);
          if(!w || !d) return;
          if(!byWord[w]){ byWord[w] = {main: [], side: [], cats: {}, origin: ''}; order.push(w); }
          var pos = clean(sn.pos || it.pos || ''); if(pos === '품사 없음') pos = '';
          var cat = clean(sn.cat || '').replace(/\s*[,，]\s*/g, '·');
          var org = clean(sn.origin || it.origin || '');
          var x = {pos: pos, cat: cat, text: d, link: sn.link || '', tag: [pos, cat].filter(Boolean).join(' · ')};
          (SIDE_TYPE.test(String(sn.type || '')) ? byWord[w].side : byWord[w].main).push(x);
          if(cat) byWord[w].cats[cat] = 1;
          if(org && !byWord[w].origin) byWord[w].origin = org;
        });
      });
      var scOf = {};
      order = order.filter(function(w){ var b = byWord[w]; b.senses = b.main.length ? b.main : b.side; return b.senses.length > 0; });
      order.forEach(function(w){ scOf[w] = relScore(w, q) || 30; });
      order.sort(function(a, b){ return scOf[b] - scOf[a] || a.length - b.length; });
      return {list: order.slice(0, 6).map(function(w){
        var b = byWord[w], ss = b.senses.slice(0, 6);
        var org = /^[A-Za-z][A-Za-z\s\-'.&]{1,40}$/.test(b.origin) ? b.origin.trim() : '';
        var econ = Object.keys(b.cats).some(function(c){ return ECON_CAT.test(c); });
        var d = ss.map(function(x){ return (x.tag ? '[' + x.tag + '] ' : '') + x.text; });
        function join(n){ return d.length === 1 ? d[0] : d.slice(0, n).map(function(x, i){ return NUM[i] + ' ' + x; }).join(' '); }
        var it = { src: 'odict', badge: '우리말샘', kind: econ ? 'econ' : 'general',
                   title: org && normT(org) !== normT(w) ? w + ' (' + org + ')' : w, score: scOf[w],
                   full: join(6), short: join(2),
                   url: (ss[0] && /^https?:\/\//.test(ss[0].link)) ? ss[0].link : 'https://opendict.korean.go.kr/search/searchResult?query=' + encodeURIComponent(w) };
        if(org) it.say = org;
        it.q = w;                                   /* 관련 항목 칩으로 다시 찾을 때는 원어 괄호 없이 */
        it.spos = ss.map(function(x){ return x.tag; });
        it.pcs = [];
        ss.forEach(function(x, si){ sents(x.text).forEach(function(t, k){ it.pcs.push({t: t, s: si, lead: k === 0}); }); });
        return prep(it, it.pcs.map(function(pc){ return pc.lead && pc.s < 2; }));
      })};
    });
  }

  /* ════════ 출처 ③ 영어 사전 (한국어 뜻 + 영영 풀이) ════════ */
  var POS = {noun:'명', verb:'동', adjective:'형', adverb:'부', preposition:'전', conjunction:'접', pronoun:'대', interjection:'감'};
  function srcEnglish(q){
    var word = q.trim();
    /* 2026-12-10: 세 낱말까지는 영어 사전에도 물어본다(hedge fund · ice cream 같은 붙은 말) */
    var few = word.split(/\s+/).length <= 3;
    var pKo = getJSON('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(word) + '&langpair=en%7Cko');
    var pEn = few ? getJSON('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(word.toLowerCase())) : Promise.resolve(null);
    return Promise.all([pKo, pEn]).then(function(r){
      var ko = [], seen = {};
      function add(t){
        t = clean(t).replace(/[.。]+$/, '');
        if(!t || !hasHangul(t) || t.length > 24) return;
        var k = t.replace(/\s+/g, '');
        if(seen[k]) return; seen[k] = 1; ko.push(t);
      }
      var m = r[0];
      if(m && m.responseData) add(m.responseData.translatedText);
      if(m && Array.isArray(m.matches)){
        m.matches.forEach(function(x){
          if(clean(x.segment).toLowerCase() === word.toLowerCase()) add(x.translation);
        });
      }
      ko = ko.slice(0, 4);

      var d = Array.isArray(r[1]) ? r[1][0] : null;
      var phon = '', defs = [], ex = '';
      if(d){
        phon = d.phonetic || '';
        if(!phon && Array.isArray(d.phonetics)) d.phonetics.forEach(function(p){ if(!phon && p.text) phon = p.text; });
        (d.meanings || []).slice(0, 3).forEach(function(mm){
          var p = POS[mm.partOfSpeech] || mm.partOfSpeech || '';
          (mm.definitions || []).slice(0, 2).forEach(function(x, i){
            if(i === 0 || defs.length < 4) defs.push({p: p, t: clean(x.definition)});
            if(!ex && x.example) ex = clean(x.example);
          });
        });
      }
      if(!ko.length && !defs.length) return {list: [], note: (m || r[1]) ? '' : 'unreachable'};

      /* 기본은 **한글 뜻만** (2026-11-11) — 발음·영영 풀이·예문까지 한 줄에 이어 붙이니 읽기 어려웠다.
         그것들은 '영영 풀이도 넣기'를 눌렀을 때만 들어간다. 한글 뜻을 못 받았으면 영영 풀이 첫 줄로 대신한다. */
      var parts = [];
      if(ko.length) parts.push(ko.join(', '));
      if(phon) parts.push(phon);
      defs.forEach(function(x){ parts.push((x.p ? '[' + x.p + '] ' : '') + x.t); });
      if(ex) parts.push('예) ' + ex);
      var simple = ko.length ? ko.join(', ') : (defs.length ? (defs[0].p ? '[' + defs[0].p + '] ' : '') + defs[0].t : '');
      var it = {
        src: 'en', badge: '영어 사전', kind: 'english', title: (d && d.word) || word,
        full: parts.join(' · '), short: simple, rows: 2,
        url: 'https://en.dict.naver.com/#/search?query=' + encodeURIComponent(word),
        ko: ko, phon: phon, hasDef: defs.length > 0
      };
      it.score = relScore(it.title, word) || 70;
      /* 🔊 발음 (2026-12-10) — 원어민 녹음 주소 · 미국/영국 발음기호를 골라 이 기기에 기억(nn-say) */
      it.say = it.title;
      try{ var S = window.__nnSay; it.au = (S && S.learn && Array.isArray(r[1])) ? S.learn(it.title, r[1]) : null; }catch(e){ it.au = null; }
      /* 조각: 한글 뜻 하나하나 · 발음 · 영영 풀이 · 예문 — 처음에는 한글 뜻만(없으면 첫 풀이) */
      it.pcs = [];
      ko.forEach(function(t){ it.pcs.push({t: t, k: 'ko'}); });
      if(phon) it.pcs.push({t: phon, k: 'phon'});
      defs.forEach(function(x){ it.pcs.push({t: x.t, k: 'def', pos: x.p}); });
      if(ex) it.pcs.push({t: ex, k: 'ex'});
      return {list: [prep(it, it.pcs.map(function(pc, j){ return ko.length ? pc.k === 'ko' : (pc.k === 'def' && j === (phon ? 1 : 0)); }))]};
    });
  }

  /* ════════ 출처 ④ 외래어의 영어 원어 (2026-12-10 v10 · §0-AU) ════════
     '레퍼럴'처럼 영어를 한글로 적은 말 — 다른 사전에 일치가 없을 때만 부른다(search 에서).
     ① 한→영 번역(MyMemory)에서 원어 후보(세 낱말까지 · 그 안의 낱말 하나하나도)
     ② 한글 소리와 영어 철자의 '자음 뼈대'를 견준다 — 같은 무리로 묶는 소리: ㄱㅋㄲ/k·c·g·q · ㄷㅌㄸ/d·t · ㅂㅍㅃ/b·p·f·v ·
        ㅅㅆㅈㅊㅉ/s·z·j·ch·sh · ㄹ/l·r · 받침 ㅇ/ng · 받침 ㅅ/t (마켓). 모음 · ㅎ · 반모음(w·y)은 보지 않고, 모음 앞이 아닌 r(마켓 · 숏)과
        끝의 묵음 e(코어 · 레이트)는 소리가 없는 것으로 본다. 거의 같으면(짧으면 똑같이, 4개↑ 하나 · 7개↑ 둘까지 달라도) 원어로 인정.
        레퍼럴 RPR = referral RPR · 듀레이션 TRSN = duration · 리밸런싱 RPRNSG = rebalancing · 주식 SK ≠ stock STK
     ③ 영어 사전(Free Dictionary)에 풀이가 실제로 있을 때만 — 로마자로 옮긴 소리(repeoreol)나 고유명사는 빠진다. */
  var CHO_C = ['K','K','N','T','T','R','M','P','P','S','S','','S','S','S','K','T','P','H'];
  var JONG_C = ['','K','K','K','N','N','N','T','R','R','R','R','R','R','R','R','M','P','P','T','T','G','T','T','K','T','P',''];
  function squeeze(s){ return s.replace(/(.)\1+/g, '$1'); }
  function skKo(s){
    var out = '';
    for(var i = 0; i < s.length; i++){
      var c = s.charCodeAt(i) - 0xAC00;
      if(c < 0 || c > 11171) continue;
      out += CHO_C[Math.floor(c / 588)] + JONG_C[c % 28];
    }
    return squeeze(out.replace(/H/g, ''));
  }
  function skEn(w){
    w = String(w || '').toLowerCase().replace(/[^a-z]/g, '');
    var n = w.length, out = '', i = 0;
    var M = {b:'P', p:'P', f:'P', v:'P', d:'T', t:'T', k:'K', s:'S', z:'S', j:'S', m:'M', n:'N'};
    function isV(ch){ return !!ch && 'aeiou'.indexOf(ch) >= 0; }
    function vAt(j){                                   /* j 자리가 소리 나는 모음인가 (끝의 묵음 e 는 아님) */
      var ch = w.charAt(j); if(!ch) return false;
      if(ch === 'e' && j === n - 1 && j > 1) return false;
      return isV(ch) || (ch === 'y' && j > 0);
    }
    while(i < n){
      var c = w.charAt(i), d = w.charAt(i + 1), t3 = w.substr(i, 3), t4 = w.substr(i, 4);
      if(isV(c) || (c === 'y' && i > 0)){ i++; continue; }
      if(t4 === 'tion' || t4 === 'sion'){ out += 'SN'; i += 4; continue; }
      if(t3 === 'dge'){ out += 'S'; i += 2; continue; }
      if(t3 === 'tch'){ out += 'S'; i += 3; continue; }
      if(c === 't' && d === 'u' && w.charAt(i + 2) === 'r'){ out += 'S'; i += 2; continue; }   /* venture 벤처 */
      if(c === 't' && d === 'i' && vAt(i + 2)){ out += 'S'; i += 2; continue; }                 /* ratio 레이쇼 */
      if(c === 'c' && d === 'i' && vAt(i + 2)){ out += 'S'; i += 2; continue; }                 /* special 스페셜 */
      if(c === 'c' && d === 'k'){ out += 'K'; i += 2; continue; }
      if(c === 'c' && d === 'c'){ out += /[eiy]/.test(w.charAt(i + 2)) ? 'KS' : 'K'; i += 2; continue; }
      if((c === 'c' || c === 's') && d === 'h'){ out += 'S'; i += 2; continue; }
      if(c === 'p' && d === 'h'){ out += 'P'; i += 2; continue; }
      if(c === 't' && d === 'h'){ out += 'S'; i += 2; continue; }                               /* growth 그로스 · health 헬스 */
      if(c === 'g' && d === 'h'){ i += 2; continue; }
      if(c === 'q'){ out += 'K'; i += (d === 'u' ? 2 : 1); continue; }
      if(c === 'x'){ out += 'KS'; i++; continue; }
      if(c === 'w' || c === 'h' || c === 'y'){ i++; continue; }
      if(c === 'n' && d === 'g' && /[eiy]/.test(w.charAt(i + 2))){ out += 'NS'; i += 2; continue; }            /* exchange 익스체인지 · range 레인지 */
      if(c === 'n' && d === 'g'){ out += 'G'; i += 2; if(/[lr]/.test(w.charAt(i))) out += 'K'; continue; }
      if(c === 'n' && d === 'k'){ out += 'GK'; i += 2; continue; }
      if(c === 'r'){ if(i === 0 || vAt(i + 1)) out += 'R'; i++; continue; }
      if(c === 'l'){ out += 'R'; i++; continue; }
      if(c === 'c'){ out += /[eiy]/.test(d) ? 'S' : 'K'; i++; continue; }
      if(c === 'g'){ out += (/[eiy]/.test(d) && i > 0) ? 'S' : 'K'; i++; continue; }
      if(M[c]) out += M[c];
      i++;
    }
    return squeeze(out);
  }
  function lev(a, b){
    if(a === b) return 0;
    var m = a.length, n = b.length, prev = [], cur, i, j;
    if(!m) return n; if(!n) return m;
    for(j = 0; j <= n; j++) prev[j] = j;
    for(i = 1; i <= m; i++){
      cur = [i];
      for(j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
      prev = cur;
    }
    return prev[n];
  }
  function loanMatch(ko, en){
    if(ko.replace(/[^가-힣]/g, '').length < 2) return false;
    var a = skKo(ko), b = skEn(en);
    if(!a || !b) return false;
    var d = lev(a, b), L = Math.min(a.length, b.length);
    return d === 0 || (d === 1 && L >= 4) || (d === 2 && L >= 7);
  }
  function srcLoan(q){
    q = String(q || '').trim();
    if(!/^[가-힣\s]+$/.test(q) || q.replace(/\s/g, '').length < 2) return Promise.resolve({list: []});
    return getJSON('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(q) + '&langpair=ko%7Cen', 7000).then(function(m){
      var cands = [];
      function add(t){
        t = clean(t).replace(/[.。!?]+$/, '').trim().toLowerCase();
        if(!/^[a-z][a-z\s\-']*$/.test(t)) return;
        var ws = t.split(/\s+/);
        if(ws.length <= 3 && cands.indexOf(t) < 0) cands.push(t);
        if(ws.length > 1) ws.forEach(function(x){ if(x.length >= 3 && cands.indexOf(x) < 0) cands.push(x); });
      }
      if(m && m.responseData) add(m.responseData.translatedText);
      ((m && m.matches) || []).forEach(function(x){ if(x) add(x.translation); });
      var hit = '';
      cands.some(function(c){
        if(loanMatch(q, c)){ hit = c; return true; }
        var s1 = c.replace(/(ies)$/, 'y').replace(/([^s])s$/, '$1');       /* 여러 꼴(referrals) → 하나 */
        if(s1 !== c && loanMatch(q, s1)){ hit = s1; return true; }
        return false;
      });
      if(!hit) return {list: []};
      return srcEnglish(hit).then(function(res){
        var it = res && res.list && res.list[0];
        if(!it || !it.hasDef) return {list: []};
        it.loan = q; it.say = it.title; it.badge = '영어 원어'; it.kind = 'general'; it.score = 95;
        it.title = q + ' (' + it.title + ')';
        return {list: [it]};
      });
    });
  }

  /* ════════ 그룹 ════════ */
  var DEF = {econ: 'grp_lexicon_econ', general: 'grp_lexicon_general', english: 'grp_lexicon_english'};
  function groups(){
    var k = KN(), g = (k && k.groups && k.groups.lexicon) || [];
    return g.filter(function(x){ return !x.parentId; });
  }
  function defaultGroup(kind){
    var g = groups(), want = DEF[kind], i;
    for(i = 0; i < g.length; i++) if(g[i].id === want) return want;
    return g.length ? g[0].id : '';
  }
  /* ── 겹치는 단어 찾기 (2026-12-08 §0-AT — 회장님: "기존 내 단어 목록에 겹치는 것이 있다면 이미 중복된 단어가 있다고 알려주는 게 시스템화 돼있나?")
     같은 말로 보는 기준: 대소문자 · 띄어쓰기 · 가운뎃점 · 하이픈 · 마침표 · 따옴표를 빼고 같으면('금리 인하' = '금리인하' · 'Hedge' = 'hedge'),
     또는 괄호 앞 부분이 같으면('PER(주가수익비율)' = 'PER'). 새 단어 칸(nn-srs) · LOOK UP 저장 · 글에서 고른 낱말 저장이 모두 이것을 쓴다. */
  var EMPTY_T = '새로운 용어 혹은 단어 기입';
  function normT(s){ return String(s == null ? '' : s).toLowerCase().replace(/[\s\u00a0\u3000·•‧ㆍ\-‐‑–—_.,\/'’‘"“”`]/g, ''); }
  function baseT(s){ return normT(String(s == null ? '' : s).replace(/\s*[(（\[【].*$/, '')); }
  function sameT(a, b){
    var na = normT(a), nb = normT(b);
    if(!na || !nb) return false;
    if(na === nb) return true;
    var ba = baseT(a), bb = baseT(b);
    return ba.length >= 2 && ba === bb;
  }
  function dupOf(title, exceptId){
    var k = KN(), a = (k && k.data && k.data.lexicon) || [];
    if(!normT(title) || String(title).trim() === EMPTY_T) return null;
    for(var i = 0; i < a.length; i++){
      var n = a[i];
      if(!n || !n.id || n.id === exceptId) continue;
      var t = String(n.title || '').trim();
      if(!t || t === EMPTY_T) continue;
      if(sameT(t, title)) return n;
    }
    return null;
  }
  function groupName(gid){
    var nm = '';
    try { (KN().groups.lexicon || []).forEach(function(g){ if(g.id === gid) nm = String(g.name || '').replace(/\s*[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]+\s*$/u, '').trim(); }); } catch(e) {}
    return nm;
  }
  function exists(title){ return !!dupOf(title); }

  /* ════════ 화면 ════════ */
  function links(q){
    var e = encodeURIComponent(q), en = isEnglish(q), a = [];
    a.push(['네이버 사전', en ? 'https://en.dict.naver.com/#/search?query=' + e : 'https://dict.naver.com/dict.search?query=' + e]);
    a.push(['네이버 지식백과', 'https://terms.naver.com/search.naver?query=' + e]);
    a.push(['구글', 'https://www.google.com/search?q=' + e + (en ? '+meaning' : '+%EB%9C%BB')]);
    return '<div class="lk-links"><span>다른 곳에서 보기</span>' + a.map(function(x){
      return '<a href="' + x[1] + '" target="_blank" rel="noopener">' + x[0] + ' ↗</a>';
    }).join('') + '</div>';
  }

  function card(r, i){
    var g = groups(), gid = r.group;
    var chips = g.map(function(x){
      return '<button type="button" class="lk-g' + (x.id === gid ? ' on' : '') + '" data-i="' + i + '" data-g="' + esc(x.id) + '">' + esc(x.name || '그룹') + '</button>';
    }).join('');
    var picking = !!(r.pcs && r.pcs.length > 1);
    if(!r.sel) r.sel = [];
    r.made = compose(r) || r.short || '';   /* 지금 칸에 들어간 글 — 손으로 고쳤는지 알아보는 기준 */
    return '<div class="lk-card lk-' + r.src + (r.loan ? ' lk-loanc' : '') + '" data-i="' + i + '">'
      + '<div class="lk-ch"><span class="lk-badge">' + esc(r.badge) + '</span>'
      +   (r.rel === 'near' ? '<span class="lk-tier" title="제목이 찾은 말로 시작하거나 그 말을 품고 있어요">비슷한 제목</span>'
           : r.rel === 'mention' ? '<span class="lk-tier" title="제목엔 없지만 첫 두 문장에 찾은 말이 나와요">본문에 나옴</span>' : '')
      +   (exists(r.title) ? '<span class="lk-dup">이미 사전에 있는 말</span>' : '')
      +   (r.url ? '<a class="lk-src" href="' + esc(r.url) + '" target="_blank" rel="noopener">원문 ↗</a>' : '')
      + '</div>'
      + (r.loan ? '<div class="lk-loan">‘' + esc(r.loan) + '’ ← 영어 <b>' + esc(r.say) + '</b> · 한글로 적은 외래어라 영어 사전에서 찾았어요</div>' : '')
      + '<input type="text" class="lk-title" data-i="' + i + '" value="' + esc(r.title) + '" aria-label="단어">'
      + sayRow(r, i)
      + (picking ? pickHTML(r, i) : '')
      + (picking ? '<div class="lk-dl"><span>단어장에 들어갈 글</span><i>여기서 고쳐 써도 돼요</i>'
                   + '<button type="button" class="lk-undo" data-i="' + i + '" hidden>↶ 고친 글 되살리기</button></div>' : '')
      + '<textarea class="lk-def" data-i="' + i + '" rows="' + (r.rows || 3) + '" aria-label="단어장에 들어갈 뜻">' + esc(r.made) + '</textarea>'
      + '<div class="lk-cf">'
      +   '<span class="lk-gs">' + chips + '</span>'
      +   '<button type="button" class="lk-save" data-i="' + i + '">＋ 사전에 저장</button>'
      + '</div></div>';
  }

  /* 담을 내용 고르기 — 조각 단추들 */
  function pickHTML(r, i){
    var many = isDict(r) && (r.spos || []).length > 1;
    var chips = '', rows = '';
    r.pcs.forEach(function(pc, p){
      var on = !!r.sel[p];
      var cls = 'lk-pc' + (on ? ' on' : '') + (r.src === 'en' && pc.k === 'ko' ? ' chip' : '') + (isDict(r) && !pc.lead ? ' sub' : '');
      var pre = '';
      if(isDict(r) && pc.lead){
        if(many) pre += '<b class="lk-pc-n">' + (NUM[pc.s] || (pc.s + 1) + '.') + '</b>';
        if((r.spos || [])[pc.s]) pre += '<em class="lk-pc-tag">' + esc(r.spos[pc.s]) + '</em>';
      } else if(r.src === 'en' && pc.k !== 'ko'){
        pre = '<em class="lk-pc-tag">' + (pc.k === 'phon' ? '발음' : pc.k === 'ex' ? '예문' : esc(pc.pos || '풀이')) + '</em>';
      }
      var b = '<button type="button" class="' + cls + '" data-i="' + i + '" data-p="' + p + '" aria-pressed="' + on + '">'
        + '<span class="lk-pc-i" aria-hidden="true"></span><span class="lk-pc-t">' + pre + esc(pc.t) + '</span></button>';
      if(r.src === 'en' && pc.k === 'ko') chips += b; else rows += b;
    });
    return '<div class="lk-pick" data-i="' + i + '">'
      + '<div class="lk-pk-h"><span class="lk-pk-l">담을 내용 고르기<i>누르면 넣고 빠져요</i></span>'
      +   '<span class="lk-pk-n">' + pickCount(r) + '</span>'
      +   '<span class="lk-pk-as"><button type="button" class="lk-pk-a" data-i="' + i + '" data-a="all">모두</button>'
      +   '<button type="button" class="lk-pk-a" data-i="' + i + '" data-a="base">처음대로</button></span></div>'
      + (chips ? '<div class="lk-pcs lk-pcs-ko"><span class="lk-pk-sec">한글 뜻</span>' + chips + '</div>' : '')
      + (rows ? '<div class="lk-pcs">' + rows + '</div>' : '')
      + '</div>';
  }
  function pickCount(r){ var n = 0; (r.sel || []).forEach(function(v){ if(v) n++; }); return '<b>' + n + '</b> / ' + r.pcs.length + ' 골랐어요'; }
  function autosize(ta){
    if(!ta || !ta.isConnected) return;
    ta.style.height = '0px';                       /* 'auto' 로 재면 rows(3줄) 높이가 바닥이 된다 — 0 으로 두고 글 높이만 잰다 */
    ta.style.height = Math.max(ta.scrollHeight + 2, 44) + 'px';
  }
  /* 조각을 바꾼 뒤 — 단추 모양 · 개수 · 아래 글을 새로. 손으로 고친 글을 덮어쓰게 되면 한 번 되살릴 수 있게 남긴다 */
  function refreshPick(i){
    var r = results[i], box = $('lkOut'); if(!r || !box) return;
    var el = box.querySelector('.lk-card[data-i="' + i + '"]'); if(!el) return;
    el.querySelectorAll('.lk-pc').forEach(function(b){
      var on = !!r.sel[+b.getAttribute('data-p')];
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var n = el.querySelector('.lk-pk-n'); if(n) n.innerHTML = pickCount(r);
    var ta = el.querySelector('.lk-def'), undo = el.querySelector('.lk-undo');
    var next = compose(r);
    if(ta.value !== r.made && ta.value.trim()){ r.kept = ta.value; if(undo) undo.hidden = false; }
    else if(undo) undo.hidden = true;
    ta.value = next; r.made = next; autosize(ta);
    reopenSave(el, r);
  }
  /* 저장한 뒤에 고르기 · 글을 바꾸면 — 새 카드를 또 만들지 않고 방금 저장한 카드에 반영한다 */
  function reopenSave(el, r){
    var sv = el && el.querySelector('.lk-save');
    if(!sv || !r || !r.savedId || !sv.classList.contains('done')) return;
    sv.textContent = '↻ 저장한 카드에 반영'; sv.classList.remove('done'); sv.classList.add('again'); sv.disabled = false;
  }

  function paint(q, state, g){
    var out = $('lkOut'); if(!out) return;
    if(state === 'busy'){ out.innerHTML = '<div class="lk-msg lk-busy">“' + esc(q) + '” 찾는 중…</div>'; return; }
    g = g || {};
    var notes = g.notes || {};
    var h = '';
    if(results.length){
      /* 2026-12-10: 일치가 없으면 — 가까운 것만 골라 보여 준다는 것을 먼저 알린다 */
      if(g.near) h += '<div class="lk-msg lk-nearmsg"><b>“' + esc(q) + '”</b> — 꼭 맞는 항목이 없어, 가까운 것만 골라 보여 드려요.</div>';
      h += results.map(card).join('');
    } else {
      h += '<div class="lk-msg">“' + esc(q) + '” — 연결된 사전에서 꼭 맞는 뜻을 찾지 못했습니다. 아래 바로가기로 확인해 보세요.</div>';
    }
    if(g.suggest) h += '<div class="lk-dym">혹시 이 말인가요? <button type="button" class="lk-r lk-dymb" data-q="' + esc(g.suggest) + '">' + esc(g.suggest) + '</button></div>';
    if(g.related && g.related.length){
      h += '<div class="lk-rel"><span>관련 항목</span>' + g.related.map(function(t){
        return '<button type="button" class="lk-r lk-relb" data-q="' + esc(t) + '" title="‘' + esc(t) + '’ 로 다시 찾기">' + esc(t.length > 26 ? t.slice(0, 25) + '…' : t) + '</button>';
      }).join('') + '</div>';
    }
    var hint = [];
    if(notes.ecos === 'nokey') hint.push('매크로 탭에 <b>한국은행 ECOS 인증키</b>를 넣으면 경제용어사전도 함께 찾습니다.');
    if(notes.ecos === 'unreachable') hint.push('한국은행 경제용어사전에는 닿지 못했습니다 — 프록시를 <b>최신 worker.js</b> 로 올리면 켜집니다.');
    if(notes.std === 'nokey') hint.push('한국어 낱말 뜻은 <b>표준국어대사전 인증키</b>(무료)를 넣으면 나옵니다 — 아래 <b>⚙ 사전 연결 · 사용 안내</b>를 열어 보세요.');
    if(notes.std === 'unreachable') hint.push('표준국어대사전에는 닿지 못했습니다 — 프록시를 <b>최신 worker.js</b> 로 올리면 켜집니다.');
    if(notes.std === 'badkey') hint.push('표준국어대사전이 <b>인증키를 받아 주지 않았습니다</b> — 아래 설정에서 키를 다시 확인해 주세요.');
    /* 우리말샘(v11) — 키가 없다는 안내는 꼭 맞는 뜻을 못 찾았을 때만(선택 사항이라 매번 띄우지 않는다) */
    if(notes.odict === 'nokey' && (!results.length || g.near)) hint.push('신어 · 외래어 · 전문어는 <b>우리말샘 인증키</b>(무료)를 넣으면 더 찾습니다 — 아래 <b>⚙ 사전 연결 · 사용 안내</b>.');
    if(notes.odict === 'unreachable') hint.push('우리말샘에는 닿지 못했습니다 — 프록시를 <b>최신 worker.js(v18)</b> 로 올리면 켜집니다.');
    if(notes.odict === 'badkey') hint.push('우리말샘이 <b>인증키를 받아 주지 않았습니다</b> — 아래 설정에서 키를 다시 확인해 주세요.');
    if(hint.length) h += '<div class="lk-hint">' + hint.join('<br>') + '</div>';
    out.innerHTML = h + links(q);
    out.querySelectorAll('.lk-def').forEach(autosize);
  }

  /* ════════ 모아서 줄 세우기 (2026-12-10 v10 · §0-AU) ════════
     출처 순서: 영어 → 영어 사전 · 경제용어 · 위키백과 / 그 밖 → 경제용어 · 국어사전 · 우리말샘(v11) · 위키백과 (· 영어 원어)
     일치(88점↑)가 있으면 일치만 카드로(출처마다 2장 · 영어 사전 1장 · 모두 5장까지) — 나머지는 '관련 항목' 칩
     일치가 없고 한글로만 된 말이면 영어 원어(srcLoan)를 한 번 더 찾아보고, 그래도 없으면 가까운 것 3장까지 + 알림 */
  var CAP = {ecos: 2, std: 2, odict: 2, wiki: 2, en: 1};
  function collect(srcs, q, base){
    var out = [];
    srcs.forEach(function(x, si){
      (x && x.list || []).forEach(function(it){
        if(it.score == null) it.score = relScore(it.title, q) || 30;
        it.rel = tierOf(it.score); it.si = (base || 0) + si; it.group = defaultGroup(it.kind);
        out.push(it);
      });
    });
    return out;
  }
  function gather(q, lim){
    lim = lim || {};
    var en = isEnglish(q), ko = hasHangul(q);
    function safe(p){ return p.catch(function(){ return {list: [], note: 'unreachable'}; }); }
    function late(p, ms){ return Promise.race([p, new Promise(function(res){ setTimeout(function(){ res({list: [], note: 'slow'}); }, ms); })]); }
    var jobs = [ srcEcos(q), srcWiki(q, en ? 2 : 3), en ? srcEnglish(q) : Promise.resolve({list: []}),
                 (!en && ko) ? srcStd(q) : Promise.resolve({list: []}),
                 (!en && ko) ? srcOpen(q) : Promise.resolve({list: []}) ];
    return Promise.all(jobs.map(safe)).then(function(r){
      var items = collect(en ? [r[2], r[0], r[1]] : [r[0], r[3], r[4], r[1]], q, 0);
      var any = items.some(function(x){ return x.rel === 'exact'; });
      var loanP = (!any && !en && /^[가-힣\s]+$/.test(q)) ? safe(late(srcLoan(q), 6500)) : Promise.resolve({list: []});
      return loanP.then(function(L){
        if(L && L.list && L.list.length) items = items.concat(collect([L], q, 9));
        var exact = [], cnt = {};
        items.forEach(function(x){
          if(x.rel !== 'exact') return;
          var k = x.loan ? 'loan' : x.src; cnt[k] = (cnt[k] || 0) + 1;
          if(cnt[k] <= (CAP[k] || 1)) exact.push(x);
        });
        var rest = items.filter(function(x){ return exact.indexOf(x) < 0; })
          .sort(function(a, b){ return b.score - a.score || a.si - b.si; });
        var max = lim.max || 5, nearMax = lim.near || 3, cards, others, near = false;
        if(exact.length){ cards = exact.slice(0, max); others = exact.slice(max).concat(rest); }
        else { cards = rest.slice(0, nearMax); others = rest.slice(nearMax); near = cards.length > 0; }
        var seen = {}, related = [];
        seen[normT(q)] = 1;
        cards.forEach(function(c){ seen[normT(c.q || c.title)] = 1; });
        others.forEach(function(x){ var t = x.q || x.title, k = normT(t); if(!k || seen[k]) return; seen[k] = 1; related.push(t); });
        var sug = String((r[1] && r[1].suggest) || '').trim();
        if(exact.length || !sug || normT(sug) === normT(q)) sug = '';
        return { q: q, list: cards, related: related.slice(0, 8), near: near, suggest: sug,
                 notes: { ecos: r[0].note, std: r[3].note, odict: r[4].note, wiki: r[1].note } };
      });
    });
  }

  function search(q){
    q = String(q || '').replace(/\s+/g, ' ').trim();
    if(!q) return;
    var my = ++seq;
    var inp = $('lkQ'); if(inp && inp.value !== q) inp.value = q;
    unfilter();
    syncX(); fold(false);
    remember(q); paintRecent();
    results = []; paint(q, 'busy', {});
    gather(q).then(function(g){
      if(my !== seq) return;
      results = g.list;
      lastQ = q;
      paint(q, '', g);
    }).catch(function(){ if(my === seq){ results = []; paint(q, '', {}); } });
  }

  /* 🔊 결과 카드의 발음 단추 (2026-12-10) — 영어 사전 · 영어 원어는 [미국] [영국], 괄호 속 원어(듀레이션(Duration))는 한 개 */
  function sayRow(r, i){
    var S = window.__nnSay; if(!S || !S.can()) return '';
    if(r.src === 'en'){
      var acc = S.pref().acc, au = r.au || {};
      var ip = (acc === 'uk' ? (au.ik || au.iu) : (au.iu || au.ik)) || r.phon || '';
      var rec = !!(au.u || au.k || au.a);
      var b = function(a, nm){
        return '<button type="button" class="lk-sb' + (acc === a ? ' on' : '') + '" data-i="' + i + '" data-acc="' + a + '" title="' + nm + ' 발음 듣기 — 곧바로 한 번 더 누르면 천천히" aria-label="' + nm + ' 발음 듣기">'
          + S.ICON + '<span>' + nm + '</span></button>';
      };
      return '<div class="lk-say">' + b('us', '미국') + b('uk', '영국')
        + (ip ? '<span class="lk-ipa">' + esc(ip) + '</span>' : '')
        + '<span class="lk-say-n">' + (rec ? '원어민 녹음' : '기기 음성') + '</span></div>';
    }
    var m = /[(（]\s*([A-Za-z][A-Za-z\s\-'.]{2,})\s*[)）]/.exec(String(r.title || ''));
    var w = r.say ? S.word(r.say) : (m ? S.word(m[1]) : '');   /* v11: 우리말샘 원어(r.say) 먼저 */
    if(!w) return '';
    return '<div class="lk-say lk-say1"><button type="button" class="lk-sb" data-i="' + i + '" data-acc="" data-w="' + esc(w) + '" title="‘' + esc(w) + '’ 발음 듣기" aria-label="‘' + esc(w) + '’ 발음 듣기">'
      + S.ICON + '<span>' + esc(w.length > 24 ? w.slice(0, 23) + '…' : w) + '</span></button></div>';
  }
  function sayResult(btn){
    var S = window.__nnSay, i = +btn.getAttribute('data-i'), r = results[i];
    if(!S || !r) return;
    var acc = btn.getAttribute('data-acc') || '', el = btn.closest('.lk-card');
    if(acc){
      S.setPref({acc: acc});
      if(el) el.querySelectorAll('.lk-sb[data-acc="us"],.lk-sb[data-acc="uk"]').forEach(function(x){ x.classList.toggle('on', x.getAttribute('data-acc') === acc); });
      var au = r.au || {}, ip = (acc === 'uk' ? (au.ik || au.iu) : (au.iu || au.ik)) || r.phon || '';
      var ie = el && el.querySelector('.lk-ipa'); if(ie && ip) ie.textContent = ip;
    }
    var w = '';
    if(r.src === 'en' && !r.loan){ var ti = el && el.querySelector('.lk-title'); w = S.word(ti ? ti.value : '') || r.say || r.title; }
    else w = r.say || btn.getAttribute('data-w') || r.title;
    var same = String(w).toLowerCase() === String(r.say || '').toLowerCase();
    S.say(w, {acc: acc || undefined, btn: btn, au: same ? r.au : null});
  }

  /* ════════ 저장 ════════ */
  function save(i){
    var r = results[i], k = KN(), box = $('lkOut');
    if(!r || !k || !box) return;
    var cardEl = box.querySelector('.lk-card[data-i="' + i + '"]');
    var title = clean(cardEl.querySelector('.lk-title').value);
    var def = clean(cardEl.querySelector('.lk-def').value);
    if(!title){ toast('단어 칸이 비어 있습니다'); return; }
    if(!k.data.lexicon) k.data.lexicon = [];
    var btn0 = cardEl.querySelector('.lk-save');
    /* 이미 저장한 결과를 고쳐서 다시 누르면 — 그 카드에 반영 (같은 단어 카드를 두 장 만들지 않는다) */
    var had = r.savedId ? k.data.lexicon.filter(function(n){ return n && n.id === r.savedId; })[0] : null;
    if(had){
      had.title = title; had.content = def; had.groupId = r.group || had.groupId || null;
      try{ k.save(); k.renderSidebar('lexicon'); }catch(e){}
      toast('📇 “' + title + '” 고친 내용을 반영했습니다');
      if(btn0){ btn0.textContent = '✓ 반영됨'; btn0.classList.remove('again'); btn0.classList.add('done'); btn0.disabled = true; }
      flash(had.id);
      return;
    }
    /* 이미 같은 말이 있으면 — 바로 저장하지 않고 고르게 한다(2026-12-08) */
    var dup = r.dupOk ? null : dupOf(title);
    if(dup){ askDup(cardEl, r, i, dup, title, def); return; }
    var note = {
      id: 'note_' + Date.now() + Math.floor(Math.random() * 900 + 100),
      title: title, content: def,
      date: (typeof k._nowStr === 'function') ? k._nowStr() : '',
      groupId: r.group || null, icon: '📇'
    };
    k.data.lexicon.unshift(note);
    try{ k.save(); k.renderSidebar('lexicon'); }catch(e){}
    var gname = '';
    groups().forEach(function(g){ if(g.id === r.group) gname = g.name || ''; });
    toast('📇 “' + title + '” 저장' + (gname ? ' → ' + gname : ''));
    r.savedId = note.id;
    var btn = cardEl.querySelector('.lk-save');
    if(btn){ btn.textContent = '✓ 저장됨'; btn.classList.add('done'); btn.disabled = true; }
    flash(note.id);
  }
  /* 겹칠 때 고르기 — 저장 단추 자리에 한 줄 */
  function askDup(cardEl, r, i, dup, title, def){
    var old = cardEl.querySelector('.lk-dupask'); if(old) old.remove();
    var gn = groupName(dup.groupId);
    var box = document.createElement('div'); box.className = 'lk-dupask'; box.setAttribute('role', 'alert');
    box.innerHTML = '<div class="lk-dq"><b>이미 내 사전에 있어요</b> — ‘' + esc(dup.title) + '’' + (gn ? ' · ' + esc(gn) : '')
      + (String(dup.content || '').trim() ? '<span>' + esc(plainDef(dup.content).slice(0, 80)) + (plainDef(dup.content).length > 80 ? '…' : '') + '</span>' : '') + '</div>'
      + '<div class="lk-da">'
      +   (def ? '<button type="button" data-dup="add">기존 카드에 뜻 더하기</button>' : '')
      +   '<button type="button" data-dup="new">따로 새 카드로</button>'
      +   '<button type="button" data-dup="see">그 카드 보기</button>'
      + '</div>';
    var cf = cardEl.querySelector('.lk-cf');
    cardEl.insertBefore(box, cf ? cf.nextSibling : null);
    box.addEventListener('click', function(e){
      var b = e.target.closest ? e.target.closest('[data-dup]') : null; if(!b) return;
      e.stopPropagation();
      var a = b.getAttribute('data-dup'), k = KN();
      if(a === 'see'){ flash(dup.id); return; }
      if(a === 'new'){ box.remove(); r.dupOk = true; save(i); return; }
      if(a === 'add' && k){
        var cur = plainDef(dup.content), add = String(def || '').trim();
        if(add && normT(cur).indexOf(normT(add)) < 0){
          dup.content = cur ? cur + ' / ' + add : add;
          try{ k.save(); k.renderSidebar('lexicon'); }catch(x){}
          toast('📇 ‘' + dup.title + '’ 카드에 뜻을 더했어요');
        } else toast('📇 ‘' + dup.title + '’ 카드에 이미 같은 뜻이 있어요');
        r.savedId = dup.id;
        box.remove();
        var sv = cardEl.querySelector('.lk-save');
        if(sv){ sv.textContent = '✓ 기존 카드에 더함'; sv.classList.remove('again'); sv.classList.add('done'); sv.disabled = true; }
        flash(dup.id);
      }
    });
    try{ box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }catch(x){}
  }
  function plainDef(h){ return String(h || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim(); }
  function flash(id){
    unfilter();
    setTimeout(function(){
      var el = document.getElementById('item-' + id);
      if(el){
        try{ if(window.__nnSrs && window.__nnSrs.reveal) window.__nnSrs.reveal(el); }catch(e){}
        el.classList.add('lk-flash'); setTimeout(function(){ el.classList.remove('lk-flash'); }, 2200);
      }
    }, 120);
  }
  /* 2026-12-01 고침 — LOOK UP 에서 새로 찾거나 저장하면 '내 단어 찾기' 거르기를 푼다.
     예전엔 그 칸에 남아 있던 말(LOOK UP 알림 '카드 보기 ↓' · 띠 [LOOK UP 에서 찾기] 가 넣은 말 포함)로 목록이 계속 걸러져,
     새로 저장한 단어는 물론 기존 단어들까지 '다 사라진 것처럼' 보였다(회장님: "순간 다 리셋된 줄 알고 깜짝 놀란다"). */
  function unfilter(){
    try{ var S = window.__nnSrs; if(S && S.findValue && S.findValue()) S.find(''); }catch(e){}
  }
  function toast(m){ if(window.__nnToast) try{ window.__nnToast(m); }catch(e){} }

  /* ════════ 최근 찾은 말 ════════ */
  function recent(){ try{ var a = JSON.parse(localStorage.getItem(RECENT) || '[]'); return Array.isArray(a) ? a : []; }catch(e){ return []; } }
  function remember(q){
    var a = recent().filter(function(x){ return x !== q; });
    a.unshift(q);
    try{ localStorage.setItem(RECENT, JSON.stringify(a.slice(0, 8))); }catch(e){}
  }
  function paintRecent(){
    var el = $('lkRecent'); if(!el) return;
    var a = recent();
    el.innerHTML = a.length ? '<span>최근</span>' + a.map(function(x){
      return '<button type="button" class="lk-r" data-q="' + esc(x) + '">' + esc(x) + '</button>';
    }).join('')
      /* 한 번에 모두 지우기 (2026-12-01 · 회장님) — 줄 오른쪽 끝, 지운 뒤 5초 동안 되돌리기 */
      + '<button type="button" class="lk-rclr" title="최근 찾은 말을 모두 지웁니다" aria-label="최근 찾은 말 모두 지우기">'
      +   '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>모두 지우기</button>' : '';
  }
  function clearRecent(){
    var prev = recent(); if(!prev.length) return;
    try{ localStorage.removeItem(RECENT); }catch(e){}
    paintRecent();
    if(window.__nnToast) window.__nnToast('최근 찾은 말 ' + prev.length + '개를 지웠습니다', {kind: 'del', undo: function(){
      /* 그사이 새로 찾은 말이 있으면 앞에 두고, 지웠던 것을 뒤에 다시 붙인다 */
      var now = recent(), all = now.slice();
      prev.forEach(function(x){ if(all.indexOf(x) < 0) all.push(x); });
      try{ localStorage.setItem(RECENT, JSON.stringify(all.slice(0, 8))); }catch(e){}
      paintRecent();
      if(window.__nnToast) window.__nnToast('↩ 되돌렸습니다');
    }});
  }

  /* ════════ 틀 만들기 ════════ */
  function mount(){
    if($('lkPanel')) return true;
    var page = $('page-lexicon'), quiz = $('lexQuizHost');
    if(!page || !quiz || !quiz.parentNode) return false;
    var p = document.createElement('div');
    p.className = 'lk-panel'; p.id = 'lkPanel';
    p.innerHTML =
        '<div class="lk-top"><span class="lk-eyebrow">LOOK UP</span>'
      +   '<span class="lk-sub">경제 용어 · 일반 개념 · 영어 단어 — 여기서 찾고, 고쳐서, 바로 카드로 저장합니다</span>'
      +   '<button type="button" class="lk-fold" id="lkFold" title="검색 결과와 안내를 접거나 펼칩니다">접기 ▴</button></div>'
      + '<form class="lk-form" id="lkForm" autocomplete="off">'
      +   '<svg class="lk-ico" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M13 13l4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
      +   '<input type="text" id="lkQ" class="lk-q" placeholder="예) 양적완화 · 기회비용 · duration" aria-label="찾을 말">'
      +   '<button type="button" class="lk-x" id="lkX" aria-label="입력한 말 지우기" title="지우기" hidden>✕</button>'
      +   '<button type="submit" class="lk-go">찾기</button>'
      + '</form>'
      + '<div class="lk-call" id="lkCall"></div>'
      + '<div class="lk-recent" id="lkRecent"></div>'
      + '<div class="lk-out" id="lkOut"></div>'
      + '<details class="lk-set" id="lkSet"><summary><span>⚙ 사전 연결 · 사용 안내</span><i>처음이라면 여기부터</i></summary>'
      +   '<div class="lk-set-body" id="lkSetBody"></div></details>';
    quiz.parentNode.insertBefore(p, quiz);

    $('lkForm').addEventListener('submit', function(e){ e.preventDefault(); search($('lkQ').value); });
    $('lkQ').addEventListener('input', syncX);
    $('lkX').addEventListener('click', function(){
      var q = $('lkQ'); q.value = ''; syncX(); q.focus();
    });
    $('lkFold').addEventListener('click', function(){ fold(!p.classList.contains('lk-folded')); });
    p.addEventListener('click', function(e){
      var t = e.target;
      if(!t || !t.classList) return;
      /* 🔊 발음 (2026-12-10) */
      var sb = t.closest ? t.closest('.lk-sb') : null;
      if(sb){ e.preventDefault(); sayResult(sb); return; }
      var sacc = t.closest ? t.closest('.lk-acc') : null, S = window.__nnSay;
      if(sacc){ if(S) S.setPref({acc: sacc.getAttribute('data-acc')}); paintSet(); if(S) S.say('pronunciation', {}); return; }
      if(t.closest && t.closest('.lk-auto')){
        if(S){ var on = !S.pref().auto; S.setPref({auto: on}); toast(on ? '🔊 퀴즈에 영어 단어가 나오면 저절로 읽어요' : '퀴즈 자동 읽기를 껐어요'); }
        paintSet(); return;
      }
      /* 담을 내용 고르기 (2026-11-26) */
      var pc = t.closest ? t.closest('.lk-pc') : null;
      if(pc){
        var ri = +pc.getAttribute('data-i'), pi = +pc.getAttribute('data-p'), rr = results[ri];
        if(rr && rr.sel){ rr.sel[pi] = !rr.sel[pi]; refreshPick(ri); }
        return;
      }
      if(t.classList.contains('lk-pk-a')){
        var ra = results[+t.getAttribute('data-i')];
        if(ra && ra.pcs){ ra.sel = t.getAttribute('data-a') === 'all' ? ra.pcs.map(function(){ return true; }) : ra.sel0.slice(); refreshPick(+t.getAttribute('data-i')); }
        return;
      }
      if(t.classList.contains('lk-undo')){
        var ru = results[+t.getAttribute('data-i')], cu = t.closest('.lk-card'), tu = cu && cu.querySelector('.lk-def');
        if(ru && tu && ru.kept != null){ tu.value = ru.kept; ru.kept = null; autosize(tu); reopenSave(cu, ru); }
        t.hidden = true;
        return;
      }
      if(t.classList.contains('lk-howto')){
        var d = $('lkSet'); d.open = true; probeWorker();
        try{ d.scrollIntoView({behavior: 'smooth', block: 'center'}); }catch(x){}
        return;
      }
      if(t.closest && t.closest('.lk-rclr')){ clearRecent(); return; }
      if(t.classList.contains('lk-r')){ search(t.getAttribute('data-q')); return; }
      var i = +t.getAttribute('data-i');
      if(t.classList.contains('lk-save')){ save(i); return; }
      if(t.classList.contains('lk-g')){
        if(results[i]) results[i].group = t.getAttribute('data-g');
        var sib = t.parentNode.querySelectorAll('.lk-g');
        for(var s = 0; s < sib.length; s++) sib[s].classList.toggle('on', sib[s] === t);
        reopenSave(t.closest('.lk-card'), results[i]);
        return;
      }
      /* (예전 '전문 넣기 / 한글 뜻만' 단추는 2026-11-26 '담을 내용 고르기'로 바뀌었다) */
    });
    /* 아래 글을 손으로 고치면 — 칸 높이를 맞추고, 이미 저장했다면 '저장한 카드에 반영'으로 */
    p.addEventListener('input', function(e){
      var t = e.target;
      if(!t || !t.classList || !(t.classList.contains('lk-def') || t.classList.contains('lk-title'))) return;
      if(t.classList.contains('lk-def')) autosize(t);
      reopenSave(t.closest('.lk-card'), results[+t.getAttribute('data-i')]);
    });
    paintRecent();
    paintCall();
    paintSet();
    $('lkSet').addEventListener('toggle', function(){ if(this.open) probeWorker(); });
    p.addEventListener('submit', function(e){
      if(!e.target || !e.target.classList || !e.target.classList.contains('lk-keyform')) return;
      e.preventDefault();
      var v = (e.target.querySelector('.lk-key').value || '').replace(/\s+/g, '');
      if(v && !/^[A-Za-z0-9]{16,64}$/.test(v)){ toast('인증키 모양이 아닙니다 — 영문·숫자 32자리를 그대로 붙여넣어 주세요'); return; }
      /* v11: 어느 사전의 키인지는 폼의 data-k (없으면 표준국어대사전) */
      var K = e.target.getAttribute('data-k') === 'nn_opendict_key' ? 'nn_opendict_key' : 'nn_stdict_key';
      var nm = K === 'nn_opendict_key' ? '우리말샘' : '표준국어대사전';
      try{
        if(v) localStorage.setItem(K, v);
        else if(K === 'nn_opendict_key') localStorage.setItem(K, '');   /* 계정 동기화 키 — 지운 것도 다른 기기로 전해지게 빈 값으로 */
        else localStorage.removeItem(K);
      }catch(x){}
      toast(v ? '✅ ' + nm + ' 인증키를 저장했습니다' : nm + ' 인증키를 지웠습니다');
      if(document.activeElement && document.activeElement.blur) document.activeElement.blur();
      paintCall(); paintSet();
      if(v && lastQ) search(lastQ);
    });
    return true;
  }

  function syncX(){ var x = $('lkX'), q = $('lkQ'); if(x && q) x.hidden = !q.value; }
  function fold(on){
    var p = $('lkPanel'), b = $('lkFold'); if(!p || !b) return;
    p.classList.toggle('lk-folded', !!on);
    b.textContent = on ? '펼치기 ▾' : '접기 ▴';
    if(!on){ var o = $('lkOut'); if(o) o.querySelectorAll('.lk-def').forEach(autosize); }   /* 접혀 있는 동안에는 높이를 잴 수 없었다 */
  }

  /* ════════ 표준국어대사전 인증키 — 눈에 보이는 자리 ════════
     처음엔 맨 아래 접힌 안내 속에만 입력 칸이 있어서, 키를 받아 와도 넣을 곳을 찾지 못했다.
     키가 없는 동안에는 검색창 바로 아래에 입력 칸을 펼쳐 두고, 넣고 나면 사라진다. */
  function paintCall(){
    var el = $('lkCall'); if(!el) return;
    if(ls('nn_stdict_key')){ el.innerHTML = ''; el.style.display = 'none'; return; }
    if(el.querySelector('.lk-key') === document.activeElement) return;
    el.style.display = '';
    el.innerHTML =
        '<div class="lk-call-t">📖 한국어 낱말 뜻도 여기서 찾기 <i>표준국어대사전 인증키 · 무료</i></div>'
      + '<div class="lk-call-d">인증키를 넣으면 <b>천착 · 해태 · 소회</b> 같은 우리말 낱말을 찾았을 때 국립국어원 사전 풀이가 바로 나오고, '
      +   '한 번 눌러 카드로 저장할 수 있습니다. 넣지 않아도 영어 사전과 위키백과는 그대로 됩니다.</div>'
      + '<form class="lk-keyform" autocomplete="off">'
      +   '<input type="password" class="lk-key" placeholder="발급받은 인증키 32자리를 붙여넣으세요" spellcheck="false" aria-label="표준국어대사전 인증키">'
      +   '<button type="submit" class="lk-keysave">저장</button>'
      + '</form>'
      + '<button type="button" class="lk-howto">아직 키가 없다면 — 받는 법 보기 ▾</button>';
  }

  /* ════════ 설정 · 안내 ════════
     이 사이트는 여러 사람이 쓴다. 키와 프록시는 각자 자기 브라우저(로그인했다면 자기 계정)에만 저장되므로
     처음 온 사람도 무엇이 그냥 되고 무엇에 준비가 필요한지 이 칸만 보면 알 수 있어야 한다. */
  /* 🔊 영어 발음 듣기 — 미국/영국 · 퀴즈 자동 읽기 (이 기기만 · nn-say) */
  function sayGuide(){
    var S = window.__nnSay; if(!S) return '';
    var p = S.pref();
    return '<div class="lk-guide lk-sayg"><div class="lk-gt">🔊 영어 발음 듣기 <i>설정 없이 됩니다 · 이 기기에만 기억</i></div>'
      + '<p class="lk-why">LOOK UP 의 영어 결과, 내 단어 카드(단어에 영어가 들어 있으면 옆에 🔊), VOCAB QUIZ 의 영어 단어(🔊 · 자판 <b>P</b>)에서 바로 들을 수 있어요. '
      +   '사전에 원어민 녹음이 있으면 녹음을, 없으면 이 기기의 영어 음성으로 읽어요. 곧바로 한 번 더 누르면 천천히.</p>'
      + '<div class="lk-opts">'
      +   '<span class="lk-ol">발음</span>'
      +   '<button type="button" class="lk-acc' + (p.acc === 'us' ? ' on' : '') + '" data-acc="us">미국</button>'
      +   '<button type="button" class="lk-acc' + (p.acc === 'uk' ? ' on' : '') + '" data-acc="uk">영국</button>'
      +   '<span class="lk-ol">퀴즈</span>'
      +   '<button type="button" class="lk-auto' + (p.auto ? ' on' : '') + '" aria-pressed="' + p.auto + '">영어 단어가 나오면 저절로 읽기 · ' + (p.auto ? '켜짐' : '꺼짐') + '</button>'
      + '</div></div>';
  }

  var wk = null;   /* 프록시가 알려 준 기능 목록 (null = 아직 안 물어봄) */
  function probeWorker(){
    var W = ls('nn_worker_url').replace(/\/+$/, '');
    if(!W){ wk = {none: true}; paintSet(); return; }
    getJSON(W + '/', 6000).then(function(j){
      wk = (j && Array.isArray(j.endpoints)) ? {v: j.v, eps: j.endpoints} : {fail: true};
      paintSet();
    });
  }
  function paintSet(){
    var el = $('lkSetBody'); if(!el) return;
    var keyping = el.querySelector('.lk-key') && el.querySelector('.lk-key') === document.activeElement;
    if(keyping) return;                                  /* 키를 치는 중에는 다시 그리지 않는다 */
    var ecosKey = !!ls('nn_ecos_key'), stdKey = ls('nn_stdict_key'), odKey = ls('nn_opendict_key');
    function st(ok, txt){ return '<span class="lk-st ' + (ok ? 'ok' : 'no') + '">' + (ok ? '● ' : '○ ') + txt + '</span>'; }
    function px(path){
      if(!wk) return '';
      if(wk.none) return st(false, '프록시 주소 없음');
      if(wk.fail) return st(false, '프록시 응답 없음');
      return (wk.eps.indexOf(path) >= 0) ? st(true, '프록시 v' + wk.v) : st(false, '프록시가 옛 버전(v' + wk.v + ') — 최신 worker.js 필요');
    }
    el.innerHTML =
        '<p class="lk-p"><b>이렇게 씁니다</b> — 위 칸에 말을 넣고 Enter → 결과의 제목·뜻을 그 자리에서 고치고 → 그룹을 골라 <b>＋ 사전에 저장</b>. '
      +   '저장한 카드는 아래 목록에 바로 생깁니다. 연결된 사전에 없는 말은 결과 아래 <b>네이버 사전 · 지식백과 · 구글</b> 바로가기로 확인하세요.</p>'
      + '<div class="lk-rows">'
      +   '<div class="lk-row"><b>영어 사전</b><span>한국어 뜻 · 발음 · 영영 풀이 · 예문</span>' + st(true, '설정 없이 됩니다') + '</div>'
      +   '<div class="lk-row"><b>위키백과</b><span>개념 · 시사 · 경제 일반 요약 — 제목 · 첫 문장에 그 말이 있는 문서만</span>' + st(true, '설정 없이 됩니다') + '</div>'
      +   '<div class="lk-row"><b>영어 원어</b><span>한글로 적은 외래어(레퍼럴 → referral) — 다른 사전에 없을 때만</span>' + st(true, '설정 없이 됩니다') + '</div>'
      +   '<div class="lk-row"><b>한국은행 경제용어</b><span>경제 · 금융 용어 풀이</span>'
      +     st(ecosKey, ecosKey ? 'ECOS 키 있음' : 'ECOS 키 필요') + px('/ecosword') + '</div>'
      +   '<div class="lk-row"><b>표준국어대사전</b><span>한국어 낱말 뜻</span>'
      +     st(!!stdKey, stdKey ? '인증키 있음' : '인증키 필요') + px('/stdict') + '</div>'
      +   '<div class="lk-row"><b>우리말샘</b><span>신어 · 외래어 · 전문어(레퍼럴 · 리밸런싱 …) — 선택</span>'
      +     st(!!odKey, odKey ? '인증키 있음' : '인증키 필요') + px('/opendict') + '</div>'
      + '</div>'
      + '<div class="lk-guide"><div class="lk-gt">표준국어대사전 인증키 받기 <i>무료 · 약 2분</i></div>'
      +   '<ol>'
      +     '<li><a href="https://stdict.korean.go.kr/openapi/openApiInfo.do" target="_blank" rel="noopener">표준국어대사전 오픈 API 안내 ↗</a> 를 열고 회원가입 · 로그인합니다.</li>'
      +     '<li>같은 화면의 <b>오픈 API 사용 신청</b>에서 신청합니다 (용도는 “개인 학습용 단어 검색” 정도면 됩니다).</li>'
      +     '<li>발급된 <b>인증키</b>(영문·숫자 32자리)를 복사합니다.</li>'
      +     '<li>아래 칸에 붙여넣고 <b>저장</b>을 누릅니다.</li>'
      +   '</ol>'
      +   '<p class="lk-why"><b>넣으면 좋은 점</b> — 우리말 낱말(천착 · 해태 · 소회 …)을 찾으면 국립국어원 풀이가 바로 나옵니다. 위키백과에는 이런 낱말이 거의 없습니다.</p>'
      +   '<form class="lk-keyform" autocomplete="off">'
      +     '<input type="password" class="lk-key" placeholder="표준국어대사전 인증키 32자리" value="' + esc(stdKey) + '" spellcheck="false" aria-label="표준국어대사전 인증키">'
      +     '<button type="submit" class="lk-keysave">저장</button>'
      +   '</form>'
      + '</div>'
      + '<div class="lk-guide lk-odg"><div class="lk-gt">우리말샘 인증키 받기 <i>무료 · 선택 · 약 2분</i></div>'
      +   '<ol>'
      +     '<li><a href="https://opendict.korean.go.kr/service/openApiInfo" target="_blank" rel="noopener">우리말샘 오픈 API 안내 ↗</a> 를 열고 회원가입 · 로그인합니다.</li>'
      +     '<li><b>오픈 API 신청</b>에서 신청하면 인증키가 나옵니다(용도는 “개인 학습용 단어 검색” 정도면 됩니다).</li>'
      +     '<li>발급된 <b>인증키</b>(영문·숫자 32자리)를 아래 칸에 붙여넣고 <b>저장</b>.</li>'
      +   '</ol>'
      +   '<p class="lk-why"><b>넣으면 좋은 점</b> — 표준국어대사전에 아직 없는 신어 · 외래어 · 전문어(레퍼럴 · 리밸런싱 · 디레버리징 …)도 국립국어원 풀이로 나옵니다. '
      +     '프록시를 쓰면 <b>worker.js v18</b> 이 필요합니다.</p>'
      +   '<form class="lk-keyform" data-k="nn_opendict_key" autocomplete="off">'
      +     '<input type="password" class="lk-key" placeholder="우리말샘 인증키 32자리" value="' + esc(odKey) + '" spellcheck="false" aria-label="우리말샘 인증키">'
      +     '<button type="submit" class="lk-keysave">저장</button>'
      +   '</form>'
      + '</div>'
      + sayGuide()
      + '<div class="lk-guide"><div class="lk-gt">한국은행 경제용어 · 프록시</div>'
      +   '<ul>'
      +     '<li><b>ECOS 키</b> — MACRO 탭 ‘한국 기준금리 자동 연동 설정’에 넣는 키를 그대로 같이 씁니다. '
      +       '<a href="https://ecos.bok.or.kr/api/" target="_blank" rel="noopener">한국은행 ECOS 에서 무료 발급 ↗</a></li>'
      +     '<li><b>프록시</b> — 한국은행 · 국립국어원은 웹페이지가 직접 부르는 것을 막아 둬서, 각자의 Cloudflare Worker 를 거쳐야 합니다. '
      +       'MACRO 탭 ‘Cloudflare Worker 프록시 만드는 법’대로 만들고, 코드는 <a href="worker.js" target="_blank" rel="noopener">최신 worker.js ↗</a> 를 열어 전체 복사해 붙여넣으세요.</li>'
      +   '</ul></div>'
      + '<p class="lk-p lk-priv">🔒 인증키와 프록시 주소는 <b>이 브라우저</b>(로그인했다면 <b>내 계정</b>)에만 저장됩니다. 다른 방문자에게는 보이지 않고, 각자 자기 것을 넣어 씁니다.</p>';
  }

  (function wait(n){
    if(mount()) return;
    if(n > 60) return;
    setTimeout(function(){ wait(n + 1); }, 200);
  })(0);

  /* ── 화면 없이 찾기 · 저장 (2026-11) ──
     글을 읽다가 낱말을 골라 그 자리에서 뜻을 볼 때(nn-capture.js) 쓴다. LOOK UP 칸의 결과는 건드리지 않는다. */
  function lookupOnly(q){
    q = String(q || '').replace(/\s+/g, ' ').trim();
    if(!q) return Promise.resolve({ q:q, list:[], notes:{} });
    /* 2026-12-10: LOOK UP 과 같은 정확도 규칙(일치 먼저 · 엉뚱한 문서 버림) */
    return gather(q, {max: 3, near: 2}).then(function(g){
      return { q: q, list: g.list, related: g.related, near: g.near, suggest: g.suggest, notes: g.notes };
    });
  }
  function addTerm(title, def, groupId){
    var k = KN(); title = clean(title); def = clean(def);
    if(!k || !title) return null;
    if(!k.data.lexicon) k.data.lexicon = [];
    /* 이미 있는 말이면 새로 만들지 않고 그 카드를 알려 준다(2026-12-08) — 부른 쪽은 dup 을 보고 안내한다 */
    var ex = dupOf(title);
    if(ex) return { id: ex.id, title: ex.title, groupId: ex.groupId, dup: true };
    var note = {
      id: 'note_' + Date.now() + Math.floor(Math.random() * 900 + 100),
      title: title, content: def,
      date: (typeof k._nowStr === 'function') ? k._nowStr() : '',
      groupId: groupId || null, icon: '📇'
    };
    k.data.lexicon.unshift(note);
    try{ k.save(); if(document.getElementById('lexicon-sidebar-list')) k.renderSidebar('lexicon'); }catch(e){}
    return note;
  }
  /* 설정 창에서 표준국어대사전 키를 바꿨을 때 — 용어 탭의 안내 칸을 다시 그린다 */
  function refreshKey(){ try { paintCall(); paintSet(); } catch(e) {} }
  window.__nnLookup = { search: search, lookup: lookupOnly, add: addTerm, exists: exists, dup: dupOf, same: sameT, norm: normT, groupName: groupName, groups: groups, defaultGroup: defaultGroup, refreshKey: refreshKey,
                        /* 2026-12-10 — 정확도 · 외래어 (시험 · 다른 모듈용) */
                        rel: relScore, tier: tierOf, loanMatch: loanMatch, skKo: skKo, skEn: skEn, results: function(){ return results; } };
})();

/* ── 스타일 — 파일이 직접 주입 (nn-style.css 순서 불변) ── */
(function(){
  'use strict';
  if(document.getElementById('nnLookupCss')) return;
  var CSS = [
  '.lk-panel{margin:44px 0 6px;padding:18px 20px 18px;border-radius:16px;font-family:\'Pretendard\',sans-serif;',
  '  background:linear-gradient(180deg,rgba(26,27,31,.88),rgba(12,12,15,.9));',
  '  border:1px solid rgba(174,177,180,.34);',
  '  box-shadow:inset 0 1px 0 rgba(255,255,255,.07),0 18px 40px -26px rgba(0,0,0,.9)}',
  '.lk-top{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;margin-bottom:12px}',
  '.lk-eyebrow{font-family:\'Bebas Neue\',sans-serif;font-size:15px;letter-spacing:.26em;color:#e2e5e8;',
  '  text-shadow:0 0 12px rgba(174,177,180,.6)}',
  '.lk-sub{font-size:12px;color:rgba(255,255,255,.55)}',
  '.lk-form{display:flex;align-items:center;gap:10px;padding:5px 6px 5px 14px;border-radius:12px;',
  '  background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.16);transition:.15s}',
  '.lk-form:focus-within{border-color:rgba(226,229,232,.75);box-shadow:0 0 0 3px rgba(174,177,180,.16)}',
  '.lk-ico{color:rgba(255,255,255,.55);flex-shrink:0}',
  '.lk-q{flex:1;min-width:0;background:transparent;border:none;outline:none;color:#fff;',
  '  font-family:inherit;font-size:15px;padding:9px 0}',
  '.lk-q::placeholder{color:rgba(255,255,255,.34)}',
  '.lk-go{cursor:pointer;font-family:inherit;font-size:13px;font-weight:700;padding:9px 18px;border-radius:9px;',
  '  border:1px solid rgba(226,229,232,.6);background:rgba(226,229,232,.14);color:#f2f3f5;transition:.15s}',
  '.lk-go:hover{background:rgba(226,229,232,.28);color:#fff}',
  '.lk-recent{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:10px;min-height:0}',
  '.lk-recent span{font-size:11px;color:rgba(255,255,255,.38);margin-right:2px}',
  '.lk-r{cursor:pointer;font-family:inherit;font-size:11.5px;padding:4px 10px;border-radius:999px;',
  '  border:1px solid rgba(255,255,255,.14);background:transparent;color:rgba(255,255,255,.66);transition:.15s}',
  '.lk-r:hover{border-color:rgba(226,229,232,.6);color:#fff}',
  '.lk-rclr{margin-left:auto;display:inline-flex;align-items:center;gap:5px;cursor:pointer;font-family:inherit;font-size:11px;font-weight:600;padding:4px 10px 4px 8px;border-radius:999px;',
  '  border:1px solid transparent;background:transparent;color:rgba(255,255,255,.42);transition:color .15s,border-color .15s,background-color .15s}',
  '.lk-rclr svg{width:11px;height:11px;flex:none}',
  '.lk-rclr:hover{color:#ffb4a8;border-color:rgba(255,120,110,.45);background:rgba(255,91,91,.08)}',
  '.lk-rclr:focus-visible{outline:2px solid rgba(226,229,232,.6);outline-offset:2px}',
  '.lk-out{margin-top:4px}',
  '.lk-msg{margin-top:12px;font-size:13px;color:rgba(255,255,255,.7);line-height:1.6}',
  '.lk-hint{margin-top:10px;font-size:11.5px;line-height:1.6;color:rgba(255,255,255,.5)}',
  '.lk-hint b{color:rgba(255,255,255,.8)}',

  '.lk-card{margin-top:12px;padding:13px 14px 12px;border-radius:12px;',
  '  background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.1);border-left:3px solid #aeb1b4}',
  '.lk-card.lk-ecos{border-left-color:#7fd58c}',
  '.lk-card.lk-en{border-left-color:#7fbef5}',
  '.lk-ch{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
  '.lk-badge{font-size:10.5px;font-weight:800;letter-spacing:.04em;padding:3px 8px;border-radius:6px;',
  '  background:rgba(174,177,180,.18);color:#e2e5e8}',
  '.lk-ecos .lk-badge{background:rgba(127,213,140,.16);color:#9fe3aa}',
  '.lk-en .lk-badge{background:rgba(127,190,245,.16);color:#a9d4f8}',
  '.lk-dup{font-size:10.5px;font-weight:700;color:#ffcf8a}',
  /* 겹칠 때 고르기 (2026-12-08) */
  '.lk-dupask{margin-top:10px;padding:10px 12px;border-radius:10px;background:rgba(245,199,92,.09);border:1px solid rgba(245,199,92,.42)}',
  '.lk-dq{font-size:12.5px;line-height:1.55;color:rgba(255,246,228,.86)}',
  '.lk-dq b{color:#f7d98a}',
  '.lk-dq span{display:block;font-size:11.5px;color:rgba(255,246,228,.55);margin-top:2px}',
  '.lk-da{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}',
  '.lk-da button{cursor:pointer;font:700 11.5px/1 \'Pretendard\',sans-serif;padding:7px 11px;border-radius:999px;border:1px solid rgba(245,199,92,.55);background:rgba(245,199,92,.12);color:#f7d98a}',
  '.lk-da button:hover{background:rgba(245,199,92,.26);color:#fff}',
  '.lk-da button[data-dup="new"],.lk-da button[data-dup="see"]{background:transparent;border-color:rgba(255,255,255,.2);color:rgba(255,246,228,.78)}',
  '.lk-src{margin-left:auto;font-size:11px;color:rgba(255,255,255,.5);text-decoration:none}',
  '.lk-src:hover{color:#fff}',
  '.lk-title{display:block;width:100%;box-sizing:border-box;margin-top:8px;background:transparent;border:none;',
  '  border-bottom:1px dashed rgba(255,255,255,.16);outline:none;color:#fff;font-family:inherit;',
  '  font-size:18px;font-weight:700;letter-spacing:-.01em;padding:3px 0 5px}',
  '.lk-title:focus{border-bottom-color:rgba(226,229,232,.7)}',
  '.lk-def{display:block;width:100%;box-sizing:border-box;margin-top:8px;resize:vertical;',
  '  background:rgba(0,0,0,.22);border:1px solid rgba(255,255,255,.1);border-radius:8px;outline:none;',
  '  color:rgba(255,255,255,.9);font-family:inherit;font-size:13.5px;line-height:1.65;padding:9px 11px}',
  '.lk-def:focus{border-color:rgba(226,229,232,.55)}',
  '.lk-cf{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:9px}',
  '.lk-more{cursor:pointer;font-family:inherit;font-size:11.5px;color:rgba(255,255,255,.6);',
  '  background:none;border:none;text-decoration:underline;padding:0}',
  '.lk-more:hover{color:#fff}',
  '.lk-gs{margin-left:auto;display:flex;gap:5px;flex-wrap:wrap}',
  '.lk-g{cursor:pointer;font-family:inherit;font-size:11.5px;font-weight:600;padding:5px 10px;border-radius:999px;',
  '  border:1px solid rgba(255,255,255,.16);background:transparent;color:rgba(255,255,255,.6);transition:.15s}',
  '.lk-g:hover{color:#fff;border-color:rgba(255,255,255,.4)}',
  '.lk-g.on{color:#101114;background:#e2e5e8;border-color:#e2e5e8}',
  '.lk-save{cursor:pointer;font-family:inherit;font-size:12.5px;font-weight:800;padding:7px 15px;border-radius:9px;',
  '  border:1px solid #e2e5e8;background:#e2e5e8;color:#101114;transition:.15s;white-space:nowrap}',
  '.lk-save:hover{background:#fff;box-shadow:0 0 18px -4px #e2e5e8}',
  '.lk-save.done{background:transparent;color:#9fe3aa;border-color:rgba(127,213,140,.6);cursor:default;box-shadow:none}',
  '.lk-save.again{background:rgba(245,199,92,.16);color:#f7d98a;border-color:rgba(245,199,92,.6)}',
  '.lk-save.again:hover{background:rgba(245,199,92,.3);color:#fff;box-shadow:none}',
  /* 담을 내용 고르기 (2026-11-26) — 조각마다 누르면 넣고 빠진다. 출처 색을 따라간다 */
  '.lk-card{--lk-ac:#aeb1b4;--lk-ac-bg:rgba(174,177,180,.10);--lk-ac-bd:rgba(174,177,180,.42)}',
  '.lk-card.lk-std{--lk-ac:#f5c75c;--lk-ac-bg:rgba(245,199,92,.09);--lk-ac-bd:rgba(245,199,92,.42)}',
  '.lk-card.lk-odict{--lk-ac:#6fd3c6;--lk-ac-bg:rgba(111,211,198,.09);--lk-ac-bd:rgba(111,211,198,.42)}',
  '.lk-card.lk-en{--lk-ac:#7fbef5;--lk-ac-bg:rgba(127,190,245,.10);--lk-ac-bd:rgba(127,190,245,.45)}',
  '.lk-card.lk-ecos{--lk-ac:#7fd58c;--lk-ac-bg:rgba(127,213,140,.09);--lk-ac-bd:rgba(127,213,140,.42)}',
  '.lk-pick{margin-top:11px}',
  '.lk-pk-h{display:flex;align-items:baseline;gap:6px 10px;flex-wrap:wrap;margin-bottom:7px}',
  '.lk-pk-l{font-size:12px;font-weight:800;color:rgba(255,255,255,.86)}',
  '.lk-pk-l i{font-style:normal;font-weight:500;font-size:11px;color:rgba(255,255,255,.42);margin-left:7px}',
  '.lk-pk-n{font-size:11px;color:rgba(255,255,255,.45)}',
  '.lk-pk-n b{color:var(--lk-ac);font-weight:800}',
  '.lk-pk-as{margin-left:auto;display:flex;gap:4px}',
  '.lk-pk-a{cursor:pointer;font-family:inherit;font-size:11px;font-weight:700;padding:3px 10px;border-radius:999px;',
  '  border:1px solid rgba(255,255,255,.14);background:transparent;color:rgba(255,255,255,.6);transition:.15s}',
  '.lk-pk-a:hover{color:#fff;border-color:rgba(255,255,255,.4)}',
  '.lk-pcs{display:flex;flex-direction:column;gap:5px}',
  '.lk-pcs + .lk-pcs{margin-top:8px}',
  '.lk-pcs-ko{flex-direction:row;flex-wrap:wrap;align-items:center;gap:6px}',
  '.lk-pk-sec{font-size:11px;font-weight:700;color:rgba(255,255,255,.45);margin-right:2px}',
  '.lk-pc{display:flex;align-items:flex-start;gap:9px;width:100%;box-sizing:border-box;text-align:left;cursor:pointer;',
  '  font-family:inherit;font-size:13px;line-height:1.62;padding:8px 12px 8px 10px;border-radius:9px;',
  '  border:1px solid rgba(255,255,255,.09);background:rgba(255,255,255,.02);color:rgba(255,255,255,.46);',
  '  transition:background .15s,border-color .15s,color .15s}',
  '.lk-pc:hover{border-color:rgba(255,255,255,.26);color:rgba(255,255,255,.74)}',
  '.lk-pc:focus-visible{outline:2px solid var(--lk-ac);outline-offset:2px}',
  '.lk-pc.on{background:var(--lk-ac-bg);border-color:var(--lk-ac-bd);color:rgba(255,255,255,.94)}',
  '.lk-pc.sub{margin-left:28px;width:calc(100% - 28px)}',
  '.lk-pc-i{flex:0 0 auto;width:18px;height:18px;margin-top:2px;border-radius:50%;box-sizing:border-box;',
  '  border:1.5px solid rgba(255,255,255,.28);display:flex;align-items:center;justify-content:center;',
  '  font-size:11px;font-weight:900;line-height:1;transition:.15s}',
  '.lk-pc-i::before{content:"+";color:rgba(255,255,255,.55)}',
  '.lk-pc.on .lk-pc-i{background:var(--lk-ac);border-color:var(--lk-ac)}',
  '.lk-pc.on .lk-pc-i::before{content:"✓";color:#101114}',
  '.lk-pc-t{flex:1;min-width:0;overflow-wrap:anywhere}',
  '.lk-pc-n{font-weight:800;color:var(--lk-ac);margin-right:6px}',
  '.lk-pc-tag{font-style:normal;font-size:10.5px;font-weight:700;padding:1px 6px;border-radius:5px;margin-right:7px;',
  '  vertical-align:1px;background:rgba(255,255,255,.08);color:rgba(255,255,255,.66)}',
  '.lk-pc.chip{width:auto;align-items:center;padding:5px 13px 5px 7px;border-radius:999px;font-size:14px;font-weight:700}',
  '.lk-pc.chip .lk-pc-i{margin-top:0}',
  '.lk-dl{display:flex;align-items:baseline;gap:7px;flex-wrap:wrap;margin-top:12px}',
  '.lk-dl span{font-size:12px;font-weight:800;color:rgba(255,255,255,.86)}',
  '.lk-dl i{font-style:normal;font-size:11px;color:rgba(255,255,255,.42)}',
  '.lk-dl + .lk-def{margin-top:6px}',
  '.lk-undo{margin-left:auto;cursor:pointer;font-family:inherit;font-size:11.5px;font-weight:700;background:none;border:none;',
  '  padding:0;color:#f7d98a;text-decoration:underline}',
  '.lk-undo:hover{color:#fff}',
  '.lk-undo[hidden]{display:none}',
  '.lk-links{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:14px;padding-top:12px;',
  '  border-top:1px solid rgba(255,255,255,.08)}',
  '.lk-links span{font-size:11px;color:rgba(255,255,255,.4)}',
  '.lk-links a{font-size:12px;font-weight:600;color:rgba(255,255,255,.75);text-decoration:none;',
  '  padding:5px 11px;border-radius:999px;border:1px solid rgba(255,255,255,.16);transition:.15s}',
  '.lk-links a:hover{color:#fff;border-color:rgba(226,229,232,.6)}',
  /* 지우기 × · 접기 */
  '.lk-x{flex-shrink:0;width:26px;height:26px;border-radius:50%;cursor:pointer;line-height:1;font-size:12px;',
  '  border:none;background:rgba(255,255,255,.14);color:rgba(255,255,255,.8);transition:.15s}',
  '.lk-x:hover{background:rgba(255,255,255,.3);color:#fff}',
  '.lk-x[hidden]{display:none}',
  '.lk-fold{margin-left:auto;cursor:pointer;font-family:inherit;font-size:11.5px;font-weight:700;padding:5px 12px;',
  '  border-radius:999px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);',
  '  color:rgba(255,255,255,.75);transition:.15s;white-space:nowrap}',
  '.lk-fold:hover{color:#fff;border-color:rgba(226,229,232,.65)}',
  '.lk-panel.lk-folded .lk-call,.lk-panel.lk-folded .lk-recent,.lk-panel.lk-folded .lk-out,',
  '.lk-panel.lk-folded .lk-set{display:none!important}',
  /* 영어 사전 — 한글 뜻이 크게 */
  '.lk-en .lk-def{font-size:16px;font-weight:600;color:#fff}',
  /* 눈에 보이는 인증키 칸 */
  '.lk-call{margin-top:12px;padding:13px 15px 12px;border-radius:12px;',
  '  background:rgba(245,199,92,.09);border:1px solid rgba(245,199,92,.45)}',
  '.lk-call-t{font-size:13.5px;font-weight:800;color:#fff}',
  '.lk-call-t i{font-style:normal;font-size:11px;font-weight:700;color:#f7d98a;margin-left:8px}',
  '.lk-call-d{margin-top:5px;font-size:12.5px;line-height:1.7;color:rgba(255,255,255,.78)}',
  '.lk-call-d b{color:#fff}',
  '.lk-howto{margin-top:8px;cursor:pointer;font-family:inherit;font-size:12px;font-weight:600;',
  '  background:none;border:none;padding:0;color:#f7d98a;text-decoration:underline}',
  '.lk-howto:hover{color:#fff}',
  '.lk-why{margin:0 0 6px;font-size:12.5px;line-height:1.7;color:rgba(255,255,255,.74)}',
  '.lk-why b{color:#f7d98a}',
  '.lk-card.lk-std{border-left-color:#f5c75c}',
  '.lk-std .lk-badge{background:rgba(245,199,92,.16);color:#f7d98a}',
  '.lk-card.lk-odict{border-left-color:#6fd3c6}',
  '.lk-odict .lk-badge{background:rgba(111,211,198,.16);color:#9fe6dc}',
  /* 설정 · 안내 */
  '.lk-set{margin-top:14px;border-top:1px solid rgba(255,255,255,.08);padding-top:10px}',
  '.lk-set summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:10px;',
  '  font-size:12.5px;font-weight:700;color:rgba(255,255,255,.78);padding:4px 0}',
  '.lk-set summary::-webkit-details-marker{display:none}',
  '.lk-set summary::after{content:"펼치기 ▾";margin-left:auto;font-size:11px;font-weight:600;color:rgba(255,255,255,.4)}',
  '.lk-set[open] summary::after{content:"접기 ▴"}',
  '.lk-set summary i{font-style:normal;font-size:11px;font-weight:500;color:rgba(255,255,255,.4)}',
  '.lk-set summary:hover{color:#fff}',
  '.lk-set-body{padding:8px 0 2px}',
  '.lk-p{font-size:12.5px;line-height:1.75;color:rgba(255,255,255,.72);margin:6px 0 12px}',
  '.lk-p b{color:#fff}',
  '.lk-rows{border:1px solid rgba(255,255,255,.1);border-radius:10px;overflow:hidden}',
  '.lk-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:9px 12px;font-size:12.5px;',
  '  border-top:1px solid rgba(255,255,255,.07)}',
  '.lk-row:first-child{border-top:none}',
  '.lk-row > b{color:#fff;min-width:118px}',
  '.lk-row > span:nth-child(2){color:rgba(255,255,255,.5);flex:1;min-width:150px}',
  '.lk-st{font-size:11.5px;font-weight:700;white-space:nowrap}',
  '.lk-st.ok{color:#8fe09b}',
  '.lk-st.no{color:#ffbe7a}',
  '.lk-guide{margin-top:12px;padding:12px 14px;border-radius:10px;background:rgba(255,255,255,.035);',
  '  border:1px solid rgba(255,255,255,.08)}',
  '.lk-gt{font-size:12.5px;font-weight:800;color:#fff;margin-bottom:6px}',
  '.lk-gt i{font-style:normal;font-weight:600;font-size:11px;color:#f7d98a;margin-left:6px}',
  '.lk-guide ol,.lk-guide ul{margin:0;padding-left:19px}',
  '.lk-guide li{font-size:12.5px;line-height:1.8;color:rgba(255,255,255,.74)}',
  '.lk-guide li b{color:#fff}',
  '.lk-guide a{color:#a9d4f8;text-decoration:none;border-bottom:1px solid rgba(169,212,248,.4)}',
  '.lk-guide a:hover{color:#fff}',
  '.lk-keyform{display:flex;gap:8px;margin-top:10px}',
  '.lk-key{flex:1;min-width:0;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.16);border-radius:8px;',
  '  outline:none;color:#fff;font-family:inherit;font-size:13px;padding:9px 11px;letter-spacing:.04em}',
  '.lk-key:focus{border-color:rgba(245,199,92,.7)}',
  '.lk-keysave{cursor:pointer;font-family:inherit;font-size:12.5px;font-weight:800;padding:9px 18px;border-radius:8px;',
  '  border:1px solid rgba(245,199,92,.7);background:rgba(245,199,92,.18);color:#f7d98a}',
  '.lk-keysave:hover{background:rgba(245,199,92,.34);color:#fff}',
  '.lk-priv{margin:12px 0 2px;color:rgba(255,255,255,.55)}',
  /* 방금 저장한 카드를 잠깐 밝혀 준다 */
  '.lex-card.lk-flash{box-shadow:0 0 0 2px #7fd58c,0 0 22px -4px #7fd58c!important;transition:box-shadow .3s}',
  /* ── 2026-12-10 v10 정확도 · 발음 ── */
  '.lk-tier{font-size:10.5px;font-weight:700;padding:3px 8px;border-radius:6px;background:rgba(255,255,255,.07);color:rgba(255,255,255,.62);border:1px dashed rgba(255,255,255,.2)}',
  '.lk-loan{margin-top:7px;font-size:12px;line-height:1.5;color:rgba(169,212,248,.82)}',
  '.lk-loan b{color:#d6ebfd;font-weight:800;letter-spacing:.01em}',
  '.lk-nearmsg{padding:9px 12px;border-radius:10px;background:rgba(255,255,255,.04);border:1px dashed rgba(255,255,255,.18);color:rgba(255,255,255,.74)}',
  '.lk-nearmsg b{color:#fff}',
  '.lk-busy{animation:lkBusy 1.2s ease-in-out infinite}',
  '@keyframes lkBusy{0%,100%{opacity:.55}50%{opacity:1}}',
  '.lk-dym{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:12px;font-size:12.5px;color:rgba(255,255,255,.7)}',
  '.lk-dym .lk-dymb{border-color:rgba(245,199,92,.6);color:#f7d98a;font-weight:700}',
  '.lk-dym .lk-dymb:hover{background:rgba(245,199,92,.16);color:#fff}',
  '.lk-rel{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:12px}',
  '.lk-rel > span{font-size:11px;color:rgba(255,255,255,.42);margin-right:2px}',
  '.lk-rel .lk-relb{max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  /* 발음 단추 — 영어 카드의 파랑을 따라간다 */
  '.lk-say{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:8px}',
  '.lk-sb{display:inline-flex;align-items:center;gap:5px;height:28px;box-sizing:border-box;padding:0 11px 0 8px;border-radius:999px;cursor:pointer;',
  '  font:700 11.5px/1 \'Pretendard\',sans-serif;color:#cfe6fb;background:rgba(127,190,245,.08);border:1px solid rgba(127,190,245,.42);',
  '  transition:background-color .15s,border-color .15s,color .15s,box-shadow .2s,transform .12s}',
  '.lk-sb svg{width:14px;height:14px;flex:none;display:block}',
  '.lk-sb:hover{background:rgba(127,190,245,.18);border-color:rgba(169,212,248,.8);color:#fff;box-shadow:0 0 14px -4px rgba(127,190,245,.8)}',
  '.lk-sb:active{transform:scale(.96)}',
  '.lk-sb:focus-visible{outline:2px solid #a9d4f8;outline-offset:2px}',
  '.lk-sb.on{background:rgba(127,190,245,.2);border-color:#a9d4f8;color:#fff}',
  '.lk-sb.say-on{background:rgba(127,190,245,.28);border-color:#cfe6fb;color:#fff;animation:lkSay 1s ease-out infinite}',
  '@keyframes lkSay{0%{box-shadow:0 0 0 0 rgba(127,190,245,.55)}100%{box-shadow:0 0 0 10px rgba(127,190,245,0)}}',
  '.lk-ipa{font:500 13.5px/1.2 \'Segoe UI\',\'Noto Sans\',\'Lucida Grande\',\'DejaVu Sans\',\'Arial Unicode MS\',sans-serif;color:rgba(255,255,255,.82);letter-spacing:.01em;padding:0 2px}',
  '.lk-say-n{font-size:10.5px;color:rgba(255,255,255,.38);margin-left:2px}',
  '.lk-say1 .lk-sb{color:rgba(255,255,255,.78);background:rgba(255,255,255,.05);border-color:rgba(255,255,255,.2)}',
  '.lk-say1 .lk-sb:hover{color:#fff;background:rgba(255,255,255,.12);border-color:rgba(255,255,255,.4);box-shadow:none}',
  '.lk-say1 .lk-sb.say-on{animation:lkSay1 1s ease-out infinite}',
  '@keyframes lkSay1{0%{box-shadow:0 0 0 0 rgba(255,255,255,.35)}100%{box-shadow:0 0 0 9px rgba(255,255,255,0)}}',
  '.lk-loanc{border-left-color:#7fbef5}',
  /* 설정 칸의 발음 고르기 */
  '.lk-opts{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:4px}',
  '.lk-ol{font-size:11.5px;font-weight:700;color:rgba(255,255,255,.5);margin:0 2px 0 6px}',
  '.lk-ol:first-child{margin-left:0}',
  '.lk-acc,.lk-auto{cursor:pointer;font:700 11.5px/1 \'Pretendard\',sans-serif;padding:7px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.18);background:transparent;color:rgba(255,255,255,.7);transition:.15s}',
  '.lk-acc:hover,.lk-auto:hover{color:#fff;border-color:rgba(255,255,255,.4)}',
  '.lk-acc.on{color:#101114;background:#cfe6fb;border-color:#cfe6fb}',
  '.lk-auto.on{color:#14120f;background:#f7d98a;border-color:#f7d98a}',
  '@media (prefers-reduced-motion:reduce){.lk-busy,.lk-sb.say-on,.lk-say1 .lk-sb.say-on{animation:none}}',
  '@media (max-width:760px){',
  '  .lk-panel{padding:14px 13px}',
  '  .lk-gs{margin-left:0;width:100%}',
  '  .lk-save{width:100%}',
  '  .lk-pc.sub{margin-left:16px;width:calc(100% - 16px)}',
  '  .lk-pc{font-size:13.5px}',
  '}'
  ].join('');
  var s = document.createElement('style');
  s.id = 'nnLookupCss'; s.textContent = CSS;
  document.head.appendChild(s);
})();
