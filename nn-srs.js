/* ══════════════════════════════════════════════════════════════════
   NEWNORMAL — 용어 복습과 단어 보드 (nn-srs.js)   2026-11 신설

   ① 잊을 때쯤 다시 나오는 복습 (개선제안 R-1)
      예전 VOCAB QUIZ 는 단어를 무작위로 한 장 뽑아 뜻을 가렸다 보여 주는 것까지였다.
      이제 답을 본 뒤 [다시 · 어려움 · 알맞음 · 쉬움] 을 누르면 그 단어의 다음 복습일이 정해진다.
      퀴즈는 '오늘 볼 차례인 단어'만 낸다. 다 보면 "오늘 복습 끝"과 내일 볼 개수가 나온다.

      저장: 용어 노트 안의 note.srs — 노트 안에 있으므로 클라우드 동기화 · 백업에 그대로 따라간다.
            원본 코드는 이 칸을 무시한다(지우지 않는다).
      계산: 2026-11-23 부터 FSRS-5 (아래 '간격 계산' 설명). 그 전에는 SM-2 를 줄인 계산이었고,
            그 형식(ease · ivl)으로 저장된 카드는 다음에 볼 때 FSRS 기억 상태로 옮겨진다.
            '다시'는 오늘 이 자리에서 한 번 더(같은 날 다시 보는 FSRS-5 단기 공식), 그 밖에는 하루 이상.
      복습 기록: 누를 때마다 nn_srs_log_v1 에 한 줄씩 — 설정 › 데이터에서 CSV(FSRS 최적화기 형식)로 받는다.
      카드의 ○ ✓ ✕ 표시와도 이어진다: 간격이 21일을 넘으면 ✓(외웠어요), '다시'를 누르면 ✕(헷갈려요).
      새 단어는 하루 15개까지만 섞는다(복습이 쌓이지 않게). 범위 칩으로 그룹(경제 · 일반 · 영어 …)을 고를 수 있다.
      window.__nnSrs.dueCount() 를 홈의 '돌아볼 것'(nn-review.js)과 빠른 실행 줄이 쓴다.

   ③ VOCAB QUIZ 와 LOOK UP 이 겹치지 않게 (2026-11-23)
      퀴즈는 제목 오른쪽에 떠 있다(nn-style.css 의 position:absolute). 정답을 펼치거나 범위 칩이 두 줄이 되면
      키가 커져서 아래 LOOK UP 칸을 덮었다. 퀴즈의 아래 끝을 재서 LOOK UP 을 그만큼 내린다(넓은 화면에서만 —
      휴대폰에서는 퀴즈가 원래 본문 흐름 안에 있다). 퀴즈 키가 바뀔 때마다(ResizeObserver) 다시 잰다.

   ② 단어 보드 (개선제안 V-4)
      · 세 칸이 내용 길이에 맞게 (예전에는 가장 긴 칸에 맞춰 흰 면이 길게 늘어났다)
      · 내 단어 찾기(정렬 줄 오른쪽 · 단축키 /) — 단어 · 뜻 · 초성. 맞는 카드만 남긴다 (2026-11-30)
        LOOK UP 칸은 이제 거르지 않고 '이미 내 사전에 있어요'만 알려 준다 — 이미 저장한 말을 또 찾지 않게
      · 정렬(기본 · 최근 · 가나다 · 복습 차례) · 보기(카드 · 목록) — 이 기기에 기억 (nn_lex_view_v1)
        정렬은 화면에서만 바꾼다. 저장된 순서(끌어서 옮긴 순서)는 그대로다.
      · 2026-12-01 v7 — 내 단어 찾기 칸을 정렬 줄에서 꺼내 LOOK UP 과 단어 목록 사이 가운데의 긴 칸(#lxFindRow)으로.
        칸마다 제목 오른쪽 '펼쳐보기' — 그 칸이 세 칸 자리 전체로 커지고, '돌아가기'(또는 Esc)로 세 칸 (아래 ④)
      · 2026-12-02 v9 — 찾기 칸을 구글 · 네이버 검색창처럼 한 장의 또렷한 알약으로(불투명 · 52px · 16px 글자),
        LOOK UP 과는 64px 떼고 정렬 줄에는 18px 로 붙여 '내 단어 목록의 머리'로.

   ⑤ 몇 십 개를 잇달아 해도 편한 퀴즈 (2026-12-02 v9)
      · 높이 고정 — 묻는 때 · 정답 · 연습 · 끝 · 빈 상태가 모두 같은 높이. 퀴즈도, 그 아래 LOOK UP 도 움직이지 않는다.
        긴 뜻은 고정된 정답 칸 안에서 굴리고(더 있으면 아래가 흐려짐), 긴 단어는 글자만 줄인다.
      · 누르는 자리 하나 — [정답 보기]가 네 평가 단추가 나올 그 줄을 꽉 채운다. 마우스를 '알맞음'에 둔 채 이어 가면 된다.
      · 두 번 누름 막기(바뀐 지 0.3초 · 더블클릭의 두 번째) · 자판 Space → Space/Enter = 알맞음 · 1~4 · Z 되돌리기
      · 되돌리기(이 창 최근 20개) · 머리에 '오늘 n개' · 새 단어 한도(15)에 막히면 [새 단어 10개 더](그날만 · 기록됨)

   ⑥ 크게 보기 · 오늘 헷갈린 단어 (2026-12-02 v10 — 회장님이 고른 제안 두 가지)
      · 머리 오른쪽 [⤢](자판 F) — 화면 가운데 큰 카드(단어 34px · 뜻 16px · 뒤는 어둡게 흐림). 상태 · 단추 · 자판 · 고정 높이는
        같고, ✕ · Esc · 바깥 누름 · 다른 탭으로 넘어가면 닫힌다. 본문의 작은 퀴즈도 함께 그려 두어 닫으면 같은 자리에서 이어진다.
        그리기는 '고르기(prep) 한 번 → 두 칸에 그리기(render)'로 나눴다(두 번 고르면 단어가 달라지거나 떠오름이 한쪽에만 걸린다).
      · '오늘 복습 끝'에 오늘 [다시] · [어려움]을 누른 단어(복습 기록 · 최근 것 먼저 · 빨간 점 = 다시, 황금 점 = 어려움).
        누르면 그 카드로, [헷갈린 n개 한 번 더]는 그 단어들만 차례로 연습(기록 안 함 · 머리에 '헷갈린 단어 2/5').

   ⑦ 겹치는 단어 알림 (2026-12-08 v12 · §0-AT)
      · 카드의 단어 칸에 적은 말이 이미 내 사전에 있으면 카드 안에 한 줄 — [그 카드 보기] [이 카드 지우기] [그대로 두기].
        같은 말로 보는 기준은 LOOK UP 과 하나(__nnLookup.dup — 띄어쓰기 · 대소문자 · 가운뎃점 · 괄호 앞 부분).

   ⑧ 더 고급스러운 퀴즈 · 영어 발음 (2026-12-10 v13 · §0-AU)
      회장님: "vocab quiz 섹션을 더 고급스럽게 — 금빛 네온 효과나 버튼들에 효과, 섹션의 질감을 약간 더 모던하게"
      · 판: 짙은 유리(뒤 흐림) + 위에서 번지는 금빛 빛 + 고운 입자(질감) + 금빛 테두리를 따라 천천히 도는 빛(10초 · 움직임 줄이기면 멈춤)
      · 머리: 카드 아이콘 + 금빛 그라데이션 글자 · 은은히 숨 쉬는 네온 / 머리 아래 금빛 실선 = 오늘 진행(한 만큼 · 남은 만큼)
      · 범위 칩: 고른 칩은 금빛 · 올리면 금빛 번짐 / 단어: 금빛 빛무리 · 새 단어는 흐림이 걷히며 떠오름
      · 뜻 칸: 가려진 동안 금빛 빛이 한 번씩 지나감(누르면 정답) · 펼치면 왼쪽 금빛 줄 + 옅은 금빛 판
      · 단추: [정답 보기]는 금빛 유리 — 올리면 네온 + 빛이 스쳐 지나감 / 네 평가는 각자 색(다시 빨강 · 어려움 주황 · 알맞음 금 · 쉬움 초록)의
        위쪽 빛 줄 + 올리면 그 색으로 번짐 · 누르면 살짝 눌림 / 자판 안내는 작은 금빛 키캡
      · 칸의 크기 · 자리(무대 262 · 휴대폰 238 · 크게 보기 440 · 단어 48 · 단추 줄 48)는 그대로 — 마우스를 한 자리에 둔 채 이어 가는 흐름 유지
      · 🔊 영어 단어면 단어 오른쪽에 발음 단추(자판 P · 곧바로 한 번 더 = 천천히) · 머리 줄에 발음기호(사전에서 받아 기억) ·
        LOOK UP 설정에서 '저절로 읽기'를 켜 두면 새 카드가 나올 때 읽어 준다 (nn-say.js)

   ⑨ 듣고 맞히기 (2026-12-14 v14 · §0-AV — 회장님이 고른 제안)
      · 머리의 [🎧](크게 단추 왼쪽)를 켜면 영어 단어는 글자 대신 **소리로** 묻는다 — 카드가 나오면 한 번 읽어 주고,
        단어 자리에는 [🔊 다시 듣기 P] 단추만(곧바로 한 번 더 = 천천히). 발음기호도 숨긴다(답을 알려 주니까).
      · 정답 보기(Space · 뜻 칸 누르기)를 하면 단어 · 발음기호 · 뜻이 평소처럼 나오고, 평가도 그대로.
      · 한글 단어는 평소처럼 글자로 묻는다. 켬/끔은 이 기기에 기억(nn_srs_ear_v1). 같은 카드를 다시 그려도 두 번 읽지 않는다.

   ⑩ 받아쓰기 (2026-12-14 v15 · §0-AW — 회장님이 고른 제안)
      · 🎧 로 소리를 들은 뒤 뜻 칸의 입력 칸에 단어를 쳐 보고 Enter → 맞으면 단어가 초록 · '✓ 받아쓰기', 틀리면 정답에서 놓친 글자는
        빨간 물결 밑줄 · 머리 줄에 '✗ 쓴 것'(틀린 글자 빨강 취소선). 그다음 뜻 · 평가는 평소대로(기록은 그대로 — 평가는 내가 고른다).
      · 비우고 Enter(또는 Space) = 그냥 정답 보기 · ↑ = 다시 듣기 · Esc = 입력 칸에서 나가기(그러면 P · F · Z 자판).
      · 한글 자판인 채로 쳐도(ㅣㄷㅍㄷㄱㅁㅎㄷ · 갸나) 영문 자판 글자로 바꿔 맞춰 본다(두벌식) — '⌨ 한글 자판 → 영문'.
      · 넓은 화면에서는 카드가 나오면 입력 칸에 바로 커서(다른 칸에서 쓰는 중이거나 퀴즈가 화면 밖이면 그대로) · 휴대폰은 누를 때만.
      · 정답을 연 뒤 0.4초 안의 Space · Enter 는 넘긴다(Enter 를 두 번 눌러 바로 평가되지 않게).

   ⑪ 받아쓰기 '틀린 철자 모아 보기' (2026-12-14 v16 · §0-AX — 회장님이 고른 제안)
      · 받아쓰기를 할 때마다 이 기기에 짧게 남긴다(📱 nn_srs_dx_v1 · 최근 400번 — [카드 id, 시각, 맞음 1/0, 쓴 것, 정답]).
      · '오늘 복습 끝' 화면에 **이번 주(7일) 받아쓰기에서 틀린 단어** — 칩마다 정답에서 놓친 글자에 빨간 물결 밑줄(올리면 쓴 것 · 몇 번 · 버릇),
        아직 못 고친 단어가 먼저 · 나중에 맞힌 단어는 옅게(✓). 머리에 자주 틀리는 자리 — 모음 · 겹자음 · 어미(-ance/-ence …) · 묵음 · 기타.
      · [받아쓰기 다시 n개] — 그 단어들만 차례로 소리로 묻고 받아쓰기(연습 · 복습 기록은 안 함 · 🎧 를 꺼 둬도 이 연습에서는 소리로).

   로딩 순서: … → nn-settings.js → nn-srs.js → nn-wordlink.js → nn-say.js → nn-media.js → nn-capture.js → nn-notes.js
   ══════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if (window.__nnSrs) return;

  var NEW_PER_DAY = 15;
  var DAY_KEY = 'nn_srs_day_v1';      /* { day, newDone } 오늘 새로 본 단어 수 (이 기기) */
  var SCOPE_KEY = 'nn_srs_scope_v1';  /* 복습 범위: '' = 전체, 그 밖에는 그룹 id */
  var VIEW_KEY = 'nn_lex_view_v1';    /* { sort, view } */

  function KN(){ return window.KnowledgeNotes; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]; }); }
  function pad(n){ return (n < 10 ? '0' : '') + n; }
  function dstr(d){ return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function today(){ return dstr(new Date()); }
  function addDays(s, n){ var p = s.split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2]); d.setDate(d.getDate() + n); return dstr(d); }
  function daysBetween(a, b){ var pa = a.split('-'), pb = b.split('-'); return Math.round((new Date(+pb[0], +pb[1]-1, +pb[2]) - new Date(+pa[0], +pa[1]-1, +pa[2])) / 86400000); }
  function lsGet(k, d){ try { var v = localStorage.getItem(k); return v == null ? d : v; } catch(e) { return d; } }
  function lsSet(k, v){ try { localStorage.setItem(k, v); } catch(e) {} }
  function plain(html){ return String(html || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim(); }

  /* ── 대상 단어 ── */
  function valid(n){
    if (!n || !n.id) return false;
    var t = String(n.title || '').trim();
    if (!t || t === '새로운 용어 혹은 단어 기입') return false;
    return !!plain(n.content);
  }
  function scope(){ return lsGet(SCOPE_KEY, ''); }
  function groupOf(n){
    var k = KN(), gs = (k && k.groups && k.groups.lexicon) || [], id = n.groupId, guard = 0;
    /* 하위 토글이면 맨 위 그룹으로 */
    while (id && guard++ < 10){
      var g = null; for (var i = 0; i < gs.length; i++){ if (gs[i].id === id){ g = gs[i]; break; } }
      if (!g || !g.parentId) return id;
      id = g.parentId;
    }
    return id || '';
  }
  function pool(){
    var k = KN(); if (!k || !k.data) return [];
    var sc = scope();
    return (k.data.lexicon || []).filter(function(n){ return valid(n) && (!sc || groupOf(n) === sc); });
  }
  function dayState(){
    var s = null; try { s = JSON.parse(lsGet(DAY_KEY, 'null')); } catch(e) {}
    if (!s || s.day !== today()) s = { day: today(), newDone: 0 };
    return s;
  }
  /* 오늘 새 단어 한도 — 기본 15개 + '새 단어 10개 더'로 늘린 만큼(그날만 · 2026-12-02) */
  function newLimit(){ var d = dayState(); return NEW_PER_DAY + (+d.extra || 0); }
  function addNew(n){ var d = dayState(); d.extra = (+d.extra || 0) + (n || 10); lsSet(DAY_KEY, JSON.stringify(d)); }
  function isDue(n, t){ return !!(n.srs && n.srs.due && n.srs.due <= t); }
  function isNew(n){ return !n.srs || !n.srs.due; }

  /* 오늘 볼 차례: 복습할 것(밀린 순) + 새 단어(하루 한도 안에서, 오래된 것부터) */
  var again = [];   /* 이번 시간에 '다시'를 누른 단어 id — 끝에 한 번 더 */
  function queue(){
    var t = today(), all = pool();
    var due = all.filter(function(n){ return isDue(n, t); })
      .sort(function(a, b){ return a.srs.due < b.srs.due ? -1 : a.srs.due > b.srs.due ? 1 : 0; });
    var left = Math.max(0, newLimit() - dayState().newDone);
    var fresh = all.filter(isNew).slice().reverse().slice(0, left);   /* 목록은 최근 것이 앞 — 오래된 것부터 */
    var q = due.concat(fresh);
    /* '다시'를 누른 단어는 맨 뒤로 */
    var ids = {}; again.forEach(function(id){ ids[id] = 1; });
    var head = q.filter(function(n){ return !ids[n.id]; });
    var tail = all.filter(function(n){ return ids[n.id]; });
    return head.concat(tail);
  }
  function counts(){
    var t = today(), all = pool(), due = 0, fresh = 0, tomorrow = 0, t1 = addDays(t, 1);
    all.forEach(function(n){
      if (isDue(n, t)) due++;
      else if (isNew(n)) fresh++;
      else if (n.srs.due <= t1) tomorrow++;
    });
    var left = Math.max(0, newLimit() - dayState().newDone);
    return { due: due, fresh: Math.min(fresh, left), freshAll: fresh, tomorrow: tomorrow, total: all.length };
  }
  /* 범위와 무관하게 전체에서 오늘 볼 개수 — 홈의 '돌아볼 것'용 */
  function dueAll(){
    var k = KN(); if (!k || !k.data) return 0;
    var t = today(), n = 0;
    (k.data.lexicon || []).forEach(function(x){ if (valid(x) && isDue(x, t)) n++; });
    return n;
  }

  /* ── 간격 계산: FSRS-5 (2026-11-23 · 개선제안 R-1 마무리) ──
     저장 칸은 FSRS(ts-fsrs 의 Card)와 같은 이름이다 — 다른 FSRS 도구로 옮기거나 매개변수를 최적화할 수 있게.
       note.srs = { due:'YYYY-MM-DD', stability, difficulty, elapsed_days, scheduled_days, reps, lapses,
                    state: 0 새 단어 · 1 배우는 중 · 2 복습 · 3 다시 배우는 중, last_review: ISO 시각,
                    ivl(= scheduled_days) · last('YYYY-MM-DD') — 예전 코드 · 정렬용 별칭, algo:'fsrs5' }
     공식 (FSRS-5, 기본 매개변수 19개 · 목표 기억률 90%)
       기억률   R(t,S) = (1 + 19/81 · t/S)^-0.5           간격 I = S/(19/81) · (r^(1/-0.5) − 1) → 90%면 I = S
       처음     S0 = w[G−1] · D0 = w4 − e^(w5·(G−1)) + 1
       난이도   D' = D − w6·(G−3)·(10−D)/9 → w7·D0(4) + (1−w7)·D' 로 되돌림, 1~10
       기억함   S' = S·(1 + e^w8 · (11−D) · S^−w9 · (e^(w10·(1−R)) − 1) · (어려움이면 w15) · (쉬움이면 w16))
       잊음     S' = min(S, w11 · D^−w12 · ((S+1)^w13 − 1) · e^(w14·(1−R)))
       같은 날  S' = S · e^(w17·(G − 3 + w18))       ('다시' 뒤에 오늘 다시 볼 때)
       간격 순서: 어려움 ≤ 알맞음 < 쉬움 (ts-fsrs 와 같게 맞춘다)
     예전 형식(ease · ivl)의 카드 → 안정도 = 간격, 난이도 = 11 − (ease−1)/(e^w8 · S^−w9 · (e^(0.1·w10) − 1))
       (SM-2 의 ease 가 FSRS 의 '기억함' 배수와 같아지는 난이도 — Anki 가 SM-2 카드를 옮길 때와 같은 생각)
     매개변수: nn_srs_param_v1 = { w:[19개], retention:0.9 } — 없으면 기본값. 설정 › 데이터에서 바꾼다. */
  var W_DEF = [0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192, 1.01925, 1.9395, 0.11, 0.29605, 2.2698, 0.2315, 2.9898, 0.51655, 0.6621];
  var DECAY = -0.5, FACTOR = 19 / 81, MAX_IVL = 3650;
  var PARAM_KEY = 'nn_srs_param_v1', LOG_KEY = 'nn_srs_log_v1', LOG_MAX = 3000;
  var GRADE = { again:1, hard:2, good:3, easy:4 };

  function validW(w){
    if (!Array.isArray(w) || w.length !== 19) return false;
    for (var i = 0; i < 19; i++) if (typeof w[i] !== 'number' || !isFinite(w[i])) return false;
    return w[0] > 0 && w[1] > 0 && w[2] > 0 && w[3] > 0;
  }
  function params(){
    var p = null; try { p = JSON.parse(lsGet(PARAM_KEY, 'null')); } catch(e) {}
    var custom = !!(p && validW(p.w));
    var r = p ? +p.retention : 0.9; if (!(r >= 0.7 && r <= 0.97)) r = 0.9;
    return { w: custom ? p.w : W_DEF, retention: r, custom: custom };
  }
  function setParams(o){
    var cur = params(), nx = { w: cur.custom ? cur.w : null, retention: cur.retention };
    if (o && 'w' in o) nx.w = o.w && validW(o.w) ? o.w : null;
    if (o && 'retention' in o) nx.retention = +o.retention;
    if (!nx.w && Math.abs(nx.retention - 0.9) < 1e-9) lsSet(PARAM_KEY, ''); else lsSet(PARAM_KEY, JSON.stringify(nx.w ? nx : { retention: nx.retention }));
    try { refresh(); } catch(e) {}
  }
  function clampD(d){ return Math.min(10, Math.max(1, d)); }
  function retr(t, S){ return Math.pow(1 + FACTOR * t / S, DECAY); }
  function ivlOf(S, P){ return Math.min(MAX_IVL, Math.max(1, Math.round(S / FACTOR * (Math.pow(P.retention, 1 / DECAY) - 1)))); }
  function d0(w, g){ return w[4] - Math.exp(w[5] * (g - 1)) + 1; }
  function nextD(w, D, g){ var dp = D - w[6] * (g - 3) * (10 - D) / 9; return clampD(w[7] * d0(w, 4) + (1 - w[7]) * dp); }
  function sRecall(w, D, S, r, g){
    return S * (1 + Math.exp(w[8]) * (11 - D) * Math.pow(S, -w[9]) * (Math.exp(w[10] * (1 - r)) - 1) * (g === 2 ? w[15] : 1) * (g === 4 ? w[16] : 1));
  }
  function sForget(w, D, S, r){ return Math.min(S, w[11] * Math.pow(D, -w[12]) * (Math.pow(S + 1, w[13]) - 1) * Math.exp(w[14] * (1 - r))); }
  function sShort(w, S, g){ return S * Math.exp(w[17] * (g - 3 + w[18])); }
  function r4(x){ return Math.round(x * 10000) / 10000; }

  /* 카드의 지금 기억 상태 — FSRS 칸이 있으면 그대로, 예전 형식이면 옮겨서, 새 단어면 0 */
  function mem(n){
    var s = (n && n.srs) || {};
    var last = s.last || (s.last_review ? dstr(new Date(s.last_review)) : '');
    if (typeof s.stability === 'number' && s.stability > 0 && typeof s.difficulty === 'number'){
      return { S: s.stability, D: clampD(s.difficulty), st: s.state == null ? 2 : +s.state, last: last, reps: s.reps || 0, lapses: s.lapses || 0 };
    }
    if (!s.due) return { S: 0, D: 0, st: 0, last: '', reps: 0, lapses: 0 };
    var w = params().w, ivl = +s.ivl || 0, ease = +s.ease || 2.5;
    var S = ivl > 0 ? ivl : w[0];
    var D = clampD(11 - (ease - 1) / (Math.exp(w[8]) * Math.pow(S, -w[9]) * (Math.exp(0.1 * w[10]) - 1)));
    return { S: S, D: D, st: ivl > 0 ? 2 : 3, last: last, reps: s.reps || 0, lapses: s.lapses || 0, legacy: true };
  }
  function plan1(n, g, P){
    var w = P.w, m = mem(n), t = today();
    var el = m.last ? Math.max(0, daysBetween(m.last, t)) : 0;
    var S, D, st;
    if (m.st === 0){ S = w[g - 1]; D = clampD(d0(w, g)); st = g === 1 ? 1 : 2; }
    else if (el === 0){ S = sShort(w, m.S, g); D = nextD(w, m.D, g); st = g === 1 ? (m.st === 2 ? 3 : m.st) : 2; }
    else {
      var r = retr(el, m.S);
      D = nextD(w, m.D, g);
      if (g === 1){ S = sForget(w, m.D, m.S, r); st = 3; }
      else { S = sRecall(w, m.D, m.S, r, g); st = 2; }
    }
    S = Math.max(0.01, S);
    return { g: g, S: S, D: D, st: st, ivl: g === 1 ? 0 : ivlOf(S, P), el: el, before: m.st,
             reps: m.reps + 1, lapses: m.lapses + (g === 1 && m.st === 2 ? 1 : 0) };
  }
  /* 네 버튼의 결과를 한꺼번에 — 간격 순서(어려움 ≤ 알맞음 < 쉬움)를 맞춘다 */
  function planAll(n){
    var P = params(), o = { again: plan1(n, 1, P), hard: plan1(n, 2, P), good: plan1(n, 3, P), easy: plan1(n, 4, P) };
    o.hard.ivl = Math.min(o.hard.ivl, o.good.ivl);
    o.good.ivl = Math.min(MAX_IVL, Math.max(o.good.ivl, o.hard.ivl + 1));
    o.easy.ivl = Math.min(MAX_IVL, Math.max(o.easy.ivl, o.good.ivl + 1));
    return o;
  }
  function plan(n, grade){ var o = planAll(n); return o[grade] || o.good; }
  function label(d){
    if (d <= 0) return '오늘 다시';
    if (d < 30) return d + '일';
    if (d < 365) return Math.round(d / 30) + '달';
    return (Math.round(d / 36.5) / 10) + '년';
  }

  /* ── 복습 기록 ──
     nn_srs_log_v1 = [[노트 id, 시각(ms), 평가 1~4, 보기 전 상태 0~3, 걸린 시간(ms), 지난 날수, 정한 날수], …]
     최근 3,000개까지(약 150KB) · 클라우드 동기화(misc). 두 기기에서 따로 쌓인 기록은 올릴 때 합친다(index.html). */
  var shownId = '', shownAt = 0;
  function readLog(){ try { var a = JSON.parse(lsGet(LOG_KEY, '[]') || '[]'); return Array.isArray(a) ? a : []; } catch(e) { return []; } }
  function writeLog(a){ if (a.length > LOG_MAX) a = a.slice(a.length - LOG_MAX); lsSet(LOG_KEY, JSON.stringify(a)); }
  function logReview(id, p){
    var dur = (shownId === id && shownAt) ? Math.min(600000, Date.now() - shownAt) : 0;
    var e = [id, Date.now(), p.g, p.before, dur, p.el, p.ivl];
    var a = readLog(); a.push(e); writeLog(a);
    shownId = ''; shownAt = 0;
    return e;
  }
  /* 오늘 평가한 수(이 기기 기록 · 연습은 기록 안 함) — 퀴즈 머리의 '오늘 n개' */
  function todayDone(){
    var d = new Date(); d.setHours(0, 0, 0, 0); var cut = d.getTime(), n = 0;
    readLog().forEach(function(e){ if (Array.isArray(e) && e[1] >= cut) n++; });
    return n;
  }
  /* 클라우드 쪽 기록과 합치기 — 같은 (id, 시각)은 하나로 */
  function mergeLog(remote){
    var b = remote; if (typeof b === 'string'){ try { b = JSON.parse(b); } catch(e) { b = null; } }
    if (!Array.isArray(b) || !b.length) return 0;
    var a = readLog(), seen = {}, added = 0;
    a.forEach(function(e){ if (Array.isArray(e)) seen[e[0] + '|' + e[1]] = 1; });
    b.forEach(function(e){ if (Array.isArray(e) && e.length >= 4 && !seen[e[0] + '|' + e[1]]){ seen[e[0] + '|' + e[1]] = 1; a.push(e); added++; } });
    if (!added) return 0;
    a.sort(function(x, y){ return x[1] - y[1]; });
    writeLog(a);
    return added;
  }
  function logStats(){
    var a = readLog(), ids = {}, last = 0, d30 = 0, cut = Date.now() - 30 * 86400000;
    a.forEach(function(e){ ids[e[0]] = 1; if (e[1] > last) last = e[1]; if (e[1] >= cut) d30++; });
    return { n: a.length, cards: Object.keys(ids).length, last: last ? dstr(new Date(last)) : '', d30: d30 };
  }
  /* FSRS 최적화기가 읽는 형식: card_id,review_time,review_rating,review_state,review_duration */
  function exportCsv(){
    var a = readLog().slice().sort(function(x, y){ return x[1] - y[1]; });
    var map = {}, next = 1, rows = ['card_id,review_time,review_rating,review_state,review_duration'];
    a.forEach(function(e){ if (!map[e[0]]) map[e[0]] = next++; rows.push(map[e[0]] + ',' + e[1] + ',' + e[2] + ',' + e[3] + ',' + (e[4] || 0)); });
    return rows.join('\n') + '\n';
  }
  function downloadCsv(){
    var csv = exportCsv();
    try {
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' }), u = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = u; a.download = 'newnormal-revlog-' + today().replace(/-/g, '') + '.csv';
      document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(u); a.remove(); }, 800);
      return true;
    } catch(e) { return false; }
  }

  function rate(n, grade){
    var k = KN(); if (!k || !n) return;
    var wasNew = isNew(n), p = plan(n, grade), t = today();
    n.srs = { due: addDays(t, p.ivl), stability: r4(p.S), difficulty: r4(p.D), elapsed_days: p.el, scheduled_days: p.ivl,
              reps: p.reps, lapses: p.lapses, state: p.st, last_review: new Date().toISOString(),
              ivl: p.ivl, last: t, algo: 'fsrs5' };
    var logged = logReview(n.id, p);
    /* 카드의 ○ ✓ ✕ 와 잇는다 */
    if (grade === 'again') n.mem = 'hard';
    else if (p.ivl >= 21) n.mem = 'known';
    else if (n.mem === 'hard' && grade !== 'hard') n.mem = '';
    if (wasNew){ var ds = dayState(); ds.newDone++; lsSet(DAY_KEY, JSON.stringify(ds)); }
    var i = again.indexOf(n.id);
    if (grade === 'again'){ if (i < 0) again.push(n.id); }
    else if (i >= 0) again.splice(i, 1);
    try { k.save(); } catch(e) {}
    paintMem(n);
    try { if (window.__nnReviewRender) window.__nnReviewRender(); } catch(e) {}
    return logged;
  }
  /* 카드 표시(✓ ✕)도 바로 맞춘다 */
  function paintMem(n){
    try {
      var card = document.getElementById('item-' + n.id);
      if (card){
        card.classList.remove('mem-known', 'mem-hard');
        if (n.mem === 'known') card.classList.add('mem-known'); else if (n.mem === 'hard') card.classList.add('mem-hard');
        var mb = card.querySelector('.lex-mem'); if (mb) mb.innerHTML = n.mem === 'known' ? '✓' : (n.mem === 'hard' ? '✕' : '○');
      }
    } catch(e) {}
  }

  /* ── 방금 평가 되돌리기 (2026-12-02) — 몇 십 개를 잇달아 하다 잘못 누른 것을 바로 고치게. 이 창에서 한 것 최근 20개까지 ──
     평가 직전 모습(복습 칸 · ○✓✕ · 오늘 새 단어 수 · '다시' 목록)을 사진처럼 남겼다가 그대로 돌려놓고, 복습 기록에서 그 줄을 지운다. */
  var undoStack = [];
  function snapshot(n){
    return { id: n.id, hadSrs: !!n.srs, srs: n.srs ? JSON.parse(JSON.stringify(n.srs)) : null,
             hadMem: Object.prototype.hasOwnProperty.call(n, 'mem'), mem: n.mem, day: lsGet(DAY_KEY, null), again: again.slice() };
  }
  function undo(){
    var u = undoStack.pop(), k = KN();
    if (!u || !k || !k.data) return false;
    var n = null; (k.data.lexicon || []).forEach(function(x){ if (!n && x && x.id === u.id) n = x; });
    if (!n){ refresh(); return false; }
    if (u.hadSrs) n.srs = u.srs; else delete n.srs;
    if (u.hadMem) n.mem = u.mem; else delete n.mem;
    if (u.day == null){ try { localStorage.removeItem(DAY_KEY); } catch(e) {} } else lsSet(DAY_KEY, u.day);
    again.length = 0; u.again.forEach(function(id){ again.push(id); });
    if (u.log){
      var a = readLog();
      for (var i = a.length - 1; i >= 0; i--){ if (Array.isArray(a[i]) && a[i][0] === u.log[0] && a[i][1] === u.log[1]){ a.splice(i, 1); break; } }
      writeLog(a);
    }
    try { k.save(); } catch(e) {}
    paintMem(n);
    try { if (window.__nnReviewRender) window.__nnReviewRender(); } catch(e) {}
    /* 그 단어로 돌아가 정답을 펼친 채 — 다시 고르면 된다 */
    state.practice = false; state.pset = null; state.cur = n; state.shown = true; state.at = Date.now();
    shownId = n.id; shownAt = Date.now() - ((u.log && u.log[4]) || 0);
    refresh();
    return true;
  }

  /* ── 퀴즈 화면 ── */
  /* 고운 입자(질감) — 따뜻한 흰빛 잡음을 아주 옅게(최대 5.5%) 깐다 (2026-12-10) */
  var GRAIN = 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 .94 0 0 0 0 .82 0 0 0 .055 0"/></filter><rect width="100%" height="100%" filter="url(#g)"/></svg>') + '")';
  var QUIZ_ICO = '<svg class="lq-ico" viewBox="0 0 16 16" aria-hidden="true"><rect x="2.1" y="4.3" width="9.6" height="9.6" rx="1.9" fill="none" stroke="currentColor" stroke-width="1.35"/>'
    + '<path d="M5.1 2.2h6.9a1.9 1.9 0 0 1 1.9 1.9v6.9" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>'
    + '<path d="M4.7 9.2l1.7 1.7 3-3.3" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var CSS = [
  '.lex-quiz .lq-scope{display:flex;flex-wrap:wrap;gap:5px;margin:2px 0 10px}',
  '.lex-quiz .lq-sc{cursor:pointer;font:600 11px \'Pretendard\',sans-serif;padding:4px 9px;border-radius:999px;line-height:1.2;',
  '  color:rgba(240,237,230,.6);background:transparent;border:1px solid rgba(255,255,255,.14)}',
  '.lex-quiz .lq-sc.on{color:#1a1306;background:linear-gradient(180deg,#f8e3ad,#d9b066);border-color:#f1d08e;box-shadow:inset 0 1px 0 rgba(255,248,225,.6),0 0 14px -3px rgba(232,196,126,.75),0 1px 0 rgba(0,0,0,.45);text-shadow:0 1px 0 rgba(255,246,220,.45)}',
  '.lex-quiz .lq-count{font:600 11px \'Pretendard\',sans-serif;color:rgba(240,237,230,.55);white-space:nowrap}',
  '.lex-quiz .lq-count b{color:#e8c47e;font-weight:700}',
  /* 2026-12-02 — 몇 십 개를 잇달아 해도 손이 편하게(회장님: "정답 보기를 누르면 칸이 길어지고, 다음 단어로 넘기면 다시 짧아져
     마우스를 계속 미세하게 왔다갔다 맞춰야 해서 피곤하다").
       · 무대(.lq-stage)의 높이를 고정 — 묻는 때 · 정답 때 · 연습 · 끝 · 빈 상태 모두 같은 높이. 퀴즈 아래 LOOK UP 도 안 움직인다.
       · 정답 칸도 고정 높이 — 긴 뜻은 칸 안에서 굴린다(아래가 흐려지면 더 있다는 뜻). 단어 칸도 고정(긴 말은 글자를 줄여 두 줄까지).
       · 누르는 줄(.lq-act)을 한 자리에 — [정답 보기]가 네 단추(다시 · 어려움 · 알맞음 · 쉬움)가 나올 바로 그 줄을 꽉 채운다.
         마우스를 '알맞음' 위에 둔 채 정답 보기 → 알맞음 → 정답 보기 … 를 손을 거의 안 움직이고 이어 갈 수 있다(Anki 와 같은 방식).
       · 두 번 누름 막기 — 바뀐 지 0.3초 안의 누름은 넘긴다(정답 보기를 두 번 눌러 바로 평가되지 않게). */
  /* 퀴즈 판은 LOOK UP 판처럼 짙게 — 밝은 배경 그림 위에서도 글자가 또렷해 오래 해도 눈이 덜 피곤하게 */
  /* 2026-12-10 v13 — 짙은 유리 + 위에서 번지는 금빛 + 고운 입자. 맨 아래 층은 예전 그대로의 짙은 판(밝은 배경 그림 위에서도 또렷) */
  '#lexQuizHost .lex-quiz{position:relative;isolation:isolate;border-color:rgba(232,196,126,.2);',
  '  background:radial-gradient(130% 75% at 50% -18%,rgba(232,196,126,.16),rgba(232,196,126,0) 60%),radial-gradient(90% 70% at 112% 118%,rgba(232,196,126,.08),rgba(232,196,126,0) 62%),' + GRAIN + ',linear-gradient(180deg,rgba(26,27,31,.88),rgba(12,12,15,.92));',
  '  -webkit-backdrop-filter:blur(14px) saturate(1.12);backdrop-filter:blur(14px) saturate(1.12);',
  '  box-shadow:inset 0 1px 0 rgba(255,236,190,.12),inset 0 -1px 0 rgba(0,0,0,.4),0 0 0 1px rgba(0,0,0,.3),0 24px 54px -30px rgba(0,0,0,.95),0 0 44px -20px rgba(232,196,126,.4)}',
  '.lex-quiz .lq-stage{display:flex;flex-direction:column;height:262px}',
  '.lex-quiz .lq-meta{flex:none;height:20px;display:flex;align-items:center;gap:6px;min-width:0;font:600 11px/1 \'Pretendard\',sans-serif;color:rgba(240,237,230,.5);white-space:nowrap}',
  '.lex-quiz .lq-meta .lq-tag{flex:none}',
  '.lex-quiz .lq-prog{margin-left:auto}',
  '.lex-quiz .lq-prog b{color:#f0ede6;font-weight:700}',
  '.lex-quiz .lq-undo{flex:none;cursor:pointer;font:600 11px/1 \'Pretendard\',sans-serif;padding:4px 9px;border-radius:999px;border:1px solid rgba(255,255,255,.18);background:transparent;color:rgba(240,237,230,.78);transition:background-color .15s,color .15s}',
  '.lex-quiz .lq-undo:hover{background:rgba(255,255,255,.1);color:#fff}',
  '.lex-quiz .lq-prog + .lq-undo{margin-left:4px}',
  '.lex-quiz .lq-meta > .lq-undo:first-child,.lex-quiz .lq-meta > .lq-tag + .lq-undo{margin-left:auto}',
  '.lex-quiz .lq-term{flex:none;height:48px;margin:6px 0;display:flex;align-items:center;justify-content:center;overflow:hidden}',
  '.lex-quiz .lq-term > span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;max-width:100%}',
  '.lex-quiz .lq-term.s2{font-size:16px;line-height:1.25}.lex-quiz .lq-term.s3{font-size:14px;line-height:1.25}',
  /* 정답 칸: 테두리 상자(.lq-def) 안에서 글 칸(.lq-dsc)만 굴린다 — 흐림은 글에만(테두리는 그대로) */
  '.lex-quiz .lq-def{flex:1 1 auto;min-height:0;box-sizing:border-box;display:flex;overflow:hidden;padding:0;font-size:12.5px;line-height:1.6;text-align:left}',
  '.lex-quiz .lq-dsc{flex:1 1 auto;min-height:0;display:flex;overflow-y:auto;overscroll-behavior:contain;padding:10px 12px;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.25) transparent}',
  '.lex-quiz .lq-dsc > span{margin:auto}',
  '.lex-quiz .lq-def:not(.show) .lq-dsc > span{text-align:center}',
  '.lex-quiz .lq-dsc.ov{-webkit-mask-image:linear-gradient(180deg,#000 calc(100% - 28px),transparent);mask-image:linear-gradient(180deg,#000 calc(100% - 28px),transparent)}',
  '.lex-quiz .lq-dsc.ov.end{-webkit-mask-image:none;mask-image:none}',
  '.lex-quiz .lq-act{flex:none;height:48px;margin-top:10px;display:flex;gap:6px}',
  '.lex-quiz .lq-act .lq-b{height:100%;margin:0;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:8px;font-size:13px;border-radius:10px}',
  '.lex-quiz .lq-act .lq-show{flex:1 1 auto}',
  '.lex-quiz .lq-act .lq-next{flex:1 1 auto}',
  '.lex-quiz .lq-act .lq-b.sub{flex:0 0 31%}',
  '.lex-quiz .lq-back{background:transparent;border-color:rgba(255,255,255,.16);color:rgba(240,237,230,.75)}',
  '.lex-quiz .lq-back:hover{border-color:rgba(174,177,180,.5);color:#fff}',
  '.lex-quiz .lq-act .lq-b kbd{font:600 10.5px/1 \'Pretendard\',sans-serif;padding:3px 6px;border-radius:5px;border:1px solid rgba(255,255,255,.22);color:rgba(240,237,230,.55)}',
  '.lex-quiz .lq-rate{flex:1;display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:0;height:100%}',
  /* 네 평가 — 각자 색(--c)의 위쪽 빛 줄 · 올리면 그 색으로 번짐 (2026-12-10) */
  '.lex-quiz .lq-r{--c:232,196,126;position:relative;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;height:100%;box-sizing:border-box;padding:0 4px;border-radius:10px;',
  '  font:700 12.5px \'Pretendard\',sans-serif;color:#f3efe6;background:linear-gradient(180deg,rgba(255,255,255,.065),rgba(255,255,255,.02));border:1px solid rgba(var(--c),.36);',
  '  box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 6px 16px -12px rgba(0,0,0,.9);transition:background-color .2s,border-color .2s,box-shadow .25s,color .2s,transform .12s}',
  '.lex-quiz .lq-r::before{content:"";position:absolute;left:22%;right:22%;top:-1px;height:2px;border-radius:2px;background:rgba(var(--c),.9);box-shadow:0 0 10px rgba(var(--c),.85);opacity:.5;transition:opacity .2s,left .25s,right .25s}',
  '.lex-quiz .lq-r small{font-size:11px;font-weight:500;color:rgba(240,237,230,.55);transition:color .2s}',
  '.lex-quiz .lq-r:hover{color:#fff;background:linear-gradient(180deg,rgba(var(--c),.22),rgba(var(--c),.07));border-color:rgba(var(--c),.8);box-shadow:inset 0 1px 0 rgba(255,255,255,.1),0 0 20px -5px rgba(var(--c),.65)}',
  '.lex-quiz .lq-r:hover::before{opacity:1;left:8%;right:8%}',
  '.lex-quiz .lq-r:hover small{color:rgba(255,250,240,.82)}',
  '.lex-quiz .lq-r:active{transform:scale(.97)}',
  '.lex-quiz .lq-r:focus-visible{outline:2px solid rgba(var(--c),.9);outline-offset:2px}',
  '.lex-quiz .lq-r[data-g="again"]{--c:255,112,112}.lex-quiz .lq-r[data-g="hard"]{--c:255,166,84}.lex-quiz .lq-r[data-g="good"]{--c:232,196,126}.lex-quiz .lq-r[data-g="easy"]{--c:92,224,140}',
  /* Space = 알맞음 — 가장 자주 누르는 단추는 처음부터 조금 더 밝게 */
  '.lex-quiz .lq-r[data-g="good"]{background:linear-gradient(180deg,rgba(232,196,126,.13),rgba(232,196,126,.04))}.lex-quiz .lq-r[data-g="good"]::before{opacity:.85}',
  /* 자판 번호 — 글자(innerText)에는 넣지 않고 귀퉁이에만 */
  '@media (hover:hover){.lex-quiz .lq-r::after{content:attr(data-k);position:absolute;top:4px;left:6px;font:600 9.5px/1 \'Pretendard\',sans-serif;color:rgba(240,237,230,.32)}}',
  '.lex-quiz .lq-kbd{flex:none;height:16px;margin-top:8px;text-align:center;font:500 11px/16px \'Pretendard\',sans-serif;color:rgba(240,237,230,.4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '.lex-quiz .lq-kbd b{font-weight:700;color:rgba(240,237,230,.62)}',
  '@media (hover:none){.lex-quiz .lq-kbd{display:none}.lex-quiz .lq-stage{height:238px}}',
  /* 끝 · 빈 상태도 같은 높이 안에서 가운데 */
  '.lex-quiz .lq-msg{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center}',
  '.lex-quiz .lq-msg .lq-done,.lex-quiz .lq-msg .lq-empty{padding:0}',
  '.lex-quiz .lq-done{text-align:center;padding:12px 4px 4px;font:500 12.5px/1.7 \'Pretendard\',sans-serif;color:rgba(240,237,230,.72)}',
  '.lex-quiz .lq-done b{display:block;font-size:15px;color:#f0ede6;margin-bottom:2px}',
  '.lex-quiz .lq-done-btns{display:flex;flex-direction:column;align-items:center;gap:7px;margin-top:11px}',
  '.lex-quiz .lq-more{cursor:pointer;font:600 12px \'Pretendard\',sans-serif;padding:7px 12px;border-radius:8px;color:#f0ede6;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.16)}',
  '.lex-quiz .lq-addnew{cursor:pointer;font:700 12.5px \'Pretendard\',sans-serif;padding:8px 14px;border-radius:9px;color:#14120f;background:#e8c47e;border:1px solid #e8c47e}',
  '.lex-quiz .lq-addnew:hover{background:#f3d79e}',
  '.lex-quiz .lq-addnew small{font-size:11px;font-weight:600;opacity:.65;margin-left:4px}',
  /* 뜻 고치기 (2026-12-02) — 펼친 뜻 칸 오른쪽 위 [✎] · 고치는 칸도 같은 크기 */
  '.lex-quiz .lq-def{position:relative}',
  '.lex-quiz .lq-pen{position:absolute;top:6px;right:6px;width:24px;height:24px;box-sizing:border-box;display:grid;place-items:center;padding:0;cursor:pointer;border-radius:7px;',
  '  border:1px solid rgba(255,255,255,.14);background:rgba(20,20,24,.7);color:rgba(240,237,230,.6);font:600 12px/1 \'Pretendard\',sans-serif;opacity:.55;transition:opacity .15s,color .15s,border-color .15s,background-color .15s}',
  '.lex-quiz .lq-def.show:hover .lq-pen,.lex-quiz .lq-pen:focus-visible{opacity:1}',
  '.lex-quiz .lq-pen:hover{color:#f3dca6;border-color:rgba(232,196,126,.6);background:rgba(232,196,126,.12)}',
  '.lex-quiz .lq-def.lq-editing{padding:0;border-style:solid;border-color:rgba(232,196,126,.7);box-shadow:0 0 0 3px rgba(232,196,126,.14)}',
  '.lex-quiz .lq-edit{flex:1 1 auto;width:100%;height:100%;box-sizing:border-box;resize:none;border:0;outline:0;margin:0;padding:10px 12px;background:transparent;color:#f3f0ea;',
  '  font:inherit;font-size:inherit;line-height:inherit;text-align:left;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.25) transparent}',
  '#lqFocus .lq-edit{padding:16px 20px}',
  '.lex-quiz .lq-act .lq-esave{flex:1 1 auto;background:#e8c47e;border-color:#e8c47e;color:#14120f}',
  '.lex-quiz .lq-act .lq-esave:hover{background:#f3d79e}',
  '.lex-quiz .lq-ecancel{background:transparent;border-color:rgba(255,255,255,.16);color:rgba(240,237,230,.75)}',
  '.lex-quiz .lq-ecancel:hover{border-color:rgba(174,177,180,.5);color:#fff}',
  /* 머리 오른쪽: 개수 + [⤢ 크게] (2026-12-02) */
  '.lex-quiz .lq-hr{display:inline-flex;align-items:center;gap:8px;min-width:0}',
  '.lex-quiz .lq-zoom{flex:none;cursor:pointer;width:24px;height:24px;box-sizing:border-box;display:grid;place-items:center;padding:0;border-radius:7px;border:1px solid rgba(255,255,255,.18);background:transparent;color:rgba(240,237,230,.7);font:600 12px/1 \'Pretendard\',sans-serif;transition:background-color .15s,color .15s,border-color .15s}',
  '.lex-quiz .lq-zoom svg{width:13px;height:13px}',
  '.lex-quiz .lq-zoom:hover{background:rgba(232,196,126,.14);border-color:rgba(232,196,126,.55);color:#f3dca6}',
  /* 오늘 헷갈린 단어 (2026-12-02) — 끝 화면 안 · 같은 고정 높이 안에 */
  '.lex-quiz .lq-done.has-tk{font-size:12px;line-height:1.55}',
  '.lex-quiz .lq-done.has-tk > b{font-size:14px;margin-bottom:0}',
  '.lex-quiz .lq-done-sub{display:block}',
  '.lex-quiz .lq-tk{margin-top:9px}',
  '.lex-quiz .lq-tk-h{font:600 11px/1.4 \'Pretendard\',sans-serif;color:rgba(240,237,230,.55);margin-bottom:6px}',
  '.lex-quiz .lq-done .lq-tk-h b{display:inline;font-size:11px;color:#f3dca6;margin:0}',
  '.lex-quiz .lq-tk-list{display:flex;flex-wrap:wrap;justify-content:center;gap:5px;max-height:56px;overflow:hidden}',
  '.lex-quiz .lq-tk-w{cursor:pointer;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:inline-flex;align-items:center;gap:5px;font:600 11.5px/1 \'Pretendard\',sans-serif;padding:5px 9px;border-radius:999px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);color:#f0ede6;transition:background-color .15s,border-color .15s}',
  '.lex-quiz .lq-tk-w::before{content:"";flex:none;width:6px;height:6px;border-radius:50%;background:#d9a441}',
  '.lex-quiz .lq-tk-w.ag::before{background:#ff6b6b}',
  '.lex-quiz .lq-tk-w:hover{background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.3)}',
  '.lex-quiz .lq-tk-more{font:600 11px/22px \'Pretendard\',sans-serif;color:rgba(240,237,230,.5);padding:0 4px}',
  '.lex-quiz .lq-done.has-tk .lq-done-btns{flex-direction:row;flex-wrap:wrap;justify-content:center;gap:6px;margin-top:10px}',
  '.lex-quiz .lq-tk-go{cursor:pointer;font:700 12px \'Pretendard\',sans-serif;padding:7px 12px;border-radius:9px;color:#14120f;background:#e8c47e;border:1px solid #e8c47e}',
  '.lex-quiz .lq-tk-go:hover{background:#f3d79e}',
  '.lex-quiz .lq-done.has-tk .lq-addnew{font-size:12px;padding:7px 12px;color:#f3dca6;background:transparent;border-color:rgba(232,196,126,.6)}',
  '.lex-quiz .lq-done.has-tk .lq-addnew:hover{background:rgba(232,196,126,.12)}',
  '.lex-quiz .lq-done.has-tk .lq-more{flex-basis:100%;max-width:max-content;margin:0 auto;padding:4px 6px;border:0;background:transparent;color:rgba(240,237,230,.6);font-size:11.5px;text-decoration:underline;text-underline-offset:3px}',
  /* ── 크게 보기 (2026-12-02) — 화면 가운데 큰 카드 · 뒤는 어둡게 ── */
  '#lqFocus{position:fixed;inset:0;z-index:5000;display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;',
  '  background:rgba(6,6,8,.64);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);opacity:0;visibility:hidden;transition:opacity .22s ease,visibility 0s linear .22s}',
  '#lqFocus.on{opacity:1;visibility:visible;transition:opacity .22s ease}',
  '#lqFocus .lqf-card{width:min(680px,100%);outline:none;transform:translateY(10px) scale(.985);transition:transform .34s cubic-bezier(.22,1,.36,1)}',
  '#lqFocus.on .lqf-card{transform:none}',
  '#lqFocus .lex-quiz{position:relative;isolation:isolate;padding:24px 28px;border-radius:18px;border:1px solid rgba(232,196,126,.24);',
  '  background:radial-gradient(120% 70% at 50% -16%,rgba(232,196,126,.18),rgba(232,196,126,0) 58%),radial-gradient(90% 70% at 110% 118%,rgba(232,196,126,.09),rgba(232,196,126,0) 62%),' + GRAIN + ',linear-gradient(180deg,rgba(28,29,33,.97),rgba(14,14,17,.98));',
  '  box-shadow:0 40px 90px -30px rgba(0,0,0,.92),0 0 70px -24px rgba(232,196,126,.45),inset 0 1px 0 rgba(255,236,190,.12)}',
  '#lqFocus .bk-goal-top{margin-bottom:12px}',
  '#lqFocus .bk-goal-top .t{font-size:15px}',
  '#lqFocus .lq-count{font-size:12.5px}',
  '#lqFocus .lq-zoom{width:30px;height:30px;border-radius:9px;font-size:14px}',
  '#lqFocus .lq-sc{font-size:12px;padding:5px 11px}',
  '#lqFocus .lq-scope{margin-bottom:14px}',
  '#lqFocus .lq-stage{height:440px}',
  '#lqFocus .lq-meta{height:26px;font-size:12.5px}',
  '#lqFocus .lq-meta .lq-tag{font-size:11px;padding:2px 10px}',
  '#lqFocus .lq-undo{font-size:12px;padding:5px 11px}',
  '#lqFocus .lq-term{height:84px;margin:12px 0;font-size:34px;line-height:1.2}',
  '#lqFocus .lq-term.s2{font-size:26px}#lqFocus .lq-term.s3{font-size:21px}',
  '#lqFocus .lq-def{font-size:16px;line-height:1.75;border-radius:12px}',
  '#lqFocus .lq-dsc{padding:16px 20px}',
  '#lqFocus .lq-act{height:64px;margin-top:16px;gap:8px}',
  '#lqFocus .lq-act .lq-b{font-size:15px;border-radius:12px}',
  '#lqFocus .lq-rate{gap:8px}',
  '#lqFocus .lq-r{font-size:15px;border-radius:12px;gap:4px}',
  '#lqFocus .lq-r small{font-size:12.5px}',
  '@media (hover:hover){#lqFocus .lq-r::after{font-size:10.5px;top:7px;left:9px}}',
  '#lqFocus .lq-kbd{height:20px;margin-top:12px;font-size:12.5px;line-height:20px}',
  '#lqFocus .lq-done{font-size:14px}#lqFocus .lq-done > b{font-size:20px;margin-bottom:4px}',
  '#lqFocus .lq-done.has-tk{font-size:13.5px}#lqFocus .lq-done.has-tk > b{font-size:19px}',
  '#lqFocus .lq-tk{margin-top:16px}#lqFocus .lq-tk-h,#lqFocus .lq-done .lq-tk-h b{font-size:12.5px}',
  '#lqFocus .lq-tk-list{max-height:none;gap:7px}#lqFocus .lq-tk-w{font-size:13px;padding:7px 12px;max-width:220px}',
  '#lqFocus .lq-done.has-tk .lq-done-btns{margin-top:16px;gap:8px}',
  '#lqFocus .lq-tk-go,#lqFocus .lq-done.has-tk .lq-addnew{font-size:13.5px;padding:9px 16px}',
  '#lqFocus .lq-addnew,#lqFocus .lq-more{font-size:13.5px}',
  '@media (hover:none){#lqFocus .lq-stage{height:400px}}',
  '@media (max-width:760px){#lqFocus{padding:12px}#lqFocus .lex-quiz{padding:18px 16px 16px}#lqFocus .lq-term{font-size:28px;height:76px;margin:8px 0}#lqFocus .lq-term.s2{font-size:22px}#lqFocus .lq-term.s3{font-size:18px}#lqFocus .lq-def{font-size:15px}#lqFocus .lq-stage{height:400px}}',
  '@media (prefers-reduced-motion:reduce){#lqFocus,#lqFocus.on,#lqFocus .lqf-card{transition:none}}',
  /* 바뀐 것만 살짝 떠오르게 — 칸의 크기 · 자리는 그대로 (2026-12-10: 흐림이 걷히며) */
  '@keyframes lqIn{from{opacity:0;transform:translateY(4px);filter:blur(2px)}to{opacity:1;transform:none;filter:none}}',
  '.lex-quiz .lq-in{animation:lqIn .26s cubic-bezier(.2,.8,.2,1)}',
  '@media (prefers-reduced-motion:reduce){.lex-quiz .lq-in{animation:none}}',

  /* ══ ⑧ 더 고급스럽게 (2026-12-10 v13 · §0-AU) — 크기 · 자리는 그대로, 빛 · 질감 · 움직임만 ══ */
  /* 금빛 테두리를 따라 천천히 도는 빛 */
  '@property --lq-a{syntax:"<angle>";inherits:false;initial-value:0deg}',
  '#lexQuizHost .lex-quiz::before,#lqFocus .lex-quiz::before{content:"";position:absolute;inset:-1px;border-radius:inherit;padding:1px;pointer-events:none;z-index:0;',
  '  background:conic-gradient(from var(--lq-a),rgba(232,196,126,.14) 0deg,rgba(232,196,126,.6) 38deg,rgba(255,241,208,.95) 56deg,rgba(232,196,126,.52) 74deg,rgba(232,196,126,.14) 118deg,rgba(232,196,126,.14) 206deg,rgba(232,196,126,.4) 246deg,rgba(232,196,126,.14) 290deg);',
  '  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);',
  '  animation:lqRing 10s linear infinite;opacity:.85;transition:opacity .3s}',
  '#lexQuizHost .lex-quiz:hover::before,#lqFocus .lex-quiz::before{opacity:1}',
  '@keyframes lqRing{to{--lq-a:360deg}}',
  /* 머리 — 카드 아이콘 + 금빛 그라데이션 글자 · 숨 쉬는 네온 */
  '.lex-quiz .bk-goal-top{position:relative}',
  '.lex-quiz .bk-goal-top .t{gap:6px;text-shadow:none;animation:lqNeon 3.8s ease-in-out infinite;filter:drop-shadow(0 0 2px rgba(255,220,150,.6)) drop-shadow(0 0 9px rgba(232,196,126,.35))}',
  '.lex-quiz .bk-goal-top .t .lq-ico{width:14px;height:14px;flex:none;color:#f3d79e}',
  '.lex-quiz .bk-goal-top .t .lq-tt{background:linear-gradient(180deg,#fff7de 0%,#f3d79e 48%,#c99a45 100%);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent}',
  '@keyframes lqNeon{0%,100%{filter:drop-shadow(0 0 2px rgba(255,220,150,.6)) drop-shadow(0 0 9px rgba(232,196,126,.35))}50%{filter:drop-shadow(0 0 3px rgba(255,232,178,.9)) drop-shadow(0 0 15px rgba(232,196,126,.55))}}',
  /* 머리 아래 금빛 실선 = 오늘 진행 */
  '.lex-quiz .lq-pbar{position:absolute;left:0;right:0;bottom:-6px;height:2px;border-radius:2px;overflow:hidden;pointer-events:none;background:rgba(255,255,255,.07)}',
  '.lex-quiz .lq-pbar > i{position:absolute;left:0;top:0;bottom:0;border-radius:2px;background:linear-gradient(90deg,#a87d2e,#f3d79e 70%,#fff4d6);box-shadow:0 0 8px rgba(255,214,130,.9)}',
  '.lex-quiz .lq-count b{color:#ffdf9c;text-shadow:0 0 8px rgba(255,214,130,.5)}',
  /* 범위 칩 · 크게 단추 */
  '.lex-quiz .lq-sc{background:rgba(255,255,255,.025);transition:color .2s,background-color .2s,border-color .2s,box-shadow .25s}',
  '.lex-quiz .lq-sc:not(.on):hover{color:#f3dca6;border-color:rgba(232,196,126,.5);box-shadow:0 0 12px -4px rgba(232,196,126,.6)}',
  '.lex-quiz .lq-zoom{background:rgba(255,255,255,.03);border-color:rgba(232,196,126,.3);color:rgba(243,220,166,.8)}',
  '.lex-quiz .lq-zoom:hover{box-shadow:0 0 12px -3px rgba(232,196,126,.7)}',
  /* 머리 줄 — 그룹 칩은 금빛 · 발음기호 */
  '.lex-quiz .lq-meta .lq-tag{color:#ecd39c;background:rgba(232,196,126,.08);border-color:rgba(232,196,126,.3)}',
  '.lex-quiz .lq-ipa{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;font:500 12px/1.1 \'Segoe UI\',\'Noto Sans\',\'Lucida Grande\',\'DejaVu Sans\',\'Arial Unicode MS\',sans-serif;color:rgba(243,220,166,.8);letter-spacing:.01em}',
  '.lex-quiz .lq-ipa:empty{display:none}',
  '.lex-quiz .lq-meta > .lq-ipa + .lq-undo{margin-left:auto}',
  '.lex-quiz .lq-prog b{color:#ffdf9c}',
  '.lex-quiz .lq-undo{border-color:rgba(232,196,126,.28)}',
  '.lex-quiz .lq-undo:hover{background:rgba(232,196,126,.12);border-color:rgba(232,196,126,.55);color:#fff3d1}',
  /* 단어 — 금빛 빛무리 */
  '.lex-quiz .lq-term{color:#fbf6ea;text-shadow:0 0 24px rgba(232,196,126,.22),0 1px 0 rgba(0,0,0,.65)}',
  /* 🔊 발음 — 단어 오른쪽 */
  '.lex-quiz .lq-term{position:relative}',
  '.lex-quiz .lq-term.has-say{padding:0 38px;overflow:visible}',
  '.lex-quiz .lq-say{position:absolute;right:0;top:50%;width:30px;height:30px;margin-top:-15px;box-sizing:border-box;display:grid;place-items:center;padding:0;cursor:pointer;border-radius:50%;',
  '  color:#f3d79e;background:radial-gradient(circle at 50% 30%,rgba(232,196,126,.22),rgba(232,196,126,.05));border:1px solid rgba(232,196,126,.48);',
  '  box-shadow:inset 0 1px 0 rgba(255,236,190,.22),0 0 12px -4px rgba(232,196,126,.6);transition:color .2s,border-color .2s,box-shadow .25s,background-color .2s,transform .12s}',
  '.lex-quiz .lq-say svg{width:15px;height:15px;display:block}',
  '.lex-quiz .lq-say:hover{color:#fff3d1;border-color:#f1d08e;box-shadow:inset 0 1px 0 rgba(255,236,190,.3),0 0 0 3px rgba(232,196,126,.12),0 0 20px -2px rgba(232,196,126,.85)}',
  '.lex-quiz .lq-say:active{transform:scale(.92)}',
  '.lex-quiz .lq-say:focus-visible{outline:2px solid #f3d79e;outline-offset:2px}',
  '.lex-quiz .lq-say.say-on{color:#fff6dc;border-color:#f6dc9e;animation:lqSay 1s ease-out infinite}',
  '@keyframes lqSay{0%{box-shadow:0 0 0 0 rgba(232,196,126,.6),0 0 18px -2px rgba(232,196,126,.85)}100%{box-shadow:0 0 0 12px rgba(232,196,126,0),0 0 18px -2px rgba(232,196,126,.85)}}',
  /* 뜻 칸 — 가려진 동안 빛이 지나감 · 펼치면 왼쪽 금빛 줄 */
  '.lex-quiz .lq-def{border-color:rgba(232,196,126,.22);background:linear-gradient(180deg,rgba(255,255,255,.035),rgba(255,255,255,.012));color:rgba(240,237,230,.44);transition:border-color .25s,background-color .25s,box-shadow .25s,color .25s}',
  '.lex-quiz .lq-def:not(.show):hover{border-color:rgba(232,196,126,.55);color:rgba(243,220,166,.86);box-shadow:inset 0 0 26px -12px rgba(232,196,126,.55)}',
  '.lex-quiz .lq-def:not(.show)::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:linear-gradient(105deg,transparent 38%,rgba(255,236,190,.08) 50%,transparent 62%);background-size:260% 100%;animation:lqVeil 4.4s ease-in-out infinite}',
  '@keyframes lqVeil{0%{background-position:130% 0}60%,100%{background-position:-30% 0}}',
  '.lex-quiz .lq-def.show{background:linear-gradient(180deg,rgba(232,196,126,.085),rgba(232,196,126,.025));border-color:rgba(232,196,126,.36);color:rgba(248,244,235,.95);box-shadow:inset 0 1px 0 rgba(255,236,190,.08),inset 3px 0 0 rgba(232,196,126,.6)}',
  '.lex-quiz .lq-def.show.lq-editing{border-color:rgba(232,196,126,.75);box-shadow:0 0 0 3px rgba(232,196,126,.16),0 0 22px -6px rgba(232,196,126,.6)}',
  '.lex-quiz .lq-pen{border-color:rgba(232,196,126,.3);color:rgba(243,220,166,.75)}',
  /* [정답 보기] · [다음 단어] — 금빛 유리, 올리면 네온 + 빛이 스쳐 지나감 */
  '.lex-quiz .lq-act .lq-show,.lex-quiz .lq-act .lq-next:not(.sub){position:relative;overflow:hidden;color:#f6e3b4;letter-spacing:.02em;',
  '  background:linear-gradient(180deg,rgba(232,196,126,.17),rgba(232,196,126,.05));border-color:rgba(232,196,126,.58);',
  '  box-shadow:inset 0 1px 0 rgba(255,236,190,.2),inset 0 -1px 0 rgba(0,0,0,.35),0 8px 20px -12px rgba(232,196,126,.6);text-shadow:0 0 10px rgba(255,214,130,.45);',
  '  transition:color .25s,border-color .25s,background-color .25s,box-shadow .3s,transform .12s}',
  '.lex-quiz .lq-act .lq-show::after,.lex-quiz .lq-act .lq-next:not(.sub)::after{content:"";position:absolute;top:0;bottom:0;left:-60%;width:42%;pointer-events:none;',
  '  background:linear-gradient(100deg,rgba(255,240,205,0),rgba(255,240,205,.3),rgba(255,240,205,0));transform:skewX(-18deg);transition:left .75s cubic-bezier(.2,.8,.2,1)}',
  '.lex-quiz .lq-act .lq-show:hover,.lex-quiz .lq-act .lq-next:not(.sub):hover{color:#fff4d6;border-color:#f1d08e;',
  '  box-shadow:inset 0 1px 0 rgba(255,236,190,.28),0 0 0 1px rgba(241,208,142,.32),0 0 24px -4px rgba(232,196,126,.72),0 10px 24px -12px rgba(232,196,126,.75)}',
  '.lex-quiz .lq-act .lq-show:hover::after,.lex-quiz .lq-act .lq-next:not(.sub):hover::after{left:125%}',
  '.lex-quiz .lq-act .lq-b:active{transform:scale(.985)}',
  '.lex-quiz .lq-act .lq-b.sub,.lex-quiz .lq-back,.lex-quiz .lq-ecancel{background:rgba(255,255,255,.03);border-color:rgba(255,255,255,.16);color:rgba(240,237,230,.78)}',
  '.lex-quiz .lq-act .lq-b.sub:hover,.lex-quiz .lq-back:hover,.lex-quiz .lq-ecancel:hover{border-color:rgba(232,196,126,.5);color:#fff3d1;box-shadow:0 0 14px -5px rgba(232,196,126,.6)}',
  '.lex-quiz .lq-act .lq-esave{background:linear-gradient(180deg,#f6dfa6,#d9b066);border-color:#f1d08e;color:#1a1306;box-shadow:inset 0 1px 0 rgba(255,248,225,.55),0 0 18px -6px rgba(232,196,126,.8)}',
  '.lex-quiz .lq-act .lq-esave:hover{background:linear-gradient(180deg,#fbe9bd,#e2bd78)}',
  /* 자판 안내 — 작은 금빛 키캡 */
  '.lex-quiz .lq-kbd b{display:inline-block;min-width:8px;padding:0 4px;margin:0 1px;border-radius:4px;font:700 10px/12px \'Pretendard\',sans-serif;color:#f0dcae;background:rgba(232,196,126,.08);border:1px solid rgba(232,196,126,.3);box-shadow:0 1px 0 rgba(0,0,0,.55);text-align:center;vertical-align:1px}',
  '#lqFocus .lq-kbd b{font-size:11.5px;line-height:15px;padding:0 5px}',
  /* 끝 화면 */
  '.lex-quiz .lq-done > b{background:linear-gradient(180deg,#fff7de,#f3d79e 55%,#c99a45);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;filter:drop-shadow(0 0 8px rgba(232,196,126,.4))}',
  '.lex-quiz .lq-addnew,.lex-quiz .lq-tk-go{background:linear-gradient(180deg,#f6dfa6,#d9b066);border-color:#f1d08e;box-shadow:inset 0 1px 0 rgba(255,248,225,.55),0 0 16px -6px rgba(232,196,126,.8);transition:box-shadow .25s,transform .12s}',
  '.lex-quiz .lq-addnew:hover,.lex-quiz .lq-tk-go:hover{background:linear-gradient(180deg,#fbe9bd,#e2bd78);box-shadow:inset 0 1px 0 rgba(255,248,225,.6),0 0 22px -4px rgba(232,196,126,.9)}',
  '.lex-quiz .lq-addnew:active,.lex-quiz .lq-tk-go:active{transform:scale(.97)}',
  '.lex-quiz .lq-more{transition:border-color .2s,color .2s,box-shadow .25s}',
  '.lex-quiz .lq-more:hover{border-color:rgba(232,196,126,.5);color:#fff3d1;box-shadow:0 0 14px -5px rgba(232,196,126,.6)}',
  '.lex-quiz .lq-tk-w:hover{border-color:rgba(232,196,126,.55);box-shadow:0 0 12px -4px rgba(232,196,126,.55)}',
  /* 크게 보기 */
  '#lqFocus .lq-say{width:40px;height:40px;margin-top:-20px}#lqFocus .lq-say svg{width:19px;height:19px}',
  '#lqFocus .lq-term.has-say{padding:0 50px}',
  '#lqFocus .lq-ipa{font-size:14px}',
  '#lqFocus .lq-pbar{bottom:-7px}',
  '@media (max-width:760px){#lqFocus .lq-term.has-say{padding:0 46px}}',
  /* 🎧 듣고 맞히기 (2026-12-14 v14) — 머리의 켬/끔 · 단어 자리의 [다시 듣기] */
  '.lex-quiz .lq-ear{flex:none;cursor:pointer;width:24px;height:24px;box-sizing:border-box;display:grid;place-items:center;padding:0;border-radius:7px;border:1px solid rgba(232,196,126,.3);background:rgba(255,255,255,.03);color:rgba(243,220,166,.72);transition:background-color .15s,color .15s,border-color .15s,box-shadow .25s}',
  '.lex-quiz .lq-ear svg{width:13px;height:13px;display:block}',
  '.lex-quiz .lq-ear:hover{background:rgba(232,196,126,.14);border-color:rgba(232,196,126,.55);color:#f3dca6;box-shadow:0 0 12px -3px rgba(232,196,126,.7)}',
  '.lex-quiz .lq-ear.on{color:#1a1306;background:linear-gradient(180deg,#f6dfa6,#d9b066);border-color:#f1d08e;box-shadow:inset 0 1px 0 rgba(255,248,225,.55),0 0 14px -3px rgba(232,196,126,.85)}',
  '.lex-quiz .lq-ear:focus-visible{outline:2px solid #f3d79e;outline-offset:2px}',
  '#lqFocus .lq-ear{width:30px;height:30px;border-radius:9px}#lqFocus .lq-ear svg{width:16px;height:16px}',
  '.lex-quiz .lq-meta .lq-eartag{color:#1a1306;background:linear-gradient(180deg,#f6dfa6,#d9b066);border-color:#f1d08e}',
  '.lex-quiz .lq-term.lq-earq{overflow:visible}',
  '.lex-quiz .lq-earb{display:inline-flex;align-items:center;gap:8px;height:38px;box-sizing:border-box;padding:0 14px 0 12px;cursor:pointer;border-radius:999px;',
  '  font:700 13px/1 \'Pretendard\',sans-serif;letter-spacing:.02em;color:#f6e3b4;text-shadow:0 0 10px rgba(255,214,130,.45);',
  '  background:linear-gradient(180deg,rgba(232,196,126,.2),rgba(232,196,126,.06));border:1px solid rgba(232,196,126,.6);',
  '  box-shadow:inset 0 1px 0 rgba(255,236,190,.22),0 0 18px -6px rgba(232,196,126,.75);transition:color .2s,border-color .2s,box-shadow .25s,transform .12s}',
  '.lex-quiz .lq-earb svg{width:17px;height:17px;display:block;flex:none}',
  '.lex-quiz .lq-earb kbd{font:700 10px/14px \'Pretendard\',sans-serif;padding:0 5px;border-radius:4px;color:#f0dcae;background:rgba(0,0,0,.25);border:1px solid rgba(232,196,126,.35)}',
  '.lex-quiz .lq-earb:hover{color:#fff4d6;border-color:#f1d08e;box-shadow:inset 0 1px 0 rgba(255,236,190,.3),0 0 0 3px rgba(232,196,126,.12),0 0 24px -3px rgba(232,196,126,.85)}',
  '.lex-quiz .lq-earb:active{transform:scale(.96)}',
  '.lex-quiz .lq-earb:focus-visible{outline:2px solid #f3d79e;outline-offset:2px}',
  '.lex-quiz .lq-earb.say-on{color:#fff6dc;border-color:#f6dc9e;animation:lqSay 1s ease-out infinite}',
  '.lex-quiz .lq-earb.lq-in{animation:lqEarIn .45s cubic-bezier(.22,1,.36,1)}',
  '.lex-quiz .lq-earb.lq-in.say-on{animation:lqSay 1s ease-out infinite}',
  '@keyframes lqEarIn{from{opacity:0;transform:translateY(4px) scale(.96)}to{opacity:1;transform:none}}',
  '#lqFocus .lq-earb{height:52px;padding:0 22px 0 18px;gap:10px;font-size:17px}#lqFocus .lq-earb svg{width:22px;height:22px}#lqFocus .lq-earb kbd{font-size:12px;line-height:17px}',
  '@media (prefers-reduced-motion:reduce){.lex-quiz .lq-earb.say-on,.lex-quiz .lq-earb.lq-in{animation:none}}',
  /* ✎ 받아쓰기 (2026-12-14 v15) — 뜻 칸 안의 입력 칸 · 결과 */
  '.lex-quiz .lq-def.lq-dx{cursor:text;border-style:dashed}',
  '.lex-quiz .lq-def.lq-dx::after{display:none}',
  '.lex-quiz .lq-dx .lq-dsc{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;text-align:center;overflow:hidden}',
  '.lex-quiz .lq-dxl{font:600 11.5px/1.25 \'Pretendard\',sans-serif;color:rgba(243,220,166,.78);letter-spacing:.01em}',
  '.lex-quiz .lq-dxi{width:min(280px,88%);height:38px;box-sizing:border-box;padding:0 14px;margin:0;border-radius:10px;border:1px solid rgba(232,196,126,.45);background:rgba(0,0,0,.35);',
  '  color:#fbf6ea;font:600 17px/1 \'Segoe UI\',\'Pretendard\',sans-serif;letter-spacing:.04em;text-align:center;outline:none;caret-color:#f3d79e;transition:border-color .2s,box-shadow .25s,background-color .2s}',
  '.lex-quiz .lq-dxi::placeholder{color:rgba(240,237,230,.32);font-weight:500;font-size:13px;letter-spacing:0}',
  '.lex-quiz .lq-dxi:hover{border-color:rgba(232,196,126,.68)}',
  '.lex-quiz .lq-dxi:focus{border-color:#f1d08e;background:rgba(0,0,0,.45);box-shadow:0 0 0 3px rgba(232,196,126,.16),0 0 20px -4px rgba(232,196,126,.7)}',
  '#lqFocus .lq-dxi{width:min(420px,88%);height:54px;font-size:24px;border-radius:12px}#lqFocus .lq-dxl{font-size:14px}#lqFocus .lq-dx .lq-dsc{gap:12px}',
  '@media (max-width:760px){.lex-quiz .lq-dxi{height:36px;font-size:16px}}',
  '.lex-quiz .lq-term .lq-dxok{color:#c9f7d6;text-shadow:0 0 22px rgba(95,216,138,.55),0 1px 0 rgba(0,0,0,.65)}',
  '.lex-quiz .lq-dxm{color:#ff9a90;font-weight:inherit;text-decoration:underline wavy rgba(255,120,110,.95);text-decoration-thickness:1.5px;text-underline-offset:5px}',
  '.lex-quiz .lq-meta .lq-dxt{flex:0 1 auto;min-width:0;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.lex-quiz .lq-meta .lq-dxt.ok{color:#0f2a18;background:linear-gradient(180deg,#b6f3c8,#62d68c);border-color:#8fe6ad}',
  '.lex-quiz .lq-meta .lq-dxt.no{color:#ffe0dc;background:rgba(255,107,107,.12);border-color:rgba(255,107,107,.5)}',
  '.lex-quiz .lq-dxt .lq-dxw{color:#ff8a80;font-weight:800;text-decoration:line-through}',
  /* 이번 주 받아쓰기에서 틀린 단어 (v16) */
  '.lex-quiz .lq-dxwk .lq-dxk{color:rgba(243,220,166,.85)}',
  '.lex-quiz .lq-tk-w.lq-dxc{font-family:\'Segoe UI\',\'Pretendard\',sans-serif;letter-spacing:.02em}',
  '.lex-quiz .lq-tk-w.lq-dxc::before{background:#7fbef5}',
  '.lex-quiz .lq-tk-w.lq-dxc .lq-dxm{text-underline-offset:3px;text-decoration-thickness:1px}',
  /* 칩 속 단어는 한 덩어리(칩의 flex 간격이 글자 사이에 끼지 않게) · '.lq-done b' 의 큰 글씨 · 줄바꿈을 받지 않게 */
  '.lex-quiz .lq-dxc .lq-dxcw{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.lex-quiz .lq-done .lq-dxc b.lq-dxm{display:inline;font-size:inherit;margin:0;color:#ff9a90}',
  /* 헷갈린 단어와 함께(.two)면 받아쓰기 칩은 한 줄 — 칩이 줄어들고 '+n' 은 늘 보이게 */
  '.lex-quiz .lq-done.two .lq-dxwk .lq-tk-list{flex-wrap:nowrap}.lex-quiz .lq-done.two .lq-dxwk .lq-tk-w{flex:0 1 auto;min-width:0}.lex-quiz .lq-done .lq-tk-more{flex:none}',
  '#lqFocus .lq-done.two .lq-dxwk .lq-tk-list{flex-wrap:wrap}',
  /* 단추 줄 — [헷갈린 · 받아쓰기 다시] [더 보기] 를 한 묶음으로 가운데(한 줄에 들어가면 나란히, 아니면 다음 줄 가운데) */
  '.lex-quiz .lq-done.has-tk .lq-more{margin:0}',
  '.lex-quiz .lq-tk-w.lq-dxc.fx{opacity:.62}.lex-quiz .lq-tk-w.lq-dxc.fx::before{background:#5fd88a}.lex-quiz .lq-tk-w.lq-dxc i{font-style:normal;color:#5fd88a}',
  '.lex-quiz .lq-done.two .lq-tk{margin-top:6px}.lex-quiz .lq-done.two .lq-tk-h{margin-bottom:4px}.lex-quiz .lq-done.two .lq-tk-list{max-height:26px}.lex-quiz .lq-done.two .lq-done-btns{margin-top:7px}',
  '#lqFocus .lq-done.two .lq-tk-list{max-height:none}#lqFocus .lq-done.two .lq-tk{margin-top:14px}',
  '.lex-quiz .lq-dx-go{cursor:pointer;font:700 12px \'Pretendard\',sans-serif;padding:7px 12px;border-radius:9px;color:#0f2238;background:linear-gradient(180deg,#bfe0ff,#7fbef5);border:1px solid #a9d3fb;box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 0 16px -6px rgba(127,190,245,.8);transition:box-shadow .25s,transform .12s}',
  '.lex-quiz .lq-dx-go:hover{box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 0 22px -4px rgba(127,190,245,.95)}.lex-quiz .lq-dx-go:active{transform:scale(.97)}',
  '#lqFocus .lq-dx-go{font-size:13.5px;padding:9px 16px}',
  '@media (prefers-reduced-motion:reduce){#lexQuizHost .lex-quiz::before,#lqFocus .lex-quiz::before,.lex-quiz .bk-goal-top .t,.lex-quiz .lq-def:not(.show)::after,.lex-quiz .lq-say.say-on{animation:none}',
  '  .lex-quiz .lq-act .lq-show::after,.lex-quiz .lq-act .lq-next:not(.sub)::after{transition:none}}',

  /* 단어 보드 */
  /* V-4: 칸 높이를 내용에 맞춘다. 세 칸은 가장 긴 칸에 맞춰 같은 높이(최소 420px · 최대 1100px — 넘치면 칸 안에서 스크롤).
     휴대폰(900px 이하)은 nn-style.css 의 원래 규칙(340px ~ 70vh)을 그대로 쓴다. */
  '@media (min-width:901px){',
  '#lexicon-editor-layout:not(.editing){height:auto!important;max-height:none!important}',
  '#lexicon-editor-layout:not(.editing) .editor-sidebar{height:auto!important;max-height:none!important;overflow:visible!important}',
  '#lexicon-editor-layout:not(.editing) #lexicon-sidebar-list{height:auto!important;max-height:none!important;align-items:stretch!important}',
  '#lexicon-editor-layout:not(.editing) #lexicon-sidebar-list > .note-group{height:auto!important;min-height:420px!important;max-height:1100px!important}',
  '#lexicon-editor-layout:not(.editing) .nnsb-side{display:none!important}',
  '}',
  '#lexicon-editor-layout:not(.editing) #lexicon-sidebar-list > .note-group > .note-group-body{min-height:0!important}',
  /* 2026-12-01 고침 — 한 칸의 단어가 많아 칸 안에 스크롤이 생기면(본문 높이가 정해지면) 그리드의 auto 줄이 늘어날 자리가 없다며
     최소 크기(카드 min-height 96px)에 머물렀다. 그래서 단어 · 뜻을 길게 써도 카드가 안 늘고 글이 아래 카드 뒤로 숨었다
     (회장님: "경제 관련 단어 25개쯤부터 이름 칸 · 설명 칸이 안 늘어나 쓴 글이 다른 단어 뒤로 숨는다").
     줄 높이를 그 줄의 가장 긴 카드(max-content)로 — 칸 높이와 상관없이 카드가 글만큼 자란다. */
  '#lexicon-editor-layout:not(.editing) #lexicon-sidebar-list .note-group-body,#lexicon-sidebar-list .lex-chunk-body,#lexicon-editor-layout:not(.editing) .note-ungrouped{grid-auto-rows:max-content!important}',
  /* 정렬 줄의 왼쪽 끝 = LOOK UP 칸 안쪽 글자 줄(테두리 1 + 안쪽 여백 20 · 휴대폰 1 + 13) — 2026-11-30 '정렬'이 왼쪽으로 튀어나와 보이던 것 */
  '#lxBar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;margin:0 0 12px;padding:0 21px;font:600 12px \'Pretendard\',sans-serif;color:rgba(240,237,230,.55)}',
  '#lxBar .lx-opts{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px}',
  '#lxBar .lx-g{display:inline-flex;align-items:center;gap:4px}',
  '#lxBar .lx-n{margin-left:auto}',
  /* 내 단어 찾기 — 2026-12-01: 정렬 줄 오른쪽 → LOOK UP 과 단어 목록 사이 가운데의 긴 칸(회장님: "룩업 섹션에 붙어 있어 부자연스럽다").
     2026-12-02 다시(회장님: "룩업과 간격을 더 두어 구분되게 · 구글이나 네이버 검색창처럼 심플하면서도 명확하게"):
       · 자리 — LOOK UP 과는 64px 로 넉넉히 떼고, 아래 정렬 줄에는 18px 로 붙인다. 가까운 것끼리 한 덩어리로 보이므로
         찾기 칸이 'LOOK UP 의 꼬리'가 아니라 '내 단어 목록의 머리'로 읽힌다. 양옆 가는 선은 걷었다(간격이 경계 역할).
       · 모양 — 불투명한 한 장의 알약(높이 52 · 끝 둥글게) · 왼쪽 돋보기 · 16px 글자 · 옅은 그림자. 배경 그림이 밝든 어둡든
         비쳐 보이지 않아 또렷하다. 누르면 금빛 테두리 + 얇은 고리. 지우기(✕)는 동그란 단추. */
  '#lxFindRow{display:flex;align-items:center;justify-content:center;margin:64px 0 18px;padding:0 21px}',
  /* 찾기 칸이 들어온 만큼 정렬 줄 ~ 세 칸 사이는 조금 좁힌다(정렬 줄이 목록의 머리처럼 보이게) */
  '#lxFindRow ~ #lexicon-editor-layout:not(.editing){margin-top:14px!important}',
  '.lx-find{flex:0 1 640px;min-width:0;display:flex;align-items:center;gap:12px;height:52px;box-sizing:border-box;padding:0 8px 0 20px;border-radius:999px;cursor:text;',
  '  background:#1c1c20;border:1px solid rgba(255,255,255,.16);box-shadow:0 2px 10px rgba(0,0,0,.45);transition:border-color .18s,box-shadow .18s}',
  '.lx-find:hover{border-color:rgba(255,255,255,.28);box-shadow:0 3px 14px rgba(0,0,0,.55)}',
  '.lx-find:focus-within{border-color:#e8c47e;box-shadow:0 0 0 3px rgba(232,196,126,.2),0 3px 14px rgba(0,0,0,.55)}',
  '.lx-find svg{flex:none;width:20px;height:20px;color:rgba(240,237,230,.6);transition:color .18s}',
  '.lx-find:focus-within svg,.lx-find.has svg{color:#e8c47e}',
  '.lx-find input{flex:1;min-width:0;height:100%;background:transparent;border:0;outline:0;padding:0;color:#f3f0ea;font:500 16px/1.2 \'Pretendard\',sans-serif;letter-spacing:-.005em}',
  '.lx-find input::placeholder{color:rgba(240,237,230,.45);font-weight:400}',
  '.lx-find input::-webkit-search-cancel-button{display:none}',
  '.lx-find .lx-qx{flex:none;cursor:pointer;width:36px;height:36px;display:grid;place-items:center;border:0;background:transparent;padding:0;border-radius:50%;color:rgba(240,237,230,.62);font:600 14px/1 \'Pretendard\',sans-serif;transition:background-color .15s,color .15s}',
  '.lx-find .lx-qx:hover{background:rgba(255,255,255,.1);color:#fff}',
  '.lx-find .lx-qx[hidden]{display:none}',
  '.lx-find kbd{flex:none;margin-right:12px;min-width:22px;height:22px;box-sizing:border-box;display:grid;place-items:center;padding:0 6px;border-radius:6px;font:600 11.5px/1 \'Pretendard\',sans-serif;border:1px solid rgba(255,255,255,.2);color:rgba(240,237,230,.45)}',
  '.lx-find:focus-within kbd,.lx-find.has kbd{display:none}',
  '#lxBar .lx-n b{color:#e8c47e;font-weight:800}',
  /* 거르는 중이면 목록 바로 위에 금빛 알약 — 단어가 '사라진' 게 아니라 걸러진 것임이 바로 보이게 (2026-12-01) */
  '#lxBar .lx-fpill{display:inline-flex;align-items:center;gap:6px;padding:3px 4px 3px 11px;border-radius:999px;background:rgba(232,196,126,.12);',
  '  box-shadow:inset 0 0 0 1px rgba(232,196,126,.5);color:rgba(245,236,214,.92);white-space:nowrap}',
  '#lxBar .lx-fpill .lx-ft{white-space:nowrap}',
  '#lxBar .lx-fpill .lx-fq{max-width:140px;overflow:hidden;text-overflow:ellipsis;color:#f3dca6;font-weight:700}',
  '#lxBar .lx-fall{cursor:pointer;font:700 11.5px/1 \'Pretendard\',sans-serif;padding:5px 10px;border-radius:999px;border:0;background:#e8c47e;color:#14120f}',
  '#lxBar .lx-fall:hover{background:#f3d79e}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) #lxBar .lx-fpill{background:rgba(138,106,36,.1);box-shadow:inset 0 0 0 1px rgba(138,106,36,.45);color:#3d3a33}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) #lxBar .lx-fpill .lx-fq{color:#8a6a24}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) #lxBar .lx-fall{background:#8a6a24;color:#fff}',
  '.lx-find.has{border-color:rgba(232,196,126,.6)}',
  /* 찾는 동안: 새 단어 추가 단추 · 빈 칸 안내는 숨기고, 맞는 단어가 없는 칸에는 한 줄 안내 */
  '#lexicon-sidebar-list.lx-srch .kanban-add-btn,#lexicon-sidebar-list.lx-srch .note-group-empty{display:none!important}',
  /* 칸 맨 위의 추가 단추 — 아래 것과 같은 모양 · 위쪽 여백 대신 아래 여백 (2026-12-02) */
  '#lexicon-sidebar-list .kanban-add-btn.lx-add-top{margin-top:0!important;margin-bottom:10px!important}',
  /* 겹치는 단어 알림 (2026-12-08 §0-AT) — 단어 칸에 적은 말이 이미 내 사전에 있으면 카드 안에 한 줄 */
  '.lex-card .lx-dup{margin:8px 0 0;padding:8px 10px 9px;border-radius:9px;background:#fff7e6;border:1px solid #f0c674;font:500 12px/1.5 \'Pretendard\',sans-serif;color:#6b4e12}',
  '.lex-card .lx-dup b{color:#8a5a00;font-weight:800}',
  '.lex-card .lx-dup .lxd-a{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}',
  '.lex-card .lx-dup button{cursor:pointer;font:700 11px/1 \'Pretendard\',sans-serif;padding:5px 9px;border-radius:999px;border:1px solid #e0b04a;background:#fff;color:#7a5200}',
  '.lex-card .lx-dup button:hover{background:#ffeec8}',
  '.lex-card .lx-dup button[data-xd="del"]{border-color:#e7a4a0;color:#a33a32}',
  '.lex-card .lx-dup button[data-xd="del"]:hover{background:#ffe9e7}',
  '.lex-card .lx-dup button[data-xd="ok"]{border-color:rgba(0,0,0,.14);color:#6b6b72}',
  '#lexicon-sidebar-list.lx-srch .note-group.lx-none > .note-group-body::before{content:\'이 칸에는 찾는 단어가 없어요\';display:block;padding:14px 4px;font:500 12px/1.5 \'Pretendard\',sans-serif;color:rgba(20,18,15,.38)}',
  /* 첫 화면만 모드(기본) — 흰 알약. 배경 그림 위에서도 구글 검색창처럼 또렷하게 */
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .lx-find{background:#fff;border-color:rgba(20,18,15,.14);box-shadow:0 1px 2px rgba(20,18,15,.06),0 4px 16px -4px rgba(20,18,15,.18)}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .lx-find:hover{border-color:rgba(20,18,15,.22);box-shadow:0 1px 3px rgba(20,18,15,.08),0 6px 20px -4px rgba(20,18,15,.24)}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .lx-find:focus-within{border-color:#8a6a24;box-shadow:0 0 0 3px rgba(138,106,36,.16),0 6px 20px -4px rgba(20,18,15,.22)}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .lx-find.has{border-color:rgba(138,106,36,.6)}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .lx-find svg{color:#6f6a5f}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .lx-find:focus-within svg,html.nn-bgmode-hero:not(.nn-bgscroll-dark) .lx-find.has svg{color:#8a6a24}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .lx-find input{color:#1f1d1a}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .lx-find input::placeholder{color:#8f897d}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .lx-find kbd{border-color:rgba(20,18,15,.16);background:#f7f5f0;color:#8f897d}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .lx-find .lx-qx{color:#6f6a5f}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .lx-find .lx-qx:hover{background:rgba(20,18,15,.07);color:#1f1d1a}',
  '@media (max-width:760px){#lxBar{padding:0 14px}#lxFindRow{margin:40px 0 14px;padding:0}.lx-find{flex:1 1 100%;height:48px;gap:10px;padding-left:16px}.lx-find input{font-size:16px}.lx-find kbd{display:none}}',
  '#lxBar button{cursor:pointer;font:600 12px \'Pretendard\',sans-serif;padding:5px 10px;border-radius:7px;color:rgba(240,237,230,.72);background:transparent;border:1px solid rgba(255,255,255,.14)}',
  '#lxBar button.on{color:#14120f;background:#e0dcd2;border-color:#e0dcd2}',
  '#lxBar .lx-n{color:rgba(240,237,230,.5);white-space:nowrap}',
  '#lkMine{margin:8px 2px 0;font:600 12.5px \'Pretendard\',sans-serif;color:rgba(240,237,230,.72);cursor:pointer}',
  '#lkMine b{color:#e8c47e}',
  '#lkMine[hidden]{display:none}',
  /* 거르기는 두 보기에서 똑같이 — 목록 보기의 display:flex!important(아이디 선택자)보다 세게 (2026-11-26) */
  '.lex-card.lx-hide,#lexicon-sidebar-list .lex-card.lx-hide,#lexicon-sidebar-list.lx-list .lex-card.lx-hide{display:none!important}',
  '#lxFlt{display:flex;align-items:center;gap:8px 12px;flex-wrap:wrap;margin:-4px 0 12px;padding:8px 10px 8px 14px;border-radius:10px;',
  '  background:rgba(232,196,126,.10);border:1px solid rgba(232,196,126,.45);font:600 12.5px/1.5 \'Pretendard\',sans-serif;color:rgba(240,237,230,.86)}',
  '#lxFlt b{color:#e8c47e;font-weight:800}',
  '#lxFlt .lx-flt-x{margin-left:auto;cursor:pointer;font:700 12px \'Pretendard\',sans-serif;padding:5px 12px;border-radius:999px;',
  '  border:1px solid rgba(232,196,126,.6);background:transparent;color:#e8c47e;white-space:nowrap}',
  '#lxFlt .lx-flt-x:hover{background:rgba(232,196,126,.18);color:#fff}',
  '#lxFlt .lx-flt-lk{margin-left:auto;cursor:pointer;font:700 12px \'Pretendard\',sans-serif;padding:5px 12px;border-radius:999px;border:1px solid #e8c47e;background:#e8c47e;color:#14120f;white-space:nowrap}',
  '#lxFlt .lx-flt-lk:hover{background:#f3d79e}',
  '#lxFlt .lx-flt-lk + .lx-flt-x{margin-left:0}',
  '#lxFlt[hidden]{display:none}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) #lxFlt{background:rgba(201,169,110,.14);border-color:rgba(160,120,50,.45);color:#3d3a33}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) #lxFlt b,html.nn-bgmode-hero:not(.nn-bgscroll-dark) #lxFlt .lx-flt-x{color:#8a6420}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) #lxFlt .lx-flt-x{border-color:rgba(138,100,32,.55)}',
  '.lex-card.lx-hit{box-shadow:0 0 0 2px rgba(232,196,126,.75)!important}',
  /* 목록 보기 — 한 줄에 단어와 뜻 */
  /* 2026-11-26 고침: 칸 폭을 1fr 로 두면 한 줄로 줄인(nowrap) 긴 뜻의 글자 폭만큼 칸이 넓어져
     와신상담 · 좌고우면처럼 긴 뜻이 있는 그룹 전체가 오른쪽으로 넘쳐 잘렸다(2,400px 넘게) → minmax(0,1fr) + 카드 min-width:0 */
  '#lexicon-sidebar-list.lx-list .note-group-body,#lexicon-sidebar-list.lx-list .note-ungrouped{grid-template-columns:minmax(0,1fr)!important;gap:6px!important}',
  '#lexicon-sidebar-list.lx-list .lex-card{display:flex!important;flex-direction:row!important;align-items:baseline;gap:10px;padding:8px 34px 8px 12px!important;min-height:0!important;min-width:0;max-width:100%;box-sizing:border-box}',
  '#lexicon-sidebar-list.lx-list .lex-card .lex-term{flex:0 0 auto;max-width:45%;font-size:13.5px!important;margin:0!important}',
  '#lexicon-sidebar-list.lx-list .lex-card .lex-def{flex:1 1 auto;min-width:0;margin:0!important;font-size:12.5px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '#lexicon-sidebar-list.lx-list .lex-card .lex-def:focus{white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:anywhere}',
  /* 뜻을 눌러 고칠 때는 뜻이 단어 아래 줄로 내려가 카드 폭을 다 쓴다(좁은 오른쪽 기둥에 갇히지 않게) */
  '#lexicon-sidebar-list.lx-list .lex-card:has(> .lex-def:focus){flex-wrap:wrap;row-gap:5px}',
  '#lexicon-sidebar-list.lx-list .lex-card > .lex-def:focus{flex:1 0 100%}',
  /* 오늘 넣은 단어 — 단어 옆 작은 today (2026-11-26) */
  '.lx-today{display:inline-flex;align-items:center;flex:0 0 auto;align-self:center;box-sizing:border-box;',
  '  font:800 9.5px/1 \'Pretendard\',sans-serif;letter-spacing:.05em;color:#e0527a;background:#fff0f4;',
  '  border:1px solid rgba(224,82,122,.28);border-radius:999px;padding:3px 7px 3px;white-space:nowrap;',
  '  pointer-events:none;user-select:none;-webkit-user-select:none}',
  /* 카드 보기: today 는 단어 바로 옆 — 자리가 모자라면(오른쪽 위 ○ 단추와 겹칠 것 같으면) 단어 아래로 내려간다. 뜻은 늘 그다음 줄 전체 폭 */
  '#lexicon-sidebar-list:not(.lx-list) .lex-card.lx-new{flex-direction:row;flex-wrap:wrap;align-items:center;align-content:flex-start;column-gap:6px;row-gap:6px}',
  '#lexicon-sidebar-list:not(.lx-list) .lex-card.lx-new > .lex-term{flex:0 1 auto;min-width:0;max-width:100%}',
  '#lexicon-sidebar-list:not(.lx-list) .lex-card.lx-new > .lx-today{margin-right:30px}',
  '#lexicon-sidebar-list:not(.lx-list) .lex-card.lx-new > .lex-def{flex:1 0 100%;min-width:0}',
  '#lexicon-sidebar-list.lx-list .lex-card .lx-today{margin:0 -2px}',
  '#lexicon-sidebar-list.lx-list .lex-card .lex-actions{top:50%!important;transform:translateY(-50%)}',
  '#lexicon-sidebar-list.lx-list .lex-card .lex-mem{display:none}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) #lxBar button.on{color:#fff;background:#3d3a33;border-color:#3d3a33}',
  /* 밝은 배경(종이 모드)에서 정렬 줄 글자가 거의 안 보이던 것 — 잉크색으로 (2026-12-01) */
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) #lxBar{color:rgba(43,41,37,.62)}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) #lxBar button:not(.on){color:rgba(43,41,37,.78);border-color:rgba(20,18,15,.2);background:rgba(255,255,255,.35)}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) #lxBar .lx-n{color:rgba(43,41,37,.62)}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) #lxBar .lx-n b{color:#8a6a24}',

  /* ④ 칸 펼쳐보기 (2026-12-01) — 제목 바로 오른쪽 단추. 이름이 남는 폭을 다 차지하던 것(flex:1)을 풀어
     단추가 제목에 붙고, 개수 · +토글 은 그대로 오른쪽 끝 */
  '#lexicon-sidebar-list > .note-group > .note-group-header{container-type:inline-size}',
  '#lexicon-sidebar-list > .note-group > .note-group-header > .note-group-name{flex:0 1 auto!important}',
  '.lx-xp{flex:0 0 auto;display:inline-flex;align-items:center;gap:5px;height:24px;margin:0 auto 0 0;padding:0 10px 0 8px;box-sizing:border-box;cursor:pointer;',
  '  border-radius:999px;border:1px solid rgba(20,18,15,.13);background:rgba(255,255,255,.92);color:#4a463e;font:700 11.5px/1 \'Pretendard\',sans-serif;',
  '  letter-spacing:-.01em;white-space:nowrap;box-shadow:0 1px 2px rgba(20,18,15,.06);',
  '  transition:background-color .2s,border-color .2s,color .2s,box-shadow .25s,transform .25s cubic-bezier(.2,.8,.2,1)}',
  '.lx-xp svg{width:12px;height:12px;flex:none;transition:transform .35s cubic-bezier(.2,.8,.2,1)}',
  '.lx-xp:hover{border-color:rgba(20,18,15,.3);background:#fff;color:#14120f;box-shadow:0 4px 12px -2px rgba(20,18,15,.16);transform:translateY(-1px)}',
  '.lx-xp:hover svg{transform:scale(1.14)}',
  '.lx-xp:active{transform:translateY(0) scale(.97)}',
  '.lx-xp:focus-visible{outline:2px solid rgba(201,162,95,.85);outline-offset:2px}',
  '.lx-xp.on{background:#1f1d1a;border-color:#1f1d1a;color:#f6f2ea;box-shadow:0 4px 12px -4px rgba(20,18,15,.45)}',
  '.lx-xp.on:hover{background:#000;border-color:#000;color:#fff}',
  /* 좁은 칸(창이 좁을 때 세 칸 각각)에서는 아이콘만 */
  '@container (max-width:296px){.lx-xp .lx-xp-t{display:none}.lx-xp{padding:0 7px;gap:0}}',
  /* 펼친 모습 — 고른 칸이 세 칸 자리 전체(바깥 테두리)를 쓰고 나머지는 숨는다 */
  '#lexicon-sidebar-list.lx-xpd > .note-group:not(.lx-xp-on):not(.lx-xp-ghost),#lexicon-sidebar-list.lx-xpd > .note-ungrouped{display:none!important}',
  '#lexicon-editor-layout:not(.editing) #lexicon-sidebar-list.lx-xpd > .note-group.lx-xp-on{grid-column:1/-1!important;max-height:none!important;min-height:420px!important;overflow:visible!important}',
  '#lexicon-editor-layout:not(.editing) #lexicon-sidebar-list.lx-xpd > .note-group.lx-xp-on > .note-group-body{overflow:visible!important;grid-template-columns:repeat(auto-fill,minmax(168px,1fr))!important;gap:12px!important}',
  '#lexicon-editor-layout:not(.editing) #lexicon-sidebar-list.lx-xpd.lx-list > .note-group.lx-xp-on > .note-group-body{grid-template-columns:repeat(auto-fill,minmax(330px,1fr))!important;gap:6px 14px!important}',
  '#lexicon-sidebar-list.lx-xpd > .note-group.lx-xp-on.collapsed > .note-group-body{display:grid!important}',
  '#lexicon-sidebar-list.lx-xpd > .note-group.lx-xp-on > .note-group-header .note-group-arrow{display:none!important}',
  /* 펼친 칸의 머리는 내려도 메뉴 띠 아래에 붙어 있다 — '돌아가기'가 늘 손 닿는 곳에 */
  '#lexicon-editor-layout:not(.editing) #lexicon-sidebar-list.lx-xpd > .note-group.lx-xp-on > .note-group-header{position:sticky;top:calc(var(--nn-nav-h,52px) + 10px);z-index:6;',
  '  box-shadow:0 10px 22px -16px rgba(20,18,15,.55)!important}',
  '#lexicon-editor-layout.lx-xpd-on:not(.editing) .editor-sidebar,#lexicon-editor-layout.lx-xpd-on:not(.editing) #lexicon-sidebar-list{overflow:visible!important}',
  '@media (max-width:900px){#lexicon-editor-layout:not(.editing) #lexicon-sidebar-list.lx-xpd > .note-group.lx-xp-on{min-height:340px!important}}',
  /* 펼치고 접는 동안만 — 흰 판(shell)이 옛 자리에서 새 자리로 커지고/줄고, 다른 칸의 사본(ghost)은 그 아래에서 사라진다 */
  '#lexicon-sidebar-list.lx-xp-run{position:relative!important;overflow-anchor:none;align-content:start!important}',
  '#lexicon-sidebar-list > .lx-xp-shell{position:absolute;z-index:2;pointer-events:none;box-sizing:border-box;background:#fff;border:1px solid rgba(0,0,0,.08);border-radius:12px;box-shadow:0 6px 20px rgba(0,0,0,.25)}',
  '#lexicon-sidebar-list > .note-group.lx-xp-ghost{pointer-events:none!important;transform-origin:50% 30%}',
  '#lexicon-sidebar-list > .note-group.lx-xp-gbody{background:transparent!important;border-color:transparent!important;box-shadow:none!important}',
  '#lexicon-sidebar-list > .note-group.lx-xp-ghost .lex-card{transition:none!important}',
  '#lexicon-editor-layout:not(.editing) #lexicon-sidebar-list > .note-group.lx-xp-anim{position:relative;z-index:4;overflow:visible!important;min-width:0!important;background:transparent!important;border-color:transparent!important;box-shadow:none!important}',
  '#lexicon-sidebar-list > .note-group.lx-xp-anim > .note-group-header{will-change:transform,width}',
  /* 펼친 칸에서 찾는 말이 다른 칸에만 있을 때 */
  '#lxFlt .lx-flt-all{margin-left:auto;cursor:pointer;font:700 12px \'Pretendard\',sans-serif;padding:5px 12px;border-radius:999px;border:1px solid #e8c47e;background:#e8c47e;color:#14120f;white-space:nowrap}',
  '#lxFlt .lx-flt-all:hover{background:#f3d79e}',
  '#lxFlt .lx-flt-all + .lx-flt-x{margin-left:0}',
  '#lxBar .lx-n .lx-n-o{color:rgba(240,237,230,.42);font-weight:600}',
  'html.nn-bgmode-hero:not(.nn-bgscroll-dark) #lxBar .lx-n .lx-n-o{color:rgba(43,41,37,.45)}'
  ].join('\n');
  function injectCss(){
    if (document.getElementById('nnSrsCss')) return;
    var st = document.createElement('style'); st.id = 'nnSrsCss'; st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  var state = { cur: null, shown: false, practice: false, at: 0 };
  function groupsTop(){
    var k = KN(); return ((k && k.groups && k.groups.lexicon) || []).filter(function(g){ return !g.parentId; });
  }
  function gname(id){
    var gs = groupsTop();
    for (var i = 0; i < gs.length; i++) if (gs[i].id === id) return String(gs[i].name || '').replace(/\s*[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}️]+\s*$/u, '').trim();
    return '';
  }
  /* 🔊 퀴즈의 영어 발음 (2026-12-10 · nn-say) — 읽을 영어(없으면 '') · 지금 카드 읽기 · 발음기호 채우기 */
  function sayWord(n){ var S = window.__nnSay; try { return (n && S && S.can && S.can()) ? S.word(n.title) : ''; } catch(e) { return ''; } }
  function sayCur(){
    var S = window.__nnSay, w = sayWord(state.cur); if (!S || !w) return false;
    var host = document.getElementById(focusOn ? 'lqFocusHost' : 'lexQuizHost');
    var b = host && (host.querySelector('.lq-earb') || host.querySelector('.lq-say'));
    S.say(w, { btn: b || null });
    return true;
  }
  function fillIpa(host){
    var S = window.__nnSay; if (!S || !host || !S.prefetch) return;
    host.querySelectorAll('.lq-ipa[data-w]').forEach(function(el){
      if (el.textContent) return;
      var w = el.getAttribute('data-w');
      S.prefetch(w).then(function(){
        var ip = S.ipa(w); if (!ip) return;
        document.querySelectorAll('.lq-ipa[data-w]').forEach(function(x){ if (x.getAttribute('data-w') === w && !x.textContent) x.textContent = ip; });
      });
    });
  }
  var lastAutoId = '';
  function autoSay(){
    var S = window.__nnSay, n = state.cur;
    state.sayNext = false;
    if (!S || !n || !S.pref || !S.pref().auto || lastAutoId === n.id || lastEarId === n.id || !sayWord(n)) return;
    var pane = document.getElementById('page-lexicon');
    if (!focusOn && (!pane || !pane.offsetParent)) return;
    lastAutoId = n.id;
    setTimeout(function(){ if (state.cur === n) sayCur(); }, 160);
  }

  /* 🎧 듣고 맞히기 (2026-12-14 v14) — 영어 단어를 글자 대신 소리로 묻는다. 이 기기에만 기억 */
  var EAR_KEY = 'nn_srs_ear_v1';
  var EAR_SVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.6 10.2V8.4a5.4 5.4 0 0 1 10.8 0v1.8"/><rect x="2" y="9.4" width="3.1" height="4.6" rx="1.1"/><rect x="10.9" y="9.4" width="3.1" height="4.6" rx="1.1"/></svg>';
  function earOn(){ return lsGet(EAR_KEY, '') === '1'; }
  function setEar(on){ lsSet(EAR_KEY, on ? '1' : ''); }
  function earMode(){ return earOn() || !!(state.practice && state.dxDrill); }   /* 🎧 켜짐 · 또는 '받아쓰기 다시' 연습 중 (v16) */
  function earQ(n){ return !!n && earMode() && !!sayWord(n); }      /* 이 카드를 소리로 묻는가 */
  var lastEarId = '';
  function earSay(){
    var n = state.cur;
    if (!n || state.shown || !earQ(n) || lastEarId === n.id) return;
    var pane = document.getElementById('page-lexicon');
    if (document.hidden || (!focusOn && (!pane || !pane.offsetParent))) return;
    lastEarId = n.id;
    setTimeout(function(){ if (state.cur === n && !state.shown) sayCur(); }, 160);
  }

  /* ✎ 받아쓰기 (2026-12-14 v15) — 들은 단어를 쳐 보고 Enter → 맞으면 ✓, 틀리면 틀린 글자만 */
  /* 한글 자판인 채로 친 글 → 영문 자판 글자(두벌식): 갸나 → risk · ㅣㄷㅍ → lev */
  var KO_L = ['r','R','s','e','E','f','a','q','Q','t','T','d','w','W','c','z','x','v','g'];
  var KO_V = ['k','o','i','O','j','p','u','P','h','hk','ho','hl','y','n','nj','np','nl','b','m','ml','l'];
  var KO_T = ['','r','R','rt','s','sw','sg','e','f','fr','fa','fq','ft','fx','fv','fg','a','q','qt','t','T','d','w','c','z','x','v','g'];
  var KO_J = ['r','R','rt','s','sw','sg','e','E','f','fr','fa','fq','ft','fx','fv','fg','a','q','Q','qt','t','T','d','w','W','c','z','x','v','g',
              'k','o','i','O','j','p','u','P','h','hk','ho','hl','y','n','nj','np','nl','b','m','ml','l'];
  function kor2qwerty(str){
    var out = '';
    String(str == null ? '' : str).split('').forEach(function(ch){
      var c = ch.charCodeAt(0);
      if (c >= 0xAC00 && c <= 0xD7A3){ var x = c - 0xAC00; out += KO_L[Math.floor(x / 588)] + KO_V[Math.floor((x % 588) / 28)] + KO_T[x % 28]; }
      else if (c >= 0x3131 && c <= 0x3163) out += KO_J[c - 0x3131];
      else out += ch;
    });
    return out;
  }
  function dxNorm(t){ return String(t == null ? '' : t).toLowerCase().replace(/[^a-z0-9]/g, ''); }
  /* 정답 a · 쓴 것 b 의 글자 맞춤(가장 긴 공통 부분) — 맞은 자리 { am: 정답 쪽, bm: 쓴 것 쪽 } (영문 · 숫자만 센다) */
  function dxDiff(a, b){
    var A = [], B = [];
    String(a).slice(0, 80).split('').forEach(function(ch, i){ if (/[A-Za-z0-9]/.test(ch)) A.push({ c: ch.toLowerCase(), i: i }); });
    String(b).slice(0, 80).split('').forEach(function(ch, i){ if (/[A-Za-z0-9]/.test(ch)) B.push({ c: ch.toLowerCase(), i: i }); });
    var n = A.length, m = B.length, L = [], x, y;
    for (x = 0; x <= n; x++){ L[x] = []; for (y = 0; y <= m; y++) L[x][y] = 0; }
    for (x = n - 1; x >= 0; x--) for (y = m - 1; y >= 0; y--) L[x][y] = A[x].c === B[y].c ? L[x + 1][y + 1] + 1 : Math.max(L[x + 1][y], L[x][y + 1]);
    var am = {}, bm = {}; x = 0; y = 0;
    while (x < n && y < m){
      if (A[x].c === B[y].c){ am[A[x].i] = 1; bm[B[y].i] = 1; x++; y++; }
      else if (L[x + 1][y] >= L[x][y + 1]) x++; else y++;
    }
    return { am: am, bm: bm };
  }
  /* 맞지 않은 영문 · 숫자 글자를 <b class=cls> 로 */
  function dxMark(str, marks, cls){
    return String(str).split('').map(function(ch, i){ return (/[A-Za-z0-9]/.test(ch) && !marks[i]) ? '<b class="' + cls + '">' + esc(ch) + '</b>' : esc(ch); }).join('');
  }
  /* 단어 칸 — 제목 속 영어 부분에서 놓친 글자만 빨간 물결 밑줄(제목에 영어가 그대로 없으면 그냥) */
  function dxTerm(title, w, am){
    var t = String(title || ''), i = t.toLowerCase().indexOf(String(w).toLowerCase());
    if (i < 0) return esc(t);
    return esc(t.slice(0, i)) + dxMark(t.slice(i, i + w.length), am, 'lq-dxm') + esc(t.slice(i + w.length));
  }
  /* Enter — 비었으면 그냥 정답 보기, 아니면 맞춰 보고 정답 보기 */
  function dxCheck(val){
    var n = state.cur, w = sayWord(n);
    if (!n || !w || state.shown) return;
    var raw = String(val == null ? '' : val).replace(/\s+/g, ' ').trim();
    if (!raw){ reveal(); return; }
    var typed = raw, conv = false;
    if (/[\u3131-\u318E\uAC00-\uD7A3]/.test(raw)){ typed = kor2qwerty(raw); conv = true; }
    state.dx = { id: n.id, raw: raw, typed: typed, conv: conv, res: dxNorm(typed) === dxNorm(w) ? 'ok' : 'no' };
    state.dxAt = Date.now();
    try { dxRecord(n.id, state.dx.res === 'ok', typed, w); } catch(e) {}   /* 이번 주 틀린 단어 (v16) */
    reveal();
  }
  /* ── 받아쓰기 기록 · 이번 주 틀린 단어 (2026-12-14 v16) ── */
  var DX_KEY = 'nn_srs_dx_v1';
  function dxLog(){ try { var a = JSON.parse(lsGet(DX_KEY, '[]')); return Array.isArray(a) ? a : []; } catch(e) { return []; } }
  function dxRecord(id, ok, typed, w){
    var a = dxLog(); a.push([String(id), Date.now(), ok ? 1 : 0, String(typed).slice(0, 60), String(w).slice(0, 60)]);
    if (a.length > 400) a = a.slice(a.length - 400);
    lsSet(DX_KEY, JSON.stringify(a));
  }
  /* 틀린 자리의 버릇 — 겹자음 · 어미 · 묵음 · 모음 · 기타 */
  var DX_FAM = [['ance','ence'],['ancy','ency'],['ant','ent'],['able','ible'],['ary','ery','ory'],['tion','sion','cian'],['ise','ize'],['er','or','ar']];
  var DX_SIL = [/^kn/, /^wr/, /^ps/, /^gn/, /mb$/, /bt/, /mn$/, /gh/, /^wh/, /^rh/, /sc[ie]/, /stle$/, /sten$/, /ign/];
  function dxKind(a, t){
    a = String(a || '').toLowerCase().replace(/[^a-z]/g, ''); t = String(t || '').toLowerCase().replace(/[^a-z]/g, '');
    if (!a || !t || a === t) return '';
    var col = function(x){ return x.replace(/([a-z])\1+/g, '$1'); };
    if (col(a) === col(t)) return '겹자음';
    for (var i = 0; i < DX_FAM.length; i++){
      var fa = DX_FAM[i];
      for (var x = 0; x < fa.length; x++){
        if (a.slice(-fa[x].length) !== fa[x]) continue;
        for (var y = 0; y < fa.length; y++){ if (y !== x && t.slice(-fa[y].length) === fa[y] && a.slice(0, -fa[x].length) === t.slice(0, -fa[y].length)) return '어미'; }
      }
    }
    var d = dxDiff(a, t), miss = [], extra = [], k;
    for (k = 0; k < a.length; k++) if (!d.am[k]) miss.push(k);
    for (k = 0; k < t.length; k++) if (!d.bm[k]) extra.push(k);
    if (miss.length && !extra.length){
      for (var r = 0; r < DX_SIL.length; r++){
        var m = DX_SIL[r].exec(a);
        if (m) for (var q = 0; q < miss.length; q++){ if (miss[q] >= m.index && miss[q] < m.index + m[0].length) return '묵음'; }
      }
    }
    var V = /[aeiouy]/;
    if ((miss.length || extra.length) && miss.every(function(i2){ return V.test(a[i2]); }) && extra.every(function(j){ return V.test(t[j]); })) return '모음';
    return '기타';
  }
  /* 이번 주(7일) 받아쓰기에서 틀린 단어 — 아직 못 고친 것 먼저 · 많이 틀린 것 · 최근 것 */
  function dxWeek(){
    var cut = Date.now() - 7 * 86400000, by = {}, order = [], live = {};
    pool().forEach(function(n){ live[n.id] = n; });
    dxLog().forEach(function(e){
      if (!Array.isArray(e) || e[1] < cut || !live[e[0]]) return;
      var o = by[e[0]];
      if (!o){ o = by[e[0]] = { id: e[0], n: live[e[0]], miss: 0, at: 0, typed: '', word: e[4] || '', ok: false }; order.push(o); }
      if (!e[2]){ o.miss++; o.typed = e[3]; o.word = e[4] || o.word; }
      if (e[1] >= o.at){ o.at = e[1]; o.ok = !!e[2]; }
    });
    var list = order.filter(function(o){ return o.miss > 0; });
    list.forEach(function(o){ o.kind = dxKind(o.word, o.typed) || '기타'; });
    list.sort(function(a, b){ return (a.ok - b.ok) || (b.miss - a.miss) || (b.at - a.at); });
    var kinds = {};
    list.forEach(function(o){ kinds[o.kind] = (kinds[o.kind] || 0) + 1; });
    return { list: list, kinds: kinds, open: list.filter(function(o){ return !o.ok; }).length };
  }

  /* 카드가 나오면 입력 칸에 커서 — 넓은 화면에서만 · 다른 칸에서 쓰는 중이거나 퀴즈가 화면 밖이면 그대로 */
  function dxAutoFocus(){
    if (!state.cur || state.shown || !earQ(state.cur)) return;
    try { if (window.matchMedia && matchMedia('(hover: none)').matches) return; } catch(e) {}
    var ae = document.activeElement;
    if (ae && ae !== document.body && !(ae.closest && ae.closest('#lexQuizHost, #lqFocusHost'))) return;
    var host = document.getElementById(focusOn ? 'lqFocusHost' : 'lexQuizHost');
    var inp = host && host.querySelector('.lq-dxi'); if (!inp) return;
    if (!focusOn){
      var pane = document.getElementById('page-lexicon'); if (!pane || !pane.offsetParent) return;
      var r = host.getBoundingClientRect(); if (r.bottom < 40 || r.top > window.innerHeight - 40) return;
    }
    try { inp.focus({ preventScroll: true }); } catch(e) { try { inp.focus(); } catch(x) {} }
    try { var Ln = inp.value.length; inp.setSelectionRange(Ln, Ln); } catch(e) {}
  }

  /* 단어 길이에 맞춘 글자 크기 — 칸 높이는 그대로 두고 글자만 줄인다(한글 1 · 영문 0.58 로 셈) */
  function termSize(t){
    var w = 0; String(t || '').split('').forEach(function(ch){ w += /[ㄱ-힣一-鿿]/.test(ch) ? 1 : 0.58; });
    return w <= 16 ? '' : (w <= 34 ? ' s2' : ' s3');
  }
  function metaRow(tag){
    var done = todayDone();
    return '<div class="lq-meta">' + (tag || '')
      + (done ? '<span class="lq-prog">오늘 <b>' + done + '</b>개</span>' : '')
      + (undoStack.length ? '<button type="button" class="lq-undo" title="방금 한 평가를 되돌립니다 (자판 Z)">↩ 되돌리기</button>' : '')
      + '</div>';
  }

  /* ── 오늘 헷갈린 단어 (2026-12-02) — 오늘 [다시] · [어려움]을 누른 단어(복습 기록에서 · 최근 것 먼저 · 지금 범위 안) ── */
  function trickyToday(){
    var d = new Date(); d.setHours(0, 0, 0, 0); var cut = d.getTime();
    var byId = {}; pool().forEach(function(n){ byId[n.id] = n; });
    var seen = {}, out = [], a = readLog();
    for (var i = a.length - 1; i >= 0; i--){
      var e = a[i]; if (!Array.isArray(e) || e[1] < cut) continue;
      if ((e[2] === 1 || e[2] === 2) && !seen[e[0]] && byId[e[0]]){ seen[e[0]] = 1; out.push({ n: byId[e[0]], g: e[2] }); }
    }
    /* 한 번이라도 '다시'였으면 다시로 표시 */
    a.forEach(function(e){ if (Array.isArray(e) && e[1] >= cut && e[2] === 1) out.forEach(function(o){ if (o.n.id === e[0]) o.g = 1; }); });
    return out;
  }
  function practicePool(){
    if (state.pset && state.pset.length){
      var byId = {}; pool().forEach(function(n){ byId[n.id] = n; });
      return state.pset.map(function(id){ return byId[id]; }).filter(Boolean);
    }
    return pool();
  }

  /* 고를 단어 · 셈 — 한 번 골라 두고(prep) 같은 내용으로 본문 칸과 '크게 보기' 칸을 함께 그린다(render) */
  function prep(){
    var c = counts(), q = queue(), sc = scope(), cur = state.cur, fresh = false;
    if (c.total){
      if (state.practice){
        var all = practicePool();
        if (state.pset && !all.length){ state.pset = null; all = pool(); }
        if (!cur || all.indexOf(cur) < 0){
          cur = state.pset ? all[(state.pidx || 0) % all.length] : all[Math.floor(Math.random() * all.length)];
          state.cur = cur; state.shown = false; fresh = true;
        }
      } else {
        if (!cur || q.indexOf(cur) < 0){ cur = q[0] || null; state.cur = cur; state.shown = false; fresh = true; }
      }
    } else cur = null;
    if (cur && !state.practice && shownId !== cur.id){ shownId = cur.id; shownAt = Date.now(); }   /* 복습 기록의 '걸린 시간' */
    return { c: c, sc: sc, cur: cur, fresh: fresh, anim: !!(fresh || state.anim), justShown: !!state.justShown };
  }
  var ZOOM_SVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 2.5h4v4M13.5 2.5L9 7M6.5 13.5h-4v-4M2.5 13.5L7 9"/></svg>';
  function render(x, big){
    injectCss();
    var gp = document.createElement('div'); gp.className = 'bk-goal lex-quiz' + (big ? ' lq-bigq' : '');
    var c = x.c, sc = x.sc, cur = x.cur;
    var chips = '<button type="button" class="lq-sc' + (sc ? '' : ' on') + '" data-sc="">전체</button>'
      + groupsTop().map(function(g){ return '<button type="button" class="lq-sc' + (sc === g.id ? ' on' : '') + '" data-sc="' + esc(g.id) + '">' + esc(gname(g.id) || '그룹') + '</button>'; }).join('');
    var zoom = big ? '<button type="button" class="lq-zoom lq-zoom-x" title="작게 보기 (Esc)" aria-label="크게 보기 닫기">✕</button>'
                   : '<button type="button" class="lq-zoom" title="크게 보기 (자판 F)" aria-label="퀴즈 크게 보기">' + ZOOM_SVG + '</button>';
    /* 🎧 듣고 맞히기 켬/끔 (2026-12-14) — 발음을 낼 수 있는 기기에서만 */
    var Sx = window.__nnSay, eon = earOn();
    if (Sx && Sx.can && Sx.can()) zoom = '<button type="button" class="lq-ear' + (eon ? ' on' : '') + '" aria-pressed="' + eon + '" title="듣고 맞히기 — 영어 단어를 소리로 묻기 (' + (eon ? '켜짐' : '꺼짐') + ')" aria-label="듣고 맞히기 ' + (eon ? '끄기' : '켜기') + '">' + EAR_SVG + '</button>' + zoom;
    /* 머리 아래 금빛 실선 = 오늘 진행 (한 만큼 / 한 만큼 + 남은 것) — 2026-12-10 */
    var done0 = todayDone(), left0 = c.due + c.fresh;
    var pct = (done0 + left0) ? Math.round(done0 / (done0 + left0) * 100) : 0;
    var top = '<div class="bk-goal-top"><span class="t">' + QUIZ_ICO + '<span class="lq-tt">VOCAB QUIZ</span></span>'
      + '<span class="lq-hr"><span class="lq-count">복습 <b>' + c.due + '</b> · 새 단어 <b>' + c.fresh + '</b></span>' + zoom + '</span>'
      + '<span class="lq-pbar" aria-hidden="true"><i style="width:' + pct + '%"></i></span></div>'
      + '<div class="lq-scope">' + chips + '</div>';

    if (!c.total){
      gp.innerHTML = top + '<div class="lq-stage">' + metaRow('') + '<div class="lq-msg"><div class="lq-empty">' + (sc ? '이 그룹에는 아직 뜻이 적힌 단어가 없어요.' : '어휘를 등록하면<br>이곳에서 복습할 수 있어요.') + '</div></div></div>';
      wire(gp); return gp;
    }

    if (!cur){
      /* 오늘 새 단어 한도(15)에 막혔는데 아직 안 본 새 단어가 있으면 — 기록되는 채로 10개 더 */
      var restNew = c.freshAll - c.fresh;
      var tk = trickyToday(), maxChip = big ? 12 : 5;
      var tricky = tk.length ? '<div class="lq-tk"><div class="lq-tk-h">오늘 헷갈린 단어 <b>' + tk.length + '</b></div><div class="lq-tk-list">'
          + tk.slice(0, maxChip).map(function(o){ return '<button type="button" class="lq-tk-w' + (o.g === 1 ? ' ag' : '') + '" data-id="' + esc(o.n.id) + '" title="' + esc((o.g === 1 ? '다시 · ' : '어려움 · ') + plain(o.n.content).slice(0, 90)) + '">' + esc(o.n.title) + '</button>'; }).join('')
          + (tk.length > maxChip ? '<span class="lq-tk-more">+' + (tk.length - maxChip) + '</span>' : '') + '</div></div>' : '';
      /* ✎ 이번 주 받아쓰기에서 틀린 단어 (v16) */
      var dw = dxWeek(), dmax = big ? 12 : (tk.length ? 3 : 5);
      var KORDER = ['모음', '겹자음', '어미', '묵음', '기타'];
      var kinds = KORDER.filter(function(k){ return dw.kinds[k]; }).map(function(k){ return k + ' ' + dw.kinds[k]; }).join(' · ');
      var dxBox = dw.list.length ? '<div class="lq-tk lq-dxwk"><div class="lq-tk-h">이번 주 받아쓰기에서 틀린 단어 <b>' + dw.list.length + '</b>'
          + (kinds ? '<span class="lq-dxk" title="자주 틀리는 자리 — 모음 · 겹자음 · 어미(-ance/-ence …) · 묵음(kn · wr · mb …)"> · ' + esc(kinds) + '</span>' : '') + '</div><div class="lq-tk-list">'
          + dw.list.slice(0, dmax).map(function(o){
              var w = o.word || sayWord(o.n) || o.n.title, dd2 = dxDiff(w, o.typed);
              return '<button type="button" class="lq-tk-w lq-dxc' + (o.ok ? ' fx' : '') + '" data-id="' + esc(o.id) + '" title="' + esc('쓴 것: ' + o.typed + ' · ' + o.miss + '번 틀림 · ' + o.kind + (o.ok ? ' · 그 뒤 맞힘 ✓' : '')) + '"><span class="lq-dxcw">' + dxMark(w, dd2.am, 'lq-dxm') + '</span>' + (o.ok ? '<i>✓</i>' : '') + '</button>';
            }).join('')
          + (dw.list.length > dmax ? '<span class="lq-tk-more">+' + (dw.list.length - dmax) + '</span>' : '') + '</div></div>' : '';
      gp.innerHTML = top + '<div class="lq-stage">' + metaRow('') + '<div class="lq-msg"><div class="lq-done' + ((tk.length || dw.list.length) ? ' has-tk' : '') + ((tk.length && dw.list.length) ? ' two' : '') + '"><b>오늘 복습 끝 🎉</b>'
        + '<span class="lq-done-sub">' + (restNew > 0 ? '오늘 새 단어 ' + newLimit() + '개를 다 봤어요' : (c.tomorrow ? '내일 복습할 단어 ' + c.tomorrow + '개' : '다음 복습 날짜가 되면 여기에 나옵니다')) + '</span>'
        + tricky + dxBox
        + '<div class="lq-done-btns">'
        + (tk.length ? '<button type="button" class="lq-tk-go" title="오늘 헷갈린 단어만 차례로 한 번 더 — 연습이라 기록하지 않습니다">헷갈린 ' + tk.length + '개 한 번 더</button>' : '')
        + (dw.list.length ? '<button type="button" class="lq-dx-go" title="이번 주 받아쓰기에서 틀린 단어만 소리로 묻고 받아쓰기 — 연습이라 복습 기록은 하지 않습니다">받아쓰기 다시 ' + dw.list.length + '개</button>' : '')
        + (restNew > 0 ? '<button type="button" class="lq-addnew" title="오늘 새 단어 한도를 10개 늘립니다 — 평가는 그대로 기록됩니다">새 단어 ' + Math.min(10, restNew) + '개 더' + (restNew > 10 ? ' <small>남은 ' + restNew + '</small>' : '') + '</button>' : '')
        + '<button type="button" class="lq-more">그래도 더 보기 (기록 안 함)</button></div></div></div></div>';
      wire(gp); return gp;
    }

    var tagName = gname(groupOf(cur));
    var def = plain(cur.content);
    var shown = state.shown;
    var anim = x.anim ? ' lq-in' : '';
    var act, keys;
    /* 🔊 영어 단어면 발음 단추 · 발음기호 (2026-12-10 · nn-say) */
    var sw = sayWord(cur), S = window.__nnSay;
    var pk = sw ? ' · <b>P</b> 발음' : '';
    var editing = shown && state.edit === cur.id;
    var eq = !!sw && earMode() && !shown && !editing;          /* 🎧 소리로 묻는 중 (2026-12-14) */
    if (eq) pk = ' · <b>P</b> 다시 듣기';
    /* ✎ 받아쓰기 상태 — 카드가 바뀌면 새로 (v15) */
    if (!state.dx || state.dx.id !== cur.id) state.dx = { id: cur.id, raw: '', typed: '', res: '' };
    var dx = state.dx, dxr = (shown && sw && dx.res) ? dx.res : '';
    var dd = dxr === 'no' ? dxDiff(sw, dx.typed) : null;
    if (editing){
      /* 뜻 고치기 (2026-12-02) — 같은 칸 · 같은 높이 안에서. 단추 줄은 [저장] [취소] */
      act = '<button type="button" class="lq-b lq-esave">저장</button><button type="button" class="lq-b lq-ecancel sub">취소</button>';
      keys = '<b>Enter</b> 저장 · <b>Esc</b> 취소';
    } else if (!shown){
      act = '<button type="button" class="lq-b lq-show">정답 보기</button>'
        + (state.practice ? '<button type="button" class="lq-b lq-next sub">다음 →</button>' : '');
      keys = eq ? '받아쓰기 <b>Enter</b> 확인 · 비우고 <b>Enter</b> 정답 · <b>↑</b> 다시 듣기' + (state.practice ? ' · <b>→</b> 다음' : '')
                : '자판 <b>Space</b> 정답 보기' + pk + (state.practice ? ' · <b>→</b> 다음' : '') + (undoStack.length ? ' · <b>Z</b> 되돌리기' : '') + (big ? ' · <b>Esc</b> 작게' : ' · <b>F</b> 크게');
    } else if (state.practice){
      act = '<button type="button" class="lq-b lq-next">다음 단어 →</button><button type="button" class="lq-b lq-back sub">복습으로</button>';
      keys = '자판 <b>Space</b> · <b>→</b> 다음 단어' + pk + (big ? ' · <b>Esc</b> 작게' : '');
    } else {
      var pa = planAll(cur);
      act = '<div class="lq-rate">' + ['again', 'hard', 'good', 'easy'].map(function(g, i){
        var nm = { again:'다시', hard:'어려움', good:'알맞음', easy:'쉬움' }[g];
        return '<button type="button" class="lq-r" data-g="' + g + '" data-k="' + (i + 1) + '">' + nm + '<small>' + label(pa[g].ivl) + '</small></button>';
      }).join('') + '</div>';
      keys = '자판 <b>1</b>~<b>4</b> 평가 · <b>Space</b> 알맞음 · <b>E</b> 뜻 고치기' + pk + (undoStack.length ? ' · <b>Z</b>' : '');
    }
    var ipaNow = sw && S && S.ipa ? S.ipa(sw) : '';
    var pl = state.pset ? practicePool().length : 0;
    var tags = (tagName ? '<span class="lq-tag">' + esc(tagName) + '</span>' : '')
      + (state.practice ? '<span class="lq-tag">' + (state.pset ? (state.dxDrill ? '받아쓰기 다시 ' : '헷갈린 단어 ') + (((state.pidx || 0) % Math.max(1, pl)) + 1) + '/' + pl + ' · 기록 안 함' : '연습 · 기록 안 함') + '</span>' : '')
      + (eq ? '<span class="lq-tag lq-eartag">🎧 소리로 묻기</span>' : '')
      + (dxr === 'ok' ? '<span class="lq-tag lq-dxt ok" title="받아쓰기 — 맞았어요' + (dx.conv ? ' (한글 자판으로 친 ‘' + esc(dx.raw) + '’ → ' + esc(dx.typed) + ')' : '') + '">✓ 받아쓰기' + (dx.conv ? ' ⌨' : '') + '</span>' : '')
      + (dxr === 'no' ? '<span class="lq-tag lq-dxt no" title="받아쓰기 — 쓴 것: ' + esc(dx.typed) + (dx.conv ? ' (한글 자판으로 친 ‘' + esc(dx.raw) + '’ 를 영문 자판 글자로 바꿔 봤어요)' : '') + '">✗ ' + dxMark(dx.typed, dd.bm, 'lq-dxw') + (dx.conv ? ' ⌨' : '') + '</span>' : '');
    gp.innerHTML = top
      + '<div class="lq-stage">'
      +   metaRow(tags + (sw && !eq ? '<span class="lq-ipa" data-w="' + esc(sw) + '">' + esc(ipaNow) + '</span>' : ''))
      +   (eq
            ? '<div class="lq-term lq-earq"><button type="button" class="lq-earb' + anim + '" data-w="' + esc(sw) + '" title="다시 듣기 (자판 P · 곧바로 한 번 더 누르면 천천히)" aria-label="단어 다시 듣기">' + S.ICON + '<span>다시 듣기</span><kbd>P</kbd></button></div>'
            : '<div class="lq-term' + termSize(cur.title) + (sw ? ' has-say' : '') + '"><span class="' + (anim.trim() + (dxr === 'ok' ? ' lq-dxok' : '')).trim() + '">' + (dd ? dxTerm(cur.title, sw, dd.am) : esc(cur.title)) + '</span>'
              + (sw ? '<button type="button" class="lq-say" data-w="' + esc(sw) + '" title="‘' + esc(sw) + '’ 발음 듣기 (자판 P · 곧바로 한 번 더 누르면 천천히)" aria-label="‘' + esc(sw) + '’ 발음 듣기">' + S.ICON + '</button>' : '')
              + '</div>')
      +   (editing
            ? '<div class="lq-def show lq-editing"><textarea class="lq-edit" spellcheck="false" aria-label="뜻 고치기">' + esc(state.editText != null ? state.editText : def) + '</textarea></div>'
            : eq
            ? '<div class="lq-def lq-dx"><div class="lq-dsc"><span class="lq-dxl">들은 단어를 적어 보세요 · 뜻도 떠올려 보세요</span>'
              + '<input type="text" class="lq-dxi" lang="en" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="영어 철자대로" value="' + esc(dx.raw) + '" aria-label="들은 단어 적기 — Enter 확인"></div></div>'
            : '<div class="lq-def' + (shown ? ' show' : '') + '"><div class="lq-dsc"><span class="' + ((shown && x.justShown) || anim ? 'lq-in' : '') + '">' + (shown ? esc(def) : '뜻을 떠올려 보세요 · 누르면 정답') + '</span></div>'
              + (shown ? '<button type="button" class="lq-pen" title="뜻 고치기 (자판 E)" aria-label="뜻 고치기">✎</button>' : '') + '</div>')
      +   '<div class="lq-act">' + act + '</div>'
      +   '<div class="lq-kbd">' + keys + '</div>'
      + '</div>';
    wire(gp);
    return gp;
  }
  /* nn-core 의 renderSidebar('lexicon') 도 부른다 — 혼자 불릴 때는 고르기 · 그리기를 한 번에 */
  function build(big, x){
    var own = !x;
    x = x || prep();
    var gp = render(x, !!big);
    if (own){
      state.anim = false; state.justShown = false;
      if (focusOn && !big) setTimeout(paintFocus, 0);
    }
    return gp;
  }

  function refresh(){
    var ae0 = document.activeElement, hadDx = !!(ae0 && ae0.classList && ae0.classList.contains('lq-dxi'));
    var x = prep();
    var host = document.getElementById('lexQuizHost');
    if (host){ host.innerHTML = ''; host.appendChild(build(false, x)); markOverflow(host); fillIpa(host); }
    if (focusOn) paintFocus(x);
    state.anim = false; state.justShown = false;
    /* 🎧 소리로 묻는 카드면 한 번 읽어 준다(새 카드일 때만 — 같은 카드를 다시 그려도 두 번 읽지 않는다) */
    var fresh = !!state.sayNext;
    if (earQ(state.cur) && !state.shown){ if (state.sayNext) lastEarId = ''; earSay(); }
    else if (state.sayNext) autoSay();
    state.sayNext = false;
    /* ✎ 받아쓰기 — 쓰던 중이면 그대로 이어서, 새 카드면 입력 칸에 커서 (v15) */
    if (hadDx || fresh || state.dxFocus) dxAutoFocus();
    state.dxFocus = false;
    fitQuiz();
  }

  /* ── 크게 보기 (2026-12-02) — 몇 십 개를 할 때 눈이 덜 피곤하게. 화면 가운데 큰 카드(뒤는 어둡게) ──
     같은 상태 · 같은 단추 · 같은 자판 · 같은 고정 높이. [⤢](또는 F)로 열고 ✕ · Esc · 바깥 누름으로 닫는다.
     본문의 작은 퀴즈도 그대로 같이 그려 두므로 닫으면 바로 같은 자리에서 이어진다. */
  var focusOn = false, focusTmr = 0, focusPoll = 0;
  function paintFocus(x){
    var fh = document.getElementById('lqFocusHost'); if (!fh || !focusOn) return;
    var own = !x; x = x || prep();
    fh.innerHTML = ''; fh.appendChild(render(x, true)); markOverflow(fh); fillIpa(fh);
    if (own){ state.anim = false; state.justShown = false; }
  }
  function openFocus(){
    if (focusOn) return;
    var ov = document.getElementById('lqFocus');
    if (!ov){
      ov = document.createElement('div'); ov.id = 'lqFocus';
      ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'VOCAB QUIZ 크게 보기');
      ov.innerHTML = '<div class="lqf-card" id="lqFocusHost" tabindex="-1"></div>';
      document.body.appendChild(ov);
      ov.addEventListener('click', function(e){ if (e.target === ov) closeFocus(); });
      /* 뒤 페이지가 굴러가지 않게 — 뜻 칸 안에서만 굴린다 */
      var still = function(e){ if (!(e.target && e.target.closest && e.target.closest('.lq-dsc'))) e.preventDefault(); };
      ov.addEventListener('wheel', still, { passive: false });
      ov.addEventListener('touchmove', still, { passive: false });
    }
    clearTimeout(focusTmr);
    focusOn = true; state.at = Date.now();
    document.documentElement.classList.add('lq-focus-on');
    paintFocus();
    void ov.offsetWidth; ov.classList.add('on');
    try { document.getElementById('lqFocusHost').focus({ preventScroll: true }); } catch(e) {}
    dxAutoFocus();   /* ✎ 받아쓰기 칸이 있으면 그리로 (v15) */
    /* 다른 탭으로 넘어가면(뒤로 가기 · 메뉴 등) 저절로 닫는다 */
    clearInterval(focusPoll);
    focusPoll = setInterval(function(){
      var pane = document.getElementById('page-lexicon');
      if (!focusOn){ clearInterval(focusPoll); return; }
      if (!pane || !pane.offsetParent) closeFocus();
    }, 500);
  }
  function closeFocus(){
    if (!focusOn) return;
    focusOn = false; state.at = Date.now(); clearInterval(focusPoll);
    var ov = document.getElementById('lqFocus'); if (ov) ov.classList.remove('on');
    document.documentElement.classList.remove('lq-focus-on');
    clearTimeout(focusTmr);
    focusTmr = setTimeout(function(){ var fh = document.getElementById('lqFocusHost'); if (fh && !focusOn) fh.innerHTML = ''; }, 320);
    refresh();
  }
  /* 헷갈린 단어 → 그 카드로(크게 보기면 닫고) — 같은 용어 탭 안이므로 탭은 바꾸지 않는다.
     걸러져 있거나 다른 칸을 펼쳐 둔 상태면 풀고, 칸 안에서 보이게 굴린 뒤 화면 가운데로 · 반짝 */
  function openCard(id){
    var was = focusOn;
    if (focusOn) closeFocus();
    setTimeout(function(){
      var c = document.getElementById('item-' + id); if (!c) return;
      try { if (XP.id && !c.getClientRects().length) setXp('', false); } catch(e) {}
      try { var q = document.getElementById('lxQ'); if (q && String(q.value || '').trim() && (c.classList.contains('lx-hide') || !c.getClientRects().length)) setFind(''); } catch(e) {}
      c = document.getElementById('item-' + id) || c;
      try { revealInColumn(c); } catch(e) {}
      setTimeout(function(){
        try { c.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch(e) { try { c.scrollIntoView(); } catch(x) {} }
        c.classList.remove('lk-flash'); void c.offsetWidth; c.classList.add('lk-flash');
        setTimeout(function(){ c.classList.remove('lk-flash'); }, 2200);
      }, 120);
    }, was ? 80 : 0);
  }
  /* 긴 뜻 — 칸 안에서 굴린다. 더 있으면 아래를 흐리게, 끝까지 내리면 걷는다 */
  function markOverflow(host){
    var d = host.querySelector('.lq-def.show .lq-dsc'); if (!d) return;
    var ov = d.scrollHeight > d.clientHeight + 2;
    d.classList.toggle('ov', ov);
    if (ov) d.addEventListener('scroll', function(){ d.classList.toggle('end', d.scrollTop + d.clientHeight >= d.scrollHeight - 2); }, { passive: true });
  }

  /* ── ③ 퀴즈가 LOOK UP 을 덮지 않게 ── */
  var FIT_GAP = 22;
  function fitQuiz(){
    var q = document.getElementById('lexQuizHost'), lk = document.getElementById('lkPanel'), pane = document.getElementById('page-lexicon');
    if (!q || !lk || !pane || !pane.offsetParent) return;
    var abs = false; try { abs = getComputedStyle(q).position === 'absolute'; } catch(e) {}
    var old = lk.style.marginTop || '';
    if (!abs || !q.firstChild){ if (old){ lk.style.transition = 'none'; lk.style.marginTop = ''; } return; }
    /* 원래 자리를 잰다 — 잠깐 덧붙인 여백을 빼고(전환도 끈 채) 재고, 그리기 전에 되돌린다 */
    lk.style.transition = 'none'; lk.style.marginTop = '';
    var natTop = lk.getBoundingClientRect().top, base = 0;
    try { base = parseFloat(getComputedStyle(lk).marginTop) || 0; } catch(e) {}
    var need = Math.max(0, Math.ceil(q.getBoundingClientRect().bottom + FIT_GAP - natTop));
    var target = need ? (base + need) + 'px' : '';
    lk.style.marginTop = old; void lk.offsetHeight;
    if (target === old) return;
    /* 처음 맞출 때는 바로, 그다음(정답 펼치기 등)부터는 부드럽게 */
    lk.style.transition = lk.__nnFitted ? 'margin-top .32s cubic-bezier(.22,1,.36,1)' : 'none';
    lk.__nnFitted = true;
    lk.style.marginTop = target;
  }
  var fitRaf = 0;
  function fitSoon(){ if (!fitRaf) fitRaf = requestAnimationFrame(function(){ fitRaf = 0; fitQuiz(); }); }
  function watchFit(){
    var q = document.getElementById('lexQuizHost');
    if (!q) return;
    if (typeof ResizeObserver === 'function'){
      try { new ResizeObserver(fitSoon).observe(q); } catch(e) {}
      var head = q.parentNode; if (head) try { new ResizeObserver(fitSoon).observe(head); } catch(e) {}
    }
    window.addEventListener('resize', fitSoon);
    window.addEventListener('load', fitSoon);
  }
  /* 두 번 누름 막기 — 화면이 바뀐 지 0.3초 안의 누름, 또는 더블클릭의 두 번째 누름(e.detail > 1)은 넘긴다.
     [정답 보기]를 두 번 눌러 그 자리에 새로 나온 평가 단추가 바로 눌리지 않게. 사람이 누른 것(isTrusted)만 본다. */
  var GUARD_MS = 300;
  function settled(e){
    if (!e || !e.isTrusted) return true;
    if (e.detail > 1) return false;
    return Date.now() - (state.at || 0) >= GUARD_MS;
  }
  function go(fn){ return function(e){ e.stopPropagation(); if (!settled(e)) return; fn(); }; }
  function reveal(){ if (state.shown || !state.cur) return; state.shown = true; state.justShown = true; state.at = Date.now(); refresh(); }
  function nextPractice(){
    var all = practicePool(), pick = state.cur;
    if (state.pset && all.length){
      /* 헷갈린 단어 연습 — 무작위가 아니라 차례로 돈다 */
      state.pidx = ((state.pidx || 0) + 1) % all.length; pick = all[state.pidx];
    } else if (all.length > 1){ var guard = 0; while (pick === state.cur && guard++ < 20) pick = all[Math.floor(Math.random() * all.length)]; }
    state.cur = pick; state.shown = false; state.edit = null; state.editText = null; state.anim = true; state.at = Date.now(); state.sayNext = true; refresh();
  }
  function startPractice(ids, drill){
    state.practice = true; state.pset = (ids && ids.length) ? ids.slice() : null; state.pidx = 0;
    state.dxDrill = !!(drill && state.pset); state.dxFocus = state.dxDrill; state.sayNext = state.dxDrill;   /* 받아쓰기 다시 (v16) */
    state.cur = null; state.shown = false; state.at = Date.now(); refresh();
  }
  function wire(gp){
    gp.querySelectorAll('.lq-sc').forEach(function(b){
      b.onclick = function(e){ e.stopPropagation(); lsSet(SCOPE_KEY, b.getAttribute('data-sc') || ''); state.dxDrill = false; state.cur = null; state.shown = false; state.at = Date.now(); refresh(); };
    });
    var show = gp.querySelector('.lq-show'), d = gp.querySelector('.lq-def');
    if (show) show.onclick = go(reveal);
    if (d) d.onclick = function(e){
      e.stopPropagation();
      var di0 = d.querySelector('.lq-dxi');
      if (di0){ if (e.target !== di0){ try { di0.focus({ preventScroll: true }); } catch(x) { di0.focus(); } } return; }   /* 받아쓰기 칸이면 커서만 */
      if (!state.shown && settled(e)) reveal();
    };
    /* ✎ 받아쓰기 입력 칸 (v15) — Enter 확인 · 비우고 Enter/Space = 정답 · ↑ 다시 듣기 · Esc 나가기 */
    var di = gp.querySelector('.lq-dxi');
    if (di){
      var pend = false;
      di.addEventListener('click', function(e){ e.stopPropagation(); });
      di.addEventListener('input', function(){ if (state.dx && state.cur && state.dx.id === state.cur.id) state.dx.raw = di.value; });
      di.addEventListener('compositionend', function(){ if (pend){ pend = false; setTimeout(function(){ dxCheck(di.value); }, 0); } });
      di.addEventListener('keydown', function(e){
        if (e.key === 'Enter'){
          e.preventDefault(); e.stopPropagation();
          if (e.isComposing || e.keyCode === 229){ pend = true; return; }   /* 한글 조합 중 — 조합이 끝나면 확인 */
          if (!e.repeat) dxCheck(di.value);
          return;
        }
        if ((e.key === ' ' || e.code === 'Space') && !di.value && !e.isComposing){ e.preventDefault(); e.stopPropagation(); if (!e.repeat) reveal(); return; }
        if (e.key === 'ArrowUp'){ e.preventDefault(); e.stopPropagation(); sayCur(); return; }
        if (e.key === 'Escape' || e.key === 'Esc'){ e.preventDefault(); e.stopPropagation(); di.blur(); return; }
      });
    }
    gp.querySelectorAll('.lq-r').forEach(function(b){
      b.onclick = go(function(){ grade(b.getAttribute('data-g')); });
    });
    var nx = gp.querySelector('.lq-next');
    if (nx) nx.onclick = go(nextPractice);
    var addn = gp.querySelector('.lq-addnew');
    if (addn) addn.onclick = function(e){ e.stopPropagation(); addNew(10); state.practice = false; state.pset = null; state.dxDrill = false; state.cur = null; state.shown = false; state.at = Date.now(); refresh(); };
    var more = gp.querySelector('.lq-more');
    if (more) more.onclick = function(e){ e.stopPropagation(); startPractice(null); };
    /* ✎ 받아쓰기 다시 (v16) — 이번 주 틀린 단어만 소리로 묻고 받아쓰기 */
    var dgo = gp.querySelector('.lq-dx-go');
    if (dgo) dgo.onclick = function(e){ e.stopPropagation(); startPractice(dxWeek().list.map(function(o){ return o.id; }), true); };
    var back = gp.querySelector('.lq-back');
    if (back) back.onclick = function(e){ e.stopPropagation(); state.practice = false; state.pset = null; state.dxDrill = false; state.cur = null; state.shown = false; state.at = Date.now(); refresh(); };
    var un = gp.querySelector('.lq-undo');
    if (un) un.onclick = function(e){ e.stopPropagation(); doUndo(); };
    /* 뜻 고치기 */
    var pen = gp.querySelector('.lq-pen');
    if (pen) pen.onclick = function(e){ e.stopPropagation(); startEdit(); };
    var ta = gp.querySelector('.lq-edit');
    if (ta){
      ta.addEventListener('input', function(){ state.editText = ta.value; });
      ta.addEventListener('keydown', function(e){
        if (e.isComposing || e.keyCode === 229) return;          /* 한글 조합 중의 Enter 는 글자 확정 */
        if (e.key === 'Enter'){ e.preventDefault(); e.stopPropagation(); saveEdit(ta.value); }
        else if (e.key === 'Escape' || e.key === 'Esc'){ e.preventDefault(); e.stopPropagation(); cancelEdit(); }
      });
      ta.addEventListener('click', function(e){ e.stopPropagation(); });
    }
    var es = gp.querySelector('.lq-esave');
    if (es) es.onclick = function(e){ e.stopPropagation(); var t = gp.querySelector('.lq-edit'); saveEdit(t ? t.value : state.editText); };
    var ec = gp.querySelector('.lq-ecancel');
    if (ec) ec.onclick = function(e){ e.stopPropagation(); cancelEdit(); };
    /* 크게 보기 */
    var zm = gp.querySelector('.lq-zoom');
    if (zm) zm.onclick = function(e){ e.stopPropagation(); if (focusOn) closeFocus(); else openFocus(); };
    /* 오늘 헷갈린 단어 — 칩은 그 카드로, [헷갈린 n개 한 번 더]는 그 단어들만 차례로 연습 */
    gp.querySelectorAll('.lq-tk-w').forEach(function(b){
      b.onclick = function(e){ e.stopPropagation(); openCard(b.getAttribute('data-id')); };
    });
    var tg = gp.querySelector('.lq-tk-go');
    if (tg) tg.onclick = function(e){ e.stopPropagation(); startPractice(trickyToday().map(function(o){ return o.n.id; })); };
    /* 🔊 발음 (2026-12-10) */
    var sy = gp.querySelector('.lq-say');
    if (sy) sy.onclick = function(e){ e.stopPropagation(); var S = window.__nnSay; if (S) S.say(sy.getAttribute('data-w'), { btn: sy }); };
    /* 🎧 듣고 맞히기 (2026-12-14) — [다시 듣기] · 머리의 켬/끔 */
    var eb = gp.querySelector('.lq-earb');
    if (eb) eb.onclick = function(e){ e.stopPropagation(); var S = window.__nnSay; if (S) S.say(eb.getAttribute('data-w'), { btn: eb }); };
    var et = gp.querySelector('.lq-ear');
    if (et) et.onclick = function(e){
      e.stopPropagation();
      var on = !earOn(); setEar(on); lastEarId = ''; state.at = Date.now(); state.dxFocus = on;
      if (window.__nnToast) window.__nnToast(on ? '🎧 듣고 맞히기 — 영어 단어는 소리로 먼저 물어요 · 들은 단어를 적고 Enter (↑ 다시 듣기)' : '듣고 맞히기를 껐어요 — 단어를 글자로 물어요');
      refresh();
    };
  }
  function grade(g){
    if (!state.cur || state.practice || !state.shown || state.edit) return;
    state.pset = null;
    var snap = snapshot(state.cur);
    snap.log = rate(state.cur, g) || null;
    undoStack.push(snap); if (undoStack.length > 20) undoStack.shift();
    state.cur = null; state.shown = false; state.at = Date.now(); state.sayNext = true;
    refresh();
  }
  /* ── 퀴즈에서 바로 뜻 고치기 (2026-12-02 · 회장님이 고른 제안) ──
     정답을 펼친 뒤 뜻 칸 오른쪽 위 [✎](자판 E) → 같은 칸이 고치는 칸이 된다(높이 그대로). Enter 저장 · Esc 취소.
     단어 카드와 같은 순수 글자로 저장(카드의 뜻 칸도 바로 맞춘다) — 평가는 그대로 이어서 하면 된다. */
  function startEdit(){
    if (!state.cur || !state.shown) return;
    state.edit = state.cur.id; state.editText = plain(state.cur.content); state.at = Date.now();
    refresh();
    setTimeout(function(){
      var host = focusOn ? document.getElementById('lqFocusHost') : document.getElementById('lexQuizHost');
      var t = host && host.querySelector('.lq-edit');
      if (t){ try { t.focus({ preventScroll: true }); } catch(e) { t.focus(); } t.setSelectionRange(t.value.length, t.value.length); }
    }, 0);
  }
  function cancelEdit(){ state.edit = null; state.editText = null; state.at = Date.now(); refresh(); }
  function saveEdit(text){
    var n = state.cur, k = KN();
    if (!n || !k || state.edit !== n.id){ cancelEdit(); return; }
    text = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();   /* 카드 뜻 칸과 같은 한 줄 글 */
    if (!text){ if (window.__nnToast) window.__nnToast('뜻이 비어 있어요 — 한 줄이라도 적어 주세요', { kind: 'del' }); return; }
    if (text !== plain(n.content)){
      try { k.update('lexicon', n.id, 'content', text); } catch(e) { n.content = text; try { k.save(); } catch(x) {} }
      /* 아래 단어 카드의 뜻 칸도 바로 */
      try { var c = document.getElementById('item-' + n.id), d = c && c.querySelector('.lex-def'); if (d && document.activeElement !== d) d.textContent = text; } catch(e) {}
      if (window.__nnToast) window.__nnToast('✓ \'' + String(n.title || '').slice(0, 24) + '\' 뜻을 고쳤어요');
    }
    state.edit = null; state.editText = null; state.at = Date.now();
    refresh();
  }
  function doUndo(){
    if (!undoStack.length) return;
    if (undo() && window.__nnToast) window.__nnToast('↩ 방금 평가를 되돌렸어요 — 다시 골라 주세요');
  }
  /* 자판(용어 탭이 열려 있고 글을 쓰는 중이 아닐 때만)
       복습  Space 정답 보기 → 1 다시 · 2 어려움 · 3 알맞음 · 4 쉬움 · Space(또는 Enter) = 알맞음
             정답 전에 누른 1~4 는 정답 보기로 받는다(퀴즈가 보이는 동안 숫자 키로 다른 탭에 넘어가 버리지 않게)
       연습  Space 정답 보기 → Space · Enter · → 다음 단어 (정답 전에도 → 로 넘김)
       Z     방금 평가 되돌리기
     누르고 있어 저절로 되풀이되는 키(e.repeat)는 넘긴다 — Space 를 길게 눌러 정답 보기와 평가가 한꺼번에 되지 않게. */
  document.addEventListener('keydown', function(e){
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target, tag = t && t.tagName;
    if (t && (t.isContentEditable || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT')) return;
    var pane = document.getElementById('page-lexicon');
    if (!pane || !pane.offsetParent || !document.querySelector('#lexQuizHost .lex-quiz')){ if (focusOn) closeFocus(); return; }
    /* 크게 보기 — Esc 로 닫는다(펼친 칸 '돌아가기' 같은 다른 Esc 보다 먼저) */
    if (focusOn && (e.key === 'Escape' || e.key === 'Esc')){ e.preventDefault(); e.stopImmediatePropagation(); closeFocus(); return; }
    /* 위에 다른 창(설정 · 확인 창 · 검색창 · 종목 한 장)이 떠 있으면 넘긴다 */
    if (document.querySelector('#nnSetOv, .bga-ov, .ks-ov, #capOv.show, #tkOv, #cmdkOv.show')) return;
    /* 퀴즈가 화면에 보일 때만 — 아래 보드를 보다가 누른 숫자 키는 원래대로 탭 이동 (크게 보기 중에는 늘 보임) */
    if (!focusOn){
      var r = document.getElementById('lexQuizHost').getBoundingClientRect();
      if (r.bottom < 40 || r.top > window.innerHeight - 40) return;
    }
    if (state.edit) return;                       /* 뜻을 고치는 동안은 퀴즈 자판을 쉰다 */
    if (state.shown && state.cur && (e.key === 'e' || e.key === 'E' || e.code === 'KeyE') && !e.repeat){
      e.preventDefault(); e.stopImmediatePropagation(); startEdit(); return;
    }
    if ((e.key === 'f' || e.key === 'F' || e.code === 'KeyF') && !e.repeat){
      e.preventDefault(); e.stopImmediatePropagation(); if (focusOn) closeFocus(); else openFocus(); return;
    }
    var space = (e.key === ' ' || e.code === 'Space'), enter = (e.key === 'Enter');
    if ((e.key === 'z' || e.key === 'Z' || e.code === 'KeyZ') && undoStack.length){
      e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) doUndo(); return;
    }
    if (!state.cur) return;
    /* P = 영어 발음 듣기 (2026-12-10) — 영어 단어일 때만 */
    if ((e.code === 'KeyP' || e.key === 'p' || e.key === 'P') && !e.repeat){
      if (sayWord(state.cur)){ e.preventDefault(); e.stopImmediatePropagation(); sayCur(); }
      return;
    }
    var digit = /^(Digit|Numpad)[1-4]$/.test(e.code);
    /* ✎ 받아쓰기로 정답을 연 바로 뒤(0.4초)의 Space · Enter 는 넘긴다 — Enter 를 두 번 눌러 바로 평가되지 않게 (v15) */
    if (state.dxAt && Date.now() - state.dxAt < 400 && (space || enter)){ e.preventDefault(); return; }
    if (e.repeat && (space || enter || digit || e.key === 'ArrowRight')){ e.preventDefault(); return; }
    if (state.practice){
      if (!state.shown && (space || digit)){ e.preventDefault(); e.stopImmediatePropagation(); reveal(); return; }
      if ((state.shown && (space || enter || digit)) || e.key === 'ArrowRight'){ e.preventDefault(); e.stopImmediatePropagation(); nextPractice(); }
      return;
    }
    /* 정답 전에 누른 1~4 는 정답 보기로 — 다른 탭으로 넘어가 버리지 않게(퀴즈가 화면에 보일 때만) */
    if (!state.shown && (space || digit)){
      e.preventDefault(); e.stopImmediatePropagation(); reveal(); return;
    }
    if (state.shown){
      var map = { Digit1:'again', Digit2:'hard', Digit3:'good', Digit4:'easy', Numpad1:'again', Numpad2:'hard', Numpad3:'good', Numpad4:'easy' };
      var g = map[e.code] || ((space || enter) ? 'good' : '');
      if (g){ e.preventDefault(); e.stopImmediatePropagation(); grade(g); }
    }
  }, true);

  /* ── ② 단어 보드 ── */
  function view(){ var v = null; try { v = JSON.parse(lsGet(VIEW_KEY, 'null')); } catch(e) {} return v || { sort:'base', view:'card' }; }
  function setView(p){ var v = view(); Object.keys(p).forEach(function(k){ v[k] = p[k]; }); lsSet(VIEW_KEY, JSON.stringify(v)); applyBoard(); }
  function stamp(n){
    var m = /^(\d{4})[.\-](\d{1,2})[.\-](\d{1,2})(?:\s+(\d{1,2}):(\d{2}))?/.exec(String(n.date || ''));
    var t = m ? new Date(+m[1], +m[2]-1, +m[3], +(m[4]||0), +(m[5]||0)).getTime() : 0;
    var id = /(\d{13})/.exec(String(n.id)); return Math.max(t, id ? +id[1] : 0, +n.mtime || 0);
  }
  function ensureBar(){
    var layout = document.getElementById('lexicon-editor-layout');
    if (!layout) return null;
    var bar = document.getElementById('lxBar');
    if (!bar){
      bar = document.createElement('div'); bar.id = 'lxBar';
      /* 정렬 · 보기(다시 그림) | 단어 수 */
      bar.innerHTML = '<span class="lx-opts"></span><span class="lx-n" aria-live="polite"></span>';
      layout.parentNode.insertBefore(bar, layout);
      bar.addEventListener('click', function(e){
        if (e.target.closest && e.target.closest('.lx-fall')){ setFind(''); return; }
        var b = e.target.closest ? e.target.closest('button[data-k]') : null; if (!b) return;
        var o = {}; o[b.getAttribute('data-k')] = b.getAttribute('data-v'); setView(o);
      });
    }
    /* 내 단어 찾기 — LOOK UP 과 단어 목록 사이 가운데 (2026-12-01). 한 번 만들고 그대로 둔다(치는 중에 다시 그리면 글자 · 커서가 날아간다) */
    var row = document.getElementById('lxFindRow');
    if (!row){
      row = document.createElement('div'); row.id = 'lxFindRow';
      row.innerHTML = '<label class="lx-find" title="내 단어장에서 찾기 — 단어 · 뜻 · 초성(예: ㅇㅅㅅㄷ). 단축키 /">'
        + '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M13 13l4.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
        + '<input id="lxQ" type="search" autocomplete="off" spellcheck="false" placeholder="내 단어 찾기 — 단어 · 뜻 · 초성" aria-label="내 단어장에서 찾기">'
        + '<kbd aria-hidden="true">/</kbd><button type="button" class="lx-qx" hidden aria-label="찾기 지우기">✕</button></label>';
      bar.parentNode.insertBefore(row, bar);
      row.addEventListener('click', function(e){
        if (e.target.closest && e.target.closest('.lx-qx')){ e.preventDefault(); setFind(''); var q0 = document.getElementById('lxQ'); if (q0) q0.focus(); }
      });
      var qi = row.querySelector('#lxQ'), tmr = 0;
      qi.addEventListener('input', function(){ clearTimeout(tmr); tmr = setTimeout(searchMine, 90); });
      qi.addEventListener('keydown', function(e){
        if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); if (qi.value) setFind(''); else qi.blur(); }
        else if (e.key === 'Enter'){ e.preventDefault(); clearTimeout(tmr); searchMine(); var c = firstShown(); if (c) showCard(c); }
      });
    } else if (row.nextSibling !== bar && bar.parentNode){ bar.parentNode.insertBefore(row, bar); }
    var v = view();
    var opt = function(k, val, txt){ return '<button type="button" data-k="' + k + '" data-v="' + val + '" class="' + (v[k] === val ? 'on' : '') + '">' + txt + '</button>'; };
    var html = '<span class="lx-g">정렬 ' + opt('sort', 'base', '기본') + opt('sort', 'new', '최근') + opt('sort', 'abc', '가나다') + opt('sort', 'due', '복습 차례') + '</span>'
      + '<span class="lx-g">보기 ' + opt('view', 'card', '카드') + opt('view', 'list', '목록') + '</span>';
    var os = bar.querySelector('.lx-opts');
    if (os && os.__h !== html){ os.innerHTML = html; os.__h = html; }
    return bar;
  }
  function applyBoard(){
    var list = document.getElementById('lexicon-sidebar-list');
    if (!list) return;
    ensureBar();
    var v = view(), k = KN();
    list.classList.toggle('lx-list', v.view === 'list');
    if (!k || !k.data) return;
    var byId = {}; (k.data.lexicon || []).forEach(function(n){ if (n && n.id) byId[n.id] = n; });
    var order = {}; (k.data.lexicon || []).forEach(function(n, i){ if (n && n.id) order[n.id] = i; });
    var t = today();
    var key = function(card){
      var n = byId[String(card.id).replace(/^item-/, '')];
      if (!n) return [9, 0, ''];
      if (v.sort === 'new') return [0, -stamp(n), ''];
      if (v.sort === 'abc') return [0, 0, String(n.title || '').trim().toLowerCase()];
      if (v.sort === 'due'){
        var due = n.srs && n.srs.due ? n.srs.due : '0000-00-00';  /* 새 단어는 맨 앞 */
        return [0, due <= t ? 0 : 1, due];
      }
      return [0, order[n.id] || 0, ''];
    };
    var parents = [];
    list.querySelectorAll('.lex-card').forEach(function(c){ if (parents.indexOf(c.parentNode) < 0) parents.push(c.parentNode); });
    parents.forEach(function(par){
      var cards = Array.prototype.filter.call(par.children, function(x){ return x.classList && x.classList.contains('lex-card'); });
      if (cards.length < 2) return;
      var anchor = cards[cards.length - 1].nextSibling;
      var sorted = cards.slice().sort(function(a, b){
        var ka = key(a), kb = key(b);
        for (var i = 0; i < 3; i++){ if (ka[i] < kb[i]) return -1; if (ka[i] > kb[i]) return 1; }
        return 0;
      });
      var same = sorted.every(function(c, i){ return c === cards[i]; });
      if (same) return;
      sorted.forEach(function(c){ par.insertBefore(c, anchor); });
    });
    markToday(list, byId, t);
    decorateXp(list);
    addTopButtons(list, byId);
    searchMine();
  }
  /* 칸 맨 위에도 [＋ 새 용어·개념 추가] (2026-12-02 · 회장님: "추가 버튼이 가장 하단에 있어 나중에 불편할 것 같다 — 위에도 하나")
     새 카드는 원래도 칸의 맨 앞(기본 정렬)에 생기므로 위 단추 바로 아래에 나온다. 카드가 4장 이상인 칸에만(적으면 아래 단추가 가깝다). */
  var TOP_MIN = 4;
  function addTopButtons(list, byId){
    Array.prototype.forEach.call(list.children, function(g){
      if (!g.classList || !g.classList.contains('note-group')) return;
      var body = null; for (var x = g.firstElementChild; x; x = x.nextElementSibling){ if (x.classList.contains('note-group-body')){ body = x; break; } }
      if (!body) return;
      var ic = g.querySelector('.note-group-header [data-gicon]'), gid = ic ? ic.getAttribute('data-gicon') : '';
      var n = 0; if (gid) Object.keys(byId).forEach(function(id){ if (byId[id].groupId === gid) n++; });
      var top = body.firstElementChild && body.firstElementChild.classList.contains('lx-add-top') ? body.firstElementChild : null;
      if (!gid || n < TOP_MIN){ if (top) top.remove(); return; }
      if (top) return;
      var b = document.createElement('button'); b.type = 'button'; b.className = 'kanban-add-btn lx-add-top';
      b.innerHTML = '&#43; 새 용어·개념 추가'; b.title = '이 칸 맨 위에 새 단어 카드를 만듭니다';
      b.onclick = function(e){ e.stopPropagation(); var k = KN(); if (k) k.create('lexicon', gid); };
      body.insertBefore(b, body.firstChild);
    });
  }
  /* 오늘 넣은 단어에 작은 'today' (2026-11-26 · 회장님: "오늘 새로 넣은 단어에 today 라고 작게 붙여 주면 귀여울 것 같다")
     넣은 날 = 카드를 만들 때 적힌 date('2026.11.26 09:12' — 단어장은 고쳐도 date 가 바뀌지 않는다), 없으면 id 의 13자리 시각.
     글자는 단어 · 뜻 칸 밖에 따로 둔다 — 고쳐 쓰는 칸 안에 넣으면 단어 이름에 'today' 가 섞여 저장된다. */
  function addedDay(n){
    var m = /^(\d{4})[.\-\/](\d{1,2})[.\-\/](\d{1,2})/.exec(String(n.date || ''));
    if (m) return m[1] + '-' + pad(+m[2]) + '-' + pad(+m[3]);
    var id = /(\d{13})/.exec(String(n.id || ''));
    return id ? dstr(new Date(+id[1])) : '';
  }
  function markToday(list, byId, t){
    list.querySelectorAll('.lex-card').forEach(function(c){
      var n = byId[String(c.id).replace(/^item-/, '')];
      var on = !!(n && addedDay(n) === t), tag = null;
      for (var x = c.firstElementChild; x; x = x.nextElementSibling){ if (x.classList.contains('lx-today')){ tag = x; break; } }
      c.classList.toggle('lx-new', on);
      if (on && !tag){
        tag = document.createElement('span'); tag.className = 'lx-today'; tag.textContent = 'today';
        tag.title = '오늘 넣은 단어'; tag.setAttribute('aria-label', '오늘 넣은 단어');
        var term = c.querySelector('.lex-term');
        c.insertBefore(tag, term ? term.nextSibling : null);
      } else if (!on && tag) c.removeChild(tag);
    });
  }

  /* ── 내 단어 찾기 (2026-11-30 · 회장님: "추가한 단어들이 많아질 때를 대비해서 내 단어들을 검색해서 손쉽게 찾을 수 있는 기능") ──
     정렬 · 보기 줄 오른쪽 찾기 칸(#lxQ · 단축키 /). 단어 · 뜻에서 찾는다 — 띄어쓰기 · 대소문자 · 하이픈 · 문장부호는 무시하고,
     여러 낱말을 치면 모두 들어간 것만. 한글 초성만 치면(ㅇㅅㅅㄷ) 단어의 초성으로 찾는다.
     맞는 카드만 남기고(카드 · 목록 두 보기 모두), 접어 둔 칸에 맞는 단어가 있으면 찾는 동안만 펼친다. Esc = 지우기 · Enter = 첫 카드로.
     ⚠ 2026-11-30 부터 LOOK UP 칸은 단어장을 거르지 않는다(예전 V-4 · 11-26 방식 — 찾은 말이 단어장에 없으면 카드가 사라진 듯 보였다).
       대신 LOOK UP 칸 아래 '이미 내 사전에 있어요' 알림(#lkMine) — 누르면 이 찾기 칸으로 넘어와 그 카드만 보인다. */
  var CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  function choOf(s){
    var o = '';
    for (var i = 0; i < s.length; i++){ var c = s.charCodeAt(i); o += (c >= 0xAC00 && c <= 0xD7A3) ? CHO.charAt(Math.floor((c - 0xAC00) / 588)) : s.charAt(i); }
    return o;
  }
  function normS(s){ return String(s || '').toLowerCase().replace(/[\s\-‐-―·•.,'"‘’“”()\[\]{}\/\\:;!?~_]/g, ''); }
  function matcher(q){
    var toks = String(q || '').trim().split(/\s+/).map(normS).filter(Boolean);
    if (!toks.length) return null;
    return function(term, def){
      var a = normS(term), b = normS(def), ca = null;
      return toks.every(function(t){
        if (a.indexOf(t) >= 0 || b.indexOf(t) >= 0) return true;
        if (/^[ㄱ-ㅎ]+$/.test(t)){ if (ca == null) ca = normS(choOf(String(term || ''))); return ca.indexOf(t) >= 0; }
        return false;
      });
    };
  }
  function cardText(c){
    var tm = c.querySelector('.lex-term'), df = c.querySelector('.lex-def');   /* 단어 · 뜻만 (today 표시 · 단추 글자는 빼고) */
    return [tm ? tm.textContent : '', df ? df.textContent : ''];
  }
  /* 화면에 그려진(펼친 칸 밖에 숨은 것은 빼고) 첫 카드 */
  function firstShown(){
    var cs = document.querySelectorAll('#lexicon-sidebar-list .lex-card:not(.lx-hide)');
    for (var i = 0; i < cs.length; i++) if (cs[i].getClientRects().length && !inGhost(cs[i])) return cs[i];
    return null;
  }
  function inGhost(c){ return !!(c.closest && c.closest('.lx-xp-ghost')); }
  function showCard(c){
    /* 펼친 칸 밖(숨은 칸)의 카드면 먼저 세 칸으로 돌아간다 */
    if (XP.id && !c.getClientRects().length){ setXp('', false); }
    try { c.scrollIntoView({ behavior:'smooth', block:'center' }); } catch(e) { c.scrollIntoView(); }
    c.classList.add('lk-flash'); setTimeout(function(){ c.classList.remove('lk-flash'); }, 1400);
  }
  function setFind(q){
    var i = document.getElementById('lxQ');
    if (!i) return;
    i.value = q; searchMine();
  }
  function searchMine(){
    var list = document.getElementById('lexicon-sidebar-list');
    if (!list) return;
    var inp = document.getElementById('lxQ'), raw = inp ? String(inp.value || '').trim() : '', m = matcher(raw);
    /* 한 칸을 펼쳐 보고 있으면 그 칸 안에서 센다 — 다른 칸에서 맞은 수는 따로(hitsOut) */
    var G = XP.id ? groupEl(list, XP.id) : null;
    var cards = list.querySelectorAll('.lex-card'), hits = 0, hitsOut = 0, nIn = 0;
    cards.forEach(function(c){
      if (inGhost(c)) return;
      var mine = !G || G.contains(c), ok = true;
      if (mine) nIn++;
      if (m){ var t = cardText(c); ok = m(t[0], t[1]); if (ok){ if (mine) hits++; else hitsOut++; } }
      c.classList.toggle('lx-hide', !ok);
    });
    list.classList.toggle('lx-srch', !!m);
    list.querySelectorAll('.note-group').forEach(function(g){
      if (g.classList.contains('lx-xp-ghost')) return;
      var any = !!g.querySelector('.lex-card:not(.lx-hide)');
      g.classList.toggle('lx-none', !!m && !any);
      if (m && any && g.classList.contains('collapsed')){ g.classList.remove('collapsed'); g.classList.add('lx-unc'); }   /* 찾는 동안만 펼침 */
      else if ((!m || !any) && g.classList.contains('lx-unc')){ g.classList.remove('lx-unc'); g.classList.add('collapsed'); }
    });
    var bar = document.getElementById('lxBar');
    if (bar){
      var n = bar.querySelector('.lx-n');
      var total = 0, k = KN(); total = ((k && k.data && k.data.lexicon) || []).filter(valid).length;
      var nh = m ? '<span class="lx-fpill"><span class="lx-fq" title="‘' + esc(raw) + '’ 로 거르는 중">‘' + esc(raw) + '’</span>'
                   + '<span class="lx-ft">찾음 <b>' + hits + '</b> / ' + nIn + (G && hitsOut ? ' <span class="lx-n-o">· 다른 칸 ' + hitsOut + '</span>' : '') + '</span>'
                   + '<button type="button" class="lx-fall" title="거르기를 풀고 모든 단어 보기">모두 보기</button></span>'
                 : '단어 ' + total + '개';
      if (n && n.__h !== nh){ n.innerHTML = nh; n.__h = nh; }
    }
    var fd = document.querySelector('#lxFindRow .lx-find'), qx = fd && fd.querySelector('.lx-qx');
    if (fd) fd.classList.toggle('has', !!raw);
    if (qx) qx.hidden = !raw;
    paintFilter(m && !hits ? raw : '', G ? hitsOut : 0);
    hintLookup();
  }
  /* 찾는 단어가 하나도 없을 때만 띠 — [LOOK UP 에서 찾기] 는 그 글자를 LOOK UP 칸에 넣어 사전에서 찾는다.
     한 칸을 펼쳐 둔 채 그 칸에만 없을 때(other > 0)는 [세 칸 모두 보기] — 돌아가서 다른 칸의 단어를 보여 준다 */
  function paintFilter(raw, other){
    var bar = document.getElementById('lxBar');
    var f = document.getElementById('lxFlt');
    if (!raw){ if (f){ f.hidden = true; f.innerHTML = ''; } return; }
    if (!bar) return;
    if (!f){
      f = document.createElement('div'); f.id = 'lxFlt'; f.setAttribute('role', 'status');
      bar.parentNode.insertBefore(f, bar.nextSibling);
      f.addEventListener('click', function(e){
        if (!e.target.closest) return;
        if (e.target.closest('.lx-flt-x')){ setFind(''); return; }
        if (e.target.closest('.lx-flt-all')){ setXp('', true); return; }
        if (e.target.closest('.lx-flt-lk')){
          var q = document.getElementById('lxQ'), lk = document.getElementById('lkQ'), v = q ? q.value.trim() : '';
          if (lk && v){
            lk.value = v; try { lk.dispatchEvent(new Event('input', { bubbles: true })); } catch(x) {}
            var fm = document.getElementById('lkForm');
            try { lk.scrollIntoView({ behavior:'smooth', block:'center' }); } catch(x) {}
            lk.focus();
            if (fm){ try { if (fm.requestSubmit) fm.requestSubmit(); else fm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); } catch(x) {} }
          }
        }
      });
    }
    f.hidden = false;
    f.innerHTML = other
      ? '<span>이 칸에는 <b>‘' + esc(raw) + '’</b> 이(가) 들어간 단어가 없고, 다른 칸에 <b>' + other + '개</b> 있어요</span>'
        + '<button type="button" class="lx-flt-all">' + (topCount() === 3 ? '세 칸 모두 보기' : '모든 칸 보기') + '</button><button type="button" class="lx-flt-x">✕ 지우기</button>'
      : '<span>내 단어장에 <b>‘' + esc(raw) + '’</b> 이(가) 들어간 단어가 없어요</span>'
        + '<button type="button" class="lx-flt-lk">LOOK UP 에서 찾기</button><button type="button" class="lx-flt-x">✕ 지우기</button>';
  }
  /* LOOK UP 칸에 친 말이 이미 내 사전에 있으면 알려 준다(거르지는 않는다) — 같은 말 카드에는 노란 테두리 */
  function hintLookup(){
    var inp = document.getElementById('lkQ'), list = document.getElementById('lexicon-sidebar-list');
    var raw = inp ? String(inp.value || '').trim() : '', m = matcher(raw), q = normS(raw);
    var hits = 0, exact = null, exactT = '';
    if (list) list.querySelectorAll('.lex-card').forEach(function(c){
      if (inGhost(c)) return;
      var t = cardText(c), ex = !!q && normS(t[0]) === q;
      c.classList.toggle('lx-hit', ex);
      if (ex && !exact){ exact = c; exactT = String(t[0]).trim(); }
      if (m && m(t[0], t[1])) hits++;
    });
    var form = document.getElementById('lkForm'), mine = document.getElementById('lkMine');
    if (form && !mine){
      mine = document.createElement('div'); mine.id = 'lkMine'; mine.hidden = true; mine.setAttribute('role', 'button'); mine.tabIndex = 0;
      form.parentNode.insertBefore(mine, form.nextSibling);
      var go = function(){
        var lk = document.getElementById('lkQ'), v = lk ? lk.value.trim() : '';
        if (!v) return;
        var ex = document.querySelector('#lexicon-sidebar-list .lex-card.lx-hit');
        setFind(ex ? String((ex.querySelector('.lex-term') || {}).textContent || v).trim() : v);
        var c = ex && !ex.classList.contains('lx-hide') ? ex : firstShown();
        if (c) showCard(c);
      };
      mine.addEventListener('click', go);
      mine.addEventListener('keydown', function(e){ if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); go(); } });
    }
    if (mine){
      if (exact){ mine.hidden = false; mine.innerHTML = '이미 내 사전에 있어요 — <b>‘' + esc(exactT) + '’</b> 카드 보기 ↓'; }
      else if (hits){ mine.hidden = false; mine.innerHTML = '내 사전에 ‘' + esc(raw) + '’ 이(가) 들어간 단어 <b>' + hits + '개</b> — 아래에서 보기 ↓'; }
      else { mine.hidden = true; mine.innerHTML = ''; }
    }
  }
  /* 단축키 / — 단어장 화면에서 글을 쓰는 중이 아닐 때 찾기 칸으로 */
  function onSlash(e){
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    var a = document.activeElement, tag = a && a.tagName;
    if (a && (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || a.isContentEditable)) return;
    var pane = document.getElementById('page-lexicon'), q = document.getElementById('lxQ');
    if (!pane || !q || !q.offsetParent) return;
    var r = pane.getBoundingClientRect(); if (r.height < 10) return;
    e.preventDefault(); q.focus(); try { q.select(); } catch(x) {}
  }

  /* ── ④ 칸 펼쳐보기 (2026-12-01 · 회장님: "각 파트 제목 오른쪽에 '펼쳐보기' — 누르면 세 파트 목록 칸 전체 바깥 크기에 맞게
        그 파트가 커져서 그 단어들만 보이게. 커질 때 자연스럽고 고급스러운 애니메이션. '돌아가기'를 누르면 기본 세 파트로") ──
     · 상태는 이 창에서만(XP.id — 새로고침하면 기본 세 칸). renderSidebar 가 다시 그려도 applyBoard → decorateXp 가 다시 입힌다.
     · 움직임(560ms · 끝이 부드럽게 멎는 곡선):
         흰 판(.lx-xp-shell)이 옛 자리에서 새 자리로 커진다(왼쪽 · 위 · 폭 · 높이 — 글자가 없는 빈 판이라 늘여도 찌그러지지 않는다).
         고른 칸은 판이 커지는 만큼만 보이게 잘라 두고(clip-path), 머리 줄은 같은 곡선으로 미끄러지며 폭이 늘어난다(개수 · +토글이 따라 밀려 간다).
         다른 칸은 사본(.lx-xp-ghost)을 옛 자리에 두고 판 아래에서 살짝 작아지며 사라지게, 고른 칸의 옛 카드도 사본으로 잠깐 흐려지게.
         카드는 판이 거의 다 커졌을 때 왼쪽 위부터 물결처럼 떠오른다(화면에 보이는 것만).
       돌아갈 때는 거꾸로 — 판이 제 칸으로 줄어들며 그 아래에서 다른 칸이 다시 떠오른다. 깊이 내려와 있었다면 목록 첫머리로 함께 올라간다.
     · 펼친 칸의 머리는 내려도 메뉴 띠 아래에 붙어 있다(sticky) — '돌아가기'가 늘 손 닿는 곳에. Esc 도 돌아가기(글을 쓰는 중이 아닐 때).
     · 펼친 채 찾으면 그 칸 안에서 찾고, 다른 칸에만 있으면 띠에 [세 칸 모두 보기]. 다른 칸에 방금 넣은 단어가 생기면(LOOK UP 저장 등) 세 칸으로.
     · '움직임 줄이기' 설정이면 움직임 없이 바로 바뀐다. */
  var XP = { id: '', busy: false, fin: null };
  var XP_MS = 560, XP_EASE = 'cubic-bezier(.22,1,.36,1)';
  var XP_IC = {
    open: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.5 2.5h4v4M13.5 2.5 9 7M6.5 13.5h-4v-4M2.5 13.5 7 9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    back: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.5 6.5h-4v-4M9.5 6.5 14 2M2.5 9.5h4v4M6.5 9.5 2 14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  function reduceMotion(){ try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch(e) { return false; } }
  function topGroups(list){
    var out = [];
    for (var c = list.firstElementChild; c; c = c.nextElementSibling)
      if (c.classList.contains('note-group') && !c.classList.contains('lx-xp-ghost')) out.push(c);
    return out;
  }
  function topCount(){ var l = document.getElementById('lexicon-sidebar-list'); return l ? topGroups(l).length : 0; }
  function gidOf(g){ var h = g.firstElementChild, n = h && h.querySelector('[data-gname]'); return n ? n.getAttribute('data-gname') : ''; }
  function groupEl(list, id){ var gs = topGroups(list); for (var i = 0; i < gs.length; i++) if (gidOf(gs[i]) === id) return gs[i]; return null; }
  function paintXpBtn(b, on, name){
    var h = (on ? XP_IC.back : XP_IC.open) + '<span class="lx-xp-t">' + (on ? '돌아가기' : '펼쳐보기') + '</span>';
    if (b.__h !== h){ b.innerHTML = h; b.__h = h; }
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    var n = topCount(), t = on ? (n === 3 ? '세 칸으로 돌아가기' : '모든 칸으로 돌아가기') + ' (Esc)' : '‘' + (name || '이 칸') + '’ 단어만 크게 보기';
    if (b.title !== t){ b.title = t; b.setAttribute('aria-label', t); }
  }
  /* 펼쳐 둔 사이 다른 칸에 '방금 만든' 단어가 생겼는지 — 카드 id 의 13자리 시각이 20초 안 */
  var seenCards = null;
  function freshOutside(list){
    var ids = {}, fresh = [];
    list.querySelectorAll('.lex-card').forEach(function(c){ if (inGhost(c)) return; ids[c.id] = 1; if (seenCards && !seenCards[c.id]) fresh.push(c); });
    seenCards = ids;
    if (!XP.id || !fresh.length) return false;
    var G = groupEl(list, XP.id), now = Date.now();
    return fresh.some(function(c){
      if (G && G.contains(c)) return false;
      var m = /(\d{13})/.exec(c.id || ''); return !!m && Math.abs(now - +m[1]) < 20000;
    });
  }
  function decorateXp(list){
    var gs = topGroups(list);
    var fo = freshOutside(list);
    if (XP.id && (fo || !groupEl(list, XP.id))) XP.id = '';
    var on = !!XP.id;
    list.classList.toggle('lx-xpd', on);
    var lay = document.getElementById('lexicon-editor-layout'); if (lay) lay.classList.toggle('lx-xpd-on', on);
    gs.forEach(function(g){
      var id = gidOf(g), h = g.firstElementChild;
      if (!id || !h || !h.classList.contains('note-group-header')) return;
      var nm = null, b = null;
      for (var x = h.firstElementChild; x; x = x.nextElementSibling){
        if (x.classList.contains('note-group-name')) nm = x;
        else if (x.classList.contains('lx-xp')) b = x;
      }
      if (!b){
        b = document.createElement('button'); b.type = 'button'; b.className = 'lx-xp';
        b.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); toggleXp(id); });
        b.addEventListener('dblclick', function(e){ e.stopPropagation(); });
        h.insertBefore(b, nm ? nm.nextSibling : null);
      }
      var me = on && XP.id === id;
      g.classList.toggle('lx-xp-on', me);
      paintXpBtn(b, me, nm ? nm.textContent.trim() : '');
    });
  }
  function toggleXp(id){ if (XP.busy) return; setXp(XP.id === id ? '' : id, true); }
  function setXp(next, animate){
    next = next || '';
    var list = document.getElementById('lexicon-sidebar-list');
    if (XP.busy && XP.fin) XP.fin();
    if (XP.id === next) return;
    if (!list){ XP.id = next; return; }
    if (next && !groupEl(list, next)) return;
    if (animate && !reduceMotion() && list.getClientRects().length && typeof list.animate === 'function') runXp(list, next);
    else { XP.id = next; decorateXp(list); searchMine(); }
  }
  function rel(el, L){ var r = el.getBoundingClientRect(); return { x: r.left - L.left, y: r.top - L.top, w: r.width, h: r.height }; }
  function bodyOf(g){ for (var c = g.firstElementChild; c; c = c.nextElementSibling) if (c.classList.contains('note-group-body')) return c; return null; }
  function runXp(list, next){
    var prev = XP.id, expand = !!next, fid = expand ? next : prev;
    var G = groupEl(list, fid);
    if (!G){ XP.id = next; decorateXp(list); searchMine(); return; }
    var H = G.firstElementChild;
    XP.busy = true;
    var L0 = list.getBoundingClientRect();
    var from = rel(G, L0), h0 = rel(H, L0), lh0 = L0.height;
    var others = topGroups(list).filter(function(g){ return g !== G && g.getClientRects().length; });
    var fx = [], A = [];
    list.classList.add('lx-xp-run');
    /* 사본 — 지금 보이는 모습만 얼려 둔다. 칸 상자(흰 판 · 테두리)는 얕게 복사하고, 머리 줄과 '화면에 보이는' 카드만
       제자리(절대 좌표)에 복사한다 — 단어가 수백 개여도 복사가 화면에 보이는 수십 장으로 끝난다(펼치는 첫 반응이 빠르게).
       칸 안 스크롤로 가려진 카드는 칸 본문 상자(.lx-xp-gbox · overflow hidden)가 그대로 가린다. */
    var vh0 = window.innerHeight || 800;
    function pin(el, x, y, w, h){
      [['position','absolute'],['left',x + 'px'],['top',y + 'px'],['width',w + 'px'],['height',h + 'px'],['margin','0'],['transform','none']].forEach(function(p){ el.style.setProperty(p[0], p[1], 'important'); });
    }
    function ghost(src, r, z, onlyBody){
      var c = src.cloneNode(false), gr = src.getBoundingClientRect(), bl = src.clientLeft, bt = src.clientTop;
      c.removeAttribute('id');
      c.classList.remove('lx-xp-on', 'lx-xp-anim'); c.classList.add('lx-xp-ghost'); if (onlyBody) c.classList.add('lx-xp-gbody');
      c.setAttribute('aria-hidden', 'true'); c.setAttribute('inert', '');
      [['position','absolute'],['left',r.x + 'px'],['top',r.y + 'px'],['width',r.w + 'px'],['height',r.h + 'px'],['min-height','0'],['max-height','none'],
       ['margin','0'],['z-index',String(z)],['overflow','hidden'],['grid-column','auto'],['display','block']].forEach(function(p){ c.style.setProperty(p[0], p[1], 'important'); });
      var h = src.firstElementChild;
      if (!onlyBody && h && h.classList.contains('note-group-header')){
        var hr = h.getBoundingClientRect(), hc = h.cloneNode(true);
        pin(hc, hr.left - gr.left - bl, hr.top - gr.top - bt, hr.width, hr.height); c.appendChild(hc);
      }
      var body = bodyOf(src);
      if (body && body.getClientRects().length){
        var br = body.getBoundingClientRect(), box = document.createElement('div');
        box.className = 'lx-xp-gbox';
        pin(box, br.left - gr.left - bl, br.top - gr.top - bt, br.width, br.height);
        box.style.setProperty('overflow', 'hidden', 'important');
        var top = Math.max(br.top, -40), bot = Math.min(br.bottom, vh0 + 40);
        for (var k = body.firstElementChild; k; k = k.nextElementSibling){
          if (!k.getClientRects().length) continue;
          var kr = k.getBoundingClientRect();
          if (kr.bottom < top || kr.top > bot) continue;
          var kc = k.cloneNode(true);
          pin(kc, kr.left - br.left, kr.top - br.top, kr.width, kr.height);
          box.appendChild(kc);
        }
        c.appendChild(box);
      }
      Array.prototype.forEach.call(c.querySelectorAll('[id]'), function(x){ x.removeAttribute('id'); });
      list.appendChild(c);
      fx.push(c); return c;
    }
    var gG = ghost(G, from, 3, true);
    var gO = others.map(function(g){ return ghost(g, rel(g, L0), 1, false); });
    var shell = document.createElement('div'); shell.className = 'lx-xp-shell'; shell.setAttribute('aria-hidden', 'true');
    shell.style.left = from.x + 'px'; shell.style.top = from.y + 'px'; shell.style.width = from.w + 'px'; shell.style.height = from.h + 'px';
    list.appendChild(shell); fx.push(shell);

    /* 상태를 바꾸고 새 자리를 잰다 */
    XP.id = next;
    decorateXp(list);
    G.classList.add('lx-xp-anim');
    /* 찾는 중이면 지금(칸의 보이는 카드가 달라질 수 있다), 아니면 개수 글만 바뀌므로 움직임을 걸어 둔 뒤에 */
    var qv = document.getElementById('lxQ'), qNow = !!(qv && String(qv.value || '').trim());
    if (qNow) searchMine();
    var L1 = list.getBoundingClientRect();
    var to = rel(G, L1), h1 = rel(H, L1), lh1 = L1.height;
    /* 새 자리의 머리가 화면 밖(위)이거나 너무 아래면 — 그 칸 머리가 메뉴 띠 바로 아래에 오도록 같이 미끄러진다
       (휴대폰처럼 칸이 위아래로 쌓인 화면 · 펼친 칸을 깊이 내려 보다가 돌아갈 때. 좌표는 목록 기준이라 움직임과 어긋나지 않는다) */
    var navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nn-nav-h')) || 56;
    var topNow = L1.top + to.y, vh0 = window.innerHeight || 800;
    if (topNow < navH + 8 || topNow > vh0 * 0.72){
      try { window.scrollTo({ top: Math.max(0, window.pageYOffset + topNow - navH - 16), behavior: 'smooth' }); } catch(e) {}
    }

    var o = { duration: XP_MS, easing: XP_EASE, fill: 'both' };
    var SH0 = '0 6px 20px rgba(0,0,0,.25)', SH1 = '0 30px 70px -18px rgba(0,0,0,.5)';
    A.push(shell.animate([
      { left: from.x + 'px', top: from.y + 'px', width: from.w + 'px', height: from.h + 'px', boxShadow: SH0 },
      { offset: 0.5, boxShadow: SH1 },
      { left: to.x + 'px', top: to.y + 'px', width: to.w + 'px', height: to.h + 'px', boxShadow: SH0 }
    ], o));
    if (expand){
      var it = Math.max(0, from.y - to.y), il = Math.max(0, from.x - to.x),
          ir = Math.max(0, (to.x + to.w) - (from.x + from.w)), ib = Math.max(0, (to.y + to.h) - (from.y + from.h));
      A.push(G.animate([{ clipPath: 'inset(' + it + 'px ' + ir + 'px ' + ib + 'px ' + il + 'px round 12px)' }, { clipPath: 'inset(0px 0px 0px 0px round 12px)' }], o));
    }
    H.style.boxSizing = 'border-box';
    A.push(H.animate([
      { transform: 'translate(' + (h0.x - h1.x) + 'px,' + (h0.y - h1.y) + 'px)', width: h0.w + 'px' },
      { transform: 'translate(0px,0px)', width: h1.w + 'px' }
    ], o));
    A.push(gG.animate([{ opacity: 1 }, { opacity: 0 }], { duration: expand ? 170 : 210, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' }));
    /* 돌아갈 때 — 넓은 칸의 옛 카드가 다시 떠오르는 다른 칸 위로 겹쳐 보이지 않게, 줄어드는 판 안쪽만 보이게 자른다 */
    if (!expand){
      var ct = Math.max(0, to.y - from.y), cl = Math.max(0, to.x - from.x),
          cr = Math.max(0, (from.x + from.w) - (to.x + to.w)), cb = Math.max(0, (from.y + from.h) - (to.y + to.h));
      A.push(gG.animate([{ clipPath: 'inset(0px 0px 0px 0px round 12px)' }, { clipPath: 'inset(' + ct + 'px ' + cr + 'px ' + cb + 'px ' + cl + 'px round 12px)' }], o));
    }
    gO.forEach(function(c){
      A.push(c.animate([{ opacity: 1, transform: 'none', filter: 'blur(0px)' }, { opacity: 0, transform: 'scale(.965)', filter: 'blur(2px)' }],
        { duration: 320, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }));
    });
    if (!expand){
      topGroups(list).forEach(function(g){
        if (g === G) return;
        A.push(g.animate([{ opacity: 0, transform: 'translateY(12px) scale(.975)' }, { opacity: 1, transform: 'none' }],
          { duration: 480, delay: 70, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
      });
    }
    /* 카드 — 판이 거의 다 커졌을 때 왼쪽 위부터 물결처럼 (화면 안에 있는 것만) */
    var body = bodyOf(G), vh = window.innerHeight || 800, maxD = 0, base = expand ? 150 : 210;
    if (body) Array.prototype.forEach.call(body.children, function(k){
      if (!k.getClientRects().length) return;
      var r = k.getBoundingClientRect();
      if (r.bottom < -20 || r.top > vh + 20) return;
      var d = base + Math.min(360, Math.max(0, Math.round((r.top - L1.top - to.y) * 0.32 + (r.left - L1.left - to.x) * 0.07)));
      if (d > maxD) maxD = d;
      A.push(k.animate([{ opacity: 0, transform: 'translateY(10px) scale(.985)' }, { opacity: 1, transform: 'none' }],
        { duration: 420, delay: d, easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'backwards' }));
    });
    /* 목록이 짧아지면 아래 내용이 한 번에 튀어 오르지 않게 */
    if (lh1 < lh0 - 1) A.push(list.animate([{ minHeight: lh0 + 'px' }, { minHeight: lh1 + 'px' }], { duration: XP_MS, easing: XP_EASE }));

    if (!qNow) searchMine();
    var done = false;
    function fin(){
      if (done) return; done = true;
      A.forEach(function(a){ try { a.cancel(); } catch(e) {} });
      fx.forEach(function(x){ if (x.parentNode) x.parentNode.removeChild(x); });
      G.classList.remove('lx-xp-anim'); H.style.boxSizing = '';
      list.classList.remove('lx-xp-run');
      XP.busy = false; XP.fin = null;
    }
    XP.fin = fin;
    setTimeout(fin, Math.max(XP_MS, maxD + 420) + 40);
  }
  function keepScroll(){
    var L = document.getElementById('lexicon-sidebar-list'); if (!L) return null;
    var m = {}, any = false;
    topGroups(L).forEach(function(g){ var b = bodyOf(g), id = gidOf(g); if (b && id && b.scrollTop > 0){ m[id] = b.scrollTop; any = true; } });
    return any ? m : null;
  }
  function restoreScroll(m){
    var L = document.getElementById('lexicon-sidebar-list'); if (!L) return;
    Object.keys(m).forEach(function(id){ var g = groupEl(L, id), b = g && bodyOf(g); if (b) b.scrollTop = m[id]; });
  }
  /* 새로 저장한 카드가 칸 안 스크롤에 가려져 있으면 칸만 살짝 굴려 보여 준다(페이지는 그대로) */
  function revealInColumn(card){
    if (!card || !card.getClientRects().length) return;
    var g = card.closest ? card.closest('#lexicon-sidebar-list > .note-group') : null, b = g && bodyOf(g);
    if (!b || b.scrollHeight <= b.clientHeight + 2) return;
    var br = b.getBoundingClientRect(), cr = card.getBoundingClientRect();
    if (cr.top >= br.top && cr.bottom <= br.bottom) return;
    var top = b.scrollTop + (cr.top - br.top) - 10;
    try { b.scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); } catch(e) { b.scrollTop = Math.max(0, top); }
  }

  /* Esc — 펼친 칸에서 세 칸으로 (글을 쓰는 중 · 다른 창이 떠 있을 때는 넘긴다) */
  function onXpKey(e){
    if (e.key !== 'Escape' || !XP.id || e.defaultPrevented) return;
    var a = document.activeElement, tag = a && a.tagName;
    if (a && (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || a.isContentEditable)) return;
    if (document.querySelector('#nnSetOv, .bga-ov, .ks-ov, #capOv.show, #tkOv, #cmdkOv.show, .hub-modal-ov')) return;
    var pane = document.getElementById('page-lexicon');
    if (!pane || !pane.getClientRects().length || pane.getBoundingClientRect().height < 10) return;
    e.preventDefault(); setXp('', true);
  }

  /* ── 엮기 ── */
  function copyProps(from, to){ try { Object.keys(from).forEach(function(p){ if (!(p in to)) to[p] = from[p]; }); } catch(e) {} }
  function hook(){
    var k = KN(); if (!k) return false;
    /* 퀴즈를 새것으로 바꿔 끼운다 — nn-core 의 renderSidebar('lexicon') 가 이것을 부른다 */
    if (!k._buildLexQuiz.__srs){ var b = function(){ return build(); }; b.__srs = true; k._buildLexQuiz = b; }
    if (!k.renderSidebar.__srs){
      var o = k.renderSidebar;
      /* 다시 그려도 칸마다 보던 자리(칸 안 스크롤)를 지킨다 — 예전엔 단어를 저장하거나 ○✓ 를 누를 때마다 칸이 맨 위로 튀어
         '보던 단어들이 사라졌다'고 느껴졌다 (2026-12-01) */
      var w = function(type){
        var keep = (type === 'lexicon') ? keepScroll() : null;
        var r = o.apply(this, arguments);
        if (type === 'lexicon') { try { applyBoard(); } catch(e) {} if (keep) restoreScroll(keep); }
        return r;
      };
      copyProps(o, w); w.__srs = true; k.renderSidebar = w;
    }
    return true;
  }
  /* ── 겹치는 단어 알림 (2026-12-08 · §0-AT) ──
     '+ 새 용어·개념 추가'로 만든 카드(또는 고치는 카드)의 단어 칸에 적은 말이 이미 내 사전에 있으면 카드 안에 한 줄:
       ⚠ 이미 내 사전에 있어요 — ‘유동성’ · 경제 관련  [그 카드 보기] [이 카드 지우기] [그대로 두기]
     같은 말로 보는 기준은 LOOK UP 과 하나(nn-lookup 의 __nnLookup.dup — 띄어쓰기 · 대소문자 · 괄호 앞 부분). 적는 동안 0.3초마다 · 칸을 떠날 때 바로. */
  var dupTimer = null;
  function normLite(t){ return String(t || '').toLowerCase().replace(/[\s·\-_.]/g, ''); }
  function dupFor(text, id){
    var L = window.__nnLookup;
    if (L && L.dup) return L.dup(text, id);
    var k = KN(), a = (k && k.data && k.data.lexicon) || [], t = normLite(text);
    if (!t) return null;
    for (var i = 0; i < a.length; i++){ var n = a[i]; if (n && n.id !== id && normLite(n.title) === t) return n; }
    return null;
  }
  function checkDup(term){
    var card = term && term.closest ? term.closest('.lex-card') : null; if (!card) return;
    var id = String(card.id || '').replace(/^item-/, ''), text = String(term.textContent || '').trim();
    var box = null; for (var x = card.firstElementChild; x; x = x.nextElementSibling){ if (x.classList.contains('lx-dup')){ box = x; break; } }
    var d = text ? dupFor(text, id) : null;
    var key = d ? d.id + '|' + text : '';
    if (!d || card.__dupOk === key){ if (box) box.remove(); return; }
    var gn = '';
    try { gn = window.__nnLookup && window.__nnLookup.groupName ? window.__nnLookup.groupName(d.groupId) : ''; } catch(e) {}
    var def = String(d.content || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    var html = '⚠ <b>이미 내 사전에 있어요</b> — ‘' + esc(d.title) + '’' + (gn ? ' · ' + esc(gn) : '')
      + (def ? '<br><span style="opacity:.75">' + esc(def.length > 60 ? def.slice(0, 60) + '…' : def) + '</span>' : '')
      + '<div class="lxd-a"><button type="button" data-xd="see">그 카드 보기</button><button type="button" data-xd="del">이 카드 지우기</button><button type="button" data-xd="ok">그대로 두기</button></div>';
    if (!box){
      box = document.createElement('div'); box.className = 'lx-dup'; box.setAttribute('role', 'status'); box.setAttribute('contenteditable', 'false');
      card.appendChild(box);
    }
    box.setAttribute('data-dup', d.id); box.setAttribute('data-key', key);
    if (box.__h !== html){ box.innerHTML = html; box.__h = html; }
  }
  function onDupClick(e){
    var b = e.target.closest ? e.target.closest('.lx-dup [data-xd]') : null; if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var box = b.closest('.lx-dup'), card = box.closest('.lex-card'), id = String(card.id || '').replace(/^item-/, '');
    var a = b.getAttribute('data-xd'), other = box.getAttribute('data-dup');
    if (a === 'see'){ openCard(other); return; }
    if (a === 'ok'){ card.__dupOk = box.getAttribute('data-key'); box.remove(); return; }
    if (a === 'del'){ var k = KN(); if (k && k.delete) k.delete('lexicon', id, e); }
  }
  function bindDup(){
    document.addEventListener('input', function(e){
      var t = e.target; if (!t || !t.classList || !t.classList.contains('lex-term')) return;
      clearTimeout(dupTimer); dupTimer = setTimeout(function(){ checkDup(t); }, 300);
    }, true);
    document.addEventListener('focusout', function(e){
      var t = e.target; if (!t || !t.classList || !t.classList.contains('lex-term')) return;
      clearTimeout(dupTimer); checkDup(t);
    }, true);
    document.addEventListener('click', onDupClick, true);
  }

  function boot(){
    injectCss();
    bindDup();
    if (hook()){
      try { if (document.getElementById('lexicon-sidebar-list')) KN().renderSidebar('lexicon'); } catch(e) {}
    } else setTimeout(boot, 300);
    document.addEventListener('input', function(e){ if (e.target && e.target.id === 'lkQ') hintLookup(); }, true);
    document.addEventListener('click', function(e){ if (e.target && e.target.closest && e.target.closest('#lkX')) setTimeout(hintLookup, 0); }, true);
    document.addEventListener('keydown', onSlash);
    document.addEventListener('keydown', onXpKey);
    window.addEventListener('nn:vault-reloaded', function(){ try { refresh(); } catch(e) {} });
    window.addEventListener('popstate', function(){ if (focusOn) closeFocus(); });
    watchFit(); fitSoon();
  }

  window.__nnSrs = { dueCount: dueAll, counts: counts, queue: queue, rate: rate, plan: plan, planAll: planAll, mem: mem, refresh: refresh, applyBoard: applyBoard,
                     params: params, setParams: setParams, defaults: W_DEF.slice(), log: readLog, logStats: logStats, mergeLog: mergeLog,
                     exportCsv: exportCsv, downloadCsv: downloadCsv, fitQuiz: fitQuiz, find: setFind, matcher: matcher, choOf: choOf,
                     /* 칸 펼쳐보기 — xp('grp_lexicon_econ') 펼치기 · xp('') 돌아가기 · 두 번째 인자 false = 움직임 없이 */
                     xp: function(id, anim){ setXp(id || '', anim !== false); }, xpId: function(){ return XP.id; }, xpBusy: function(){ return XP.busy; },
                     /* LOOK UP 에서 새로 찾거나 저장할 때 — 내 단어 거르기를 풀고(걸려 있으면) 새 카드를 칸 안에서 보이게 (2026-12-01) */
                     findValue: function(){ var q = document.getElementById('lxQ'); return q ? String(q.value || '').trim() : ''; },
                     reveal: revealInColumn,
                     /* 퀴즈 — 방금 평가 되돌리기 (2026-12-02) */
                     undo: function(){ return undo(); }, undoCount: function(){ return undoStack.length; },
                     /* 크게 보기 · 오늘 헷갈린 단어 (2026-12-02) */
                     focus: function(on){ if (on === false) closeFocus(); else openFocus(); }, focusOn: function(){ return focusOn; },
                     /* 🎧 듣고 맞히기 (2026-12-14) — ear() 지금 상태 · ear(true/false) 켜고 끄기 */
                     ear: function(on){ if (on === undefined) return earOn(); setEar(!!on); lastEarId = ''; refresh(); return earOn(); },
                     /* ✎ 받아쓰기 (2026-12-14 v15) — dictate('leverage') 로 맞춰 보기 · dx() 지금 결과 · kor2qwerty('갸나') → 'risk' */
                     dictate: function(t){ dxCheck(t); return state.dx ? { res: state.dx.res, typed: state.dx.typed, conv: state.dx.conv } : null; },
                     dx: function(){ return state.dx ? { id: state.dx.id, res: state.dx.res, raw: state.dx.raw, typed: state.dx.typed, conv: !!state.dx.conv } : null; },
                     kor2qwerty: kor2qwerty,
                     /* 이번 주 받아쓰기에서 틀린 단어 (v16) — dxWeek() {list, kinds, open} · dxKind('leverage','leverege') → '모음' · dxDrill() 시작 */
                     dxWeek: function(){ var w = dxWeek(); return { list: w.list.map(function(o){ return { id: o.id, word: o.word, typed: o.typed, miss: o.miss, ok: o.ok, kind: o.kind }; }), kinds: w.kinds, open: w.open }; },
                     dxKind: dxKind,
                     dxDrill: function(){ startPractice(dxWeek().list.map(function(o){ return o.id; }), true); },
                     tricky: function(){ return trickyToday().map(function(o){ return { id: o.n.id, title: o.n.title, again: o.g === 1 }; }); },
                     /* 겹치는 단어 (2026-12-08) — 카드 하나를 다시 살핀다 · 그 카드로 간다 */
                     checkDup: function(id){ var c = document.getElementById('item-' + id); var t = c && c.querySelector('.lex-term'); if (t) checkDup(t); }, openCard: openCard };
  /* index.html 의 동기화가 다른 기기와 어긋났을 때 부른다 (misc 그룹 — 복습 기록 합치기) */
  window.__nnSrsMergeLog = mergeLog;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(boot, 0); });
  else setTimeout(boot, 0);
})();
