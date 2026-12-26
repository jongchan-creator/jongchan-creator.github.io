/* ═══════════════════════════════════════════════════════
   NEWNORMAL 데이터 프록시 (Cloudflare Worker) v25
   - /kr      : 코스피·코스닥 실시간 지수 (네이버)
   - /news    : 경제 뉴스 헤드라인 (매경·한경·연합 RSS)
   - /rates   : 미국 국채 수익률 (재무부 공식 API)
   - /comm    : 원자재 선물 실시간 (금·은·WTI·천연가스·구리)
   - /quote   : 관심종목 조회 (미국·한국 주식 + 암호화폐, 시총·52주 포함)
                예) /quote?us=AAPL,NVDA&kr=005930,000660&crypto=bitcoin,ethereum
   - /search  : 통합 종목 검색
   - /fred    : 🆕 미국 연준 자료 (FRED CSV)   예) /fred?id=DFEDTARL,DFEDTARU
   - /ecos    : 🆕 한국은행 기준금리 (ECOS)     예) /ecos?key=…&code=722Y001&cycle=M&item=0101000&from=202501&to=202609
   - /ecosword: 🆕 한국은행 경제용어사전         예) /ecosword?key=…&q=양적완화
   - /stdict  : 🆕 표준국어대사전 (국립국어원)   예) /stdict?key=…&q=천착
   - /sec13f  : 🆕 SUPER INVESTORS — 13F 최신 분기 보유 종목 (SEC EDGAR)   예) /sec13f?cik=0001067983
   - /figi    : 🆕 CUSIP → 티커 (OpenFIGI)                                예) /figi?cusips=037833100,025816109
   - /company : 🆕 기업 한 장 — 업종 · 본사 · 최근 회계연도 매출 · 순이익 (SEC EDGAR)   예) /company?tk=AAPL
   - /hist    : 🆕 v17 주가 기록 여러 종목 한 번에 (Yahoo)   예) /hist?s=AAPL,MSFT&r=10y&i=1mo
   - /sec     : 🆕 v17 SEC EDGAR 공식 JSON 그대로 전달 (정해 둔 주소만)   예) /sec?p=api/xbrl/frames/us-gaap/Revenues/USD/CY2025.json
   - /yq      : 🆕 v17 시가총액 · 다음 실적 발표일 (Yahoo — 막히면 사이트가 SEC 숫자로 대신 계산)   예) /yq?s=AAPL,MSFT
   - /yh      : 🆕 v17 ETF 상위 보유 종목 · 실적 발표 일정 (Yahoo)   예) /yh?s=SMH&m=topHoldings
   - /gnews   : 🆕 v17 종목 뉴스 (구글 뉴스 RSS)   예) /gnews?q=NVIDIA&hl=ko
   - /fomc    : 🆕 v18 미국 기준금리 — 연준 FOMC 성명(결정 당일 오후 2시 ET)에서 새 목표 범위를 읽는다   예) /fomc
   - /opendict: 🆕 v18 우리말샘 (국립국어원 · 신어 · 외래어 · 전문어)   예) /opendict?key=…&q=레퍼럴
   - /bok     : 🆕 v19 한국 기준금리 — 한국은행 '기준금리 추이' 표에서 최근 변경일 · 금리 (키 필요 없음)   예) /bok
   무료 플랜으로 충분 (하루 10만 요청)

   ※ 이 파일은 비밀값이 없다(인증키는 각자 브라우저가 넘겨준다). 누구나 그대로 복사해 자기 Worker 에 붙여 쓰면 된다.
     단 v20 부터 회장님 사이트(https://jongchan-creator.github.io)에서 부를 때만 답한다 — 다른 주소의 사이트에서 쓰려면
     Worker 설정 Variables 에 ALLOWED_ORIGINS = https://내주소.github.io (여럿이면 쉼표로) 를 넣는다.
   ※ v15 부터 Worker 설정(Settings › Variables and Secrets)에 넣는 값 두 가지를 읽는다 — 이 파일에는 적지 않는다.
       SEC_UA        (꼭 필요) SEC 가 요구하는 '보내는 사람' 표시. 예) Hong Gildong hong@example.com
                     SEC 는 이름과 연락처가 없는 요청을 막는다(403). /sec13f 만 쓴다.
       OPENFIGI_KEY  (선택) OpenFIGI 무료 키. 없어도 되지만 넣으면 한 번에 100개씩 티커를 찾는다(없으면 10개).

   v25 변경 (2026-12-27) — 새 분기 자동 반영 점검에서 나온 두 가지 (§0-BZ)
   ① 나중에 '더 알린 종목'(13F-HR/A NEW HOLDINGS — 비공개로 두었던 종목을 뒤에 밝힘)을 그 분기 표에 더한다. 답의 adds = 더한 신고 수
   ② SEC 가 잠시 막혀 지난 분기 비교 같은 일부를 못 읽었으면 답에 part:1 을 달고 6시간 기억을 시키지 않는다 — 사이트가 1시간 뒤 다시 묻는다

   v24 변경 (2026-12-26) — 13F 를 내는 회사가 바뀌어도 최신 분기를 찾아간다 (§0-BY)
              · /sec13f : 최신 분기에 '다른 회사가 대신 신고했다'는 알림(13F-NT)만 있으면, 그 알림에 적힌 회사의 13F 를 찾아 그 안에서
                이 운용사 번호(otherManager)가 붙은 줄만 골라 준다. 예) 하워드 막스의 오크트리 — 2026년 3분기부터 모회사 브룩필드의 신고 안에 있다.
                v23 까지는 13F-NT 를 건너뛰어 옛 분기에 소리 없이 멈춰 있었다. 답에 via({cik, name})가 붙는다.
                끝내 못 찾으면 예전처럼 마지막으로 직접 낸 분기를 주고 nt({period, by})를 붙인다.
              · /sec13f : 통째로 다시 낸 수정 신고(13F-HR/A · RESTATEMENT)가 있으면 그것을 읽는다. 일부만 더하는 수정 신고는 예전처럼 건너뛴다.
              새로 넣을 설정값은 없다

   v23 변경 (2026-12-24) — 틀리거나 오래된 숫자 바로잡기 (§0-BX)
              · /sec13f : 2023년부터는 모두 '달러'로 적는다고 보고 있었는데, 지금도 '천 달러'로 적어 내는 곳이 있다(드러켄밀러 · 세스 클라먼 —
                총액이 1,000배 작게 나왔다). 날짜 대신 '한 주 값'(금액 ÷ 주식 수)의 가운데 값으로 단위를 가린다 — unit13F.
              · /comm · /quote 의 선물(금 · 은 · WTI · 천연가스 · 구리) 전일 대비 : 야후의 '=F' 는 만기가 다가오면 다음 달 물로 갈아타는데,
                어제 값은 앞달 물이라 있지도 않은 등락이 나왔다(12/24 천연가스 −11.2% → 같은 2월물끼리는 −1.1%). 지금 값과 같은 달 물을 찾아
                그 물의 어제 값과 견준다 — futChg.
              · /quote · /comm · /kr 에 '언제 값인가'를 함께 준다 : t(그 값의 시각, 초) · ss([정규장 시작, 끝]) · gz(거래소 시차, 초) · 한국은 op(장중 여부).
                사이트가 '실시간' 대신 '장중 · 12/23 종가'로 적는다.
              · /quote 미국 종목의 시가총액(mcap) — 늘 비어 있었다. 야후 v7 시세로 채운다(2.5초 안에 안 오면 비워 둔다).
              · /yq 에 전일 대비(chg)를 더한다 — 세계 시총 TOP 30 이 쓴다.
              새로 넣을 설정값은 없다

   v22 변경 (2026-12-23) — 관심종목 코인 카드가 비던 것 고침: 코인 값도 야후에서 먼저 받는다
              v21 까지는 가격을 CryptoCompare → CoinGecko 에서만 받고, 야후는 가격이 있을 때 1년 값만 덧붙였다. 그런데 이 Worker 의
              바깥 요청 기록(Cloudflare 통계 11/23~12/23)을 보니 CryptoCompare 는 전부 401(열쇠 필요), CoinGecko 는 열에 아홉이 429
              (요청 많음)라 가격이 비었고, 야후는 전부 200 이었다.
              · 아는 코인(COIN_ID 표 · 번호 붙은 야후 기호)은 야후 1년 일봉 한 번으로 가격 · 전일 대비 · 30일 흐름 · 1년 최고 · 최저를 만든다.
                전일 대비는 홈 비트코인 칸과 같은 셈(마지막 두 종가, UTC 하루)이라 두 곳 숫자가 같다.
              · 시가총액은 야후 v7 시세(쿠키 · crumb, /yq 와 같은 길)로 따로 — 2.5초 안에 안 오면 비워 둔다.
              · 그 밖의 코인 · 야후가 안 될 때는 예전처럼 CoinGecko. CryptoCompare 는 뺐다.
              · 표에 없는 코인을 '심볼-USD' 로 짐작해 값까지 쓰지 않는 까닭: ASSETS 가 미국에서 못 찾은 티커를 코인으로 다시 묻기 때문에,
                이름만 같은 다른 코인의 값이 보유 종목에 들어갈 수 있다. (1년 값은 가격을 견준 뒤에만 덧붙인다 — v21 그대로)
              · 야후 1년 일봉은 한 요청 안에서 같은 기호를 두 번 받지 않는다(홈은 us=BTC-USD 와 crypto=btc 를 함께 묻는다).
              새로 넣을 설정값은 없다

   v21 변경 (2026-12-22) — 코인도 최근 1년 종가의 최고 · 최저
              /quote 의 암호화폐 칸에 hi1y · lo1y 를 더한다(미국 종목과 같은 야후 1년 일봉 종가). 기존 hi52 · lo52 는 그대로 24시간
              고가 · 저가다 — 이름을 새로 둔 까닭: 옛 사이트 화면이 1년 값을 '24H' 로 잘못 적지 않게.
              · 상장한 지 1년이 안 된 코인, 야후가 모르는 코인, 이름만 같은 다른 코인(지금 값이 15% 넘게 다름)에는 붙이지 않는다.
              · 흐름 선(spark 30일)도 같은 응답에서 꺼낸다. 전에 쓰던 CryptoCompare 는 2026-05 무료 이용을 끝내 열쇠 없는
                요청을 막는 것으로 보인다 → 야후가 안 될 때만 예전처럼 물어본다. 코인마다 부르는 횟수는 그대로 한 번.
              새로 넣을 설정값은 없다

   v20 변경 (2026-12-16 · §0-AZ 4단계) — 출처 잠금
              예전에는 어느 웹사이트든 이 Worker 를 불러 쓸 수 있었다(Access-Control-Allow-Origin: *).
              이제 브라우저가 보내는 Origin(없으면 Referer)이 아래 셋 중 하나일 때만 답하고, 그 밖의 사이트는 403.
                · https://jongchan-creator.github.io (기본)
                · 설정 Variables 의 ALLOWED_ORIGINS(쉼표로 여럿 · 선택)
                · http://localhost · http://127.0.0.1 (어느 포트든 — 회장님 컴퓨터에서 사이트를 미리 돌려 볼 때)
              주소창에 직접 치거나 Origin · Referer 가 아예 없는 요청은 예전처럼 답한다(점검용).
              ⚠ 다른 '웹사이트'가 회장님 Worker 를 몰래 쓰는 것을 막는다. 서버 프로그램은 Origin 을 꾸며 보낼 수 있어 완전한 잠금은 아니다.
              응답에 Vary: Origin 을 붙인다(브라우저 캐시가 출처끼리 섞이지 않게). 바뀐 경로 · 응답 내용 없음.

   v19 변경 (2026-12-14 · 같은 날 두 번째)
              /bok      : 한국은행 금통위가 금리를 바꾼 날, 사이트가 며칠 늦게 따라가던 것을 고친다.
                          한국은행 통계(ECOS)는 결정 뒤 며칠 늦게 올라오지만, 한국은행 홈페이지의 '한국은행 기준금리 추이' 표는
                          결정 당일에 바뀐다. 그 표를 읽어 { date(가장 최근 변경일), rate, prev, chg, act } 로 돌려준다. 10분 동안 기억한다.
                          인증키가 필요 없다. 한국은행이 막으면 {ok:false, error:'fetch'} — 사이트는 공용 프록시로 같은 페이지를 읽어 본다.
              새로 넣을 설정값은 없다

   v18 변경 (2026-12-14)
              /fomc     : 연준이 금리를 바꾼 날, 사이트가 하루 반 늦게 따라가던 것을 고친다.
                          뉴욕 연은 실효금리(EFFR)는 '다음 영업일 오전 9시'에야 전날 값을 올리고, 새 목표 범위는 결정 다음 날부터
                          적용된다 — 그래서 12/9 인상이 사이트에는 12/11 에야 보였다. 이제 연준 보도자료 RSS 에서 가장 최근
                          'FOMC statement' 를 찾아 본문의 'decided to raise/lower/maintain the target range … to 4 to 4-1/4 percent'
                          를 읽어 { date, eff(적용 시작일), lo, hi, act, chg } 로 돌려준다. 10분 동안 기억한다.
              /opendict : 우리말샘(국립국어원) 검색 — 표준국어대사전에 없는 신어 · 외래어 · 전문어(레퍼럴 · 리밸런싱 …).
                          /stdict 와 같은 방식 — 인증키는 각자 브라우저가 넘겨주고 저장하지 않는다.
              새로 넣을 설정값은 없다

   v17 변경 (2026-11-30) — 리서치 탭 개편(발굴 · 팔로업)용
              /hist  : 여러 종목의 수정 주가(배당 · 분할 반영) · 거래량 · 배당 · 분할 기록을 한 번에 — 계산은 사이트가 한다
              /sec   : SEC 의 공식 JSON(재무제표 XBRL · 공시 목록 · 상장사 목록)을 손대지 않고 그대로 넘겨준다.
                       data.sec.gov 는 브라우저가 직접 부를 수 없어서(CORS 미지원 — SEC 문서) 이 Worker 가 SEC_UA 를 붙여 대신 받는다.
                       정해 둔 주소 모양만 통과 — 다른 곳은 'not_allowed'
              /yq · /yh : Yahoo 의 쿠키 · crumb 이 필요한 자료. Yahoo 가 막으면 {ok:false} — 사이트는 SEC 숫자로 계산한 값을 쓴다
              /gnews : 구글 뉴스 RSS 를 제목 · 출처 · 시각 · 링크로 바꿔 준다
              /fred  : from=YYYY-MM-DD 를 받아 더 긴 기간도 준다(샤프 비율의 무위험 금리 TB3MS)
              새로 넣을 설정값은 없다 — SEC_UA 그대로

   v16 변경 — /company 추가 (SUPER INVESTORS 상세에서 티커를 누르면 그 회사의 업종 · 본사 · 매출 · 순이익이 보인다)
              SEC_UA 를 그대로 쓴다 — 새로 넣을 값은 없다

   v15 변경 — /sec13f · /figi 추가 (홈 SUPER INVESTORS 가 매 분기 최신 13F 로 저절로 바뀐다)

   v14 변경 — /stdict 추가 (LEXICON '바로 찾기'의 한국어 낱말 뜻)

   v13 변경 — /ecosword 추가 (LEXICON '바로 찾기'가 경제 용어 뜻을 여기서 받는다)

   v12 변경 — /fred 가 FRED 에 막히면 기준금리를 뉴욕 연은 공식 API 로 대신 받는다

   v11 변경 (2026-09-21)
   ① /fred · /ecos 추가 — MACRO 탭의 미국·한국 기준금리가 '참고값'에서 실제 값으로 바뀐다
   ② /comm 오류 수정 — 한국 주식·암호화폐 스파크라인 코드가 /comm 안에 잘못 들어가 있어
      'kr is not defined' 로 매번 실패했다(원자재 등락률이 전부 0.00% 로 보이던 원인).
      그 코드를 원래 자리인 /quote 안으로 옮겼다
   ═══════════════════════════════════════════════════════ */
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    /* ── v20 출처 잠금 (2026-12-16 · §0-AZ 4단계) ── */
    const origin = req.headers.get('Origin') || '';
    const from = origin || refererOrigin(req.headers.get('Referer'));
    if (from && !originOk(from, env)) {
      return new Response(JSON.stringify({ error: 'origin not allowed', origin: from }), {
        status: 403, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Vary': 'Origin' }
      });
    }
    const cors = {
      'Access-Control-Allow-Origin': origin || SITE_ORIGIN,
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Vary': 'Origin',
      'Content-Type': 'application/json; charset=utf-8'
    };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    const UA = { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } };
    const json = (obj, maxAge) => new Response(JSON.stringify(obj), {
      headers: { ...cors, 'Cache-Control': 'public, max-age=' + (maxAge || 0) }
    });
    /* 받은 내용을 그대로 돌려줄 때 (CSV·원본 JSON) */
    const raw = (text, type, maxAge, status) => new Response(text, {
      status: status || 200,
      headers: { ...cors, 'Content-Type': type, 'Cache-Control': 'public, max-age=' + (maxAge || 0) }
    });
    const num = v => { const n = parseFloat(v); return isNaN(n) ? null : n; };

    try {
      /* ── 코스피·코스닥 ── */
      if (url.pathname === '/kr') {
        const [kospi, kosdaq] = await Promise.all([
          fetch('https://m.stock.naver.com/api/index/KOSPI/basic', UA).then(r => r.json()),
          fetch('https://m.stock.naver.com/api/index/KOSDAQ/basic', UA).then(r => r.json())
        ]);
        const pick = d => ({ price: parseFloat(String(d.closePrice).replace(/,/g, '')), chg: parseFloat(d.fluctuationsRatio), ...naverWhen(d) });
        return json({ kospi: pick(kospi), kosdaq: pick(kosdaq), t: Date.now() }, 30);
      }

      /* ── 🆕 미국 연준 자료 (FRED) ──
         사이트가 '/fred?id=DFEDTARL,DFEDTARU' (기준금리 목표범위),
         '/fred?id=DGS2,DGS10,DGS30' (국채 금리) 처럼 부른다.
         FRED 가 주는 CSV 를 그대로 돌려준다 — 사이트가 첫 줄 'observation_date,' 로 진짜인지 확인한다. */
      if (url.pathname === '/fred') {
        const id = (url.searchParams.get('id') || '').toUpperCase();
        if (!/^[A-Z0-9_]{2,30}(,[A-Z0-9_]{2,30}){0,5}$/.test(id)) {
          return json({ error: 'id 가 올바르지 않습니다 (예: DFEDTARL,DFEDTARU)' }, 0);
        }
        /* 기본은 최근 1년치(전체 역사를 받으면 느리다). v17 — from=YYYY-MM-DD 로 최대 12년까지 */
        const fromQ = url.searchParams.get('from') || '';
        const minFrom = new Date(Date.now() - 12 * 366 * 86400000).toISOString().slice(0, 10);
        const from = /^\d{4}-\d{2}-\d{2}$/.test(fromQ) ? (fromQ < minFrom ? minFrom : fromQ) : new Date(Date.now() - 400 * 86400000).toISOString().slice(0, 10);
        const u = 'https://fred.stlouisfed.org/graph/fredgraph.csv?id=' + id + '&cosd=' + from;
        let t = '', st = 0;
        try {
          const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'Accept': 'text/csv,*/*' } });
          st = r.status; t = await r.text();
        } catch (e) {}
        if (/^\s*(observation_date|DATE)\s*,/i.test(t)) {
          return raw(t, 'text/csv; charset=utf-8', 21600);   /* 6시간 — 기준금리는 자주 안 바뀐다 */
        }
        /* v12 — FRED 는 Cloudflare 같은 클라우드 서버의 요청을 자주 막는다.
           기준금리 목표범위(DFEDTARL·DFEDTARU)는 뉴욕 연은 공식 API 로 대신 받아
           FRED 와 똑같은 CSV 모양으로 만들어 준다 → 사이트 코드는 그대로 동작한다. */
        if (/DFEDTAR/.test(id)) {
          try {
            const d = await fetch('https://markets.newyorkfed.org/api/rates/unsecured/effr/last/5.json', UA).then(r => r.json());
            const rows = ((d && d.refRates) || []).filter(x => x.targetRateFrom != null && x.targetRateTo != null)
              .sort((a, b) => String(a.effectiveDate).localeCompare(String(b.effectiveDate)));
            if (rows.length) {
              const cols = id.split(',');
              const csv = 'observation_date,' + cols.join(',') + '\n' + rows.map(x =>
                x.effectiveDate + ',' + cols.map(c => c === 'DFEDTARL' ? x.targetRateFrom : c === 'DFEDTARU' ? x.targetRateTo : '').join(',')
              ).join('\n') + '\n';
              return raw(csv, 'text/csv; charset=utf-8', 21600);
            }
          } catch (e) {}
        }
        return new Response(JSON.stringify({ error: 'FRED·뉴욕연은 모두 응답 없음', status: st }), { status: 502, headers: cors });
      }

      /* ── 🆕 한국은행 ECOS ──
         사이트가 key·code·cycle·item·from·to 를 넘긴다. 한국은행 응답(JSON)을 그대로 돌려준다.
         인증키는 사이트(각자 브라우저)에 저장돼 있고 여기엔 남기지 않는다. */
      if (url.pathname === '/ecos') {
        const p = url.searchParams;
        const key = (p.get('key') || '').trim();
        const code = (p.get('code') || '').trim();
        const cycle = (p.get('cycle') || 'M').trim().toUpperCase();
        const item = (p.get('item') || '').trim();
        const from = (p.get('from') || '').trim();
        const to = (p.get('to') || '').trim();
        if (!/^[A-Za-z0-9]{8,60}$/.test(key)) return json({ RESULT: { CODE: 'INFO-100', MESSAGE: '인증키가 비어 있거나 형식이 다릅니다' } }, 0);
        if (!/^[A-Z0-9]{5,12}$/.test(code) || !/^(A|S|Q|M|SM|D)$/.test(cycle)
            || !/^\d{4,8}$/.test(from) || !/^\d{4,8}$/.test(to) || (item && !/^[A-Za-z0-9]{1,20}$/.test(item))) {
          return json({ RESULT: { CODE: 'ERROR-100', MESSAGE: '요청 값이 올바르지 않습니다' } }, 0);
        }
        const u = 'https://ecos.bok.or.kr/api/StatisticSearch/' + encodeURIComponent(key)
                + '/json/kr/1/200/' + code + '/' + cycle + '/' + from + '/' + to + (item ? '/' + item : '');
        const r = await fetch(u, UA);
        const t = await r.text();
        if (!/"(StatisticSearch|RESULT)"/.test(t)) {
          return json({ RESULT: { CODE: 'PROXY-502', MESSAGE: '한국은행 응답이 비정상입니다 (HTTP ' + r.status + ')' } }, 0);
        }
        return raw(t, 'application/json; charset=utf-8', 3600);
      }

      /* ── 🆕 한국은행 경제용어사전 (ECOS StatisticWord) ──
         LEXICON 의 '바로 찾기'가 부른다. 한국은행 응답(JSON)을 그대로 돌려준다. 인증키는 저장하지 않는다. */
      if (url.pathname === '/ecosword') {
        const key = (url.searchParams.get('key') || '').trim();
        const q = (url.searchParams.get('q') || '').trim().slice(0, 40);
        if (!/^[A-Za-z0-9]{8,60}$/.test(key)) return json({ RESULT: { CODE: 'INFO-100', MESSAGE: '인증키가 비어 있거나 형식이 다릅니다' } }, 0);
        if (!q) return json({ RESULT: { CODE: 'ERROR-100', MESSAGE: '찾을 말이 없습니다' } }, 0);
        const u = 'https://ecos.bok.or.kr/api/StatisticWord/' + encodeURIComponent(key) + '/json/kr/1/10/' + encodeURIComponent(q);
        const r = await fetch(u, UA);
        const t = await r.text();
        if (!/"(StatisticWord|RESULT)"/.test(t)) {
          return json({ RESULT: { CODE: 'PROXY-502', MESSAGE: '한국은행 응답이 비정상입니다 (HTTP ' + r.status + ')' } }, 0);
        }
        return raw(t, 'application/json; charset=utf-8', 86400);   /* 용어 풀이는 하루 보관 */
      }

      /* ── 🆕 표준국어대사전 (국립국어원 Open API) ──
         LEXICON 의 '바로 찾기'가 부른다. 국립국어원 응답(JSON)을 그대로 돌려준다. 인증키는 저장하지 않는다.
         찾는 말이 없으면 국립국어원이 빈 내용을 주기도 해서, 그때는 빈 목록 모양으로 맞춰 준다. */
      if (url.pathname === '/stdict') {
        const key = (url.searchParams.get('key') || '').trim();
        const q = (url.searchParams.get('q') || '').trim().slice(0, 40);
        if (!/^[A-Za-z0-9]{16,64}$/.test(key)) return json({ error: { error_code: '020', message: '인증키가 비어 있거나 형식이 다릅니다' } }, 0);
        if (!q) return json({ channel: { total: 0, item: [] } }, 0);
        const u = 'https://stdict.korean.go.kr/api/search.do?key=' + encodeURIComponent(key)
                + '&q=' + encodeURIComponent(q) + '&req_type=json&num=10';
        const r = await fetch(u, UA);
        const t = (await r.text()).trim();
        if (!t) return json({ channel: { total: 0, item: [] } }, 3600);
        if (!/"(channel|error)"/.test(t)) {
          return new Response(JSON.stringify({ proxy_error: '국립국어원 응답이 비정상입니다', status: r.status }), { status: 502, headers: cors });
        }
        return raw(t, 'application/json; charset=utf-8', /"error"/.test(t) ? 0 : 86400);
      }

      /* ── 🆕 v18 미국 기준금리 — 연준 FOMC 성명 ──
         연준 보도자료(통화정책) RSS 에서 최근 'FOMC statement' 를 찾고, 성명 본문에서 새 목표 범위를 읽는다.
         결정 당일 오후 2시(미 동부)에 올라오므로 뉴욕 연은 · FRED 보다 하루 넘게 빠르다. */
      if (url.pathname === '/fomc') {
        const r = await fetch('https://www.federalreserve.gov/feeds/press_monetary.xml', UA);
        const xml = r.ok ? await r.text() : '';
        const items = fomcItems(xml);
        if (!items.length) return json({ ok: false, v: 18, error: 'feed', status: r.status }, 0);
        for (const it of items.slice(0, 3)) {
          try {
            const pr = await fetch(it.link, UA);
            if (!pr.ok) continue;
            const got = fomcParse(await pr.text());
            if (got) return json({ ok: true, v: 18, date: it.date, eff: fomcNext(it.date), lo: got.lo, hi: got.hi, act: got.act, chg: got.chg, url: it.link, title: it.title, at: Date.now() }, 600);
          } catch (e) {}
        }
        return json({ ok: false, v: 18, error: 'parse' }, 0);
      }

      /* ── 🆕 v19 한국 기준금리 — 한국은행 '기준금리 추이' 표 (결정 당일에 바뀐다 · 키 없음) ── */
      if (url.pathname === '/bok') {
        const BOK = 'https://www.bok.or.kr/portal/singl/baseRate/list.do?menuNo=200765';
        let r = null, html = '';
        try {
          r = await fetch(BOK, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36', 'Accept': 'text/html,application/xhtml+xml', 'Accept-Language': 'ko-KR,ko;q=0.9,en;q=0.5' } });
          html = r.ok ? await r.text() : '';
        } catch (e) {}
        const got = bokParse(html);
        if (!got) return json({ ok: false, v: 19, error: html ? 'parse' : 'fetch', status: r ? r.status : 0 }, 0);
        return json({ ok: true, v: 19, date: got.date, rate: got.rate, prev: got.prev, chg: got.chg, act: got.act, rows: got.n, url: BOK, at: Date.now() }, 600);
      }

      /* ── 🆕 v18 우리말샘 (국립국어원 Open API) ──
         LEXICON '바로 찾기'가 표준국어대사전과 함께 부른다. 응답(JSON)을 그대로 돌려준다. 인증키는 저장하지 않는다. */
      if (url.pathname === '/opendict') {
        const key = (url.searchParams.get('key') || '').trim();
        const q = (url.searchParams.get('q') || '').trim().slice(0, 40);
        if (!/^[A-Za-z0-9]{16,64}$/.test(key)) return json({ error: { error_code: '020', message: '인증키가 비어 있거나 형식이 다릅니다' } }, 0);
        if (!q) return json({ channel: { total: 0, item: [] } }, 0);
        const u = 'https://opendict.korean.go.kr/api/search?key=' + encodeURIComponent(key)
                + '&q=' + encodeURIComponent(q) + '&req_type=json&part=word&num=20&advanced=y&method=start';
        const r = await fetch(u, UA);
        const t = (await r.text()).trim();
        if (!t) return json({ channel: { total: 0, item: [] } }, 3600);
        if (!/"(channel|error)"/.test(t)) {
          return new Response(JSON.stringify({ proxy_error: '우리말샘 응답이 비정상입니다', status: r.status }), { status: 502, headers: cors });
        }
        return raw(t, 'application/json; charset=utf-8', /"error"/.test(t) ? 0 : 86400);
      }

      /* ── 국채 수익률 ── */
      if (url.pathname === '/rates') {
        const yc = 'https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v2/accounting/od/daily_treasury_yield_curve?sort=-record_date&page[size]=1&format=json';
        let out = {};
        try {
          const d = await fetch(yc, UA).then(r => r.json());
          const row = d && d.data && d.data[0];
          if (row) { out = { date: row.record_date, y2: num(row.bc_2year), y5: num(row.bc_5year), y10: num(row.bc_10year), y30: num(row.bc_30year), y1: num(row.bc_1year), m3: num(row.bc_3month) }; }
        } catch (e) {}
        return json(out, 3600);
      }

      /* ── 원자재 선물 ── */
      if (url.pathname === '/comm') {
        const syms = { 'GC=F': 'gold', 'SI=F': 'silver', 'CL=F': 'wti', 'NG=F': 'natgas', 'HG=F': 'copper' };
        const out = {};
        await Promise.all(Object.keys(syms).map(async s => {
          try {
            const d5 = x => fetch('https://query1.finance.yahoo.com/v8/finance/chart/' + encodeURIComponent(x) + '?range=5d&interval=1d', UA).then(r => r.json());
            const months = futMonths(s, Date.now()).map(x => d5(x).catch(() => null));   /* 다음 달 물들 — 같이 부른다 */
            const d = await d5(s);
            const res = d && d.chart && d.chart.result && d.chart.result[0];
            if (!res) return;
            const m = res.meta || {};
            const price = m.regularMarketPrice;
            let chg = null;
            try {
              const closes = res.indicators.quote[0].close.filter(x => x != null);
              const prev = (closes.length >= 2) ? closes[closes.length - 2] : (m.chartPreviousClose || m.previousClose);
              if (price != null && prev) chg = (price - prev) / prev * 100;
            } catch (e) {}
            const fc = futChg(price, await Promise.all(months));
            if (fc != null) chg = fc;
            out[syms[s]] = { price, chg, ...yahooWhen(m) };
          } catch (e) {}
        }));
        /* ⚠ v10 까지 여기 있던 한국 주식·암호화폐 스파크라인 코드는 /quote 로 옮겼다 (kr·cr 은 /quote 에만 있다) */
        return json(out, 60);
      }

      /* ── 통합 종목 검색 (Yahoo 심볼 검색 — 미국·한국 주식 + 암호화폐) ── */
      if (url.pathname === '/search') {
        const q = (url.searchParams.get('q') || '').trim();
        if (!q) return json([], 0);
        try {
          const d = await fetch('https://query1.finance.yahoo.com/v1/finance/search?q=' + encodeURIComponent(q) + '&quotesCount=12&newsCount=0&listsCount=0', UA).then(r => r.json());
          const out = [];
          ((d && d.quotes) || []).forEach(o => {
            if (!o.symbol) return;
            const type = o.quoteType || '';
            let market = null, sym = o.symbol;
            if (type === 'CRYPTOCURRENCY') {
              if (!/-USD$/.test(o.symbol)) return;          // USD 페어만
              market = 'crypto'; sym = o.symbol.replace(/-USD$/, '');
            } else if (/\.(KS|KQ)$/.test(o.symbol)) {       // 한국: 005930.KS / 코스닥 .KQ
              market = 'kr'; sym = o.symbol.replace(/\.(KS|KQ)$/, '');
            } else if (type === 'EQUITY' || type === 'ETF') {
              if (o.symbol.includes('.') || o.symbol.includes('^')) return; // 미국 본토 티커만
              market = 'us';
            } else return;
            out.push({ market, sym, name: o.shortname || o.longname || sym, exch: o.exchDisp || '' });
          });
          return json(out.slice(0, 8), 300);
        } catch (e) { return json([], 0); }
      }

      /* ── 관심종목 조회 (미국·한국·암호화폐) ── */
      if (url.pathname === '/quote') {
        const us = (url.searchParams.get('us') || '').split(',').filter(Boolean);
        const kr = (url.searchParams.get('kr') || '').split(',').filter(Boolean);
        const cr = (url.searchParams.get('crypto') || '').split(',').filter(Boolean);
        const out = { us: {}, kr: {}, crypto: {} };
        const y1 = {};   /* 야후 1년 일봉 — 같은 기호는 한 요청 안에서 한 번만 (v22) */
        const day5 = s => fetch('https://query1.finance.yahoo.com/v8/finance/chart/' + encodeURIComponent(s) + '?range=5d&interval=1d', UA).then(r => r.json()).catch(() => null);
        const year = s => y1[s] || (y1[s] = fetch('https://query1.finance.yahoo.com/v8/finance/chart/' + encodeURIComponent(s) + '?range=1y&interval=1d', UA).then(r => r.json()));

        const tasks = [];
        // 미국: Yahoo v8 chart (키·쿠키 불필요, 시세·52주 제공)
        if (us.length) tasks.push(...us.map(async sym => {
          try {
            const months = futMonths(sym, Date.now()).map(day5);
            const d = await year(sym);
            const res = d && d.chart && d.chart.result && d.chart.result[0];
            if (!res) return;
            const m = res.meta || {};
            const price = m.regularMarketPrice;
            let chg = null, hi52 = m.fiftyTwoWeekHigh || null, lo52 = m.fiftyTwoWeekLow || null, spark = null;
            try {
              const closes = res.indicators.quote[0].close.filter(x => x != null);
              if (closes.length) { hi52 = Math.max(...closes); lo52 = Math.min(...closes); }
              // 전일 대비 등락: 마지막 두 종가 사용 (없으면 previousClose)
              const prev = (closes.length >= 2) ? closes[closes.length - 2] : (m.chartPreviousClose || m.previousClose);
              if (price != null && prev) chg = (price - prev) / prev * 100;
              spark = closes.slice(-30).map(v => Math.round(v * 100) / 100);   // 최근 30일 종가 (스파크라인)
            } catch (e) {}
            if (months.length) { const fc = futChg(price, await Promise.all(months)); if (fc != null) chg = fc; }
            out.us[sym] = { name: m.longName || m.shortName || sym, price, chg, mcap: null, cur: m.currency || 'USD', hi52, lo52, spark, ...yahooWhen(m) };
          } catch (e) {}
        }));
        /* v23 미국 종목 시가총액 — 지수(^) · 환율(=X) · 선물(=F) · 코인(-USD)은 없으니 묻지 않는다. 늦거나 막혀도 값은 그대로 나간다 */
        const caps1 = us.filter(s => !/[\^=]|-USD$/.test(s)).slice(0, 50);
        const usCaps = caps1.length ? Promise.race([
          yahooAuthed('https://query2.finance.yahoo.com/v7/finance/quote?symbols=' + encodeURIComponent(caps1.join(','))).catch(() => null),
          new Promise(r => setTimeout(() => r(null), 2500))
        ]) : null;
        // 한국: 네이버 (종목코드 6자리)
        if (kr.length) tasks.push(...kr.map(async code => {
          try {
            const numf = v => { const n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isNaN(n) ? null : n; };
            // basic: 가격·등락 / integration: 시총·52주 등 상세 지표
            const [b, integ] = await Promise.all([
              fetch('https://m.stock.naver.com/api/stock/' + code + '/basic', UA).then(r => r.json()).catch(() => ({})),
              fetch('https://m.stock.naver.com/api/stock/' + code + '/integration', UA).then(r => r.json()).catch(() => ({}))
            ]);
            let mcap = null, hi52 = null, lo52 = null;
            // integration.totalInfos: [{code,key,value}] 배열 형태
            const infos = (integ && integ.totalInfos) || [];
            const find = k => { const it = infos.find(x => x.code === k || x.key === k); return it ? it.value : null; };
            // 시가총액 (억원 단위 문자열 → 원)
            const mv = find('marketValue') || find('marketSum');
            if (mv != null) {
              const s = String(mv);
              const jo = s.match(/([\d,\.]+)\s*조/), eok = s.match(/([\d,\.]+)\s*억/);
              if (jo || eok) mcap = (jo ? numf(jo[1]) * 1e12 : 0) + (eok ? numf(eok[1]) * 1e8 : 0);
              else { const n = numf(s); if (n != null) mcap = n * 1e8; } // 순수 숫자면 억원 단위로 간주
            }
            // 52주 최고/최저
            hi52 = numf(find('highPriceOf52Weeks'));
            lo52 = numf(find('lowPriceOf52Weeks'));
            out.kr[code] = {
              name: b.stockName || code,
              price: numf(b.closePrice),
              chg: numf(b.fluctuationsRatio),
              mcap: mcap, cur: 'KRW',
              hi52: hi52, lo52: lo52,
              ...naverWhen(b)
            };
          } catch (e) {}
        }));
        // 암호화폐 (v22): 아는 코인은 야후 1년 일봉 하나로 → 나머지 · 야후가 안 된 것은 CoinGecko
        if (cr.length) tasks.push((async () => {
          const toks = cr.map(t => { const sym = COIN_SYM[t.toLowerCase()] || t.toUpperCase(); return { tok: t, sym, y: yahooCoin(sym) }; });
          const known = toks.filter(x => x.y);
          /* 시가총액은 덤 — 늦거나 막혀도 값은 그대로 나간다 */
          const caps = known.length ? Promise.race([
            yahooAuthed('https://query2.finance.yahoo.com/v7/finance/quote?symbols=' + encodeURIComponent([...new Set(known.map(x => x.y))].join(','))).catch(() => null),
            new Promise(r => setTimeout(() => r(null), 2500))
          ]) : null;
          await Promise.all(known.map(async x => {
            try {
              const d = await year(x.y);
              const o = coinQuote(d && d.chart && d.chart.result && d.chart.result[0], Date.now());
              if (o) out.crypto[x.tok] = { name: x.sym.replace(/\d{4,}$/, ''), price: o.price, chg: o.chg, mcap: null, cur: 'USD', hi52: null, lo52: null, ...o.year };
            } catch (e) {}
          }));
          const missing = toks.filter(x => !out.crypto[x.tok]);
          if (missing.length) {
            try {
              const ids = missing.map(x => COIN_ID[x.sym] || x.tok.toLowerCase()).join(',');
              const d2 = await fetch('https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=' + encodeURIComponent(ids), { headers: { 'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json' } }).then(r => r.json());
              await Promise.all((Array.isArray(d2) ? d2 : []).map(async o => {
                for (const hit of missing.filter(x => (COIN_ID[x.sym] || x.tok.toLowerCase()) === o.id)) {
                  const c = out.crypto[hit.tok] = { name: (o.symbol || o.id).toUpperCase(), price: o.current_price, chg: o.price_change_percentage_24h, mcap: o.market_cap || null, cur: 'USD', hi52: o.high_24h || null, lo52: o.low_24h || null };
                  if (hit.y) continue;                    /* 야후는 방금 물어봤다 */
                  try {                                    /* 표에 없는 코인 — 값을 견줘 같은 코인일 때만 1년 값 · 흐름 선 */
                    const d = await year(c.name + '-USD');
                    const y = coinYear(d && d.chart && d.chart.result && d.chart.result[0], c.price, Date.now());
                    if (y) Object.assign(c, yearFields(y));
                  } catch (e) {}
                }
              }));
            } catch (e) {}
          }
          const got = await caps;
          (((got && got.ok && got.data && got.data.quoteResponse) || {}).result || []).forEach(q => {
            if (q && q.marketCap > 0) known.forEach(x => { const c = out.crypto[x.tok]; if (c && !c.mcap && x.y === q.symbol) c.mcap = q.marketCap; });
          });
        })());

        await Promise.all(tasks);
        if (usCaps) {
          const got = await usCaps;
          (((got && got.ok && got.data && got.data.quoteResponse) || {}).result || []).forEach(q => {
            const o = q && caps1.find(s => s.toUpperCase() === q.symbol);
            if (o && out.us[o] && q.marketCap > 0) out.us[o].mcap = q.marketCap;
          });
        }

        /* 한국 주식 스파크라인 — 네이버 일별시세 (siseJson)  ← v10 에서는 /comm 안에 잘못 들어가 있었다 */
        if (kr.length) {
          const pad = n => String(n).padStart(2, '0');
          const fmt = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
          const endD = new Date();
          const startD = new Date(endD.getTime() - 65 * 86400000);   // 약 2개월(거래일 30일 확보)
          await Promise.all(kr.map(async code => {
            if (!out.kr[code]) return;
            try {
              const u = 'https://api.finance.naver.com/siseJson.naver?symbol=' + encodeURIComponent(code)
                      + '&requestType=1&startTime=' + fmt(startD) + '&endTime=' + fmt(endD) + '&timeframe=day';
              const t = await fetch(u, UA).then(r => r.text());
              /* 응답은 [날짜, 시가, 고가, 저가, 종가, 거래량, 외국인소진율] 행의 배열 형태 */
              const rows = [...t.matchAll(/\["(\d{8})",\s*([\d.]+),\s*([\d.]+),\s*([\d.]+),\s*([\d.]+)/g)];
              const closes = rows.map(m => parseFloat(m[5])).filter(v => !isNaN(v));
              if (closes.length >= 3) out.kr[code].spark = closes.slice(-30);
            } catch (e) {}
          }));
        }

        out._v = 24;
        return json(out, 30);
      }

      /* ── 🆕 SUPER INVESTORS: 13F 최신 분기 (SEC EDGAR) ──
         /sec13f?cik=0001067983[&top=20][&diff=0]
         SEC 공식 자료만 쓴다: 제출 목록(data.sec.gov JSON) → 그 공시의 파일 목록(index.json) → 보유 종목표(XML).
         가장 최근 두 분기를 읽어 지난 분기와 비교한다(직접 낸 13F-HR · 다른 회사가 대신 낸 분기는 v24 부터 따라간다) — 새로 산 것 · 늘리고 줄인 것 · 다 판 것.
         금액은 달러(천 달러 단위로 적은 공시는 1,000을 곱한다 — v23 부터 날짜가 아니라 '한 주 값'으로 가린다). 같은 종목(CUSIP + 콜/풋)은 합친다. */
      if (url.pathname === '/sec13f') {
        const raw = (url.searchParams.get('cik') || '').replace(/\D/g, '');
        if (!raw || raw.length > 10) return json({ ok: false, error: 'bad_cik' }, 0);
        const cik10 = raw.padStart(10, '0'), cikN = String(parseInt(raw, 10));
        const top = Math.max(5, Math.min(40, parseInt(url.searchParams.get('top') || '20', 10) || 20));
        const wantDiff = url.searchParams.get('diff') !== '0';
        const ua = String((env && env.SEC_UA) || '').trim();
        const SEC = { headers: { 'User-Agent': ua || 'NEWNORMAL personal archive (SEC_UA not set)', 'Accept': 'application/json, application/xml, text/xml, */*' } };
        const fail = (error, extra) => json(Object.assign({ ok: false, error, cik: cik10, uaSet: !!ua }, extra || {}), 0);

        const get = async u => {
          const r = await fetch(u, SEC);
          if (r.status === 403 || r.status === 429) { const e = new Error('sec_forbidden'); e.status = r.status; throw e; }
          return r;
        };
        const dirOf = (n, acc) => 'https://www.sec.gov/Archives/edgar/data/' + parseInt(n, 10) + '/' + acc.replace(/-/g, '') + '/';
        /* 제출 목록에서 13F 만 — 최신 분기부터, 같은 분기면 나중에 낸 것부터 */
        const list13F = o => {
          const rec = (o && o.filings && o.filings.recent) || {}, forms = rec.form || [], list = [];
          for (let i = 0; i < forms.length; i++) if (/^13F-(HR|HR\/A|NT)$/.test(forms[i]))
            list.push({ form: forms[i], acc: rec.accessionNumber[i], filed: rec.filingDate[i] || '', period: (rec.reportDate && rec.reportDate[i]) || '', file: (rec.fileNumber && rec.fileNumber[i]) || '' });
          return list.sort((a, b) => b.period.localeCompare(a.period) || b.filed.localeCompare(a.filed));
        };
        let part = false;   /* v25 — SEC 가 잠시 막혀 일부를 못 읽었다(답을 오래 기억하지 않게) */
        /* 그 분기의 표 — 통째로 다시 낸 수정 신고가 있으면 그것, 없으면 처음 낸 13F-HR.
           v25: 그 뒤에 종목을 더 알린 수정 신고(NEW HOLDINGS)는 f.adds 에 모아 readTable 이 더한다 */
        const pick = async (n, list, period) => {
          const f = list.find(x => x.form === '13F-HR' && x.period === period);
          if (!f) return null;
          const adds = [];
          for (const a of list.filter(x => x.form === '13F-HR/A' && x.period === period && x.filed >= f.filed).slice(0, 4)) {
            try {
              const r = await get(dirOf(n, a.acc) + 'primary_doc.xml');
              if (!r.ok) { if (r.status >= 500) part = true; continue; }
              const doc = await r.text();
              if (/amendmentType>\s*RESTATEMENT/i.test(doc)) return Object.assign({}, a, { adds });
              if (/amendmentType>\s*NEW HOLDINGS/i.test(doc)) adds.push(a);
            } catch (e) { part = true; }
          }
          return Object.assign({}, f, { adds });
        };
        const readTable = async (n, f, seq) => {
          const dir = dirOf(n, f.acc), ix = await get(dir + 'index.json');
          if (!ix.ok) throw new Error('index_' + ix.status);
          const items = ((await ix.json()).directory || {}).item || [];
          const xmls = items.filter(it => /\.xml$/i.test(it.name || '') && !/^primary_doc\.xml$/i.test(it.name || ''))
            .sort((a, b) => (parseInt(b.size, 10) || 0) - (parseInt(a.size, 10) || 0));
          for (const it of xmls.slice(0, 3)) {   /* 가장 큰 XML 이 보유 종목표 — 비어 있으면 다음 것 */
            const tr = await get(dir + it.name);
            if (!tr.ok) continue;
            const rows = parse13F(await tr.text(), f.filed, seq);
            if (!rows.size) continue;
            let adds = 0;
            for (const a of f.adds || []) {   /* v25 — 뒤에 더 알린 종목. 원래 표에 똑같은 줄이 이미 있으면 두 번 더하지 않는다 */
              try {
                const t = await readTable(n, a, seq);
                for (const [k, x] of t.rows) {
                  const o = rows.get(k);
                  if (!o) rows.set(k, x);
                  else if (o.shares !== x.shares || o.value !== x.value) { o.value += x.value; o.shares += x.shares; }
                }
                adds++;
              } catch (e) { if (e.message !== 'no_table') part = true; }
            }
            return { dir, rows, f, adds };
          }
          throw new Error('no_table');
        };
        /* v24 — 13F-NT('다른 회사가 대신 신고했다')를 따라가 대신 신고한 회사의 표에서 이 운용사 몫만 읽는다. 못 찾으면 null */
        let ntBy = [];
        const readVia = async nt => {
          const doc = await get(dirOf(cikN, nt.acc) + 'primary_doc.xml');
          if (!doc.ok) { if (doc.status >= 500) part = true; return null; }
          const by = mgrs13F(await doc.text(), 'otherManager');
          ntBy = by.map(m => m.name).filter(Boolean).slice(0, 4);
          for (const m of by.slice(0, 4)) {
            let c = m.cik;
            if (!c && m.file) {   /* 알림에는 보통 SEC 파일 번호(028-…)만 있다 → 회사 번호(CIK) */
              const a = await get('https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&filenum=' + encodeURIComponent(m.file) + '&type=13F-NT&owner=include&count=10&output=atom');
              if (a.status >= 500) part = true;
              c = a.ok ? ((/<cik>\s*(\d+)/i.exec(await a.text()) || [])[1] || '') : '';
            }
            if (!c || parseInt(c, 10) === parseInt(cikN, 10)) continue;
            const sr = await get('https://data.sec.gov/submissions/CIK' + c.padStart(10, '0') + '.json');
            if (!sr.ok) { if (sr.status >= 500) part = true; continue; }
            const so = await sr.json(), f = await pick(c, list13F(so), nt.period);
            if (!f) continue;
            const pd = await get(dirOf(c, f.acc) + 'primary_doc.xml');
            if (pd.status >= 500) part = true;
            const me = pd.ok && mgrs13F(await pd.text(), 'otherManager2').find(x => x.seq && ((nt.file && x.file === nt.file) || (x.cik && parseInt(x.cik, 10) === parseInt(cikN, 10))));
            if (!me) continue;    /* 그 회사 신고에 이 운용사가 없다(다른 관계로 적힌 회사) */
            try { const t = await readTable(c, f, me.seq); t.via = { cik: c.padStart(10, '0'), name: so.name || m.name }; return t; }
            catch (e) { if (e.message === 'sec_forbidden') throw e; part = true; }
          }
          return null;
        };

        let sub;
        try {
          const r = await get('https://data.sec.gov/submissions/CIK' + cik10 + '.json');
          if (r.status === 404) return fail('not_found');
          if (!r.ok) return fail('sec_error', { status: r.status });
          sub = await r.json();
        } catch (e) { return e && e.message === 'sec_forbidden' ? fail('sec_forbidden', { status: e.status }) : fail('sec_error', { detail: String(e) }); }

        const list = list13F(sub);
        const periods = [...new Set(list.filter(x => x.form !== '13F-HR/A').map(x => x.period))];
        let cur = null, prev = null, miss = null;
        for (const p of periods) {
          const own = list.some(x => x.form === '13F-HR' && x.period === p);
          if (!own && miss) continue;            /* 대신 신고한 곳을 한 번 못 찾았으면 더 옛 알림은 묻지 않는다 */
          let t = null;
          try { t = own ? await readTable(cikN, await pick(cikN, list, p)) : await readVia(list.find(x => x.form === '13F-NT' && x.period === p)); }
          catch (e) {
            const m = String((e && e.message) || e);
            if (cur) { part = true; break; }
            if (own || m === 'sec_forbidden') return fail(m === 'sec_forbidden' ? m : 'table_error', { detail: m });
          }
          if (!cur) { if (t) cur = t; else miss = p; if (cur && !wantDiff) break; continue; }
          prev = t; break;
        }
        if (!cur) return fail('no_13f', { name: (sub && sub.name) || '' });
        const picks = [cur.f, prev && prev.f];

        const r1 = x => Math.round(x * 10) / 10;
        const keyOf = x => x.cusip + '|' + x.pc.toLowerCase();
        const all = [...cur.rows.values()].sort((a, b) => b.value - a.value);
        const total = all.reduce((t, x) => t + x.value, 0);
        const pm = prev ? prev.rows : null;
        const holdings = all.slice(0, top).map(x => {
          let chg = null;
          if (pm) {
            const p = pm.get(keyOf(x));
            if (!p) chg = 'new';
            else if (p.shares > 0) chg = Math.round((x.shares - p.shares) / p.shares * 1000) / 10;
          }
          return { name: x.name, cls: x.cls, cusip: x.cusip, pc: x.pc, value: Math.round(x.value), shares: x.shares, pct: total ? r1(x.value / total * 100) : 0, chg };
        });
        const out = { ok: true, v: 25, cik: cik10, name: (sub && sub.name) || '', form: picks[0].form, acc: picks[0].acc,
          period: picks[0].period, filed: picks[0].filed, url: cur.dir, total: Math.round(total), count: all.length, holdings,
          sold: [], prev: null, newCount: 0, soldCount: 0 };
        if (cur.via) out.via = cur.via;
        if (miss) out.nt = { period: miss, by: ntBy };
        if (cur.adds) out.adds = cur.adds;
        if (part) out.part = 1;
        if (pm) {
          const ptotal = [...pm.values()].reduce((t, x) => t + x.value, 0);
          const gone = [...pm.entries()].filter(([k]) => !cur.rows.has(k)).map(([, x]) => x).sort((a, b) => b.value - a.value);
          out.sold = gone.slice(0, 8).map(x => ({ name: x.name, cusip: x.cusip, pc: x.pc, value: Math.round(x.value), pct: ptotal ? r1(x.value / ptotal * 100) : 0 }));
          out.soldCount = gone.length;
          out.newCount = all.filter(x => !pm.has(keyOf(x))).length;
          out.prev = { period: picks[1].period, filed: picks[1].filed, total: Math.round(ptotal), count: pm.size };
        }
        return json(out, part ? 0 : 21600);   /* 6시간 — 13F 는 분기에 한 번 바뀐다. 일부만 읽었으면 기억시키지 않는다 */
      }

      /* ── 🆕 CUSIP → 티커 (OpenFIGI) ──
         /figi?cusips=037833100,025816109   (키가 없으면 한 번에 10개 · 1분에 25번까지 — 사이트가 나눠서 부른다) */
      if (url.pathname === '/figi') {
        const key = String((env && env.OPENFIGI_KEY) || '').trim();
        const list = [...new Set((url.searchParams.get('cusips') || '').toUpperCase().split(',').map(x => x.trim()).filter(x => /^[0-9A-Z]{8,9}$/.test(x)))].slice(0, key ? 100 : 10);
        if (!list.length) return json({ ok: false, error: 'no_cusip' }, 0);
        const r = await fetch('https://api.openfigi.com/v3/mapping', {
          method: 'POST',
          headers: Object.assign({ 'Content-Type': 'application/json' }, key ? { 'X-OPENFIGI-APIKEY': key } : {}),
          body: JSON.stringify(list.map(c => ({ idType: 'ID_CUSIP', idValue: c, exchCode: 'US' })))
        });
        if (r.status === 429) return json({ ok: false, error: 'rate', retry: 60 }, 0);
        if (!r.ok) return json({ ok: false, error: 'figi_' + r.status }, 0);
        const arr = await r.json(), map = {};
        list.forEach((c, i) => {
          const d = arr && arr[i] && arr[i].data;
          if (Array.isArray(d) && d.length) {
            const p = d.find(x => x.marketSector === 'Equity') || d[0];
            map[c] = { t: String(p.ticker || '').replace('/', '.'), n: p.name || '' };
          } else map[c] = null;   /* 찾지 못함 — 사이트는 회사 이름을 대신 보여 준다 */
        });
        return json({ ok: true, map }, 604800);   /* 7일 */
      }

      /* ── 🆕 v16: 기업 한 장 (SEC EDGAR) ──
         /company?tk=AAPL[&name=APPLE INC][&fin=0]
         SUPER INVESTORS 상세에서 티커를 누르면 부른다. 분기마다 종목이 바뀌어도 그때그때 찾는다(미리 적어 둔 목록이 없다).
         ① 티커 → CIK : SEC 의 상장사 목록(company_tickers.json · 이 Worker 가 12시간 기억)
            티커가 없거나 목록에 없으면 name(13F 의 회사 이름 — 'BANK AMER CORP' 처럼 줄여 적혀 있다)으로 가장 비슷한 회사를 찾는다
         ② 회사 기본 정보 : 제출 목록 JSON 의 머리(이름 · 업종 SIC · 거래소 · 본사 · 결산월 · 예전 이름)
         ③ 최근 회계연도 매출 · 순이익(과 그 전 해) : XBRL companyconcept — 회사마다 쓰는 항목 이름이 달라 차례로 물어본다
         SEC_UA(이름과 이메일)가 필요하다 — /sec13f 와 같다. */
      if (url.pathname === '/company') {
        const ua = String((env && env.SEC_UA) || '').trim();
        const SEC = { headers: { 'User-Agent': ua || 'NEWNORMAL personal archive (SEC_UA not set)', 'Accept': 'application/json, */*' } };
        const tkIn = (url.searchParams.get('tk') || '').trim().toUpperCase().replace(/\//g, '.');
        const nameIn = (url.searchParams.get('name') || '').trim().slice(0, 120);
        if (!/^[A-Z0-9.\- ]{0,12}$/.test(tkIn) || (!tkIn && nameIn.length < 2)) return json({ ok: false, error: 'bad_query' }, 0);
        const fail = (error, extra) => json(Object.assign({ ok: false, v: 16, error, uaSet: !!ua }, extra || {}), 0);
        let list;
        try { list = await secTickers(SEC); }
        catch (e) { const m = String((e && e.message) || e); return fail(m === 'sec_forbidden' ? 'sec_forbidden' : 'sec_error', { detail: m }); }
        let hit = tkIn ? findTicker(list, tkIn) : null, how = hit ? 'ticker' : '';
        if (!hit && nameIn) { hit = findByName(list, nameIn); if (hit) how = 'name'; }
        if (!hit) return json({ ok: false, v: 16, error: 'not_found', tk: tkIn }, 86400);
        const cik10 = String(hit.cik).padStart(10, '0');

        let head;
        try {
          const r = await fetch('https://data.sec.gov/submissions/CIK' + cik10 + '.json', SEC);
          if (r.status === 403 || r.status === 429) return fail('sec_forbidden', { status: r.status });
          if (!r.ok) return fail('sec_error', { status: r.status });
          const t = await r.text();
          /* 제출 목록(filings)은 크다 — 회사 정보가 있는 머리만 읽는다 (Worker CPU 절약) */
          const cut = t.indexOf(',"filings":');
          try { head = JSON.parse(cut > 0 ? t.slice(0, cut) + '}' : t); } catch (x) { head = JSON.parse(t); }
        } catch (e) { return fail('sec_error', { detail: String(e) }); }

        const biz = (head.addresses && (head.addresses.business || head.addresses.mailing)) || {};
        const out = {
          ok: true, v: 16, how, tk: hit.ticker || tkIn, cik: cik10, name: head.name || hit.title || '',
          sic: String(head.sic || ''), sicDesc: head.sicDescription || '', entity: head.entityType || '',
          exch: (head.exchanges || []).filter(Boolean), tickers: (head.tickers || []).filter(Boolean),
          city: biz.city || '', region: biz.stateOrCountry || '', regionDesc: biz.stateOrCountryDescription || '',
          inc: head.stateOfIncorporationDescription || head.stateOfIncorporation || '', fye: head.fiscalYearEnd || '',
          web: head.website || head.investorWebsite || '', desc: head.description || '', cat: head.category || '',
          former: (head.formerNames || []).slice(0, 3).map(f => ({ name: f.name, to: String(f.to || '').slice(0, 10) })),
          fin: null
        };
        if (String(out.entity).toLowerCase() === 'operating' && url.searchParams.get('fin') !== '0') {
          const finance = /^6[0-7]\d\d$/.test(out.sic);   /* 은행 · 보험 · 증권은 '매출' 항목 이름이 다르다 */
          const REV = finance
            ? ['us-gaap/Revenues', 'us-gaap/RevenuesNetOfInterestExpense', 'us-gaap/RevenueFromContractWithCustomerExcludingAssessedTax', 'ifrs-full/Revenue']
            : ['us-gaap/RevenueFromContractWithCustomerExcludingAssessedTax', 'us-gaap/Revenues', 'us-gaap/SalesRevenueNet',
               'us-gaap/RevenueFromContractWithCustomerIncludingAssessedTax', 'ifrs-full/Revenue', 'ifrs-full/RevenueFromContractsWithCustomers'];
          const NI = ['us-gaap/NetIncomeLoss', 'us-gaap/ProfitLoss', 'ifrs-full/ProfitLossAttributableToOwnersOfParent', 'ifrs-full/ProfitLoss'];
          const [rev, ni] = await Promise.all([xbrlChain(cik10, REV, SEC), xbrlChain(cik10, NI, SEC)]);
          if (rev || ni) out.fin = { rev, ni };
        }
        return json(out, 86400);   /* 하루 — 회사 정보는 자주 바뀌지 않는다 */
      }

      /* ── 🆕 v17: 주가 기록 여러 종목 한 번에 (Yahoo v8 chart) ──
         /hist?s=AAPL,MSFT&r=10y&i=1mo
         r(기간) 1d 5d 1mo 3mo 6mo 1y 2y 5y 10y max · i(간격) 5m 15m 30m 1h 1d 1wk 1mo
         한 번에 받는 종목 수: 월봉 20 · 주봉 10 · 일봉 10(5년 이상은 4) · 분봉 5 — 무료 Worker 의 CPU 10ms 안에 들게
         돌려주는 것: t(시각 · 초) c(종가 · 분할 반영) a(수정 종가 · 배당+분할 반영) h l v + 배당 · 분할 기록 + 시세 머리(meta)
         종가가 빈 칸(거래 없음)인 줄은 뺀다. 계산(수익률 · 낙폭 · 변동성)은 사이트가 한다 — 여기서는 숫자를 바꾸지 않는다 */
      if (url.pathname === '/hist') {
        const R = ['1d', '5d', '1mo', '3mo', '6mo', '1y', '2y', '5y', '10y', 'max'];
        const I = ['5m', '15m', '30m', '1h', '1d', '1wk', '1mo'];
        const r = url.searchParams.get('r') || '1y', iv = url.searchParams.get('i') || '1d';
        if (!R.includes(r) || !I.includes(iv)) return json({ ok: false, error: 'bad_range' }, 0);
        const max = iv === '1mo' ? 20 : iv === '1wk' ? 10 : iv === '1d' ? ((r === '5y' || r === '10y' || r === 'max') ? 4 : 10) : 5;
        const syms = [...new Set((url.searchParams.get('s') || '').split(',').map(x => x.trim().toUpperCase()).filter(x => /^[A-Z0-9.\-^=]{1,20}$/.test(x)))].slice(0, max);
        if (!syms.length) return json({ ok: false, error: 'no_symbol' }, 0);
        const data = {};
        const one = async s => {
          try {
            const u = 'https://query1.finance.yahoo.com/v8/finance/chart/' + encodeURIComponent(s) + '?range=' + r + '&interval=' + iv + '&events=div%2Csplit&includeAdjustedClose=true';
            const resp = await fetch(u, UA);
            if (!resp.ok) { data[s] = { ok: false, error: 'http_' + resp.status }; return; }
            data[s] = compactChart(await resp.json());
          } catch (e) { data[s] = { ok: false, error: 'fetch' }; }
        };
        /* 한꺼번에 20개를 던지면 Yahoo 가 막을 수 있어 6개씩 */
        for (let k = 0; k < syms.length; k += 6) await Promise.all(syms.slice(k, k + 6).map(one));
        return json({ ok: true, v: 17, r, i: iv, at: Date.now(), data }, iv === '1mo' || iv === '1wk' ? 21600 : iv === '1d' ? 1800 : 60);
      }

      /* ── 🆕 v17: SEC EDGAR 공식 JSON 그대로 전달 ──
         /sec?p=<경로>  — 아래 모양의 주소만 통과시킨다(나머지는 not_allowed).
           submissions/CIK##########.json                         공시 목록 (거의 실시간 · SEC 문서: 1초 안팎)
           api/xbrl/companyfacts/CIK##########.json               한 회사의 XBRL 재무 숫자 전부
           api/xbrl/companyconcept/CIK##########/{분류}/{항목}.json
           api/xbrl/frames/{분류}/{항목}/{단위}/CY####(Q#)(I).json  같은 기간 · 같은 항목의 모든 회사 값 (분기 · 연간 · 시점)
           files/company_tickers.json · files/company_tickers_exchange.json   티커 ↔ CIK
         본문은 손대지 않고 흘려보낸다(파싱하지 않음 → Worker CPU 거의 0). SEC 규칙: 초당 10회 이하 · 보내는 사람(SEC_UA) 표시 */
      if (url.pathname === '/sec') {
        const p = (url.searchParams.get('p') || '').replace(/^\/+/, '');
        let host = '', ttl = 0;
        if (/^submissions\/CIK\d{10}\.json$/.test(p)) { host = 'https://data.sec.gov/'; ttl = 600; }
        else if (/^api\/xbrl\/companyfacts\/CIK\d{10}\.json$/.test(p)) { host = 'https://data.sec.gov/'; ttl = 21600; }
        else if (/^api\/xbrl\/companyconcept\/CIK\d{10}\/(us-gaap|dei|ifrs-full|srt)\/[A-Za-z0-9]{2,180}\.json$/.test(p)) { host = 'https://data.sec.gov/'; ttl = 21600; }
        else if (/^api\/xbrl\/frames\/(us-gaap|dei|ifrs-full|srt)\/[A-Za-z0-9]{2,180}\/[A-Za-z0-9\-]{1,40}\/CY\d{4}(Q[1-4]I?)?\.json$/.test(p)) { host = 'https://data.sec.gov/'; ttl = 21600; }
        else if (p === 'files/company_tickers.json' || p === 'files/company_tickers_exchange.json') { host = 'https://www.sec.gov/'; ttl = 86400; }
        else return json({ ok: false, error: 'not_allowed' }, 0);
        const ua = String((env && env.SEC_UA) || '').trim();
        let r;
        try { r = await fetch(host + p, { headers: { 'User-Agent': ua || 'NEWNORMAL personal archive (SEC_UA not set)', 'Accept': 'application/json' } }); }
        catch (e) { return new Response(JSON.stringify({ ok: false, error: 'sec_error', detail: String(e) }), { status: 502, headers: cors }); }
        const h = { ...cors, 'Cache-Control': 'public, max-age=' + (r.ok ? ttl : 60), 'X-SEC-Status': String(r.status) };
        if (r.status === 404) return new Response(JSON.stringify({ ok: false, error: 'not_found' }), { status: 404, headers: h });
        if (r.status === 403 || r.status === 429) return new Response(JSON.stringify({ ok: false, error: 'sec_forbidden', status: r.status, uaSet: !!ua }), { status: 503, headers: h });
        if (!r.ok) return new Response(JSON.stringify({ ok: false, error: 'sec_error', status: r.status }), { status: 502, headers: h });
        return new Response(r.body, { status: 200, headers: h });
      }

      /* ── 🆕 v17: 시가총액 · 다음 실적 발표일 (Yahoo v7 quote — 쿠키 · crumb 필요) ──
         /yq?s=AAPL,MSFT (최대 50)  → { ok, data: { AAPL: { mcap, sh, et, ets, ete, est, pe, eps, px, chg, t, type, name, cur, ex } } }
         Yahoo 가 막으면 { ok:false } — 사이트는 'SEC 발행주식수 × 주가'로 계산한 값을 쓴다 */
      if (url.pathname === '/yq') {
        const syms = [...new Set((url.searchParams.get('s') || '').toUpperCase().split(',').map(x => x.trim()).filter(x => /^[A-Z0-9.\-^=]{1,20}$/.test(x)))].slice(0, 50);
        if (!syms.length) return json({ ok: false, error: 'no_symbol' }, 0);
        const got = await yahooAuthed('https://query2.finance.yahoo.com/v7/finance/quote?symbols=' + encodeURIComponent(syms.join(',')));
        if (!got.ok) return json({ ok: false, v: 17, error: got.error }, 0);
        const out = {};
        (((got.data || {}).quoteResponse || {}).result || []).forEach(o => {
          if (!o || !o.symbol) return;
          out[o.symbol] = { mcap: o.marketCap ?? null, sh: o.sharesOutstanding ?? null, et: o.earningsTimestamp ?? null, ets: o.earningsTimestampStart ?? null,
            ete: o.earningsTimestampEnd ?? null, est: o.isEarningsDateEstimate ?? null, pe: o.trailingPE ?? null, eps: o.epsTrailingTwelveMonths ?? null,
            px: o.regularMarketPrice ?? null, chg: o.regularMarketChangePercent ?? null, t: o.regularMarketTime ?? null, type: o.quoteType || '', name: o.longName || o.shortName || '', cur: o.currency || '', ex: o.fullExchangeName || '' };
        });
        return json({ ok: true, v: 17, at: Date.now(), data: out }, 300);
      }

      /* ── 🆕 v17: ETF 상위 보유 종목 · 실적 발표 일정 · 회사 소개 (Yahoo quoteSummary) ──
         /yh?s=SMH&m=topHoldings[,calendarEvents,summaryDetail,defaultKeyStatistics,assetProfile] */
      if (url.pathname === '/yh') {
        const s = (url.searchParams.get('s') || '').trim().toUpperCase();
        if (!/^[A-Z0-9.\-^=]{1,20}$/.test(s)) return json({ ok: false, error: 'bad_symbol' }, 0);
        const ALLOW = ['topHoldings', 'calendarEvents', 'summaryDetail', 'defaultKeyStatistics', 'assetProfile'];
        const mods = (url.searchParams.get('m') || 'topHoldings').split(',').filter(x => ALLOW.includes(x)).slice(0, 4);
        if (!mods.length) return json({ ok: false, error: 'bad_module' }, 0);
        const got = await yahooAuthed('https://query2.finance.yahoo.com/v10/finance/quoteSummary/' + encodeURIComponent(s) + '?modules=' + mods.join(','));
        if (!got.ok) return json({ ok: false, v: 17, error: got.error }, 0);
        const qs = (got.data || {}).quoteSummary || {};
        const res = qs.result && qs.result[0];
        if (!res) return json({ ok: false, v: 17, error: (qs.error && qs.error.code) || 'no_result' }, 0);
        const raw = o => (o && typeof o === 'object') ? (o.raw ?? null) : (typeof o === 'number' ? o : null);
        const out = { ok: true, v: 17, s, at: Date.now() };
        if (res.topHoldings) out.holdings = (res.topHoldings.holdings || []).map(h => ({ s: h.symbol || '', n: h.holdingName || '', w: raw(h.holdingPercent) }));
        if (res.calendarEvents) {
          const e = res.calendarEvents.earnings || {};
          out.earn = (e.earningsDate || []).map(raw).filter(x => x != null);
          out.exDiv = raw(res.calendarEvents.exDividendDate);
        }
        if (res.summaryDetail) out.mcap = raw(res.summaryDetail.marketCap);
        if (res.defaultKeyStatistics) out.sh = raw(res.defaultKeyStatistics.sharesOutstanding);
        if (res.assetProfile) {
          const a = res.assetProfile;
          out.profile = { sector: a.sector || '', industry: a.industry || '', web: a.website || '', emp: a.fullTimeEmployees ?? null, country: a.country || '', summary: String(a.longBusinessSummary || '').slice(0, 1500) };
        }
        return json(out, 21600);
      }

      /* ── 🆕 v17: 종목 뉴스 (구글 뉴스 RSS · 영어는 막히면 Yahoo 검색 뉴스로) ──
         /gnews?q=NVIDIA&hl=ko|en  → { ok, items: [{ title, link, pub, src }] } */
      if (url.pathname === '/gnews') {
        const q = (url.searchParams.get('q') || '').trim().slice(0, 120);
        const en = url.searchParams.get('hl') === 'en';
        if (!q) return json({ ok: false, error: 'no_query', items: [] }, 0);
        const feed = 'https://news.google.com/rss/search?q=' + encodeURIComponent(q) + (en ? '&hl=en-US&gl=US&ceid=US:en' : '&hl=ko&gl=KR&ceid=KR:ko');
        const items = [];
        try {
          const xml = await fetch(feed, UA).then(r => r.text());
          for (const c of xml.split('<item>').slice(1, 21)) {
            const g = t => { const m = c.match(new RegExp('<' + t + '[^>]*>([\\s\\S]*?)</' + t + '>')); return m ? m[1].replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]+>/g, '').trim() : ''; };
            const src = unXml(g('source'));
            let title = unXml(g('title'));
            if (src && title.endsWith(' - ' + src)) title = title.slice(0, -(src.length + 3));
            const link = g('link');
            if (title && link) items.push({ title, link, pub: g('pubDate'), src });
          }
        } catch (e) {}
        if (!items.length && en) {
          try {
            const d = await fetch('https://query1.finance.yahoo.com/v1/finance/search?q=' + encodeURIComponent(q) + '&quotesCount=0&newsCount=12&listsCount=0', UA).then(r => r.json());
            ((d && d.news) || []).forEach(n => { if (n && n.title && n.link) items.push({ title: n.title, link: n.link, pub: n.providerPublishTime ? new Date(n.providerPublishTime * 1000).toUTCString() : '', src: n.publisher || '' }); });
          } catch (e) {}
        }
        return json({ ok: true, v: 17, items }, 600);
      }

      /* ── 뉴스 ── */
      if (url.pathname === '/news') {
        const feeds = [['매일경제', 'https://www.mk.co.kr/rss/30100041/'], ['한국경제', 'https://www.hankyung.com/feed/economy'], ['연합뉴스', 'https://www.yna.co.kr/rss/economy.xml']];
        const items = [];
        await Promise.all(feeds.map(async ([src, u]) => {
          try {
            const xml = await fetch(u, UA).then(r => r.text());
            for (const c of xml.split('<item>').slice(1, 8)) {
              const g = t => { const m = c.match(new RegExp('<' + t + '[^>]*>([\\s\\S]*?)</' + t + '>')); return m ? m[1].replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]+>/g, '').trim() : ''; };
              const title = g('title'), link = g('link'), pub = g('pubDate');
              if (title && link) items.push({ src, title, link, pub });
            }
          } catch (e) {}
        }));
        items.sort((a, b) => new Date(b.pub) - new Date(a.pub));
        return json(items.slice(0, 15), 180);
      }

      /* ⚠ 모르는 주소에는 404 를 준다.
         v10 은 여기서 200 + {ok:true} 를 돌려줘서, 사이트가 '성공'으로 착각하고
         다른 경로를 시도하지 않았다(기준금리 조회 실패의 원인). */
      if (url.pathname !== '/' && url.pathname !== '') {
        return new Response(JSON.stringify({ error: 'unknown path', path: url.pathname }), { status: 404, headers: cors });
      }
      return json({ ok: true, v: 24, endpoints: ['/kr', '/news', '/rates', '/comm', '/quote', '/search', '/fred', '/ecos', '/ecosword', '/stdict', '/opendict', '/fomc', '/bok', '/sec13f', '/figi', '/company', '/hist', '/sec', '/yq', '/yh', '/gnews'], secUa: !!(env && env.SEC_UA) }, 0);
    } catch (e) {
      return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: cors });
    }
  }
};


/* ── v20 출처 잠금 도우미 ── */
const SITE_ORIGIN = 'https://jongchan-creator.github.io';
function originOk(o, env) {
  if (o === SITE_ORIGIN) return true;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(o)) return true;
  const extra = String((env && env.ALLOWED_ORIGINS) || '').split(',').map(x => x.trim().replace(/\/+$/, '')).filter(Boolean);
  return extra.indexOf(o) >= 0;
}
/* Referer 는 주소 전체가 올 수 있다 — 앞부분(출처)만. 읽을 수 없으면 'bad'(막힘) */
function refererOrigin(r) {
  if (!r) return '';
  try { return new URL(r).origin; } catch (e) { return 'bad'; }
}

/* ── v16 /company 도우미 ── */
/* SEC 상장사 목록 — 이 Worker(아이솔레이트)가 살아 있는 동안 12시간 기억한다. 통째로 JSON 으로 풀지 않고 글자로 찾는다(CPU 절약) */
let SEC_TK = null;
async function secTickers(SEC) {
  if (SEC_TK && Date.now() - SEC_TK.at < 12 * 3600e3) return SEC_TK.text;
  const r = await fetch('https://www.sec.gov/files/company_tickers.json', SEC);
  if (r.status === 403 || r.status === 429) throw new Error('sec_forbidden');
  if (!r.ok) throw new Error('tickers_' + r.status);
  const text = await r.text();
  if (text.indexOf('"cik_str"') < 0) throw new Error('tickers_format');
  SEC_TK = { at: Date.now(), text };
  return text;
}
function tkEntryAt(text, i) {
  const s = text.lastIndexOf('{', i), e = text.indexOf('}', i);
  if (s < 0 || e < 0) return null;
  try { const o = JSON.parse(text.slice(s, e + 1)); return o && o.cik_str ? { cik: o.cik_str, ticker: o.ticker, title: o.title } : null; } catch (x) { return null; }
}
/* BRK.B · BRK/B · BRK B → SEC 는 BRK-B 로 적는다 */
function findTicker(text, tk) {
  const cands = [...new Set([tk, tk.replace(/[.\/ ]/g, '-'), tk.replace(/[.\-\/ ]/g, '')])];
  for (const c of cands) {
    const i = text.indexOf('"ticker":"' + c + '"');
    if (i >= 0) { const h = tkEntryAt(text, i); if (h) return h; }
  }
  return null;
}
/* 13F 이름은 줄여 적는다 (BANK AMER CORP · OCCIDENTAL PETE CORP · ALLY FINL INC) — 풀어서 견준다 */
const NM_STOP = new Set(['INC', 'CORP', 'CORPORATION', 'CO', 'COMPANY', 'LTD', 'LIMITED', 'PLC', 'HOLDINGS', 'HOLDING', 'HLDGS', 'HLDG', 'GROUP', 'GRP', 'THE',
  'CL', 'CLASS', 'NEW', 'DEL', 'DE', 'COM', 'SA', 'NV', 'AG', 'SE', 'LLC', 'LP', 'TRUST', 'TR', 'SHS', 'ADR', 'ADS', 'SPONSORED', 'SPON', 'ORD', 'OF', 'AND', 'A', 'B', 'C', 'N', 'V']);
const NM_ABBR = { AMER: 'AMERICA', PETE: 'PETROLEUM', FINL: 'FINANCIAL', INTL: 'INTERNATIONAL', SVCS: 'SERVICES', SYS: 'SYSTEMS', TECH: 'TECHNOLOGIES', MGMT: 'MANAGEMENT',
  PPTYS: 'PROPERTIES', RLTY: 'REALTY', INDS: 'INDUSTRIES', LABS: 'LABORATORIES', PHARMA: 'PHARMACEUTICALS', ENTMT: 'ENTERTAINMENT', MTRS: 'MOTORS', RES: 'RESOURCES',
  NATL: 'NATIONAL', GEN: 'GENERAL', ELEC: 'ELECTRIC', CHEM: 'CHEMICAL', MFG: 'MANUFACTURING', PRODS: 'PRODUCTS', COMMUNICATIONS: 'COMMUNICATIONS', COMMNS: 'COMMUNICATIONS', BANCORPORATION: 'BANCORP' };
function nmWords(s) {
  return String(s || '').toUpperCase().replace(/['’]/g, '').replace(/\/[A-Z]{2,3}\/?/g, ' ').replace(/[^A-Z0-9 ]+/g, ' ')
    .split(/\s+/).filter(w => w && !NM_STOP.has(w)).map(w => NM_ABBR[w] || w);
}
function findByName(text, name) {
  const q = nmWords(name); if (!q.length) return null;
  const key = q.slice().sort((a, b) => b.length - a.length)[0].slice(0, 5);
  if (key.length < 3) return null;
  const re = new RegExp('\\{"cik_str":(\\d+),"ticker":"([^"]+)","title":"([^"]*' + key.replace(/[^A-Z0-9]/g, '') + '[^"]*)"\\}', 'gi');
  let m, best = null, bestScore = 0, n = 0;
  while ((m = re.exec(text)) && n < 400) {
    n++;
    const tw = nmWords(m[3]);
    let hitN = 0;
    q.forEach(w => { if (tw.some(t => t === w || (w.length >= 3 && t.startsWith(w)) || (t.length >= 3 && w.startsWith(t)))) hitN++; });
    const score = hitN / q.length - Math.max(0, tw.length - q.length) * 0.02;
    if (score > bestScore + 1e-9) { bestScore = score; best = { cik: +m[1], ticker: m[2], title: m[3] }; }   /* 같은 점수면 앞(큰 회사)이 이긴다 */
  }
  return bestScore >= 0.5 ? best : null;
}
/* XBRL — 최근 회계연도(1년짜리) 값과 그 전 해 값 */
function pickAnnual(j) {
  const units = (j && j.units) || {};
  const unit = units.USD ? 'USD' : (Object.keys(units).find(u => /^[A-Z]{3}$/.test(u)) || '');
  const day = s => Date.parse(s + 'T00:00:00Z');
  const arr = (units[unit] || []).filter(f => f && f.start && f.end && /^(10-K|20-F|40-F)/.test(f.form || '')
    && (day(f.end) - day(f.start)) / 864e5 >= 340 && (day(f.end) - day(f.start)) / 864e5 <= 380 && typeof f.val === 'number');
  if (!arr.length) return null;
  arr.sort((a, b) => b.end.localeCompare(a.end) || String(b.filed || '').localeCompare(String(a.filed || '')));
  const cur = arr[0], want = day(cur.end) - 365 * 864e5;
  const prev = arr.find(f => Math.abs(day(f.end) - want) < 25 * 864e5);
  return { val: cur.val, end: cur.end, start: cur.start, fy: cur.fy, form: cur.form, filed: cur.filed, unit, prev: prev ? { val: prev.val, end: prev.end } : null };
}
/* 항목 이름을 차례로 — 최근 것(18개월 안)을 찾으면 멈춘다. 못 찾으면 그중 가장 최근 것 */
async function xbrlChain(cik10, tags, SEC) {
  let best = null;
  for (const t of tags) {
    let r;
    try { r = await fetch('https://data.sec.gov/api/xbrl/companyconcept/CIK' + cik10 + '/' + t + '.json', SEC); } catch (e) { continue; }
    if (r.status === 403 || r.status === 429) break;
    if (!r.ok) continue;
    let a = null;
    try { a = pickAnnual(await r.json()); } catch (e) { a = null; }
    if (!a) continue;
    a.tag = t;
    if (!best || a.end > best.end) best = a;
    if (Date.now() - Date.parse(a.end + 'T00:00:00Z') < 550 * 864e5) return a;
  }
  return best;
}

/* ── 13F 보유 종목표(XML) 읽기 ──
   <infoTable> 마다 회사 이름 · 종류 · CUSIP · 금액 · 수량 · 콜/풋. 이름공간 접두어(ns1: 등)가 붙어 와도 읽는다.
   같은 CUSIP(+ 콜/풋)은 하나로 합친다 — 여러 운용 주체로 나눠 적는 곳이 많다. */
const T13 = {};
['nameOfIssuer', 'titleOfClass', 'cusip', 'value', 'sshPrnamt', 'sshPrnamtType', 'putCall', 'otherManager'].forEach(t => {
  T13[t] = new RegExp('<(?:[\\w-]+:)?' + t + '\\b[^>]*>([^<]*)<');
});
function x13(b, t) { const m = T13[t].exec(b); return m ? m[1].trim() : ''; }
function unXml(s) { return String(s || '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'"); }
/* v24 — 표지(primary_doc.xml)의 운용사 목록. tag: 'otherManager'(알림 — 대신 신고한 곳) · 'otherManager2'(신고 — 번호가 붙은 함께 신고한 곳) */
function mgrs13F(xml, tag) {
  const one = (b, t) => { const m = new RegExp('<(?:[\\w-]+:)?' + t + '\\b[^>]*>([^<]*)<', 'i').exec(b); return m ? unXml(m[1]).trim() : ''; };
  return [...String(xml).matchAll(new RegExp('<(?:[\\w-]+:)?' + tag + '\\b[^>]*>([\\s\\S]*?)</(?:[\\w-]+:)?' + tag + '>', 'gi'))]
    .map(m => ({ seq: parseInt(one(m[1], 'sequenceNumber'), 10) || 0, cik: one(m[1], 'cik').replace(/\D/g, ''), file: one(m[1], 'form13FFileNumber'), name: one(m[1], 'name') }));
}
/* seq 를 주면 그 번호의 운용사가 맡은 줄만(단위는 표 전체로 가린다) */
function parse13F(xml, filed, seq) {
  const rows = [], agg = new Map();
  const re = /<(?:[\w-]+:)?infoTable\b[^>]*>([\s\S]*?)<\/(?:[\w-]+:)?infoTable>/gi;
  let m;
  while ((m = re.exec(xml))) {
    const b = m[1];
    const cusip = x13(b, 'cusip').toUpperCase();
    if (!cusip) continue;
    rows.push({ name: unXml(x13(b, 'nameOfIssuer')), cls: unXml(x13(b, 'titleOfClass')), cusip, pc: x13(b, 'putCall'), prn: /^PRN/i.test(x13(b, 'sshPrnamtType')), om: x13(b, 'otherManager'),
      value: parseFloat(x13(b, 'value').replace(/,/g, '')) || 0, shares: parseFloat(x13(b, 'sshPrnamt').replace(/,/g, '')) || 0 });
  }
  const mult = unit13F(rows, filed);
  for (const r of rows) {
    if (seq && !r.om.split(/\D+/).some(n => n && +n === seq)) continue;
    const key = r.cusip + '|' + r.pc.toLowerCase();
    const o = agg.get(key);
    if (o) { o.value += r.value * mult; o.shares += r.shares; }
    else agg.set(key, { name: r.name, cls: r.cls, cusip: r.cusip, pc: r.pc, value: r.value * mult, shares: r.shares });
  }
  return agg;
}
/* v23 — 금액 단위 가리기: 1(달러) 또는 1000(천 달러).
   2023-01-03 부터는 달러로 적게 되어 있지만 지금도 천 달러로 적어 내는 곳이 있다(Duquesne · Baupost, 2026년 3분기 확인).
   금액 ÷ 주식 수 = 한 주 값이라, 달러로 적었으면 가운데 값이 수십 ~ 수백, 천 달러로 적었으면 0.0몇 ~ 0.몇이 된다.
     1 미만 → 천 달러 · 5 이상 → 달러 · 그 사이(드묾)나 셀 줄이 없으면 예전처럼 날짜로.
   채권(PRN)은 주식 수 자리에 액면이 적혀 한 주 값이 아니므로 뺀다 */
function unit13F(rows, filed) {
  const byDate = (filed && filed < '2023-01-03') ? 1000 : 1;
  const px = rows.filter(r => !r.prn && r.shares > 0 && r.value > 0).map(r => r.value / r.shares).sort((a, b) => a - b);
  if (!px.length) return byDate;
  const mid = px[px.length >> 1];
  return mid < 1 ? 1000 : mid >= 5 ? 1 : byDate;
}

/* ── v23 '언제 값인가' ── */
/* 야후 차트 meta → t(값의 시각 · 초) · ss(정규장 시작 · 끝) · gz(거래소 시차 · 초). 없는 칸은 null */
function yahooWhen(m) {
  const r = (m.currentTradingPeriod && m.currentTradingPeriod.regular) || {};
  return { t: m.regularMarketTime ?? null, ss: (r.start && r.end) ? [r.start, r.end] : null, gz: m.gmtoffset ?? null };
}
/* 네이버 basic → t · op(장중이면 true, 닫혔으면 false, 모르면 null) */
function naverWhen(d) {
  const t = Date.parse((d && d.localTradedAt) || '');
  const st = String((d && d.marketStatus) || '').toUpperCase();
  return { t: isNaN(t) ? null : Math.round(t / 1000), op: st ? st === 'OPEN' : null, gz: 32400 };
}

/* ── v23 선물 전일 대비 ──
   '=F' 는 이어 붙인 기호라 만기 무렵 지금 값과 어제 값이 서로 다른 달 물이 된다. 다음에 올 달 물 두 개를 따로 받아
   지금 값과 가장 가까운(0.25% 안) 물을 '지금 보여 주는 물'로 보고, 그 물의 마지막 두 종가로 등락을 셈한다. 못 찾으면 null(예전 셈 그대로). */
const FUT_MON = 'FGHJKMNQUVXZ';   /* 1월 F … 12월 Z */
const FUT = { 'GC=F': ['GC', 'GJMQVZ', 'CMX', 0], 'SI=F': ['SI', 'HKNUZ', 'CMX', 0], 'HG=F': ['HG', 'HKNUZ', 'CMX', 0],
  'CL=F': ['CL', FUT_MON, 'NYM', 1], 'NG=F': ['NG', FUT_MON, 'NYM', 1] };   /* 마지막 칸: 에너지는 이번 달 물이 이미 끝났다 */
function futMonths(sym, now) {
  const f = FUT[sym]; if (!f) return [];
  const d = new Date(now), out = [];
  for (let k = f[3]; k < 14 && out.length < 2; k++) {
    const mi = d.getUTCMonth() + k, c = FUT_MON[mi % 12];
    if (f[1].indexOf(c) >= 0) out.push(f[0] + c + String((d.getUTCFullYear() + Math.floor(mi / 12)) % 100).padStart(2, '0') + '.' + f[2]);
  }
  return out;
}
function futChg(price, charts) {
  if (!(price > 0)) return null;
  let best = null, gap = 0.0025;
  for (const d of charts) {
    const res = d && d.chart && d.chart.result && d.chart.result[0];
    const p = res && res.meta && res.meta.regularMarketPrice;
    if (!(p > 0)) continue;
    const g = Math.abs(p / price - 1);
    if (g <= gap) { gap = g; best = res; }
  }
  if (!best) return null;
  const q = best.indicators && best.indicators.quote && best.indicators.quote[0];
  const c = ((q && q.close) || []).filter(v => v > 0);
  return c.length >= 2 ? (best.meta.regularMarketPrice / c[c.length - 2] - 1) * 100 : null;
}


/* ── v17 /hist 도우미 — Yahoo 차트 응답을 작게 줄인다 (값은 소수 4자리까지 · 1 미만은 6자리) ── */
function compactChart(d) {
  const res = d && d.chart && d.chart.result && d.chart.result[0];
  if (!res) return { ok: false, error: (d && d.chart && d.chart.error && d.chart.error.code) || 'no_result' };
  const m = res.meta || {};
  const ts = res.timestamp || [];
  const q = (res.indicators && res.indicators.quote && res.indicators.quote[0]) || {};
  const adjA = res.indicators && res.indicators.adjclose && res.indicators.adjclose[0] && res.indicators.adjclose[0].adjclose;
  const rp = v => (v == null || !isFinite(v)) ? null : (Math.abs(v) >= 1 ? Math.round(v * 1e4) / 1e4 : Math.round(v * 1e6) / 1e6);
  const t = [], c = [], a = [], h = [], l = [], vo = [];
  for (let k = 0; k < ts.length; k++) {
    const cl = q.close ? q.close[k] : null;
    if (cl == null || !isFinite(cl)) continue;
    t.push(ts[k]); c.push(rp(cl)); a.push(adjA ? rp(adjA[k]) : null);
    h.push(q.high ? rp(q.high[k]) : null); l.push(q.low ? rp(q.low[k]) : null);
    vo.push(q.volume && q.volume[k] != null ? Math.round(q.volume[k]) : null);
  }
  const ev = res.events || {};
  const div = Object.values(ev.dividends || {}).filter(x => x && x.date != null).map(x => [x.date, rp(x.amount)]).sort((x, y) => x[0] - y[0]);
  const spl = Object.values(ev.splits || {}).filter(x => x && x.date != null).map(x => [x.date, x.numerator, x.denominator]).sort((x, y) => x[0] - y[0]);
  return {
    ok: true,
    meta: { sym: m.symbol || '', cur: m.currency || '', ex: m.exchangeName || '', fx: m.fullExchangeName || '', type: m.instrumentType || '', tz: m.exchangeTimezoneName || '',
      gmt: m.gmtoffset || 0, px: m.regularMarketPrice ?? null, pxT: m.regularMarketTime ?? null, pc: m.chartPreviousClose ?? null, prev: m.previousClose ?? null,
      hi52: m.fiftyTwoWeekHigh ?? null, lo52: m.fiftyTwoWeekLow ?? null, first: m.firstTradeDate ?? null, name: m.longName || m.shortName || '', gran: m.dataGranularity || '', rng: m.range || '' },
    t, c, a, h, l, v: vo, div, spl
  };
}

/* ── v21 · v22 코인 ──
   COIN_ID  = 심볼 → CoinGecko 이름. 이 표에 있는 코인만 '아는 코인'으로 보고 야후 값을 그대로 쓴다.
   COIN_SYM = 이름(bitcoin …) → 심볼.
   YAHOO_COIN = 야후 기호가 '심볼-USD' 가 아닌 코인(같은 이름의 다른 코인이 먼저 있어 번호가 붙음) */
const COIN_ID = { BTC:'bitcoin', ETH:'ethereum', SOL:'solana', XRP:'ripple', ADA:'cardano', DOGE:'dogecoin', BNB:'binancecoin', TRX:'tron', DOT:'polkadot', LINK:'chainlink', LTC:'litecoin', AVAX:'avalanche-2', SHIB:'shiba-inu', SUI:'sui', APT:'aptos', NEAR:'near', XLM:'stellar', XMR:'monero', UNI:'uniswap', PEPE:'pepe', HYPE:'hyperliquid', TON:'the-open-network' };
const COIN_SYM = Object.assign({ avalanche:'AVAX', toncoin:'TON' }, Object.fromEntries(Object.entries(COIN_ID).map(([s, id]) => [id, s])));
const YAHOO_COIN = { SUI: 'SUI20947-USD', TON: 'TON11419-USD', PEPE: 'PEPE24478-USD', APT: 'APT21794-USD', HYPE: 'HYPE32196-USD', UNI: 'UNI7083-USD' };
/* 종목 검색에서 고르면 심볼이 SUI20947 처럼 번호째 저장된다 — 그것은 야후 기호 그대로다. 모르는 코인은 '' */
function yahooCoin(sym) {
  if (YAHOO_COIN[sym]) return YAHOO_COIN[sym];
  return (COIN_ID[sym] || /^[A-Z][A-Z0-9]*?\d{4,}$/.test(sym)) ? sym + '-USD' : '';
}
const yearFields = y => Object.assign(y.spark.length >= 3 ? { spark: y.spark } : {}, y.hi != null ? { hi1y: y.hi, lo1y: y.lo } : {});
/* 야후 1년 일봉 하나로 코인 카드 값 만들기 — 값 · 전일 대비(미국 종목과 같은 셈) · 1년 값 · 흐름 선. 값이 낡았으면(3일 넘게 멈춤) null */
function coinQuote(res, now) {
  const m = (res && res.meta) || {}, price = m.regularMarketPrice;
  if (!(price > 0) || (m.regularMarketTime && now / 1000 - m.regularMarketTime > 3 * 86400)) return null;
  const q = res.indicators && res.indicators.quote && res.indicators.quote[0];
  const c = ((q && q.close) || []).filter(v => v > 0);
  const prev = c.length >= 2 ? c[c.length - 2] : null;
  const y = coinYear(res, price, now);
  return { price, chg: prev ? (price - prev) / prev * 100 : null, year: y ? yearFields(y) : {} };
}
/* 야후 1년 일봉 → { hi, lo, spark } · 다른 코인이면 null · 기록이 1년이 안 되면 hi · lo 는 null */
function coinYear(res, price, now) {
  const ts = (res && res.timestamp) || [];
  const q = res && res.indicators && res.indicators.quote && res.indicators.quote[0];
  const cl = (q && q.close) || [], t = [], c = [];
  for (let i = 0; i < cl.length; i++) if (cl[i] > 0 && ts[i]) { t.push(ts[i]); c.push(cl[i]); }
  if (!c.length || !(price > 0)) return null;
  const r = c[c.length - 1] / price;
  if (!(r > 0.85 && r < 1.15)) return null;                       /* 이름만 같은 다른 코인 · 멈춘 시세 */
  const full = now / 1000 - t[0] >= 358 * 86400 && c.length >= 330;   /* 1년을 다 채운 기록일 때만 '1년 최고' */
  return { hi: full ? Math.max(...c) : null, lo: full ? Math.min(...c) : null, spark: c.slice(-30) };
}

/* ── v17 Yahoo 쿠키 · crumb — 이 Worker(아이솔레이트)가 살아 있는 동안 1시간 기억. 401 · 403 이면 한 번 새로 받는다 ── */
const BUA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
let YC = null;
async function yahooCrumb(force) {
  if (!force && YC && Date.now() - YC.at < 3600e3) return YC;
  YC = null;
  const r1 = await fetch('https://fc.yahoo.com/', { headers: { 'User-Agent': BUA, 'Accept': 'text/html' }, redirect: 'manual' });
  let sc = '';
  try { sc = typeof r1.headers.getSetCookie === 'function' ? r1.headers.getSetCookie().join('; ') : (r1.headers.get('set-cookie') || ''); } catch (e) { sc = r1.headers.get('set-cookie') || ''; }
  const m = /(?:^|[;,\s])(A3=[^;,\s]+)/.exec(sc);
  if (!m) throw new Error('no_cookie');
  const cookie = m[1];
  const r2 = await fetch('https://query2.finance.yahoo.com/v1/test/getcrumb', { headers: { 'User-Agent': BUA, 'Cookie': cookie, 'Accept': 'text/plain' } });
  const crumb = (await r2.text()).trim();
  if (!r2.ok || !crumb || crumb.length > 40 || /[\s<>{}]/.test(crumb)) throw new Error('no_crumb_' + r2.status);
  YC = { cookie, crumb, at: Date.now() };
  return YC;
}
async function yahooAuthed(u) {
  let err = 'crumb';
  for (let k = 0; k < 2; k++) {
    try {
      const c = await yahooCrumb(k > 0);
      const r = await fetch(u + (u.indexOf('?') >= 0 ? '&' : '?') + 'crumb=' + encodeURIComponent(c.crumb), { headers: { 'User-Agent': BUA, 'Cookie': c.cookie, 'Accept': 'application/json' } });
      if (r.status === 401 || r.status === 403) { YC = null; err = 'auth_' + r.status; continue; }
      if (r.status === 429) return { ok: false, error: 'rate' };
      if (!r.ok) return { ok: false, error: 'http_' + r.status };
      return { ok: true, data: await r.json() };
    } catch (e) { YC = null; err = String((e && e.message) || e).slice(0, 60); }
  }
  return { ok: false, error: err };
}


/* ── v18 /fomc 도우미 ── */
/* 연준 보도자료 RSS → FOMC 성명 목록 (최근 것 먼저). 주소 monetaryYYYYMMDDa.htm 에서 날짜를 읽는다 */
function fomcItems(xml) {
  const out = [];
  const re = /<item\b[\s\S]*?<\/item>/gi;
  let m;
  while ((m = re.exec(String(xml || '')))) {
    const c = m[0];
    const g = t => { const x = c.match(new RegExp('<' + t + '[^>]*>([\\s\\S]*?)</' + t + '>', 'i')); return x ? x[1].replace(/<!\[CDATA\[|\]\]>/g, '').trim() : ''; };
    const title = g('title'), link = g('link');
    if (!/FOMC statement/i.test(title)) continue;
    const d = /monetary(\d{4})(\d{2})(\d{2})[a-z]?\.htm/i.exec(link);
    if (!d || !/^https:\/\/www\.federalreserve\.gov\//.test(link)) continue;
    out.push({ title, link, date: d[1] + '-' + d[2] + '-' + d[3] });
  }
  out.sort((a, b) => b.date.localeCompare(a.date));
  return out;
}
/* '3-3/4' → 3.75 · '1/4' → 0.25 · '4' → 4 */
function fomcNum(s) {
  s = String(s || '').replace(/[\u2010-\u2015\u2212]/g, '-').trim();
  let m = /^(\d+)-(\d+)\/(\d+)$/.exec(s);
  if (m) return +m[1] + (+m[2]) / (+m[3]);
  m = /^(\d+)\/(\d+)$/.exec(s);
  if (m) return (+m[1]) / (+m[2]);
  m = /^(\d+(?:\.\d+)?)$/.exec(s);
  return m ? +m[1] : null;
}
/* 성명 본문에서 'decided to raise the target range for the federal funds rate by 1/4 percentage point to 4 to 4-1/4 percent' 를 읽는다 */
function fomcParse(html) {
  const t = String(html || '').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ').replace(/&#8209;|&#x2011;|&ndash;|&#8211;|&mdash;|&#8212;/gi, '-')
    .replace(/[\u2010-\u2015\u2212]/g, '-').replace(/\s+/g, ' ');
  const m = /decided to (raise|increase|lower|reduce|cut|maintain|keep)[^.]{0,40}?target range for the federal funds rate(?: by ([0-9][0-9\-\/]*) percentage points?)? (?:to|at) ([0-9][0-9\-\/]*) to ([0-9][0-9\-\/]*) percent/i.exec(t);
  if (!m) return null;
  const lo = fomcNum(m[3]), hi = fomcNum(m[4]);
  if (lo == null || hi == null || hi < lo || hi > 25) return null;
  const v = m[1].toLowerCase();
  const act = /raise|increase/.test(v) ? 'raise' : /lower|reduce|cut/.test(v) ? 'lower' : 'hold';
  let chg = act === 'hold' ? 0 : (m[2] ? fomcNum(m[2]) : null);
  if (chg != null && act === 'lower') chg = -chg;
  return { lo, hi, act, chg };
}
/* 새 목표 범위가 적용되는 날 = 결정 다음 날 */
function fomcNext(d) {
  const t = Date.parse(String(d) + 'T00:00:00Z');
  if (isNaN(t)) return '';
  return new Date(t + 86400000).toISOString().slice(0, 10);
}


/* ── v19 /bok 도우미 ── */
/* 한국은행 '기준금리 추이' 표 — 줄(<tr>)마다 칸 글을 꺼내 '2026' · '11월 26일' · '3.25' 를 찾는다.
   연도가 앞 줄에만 있어도(rowspan) 이어 쓰고, 표 모양이 아니면 글 전체에서 '2026 11월 26일 3.25' 를 찾는다.
   사이트(nn-core.js)의 bokParse 와 같은 규칙 */
function bokParse(html) {
  const s = String(html || ''), rows = [];
  const clean = c => c.replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/gi, ' ').replace(/\s+/g, ' ').trim();
  let year = '';
  for (const tr of (s.match(/<tr\b[\s\S]*?<\/tr>/gi) || [])) {
    const cells = (tr.match(/<t[dh]\b[^>]*>[\s\S]*?<\/t[dh]>/gi) || []).map(clean);
    if (!cells.length) continue;
    let y = '', md = null, rate = null;
    for (const c of cells) {
      if (!y && /^(19|20)\d{2}(년)?$/.test(c)) { y = c.slice(0, 4); continue; }
      const m = /(\d{1,2})\s*월\s*(\d{1,2})\s*일/.exec(c) || /^(\d{1,2})[.\/](\d{1,2})\.?$/.exec(c);
      if (!md && m) { md = [+m[1], +m[2]]; continue; }
      const v = /^(\d{1,2}(?:\.\d{1,3})?)\s*%?$/.exec(c);
      if (v) rate = +v[1];
    }
    if (y) year = y;
    if (!md || rate == null || !year) continue;
    if (md[0] < 1 || md[0] > 12 || md[1] < 1 || md[1] > 31 || rate < 0 || rate > 25) continue;
    rows.push({ date: year + '-' + String(md[0]).padStart(2, '0') + '-' + String(md[1]).padStart(2, '0'), rate });
  }
  if (!rows.length) {
    const t = clean(s), re = /((?:19|20)\d{2})\s*년?\s+(\d{1,2})\s*월\s*(\d{1,2})\s*일\s+(\d{1,2}(?:\.\d{1,3})?)\s*%?/g;
    let m;
    while ((m = re.exec(t))) rows.push({ date: m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0'), rate: +m[4] });
  }
  if (!rows.length) return null;
  rows.sort((a, b) => b.date.localeCompare(a.date));
  const top = rows[0], prev = rows.find(x => x.date < top.date) || null;
  const chg = prev ? Math.round((top.rate - prev.rate) * 100) / 100 : null;
  return { date: top.date, rate: top.rate, prev: prev ? prev.rate : null, chg, act: chg == null ? '' : chg > 0 ? 'raise' : chg < 0 ? 'lower' : 'hold', n: rows.length };
}
