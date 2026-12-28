/* ══════════════════════════════════════════════════════════════════════
   NEWNORMAL — nn-core.js
   핵심 앱 — 페이지 전환 · 노트 엔진 · 매크로 · 관심종목

   ⚠ 이 파일은 index.html 에서 정해진 순서로 불러옵니다.
     순서를 바꾸거나 async/defer 를 붙이면 '함수를 찾을 수 없음' 오류가 납니다.
     로딩 순서: nn-core.js → nn-assets.js → nn-modules.js
   ══════════════════════════════════════════════════════════════════════ */


(function(){
"use strict";

/* ══ PAGE SWITCH ══ */
window.switchPage = function(name) {
  var __wantDiary = (name === 'diary');
  if(__wantDiary) name = 'journal';
  document.querySelectorAll('.page').forEach(function(p){ p.classList.remove('active'); p.classList.remove('pg-in'); });
  document.querySelectorAll('.nbtn').forEach(function(b){ b.classList.remove('active'); });
  var pg = document.getElementById('page-'+name);
  if(pg){
    pg.classList.add('active');
    /* 크로스페이드 등장 */
    void pg.offsetWidth;
    pg.classList.add('pg-in');
  }
  var nb = document.getElementById('nav-'+name);
  if(nb) nb.classList.add('active');
  window.scrollTo(0,0);
  if(name === 'flow' && window.__nnFlowRender){
    setTimeout(function(){ try{ window.__nnFlowRender(); }catch(e){} }, 40);
  }
  if(name === 'mystock' && window.__nnMine){          /* 내 종목 (2026-12-27 · nn-mystock.js) */
    setTimeout(function(){ try{ window.__nnMine.render(); }catch(e){} }, 0);
  }
  if(name === 'journal' && window.__nnJnRender){
    setTimeout(function(){ try{ window.__nnJnRender(); }catch(e){} }, 40);
  }
  /* DIARY 는 JOURNAL 탭 안으로 들어갔다. 예전 이름으로 불러도 그리로 보낸다. */
  if(__wantDiary){
    if(window.__nnJnSetView){ setTimeout(function(){ try{ window.__nnJnSetView('diary'); }catch(e){} }, 40); }
  }
  if(name === 'conviction' && window.__nnConvRender){
    setTimeout(function(){ try{ window.__nnConvRender(); }catch(e){} }, 40);
  }
  /* 사용자가 만든 탭 — 지식 노트 엔진을 그대로 사용 */
  if(/^ct_/.test(name) && window.KnowledgeNotes){
    setTimeout(function(){
      try{
        var k=window.KnowledgeNotes;
        if(!k.data[name]) k.data[name]=[];
        if(k.groups && !k.groups[name]) k.groups[name]=[];
        k.renderSidebar(name);
        if(k.activeIds && k.activeIds[name]) k.renderEditor(name);
      }catch(e){}
    }, 60);
  }
  if(name==='macro'){ macroFetch(); setTimeout(function(){ if(typeof initTVMacroWidgets==='function') initTVMacroWidgets(); }, 120); }
  if(name==='portfolio'){ setTimeout(function(){ if(typeof initHoldings==='function') initHoldings(); }, 120); }
  if(name==='assets'){ setTimeout(function(){ if(window.AssetsApp) AssetsApp.init(); }, 60); }
  if(name==='research'){ setTimeout(function(){ if(typeof initTVScreener==='function') tvLazy('#tvScreener', initTVScreener); if(window.__fxFill) __fxFill(); }, 120); }
  if(name==='lexicon'){ window.KnowledgeNotes.renderSidebar('lexicon'); }
  if(name==='thesis'){ setTimeout(function(){ if(window.ThesisApp) ThesisApp.render(); }, 40); }
  if(name==='macro'){ setTimeout(function(){ if(typeof rebuildHomeTickers==='function') rebuildHomeTickers(); }, 140); }
  if(window.__bgScrollUpdate){ window.__bgScrollUpdate(); setTimeout(window.__bgScrollUpdate, 260); }
};

/* ── 🔒 데이터 내보내기/가져오기 — 보호 PIN 은 고르는 것 (2026-12-28 · §0-CF) ──
   예전에는 백업을 처음 받을 때 PIN 부터 만들어야 했다. 까닭은 파일에 연결 키(FMP · Finnhub …)가 글자 그대로 들어가서였는데,
   PIN 은 누르는 사람만 막을 뿐 파일은 잠그지 않아 파일이 새면 키도 그대로 샜다.
     PIN 을 안 정했으면 → 묻지 않고 바로. 대신 파일에서 연결 키를 뺀다(exportData).
     PIN 을 정했으면   → 예전 그대로 묻고, 키까지 담는다.
   아래 목록이 '연결 키'다. 새 키를 만들면 여기에도 적을 것 — 안 적으면 파일에 그대로 담긴다. */
window.__nnSecretKeys = { nn_worker_url:1, nn_fmp_key:1, nn_finnhub:1, nn_ecos_key:1, nn_stdict_key:1, nn_opendict_key:1, nn_apt_key:1 };
/* 사이트 창으로 묻기 — 사이트 창이 없을 때만 브라우저 기본 창 (2026-11 · 개선제안 V-8) */
window.__nnAskSecret = function(o, cb){
  if(window.__nnPrompt){
    window.__nnPrompt({ icon:'🔒', title:o.title, sub:o.sub, label:o.label||'PIN', ok:o.ok||'확인', required:true, onOk:cb });
    var inp=document.getElementById('nndIn');
    if(inp){ try{ inp.type='password'; inp.setAttribute('autocomplete','off'); }catch(e){} }
    return;
  }
  var v=prompt((o.title||'')+(o.sub?'\n'+o.sub:''));
  if(v!==null && String(v).trim()) cb(String(v).trim());
};
function __nnTell(msg, bad){ if(window.__nnToast) window.__nnToast(msg, bad?{kind:'del'}:{}); else { try{ alert(String(msg).replace(/<[^>]+>/g,'')); }catch(e){} } }

window.dbLock = function(action){
  var run=function(){
    if(!window.KnowledgeNotes){ __nnTell('데이터 모듈을 불러오지 못했습니다.', true); return; }
    if(action==='export') KnowledgeNotes.exportData(); else KnowledgeNotes.importData();
  };
  var label = (action==='export' ? '내보내기' : '가져오기');
  var stored = localStorage.getItem('nn_db_pin');
  if(!stored){ run(); return; }
  window.__nnAskSecret({ title:'데이터 '+label, sub:'보호 PIN을 입력하세요.', label:'PIN', ok:label }, function(pin){
    if(pin !== stored){ __nnTell('PIN이 올바르지 않습니다', true); return; }
    run();
  });
};
/* PIN 바꾸기 — 설정 창(데이터)에서 부른다. 지금 PIN 을 맞혀야 바꿀 수 있다. */
window.dbChangePin = function(){
  var stored = localStorage.getItem('nn_db_pin');
  var setNew = function(){
    window.__nnAskSecret({ title:'새 PIN 정하기', label:'새 PIN', ok:'바꾸기' }, function(np){
      try{ localStorage.setItem('nn_db_pin', np); }catch(e){}
      __nnTell('🔒 PIN을 바꿨습니다');
    });
  };
  if(!stored){ setNew(); return; }
  window.__nnAskSecret({ title:'PIN 바꾸기', sub:'먼저 지금 PIN을 입력하세요.', label:'지금 PIN', ok:'다음' }, function(pin){
    if(pin !== stored){ __nnTell('PIN이 올바르지 않습니다', true); return; }
    setTimeout(setNew, 260);
  });
};

/* PIN 없애기 — 지금 PIN 을 맞혀야 한다. 기기마다 두는 값이라(동기화 밖) 지우기만 하면 된다 */
window.dbDropPin = function(done){
  var stored = localStorage.getItem('nn_db_pin');
  if(!stored){ if(done) done(); return; }
  window.__nnAskSecret({ title:'보호 PIN 없애기', sub:'앞으로 묻지 않고 바로 백업을 받아요. 대신 파일에는 연결 키를 넣지 않아요.', label:'지금 PIN', ok:'없애기' }, function(pin){
    if(pin !== stored){ __nnTell('PIN이 올바르지 않습니다', true); return; }
    try{ localStorage.removeItem('nn_db_pin'); }catch(e){}
    __nnTell('✓ 보호 PIN을 없앴습니다');
    if(done) done();
  });
};

/* ══ LETTER FLY-IN ANIMATION ══ */
var letterColors=['#f0ede6','#f0ede6','#eeead8','#ecddc0','#e8cf9e','#e0c082','#d8b468','#cfac58','#c9a96e'];
var origins=[
  [-0.80,-0.50,-24, 3.0,   0, 38,-46,-620],
  [-0.40,-0.85, 20, 2.7,  76,-44, 30,-560],
  [ 0.10,-1.00,-14, 3.2, 152, 30, 50,-680],
  [ 0.85,-0.60, 28, 2.8, 240,-36,-40,-600],
  [ 1.05,-0.10,-20, 3.0, 312, 42, 44,-640],
  [ 0.92, 0.55, 16, 2.7, 392,-30,-48,-560],
  [ 0.30, 1.00,-28, 3.1, 468, 46, 34,-660],
  [-0.70, 0.82, 22, 2.6, 536,-40, 38,-540],
  [-1.00, 0.18,-14, 2.9, 604, 34,-50,-620]
];
var seq=[{id:'l-books',delay:0,n:'01',dir:'right'},{id:'l-econ',delay:700,n:'02',dir:'left'},{id:'l-media',delay:1250,n:'03',dir:'right'},{id:'l-portfolio',delay:1800,n:'04',dir:'left'},{id:'l-macro',delay:2350,n:'05',dir:'right'}];
var animDone = false;

function $id(id){ return document.getElementById(id); }
function cls(id,c){ var e=$id(id); if(e) e.classList.add(c); }
function introSkipRequested(){
  try{
    if(sessionStorage.getItem('nn_skip_intro')==='1'){ sessionStorage.removeItem('nn_skip_intro'); return true; }
  }catch(e){}
  return false;
}
/* 자동 로그인 새로고침 등: 애니메이션 없이 최종 상태로 즉시 안착 */
function finishIntroInstant(){
  animDone=true;
  ['stack','econSwoosh','introBlack','layerCount'].forEach(function(id){
    var e=$id(id); if(e) e.style.display='none';
  });
  var finalEl=$id('final'); if(finalEl) finalEl.style.display='flex';
  for(var j=0;j<9;j++){
    var nl=$id('nl'+j); if(!nl) continue;
    nl.style.transition='none';
    nl.style.transform='translate3d(0,0,0) rotateX(0deg) rotateY(0deg) rotateZ(0deg) scale(1)';
    nl.style.opacity='1';
    nl.style.filter='';
    nl.classList.add('swept'); nl.classList.add('glowing');
  }
  ['fnSub','volBadge','nnDeco','fnCtas','homeTickers','scrollHint'].forEach(function(id){ cls(id,'show'); });
  var lw=document.querySelector('.logo-wrap'); if(lw) lw.classList.add('intro-shown');
  if(window.__bqIntro){ window.__bqIntro(); } else { window.__bqIntroPending=true; }
  /* 다음 프레임에 transition 복구 (이후 상호작용 애니메이션은 정상 동작) */
  requestAnimationFrame(function(){
    setTimeout(function(){
      for(var j2=0;j2<9;j2++){ var n2=$id('nl'+j2); if(n2) n2.style.transition=''; }
      try{ document.documentElement.classList.remove('nn-nointro'); }catch(e){}
    }, 60);
  });
}
function runAnim(){
  if(animDone){
    var lwSkip=document.querySelector('.logo-wrap'); if(lwSkip) lwSkip.classList.add('intro-shown');
    return;
  }
  if(introSkipRequested()){ finishIntroInstant(); return; }
  var iW=window.innerWidth, iH=window.innerHeight;
  for(var j=0;j<9;j++){
    var nl=$id('nl'+j); if(!nl) continue;
    nl.style.transition='none'; nl.style.opacity='0';
    var ox=origins[j][0]*iW, oy=origins[j][1]*iH;
    var o=origins[j];
    nl.style.transform='translate3d('+ox+'px,'+oy+'px,'+o[7]+'px) rotateX('+o[5]+'deg) rotateY('+o[6]+'deg) rotateZ('+o[2]+'deg) scale('+o[3]+')';
    nl.style.filter='blur(8px) drop-shadow(0 0 28px rgba(232,238,246,.42))';
  }

  var stackEl=$id('stack'); if(stackEl) stackEl.style.display='none';
  var swoosh=$id('econSwoosh'); if(swoosh) swoosh.style.display='none';
  var black=$id('introBlack'); if(black) black.style.display='none';
  var lc=$id('layerCount'); if(lc) lc.style.display='none';

  var finalEl=$id('final');
  if(finalEl) finalEl.style.display='flex';
 




  for(var k=0;k<9;k++){
    (function(idx){
      setTimeout(function(){
        var nl=$id('nl'+idx); if(!nl) return;
        nl.style.transition='transform 1.15s cubic-bezier(.19,1,.22,1),opacity .5s ease,filter .7s ease';
        nl.style.transform='translate3d(0,0,0) rotateX(0deg) rotateY(0deg) rotateZ(0deg) scale(1)';
        nl.style.opacity='1';
        nl.style.filter='blur(0) drop-shadow(0 0 28px rgba(232,238,246,.42))';
        setTimeout(function(){ nl.classList.add('swept'); }, 620);
        setTimeout(function(){
          nl.style.filter='';
          nl.classList.add('glowing');
        }, 1150);
      },120+origins[idx][4]);
    })(k);
  }

  // ── ✨ [완벽하게 교정된 초고속 스피드업 점등 타이머 엔진] ──
  setTimeout(function(){

    // 💡 1) 핵심 UI 요소들(로고, 탭, 시계선, 부제목)이 글자 정착과 동시에 150ms 만에 팟! 하고 동시 점등됩니다.
    setTimeout(function(){ 
      cls('fnSub','show');      
      cls('volBadge','show');    
      cls('nnDeco','show');     
      if(window.__bqIntro){ window.__bqIntro(); } else { window.__bqIntroPending = true; } /* 모듈 로드 전이면 예약 */
      cls('fnCtas','show');     
      var lw = document.querySelector('.logo-wrap'); if(lw) lw.classList.add('intro-shown'); 
    }, 150);

    // 💡 2) 하단 마퀴 2줄은 시선이 자연스럽게 흐르도록 700ms 뒤에 신속하게 연동되어 올라옵니다.
    setTimeout(function(){ cls('homeTickers','show'); }, 700); 

    // 💡 3) 스크롤 유도 문구(SCROLL)도 950ms 뒤에 부드럽게 안착하며 인트로 상황 전체를 깔끔하게 종료합니다.
    setTimeout(function(){ cls('scrollHint','show'); }, 950); 

    animDone=true;
  }, 420); // 바깥쪽 대기 시간도 420ms로 줄여 쾌적한 반응 속도를 확보합니다.
}
/* ══ MACRO DATA ══ */
var macroLoaded=false;
var krwRate=1390;            
/* 처음 그릴 때부터 마지막으로 받은 환율(환율 한 곳 · nn_fx_cache_v1)을 쓴다 — 없으면 1390 (2026-12-20) */
try{ (function(){ var o=JSON.parse(localStorage.getItem('nn_fx_cache_v1')||'null'), v=o&&o.pairs&&o.pairs.usdkrw&&o.pairs.usdkrw.p; if(v>500&&v<3000) krwRate=v; })(); }catch(e){}
var finnhubKey=(function(){ try{return localStorage.getItem('nn_finnhub')||'';}catch(e){return '';} })();

function fmt(v,d){ return v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d}); }
function fmtKrw(usd){
  var won=usd*krwRate;
  if(won>=100000000) return '₩'+fmt(won/100000000,2)+'억';
  if(won>=10000)     return '₩'+fmt(won/10000,1)+'만';
  return '₩'+fmt(won,0);
}
function chgHtml(c){
  if(c===null||c===undefined||isNaN(c)) return '<div class="t-chg t-neu"><span class="t-chg-badge">—</span></div>';
  var cls=c>0?'t-up':c<0?'t-dn':'t-neu';
  var arrow=c>0?'▲':c<0?'▼':'';
  return '<div class="t-chg '+cls+'"><span class="t-chg-badge">'+(arrow?arrow+' ':'')+(c>0?'+':'')+c.toFixed(2)+'%</span></div>';
}
/* 가짜 난수 제거: 변동을 만들지 않고 0 반환 (실데이터 없을 땐 종가 고정) */
function rndChg(base,spread){ return 0; }

/* ══════════ 2026-12-24 (§0-BX) — '언제 값인가'와 '왜 못 받았나'를 솔직하게 ══════════
   장이 닫혀 있는데도 모든 줄에 '실시간'이 붙어 있었고, 중계 서버가 막히면 오래전에 손으로 적어 둔 숫자(S&P 660 · 금 4,320 …)가
   진짜 시세처럼 보였다. 이제
     · Worker v23 이 값마다 주는 시각(t) · 정규장(ss) · 한국 장중 여부(op)로 '장중' 또는 '12/23 종가'라고 적는다.
       옛 Worker 라 시각을 모르면 아무 말도 붙이지 않는다('실시간'이라고 하지 않는다).
     · 새로 못 받으면 마지막으로 받은 값과 그 시각, 까닭 한 줄을 보여 준다. 받아 둔 값도 없으면 '—'. 숫자를 지어내지 않는다.
   받아 둔 값은 nn_mk_cache_v1 — 시세 임시 값이라 이 기기에만(__nnLocalOnlyKeys). */
/* o = Worker 가 준 한 종목. always = 24시간 거래(코인). → {k:'open'|'close'|'', txt, day} */
function mkWhen(o, always){
  if(always) return {k:'open', txt:'실시간', day:''};
  if(!o || !(o.t>0)) return {k:'', txt:'', day:''};
  var now=Date.now()/1000, open=false;
  if(o.op!=null){
    /* 한국 — 네이버가 알려 준 장중 여부. 남겨 둔 값을 저녁에 다시 볼 때 '장중'이라고 하지 않게 오늘 9:00~15:45 인지도 본다 */
    var k=new Date(now*1000+32400000), hm=k.getUTCHours()*60+k.getUTCMinutes();
    open=!!o.op && hm>=540 && hm<945 && Math.floor((o.t+32400)/86400)===Math.floor((now+32400)/86400);
  }
  /* 휴장일에도 정규장 시각은 오므로 '값의 시각이 오늘 장 안 + 45분 안'까지 본다(지수 · 선물은 10~20분 늦게 온다) */
  else if(o.ss) open=now>=o.ss[0] && now<o.ss[1] && o.t>=o.ss[0] && now-o.t<2700;
  else open=now-o.t<1200;
  var d=new Date((o.t+(o.gz==null?-18000:o.gz))*1000), day=(d.getUTCMonth()+1)+'/'+d.getUTCDate();
  return open ? {k:'open', txt:'장중', day:day} : {k:'close', txt:day+' 종가', day:day};
}
/* 여러 값의 상태를 카드 꼬리표 하나로 */
function mkTag(list){
  /* 코인(늘 열림)은 다른 것이 하나도 없을 때만 — 주식이 다 닫혔는데 코인 하나 때문에 '장중'이 되지 않게 */
  var st=list.filter(function(w){ return w.txt!=='실시간'; }); if(st.length) list=st;
  var op=0, cl=0, days={}, one='';
  list.forEach(function(w){ if(w.k==='open') op++; else if(w.k==='close'){ cl++; days[w.day]=1; one=w.day; } });
  if(op && cl) return {t:'장중 · 일부 종가', c:'live-tag'};
  if(op) return {t:list.some(function(w){ return w.txt==='실시간'; })?'실시간':'장중', c:'live-tag'};
  if(cl) return {t:Object.keys(days).length===1 ? one+' 종가' : '종가', c:'end-tag'};
  return {t:'최근 시세', c:'end-tag'};
}
var MK_KEY='nn_mk_cache_v1';
function mkLoad(k){ try{ var o=JSON.parse(localStorage.getItem(MK_KEY)||'{}'); return (o && o[k] && o[k].at) ? o[k] : null; }catch(e){ return null; } }
function mkSave(k, d){ try{ var o={}; try{ o=JSON.parse(localStorage.getItem(MK_KEY)||'{}')||{}; }catch(e){} o[k]={at:Date.now(), d:d}; localStorage.setItem(MK_KEY, JSON.stringify(o)); }catch(e){} }
function mkClock(ms){
  var d=new Date(ms), n=new Date(), p=function(x){ return (x<10?'0':'')+x; };
  return (d.toDateString()===n.toDateString()?'':(d.getMonth()+1)+'/'+d.getDate()+' ')+p(d.getHours())+':'+p(d.getMinutes());
}
/* Worker 에 한 번 묻기 → {d} 또는 {why}. why 는 화면에 그대로 적을 한 줄 */
var MK_WHY={
  none:'중계 서버 주소가 없어 시세를 받지 못합니다 · 위 연결 칸에 주소를 넣으면 채워집니다',
  off:'인터넷에 연결되어 있지 않습니다',
  net:'중계 서버가 답하지 않습니다 · 주소가 다르거나 하루 무료 한도를 넘었을 수 있습니다(한도는 오전 9시에 풀립니다)',
  slow:'중계 서버의 답이 늦습니다 · 잠시 뒤 다시 받습니다',
  deny:'중계 서버가 이 주소의 사이트를 받아 주지 않습니다',
  empty:'시세를 주는 곳(야후 · 네이버)이 지금 답하지 않습니다 · 잠시 뒤 다시 받습니다'
};
function mkGet(path, ms){
  var W=(typeof workerUrl==='function')?workerUrl():'';
  if(!W) return Promise.resolve({why:MK_WHY.none, code:'none'});
  return polGet(W+path, ms||15000).then(function(t){
    try{ return {d:JSON.parse(t)}; }catch(e){ return {why:MK_WHY.net, code:'net'}; }
  }, function(e){
    var c=(navigator.onLine===false)?'off':(e && e.name==='TimeoutError')?'slow':(e && e.status===403)?'deny':(e && e.status>=500)?'empty':'net';
    return {why:MK_WHY[c], code:c};
  });
}
function mkNote(why, at){ return '<div class="mk-note">'+why+(at?'<br>아래는 '+mkClock(at)+'에 받은 값입니다':'')+'</div>'; }
window.__nnMk={ when:mkWhen, tag:mkTag, clock:mkClock, get:mkGet, why:MK_WHY, note:mkNote, load:mkLoad, save:mkSave };
(function(){
  var st=document.createElement('style'); st.id='nnMkCss';
  st.textContent='.end-tag{font-size:8.5px;color:rgba(255,255,255,.66);letter-spacing:.04em;padding:.15rem .5rem;border:.5px solid rgba(255,255,255,.24);border-radius:4px;flex-shrink:0;background:rgba(255,255,255,.04)}'
    +'.mk-note{grid-column:1/-1;margin:2px 0 8px;padding:8px 12px;border-radius:10px;border:1px solid rgba(232,196,126,.32);background:rgba(232,196,126,.07);font-family:Pretendard,sans-serif;font-size:12px;line-height:1.6;color:rgba(240,237,230,.84);text-align:left;letter-spacing:0}'
    +'.ddi-kst{margin-left:7px;font-size:11px;font-weight:400;opacity:.62;white-space:nowrap}'
    +'.dd-tbl-note{margin-top:9px;padding:8px 11px;border-radius:9px;border:1px dashed rgba(190,150,80,.5);font-size:11.5px;line-height:1.6}'
    +'.wl-when{font-family:Pretendard,sans-serif;font-size:10.5px;font-weight:500;color:rgba(255,255,255,.5);margin-left:auto;white-space:nowrap}'
    +'.wl-card:hover .wl-when{visibility:hidden}@media(hover:none),(pointer:coarse){.wl-when,.wl-card:hover .wl-when{visibility:visible;margin-right:24px}}';   /* ✕ 단추 자리 */
  (document.head||document.documentElement).appendChild(st);
})();

function tRow(label,sub,usdVal,chg,opts){
  opts=opts||{};
  var valStr, krwStr='';
  if(opts.raw){
    valStr=opts.raw;                         
  }else{
    valStr='$'+fmt(usdVal, opts.dec!==undefined?opts.dec:2);
    if(opts.krw!==false) krwStr='<div class="t-krw">'+fmtKrw(usdVal)+'</div>';
  }
  return '<div class="ticker-row"><div class="t-left"><div>'+
    '<div class="t-label">'+label+'</div>'+
    (sub?'<div class="t-sub">'+sub+'</div>':'')+
    '</div></div><div class="t-right"><div class="t-val">'+valStr+'</div>'+
    krwStr+(opts.chgHtml?opts.chgHtml:chgHtml(chg))+'</div></div>';
}

function rankChgHtml(rk,pr){
  if(pr===undefined||pr===null||pr===rk) return '<span class="rk-flat">—</span>';
  var diff=pr-rk;                       
  if(diff>0) return '<span class="rk-up">▲'+diff+'</span>';
  return '<span class="rk-dn">▼'+(-diff)+'</span>';
}

/* 시가총액(달러) → '₩6,646조' */
function capKrw(usd){ var v=usd*krwRate/1e12; return '₩'+fmt(v, v>=100?0:1)+'조'; }

/* 💡 문법 오류가 일어났던 작은따옴표 영역을 깔끔하게 세척 완료 */
function stockRow(m,usdVal,chg){
  /* 기업 로고: 도메인 기반 무료 로고 서비스. 실패 시 티커 이니셜 배지로 폴백 */
  var logo = m.dom
    ? '<img class="stk-logo" src="https://www.google.com/s2/favicons?domain='+m.dom+'&sz=64" alt="" loading="lazy" '
      + 'onerror="this.style.display=\'none\';this.nextSibling.style.display=\'flex\';">'
      + '<span class="stk-logo-fb" style="display:none">'+m.s.charAt(0)+'</span>'
    : '<span class="stk-logo-fb" style="display:flex">'+m.s.charAt(0)+'</span>';
  return '<div class="ticker-row stock-row"><div class="t-left">'+
    '<span class="rk-badge">'+m.rk+'</span>'+
    '<span class="stk-logo-wrap">'+logo+'</span>'+
    '<div class="stk-info"><div class="stk-head"><span class="stk-ticker">'+m.s+'</span>'+
    '<span class="stk-name">'+m.n+'</span>'+
    (m.ctry?'<span class="stk-ctry">'+m.ctry+'</span>':'')+'</div>'+
    '<div class="t-sub">시총 '+(m.mc>0?capKrw(m.mc):m.rk+'위')+' '+rankChgHtml(m.rk,m.pr)+'</div></div>'+
    '</div><div class="t-right"><div class="t-val">'+(m.lp||'$'+fmt(usdVal,2))+'</div>'+
    '<div class="t-krw">'+(m.ctry==='KR'?'&nbsp;':fmtKrw(usdVal))+'</div>'+chgHtml(chg)+'</div></div>';
}

// 변동률 → 히트맵 색상 (상승=초록, 하락=빨강, 보합=회색)
function heatColor(chg){
  if(chg===null||chg===undefined||isNaN(chg)) return 'rgba(120,120,130,.35)';
  var v=Math.max(-3,Math.min(3,chg))/3; // -1~1로 정규화 (±3% 기준 최대 농도)
  if(v>0.02){ // 상승
    var a=0.2+Math.abs(v)*0.65;
    return 'rgba(38,166,91,'+a.toFixed(2)+')';
  } else if(v<-0.02){ // 하락
    var a2=0.2+Math.abs(v)*0.65;
    return 'rgba(224,72,72,'+a2.toFixed(2)+')';
  }
  return 'rgba(120,120,130,.4)'; // 보합
}

// 시총 히트맵 — squarified treemap (직사각형을 빈틈없이 채움)
function renderHeatmap(){
  var el=document.getElementById('stockHeatmap'); if(!el) return;
  var W=el.clientWidth || 600;
  var H=360; // 히트맵 높이
  el.style.height=H+'px';

  // 시총 큰 순서로 정렬된 데이터
  var items=MEGACAPS.map(function(m){
    return { m:m, value:(m.mc||100) };
  }).sort(function(a,b){ return b.value-a.value; });

  var total=items.reduce(function(s,it){ return s+it.value; },0);
  // 면적 정규화
  items.forEach(function(it){ it.area = it.value/total * (W*H); });

  // ── squarified treemap 알고리즘 ──
  var rects=[];
  var x=0,y=0,w=W,h=H;
  var idx=0;

  function worst(row, length){
    var areaSum=row.reduce(function(s,r){return s+r.area;},0);
    var maxA=Math.max.apply(null,row.map(function(r){return r.area;}));
    var minA=Math.min.apply(null,row.map(function(r){return r.area;}));
    var s2=length*length, sum2=areaSum*areaSum;
    return Math.max((s2*maxA)/sum2, sum2/(s2*minA));
  }

  function layoutRow(row, length, horizontal){
    var areaSum=row.reduce(function(s,r){return s+r.area;},0);
    var thickness = areaSum/length;
    var pos = horizontal ? y : x;
    for(var i=0;i<row.length;i++){
      var cellLen = row[i].area/thickness;
      if(horizontal){
        rects.push({m:row[i].m, x:x, y:pos, w:thickness, h:cellLen});
        pos += cellLen;
      } else {
        rects.push({m:row[i].m, x:pos, y:y, w:cellLen, h:thickness});
        pos += cellLen;
      }
    }
    if(horizontal){ x += thickness; w -= thickness; }
    else { y += thickness; h -= thickness; }
  }

  var remaining = items.slice();
  while(remaining.length>0){
    var shortest = Math.min(w,h);
    var horizontal = (w < h); // 짧은 변 기준으로 행 쌓기
    var row=[];
    row.push(remaining[0]);
    // 행에 추가할수록 worst ratio가 나빠지기 직전까지 채움
    while(remaining.length > row.length){
      var withNext = row.concat([remaining[row.length]]);
      if(worst(row, shortest) >= worst(withNext, shortest)){
        row=withNext;
      } else break;
    }
    layoutRow(row, shortest, horizontal);
    remaining = remaining.slice(row.length);
  }

  // 렌더
  var html='';
  rects.forEach(function(rc){
    var m=rc.m;
    var chg=(typeof m.lastChg==='number')?m.lastChg:null;
    var col=heatColor(chg);
    var chgTxt=(chg===null)?'–':((chg>0?'+':'')+chg.toFixed(2)+'%');
    var big = (rc.w>70 && rc.h>45);
    var mid = (rc.w>48 && rc.h>30);
    var fs = big ? 15 : (mid ? 12 : 9);
    html+='<div class="hm-tile" style="left:'+rc.x+'px;top:'+rc.y+'px;width:'+(rc.w-2)+'px;height:'+(rc.h-2)+'px;background:'+col+'" title="'+m.n+' ('+m.s+') 시총 '+m.rk+'위 '+chgTxt+'">'+
      (mid ? '<span class="hm-sym" style="font-size:'+fs+'px">'+m.s+'</span>' : '')+
      (big ? '<span class="hm-chg">'+chgTxt+'</span>' : '')+
      '</div>';
  });
  el.innerHTML=html;
}

/* ══ TradingView 위젯 (iframe 직접 생성 · lazy-load) ══ */
/* 로더 스크립트는 document.currentScript에 의존해서 동적 주입 시 null로 실패함.
   로더가 결국 만드는 iframe을 직접 구성해 그 문제를 우회한다. */
/* 컨테이너가 실제로 보이고 크기를 가졌는지 — 숨은 상태(display:none)에서 만들면
   위젯이 0x0 으로 렌더돼 새로고침 전까지 빈 화면이 된다. */
function tvVisible(el){
  if(!el) return false;
  if(el.offsetParent===null){
    try{ if(getComputedStyle(el).position!=='fixed') return false; }catch(e){ return false; }
  }
  var r=el.getBoundingClientRect();
  return r.width>2 && r.height>2;
}
/* 보일 때까지 기다렸다가 콜백 (탭이 열릴 때 자동 발동) */
function tvWhenVisible(root, fn){
  if(root.__tvWait) return;
  root.__tvWait=true;
  var n=0;
  var iv=setInterval(function(){
    if(tvVisible(root)){ clearInterval(iv); root.__tvWait=false; fn(); }
    else if(++n>1200){ clearInterval(iv); root.__tvWait=false; }   /* 10분이면 포기 */
  }, 500);
}
function tvBuildIframe(rootSel, widgetName, settings){
  var root=document.querySelector(rootSel);
  if(!root || root.__tvLoaded) return;
  var mount=root.querySelector('.tradingview-widget-container__widget');
  if(!mount) return;
  /* 숨겨진 동안에는 만들지 않는다 — 보이는 순간 자동으로 다시 시도 */
  if(!tvVisible(root)){
    tvWhenVisible(root, function(){ tvBuildIframe(rootSel, widgetName, settings); });
    return;
  }
  root.__tvLoaded=true;
  var src='https://www.tradingview-widget.com/embed-widget/'+widgetName+'/?locale=kr#'
          + encodeURIComponent(JSON.stringify(settings));
  function build(){
    var f=document.createElement('iframe');
    f.src=src;
    f.title=widgetName+' TradingView widget';
    f.setAttribute('frameborder','0');
    f.setAttribute('scrolling','no');
    f.setAttribute('allowtransparency','true');
    f.addEventListener('load',function(){ f.__ok=true; });
    mount.appendChild(f);
    /* 감시: 로드 실패하거나 0 크기로 붙은 경우 1회 재시도 */
    setTimeout(function(){
      var r=f.getBoundingClientRect();
      var broken = !f.__ok || r.height<8;
      if(broken && !root.__tvRetried){
        root.__tvRetried=true;
        try{ mount.removeChild(f); }catch(e){}
        if(tvVisible(root)) build();
        else { root.__tvLoaded=false; tvWhenVisible(root, function(){ tvBuildIframe(rootSel, widgetName, settings); }); }
      }
    }, 8000);
  }
  build();
}

/* ① 시총 히트맵 */
function initTVHeatmap(){
  tvBuildIframe('#tvHeatmapWidget','stock-heatmap',{
    dataSource:'NASDAQ100',       // 기본: 나스닥 100 (상단바에서 전환 가능)
    exchanges:[],
    grouping:'sector',
    blockSize:'market_cap_basic', // 네모 크기 = 시총
    blockColor:'change',          // 색 = 당일 등락률
    hasTopBar:true, isDataSetEnabled:true, isZoomEnabled:true,
    hasSymbolTooltip:true, isMonoSize:false,
    colorTheme:'dark', width:'100%', height:'100%'
  });
}



/* ③ 멀티에셋 마켓 오버뷰 */
function initTVMarketOverview(){
  tvBuildIframe('#tvMarketOverview','market-overview',{
    colorTheme:'dark', dateRange:'12M', showChart:true,
    isTransparent:true, showSymbolLogo:true, showFloatingTooltip:true,
    width:'100%', height:'100%',
    plotLineColorGrowing:'rgba(255,110,64,1)', plotLineColorFalling:'rgba(120,123,134,1)',
    gridLineColor:'rgba(120,123,134,0.18)', scaleFontColor:'rgba(219,219,219,1)',
    belowLineFillColorGrowing:'rgba(255,110,64,0.12)', belowLineFillColorFalling:'rgba(120,123,134,0.10)',
    belowLineFillColorGrowingBottom:'rgba(255,110,64,0)', belowLineFillColorFallingBottom:'rgba(120,123,134,0)',
    symbolActiveColor:'rgba(255,110,64,0.12)',
    tabs:[
      {title:'지수', symbols:[
        {s:'FOREXCOM:SPXUSD', d:'S&P 500'},
        {s:'FOREXCOM:NSXUSD', d:'나스닥100'},
        {s:'FOREXCOM:DJI',    d:'다우존스'},
        {s:'INDEX:NKY',       d:'닛케이225'},
        {s:'KRX:KOSPI',       d:'코스피'}
      ]},
      {title:'외환·금리', symbols:[
        {s:'TVC:DXY',       d:'달러인덱스'},
        {s:'FX_IDC:USDKRW', d:'USD/KRW'},
        {s:'FX:EURUSD',     d:'EUR/USD'},
        {s:'FX:USDJPY',     d:'USD/JPY'},
        {s:'TVC:US10Y',     d:'미국 10Y'}
      ]},
      {title:'원자재', symbols:[
        {s:'TVC:GOLD',   d:'금'},
        {s:'TVC:SILVER', d:'은'},
        {s:'TVC:USOIL',  d:'WTI 원유'},
        {s:'TVC:UKOIL',  d:'브렌트유'}
      ]},
      {title:'암호화폐', symbols:[
        {s:'BITSTAMP:BTCUSD',  d:'비트코인'},
        {s:'BITSTAMP:ETHUSD',  d:'이더리움'},
        {s:'COINBASE:SOLUSD',  d:'솔라나'}
      ]}
    ]
  });
}

/* ④ 경제 캘린더 */
function initTVEconCalendar(){
  tvBuildIframe('#tvEconCalendar','events',{
    colorTheme:'dark', isTransparent:true,
    width:'100%', height:'100%',
    importanceFilter:'0,1',                  // 중요도 중·상
    countryFilter:'us,eu,jp,kr,cn,gb'
  });
}

/* ⑤ 마켓 뉴스 (Top Stories) */
function initTVTopStories(){
  tvBuildIframe('#tvTopStories','timeline',{
    feedMode:'all_symbols',
    isTransparent:true, displayMode:'regular',
    colorTheme:'dark', width:'100%', height:'100%'
  });
}

/* ⑥ 경제 지도 (웹컴포넌트 · ES 모듈 1회 주입) */
var __tvEconMapLoaded=false;
function initTVEconMap(){
  if(__tvEconMapLoaded) return;
  if(!document.querySelector('tv-economic-map')) return;
  __tvEconMapLoaded=true;
  var s=document.createElement('script');
  s.type='module';
  s.src='https://widgets.tradingview-widget.com/w/en/tv-economic-map.js';
  document.head.appendChild(s);
}

/* 마켓 서머리 (웹컴포넌트 · ES 모듈 1회 주입) */
var __tvMktSumLoaded=false;
function initTVMarketSummary(){
  if(__tvMktSumLoaded) return;
  if(!document.querySelector('tv-market-summary')) return;
  __tvMktSumLoaded=true;
  var s=document.createElement('script');
  s.type='module';
  s.src='https://widgets.tradingview-widget.com/w/en/tv-market-summary.js';
  document.head.appendChild(s);
}

/* 스크롤되어 화면에 들어올 때 해당 위젯만 로드 (동시 로드 방지 → 안정성·성능 ↑) */
function initTVScreener(){
  tvBuildIframe('#tvScreener','screener',{
    width:'100%', height:'100%',
    defaultColumn:'overview',
    defaultScreen:'general',
    market:'america',
    showToolbar:true,
    colorTheme:'dark',
    locale:'kr',
    isTransparent:true
  });
}
function tvLazy(rootSel, initFn, opts){
  opts=opts||{};
  var el=document.querySelector(rootSel);
  if(!el) return;
  if(!('IntersectionObserver' in window)){ initFn(); return; }
  var done=false;
  function fire(){ if(done) return; done=true; try{ io.disconnect(); }catch(e){} initFn(); }
  var io=new IntersectionObserver(function(entries){
    for(var i=0;i<entries.length;i++){ if(entries[i].isIntersecting){ fire(); break; } }
  }, { root:null, rootMargin:'400px 0px', threshold:0.01 });
  io.observe(el);
  /* 안전장치: 옵저버가 발동 안 해도 일정 시간 후 로드.
     단 화면에 보일 때만 — 숨은 상태로 만들면 위젯이 깨진다. */
  if(opts.eager) setTimeout(function(){ if(tvVisible(el)) fire(); }, opts.delay||600);
}

/* 이미 만들어졌지만 0 크기로 깨진 위젯을 찾아 다시 만든다
   (탭을 떠났다 돌아올 때 TradingView iframe 이 접히는 경우 대비) */
var TV_REBUILD={
  '#tvHeatmapWidget':  function(){ initTVHeatmap(); },
  '#tvMarketOverview': function(){ initTVMarketOverview(); },
  '#tvEconCalendar':   function(){ initTVEconCalendar(); },
  '#tvTopStories':     function(){ initTVTopStories(); }
};
function tvRepairMacro(){
  Object.keys(TV_REBUILD).forEach(function(sel){
    var root=document.querySelector(sel);
    if(!root || !root.__tvLoaded) return;
    if(!tvVisible(root)) return;
    var f=root.querySelector('iframe');
    var h=f? f.getBoundingClientRect().height : 0;
    if(f && h>=8) return;                 /* 정상 */
    var m=root.querySelector('.tradingview-widget-container__widget');
    if(m) m.innerHTML='';
    root.__tvLoaded=false; root.__tvRetried=false;
    TV_REBUILD[sel]();
  });
}

/* 매크로탭 진입 시 위젯들을 lazy-load 등록 (보이는 것부터 순차 로드) */
function initTVMacroWidgets(){
  setTimeout(tvRepairMacro, 1500);
  if(typeof tvLazy==='function'){ tvLazy('#homeTicker1', initHomeTicker1); tvLazy('#homeTicker2', initHomeTicker2); }
  tvLazy('#tvHeatmapWidget',  initTVHeatmap);
  tvLazy('#tvMarketOverview', initTVMarketOverview);
  tvLazy('#tvMarketSummary',  initTVMarketSummary);
  tvLazy('#tvEconMap',        initTVEconMap);
  tvLazy('#tvEconCalendar',   initTVEconCalendar);
  tvLazy('#tvTopStories',     initTVTopStories, {eager:true, delay:700});
}
/* 예전에는 페이지 로드 2.2초 뒤 마켓 뉴스를 미리 만들었지만, 그때 매크로 탭은
   display:none 이라 위젯이 0x0 으로 깨진 채 굳어졌다(→ 새로고침해야 정상).
   지금은 tvBuildIframe 이 "보일 때"까지 기다렸다가 만들므로 프리로드가 필요 없다. */

/* ════════ HOLDINGS 탭 (보유 종목 심층 분석) ════════ */
var HOLDINGS=[
  {sym:'NASDAQ:TSLA', tk:'TSLA', nm:'테슬라',     c:'#ff4444'},
  {sym:'NASDAQ:RKLB', tk:'RKLB', nm:'로켓랩',     c:'#ffffff'},
  {sym:'NASDAQ:IREN', tk:'IREN', nm:'아이렌',     c:'#33ffcc'},
  {sym:'NASDAQ:NVDA', tk:'NVDA', nm:'엔비디아',   c:'#9cf500'},
  {sym:'CBOE:DRAM',   tk:'DRAM', nm:'메모리 ETF', c:'#66f0ff'},
  {sym:'NYSE:CRCL',   tk:'CRCL', nm:'서클',       c:'#be9eff'},
  {sym:'NYSE:INFQ',   tk:'INFQ', nm:'인플렉션',   c:'#ff9e80'},
  {sym:'NASDAQ:GOOG', tk:'GOOG', nm:'알파벳',     c:'#73a5ff'}
];
try{ window.HOLDINGS = HOLDINGS; }catch(e){}   /* 다른 모듈(맥락 등)에서 참조 */

/* 재구성 가능한 iframe 빌더 (종목 바뀔 때마다 교체) */
function tvIframeInto(mountId, widgetName, settings){
  var mount=document.getElementById(mountId);
  if(!mount) return;
  mount.innerHTML='';
  var qs='?locale=kr';
  // 일부 위젯(symbol-info, symbol-profile 등)은 심볼을 hash가 아닌 쿼리스트링에서 읽음
  if(settings && settings.symbol){ qs+='&symbol='+encodeURIComponent(settings.symbol); }
  var src='https://www.tradingview-widget.com/embed-widget/'+widgetName+'/'+qs+'#'
          + encodeURIComponent(JSON.stringify(settings));
  var f=document.createElement('iframe');
  f.src=src; f.title=widgetName;
  f.setAttribute('frameborder','0');
  f.setAttribute('scrolling','no');
  f.setAttribute('allowtransparency','true');
  f.style.cssText='width:100%;height:100%;border:0;display:block';
  mount.appendChild(f);
}

var __holdCur=null;
function loadHolding(sym){
  if(sym===__holdCur) return;
  __holdCur=sym;
  var item=null,i;
  for(i=0;i<HOLDINGS.length;i++){ if(HOLDINGS[i].sym===sym){ item=HOLDINGS[i]; break; } }
  var btns=document.querySelectorAll('#holdSide .hold-item');
  for(i=0;i<btns.length;i++){
    if(btns[i].getAttribute('data-sym')===sym) btns[i].classList.add('active');
    else btns[i].classList.remove('active');
  }
  var t=document.getElementById('holdTitle');
  if(t && item) {
    t.textContent=item.tk+' · '+item.nm+'  —  '+sym;
    
    // 💡 동적 네온사인 엔진: 각 종목의 상징색(item.c)을 가져와 글자색과 발광 효과를 입힙니다.
    t.style.color = item.c;
    t.style.fontSize = '14px'; /* 기존 10px에서 1.5배 가까이 확대 */
    t.style.fontWeight = '700';
    t.style.letterSpacing = '0.15em';
    
    /* 입체적인 블랙 그림자 베이스에, 기업 색상에 투명도를 얹은 3단 네온 글로우 주입 */
    t.style.textShadow = '0 1px 3px rgba(0,0,0,0.9), 0 0 10px ' + item.c + 'cc, 0 0 22px ' + item.c + '80, 0 0 35px ' + item.c + '4d';
    t.style.transition = 'all 0.4s ease'; /* 종목 바꿀 때 색상이 부드럽게 스르륵 변하게 함 */
  }
  if(window.__hwKrwUpdate) window.__hwKrwUpdate(sym);
  setTimeout(function(){ if(window.__rsFmpMount) window.__rsFmpMount('hwFmp', String(sym).split(':').pop()); }, 80);
  tvIframeInto('hw-info','symbol-info',{
    symbol:sym, colorTheme:'dark', isTransparent:true, width:'100%'
  });
  tvIframeInto('hw-chart','advanced-chart',{
    symbol:sym, interval:'D', timezone:'Asia/Seoul', theme:'dark', style:'1',
    locale:'kr', autosize:true, allow_symbol_change:false, calendar:false,
    hide_volume:false, support_host:'https://www.tradingview.com'
  });
  tvIframeInto('hw-tech','technical-analysis',{
    symbol:sym, interval:'1D', showIntervalTabs:true, displayMode:'multiple',
    colorTheme:'dark', isTransparent:true, width:'100%', height:'100%'
  });
  tvIframeInto('hw-profile','symbol-profile',{
    symbol:sym, colorTheme:'dark', isTransparent:true, width:'100%', height:'100%'
  });
  tvIframeInto('hw-fin','financials',{
    symbol:sym, colorTheme:'dark', displayMode:'regular', isTransparent:true,
    width:'100%', height:'100%'
  });
  tvIframeInto('hw-news','timeline',{
    feedMode:'symbol', symbol:sym, colorTheme:'dark', isTransparent:true,
    displayMode:'regular', width:'100%', height:'100%'
  });
  /* 종목이 바뀌었다고 알린다 — KNOWLEDGE › 종목(nn-stocks.js)이 그 종목의 공부 노트로 바꾼다 (2026-11-30) */
  try{ window.dispatchEvent(new CustomEvent('nn:holding', { detail:{ sym:sym } })); }catch(e){}
}

var __holdInit=false;
/* ── ✨ 종목 단추 명칭 교정 (INTEL ➔ RESEARCH 변경본) ── */
function holdRenderItem(h, active){
  return '<button class="hold-item'+(active?' active':'')+'" draggable="true" data-sym="'+h.sym+'" style="--bc:'+h.c+'">'+
         '<span class="hold-tk">'+h.tk+'</span><span class="hold-nm">'+h.nm+'</span>'+
         '<span class="intel-trigger" onclick="event.stopPropagation(); window.openIntelDrawer(\''+h.tk+'\')">RESEARCH 📑</span>' +
         '<span class="hold-del" title="삭제" onclick="event.stopPropagation(); window.holdDelete(\''+h.sym+'\')">✕</span>'+
         '<span class="hold-grip" aria-hidden="true">⠿</span></button>';
}/* 저장된 순서 복원 */
function holdLoadOrder(){
  try{
    var raw=localStorage.getItem('nn_hold_order');
    if(!raw) return;
    var order=JSON.parse(raw);
    if(!order || !order.length) return;
    var map={}; HOLDINGS.forEach(function(h){ map[h.sym]=h; });
    var next=[];
    order.forEach(function(s){ if(map[s]){ next.push(map[s]); delete map[s]; } });
    HOLDINGS.forEach(function(h){ if(map[h.sym]) next.push(h); });
    if(next.length===HOLDINGS.length){ HOLDINGS=next; try{ window.HOLDINGS=HOLDINGS; }catch(e2){} }
  }catch(e){}
}
/* 현재 DOM 순서를 저장 + HOLDINGS 배열 동기화 */
function holdSaveOrder(){
  try{
    var side=document.getElementById('holdSide');
    var syms=[].slice.call(side.querySelectorAll('.hold-item')).map(function(b){ return b.getAttribute('data-sym'); });
    var map={}; HOLDINGS.forEach(function(h){ map[h.sym]=h; });
    HOLDINGS=syms.map(function(s){ return map[s]; });
    localStorage.setItem('nn_hold_order', JSON.stringify(syms));
    holdSaveAll();
  }catch(e){}
}
function holdDragAfter(container, y){
  var els=[].slice.call(container.querySelectorAll('.hold-item:not(.dragging)'));
  var closest={offset:-Infinity, element:null};
  els.forEach(function(child){
    var box=child.getBoundingClientRect();
    var offset=y - box.top - box.height/2;
    if(offset<0 && offset>closest.offset){ closest={offset:offset, element:child}; }
  });
  return closest.element;
}

/* ── 종목 추가/삭제 (홈에서 자유롭게 편집, localStorage 영속) ── */
function holdSaveAll(){
  /* window.HOLDINGS 는 다른 모듈(맥락 · FLOW · 검색창)이 읽는다. 목록을 새 배열로 바꿀 때마다 같이 맞춘다
     — 예전에는 처음 배열만 가리키고 있어서, 지우거나 더한 뒤에도 새로고침 전까지 옛 목록을 보여 줬다 */
  try{ window.HOLDINGS = HOLDINGS; }catch(e){}
  try{ localStorage.setItem('nn_hold_v2', JSON.stringify(HOLDINGS)); }catch(e){}
}
function holdLoadAll(){
  try{ var raw=localStorage.getItem('nn_hold_v2'); if(raw){ var arr=JSON.parse(raw); if(Array.isArray(arr)&&arr.length){ HOLDINGS=arr; try{ window.HOLDINGS=HOLDINGS; }catch(e2){} return true; } } }catch(e){}
  return false;
}
/* 다른 창에서 종목 목록이 바뀌면 이 창의 목록도 다시 읽는다 (옛 목록으로 덮어쓰지 않게) */
window.addEventListener('storage', function(e){
  try{ if(e && e.key==='nn_hold_v2' && holdLoadAll()) holdRenderSidebar(); }catch(err){}
});
function holdRenderSidebar(){
  var side=document.getElementById('holdSide'); if(!side) return;
  var html='',i;
  for(i=0;i<HOLDINGS.length;i++){ html+=holdRenderItem(HOLDINGS[i], HOLDINGS[i].sym===__holdCur); }
  html+='<button class="hold-add-btn" type="button" onclick="window.holdOpenAdd()">＋ 종목 추가</button>';
  side.innerHTML=html;
  var btns=side.querySelectorAll('.hold-item');
  for(i=0;i<btns.length;i++){
    (function(b){
      var wasDragged=false;
      b.addEventListener('click', function(){ if(wasDragged){ wasDragged=false; return; } loadHolding(b.getAttribute('data-sym')); });
      b.addEventListener('dragstart', function(){ wasDragged=true; b.classList.add('dragging'); });
      b.addEventListener('dragend', function(){ b.classList.remove('dragging'); holdSaveOrder(); setTimeout(function(){ wasDragged=false; }, 60); });
    })(btns[i]);
  }
  /* 목록을 다시 그렸다고 알린다 — 보유 · 노트 수 표시를 nn-stocks.js 가 얹는다 */
  try{ window.dispatchEvent(new CustomEvent('nn:hold-side')); }catch(e){}
}
window.holdDelete=function(sym){
  if(HOLDINGS.length<=1){ __nnTell('최소 1개 종목은 남겨 두어야 합니다', true); return; }
  var idx=-1; HOLDINGS.forEach(function(h,i){ if(h.sym===sym) idx=i; });
  if(idx<0) return;
  var item=HOLDINGS[idx];
  HOLDINGS=HOLDINGS.filter(function(h){ return h.sym!==sym; });
  holdSaveAll();
  if(__holdCur===sym) __holdCur=null;
  holdRenderSidebar();
  loadHolding(__holdCur || HOLDINGS[0].sym);
  /* 묻는 창 대신 5초 되돌리기 (2026-11 · 개선제안 M-2) */
  var lb=String(item.tk||'')+' · '+String(item.nm||'');
  lb=lb.replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; });
  if(window.__nnToast) window.__nnToast('🗑 종목 "'+lb+'" 삭제됨', {kind:'del', undo:function(){
    if(HOLDINGS.some(function(h){ return h.sym===item.sym; })) return;
    HOLDINGS.splice(Math.min(idx, HOLDINGS.length), 0, item);
    holdSaveAll(); holdRenderSidebar(); loadHolding(item.sym);
    if(window.__nnToast) window.__nnToast('↩ 복원되었습니다');
  }});
};
window.haPick=function(c){
  var ci=document.getElementById('haColor'); if(ci) ci.value=c;
  var sws=document.querySelectorAll('#holdAddModal .ham-sw');
  for(var i=0;i<sws.length;i++){ var dc=sws[i].getAttribute('data-c')||''; if(dc.toLowerCase()===String(c).toLowerCase()) sws[i].classList.add('sel'); else sws[i].classList.remove('sel'); }
};
function holdBuildModal(){
  var m=document.createElement('div'); m.id='holdAddModal'; m.className='hold-add-modal';
  var presets=['#ff4444','#ffffff','#33ffcc','#9cf500','#66f0ff','#be9eff','#ff9e80','#73a5ff','#ffd60a','#ff3d8b'];
  var sw=''; for(var i=0;i<presets.length;i++){ sw+='<span class="ham-sw" data-c="'+presets[i]+'" style="background:'+presets[i]+'" onclick="window.haPick(\''+presets[i]+'\')"></span>'; }
  m.innerHTML=
    '<div class="ham-card">'
    + '<div class="ham-title">＋ 종목 추가</div>'
    + '<div class="ham-field"><label>티커 (예: AAPL)</label><input type="text" id="haTk" placeholder="AAPL" autocomplete="off"></div>'
    + '<div class="ham-field"><label>종목명</label><input type="text" id="haNm" placeholder="애플" autocomplete="off"></div>'
    + '<div class="ham-field"><label>거래소</label><select id="haEx"><option>NASDAQ</option><option>NYSE</option><option>AMEX</option><option>CBOE</option><option>OTC</option><option>BINANCE</option></select></div>'
    + '<div class="ham-field"><label>색상</label><div class="ham-swatches">'+sw+'<input type="color" id="haColor" class="ham-color" value="#b28ad4" oninput="window.haPick(this.value)"></div></div>'
    + '<div class="ham-actions"><button class="ham-btn ham-cancel" type="button" onclick="window.holdCloseAdd()">취소</button><button class="ham-btn ham-add" type="button" onclick="window.holdSubmitAdd()">추가</button></div>'
    + '</div>';
  m.addEventListener('click', function(e){ if(e.target===m) window.holdCloseAdd(); });
  m.addEventListener('keydown', function(e){ if(e.key==='Enter'){ e.preventDefault(); window.holdSubmitAdd(); } else if(e.key==='Escape'){ window.holdCloseAdd(); } });
  return m;
}
window.holdOpenAdd=function(){
  var m=document.getElementById('holdAddModal');
  if(!m){ m=holdBuildModal(); document.body.appendChild(m); }
  m.querySelector('#haTk').value=''; m.querySelector('#haNm').value=''; m.querySelector('#haEx').value='NASDAQ';
  window.haPick('#b28ad4');
  m.classList.add('open');
  setTimeout(function(){ var t=m.querySelector('#haTk'); if(t) t.focus(); },50);
};
window.holdCloseAdd=function(){ var m=document.getElementById('holdAddModal'); if(m) m.classList.remove('open'); };
window.holdSubmitAdd=function(){
  var m=document.getElementById('holdAddModal'); if(!m) return;
  var tk=(m.querySelector('#haTk').value||'').trim().toUpperCase().replace(/\s+/g,'');
  var nm=(m.querySelector('#haNm').value||'').trim();
  var ex=m.querySelector('#haEx').value;
  var c=m.querySelector('#haColor').value || '#b28ad4';
  if(!tk){ __nnTell('티커를 입력하세요', true); return; }
  if(!nm) nm=tk;
  var sym=ex+':'+tk;
  for(var i=0;i<HOLDINGS.length;i++){ if(HOLDINGS[i].sym===sym){ __nnTell('이미 추가된 종목입니다: '+sym, true); return; } }
  HOLDINGS.push({sym:sym, tk:tk, nm:nm, c:c});
  holdSaveAll();
  holdRenderSidebar();
  loadHolding(sym);
  window.holdCloseAdd();
};

function initHoldings(){
  var side=document.getElementById('holdSide');
  if(!side) return;
  if(!__holdInit){
    __holdInit=true;
    if(!holdLoadAll()) holdLoadOrder();
    holdRenderSidebar();
    side.addEventListener('dragover', function(e){
      e.preventDefault();
      var dragging=side.querySelector('.dragging');
      if(!dragging) return;
      var after=holdDragAfter(side, e.clientY);
      if(after==null){ var addb=side.querySelector('.hold-add-btn'); if(addb) side.insertBefore(dragging, addb); else side.appendChild(dragging); }
      else side.insertBefore(dragging, after);
    });
  }
  loadHolding(__holdCur || HOLDINGS[0].sym);
}
/* 바깥(KNOWLEDGE › 종목 · nn-stocks.js)에서 불러 쓴다 — 2026-11-30
   ⚠ 이 파일은 통째로 (function(){ … })() 안이라 위 함수들은 전역이 아니다.
     밖에서 감싸도(window.loadHolding = …) 안쪽 호출은 원래 함수로 가므로, 바뀔 때마다 알림을 쏜다.
       nn:holding   — 고른 종목이 바뀌었다 (detail.sym)
       nn:hold-side — 종목 목록을 다시 그렸다
     window.__holdCur 는 읽기 전용 — 예전엔 없는 값을 읽어 '종목 한 장' 단추가 늘 첫 종목을 열었다 */
try{
  window.initHoldings = initHoldings;
  window.loadHolding = loadHolding;
  window.holdRenderSidebar = holdRenderSidebar;
  window.holdSaveAll = holdSaveAll;
  Object.defineProperty(window, '__holdCur', { configurable:true, get:function(){ return __holdCur; } });
}catch(e){}

/* ══ 세계 시총 TOP 30 — 후보 목록 (2026-12-24 · §0-BX) ══
   예전에는 가격 · 순위 · 시총을 여기 손으로 적어 두고 FMP 키가 있을 때만 가격을 바꿨다 — 키가 없으면 몇 달 전 주가와 순위가 그대로였다
   (엔비디아 $222.82 · 실제 $140.81). 이제 여기에는 '누가 후보인가'만 있고 가격 · 시총 · 순위는 Worker /yq(야후)로 받아 매번 다시 매긴다.
     s 화면에 보일 이름표 · y 야후 기호(다르면) · n 한글 이름 · dom 로고 · ctry 본국 · h 같은 회사의 홍콩 주식(중국 본토와 값이 달라 따로 곱해 더한다)
   30위 밖 회사까지 넉넉히 두어 순위가 바뀌면 저절로 들고 난다. ⚠ 목록에 없는 회사(새로 상장한 큰 회사)는 나타나지 않는다 → 여기 한 줄 더할 것.
   회사마다 본국 주식으로 센다 — SK하이닉스는 미국 주식(SKHY)이 한국 주식보다 훨씬 비싸게 거래돼 어느 쪽으로 세느냐에 따라 순위가 다르다. */
var MEGA_POOL=[
  {s:'AAPL',n:'애플',dom:'apple.com',ctry:'US'},{s:'GOOGL',n:'알파벳',dom:'abc.xyz',ctry:'US'},{s:'MSFT',n:'마이크로소프트',dom:'microsoft.com',ctry:'US'},
  {s:'NVDA',n:'엔비디아',dom:'nvidia.com',ctry:'US'},{s:'AMZN',n:'아마존',dom:'amazon.com',ctry:'US'},{s:'SPCX',n:'스페이스X',dom:'spacex.com',ctry:'US'},
  {s:'ANT',n:'앤트로픽',dom:'anthropic.com',ctry:'US'},{s:'AVGO',n:'브로드컴',dom:'broadcom.com',ctry:'US'},{s:'META',n:'메타',dom:'meta.com',ctry:'US'},
  {s:'TSM',n:'TSMC',dom:'tsmc.com',ctry:'TW'},{s:'2222',y:'2222.SR',n:'사우디 아람코',dom:'aramco.com',ctry:'SA'},{s:'TSLA',n:'테슬라',dom:'tesla.com',ctry:'US'},
  {s:'BRK.B',y:'BRK-B',n:'버크셔',dom:'berkshirehathaway.com',ctry:'US'},{s:'LLY',n:'일라이릴리',dom:'lilly.com',ctry:'US'},{s:'WMT',n:'월마트',dom:'walmart.com',ctry:'US'},
  {s:'005930',y:'005930.KS',n:'삼성전자',dom:'samsung.com',ctry:'KR'},{s:'000660',y:'000660.KS',n:'SK하이닉스',dom:'skhynix.com',ctry:'KR'},
  {s:'MU',n:'마이크론',dom:'micron.com',ctry:'US'},{s:'V',n:'비자',dom:'visa.com',ctry:'US'},{s:'JPM',n:'JP모건',dom:'jpmorganchase.com',ctry:'US'},
  {s:'AMD',n:'AMD',dom:'amd.com',ctry:'US'},{s:'XOM',n:'엑손모빌',dom:'exxonmobil.com',ctry:'US'},{s:'JNJ',n:'존슨앤존슨',dom:'jnj.com',ctry:'US'},
  {s:'MA',n:'마스터카드',dom:'mastercard.com',ctry:'US'},{s:'ASML',n:'ASML',dom:'asml.com',ctry:'NL'},{s:'CSCO',n:'시스코',dom:'cisco.com',ctry:'US'},
  {s:'ABBV',n:'애브비',dom:'abbvie.com',ctry:'US'},{s:'PLTR',n:'팔란티어',dom:'palantir.com',ctry:'US'},{s:'COST',n:'코스트코',dom:'costco.com',ctry:'US'},
  {s:'601398',y:'601398.SS',h:'1398.HK',n:'중국공상은행',dom:'icbc.com.cn',ctry:'CN'},{s:'0700',y:'0700.HK',n:'텐센트',dom:'tencent.com',ctry:'CN'},
  {s:'PANW',n:'팔로알토',dom:'paloaltonetworks.com',ctry:'US'},{s:'CVX',n:'셰브론',dom:'chevron.com',ctry:'US'},{s:'PG',n:'P&G',dom:'pg.com',ctry:'US'},
  {s:'KO',n:'코카콜라',dom:'coca-cola.com',ctry:'US'},{s:'GE',n:'GE에어로스페이스',dom:'geaerospace.com',ctry:'US'},{s:'ORCL',n:'오라클',dom:'oracle.com',ctry:'US'},
  {s:'MRK',n:'머크',dom:'merck.com',ctry:'US'},{s:'HD',n:'홈디포',dom:'homedepot.com',ctry:'US'},{s:'BAC',n:'뱅크오브아메리카',dom:'bankofamerica.com',ctry:'US'},
  {s:'UNH',n:'유나이티드헬스',dom:'unitedhealthgroup.com',ctry:'US'},{s:'INTC',n:'인텔',dom:'intel.com',ctry:'US'},{s:'ANET',n:'아리스타',dom:'arista.com',ctry:'US'},
  {s:'0939',y:'0939.HK',n:'중국건설은행',dom:'ccb.com',ctry:'CN'},{s:'1288',y:'1288.HK',n:'중국농업은행',dom:'abchina.com',ctry:'CN'},
  {s:'601857',y:'601857.SS',h:'0857.HK',n:'페트로차이나',dom:'petrochina.com.cn',ctry:'CN'},{s:'3988',y:'3988.HK',n:'중국은행',dom:'boc.cn',ctry:'CN'},
  {s:'PM',n:'필립모리스',dom:'pmi.com',ctry:'US'},{s:'NVS',n:'노바티스',dom:'novartis.com',ctry:'CH'},{s:'RTX',n:'RTX',dom:'rtx.com',ctry:'US'},
  {s:'AZN',n:'아스트라제네카',dom:'astrazeneca.com',ctry:'GB'},{s:'SHEL',n:'셸',dom:'shell.com',ctry:'GB'},{s:'CAT',n:'캐터필러',dom:'caterpillar.com',ctry:'US'},
  {s:'TXN',n:'텍사스인스트루먼트',dom:'ti.com',ctry:'US'},{s:'HSBC',n:'HSBC',dom:'hsbc.com',ctry:'GB'},{s:'NFLX',n:'넷플릭스',dom:'netflix.com',ctry:'US'},
  {s:'CRWD',n:'크라우드스트라이크',dom:'crowdstrike.com',ctry:'US'},{s:'IBM',n:'IBM',dom:'ibm.com',ctry:'US'},{s:'AMAT',n:'어플라이드머티어리얼즈',dom:'appliedmaterials.com',ctry:'US'},
  {s:'LRCX',n:'램리서치',dom:'lamresearch.com',ctry:'US'},{s:'ARM',n:'ARM',dom:'arm.com',ctry:'GB'},{s:'GEV',n:'GE버노바',dom:'gevernova.com',ctry:'US'}
];
var MEGA_FX={KRW:'KRW=X',HKD:'HKD=X',SAR:'SAR=X',CNY:'CNY=X'};   /* 달러가 아닌 회사의 시총을 달러로 */
/* 지금 순위에 든 30곳 — 받은 뒤에 채워진다. p 달러 주가 · lp 본국 통화 주가 글 · mc 시총(달러) · rk 순위 · pr 어제 순위 */
var MEGACAPS=[];
/* q = /yq 의 data. 순위를 매길 만큼 못 받았으면 null */
function megaRank(q){
  var fx={USD:1}, k, out=[];
  for(k in MEGA_FX){ var f=q[MEGA_FX[k]]; if(f && f.px>0) fx[k]=f.px; }
  function usd(o){ return (o && o.px>0 && fx[o.cur]>0) ? o.px/fx[o.cur] : 0; }
  MEGA_POOL.forEach(function(m){
    var o=q[m.y||m.s], p=usd(o), cap=0;
    if(!p) return;
    var h=m.h?q[m.h]:null, hp=usd(h);
    if(hp && o.sh>0 && h.sh>0) cap=o.sh*p+h.sh*hp;            /* 본토 주식 수 × 본토 값 + 홍콩 주식 수 × 홍콩 값 */
    else if(o.mcap>0) cap=o.mcap/fx[o.cur];
    if(!(cap>0)) return;
    var c=(typeof o.chg==='number' && isFinite(o.chg) && o.chg>-100)?o.chg:null;
    out.push({ s:m.s, n:m.n, dom:m.dom, ctry:m.ctry, p:p, mc:cap, t:o.t||0, lastChg:c, pc:c==null?null:cap/(1+c/100),
               lp:o.cur==='USD'?'':({KRW:'₩',HKD:'HK$',CNY:'¥',SAR:'SR '}[o.cur]||'')+fmt(o.px, o.cur==='KRW'?0:2) });
  });
  if(out.length<MEGA_POOL.length*0.8) return null;            /* 절반만 온 자료로 순위를 매기면 틀린 순위가 된다 */
  if(out.every(function(m){ return m.pc!=null; }))
    out.slice().sort(function(a,b){ return b.pc-a.pc; }).forEach(function(m,i){ m.pr=i+1; });
  out.sort(function(a,b){ return b.mc-a.mc; });
  out.forEach(function(m,i){ m.rk=i+1; });
  return out.slice(0,30);
}

/* 한 번도 못 받았을 때 — 예전에는 손으로 적은 옛 숫자를 시세처럼 보여 줬다. 이제 까닭과 '—' */
function mkBlank(hostId, tagId, rows, why){
  var host=document.getElementById(hostId), tag=document.getElementById(tagId);
  if(host) host.innerHTML=mkNote(why)+rows.map(function(r){ return tRow(r[0], r[1], 0, null, {raw:'—'}); }).join('');
  if(tag){ tag.textContent='받지 못함'; tag.className='sim-tag'; }
}

/* ══════════ 기준금리 자동 조회 (미국 FRED · 한국 ECOS) ══════════ */
var POL_KEY='nn_policy_v1';
function polLoad(){
  try{ var s=localStorage.getItem(POL_KEY); if(s){ var o=JSON.parse(s); if(o&&typeof o==='object') return o; } }catch(e){}
  return {};
}
function polSave(o){ try{ localStorage.setItem(POL_KEY, JSON.stringify(o)); }catch(e){} }
function polEcosKey(){ try{ return (localStorage.getItem('nn_ecos_key')||'').trim(); }catch(e){ return ''; } }
var polBusy=false, polBusyAt=0, polMsg='', polErr={};

/* ══════════ 2026-11-26 다시 짬 — '기준금리를 받는 중…' 이 끝나지 않던 것 ══════════
   회장님: "오늘 한국 기준금리를 올렸는데 매크로는 그대로이고 3일 전 갱신이라고 나온다. 최신으로 받는 단추도 없고
            '기준금리를 받는 중…' 이라고만 계속 뜬다."
   원인
     ① 한 번 묻는 데 9초 제한을 걸었지만 **응답 머리가 온 뒤 본문을 받는 동안은 제한이 없었다** — 공용 프록시가 본문을
        흘리다 멈추면 영원히 기다렸고, 그동안 polBusy 가 풀리지 않아 '받는 중…' 이 페이지를 닫을 때까지 떠 있었다.
        (타이머를 함수 전체에서 같이 쓰는 변수에 담아, 앞 시도의 타이머가 뒤 시도를 끊는 일도 있었다)
     ② 미국을 다 받은 다음에야 한국을 받았다 — 미국 쪽 경로 10개가 하나씩 9초씩 기다리면 한국은 시작도 못 했다.
     ③ 한국은 '월별' 자료를 먼저 물었다 — 이번 달 값은 달이 끝나야 올라오므로, 금리를 바꾼 달에는 지난달 값에 머문다.
        또 후보 중 817Y002/010101000 은 기준금리가 아니라 **콜금리**였다.
     ④ ECOS 인증키가 든 주소를 공용 프록시(allorigins 등)로도 보냈다 — 키는 내 Worker 로만 보낸다.
     ⑤ 자동 갱신은 미국 · 한국 중 하나라도 12시간 안에 받았으면 쉬었다 — 한국이 실패해도 미국이 되면 다시 묻지 않았다.
   지금
     - 한 번 묻기(polGet) = 머리 + 본문까지 제한 시간 안에. 미국 · 한국을 **함께** 묻고 각각 25초가 지나면 포기.
       45초 넘게 '받는 중' 이면 걸린 것으로 보고 새로 시작할 수 있다. 끝나면 반드시(finally) 풀린다.
     - 한국: 722Y001(한국은행 기준금리) **일별 → 월별**, 받은 줄 중 가장 늦은 날짜의 값. 키는 Worker /ecos 와 직접 호출에만.
     - 금리 카드 아래 한 줄: '미국 … · 한국 11/23 자료 · 3분 전 확인' + [↻ 지금 받기] + [✎ 한국 직접 넣기]
     - 한국은행 통계(ECOS)는 결정 뒤 며칠 늦게 올라온다(2026-11-26 결정 → 그날 ECOS 최신은 11/23 자료).
       그래서 결정 당일에는 [✎ 한국 직접 넣기]로 새 금리 · 결정일을 넣어 두면 그 값을 보여 주고,
       ECOS 에 그 날짜 이후 자료가 들어오면 저절로 ECOS 값으로 돌아간다. */

/* 한 번 묻기 — 응답 머리와 본문까지 ms 안에 끝나지 않으면 끊는다 */
function polGet(u, ms, fresh){
  return new Promise(function(res, rej){
    var done=false, ctl=(typeof AbortController==='function')?new AbortController():null;
    var t=setTimeout(function(){
      if(done) return; done=true;
      try{ if(ctl) ctl.abort(); }catch(x){}
      var e=new Error('시간 초과'); e.name='TimeoutError'; rej(e);
    }, ms||8000);
    var o={}; if(ctl) o.signal=ctl.signal; if(fresh) o.cache='no-store';
    fetch(u, o).then(function(r){
      if(!r.ok){ var e=new Error('HTTP '+r.status); e.status=r.status; throw e; }
      return r.text();
    }).then(function(tx){ if(done) return; done=true; clearTimeout(t); res(tx); },
            function(e){ if(done) return; done=true; clearTimeout(t); rej(e); });
  });
}
function polWithin(p, ms){
  return Promise.race([p, new Promise(function(_, rej){ setTimeout(function(){ var e=new Error('시간 초과'); e.name='TimeoutError'; rej(e); }, ms); })]);
}

/* 프록시 경유 (Worker 우선 → 직접 → 공용 프록시)
   ⚠ check(body) — 받은 내용이 '진짜 그 자료'인지 확인한다 (2026-09-21)
   프록시(Worker)에 /fred · /ecos 기능이 없으면 모르는 주소에도 200 과 엉뚱한 JSON 을 돌려주던 때가 있었다 — 내용이 틀리면 다음 경로로.
   opt.noPublic — 인증키가 든 주소는 공용 프록시로 보내지 않는다 · opt.budget — 이 자료 하나에 쓸 전체 시간
   opt.html — 받으려는 것이 웹페이지(FOMC 성명)일 때: HTML 이라고 버리지 않고 check() 로만 가린다 (2026-12-14) */
var polSkip={};   /* 이번 방문에서 '엉뚱한 응답' · CORS · 시간 초과로 실패한 경로는 다시 두드리지 않는다([↻ 지금 받기]는 처음부터) */
async function polFetch(target, workerPath, check, opt){
  opt=opt||{};
  var W=(typeof workerUrl==='function')?workerUrl():'';
  var tries=[];
  if(W && workerPath) tries.push({k:'worker', u:W+workerPath});
  tries.push({k:'direct', u:target});   /* 자료 쪽이 브라우저 직접 호출(CORS)을 허용하면 이게 가장 빠르다 */
  if(!opt.noPublic){
    /* 공용 프록시는 자주 막히거나 느려진다 — 하나만 믿지 않고 차례로 시도한다 */
    tries.push({k:'allorigins', u:'https://api.allorigins.win/raw?url='+encodeURIComponent(target)});
    tries.push({k:'corsproxy',  u:'https://corsproxy.io/?url='+encodeURIComponent(target)});
    tries.push({k:'codetabs',   u:'https://api.codetabs.com/v1/proxy?quest='+encodeURIComponent(target)});
  }
  var host=String(target).replace(/^https?:\/\//,'').split('/')[0];
  var last=null, t0=Date.now(), budget=opt.budget||20000;
  for(var i=0;i<tries.length;i++){
    var key=host+'|'+tries[i].k;
    if(polSkip[key]) continue;
    var left=budget-(Date.now()-t0);
    if(left<1200) break;
    try{
      var body=await polGet(tries[i].u, Math.min(opt.each||8000, left), opt.fresh);
      /* 프록시가 오류 페이지(HTML)를 200 으로 돌려주는 경우를 걸러 낸다 */
      if(!opt.html && /^\s*<(!doctype|html)/i.test(body)){ polSkip[key]=1; throw new Error('proxy html'); }
      if(check && !check(body)){ polSkip[key]=1; throw new Error('엉뚱한 응답'); }
      return body;
    }catch(e){
      last=e;
      if(tries[i].k==='direct' && e && e.name==='TypeError') polSkip[key]=1;   /* CORS 로 막힘 */
      if(e && e.name==='TimeoutError') polSkip[key]=1;                         /* 느린 경로는 이번에 다시 기다리지 않는다 */
    }
  }
  throw last||new Error('fail');
}

/* 미국 — ① 뉴욕 연은 공식 API (키 불필요, 목표범위 포함) → ② FRED CSV
   FRED 는 클라우드 서버·공용 프록시 요청을 자주 막아서 뉴욕 연은을 먼저 쓴다 (2026-09-21) */
async function polUSnyfed(fresh){
  var txt=await polFetch('https://markets.newyorkfed.org/api/rates/unsecured/effr/last/5.json', null,
    function(b){ return /targetRateFrom/.test(b); }, {budget:12000, fresh:fresh});
  var d=JSON.parse(txt), a=(d&&d.refRates)||[];
  a=a.filter(function(x){ return x.targetRateFrom!=null && x.targetRateTo!=null; })
     .sort(function(x,y){ return String(y.effectiveDate).localeCompare(String(x.effectiveDate)); });
  if(!a.length) throw new Error('no data');
  return { lo:+a[0].targetRateFrom, hi:+a[0].targetRateTo, date:String(a[0].effectiveDate||''), src:'NY Fed' };
}
/* 미국 — ② FRED 목표 범위 상·하단 (일별 — 새 범위가 적용되는 날짜로 바뀐다) */
async function polUSfred(fresh){
  var txt=await polFetch('https://fred.stlouisfed.org/graph/fredgraph.csv?id=DFEDTARL,DFEDTARU', '/fred?id=DFEDTARL,DFEDTARU', function(b){ return /^\s*(observation_date|DATE)\s*,/i.test(b); }, {budget:12000, fresh:fresh});
  var lines=String(txt||'').trim().split(/\r?\n/);
  if(lines.length<2) throw new Error('no data');
  for(var i=lines.length-1;i>=1;i--){
    var c=lines[i].split(',');
    if(c.length<3) continue;
    var lo=parseFloat(c[1]), hi=parseFloat(c[2]);
    if(!isNaN(lo)&&!isNaN(hi)) return { lo:lo, hi:hi, date:(c[0]||'').trim(), src:'FRED' };
  }
  throw new Error('no valid row');
}

/* ══════════ 2026-12-14 (§0-AV) — 연준이 금리를 올렸는데 사이트는 그대로이던 것 ══════════
   회장님: "fed 가 미국 기준금리 올린 걸로 아는데 자동으로 변경되지 않고, 지금 받기를 눌러도 그대로네."
   원인
     ① 미국은 뉴욕 연은 실효금리(EFFR) API 하나만 보고, 그게 되면 FRED 는 묻지도 않았다.
     ② 뉴욕 연은은 '다음 영업일 오전 9시(미 동부)'에 전날 값을 올리고, 새 목표 범위는 결정 '다음 날'부터 적용된다.
        12/9 오후 2시 인상 → 12/10 부터 4.00–4.25% → 뉴욕 연은에는 12/11 오전에야 나타난다(한국 시각 12/11 밤).
        그 사이 [↻ 지금 받기]를 눌러도 뉴욕 연은의 최신은 12/8 자료(3.75–4.00%)였다.
   지금
     - 세 곳을 **함께** 묻는다: 뉴욕 연은 · FRED · **연준 FOMC 성명**(결정 당일 오후 2시에 올라온다 — 가장 빠르다).
       성명은 내 Worker v18 의 /fomc 로, 없으면 연준 보도자료 RSS → 성명 페이지를 공용 프록시로 받아 직접 읽는다.
     - 받은 것 중 '가장 늦게 적용되는' 값을 보여 준다(성명은 적용 시작일 = 결정 다음 날로 비교).
       같은 날이면 실제 자료(뉴욕 연은 › FRED)를 앞세우고, 지난번에 받은 값보다 오래된 자료로는 되돌아가지 않는다.
     - 먼저 도착한 것부터 바로 그린다 — 느린 공용 프록시를 기다리느라 카드가 멈춰 있지 않게.
     - 결정 뒤 3주 동안 금리 칸에 ▲ +0.25%p(인하면 ▼) · 아래 글에 '12/9 FOMC 인상 결정 · 12/10부터'.
     - 자동 갱신: 평소 6시간마다 — 예정된 FOMC 결정 시각(오후 2시 ET)이 지난 뒤 4일 동안은 새 결정을 받을 때까지 20분마다. */

/* 연준 보도자료 RSS → FOMC 성명 목록(최근 것 먼저) · 주소 monetaryYYYYMMDDa.htm 에서 날짜를 읽는다 */
var FOMC_RSS='https://www.federalreserve.gov/feeds/press_monetary.xml';
function fomcItems(xml){
  var out=[], re=/<item\b[\s\S]*?<\/item>/gi, m;
  while((m=re.exec(String(xml||'')))){
    var c=m[0];
    var g=function(t){ var x=c.match(new RegExp('<'+t+'[^>]*>([\\s\\S]*?)</'+t+'>','i')); return x ? x[1].replace(/<!\[CDATA\[|\]\]>/g,'').trim() : ''; };
    var title=g('title'), link=g('link');
    if(!/FOMC statement/i.test(title)) continue;
    var d=/monetary(\d{4})(\d{2})(\d{2})[a-z]?\.htm/i.exec(link);
    if(!d || !/^https:\/\/www\.federalreserve\.gov\//.test(link)) continue;
    out.push({ title:title, link:link, date:d[1]+'-'+d[2]+'-'+d[3] });
  }
  out.sort(function(a,b){ return b.date.localeCompare(a.date); });
  return out;
}
/* '3-3/4' → 3.75 · '1/4' → 0.25 · '4' → 4 */
function fomcNum(s){
  s=String(s||'').replace(/[\u2010-\u2015\u2212]/g,'-').trim();
  var m=/^(\d+)-(\d+)\/(\d+)$/.exec(s);
  if(m) return +m[1] + (+m[2])/(+m[3]);
  m=/^(\d+)\/(\d+)$/.exec(s);
  if(m) return (+m[1])/(+m[2]);
  m=/^(\d+(?:\.\d+)?)$/.exec(s);
  return m ? +m[1] : null;
}
/* 성명 본문: 'decided to raise the target range for the federal funds rate by 1/4 percentage point to 4 to 4-1/4 percent' */
function fomcParse(html){
  var t=String(html||'').replace(/<[^>]+>/g,' ')
    .replace(/&nbsp;|&#160;/gi,' ').replace(/&#8209;|&#x2011;|&ndash;|&#8211;|&mdash;|&#8212;/gi,'-')
    .replace(/[\u2010-\u2015\u2212]/g,'-').replace(/\s+/g,' ');
  var m=/decided to (raise|increase|lower|reduce|cut|maintain|keep)[^.]{0,40}?target range for the federal funds rate(?: by ([0-9][0-9\-\/]*) percentage points?)? (?:to|at) ([0-9][0-9\-\/]*) to ([0-9][0-9\-\/]*) percent/i.exec(t);
  if(!m) return null;
  var lo=fomcNum(m[3]), hi=fomcNum(m[4]);
  if(lo==null || hi==null || hi<lo || hi>25) return null;
  var v=m[1].toLowerCase();
  var act=/raise|increase/.test(v)?'raise':/lower|reduce|cut/.test(v)?'lower':'hold';
  var chg=act==='hold' ? 0 : (m[2] ? fomcNum(m[2]) : null);
  if(chg!=null && act==='lower') chg=-chg;
  return { lo:lo, hi:hi, act:act, chg:chg };
}
/* 새 목표 범위가 적용되는 날 = 결정 다음 날 */
function fomcNext(d){
  var t=Date.parse(String(d||'')+'T00:00:00Z');
  if(isNaN(t)) return '';
  return new Date(t+86400000).toISOString().slice(0,10);
}
window.__nnFomc={ items:fomcItems, num:fomcNum, parse:fomcParse, next:fomcNext };

/* 미국 — ③ 연준 FOMC 성명 (결정 당일 오후 2시 ET) — 내 Worker v18 /fomc → 없으면 RSS · 성명 페이지를 공용 프록시로 */
async function polUSfomc(fresh){
  var W=(typeof workerUrl==='function')?workerUrl():'';
  if(W && !polSkip['worker|fomc']){
    try{
      var j=JSON.parse(await polGet(W+'/fomc', 9000, fresh));
      if(j && j.ok && j.lo!=null && j.hi!=null && j.date){
        return { lo:+j.lo, hi:+j.hi, date:String(j.date), from:String(j.eff||fomcNext(j.date)), act:String(j.act||''), chg:(j.chg==null?null:+j.chg), url:String(j.url||''), src:'FOMC' };
      }
      if(!(j && +j.v>=18)) polSkip['worker|fomc']=1;   /* v17 이하 Worker — /fomc 가 없다 */
    }catch(e){
      if(e && (e.status===404 || e.name==='TimeoutError' || e.name==='SyntaxError')) polSkip['worker|fomc']=1;
    }
  }
  var rss=await polFetch(FOMC_RSS, null, function(b){ return /<item/i.test(b) && /FOMC/i.test(b); }, {budget:12000, each:7000, fresh:fresh});
  var items=fomcItems(rss);
  if(!items.length) throw new Error('FOMC 성명 목록이 비어 있습니다');
  for(var i=0;i<Math.min(items.length,3);i++){
    try{
      var html=await polFetch(items[i].link, null, function(b){ return /federal funds rate/i.test(b); }, {budget:9000, each:7000, fresh:fresh, html:true});
      var r=fomcParse(html);
      if(r) return { lo:r.lo, hi:r.hi, date:items[i].date, from:fomcNext(items[i].date), act:r.act, chg:r.chg, url:items[i].link, src:'FOMC' };
    }catch(e){}
  }
  throw new Error('FOMC 성명을 읽지 못했습니다');
}

/* 받은 것 중 '가장 늦게 적용되는' 값 — 성명은 적용 시작일(from), 나머지는 자료 날짜로 비교한다.
   같은 날이면 뉴욕 연은 › FRED › 성명 › 지난번 값. 실제 자료가 이기면 최근 성명을 fomc 로 붙여 둔다(▲ 표시용) */
function polUSKey(u){ return String((u.src==='FOMC' ? u.from : u.date)||'').replace(/[^0-9]/g,'').slice(0,8); }
function polPickUS(c){
  var PR={ 'NY Fed':0, 'FRED':1, 'FOMC':2 };
  var a=c.filter(function(u){ return u && u.hi!=null && u.lo!=null; }).slice();
  if(!a.length) return null;
  a.sort(function(x,y){
    var kx=polUSKey(x), ky=polUSKey(y);
    if(kx!==ky) return ky.localeCompare(kx);
    var px=x.__prev?9:(PR[x.src]!=null?PR[x.src]:5), py=y.__prev?9:(PR[y.src]!=null?PR[y.src]:5);
    return px-py;
  });
  var w={}; for(var k in a[0]) if(Object.prototype.hasOwnProperty.call(a[0],k) && k!=='__prev') w[k]=a[0][k];
  if(w.src!=='FOMC'){
    var f=null;
    a.forEach(function(u){ var cand=(u.src==='FOMC')?u:(u.fomc||null); if(cand && cand.date && (!f || cand.date>f.date)) f=cand; });
    if(f) w.fomc={ date:f.date, from:f.from, act:f.act, chg:f.chg, lo:f.lo, hi:f.hi, url:f.url };
    else delete w.fomc;
  }
  return w;
}
/* 세 곳을 함께 묻는다 — 도착하는 대로 onPart(지금까지 고른 값)를 부르고, 셋이 다 끝나면 최종 값 */
function polUS(fresh, onPart){
  var prev=polLoad().us, base=[];
  if(prev && prev.hi!=null && prev.lo!=null && prev.src && prev.src!=='FMP'){ var pc={}; for(var k in prev) if(Object.prototype.hasOwnProperty.call(prev,k)) pc[k]=prev[k]; pc.__prev=1; base.push(pc); }
  return new Promise(function(resolve, reject){
    var got=[], left=3, errs=[];
    function fin(){ if(--left>0) return; if(got.length) resolve(polPickUS(got.concat(base))); else reject(errs[0]||new Error('연결 실패')); }
    [polUSnyfed, polUSfred, polUSfomc].forEach(function(fn){
      polWithin(fn(fresh), 22000).then(function(u){
        if(u){ got.push(u); if(onPart){ try{ onPart(polPickUS(got.concat(base))); }catch(e){} } }
        fin();
      }, function(e){ errs.push(e); fin(); });
    });
  });
}
function polUSStore(P, u, now){
  var o={}; for(var k in u) if(Object.prototype.hasOwnProperty.call(u,k) && k!=='__prev' && k!=='at') o[k]=u[k];
  o.at=now; P.us=o;
}

/* 예정된 FOMC 결정일(미 동부 기준 · 둘째 날) — 2026 · 2027 일정 (2027-10-26~27 은 전략 점검 회의라 결정이 없다) */
var FOMC_DAYS=['2026-01-28','2026-03-18','2026-04-29','2026-06-17','2026-07-29','2026-09-16','2026-10-28','2026-12-09',
               '2027-01-27','2027-03-17','2027-04-28','2027-06-09','2027-07-28','2027-09-15','2027-11-17','2028-01-26'];
/* 결정 시각(오후 2시 ET ≈ 18:00 UTC)이 지난 뒤 4일 안이고, 그 결정을 아직 받지 못했으면 그 날짜 */
function polFomcDue(P, now){
  P=P||polLoad(); now=now||Date.now();
  var d='';
  for(var i=FOMC_DAYS.length-1;i>=0;i--){ var t=Date.parse(FOMC_DAYS[i]+'T18:00:00Z'); if(t<=now){ if(now-t<4*86400000) d=FOMC_DAYS[i]; break; } }
  if(!d) return '';
  var u=P.us;
  if(u && u.hi!=null){
    if(u.src==='FOMC' && String(u.date||'')>=d) return '';
    if(u.fomc && String(u.fomc.date||'')>=d) return '';
    if(u.src!=='FOMC' && u.src!=='FMP' && String(u.date||'').slice(0,10)>d) return '';
  }
  return d;
}
window.__polFomcDue=function(){ return polFomcDue(); };
function polActTxt(a){ return a==='raise'?'인상 결정':a==='lower'?'인하 결정':a==='hold'?'동결 결정':'결정'; }
function polRecent(d, days){ var t=Date.parse(String(d||'').slice(0,10)+'T00:00:00Z'); return !isNaN(t) && Date.now()-t < days*86400000 && Date.now()-t > -86400000; }
function polUSFomcOf(u){ return !u ? null : (u.src==='FOMC' ? u : (u.fomc||null)); }
/* 금리 칸 오른쪽 — 2026-12-14 (§0-AX): 3주가 아니라 '다음 결정이 나올 때까지' 가장 최근 결정(▲ · ▼ · 동결) — polDecHTML */
function polUSChgHTML(u){ return polDecHTML(polUSDec(), 'FOMC'); }

/* ══════════ 2026-12-14 (§0-AX) — 결정 결과는 다음 결정까지 · 다음 결정일 · 오늘 결정 · 홈 브리핑 한 줄 ══════════
   회장님: "이번 금리 변동과 다음 금리 변동일까지 변화를 쭉 계속 기재해줘 — 한국 기준금리가 올랐으니 초록색으로 0.25% 상승된 상태로
            다음 기준금리 결정일까지 띄워놓는 거야."
   - 금리 칸 오른쪽 = **가장 최근 결정**(▲ +0.25%p 초록 · ▼ 빨강 · 동결 회색) — 다음 결정이 나올 때까지 그대로(예전엔 3주).
     미국은 FOMC 성명(인상 · 인하 · 동결이 다 적힘). 한국은 한국은행 기준금리 추이(바뀐 날만 적힘) + 금통위 일정 —
     일정상 결정일이 지났는데 표에 새 줄이 없으면, 발표 4시간 뒤(오후 2시) 이후에 확인한 표일 때 '동결'로 본다.
   - 결정일(한국 시각으로 발표가 있는 날)에는 칸 이름 옆에 금빛 '오늘 결정' · 결과를 받기 전 오른쪽은 '발표 전'.
   - 다음 결정 시각이 지났는데 결과를 아직 못 받았으면(연결 문제) 옛 결과를 그대로 두지 않고 '—'.
   - 금리 카드 아래 '다음 결정 · 금통위 1/14 오전 10시 · D-31 · FOMC 1/28 새벽 4시 · D-45' — 모두 한국 시각.
     FOMC 는 미 동부 오후 2시 발표(서머타임이면 한국 새벽 3시, 아니면 새벽 4시).
   - 결정일에는 홈 TODAY'S BRIEFING 맨 위에 한 줄('🏦 오늘 한국은행 기준금리 3.25% 동결' · '🇺🇸 오늘 새벽 FOMC — 미국 기준금리 …').
     결정일이면 MACRO 를 열지 않아도 받는다(사이트를 열어 둔 동안 10분마다 점검 · 받기는 20분 간격). */
function kstDay(ms){ return new Date(ms+9*3600000).toISOString().slice(0,10); }
/* 미국 서머타임 — 3월 둘째 일요일 ~ 11월 첫째 일요일 (미 동부 새벽 2시) */
function usDST(ms){
  var y=new Date(ms).getUTCFullYear();
  function sun(m, n){ var dw=new Date(Date.UTC(y,m,1)).getUTCDay(); return Date.UTC(y, m, 1+((7-dw)%7)+(n-1)*7); }
  return ms>=sun(2,2)+7*3600000 && ms<sun(10,1)+6*3600000;
}
function fomcAt(d){ var t=Date.parse(d+'T18:00:00Z'); return usDST(t) ? t : t+3600000; }   /* 오후 2시(미 동부) */
function bokAt(d){ return Date.parse(d+'T01:00:00Z'); }                                  /* 오전 10시(한국) */
function polSched(list, at, now){
  var last='', next='';
  for(var i=0;i<list.length;i++){ if(at(list[i])<=now) last=list[i]; else { next=list[i]; break; } }
  return { last:last, next:next };
}
/* 가장 최근 결정 — { state:'known'|'pending'|'stale'|'none', act, chg, date, v?, last, next, today } */
function polUSDec(P, now){
  P=P||polLoad(); now=now||Date.now();
  var s=polSched(FOMC_DAYS, fomcAt, now), f=polUSFomcOf(P.us), r={ last:s.last, next:s.next, today:'' };
  for(var i=0;i<FOMC_DAYS.length;i++){ if(kstDay(fomcAt(FOMC_DAYS[i]))===kstDay(now)){ r.today=FOMC_DAYS[i]; break; } }
  if(f && f.date && (!s.last || String(f.date)>=s.last)){ r.state='known'; r.act=f.act; r.chg=(f.chg==null?null:+f.chg); r.date=String(f.date); }
  else if(r.today && r.today===s.last) r.state='pending';
  else r.state = f ? 'stale' : 'none';
  return r;
}
function polKRDec(P, now){
  P=P||polLoad(); now=now||Date.now();
  var s=polSched(BOK_DAYS, bokAt, now), b=P.krb, r={ last:s.last, next:s.next, today:'' };
  for(var i=0;i<BOK_DAYS.length;i++){ if(BOK_DAYS[i]===kstDay(now)){ r.today=BOK_DAYS[i]; break; } }
  if(!b || !b.date || b.v==null){ r.state=(r.today && r.today===s.last) ? 'pending' : 'none'; return r; }
  r.v=+b.v;
  if(!s.last || String(b.date)>=s.last){ r.state='known'; r.act=b.act; r.chg=(b.chg==null?null:+b.chg); r.date=String(b.date); return r; }
  if(b.at && b.at>=bokAt(s.last)+4*3600000){ r.state='known'; r.act='hold'; r.chg=0; r.date=s.last; return r; }   /* 표에 새 줄이 없다 → 동결 */
  /* 한국은행 표를 다시 못 받는 동안 ECOS 일별 자료가 결정일 뒤로 따라왔으면 그것으로 — 같은 값이면 동결, 다르면 그만큼 */
  var k=P.kr, kd8=k && k.date ? String(k.date).replace(/[^0-9]/g,'') : '';
  if(k && k.v!=null && kd8.length>=8 && kd8>s.last.replace(/-/g,'')){
    var dv=Math.round((+k.v-(+b.v))*100)/100;
    r.state='known'; r.date=s.last; r.chg=dv; r.act=dv>0?'raise':dv<0?'lower':'hold'; r.v=+k.v; return r;
  }
  r.state=(r.today && r.today===s.last) ? 'pending' : 'stale';
  return r;
}
function polHM(ms){ var h=new Date(ms+9*3600000).getUTCHours(); return (h<6?'새벽 ':h<12?'오전 ':'오후 ')+((h%12)||12)+'시'; }
function polMD(ms){ var s=kstDay(ms); return (+s.slice(5,7))+'/'+(+s.slice(8,10)); }
function polDD(ms, now){ return Math.round((Date.parse(kstDay(ms)+'T00:00:00Z')-Date.parse(kstDay(now||Date.now())+'T00:00:00Z'))/86400000); }
/* 금리 칸 오른쪽 배지 — 가장 최근 결정 */
function polDecHTML(d, who){
  if(!d) return '';
  if(d.state==='pending') return '<div class="t-chg pol-wait" title="오늘 '+who+' 결정 — 발표를 기다리는 중"><span class="t-chg-badge">발표 전</span></div>';
  /* 결정일이 지났는데 결과를 아직 못 받음 — 옛 ▲ 를 그대로 두지 않는다('0.00%'도 아님) */
  if(d.state==='stale') return '<div class="t-chg t-neu" title="'+polDTxt(d.last)+' '+who+' 결정 결과를 아직 받지 못했습니다 — ↻ 지금 받기"><span class="t-chg-badge">—</span></div>';
  if(d.state!=='known' || !d.act) return '';
  var at=(who==='FOMC')?fomcAt:bokAt;
  var till=d.next ? ' · 다음 결정 '+polMD(at(d.next))+'까지 이대로' : '';
  if(d.act==='hold') return '<div class="t-chg t-neu pol-hold" title="'+polDTxt(d.date)+' '+who+' 동결 결정'+till+'"><span class="t-chg-badge">동결</span></div>';
  var c=+d.chg; if(!c) return '';
  return '<div class="t-chg '+(c>0?'t-up':'t-dn')+'" title="'+polDTxt(d.date)+' '+who+' '+polActTxt(d.act)+till+'"><span class="t-chg-badge">'+(c>0?'▲ +':'▼ −')+Math.abs(c).toFixed(2)+'%p</span></div>';
}
function polTodayPill(who, d){ return d && d.today ? '<i class="pol-today" title="오늘 '+who+' 기준금리 결정일">오늘 결정</i>' : ''; }
/* 금리 카드 아래 '다음 결정' 한 줄 */
function polNextHTML(){
  var now=Date.now(), P=polLoad();
  function one(who, at, d){
    var o='<span class="pol-nx"><b>'+who+'</b> ';
    if(d.today){
      var t=at(d.today);
      o+='<i class="pol-today">오늘 결정</i> ';
      if(d.state==='known' && d.date>=d.today) o+=(d.act==='hold'?'동결':polActTxt(d.act).replace(' 결정','')+(d.chg?' '+(d.chg>0?'+':'−')+Math.abs(d.chg).toFixed(2)+'%p':''));
      else o+=(now<t ? polHM(t)+' 발표' : '발표 기다리는 중');
      if(d.next && d.next!==d.today) o+=' · 다음 '+polMD(at(d.next))+' (D-'+polDD(at(d.next), now)+')';
      return o+'</span>';
    }
    if(!d.next) return o+'다음 일정 발표 전</span>';
    var a=at(d.next);
    return o+polMD(a)+' '+polHM(a)+' · D-'+polDD(a, now)+'</span>';
  }
  return '<div class="pol-next" title="한국 시각 · FOMC 는 미 동부 오후 2시 발표"><span class="pol-next-l">다음 결정</span>'
    +one('금통위', bokAt, polKRDec(P, now))+'<span class="pol-sep" aria-hidden="true">·</span>'+one('FOMC', fomcAt, polUSDec(P, now))+'</div>';
}
/* 홈 TODAY'S BRIEFING 맨 위 한 줄 — 결정일에만 */
function polBriefHTML(){
  var now=Date.now(), P=polLoad(), out=[], kd=polKRDec(P, now), ud=polUSDec(P, now);
  function pct(c){ return (c>0?'+':'−')+Math.abs(c).toFixed(2)+'%p'; }
  if(kd.today){
    var kv = kd.v!=null ? kd.v : (P.kr && P.kr.v!=null ? P.kr.v : null);
    if(kd.state==='known' && kd.date===kd.today && kv!=null)
      out.push('<div class="dd-rate-l '+(kd.act==='raise'?'up':kd.act==='lower'?'dn':'hold')+'">🏦 오늘 한국은행 기준금리 <b>'+(+kv).toFixed(2)+'%</b> '+(kd.act==='hold'?'동결':polActTxt(kd.act).replace(' 결정','')+' <b>'+pct(kd.chg)+'</b>')+'</div>');
    else out.push('<div class="dd-rate-l wait">🏦 오늘 '+(now<bokAt(kd.today)?'오전 10시 ':'')+'한국은행 금통위 기준금리 결정'+(now<bokAt(kd.today)?'':' — 발표 기다리는 중')+'</div>');
  }
  if(ud.today){
    var u=P.us, ta=fomcAt(ud.today);
    if(ud.state==='known' && ud.date===ud.today && u && u.hi!=null)
      out.push('<div class="dd-rate-l '+(ud.act==='raise'?'up':ud.act==='lower'?'dn':'hold')+'">🇺🇸 오늘 '+polHM(ta)+' FOMC — 미국 기준금리 <b>'+u.lo.toFixed(2)+'–'+u.hi.toFixed(2)+'%</b> '+(ud.act==='hold'?'동결':polActTxt(ud.act).replace(' 결정','')+' <b>'+pct(ud.chg)+'</b>')+'</div>');
    else out.push('<div class="dd-rate-l wait">🇺🇸 오늘 '+polHM(ta)+' FOMC 기준금리 결정'+(now<ta?'':' — 발표 기다리는 중')+'</div>');
  }
  return out.join('');
}
function polBriefRender(){
  var sum=document.getElementById('ddSum'); if(!sum || !sum.parentNode) return;
  var el=document.getElementById('ddRate'), h=polBriefHTML();
  if(!el){ if(!h) return; el=document.createElement('div'); el.id='ddRate'; el.className='dd-rate'; sum.parentNode.insertBefore(el, sum); }
  el.innerHTML=h; el.hidden=!h;
}
window.__polBriefRender=polBriefRender;
window.__polDec=function(){ return { kr:polKRDec(), us:polUSDec() }; };
/* 결정일에는 MACRO 를 열지 않아도 받는다 — 10분마다 점검 · 받기는 20분 간격(MACRO 를 보는 중이면 그쪽 5분 점검이 맡는다) */
function polDueTick(){
  try{
    if(document.hidden) return;
    var P=polLoad(), now=Date.now();
    var usAge=(P.us && P.us.at) ? now-P.us.at : Infinity, bokAge=now-(P.krbTry||0);
    var need=(polFomcDue(P, now) && usAge>20*60000) || (polKRDue(P, now) && bokAge>20*60000);
    var pg=document.getElementById('page-macro');
    if(need && !(pg && pg.classList.contains('active'))) polRefresh(false);
    polBriefRender();
  }catch(e){}
}
setTimeout(function(){ try{ polBriefRender(); }catch(e){} }, 400);   /* 결정일 한 줄은 바로(받기 점검은 5초 뒤) */
setTimeout(polDueTick, 5000);
setInterval(polDueTick, 600000);

/* 미국 — FMP 실효 연방기금금리 (FRED 가 막혔을 때의 대안) */
async function polUSfmp(){
  var K=(typeof fmpKey==='function')?fmpKey():''; if(!K) return null;
  var tx=await polGet('https://financialmodelingprep.com/stable/economic-indicators?name=federalFunds&apikey='+encodeURIComponent(K), 8000);
  var a=JSON.parse(tx); if(!Array.isArray(a)||!a.length) return null;
  a.sort(function(x,y){ return String(y.date||'').localeCompare(String(x.date||'')); });
  var v=parseFloat(a[0].value); if(isNaN(v)) return null;
  return { v:v, date:String(a[0].date||'') };
}

/* 한국 — 한국은행 ECOS (무료 키 필요). 722Y001 / 0101000 = 한국은행 기준금리
   일별(D)을 먼저 — 결정이 가장 빨리 들어오는 쪽이다. 월별(M)은 그 달이 끝나야 그 달 값이 생긴다.
   (예전 후보 817Y002/010101000 은 기준금리가 아니라 콜금리라 뺐다) */
async function polKR(fresh){
  var k=polEcosKey();
  if(!k) throw new Error('ECOS 인증키가 없습니다');
  function d8(dt){ return dt.getFullYear()+String(dt.getMonth()+1).padStart(2,'0')+String(dt.getDate()).padStart(2,'0'); }
  var to=new Date(), fromD=new Date(), fromM=new Date();
  fromD.setDate(fromD.getDate()-60); fromM.setMonth(fromM.getMonth()-13);
  var CANDS=[ { code:'722Y001', cycle:'D', item:'0101000' }, { code:'722Y001', cycle:'M', item:'0101000' } ];
  var lastErr=null, t0=Date.now();
  for(var ci=0; ci<CANDS.length; ci++){
    var C=CANDS[ci];
    var f8=(C.cycle==='M')?d8(fromM).slice(0,6):d8(fromD);
    var t8=(C.cycle==='M')?d8(to).slice(0,6):d8(to);
    var url='https://ecos.bok.or.kr/api/StatisticSearch/'+encodeURIComponent(k)+'/json/kr/1/200/'+C.code+'/'+C.cycle+'/'+f8+'/'+t8+'/'+C.item;
    var left=22000-(Date.now()-t0); if(left<2000) break;
    try{
      var txt=await polFetch(url, '/ecos?key='+encodeURIComponent(k)+'&code='+C.code+'&cycle='+C.cycle+'&item='+C.item+'&from='+f8+'&to='+t8,
        function(b){ return /"(StatisticSearch|RESULT)"/.test(b); }, {noPublic:true, budget:left, each:9000, fresh:fresh});
      var jj=JSON.parse(txt);
      if(jj && jj.RESULT && jj.RESULT.CODE){
        var cd=String(jj.RESULT.CODE||''), ms=String(jj.RESULT.MESSAGE||'');
        /* 키 문제면 다른 주기를 물어도 소용없다 — 즉시 알린다 */
        if(cd==='INFO-100' || cd==='INFO-300') throw new Error('인증키가 올바르지 않습니다 · 한국은행에서 받은 키를 다시 확인해 주세요 ('+cd+')');
        lastErr=new Error('ECOS '+cd+(ms?' · '+ms:'')); continue;   /* 자료 없음 등은 다음 주기로 */
      }
      var rows=(jj && jj.StatisticSearch && jj.StatisticSearch.row) || [], best=null;
      rows.forEach(function(r){ var v=parseFloat(r.DATA_VALUE), tm=String(r.TIME||''); if(!isNaN(v) && tm && (!best || tm>best.date)) best={ v:v, date:tm }; });
      if(best) return { v:best.v, date:best.date, src:'ECOS', cyc:C.cycle };
      lastErr=new Error('자료가 비어 있습니다 ('+C.code+'/'+C.cycle+')');
    }catch(e){
      if(e && /인증키/.test(e.message||'')) throw e;
      lastErr=e;
    }
  }
  var m0=(lastErr && lastErr.message) || '';
  throw new Error('기준금리 자료를 받지 못했습니다'+(m0?' ('+m0.slice(0,60)+')':''));
}

/* ══════════ 2026-12-14 (§0-AW) — 한국 기준금리도 결정 당일에 (회장님이 고른 제안) ══════════
   한국은행 통계(ECOS)는 금통위 결정 뒤 며칠 늦게 올라온다(2026-11-26 인상 당일 ECOS 최신은 11/23 · 100대 지표도 11/22).
   그래서 결정 당일에는 [✎ 한국 직접 넣기]로 넣어야 했다. 이제 한국은행 홈페이지의 '한국은행 기준금리 추이' 표
   (변경일자 · 기준금리 — 결정 당일에 바뀐다)를 읽는다. **인증키가 필요 없다** — ECOS 키가 없어도 한국 기준금리가 실제 값이 된다.
     · 내 Worker v19 의 /bok → 없으면(옛 Worker 404) 그 페이지를 공용 프록시로 받아 직접 읽는다.
     · 표의 가장 최근 줄 = 지금 금리 · 그 앞 줄과의 차이 = 마지막 결정(▲ +0.25%p · 3주 동안).
     · ECOS 자료가 그 날짜 이상이면 ECOS 를 보여 주고(같은 값), 한국은행 발표가 더 새로우면 그것을. 직접 넣은 값보다 새로우면 그것도 내려놓는다.
     · 금통위 결정일(BOK_DAYS) 한국 시각 오전 9시 50분 ~ 오후 6시에는 20분마다, 그 밖에는 3시간마다(받기 실패도 시각을 남겨 두드리지 않는다).
     · 동결이면 표가 바뀌지 않는다 — 그날은 '…인상 이후 그대로'로 보인다(값은 맞다). */
var BOK_URL='https://www.bok.or.kr/portal/singl/baseRate/list.do?menuNo=200765';
/* 표 읽기 — 줄(<tr>)마다 칸 글을 꺼내 '2026' · '11월 26일' · '3.25' 를 찾는다. 연도가 앞 줄에만 있어도(rowspan) 이어 쓴다.
   표 모양이 아니면 글 전체에서 '2026 11월 26일 3.25' 를 찾는다. Worker(worker.js)의 bokParse 와 같은 규칙 */
function bokParse(html){
  var s=String(html||''), rows=[], year='';
  var clean=function(c){ return c.replace(/<[^>]+>/g,' ').replace(/&nbsp;|&#160;/gi,' ').replace(/\s+/g,' ').trim(); };
  var trs=s.match(/<tr\b[\s\S]*?<\/tr>/gi)||[];
  trs.forEach(function(tr){
    var cells=(tr.match(/<t[dh]\b[^>]*>[\s\S]*?<\/t[dh]>/gi)||[]).map(clean);
    if(!cells.length) return;
    var y='', md=null, rate=null;
    cells.forEach(function(c){
      if(!y && /^(19|20)\d{2}(년)?$/.test(c)){ y=c.slice(0,4); return; }
      var m=/(\d{1,2})\s*월\s*(\d{1,2})\s*일/.exec(c) || /^(\d{1,2})[.\/](\d{1,2})\.?$/.exec(c);
      if(!md && m){ md=[+m[1], +m[2]]; return; }
      var v=/^(\d{1,2}(?:\.\d{1,3})?)\s*%?$/.exec(c);
      if(v) rate=+v[1];
    });
    if(y) year=y;
    if(!md || rate==null || !year) return;
    if(md[0]<1 || md[0]>12 || md[1]<1 || md[1]>31 || rate<0 || rate>25) return;
    rows.push({ date:year+'-'+String(md[0]).padStart(2,'0')+'-'+String(md[1]).padStart(2,'0'), rate:rate });
  });
  if(!rows.length){
    var t=clean(s), re=/((?:19|20)\d{2})\s*년?\s+(\d{1,2})\s*월\s*(\d{1,2})\s*일\s+(\d{1,2}(?:\.\d{1,3})?)\s*%?/g, m2;
    while((m2=re.exec(t))) rows.push({ date:m2[1]+'-'+m2[2].padStart(2,'0')+'-'+m2[3].padStart(2,'0'), rate:+m2[4] });
  }
  if(!rows.length) return null;
  rows.sort(function(a,b){ return b.date.localeCompare(a.date); });
  var top=rows[0], prev=null;
  for(var i=1;i<rows.length;i++){ if(rows[i].date<top.date){ prev=rows[i]; break; } }
  var chg=prev ? Math.round((top.rate-prev.rate)*100)/100 : null;
  return { date:top.date, rate:top.rate, prev:prev?prev.rate:null, chg:chg, act:chg==null?'':(chg>0?'raise':chg<0?'lower':'hold'), n:rows.length };
}
window.__nnBok={ parse:bokParse, url:BOK_URL };
/* 한국 — ③ 한국은행 '기준금리 추이' (키 없음) — 내 Worker v19 /bok → 없으면 그 페이지를 공용 프록시로 */
async function polKRbok(fresh){
  var W=(typeof workerUrl==='function')?workerUrl():'';
  if(W && !polSkip['worker|bok']){
    try{
      var j=JSON.parse(await polGet(W+'/bok', 9000, fresh));
      if(j && j.ok && j.rate!=null && j.date) return { v:+j.rate, date:String(j.date), prev:(j.prev==null?null:+j.prev), chg:(j.chg==null?null:+j.chg), act:String(j.act||''), url:String(j.url||BOK_URL), src:'BOK' };
      if(!(j && +j.v>=19)) polSkip['worker|bok']=1;   /* v18 이하 Worker — /bok 가 없다 */
    }catch(e){
      if(e && (e.status===404 || e.name==='TimeoutError' || e.name==='SyntaxError')) polSkip['worker|bok']=1;
    }
  }
  var html=await polFetch(BOK_URL, null, function(b){ return /기준금리/.test(b) && /\d{1,2}\s*월\s*\d{1,2}\s*일/.test(b); }, {budget:12000, each:7000, fresh:fresh, html:true});
  var r=bokParse(html);
  if(!r) throw new Error('한국은행 기준금리 표를 읽지 못했습니다');
  return { v:r.rate, date:r.date, prev:r.prev, chg:r.chg, act:r.act, url:BOK_URL, src:'BOK' };
}
/* 금통위 통화정책방향 결정회의 (2026 · 2027 — 한국은행 2026-10-29 발표) · 결정은 오전 10시 무렵 */
var BOK_DAYS=['2026-01-15','2026-02-26','2026-04-10','2026-05-28','2026-07-16','2026-08-27','2026-10-22','2026-11-26',
              '2027-01-14','2027-02-25','2027-04-09','2027-05-27','2027-07-15','2027-08-26','2027-10-15','2027-11-25'];
/* DAILY DESK D-DAY 도 같은 결정일표를 쓴다 — 표를 한 곳에서만 고치면 두 곳이 같이 바뀐다 (2026-12-20) */
window.__nnPolDays={ fomc:FOMC_DAYS, bok:BOK_DAYS };
/* 결정일 한국 시각 9:50 ~ 18:00 이고 그날 바뀐 금리를 아직 못 받았으면 그 날짜 */
function polKRDue(P, now){
  P=P||polLoad(); now=now||Date.now();
  for(var i=BOK_DAYS.length-1;i>=0;i--){
    var d=BOK_DAYS[i], t0=Date.parse(d+'T00:50:00Z'), t1=Date.parse(d+'T09:00:00Z');
    if(now<t0) continue;
    if(now>t1) break;
    return (P.krb && String(P.krb.date||'')>=d) ? '' : d;
  }
  return '';
}
window.__polKRDue=function(){ return polKRDue(); };
/* 한국은행 발표가 ECOS 자료보다 새로우면 그것(없으면 null) */
function polKRbNewer(P){
  P=P||polLoad(); var b=P.krb;
  if(!b || b.v==null || !b.date) return null;
  if(P.kr && P.kr.date && polD8(P.kr.date) >= polD8(b.date)) return null;
  return b;
}
/* 2026-12-14 (§0-AX): '새 소식' = 가장 최근 결정이 이 변경(인상 · 인하)이고 아직 다음 결정 전 — 3주 제한 없앰 */
function polKRNews(b){ var d=polKRDec(); return !!b && d.state==='known' && (d.act==='raise'||d.act==='lower') && d.date===String(b.date) && d.chg!=null && +d.chg!==0; }
function polKRChgHTML(b){ return polDecHTML(polKRDec(), '금통위'); }

async function polRefresh(manual){
  /* 이미 받는 중이면 기다린다 — 다만 45초가 넘었으면 걸린 것이므로 새로 시작한다 */
  if(polBusy && Date.now()-polBusyAt < 45000) return;
  polBusy=true; polBusyAt=Date.now(); polMsg='';
  if(manual) polSkip={};
  renderRates();
  var got={}, okN=0, errs=[], usErr='', krErr='';
  var fresh=!!manual;
  var usJob=polWithin((async function(){
      try{ return await polUS(fresh, function(pick){ if(!pick) return; var Pp=polLoad(); polUSStore(Pp, pick, Date.now()); polSave(Pp); renderRates(); }); }
      catch(e){
        /* 뉴욕 연은 · FRED 가 막히면 FMP 의 실효 연방기금금리로 대신한다 (키가 있을 때) */
        var eff=null; try{ eff=await polUSfmp(); }catch(e2){}
        if(eff) return { eff:eff.v, date:eff.date, src:'FMP' };
        throw e;
      }
    })(), 25000)
    .then(function(u){ got.us=u; okN++; }, function(e){ usErr=(e && e.message) || '연결 실패'; errs.push('미국'); });
  var krJob=polEcosKey()
    ? polWithin(polKR(fresh), 25000).then(function(k){ got.kr=k; okN++; }, function(e){ krErr=(e && e.message) || '연결 실패'; errs.push('한국'); })
    : Promise.resolve();
  /* 2026-12-14: 한국은행 '기준금리 추이' — 키 없이 · 실패해도 조용히(ECOS · 참고값이 그대로 있다) */
  var bokErr='';
  var bokJob=polWithin(polKRbok(fresh), 25000).then(function(b){ got.krb=b; okN++; }, function(e){ bokErr=(e && e.message) || '연결 실패'; });
  try{ await Promise.all([usJob, krJob, bokJob]); }
  finally{
    var P=polLoad(), now=Date.now();                 /* 그사이 '직접 넣기'가 바뀌었을 수 있어 다시 읽는다 */
    if(got.us){ if(got.us.eff!=null && got.us.hi==null) P.us={ eff:got.us.eff, date:got.us.date, src:got.us.src, at:now }; else polUSStore(P, got.us, now); }
    if(got.kr){
      P.kr = { v:got.kr.v, date:got.kr.date, src:got.kr.src, cyc:got.kr.cyc, at:now };
      if(P.krOver && polD8(P.kr.date) >= polD8(P.krOver.date)) delete P.krOver;   /* ECOS 가 따라잡았으면 직접 넣은 값은 내려놓는다 */
    }
    if(got.krb){
      P.krb = { v:got.krb.v, date:got.krb.date, prev:got.krb.prev, chg:got.krb.chg, act:got.krb.act, url:got.krb.url, src:'BOK', at:now };
      if(P.krOver && polD8(P.krb.date) >= polD8(P.krOver.date)) delete P.krOver;   /* 한국은행 발표가 그 결정일 이후면 직접 넣은 값도 내려놓는다 */
    }
    P.krbTry = now;
    /* 한국은행 발표로 받았으면 ECOS 연결 실패는 알리지 않는다 — 인증키 문제만 */
    if(got.krb && krErr && !/인증키/.test(krErr)){ krErr=''; errs=errs.filter(function(x){ return x!=='한국'; }); }
    P.check = now;
    polSave(P);
    polBusy=false;
    polErr = { us: usErr, kr: krErr, bok: bokErr, at: now };
    polMsg = errs.length ? (errs.join(' · ')+' 조회 실패') : '';
    renderRates();
    try{ polBriefRender(); }catch(e){}
  }
  if(manual && typeof fmpToast==='function'){
    /* 알림 — 새 결정(인상 · 인하 3주 안)이 있으면 그것부터: '✅ 미국 기준금리 4.00–4.25% — 12/9 FOMC 인상 결정 · 한국 기준금리 3.25% — 11/26 금통위 인상 결정' */
    var P2=polLoad(), hasKey=!!polEcosKey(), msg, bits=[];
    var u2=P2.us, ud2=polUSDec(P2);
    if(!usErr && u2 && u2.hi!=null && ud2.state==='known' && (ud2.act==='raise'||ud2.act==='lower'||ud2.act==='hold'))   /* §0-AX: 동결도 */
      bits.push('미국 기준금리 '+u2.lo.toFixed(2)+'–'+u2.hi.toFixed(2)+'% — '+polDTxt(ud2.date)+' FOMC '+(ud2.act==='hold'?'동결':polActTxt(ud2.act)));
    var kb=got.krb ? polKRbNewer(P2) : null;
    if(kb){ var kd2=polKRDec(P2); bits.push('한국 기준금리 '+(+kb.v).toFixed(2)+'% — '+(kd2.state==='known' && kd2.act==='hold' ? polDTxt(kd2.date)+' 금통위 동결' : polDTxt(kb.date)+(polKRNews(kb)?' 금통위 '+polActTxt(kb.act):' 이후 그대로 (한국은행 발표)'))); }
    else if(hasKey && !krErr && P2.kr && bits.length)
      bits.push('한국 기준금리 '+P2.kr.v.toFixed(2)+'% ('+polDTxt(P2.kr.date)+' 자료)');
    if(bits.length){
      msg='✅ '+bits.join(' · ');
      if(hasKey && krErr && /인증키/.test(krErr)) msg+=' · ECOS 인증키를 다시 확인해 주세요';
    } else if(hasKey && !krErr && P2.kr){
      msg='✅ 한국 기준금리 '+P2.kr.v.toFixed(2)+'% ('+polDTxt(P2.kr.date)+' 자료) 받음'+(usErr?' · 미국은 실패':'');
      if(polStale(P2.kr)) msg+=' — 한국은행 통계는 결정 뒤 며칠 늦게 올라옵니다';
    } else if(hasKey && krErr){
      msg=/인증키/.test(krErr) ? '한국 기준금리 — 인증키를 다시 확인해 주세요' : '한국 기준금리를 받지 못했습니다 · 이유는 금리 카드 아래에';
    } else if(okN){
      msg='✅ 기준금리를 새로 받았습니다'+(errs.length?' ('+errs.join('·')+' 실패)':'');
    } else {
      msg='기준금리를 불러오지 못했습니다 · 이유는 금리 카드 아래에';
    }
    fmpToast(msg, (bits.length || (hasKey ? !krErr : okN)) ? 'ok' : 'out');
  }
}
window.__polRefresh=polRefresh;
/* 진입할 때(그리고 매크로를 보는 동안 5분마다) — 미국은 6시간, 한국은 3시간이 지났으면 다시 묻는다 (따로 본다) */
function polMaybeRefresh(){
  var P=polLoad(), now=Date.now();
  var usAge = (P.us && P.us.at) ? now-P.us.at : Infinity;
  var usOld = usAge > 6*3600000 || (!!polFomcDue(P, now) && usAge > 20*60000);   /* 2026-12-14: FOMC 결정 뒤 4일은 20분마다 */
  var krOld = !!polEcosKey() && (!(P.kr && P.kr.at) || now-P.kr.at > 3*3600000);
  /* 2026-12-14 (§0-AW): 한국은행 발표는 키 없이 — 3시간마다, 금통위 결정일 오전 9시 50분 ~ 오후 6시에는 20분마다(실패해도 시각을 남긴다) */
  var bokAge = now-(P.krbTry||0);
  var bokOld = bokAge > 3*3600000 || (!!polKRDue(P, now) && bokAge > 20*60000);
  if(usOld || krOld || bokOld) polRefresh(false);
}

/* 날짜 — ECOS 는 일별 '20261123' · 월별 '202610', 뉴욕 연은 · FRED 는 '2026-11-25' */
function polD8(s){ s=String(s||'').replace(/[^0-9]/g,''); if(s.length===6) return s+'31'; return s.slice(0,8); }
function polDTxt(s){
  s=String(s||'').replace(/[^0-9]/g,'');
  if(s.length>=8) return (+s.slice(4,6))+'/'+(+s.slice(6,8));
  if(s.length===6) return s.slice(0,4)+'.'+s.slice(4,6)+' 월별';
  return s||'?';
}
/* 자료 날짜가 오늘보다 2일 넘게 이르면 '늦게 올라온다' 안내 */
function polStale(o){
  if(!o || !o.date) return false;
  var d=polD8(o.date); if(d.length<8) return false;
  var dt=new Date(+d.slice(0,4), +d.slice(4,6)-1, +d.slice(6,8));
  return (Date.now()-dt.getTime()) > 2.5*86400000;
}
/* 직접 넣은 한국 금리 — ECOS 자료가 그 결정일보다 이르면 이것을 보여 준다 */
function polKROver(P){
  P=P||polLoad();
  var o=P.krOver; if(!o || o.v==null || !o.date) return null;
  if(P.kr && P.kr.date && polD8(P.kr.date) >= polD8(o.date)) return null;
  if(P.krb && P.krb.date && polD8(P.krb.date) >= polD8(o.date)) return null;   /* 2026-12-14: 한국은행 발표가 그날 이후면 */
  return o;
}

/* 표시용 문자열 — 직접 넣은 결정(ECOS 가 아직 못 따라온 동안) > 자동값 > 예전 수동값 > 내장 기본값 */
function polUSTxt(){
  var P=polLoad();
  if(P.us && P.us.hi!=null){
    var u=P.us, f=polUSFomcOf(u), sub;
    if(u.src==='FOMC') sub='Fed Funds · '+polDTxt(u.date)+' FOMC '+polActTxt(u.act)+(u.from?' · '+polDTxt(u.from)+'부터':'')+' · '+polAgo(u.at);
    else { var ud0=polUSDec(P); sub='Fed Funds · '+(u.date?polDTxt(u.date)+' · ':'')+((ud0.state==='known' && (ud0.act==='raise'||ud0.act==='lower'||ud0.act==='hold'))?polDTxt(ud0.date)+' FOMC '+(ud0.act==='hold'?'동결':polActTxt(ud0.act).replace(' 결정',''))+' 반영 · ':'')+polAgo(u.at); }
    return { txt:u.lo.toFixed(2)+'–'+u.hi.toFixed(2)+'%', sub:sub, live:true, chgHtml:polUSChgHTML(u) };
  }
  if(P.us && P.us.eff!=null) return { txt:P.us.eff.toFixed(2)+'%', sub:'Fed Funds 실효 · '+polAgo(P.us.at), live:true };
  var m=(P.manual&&P.manual.us||'').trim();
  if(m) return { txt:m, sub:'Fed Funds · 직접 입력', live:false };
  return { txt:'3.50–3.75%', sub:'Fed Funds · 참고값', live:false };
}
function polKRTxt(){
  var P=polLoad(), o=polKROver(P);
  if(o) return { txt:(+o.v).toFixed(2)+'%', sub:'BOK Base · '+polDTxt(o.date)+' 결정 · 직접 넣음 (한국은행 통계에 들어오면 자동으로 바뀜)', live:true, over:true };
  var b=polKRbNewer(P), kd=polKRDec(P);
  if(b){
    var bs = kd.state==='known' ? (kd.act==='hold' ? polDTxt(kd.date)+' 금통위 동결 결정' : polDTxt(b.date)+' 금통위 '+polActTxt(b.act))
           : kd.state==='pending' ? '오늘 금통위 · 발표 기다리는 중'
           : polDTxt(b.date)+(b.act==='raise'?' 인상':b.act==='lower'?' 인하':' 변경')+' 이후';
    return { txt:(+b.v).toFixed(2)+'%', sub:'BOK Base · '+bs+' · '+polAgo(b.at), live:true, chgHtml:polDecHTML(kd, '금통위') };
  }
  if(P.kr && P.kr.v!=null){
    var same = kd.state==='pending' || (kd.state==='known' && (kd.v==null || Math.abs(+kd.v-P.kr.v)<1e-9));
    var ks = (kd.state==='known' && same) ? polDTxt(kd.date)+' 금통위 '+(kd.act==='hold'?'동결':polActTxt(kd.act).replace(' 결정',''))+' 반영 · ' : '';
    return { txt:P.kr.v.toFixed(2)+'%', sub:'BOK Base · '+polDTxt(P.kr.date)+' 자료 · '+ks+polAgo(P.kr.at), live:true, chgHtml:same?polDecHTML(kd, '금통위'):'' };
  }
  var m=(P.manual&&P.manual.kr||'').trim();
  if(m) return { txt:(/%$/.test(m)?m:m+'%'), sub:'BOK Base · 직접 입력', live:false };
  return { txt:'3.25%', sub:'BOK Base · 참고값 (2026.11.26 인상 반영)', live:false };
}
function polAgo(ts){
  if(!ts) return '실시간';
  var s=Math.floor((Date.now()-ts)/1000);
  if(s<120) return '방금 확인';
  if(s<3600) return Math.floor(s/60)+'분 전 확인';
  if(s<86400) return Math.floor(s/3600)+'시간 전 확인';
  return Math.floor(s/86400)+'일 전 확인';
}

/* ══════════ 미국 국채 금리 (2026-09-21 재작성) ══════════
   예전에는 프록시에 /rates 가 없으면 4.44% · 4.18% · 4.62% 라는 **고정값**이
   실시간처럼 계속 떠 있었다. 이제는 실제 값을 여러 경로로 찾고, 못 찾으면 솔직히 '—'.
     ① 프록시 /rates                (있으면 가장 정확)
     ② 프록시 /quote  ^TNX ^TYX 2YY=F  (지수가 뜨는 프록시면 거의 확실히 된다)
     ③ FMP treasury-rates           (FMP 키가 있을 때 · 일별)
     ④ FRED DGS2·DGS10·DGS30         (공용 프록시 경유 · 일별 종가)
   받은 값은 nn_yields_v1 에 남겨, 다음에 열 때 먼저 보여 주고 뒤에서 새로 받는다. */
var YLD_KEY='nn_yields_v1', yldBusy=false;
function yldLoad(){ try{ var o=JSON.parse(localStorage.getItem(YLD_KEY)||'null'); return (o&&o.y10!=null)?o:null; }catch(e){ return null; } }
function yldSave(o){ try{ localStorage.setItem(YLD_KEY, JSON.stringify(o)); }catch(e){} }
function yNum(v){ v=parseFloat(v); if(isNaN(v)||v<=0) return null; if(v>20) v=v/10; return v; }

async function fetchYields(){
  var W=(typeof workerUrl==='function')?workerUrl():'';
  function tj(u){ return fetch(u).then(function(r){ return r.ok?r.json():null; }).catch(function(){ return null; }); }
  if(W){
    var d=await tj(W+'/rates');
    if(d && yNum(d.y10)!=null) return { y2:yNum(d.y2), y10:yNum(d.y10), y30:yNum(d.y30), src:'live', via:'프록시' };
    var q=await tj(W+'/quote?us='+encodeURIComponent('^TNX,^TYX,2YY=F,^FVX'));
    var u=(q&&q.us)||{};
    function yq(s){ return u[s]?yNum(u[s].price):null; }
    if(yq('^TNX')!=null) return { y2:yq('2YY=F'), y5:yq('^FVX'), y10:yq('^TNX'), y30:yq('^TYX'), src:'live', via:'Yahoo' };
  }
  var K=(typeof fmpKey==='function')?fmpKey():'';
  if(K){
    var a=await tj('https://financialmodelingprep.com/stable/treasury-rates?apikey='+encodeURIComponent(K));
    if(Array.isArray(a)&&a.length){
      a.sort(function(x,y){ return String(y.date||'').localeCompare(String(x.date||'')); });
      var t=a[0];
      if(yNum(t.year10)!=null) return { y2:yNum(t.year2), y10:yNum(t.year10), y30:yNum(t.year30), src:'daily', via:'FMP', date:String(t.date||'') };
    }
  }
  try{
    var txt=await polFetch('https://fred.stlouisfed.org/graph/fredgraph.csv?id=DGS2,DGS10,DGS30', '/fred?id=DGS2,DGS10,DGS30', function(b){ return /^\s*(observation_date|DATE)\s*,/i.test(b); });
    var lines=String(txt||'').trim().split(/\r?\n/);
    for(var i=lines.length-1;i>=1;i--){
      var c=lines[i].split(',');
      if(c.length<4) continue;
      var y10=yNum(c[2]);
      if(y10!=null) return { y2:yNum(c[1]), y10:y10, y30:yNum(c[3]), src:'daily', via:'FRED', date:(c[0]||'').trim() };
    }
  }catch(e){}
  return null;
}

function yldSub(tag, o){
  if(!o) return tag+(yldBusy?' · 불러오는 중':' · 연결 필요');
  if(o.src==='live'){
    var s=Math.floor((Date.now()-(o.at||0))/60000);
    return tag+' · '+(s<2?'실시간':s<60?s+'분 전':Math.floor(s/60)+'시간 전')+' ('+o.via+')';
  }
  return tag+' · '+(o.date?o.date.slice(5).replace('-','/')+' 종가':'일별')+' ('+o.via+')';
}
function yRow(label, tag, v, o){
  return tRow(label, yldSub(tag,o), 0, null, {raw: v!=null ? v.toFixed(2)+'%' : '—'});
}
function paintRates(o){
  var host=document.getElementById('ratesRows'); if(!host) return;
  var pu=polUSTxt(), pk=polKRTxt();
  var sp=(o && o.y10!=null && o.y2!=null) ? (o.y10-o.y2) : null;
  host.innerHTML=
    tRow('미국 기준금리'+polTodayPill('FOMC', polUSDec()),pu.sub,0,null,{raw:pu.txt, chgHtml:pu.chgHtml})+
    tRow('한국 기준금리'+polTodayPill('금통위', polKRDec()),pk.sub,0,null,{raw:pk.txt, chgHtml:pk.chgHtml})+
    yRow('미국 2년물','US 2Y', o&&o.y2, o)+
    yRow('미국 10년물','US 10Y', o&&o.y10, o)+
    yRow('미국 30년물','US 30Y', o&&o.y30, o)+
    tRow('장단기 스프레드','10Y−2Y'+(sp!=null?(sp<0?' · 역전':''):' · 계산 불가'),0,null,{raw: sp!=null ? (sp>=0?'+':'')+sp.toFixed(2)+'%p' : '—'});
  var tag=document.getElementById('ratesTag');
  if(tag){
    var polLive = pu.live || pk.live;
    if(o && o.src==='live'){ tag.textContent='실시간'; tag.className='live-tag'; }
    else if(o){ tag.textContent='일별 종가'; tag.className='live-tag'; }
    else if(yldBusy){ tag.textContent='불러오는 중'; tag.className='sim-tag'; }
    else { tag.textContent=polLive?'국채 금리 연결 필요':'연결 필요'; tag.className='sim-tag'; }
  }
  host.insertAdjacentHTML('beforeend', polBarHTML() + polWarnHTML());
}
/* 금리 카드 아래 한 줄 (2026-11-26) — 기준금리를 언제 받았는지 + [↻ 지금 받기] + [✎ 한국 직접 넣기]
   한국은행 통계(ECOS)는 결정 뒤 며칠 늦게 올라오므로, 결정 당일에는 직접 넣어 두면 그 값을 보여 주고
   ECOS 에 그 결정일 이후 자료가 들어오면 저절로 ECOS 값으로 돌아간다(polKROver · polRefresh 가 내려놓는다). */
var polEditOpen=false;
function polBarHTML(){
  var P=polLoad(), o=polKROver(P), hasKey=!!polEcosKey(), bits=[];
  var kbn=polKRbNewer(P);
  if(kbn){ var kdb=polKRDec(P), hd=(kdb.state==='known' && kdb.act==='hold' && kdb.date>String(kbn.date));   /* 동결이면 그 결정일 (§0-AX) */
    bits.push('한국 <b>'+polDTxt(hd?kdb.date:kbn.date)+'</b> 금통위'+(hd?' 동결':'')); }
  else if(P.kr && P.kr.date) bits.push('한국 <b>'+polDTxt(P.kr.date)+'</b> 자료');
  else if(!hasKey) bits.push('한국은 ECOS 키를 넣으면 자동');
  if(P.us && P.us.date) bits.push('미국 '+polDTxt(P.us.date)+(P.us.src==='FOMC'?' FOMC':''));
  if(P.check) bits.push(polAgo(P.check));
  var note='';
  if(o) note='<div class="pol-note">직접 넣은 한국 기준금리 <b>'+(+o.v).toFixed(2)+'%</b>('+polDTxt(o.date)+' 결정)를 보여 주는 중 — 한국은행 통계에 그날 이후 자료가 들어오면 저절로 그 값으로 바뀝니다. '
    +'<button type="button" class="pol-lnk" onclick="window.__polClearOver&&window.__polClearOver()">직접 넣은 값 지우기</button></div>';
  else if(P.kr && polStale(P.kr) && !kbn) note='<div class="pol-note">한국은행 통계(ECOS)는 금리 결정 뒤 며칠 늦게 올라옵니다 — 지금 받은 최신 자료가 '+polDTxt(P.kr.date)+' 것입니다. 오늘 결정이 있었다면 <b>✎ 한국 직접 넣기</b>로 먼저 넣어 두세요.</div>';
  var ed='';
  if(polEditOpen){
    var cur=o ? (+o.v) : (P.kr && P.kr.v!=null ? P.kr.v : parseFloat(polKRTxt().txt));
    var t=new Date(), td=t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');
    ed='<div class="pol-edit" role="group" aria-label="한국 기준금리 직접 넣기">'
      +'<label>한국 기준금리 <input id="polOvV" type="number" inputmode="decimal" step="0.25" min="0" max="25" value="'+(isNaN(cur)?'':cur.toFixed(2))+'"> %</label>'
      +'<label>결정일 <input id="polOvD" type="date" value="'+(o?(o.date.slice(0,4)+'-'+o.date.slice(4,6)+'-'+o.date.slice(6,8)):td)+'"></label>'
      +'<button type="button" class="pol-btn pri" onclick="window.__polSaveOver&&window.__polSaveOver()">넣기</button>'
      +'<button type="button" class="pol-btn" onclick="window.__polEdit&&window.__polEdit(false)">취소</button></div>';
  }
  return polNextHTML()+'<div class="pol-bar"><span class="pol-bar-t">기준금리 · '+(bits.join(' · ')||'아직 받지 않음')+'</span>'
    +'<span class="pol-bar-a"><button type="button" class="pol-btn" id="polNow"'+(polBusy?' disabled aria-busy="true"':'')+' onclick="window.__polRefresh&&window.__polRefresh(true)">'
    +(polBusy?'<i class="pol-spin" aria-hidden="true"></i>받는 중…':'↻ 지금 받기')+'</button>'
    +'<button type="button" class="pol-btn" onclick="window.__polEdit&&window.__polEdit()" aria-expanded="'+(polEditOpen?'true':'false')+'">✎ 한국 직접 넣기</button></span></div>'
    +ed+note;
}
window.__polEdit=function(v){
  polEditOpen = (v===undefined) ? !polEditOpen : !!v;
  paintRates(yldLoad());
  if(polEditOpen) setTimeout(function(){ var i=document.getElementById('polOvV'); if(i){ try{ i.focus(); i.select(); }catch(e){} } }, 30);
};
window.__polSaveOver=function(){
  var vi=document.getElementById('polOvV'), di=document.getElementById('polOvD');
  var v=parseFloat(vi && vi.value), d=String((di && di.value)||'').replace(/[^0-9]/g,'');
  if(isNaN(v) || v<0 || v>25){ if(typeof fmpToast==='function') fmpToast('금리를 숫자로 넣어 주세요 (예: 3.25)','out'); return; }
  if(!/^\d{8}$/.test(d)){ if(typeof fmpToast==='function') fmpToast('결정일을 골라 주세요','out'); return; }
  var P=polLoad(); P.krOver={ v:Math.round(v*100)/100, date:d, at:Date.now() };
  if(P.kr && P.kr.date && polD8(P.kr.date) >= d){ delete P.krOver; }
  polSave(P); polEditOpen=false; paintRates(yldLoad());
  if(typeof fmpToast==='function'){
    if(P.krOver) fmpToast('✅ 한국 기준금리 '+v.toFixed(2)+'% ('+polDTxt(d)+' 결정)를 넣었습니다 · 한국은행 통계에 들어오면 저절로 바뀝니다','ok');
    else fmpToast('한국은행 통계에 이미 그날 이후 자료가 있어 그 값을 그대로 보여 줍니다','out');
  }
};
window.__polClearOver=function(){ var P=polLoad(); delete P.krOver; polSave(P); paintRates(yldLoad()); };
/* 기준금리를 못 받았을 때 카드 아래에 붙는 안내 — 예전엔 10px·흐린 빨강이라 안 보였다 */
function polWarnHTML(){
  if(polBusy) return '';   /* 받는 중은 아래 한 줄의 [받는 중…] 단추가 보여 준다 (2026-11-26) */
  var e=polErr||{}, lines=[];
  if(e.us){
    lines.push('<li><b>미국</b> — 뉴욕 연은 · FRED · 연준 FOMC 성명 어디에도 닿지 못했습니다. '
      + '<span>worker.js 를 v18 로 바꾸면 가장 확실합니다(FMP 키가 있으면 실효금리로 대신).</span></li>');
  }
  if(e.kr){
    var why = /인증키/.test(e.kr) ? '인증키가 올바르지 않다고 합니다. 한국은행에서 받은 키를 다시 확인해 주세요.'
            : /ECOS INFO|자료가 비어/.test(e.kr) ? '한국은행 서버에는 닿았지만 기준금리 자료가 돌아오지 않았습니다.'
            : '한국은행 서버에 닿지 못했습니다(중간 프록시가 막힘).';
    lines.push('<li><b>한국</b> — ' + why
      + (/인증키/.test(e.kr) ? '' : ' <span>프록시(Worker)에 <code>/ecos</code> 를 추가하면 가장 확실합니다.</span>') + '</li>');
  }
  if(!lines.length) return '';
  /* 2026-12-14: 한국은 한국은행 발표로 받았고 ECOS 키만 문제면 — '참고값'이 아니다 */
  var head = (!e.us && e.kr && polLoad().krb) ? '⚠ 한국은행 ECOS 인증키를 다시 확인해 주세요 — 지금 한국 기준금리는 <b>한국은행 발표</b>(기준금리 추이)에서 받은 값입니다'
                                             : '⚠ 기준금리를 실제 값으로 받지 못했습니다 — 지금 보이는 건 <b>참고값</b>입니다';
  return '<div class="rt-warn"><div class="rt-warn-h">'+head
    + '<button type="button" class="rt-retry" onclick="window.__polRefresh&&window.__polRefresh(true)">다시 시도</button></div>'
    + '<ul>' + lines.join('') + '</ul></div>';
}
(function(){
  if(document.getElementById('nnRtWarnCss')) return;
  var st=document.createElement('style'); st.id='nnRtWarnCss';
  st.textContent=[
    '.rt-warn{margin:14px 0 4px;padding:12px 14px;border-radius:10px;font-family:Pretendard,sans-serif;',
    '  background:rgba(255,140,40,.10);border:1px solid rgba(255,150,60,.45);color:rgba(255,236,215,.95)}',
    '.rt-warn-h{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:12.5px;font-weight:700;line-height:1.5}',
    '.rt-warn-h b{color:#ffb347}',
    '.rt-retry{margin-left:auto;cursor:pointer;font-family:inherit;font-size:11.5px;font-weight:700;padding:5px 12px;',
    '  border-radius:999px;border:1px solid rgba(255,160,70,.7);background:rgba(255,140,40,.18);color:#ffd4a3}',
    '.rt-retry:hover{background:rgba(255,140,40,.32);color:#fff}',
    '.rt-warn ul{margin:8px 0 0;padding-left:18px}',
    '.rt-warn li{font-size:12px;line-height:1.65;color:rgba(255,236,215,.9);margin-top:3px}',
    '.rt-warn li b{color:#fff}',
    '.rt-warn li span{color:rgba(255,236,215,.62)}',
    '.rt-warn code{font-size:11px;padding:1px 5px;border-radius:4px;background:rgba(0,0,0,.35);color:#ffd4a3}',
    '.rt-busy{background:rgba(255,255,255,.05);border-color:rgba(255,255,255,.15)}',
    /* 2026-11-26 기준금리 한 줄 · 직접 넣기 */
    '.pol-bar{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;margin:12px 0 2px;padding:9px 0 0;border-top:1px dashed rgba(255,255,255,.12);font-family:Pretendard,sans-serif}',
    '.pol-bar-t{flex:1 1 220px;min-width:0;font-size:12px;line-height:1.55;color:rgba(240,237,230,.6)}',
    '.pol-bar-t b{color:rgba(240,237,230,.9);font-weight:700}',
    '.pol-bar-a{display:inline-flex;gap:6px;flex-wrap:wrap}',
    '.pol-btn{cursor:pointer;font-family:inherit;font-size:12px;font-weight:700;padding:6px 12px;border-radius:999px;border:1px solid rgba(232,196,126,.55);',
    '  background:rgba(232,196,126,.08);color:#e8c47e;white-space:nowrap;display:inline-flex;align-items:center;gap:6px;transition:background .15s,color .15s}',
    '.pol-btn:hover{background:rgba(232,196,126,.2);color:#fff}',
    '.pol-btn[disabled]{cursor:default;opacity:.75}',
    '.pol-btn.pri{background:#e8c47e;color:#14120f}.pol-btn.pri:hover{background:#f3d79a;color:#14120f}',
    '.pol-spin{width:11px;height:11px;border-radius:50%;border:2px solid rgba(232,196,126,.3);border-top-color:#e8c47e;animation:polRot .8s linear infinite}',
    '@keyframes polRot{to{transform:rotate(360deg)}}',
    '@media (prefers-reduced-motion:reduce){.pol-spin{animation:none}}',
    '.pol-edit{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;margin-top:10px;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,.04);border:1px solid rgba(232,196,126,.35);font-family:Pretendard,sans-serif;font-size:12.5px;color:rgba(240,237,230,.85)}',
    '.pol-edit label{display:inline-flex;align-items:center;gap:6px}',
    '.pol-edit input{font-family:inherit;font-size:13px;padding:6px 8px;border-radius:7px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.35);color:#fff;color-scheme:dark}',
    '.pol-edit input[type=number]{width:84px}',
    '.pol-note{margin-top:8px;font-family:Pretendard,sans-serif;font-size:11.5px;line-height:1.6;color:rgba(240,237,230,.58)}',
    '.pol-note b{color:#e8c47e}',
    '.pol-lnk{cursor:pointer;background:none;border:0;padding:0;font:inherit;font-weight:700;color:#e8c47e;text-decoration:underline}',
    /* 2026-12-14 (§0-AX) 오늘 결정 · 발표 전 · 동결 · 다음 결정 · 홈 브리핑 한 줄 */
    '.pol-today{display:inline-flex;align-items:center;margin-left:7px;padding:1px 7px;border-radius:999px;font:700 10.5px/1.45 Pretendard,sans-serif;font-style:normal;letter-spacing:.02em;',
    '  color:#1a1306;background:linear-gradient(180deg,#f6dfa6,#d9b066);box-shadow:0 0 10px -2px rgba(232,196,126,.85);vertical-align:1px;white-space:nowrap}',
    '.pol-wait .t-chg-badge{color:#f3d79e;background:rgba(232,196,126,.12);border:1px solid rgba(232,196,126,.45)}',
    '.pol-hold .t-chg-badge{color:rgba(240,237,230,.82);background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.22)}',
    '.pol-next{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;margin:12px 0 0;font-family:Pretendard,sans-serif;font-size:12px;line-height:1.6;color:rgba(240,237,230,.62)}',
    '.pol-next-l{font-weight:700;color:#e8c47e;letter-spacing:.02em}',
    '.pol-nx b{color:rgba(240,237,230,.92);font-weight:700}',
    '.pol-nx .pol-today{margin:0 2px 0 0}',
    '.pol-sep{color:rgba(240,237,230,.3)}',
    '.dd-rate{display:flex;flex-direction:column;gap:6px;margin:2px 0 10px}',
    '.dd-rate[hidden]{display:none}',
    '.dd-rate-l{font-family:Pretendard,sans-serif;font-size:13.5px;font-weight:500;line-height:1.55;padding:7px 12px;border-radius:10px;border:1px solid rgba(232,196,126,.42);background:rgba(232,196,126,.09);color:rgba(245,242,235,.92)}',
    '.dd-rate-l b{color:#fff;font-weight:700}',
    '.dd-rate-l.up b{color:#5fd88a}.dd-rate-l.dn b{color:#ff6b6b}.dd-rate-l.wait{border-style:dashed;color:rgba(243,220,166,.9)}',
    'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .dd-rate-l{background:rgba(201,169,110,.12);border-color:rgba(150,110,40,.38);color:var(--lp-ink2,#3a342a)}',
    'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .dd-rate-l b{color:var(--lp-ink,#1d1a14)}',
    'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .dd-rate-l.up b{color:#1e8a4c}html.nn-bgmode-hero:not(.nn-bgscroll-dark) .dd-rate-l.dn b{color:#c0392b}',
    'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .dd-rate-l.wait{color:#7a5a17}',
    /* 휴대폰(≤768px): 넓은 카드의 'span 12'(nn-style.css) 때문에 생긴 빈 열에 금리 · 환율 같은 좁은 카드 넷이 45px 폭으로 끼던 것 — 모든 카드 한 줄 전체 */
    '@media (max-width:768px){#page-macro .macro-grid>.macro-card{grid-column:1/-1!important;min-width:0}}',
    /* 금리 칸 아래 글이 길면(좁은 화면) 오른쪽 값 · 배지 밑으로 겹치지 않고 다음 줄로 */
    '#ratesRows .t-left{flex:1 1 auto}#ratesRows .t-left>div{min-width:0}#ratesRows .t-sub{white-space:normal;word-break:keep-all;overflow-wrap:anywhere}'
  ].join('');
  document.head.appendChild(st);
})();
function renderRates(){
  var cached=yldLoad();
  paintRates(cached);
  if(yldBusy) return;
  /* 실시간 값은 2분, 일별 값은 30분 안이면 다시 받지 않는다 */
  if(cached && Date.now()-(cached.at||0) < (cached.src==='live'?120000:1800000)) return;
  yldBusy=true;
  fetchYields().then(function(o){
    yldBusy=false;
    if(o){ o.at=Date.now(); yldSave(o); }
    paintRates(o||cached);
    if(typeof renderSummary==='function'){ try{ var e=document.getElementById('sm-us10'); if(e){ var y=o||cached; setSmYield(y); } }catch(x){} }
  });
}
/* 예전 이름 — 커맨드 팔레트 '매크로 데이터 새로고침' 이 부른다. 캐시를 무시하고 새로 받는다 */
function renderRatesWorker(){ var c=yldLoad(); if(c){ c.at=0; yldSave(c); } renderRates(); }
/* 매크로 탭을 보고 있는 동안 5분마다 금리를 새로 받는다 */
setInterval(function(){
  var pg=document.getElementById('page-macro');
  if(pg && pg.classList.contains('active') && !document.hidden){ renderRates(); if(typeof polMaybeRefresh==='function') polMaybeRefresh(); }   /* 2026-11-26: 기준금리도 (미국 6시간 · 한국 3시간 지났으면) */
}, 300000);

function setSmYield(y){
  var a=document.getElementById('sm-us10'), b=document.getElementById('sm-us2');
  if(a) a.innerHTML = (y&&y.y10!=null) ? y.y10.toFixed(2)+'%' : '—';
  if(b) b.innerHTML = (y&&y.y2!=null) ? y.y2.toFixed(2)+'%' : '—';
}

function renderSummary(vix,fng,dxy){
  function setSm(id,val){ var e=$id(id); if(e) e.innerHTML=val; }
  setSm('sm-vix', vix?vix.toFixed(2):'—');
  setSm('sm-fng', (fng||'—')+' <span class="sm-chg t-neu">/100</span>');
  setSm('sm-dxy', dxy?dxy.toFixed(2):'—');
  /* 예전엔 4.44·4.18 에 난수를 섞은 가짜 값이었다 — 받은 금리를 쓰고, 없으면 '—' */
  setSmYield(yldLoad());
  setSm('sm-krw', '₩'+fmt(krwRate,1));
}

/* ══ 세계 시총 TOP 30 — 받기 · 그리기 (2026-12-24 다시 짬 · §0-BX) ══
   ① Worker /yq (야후 — 가격 · 시총 · 환율, 한 번에 50개까지라 두 번) ② FMP 키 (Worker 가 없을 때 · 미국 상장사만)
   ③ 마지막으로 받아 둔 값 + 까닭 한 줄. 5분 안에 받은 것이 있으면 다시 받지 않는다([새로고침]은 바로). */
var megaAt=0;
function paintStocks(why, at){
  var host=document.getElementById('stockRows'), tag=$id('stockTag'); if(!host) return;
  var h=why?mkNote(why, at):'';
  for(var i=0;i<MEGACAPS.length;i++){ var m=MEGACAPS[i]; h+=stockRow(m, m.p, m.lastChg); }
  host.innerHTML=h;
  if(!tag) return;
  if(!MEGACAPS.length){ tag.textContent='받지 못함'; tag.className='sim-tag'; return; }
  /* 꼬리표는 30곳 대부분이 있는 미국 장 기준 */
  var us=MEGACAPS.filter(function(m){ return !m.lp; })[0];
  var w=(why||!us||!us.t)?null:mkWhen({t:us.t});
  tag.textContent=w?(w.k==='open'?'미국 장중':'미국 '+w.txt):(why?'받아 둔 값':'최근 시세'); tag.className=(w&&w.k==='open')?'live-tag':'end-tag';
}
async function fetchStocks(force){
  if(window.__stockFetching) return;
  var c=mkLoad('mega');
  if(!MEGACAPS.length && c && Array.isArray(c.d) && c.d.length){ MEGACAPS=c.d; megaAt=c.at; paintStocks(); }
  if(!force && MEGACAPS.length && Date.now()-megaAt<300000){ paintStocks(); return; }
  window.__stockFetching=true;
  try{
    var syms=[], fx=[], k; MEGA_POOL.forEach(function(m){ syms.push(m.y||m.s); if(m.h) syms.push(m.h); });
    for(k in MEGA_FX) fx.push(MEGA_FX[k]);
    syms=fx.concat(syms);
    var rs=await Promise.all([mkGet('/yq?s='+encodeURIComponent(syms.slice(0,50).join(','))), mkGet('/yq?s='+encodeURIComponent(syms.slice(50).join(',')))]);
    var why='', q={}, bad=rs.filter(function(r){ return !(r.d && r.d.ok && r.d.data); })[0];
    if(bad) why=bad.why||MK_WHY.empty;
    else { rs.forEach(function(r){ for(var y in r.d.data) q[y]=r.d.data[y]; }); var L=megaRank(q); if(L){ MEGACAPS=L; } else why=MK_WHY.empty; }
    if(why && fmpKey() && !MEGACAPS.length){
      var qm=await fmpQuote(MEGA_POOL.filter(function(m){ return !m.y || m.y==='BRK-B'; }).slice(0,45).map(function(m){ return m.y||m.s; }));
      if(qm){
        var F=MEGA_POOL.map(function(m){ var o=qm[m.y||m.s]; return (o && o.price>0 && o.mcap>0) ? {s:m.s,n:m.n,dom:m.dom,ctry:m.ctry,p:o.price,mc:o.mcap,lastChg:o.chg,t:o.t||0,lp:''} : null; })
          .filter(Boolean).sort(function(a,b){ return b.mc-a.mc; }).slice(0,30);
        if(F.length>=20){ F.forEach(function(m,i){ m.rk=i+1; }); MEGACAPS=F; megaAt=Date.now(); paintStocks('중계 서버 없이 FMP 로 받아 미국에 상장한 회사만 순위에 있습니다'); return; }
      }
    }
    if(!why){ megaAt=Date.now(); mkSave('mega', MEGACAPS); }
    paintStocks(why, MEGACAPS.length?megaAt:0);
  }catch(e){ paintStocks(MK_WHY.empty, MEGACAPS.length?megaAt:0); }
  finally{ window.__stockFetching=false; }
}

/* ══ FMP 실시간 데이터 (지수·원자재·주식) — RESEARCH 탭과 키 공유 ══ */
function fmpKey(){ try{ return (localStorage.getItem('nn_fmp_key')||'').trim(); }catch(e){ return ''; } }

/* FMP 지수 심볼 (^ 접두) */
/* 지수 ETF (FMP 무료로 실제 값 조회 가능 — 지수 자체는 유료라 ETF로 대체) */
var FMP_INDICES=[
  {s:'SPY',k:'S&P 500',sub:'SPY ETF'},{s:'QQQ',k:'나스닥 100',sub:'QQQ ETF'},
  {s:'DIA',k:'다우존스',sub:'DIA ETF'},{s:'IWM',k:'러셀2000',sub:'IWM ETF'},
  {s:'SOXX',k:'반도체',sub:'SOXX ETF'},{s:'EWY',k:'한국 MSCI',sub:'EWY ETF'},
  {s:'EWJ',k:'일본 MSCI',sub:'EWJ ETF'},{s:'MCHI',k:'중국 MSCI',sub:'MCHI ETF'},
  {s:'EWG',k:'독일 MSCI',sub:'EWG ETF'},{s:'EWU',k:'영국 MSCI',sub:'EWU ETF'}
];
/* Worker 프록시용 실제 지수 심볼 (Yahoo v8 — ETF 근사가 아닌 진짜 지수) */
var WK_INDICES=[
  {s:'^GSPC',k:'S&P 500',sub:'미국 대형주'},
  {s:'^IXIC',k:'나스닥 종합',sub:'미국 기술주'},
  {s:'^DJI',k:'다우존스',sub:'미국 우량주 30'},
  {s:'^RUT',k:'러셀 2000',sub:'미국 중소형주'},
  {s:'^SOX',k:'필라델피아 반도체',sub:'반도체 지수'},
  {s:'^N225',k:'닛케이 225',sub:'일본'},
  {s:'^HSI',k:'항셍',sub:'홍콩'},
  {s:'^GDAXI',k:'DAX 40',sub:'독일'},
  {s:'^FTSE',k:'FTSE 100',sub:'영국'}
];
/* 지수 — 한국(네이버)과 세계(야후)를 한 번에 받아 한 번에 그린다 (2026-12-24: 줄마다 '장중' 또는 '12/23 종가') */
function paintIndices(d, why, at){
  var host=$id('indexRows'), tag=$id('idxTag'); if(!host) return false;
  var us=(d&&d.us)||{}, kr=(d&&d.kr)||{}, h='', L=[];
  function sub(s,w){ return s+(w.txt?' · '+w.txt:''); }
  [['kospi','KOSPI','한국'],['kosdaq','KOSDAQ','한국 성장주']].forEach(function(r){
    var o=kr[r[0]]; if(!o || !(o.price>0)) return;
    var w=mkWhen(o); L.push(w); h+=tRow(r[1], sub(r[2],w), 0, (o.chg==null?null:o.chg), {raw:fmt(o.price,2)});
  });
  WK_INDICES.forEach(function(ix){
    var o=us[ix.s]; if(!o || !(o.price>0)) return;
    var w=mkWhen(o); L.push(w); h+=tRow(ix.k, sub(ix.sub,w), 0, (o.chg==null?null:o.chg), {raw:fmt(o.price,2)});
  });
  if(!h) return false;
  host.innerHTML=(why?mkNote(why, at):'')+h;
  if(tag){ var g=why?{t:'받아 둔 값',c:'end-tag'}:mkTag(L); tag.textContent=g.t; tag.className=g.c; }
  return true;
}
var idxWhy='';
async function renderIndicesWorker(){
  idxWhy='';
  try{
    var rs=await Promise.all([mkGet('/quote?us='+encodeURIComponent(WK_INDICES.map(function(x){return x.s;}).join(','))), mkGet('/kr')]);
    var d={us:(rs[0].d&&rs[0].d.us)||{}, kr:rs[1].d||{}};
    if(paintIndices(d)){ mkSave('idx', d); return true; }
    idxWhy=rs[0].why||rs[1].why||MK_WHY.empty;
  }catch(e){ idxWhy=MK_WHY.empty; }
  return false;
}
/* FMP 원자재 심볼 */
/* 원자재 ETF (FMP 무료로 실제 값 조회 가능 — 원자재 직접 시세는 유료) */
var FMP_COMM=[
  {s:'GLD',k:'금 Gold',sub:'GLD ETF',dec:2},{s:'SLV',k:'은 Silver',sub:'SLV ETF',dec:2},
  {s:'USO',k:'WTI 원유',sub:'USO ETF',dec:2},{s:'UNG',k:'천연가스',sub:'UNG ETF',dec:2},
  {s:'CPER',k:'구리 Copper',sub:'CPER ETF',dec:2}
];

/* FMP 응답 정규화 (stable/legacy 필드 차이 흡수) */
function fmpNorm(o){
  if(!o) return null;
  var price=(o.price!=null)?o.price:(o.close!=null?o.close:null);
  var chg=(o.changePercentage!=null)?o.changePercentage:((o.changesPercentage!=null)?o.changesPercentage:0);
  return { symbol:o.symbol, price:price, chg:(typeof chg==='number'?chg:parseFloat(chg)||0), mcap:+o.marketCap||0, t:+o.timestamp||0 };
}
/* FMP quote 조회 — Stable API 개별 병렬 호출 (무료 플랜 확실 동작) */
async function fmpQuote(symbols){
  var K=fmpKey(); if(!K) return null;
  try{
    var results=await Promise.all(symbols.map(function(s){
      return fetch('https://financialmodelingprep.com/stable/quote?symbol='+encodeURIComponent(s)+'&apikey='+K)
        .then(function(r){ return r.ok?r.json():null; })
        .then(function(d){ if(Array.isArray(d)&&d[0]) return fmpNorm(d[0]); if(d&&d.symbol) return fmpNorm(d); return null; })
        .catch(function(){ return null; });
    }));
    var map={}, any=false;
    results.forEach(function(n){ if(n&&n.symbol){ map[n.symbol]=n; any=true; } });
    return any?map:null;
  }catch(e){ return null; }
}

/* ── KR 실시간·뉴스 프록시 (Cloudflare Worker) ── */
function workerUrl(){ try{ return (localStorage.getItem('nn_worker_url')||'').trim().replace(/\/+$/,''); }catch(e){ return ''; } }
async function renderNews(){
  var host=$id('newsRows'), tag=$id('newsTag'); if(!host) return;
  var W=workerUrl();
  if(!W){ host.innerHTML='<div class="news-empty">위 통합 패널에 프록시 주소를 입력하면 실시간 경제 뉴스가 표시됩니다.</div>'; if(tag){tag.textContent='프록시 필요';tag.className='sim-tag';} return; }
  try{
    var r=await fetch(W+'/news'); if(!r.ok) throw 0;
    var items=await r.json();
    if(!Array.isArray(items)||!items.length) throw 0;
    host.innerHTML=items.slice(0,10).map(function(n){
      var t=''; try{ var dt=new Date(n.pub); if(!isNaN(dt)) t=('0'+dt.getHours()).slice(-2)+':'+('0'+dt.getMinutes()).slice(-2); }catch(e){}
      var ttl=String(n.title||'').replace(/&/g,'&amp;').replace(/</g,'&lt;');
      return '<a class="news-row" href="'+String(n.link||'#').replace(/"/g,'&quot;')+'" target="_blank" rel="noopener">'
        +'<span class="news-src">'+String(n.src||'').replace(/</g,'&lt;')+'</span>'
        +'<span class="news-title">'+ttl+'</span>'
        +'<span class="news-time">'+t+'</span></a>';
    }).join('');
    if(tag){ tag.textContent='실시간'; tag.className='live-tag'; }
  }catch(e){ host.innerHTML='<div class="news-empty">뉴스를 불러오지 못했습니다 · '+(navigator.onLine===false?MK_WHY.off:'중계 서버나 언론사가 지금 답하지 않습니다. 잠시 뒤 다시 받습니다')+'</div>'; if(tag){tag.textContent='연결 실패';tag.className='sim-tag';} }
}
/* 지수 전용 조회 (stable/index-quote — 일반 quote와 엔드포인트 다름) */

/* 지수: FMP 실제 값 (항목별 유효성 검증 — 못 믿을 값은 참고값 표시) */
async function renderIndicesFMP(){
  if(await renderIndicesWorker()) return; /* Worker 실제 지수 우선 (FMP 한도 절약) */
  var tag=$id('idxTag'), c=mkLoad('idx');
  if(c && paintIndices(c.d, idxWhy, c.at)) return;   /* 받아 둔 값 + 까닭 */
  var map=await fmpQuote(FMP_INDICES.map(function(x){return x.s;}));
  if(!map){ mkBlank('indexRows','idxTag',[['KOSPI','한국'],['KOSDAQ','한국 성장주']].concat(WK_INDICES.map(function(x){ return [x.k,x.sub]; })), idxWhy||MK_WHY.empty); return; }
  var html='', liveCount=0;
  for(var i=0;i<FMP_INDICES.length;i++){
    var ix=FMP_INDICES[i], o=map[ix.s], valid=o && o.price>0;
    html+=tRow(ix.k,ix.sub,0,valid?(o.chg||0):null,{raw:valid?fmt(o.price,2):'—'});
    if(valid) liveCount++;
  }
  $id('indexRows').innerHTML=html;
  if(tag){ tag.textContent='ETF 값으로 대신'; tag.className='end-tag'; }
}

/* 원자재: FMP 실제 값 (항목별 유효성 검증) */
var COMM_ROWS=[['gold','금 Gold','선물 · $/온스',2],['silver','은 Silver','선물 · $/온스',2],['wti','WTI 원유','선물 · $/배럴',2],['natgas','천연가스','선물 · $/MMBtu',3],['copper','구리 Copper','선물 · $/파운드',3]];
function paintComm(d, why, at){
  var host=$id('commRows'), tag=$id('commTag'), h='', L=[]; if(!host || !d) return false;
  COMM_ROWS.forEach(function(r){
    var o=d[r[0]]; if(!o || !(o.price>0)) return;
    var w=mkWhen(o); L.push(w);
    h+=tRow(r[1], r[2]+(w.txt?' · '+w.txt:''), o.price, (o.chg==null?null:o.chg), {dec:r[3]});
  });
  if(!h) return false;
  host.innerHTML=(why?mkNote(why, at):'')+h;
  if(tag){ var g=why?{t:'받아 둔 값',c:'end-tag'}:mkTag(L); tag.textContent='선물 · '+g.t; tag.className=g.c; }
  return true;
}
async function renderCommoditiesFMP(){
  /* 1순위: Worker 선물가격 (금·은·WTI·천연가스·구리) — 예전에는 금 · 은에 '현물'이라고 적혀 있었다 */
  var r=await mkGet('/comm');
  if(r.d && paintComm(r.d)){ mkSave('comm', r.d); return; }
  var why=r.why||MK_WHY.empty, c=mkLoad('comm');
  if(c && paintComm(c.d, why, c.at)) return;
  /* 2순위: FMP ETF 값 */
  var map=await fmpQuote(FMP_COMM.map(function(x){return x.s;}));
  if(!map){ mkBlank('commRows','commTag',COMM_ROWS.map(function(x){ return [x[1],x[2]]; }), why); return; }
  $id('commRows').innerHTML=FMP_COMM.map(function(x){
    var o=map[x.s], ok=o && o.price>0;
    return ok ? tRow(x.k,x.sub,o.price,(o.chg||0),{dec:x.dec}) : tRow(x.k,x.sub,0,null,{raw:'—'});
  }).join('');
  var ct=$id('commTag'); if(ct){ct.textContent='ETF 값으로 대신';ct.className='end-tag';}
}

/* ══ MACRO 환율 칸 그리기 — 값과 전일 대비는 '환율 한 곳(__nnFx)'의 것 그대로 (2026-12-20) ══
   전일 대비를 모르면 0.00% 대신 '—' (chgHtml 이 null 을 '—'로 그린다) */
function paintFx(fx){
  var host=document.getElementById('fxRows');
  var P=fx&&fx.pairs; if(!host||!P||!P.usdkrw||!(P.usdkrw.p>0)) return false;
  krwRate=P.usdkrw.p;
  function row(k,lb,sub,dec){
    var o=P[k]; if(!o||!(o.p>0)) return '';
    return tRow(lb,sub,0,(o.c==null?null:o.c),{raw:fmt(o.p,dec)});
  }
  var src=P.usdkrw.src, note=src==='ecb'?'유럽중앙은행 기준 · 하루 1번':(src==='er'?'하루 1번 갱신 · 전일 대비 없음':'');
  host.innerHTML=
    row('usdkrw','USD/KRW','달러/원',1)+
    row('eurkrw','EUR/KRW','유로/원',1)+
    row('jpykrw','JPY/KRW','100엔/원',2)+
    row('cnykrw','CNY/KRW','위안/원',1)+
    row('eurusd','EUR/USD','유로/달러',4)+
    row('usdjpy','USD/JPY','달러/엔',2)+
    (note?'<div class="t-sub" style="margin-top:6px">'+note+'</div>':'');
  var sm=document.getElementById('sm-krw'); if(sm) sm.innerHTML='₩'+fmt(krwRate,1);
  return true;
}
/* 홈 · ASSETS 쪽에서 새로 받아도 MACRO 칸이 같은 값을 보이게 */
window.addEventListener('nn:fx',function(e){ try{ if(document.getElementById('fxRows')) paintFx(e&&e.detail); if(MEGACAPS.length && document.querySelector('#stockRows .stock-row')) paintStocks(); }catch(err){} });   /* 원화 환산도 같은 환율로 (§0-BX) */

async function macroFetch(){
  var dot=$id('liveDot'), ts=$id('macroTs');
  if(dot) dot.style.background='rgba(201,169,110,.5)';
  if(ts) ts.textContent='업데이트 중...';

  /* 환율 — 홈 · ASSETS 와 같은 '환율 한 곳(__nnFx, nn-daily.js)'에서 받는다 (2026-12-20)
     예전엔 open.er-api 에서 따로 받고 전일 대비를 rndChg(=0)로 채워 늘 0.00% 였다 */
  var fxOk=false;
  try{
    if(window.__nnFx){
      var fx=await window.__nnFx.get(false);
      fxOk=paintFx(fx);
    }else{
      var r=await fetch('https://open.er-api.com/v6/latest/USD');
      if(r.ok){
        var d=await r.json(), rates=d.rates;
        if(rates && rates.KRW>0){
          fxOk=paintFx({at:Date.now(), pairs:{
            usdkrw:{p:rates.KRW,c:null}, eurkrw:{p:rates.KRW/rates.EUR,c:null}, jpykrw:{p:rates.KRW/rates.JPY*100,c:null},
            cnykrw:{p:rates.KRW/rates.CNY,c:null}, eurusd:{p:1/rates.EUR,c:null}, usdjpy:{p:rates.JPY,c:null} }});
        }
      }
    }
  }catch(e){}
  if(!fxOk) document.getElementById('fxRows').innerHTML=mkNote(navigator.onLine===false?MK_WHY.off:'환율을 주는 곳들이 지금 답하지 않습니다 · 잠시 뒤 다시 받습니다');

  /* 코인 — 홈 · 관심종목과 같은 Worker 값(야후)을 먼저. 예전에는 여기만 CoinGecko 24시간 등락이라 홈과 숫자가 달랐다 (2026-12-24) */
  var CR=[['btc','BTC','비트코인',0,'bitcoin'],['eth','ETH','이더리움',2,'ethereum'],['bnb','BNB','바이낸스',2,'binancecoin'],['sol','SOL','솔라나',2,'solana'],['xrp','XRP','리플',4,'ripple']], ch='';
  var cw=await mkGet('/quote?crypto='+CR.map(function(x){return x[0];}).join(','));
  var cq=(cw.d&&cw.d.crypto)||{};
  CR.forEach(function(x){ var o=cq[x[0]]; if(o && o.price>0) ch+=tRow(x[1],x[2],o.price,(o.chg==null?null:o.chg),{dec:x[3]}); });
  if(!ch){
    try{
      var cr=await fetch('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,ripple,binancecoin&vs_currencies=usd&include_24hr_change=true');
      if(cr.ok){ var cd=await cr.json(); CR.forEach(function(x){ var o=cd[x[4]]; if(o && o.usd>0) ch+=tRow(x[1],x[2]+' · 24시간 등락',o.usd,(o.usd_24h_change==null?null:o.usd_24h_change),{dec:x[3]}); }); }
    }catch(e){}
  }
  document.getElementById('cryptoRows').innerHTML=ch||mkNote(cw.why||MK_WHY.empty);

  var fng=null;
  try{
    var fr=await fetch('https://api.alternative.me/fng/');
    if(fr.ok){ var fd=await fr.json(); if(fd.data&&fd.data[0]) fng=parseInt(fd.data[0].value); }
  }catch(e){}

  var vix=null, dxy=null;
  if(finnhubKey){
    try{
      var vr=await fetch('https://finnhub.io/api/v1/quote?symbol=^VIX&token='+finnhubKey);
      if(vr.ok){ var vq=await vr.json(); if(vq.c) vix=vq.c; }
    }catch(e){}
  }

  renderIndicesFMP(); renderCommoditiesFMP(); renderRates(); renderSummary(vix,fng,dxy); fetchStocks(); renderNews(); if(typeof polMaybeRefresh==='function') polMaybeRefresh(); if(window.__wlRender) window.__wlRender();

  var now=new Date();
  var ts2=now.getHours().toString().padStart(2,'0')+':'+now.getMinutes().toString().padStart(2,'0')+':'+now.getSeconds().toString().padStart(2,'0');
  if(dot) dot.style.background='#4caf50';
  if($id('macroTs')) $id('macroTs').textContent=ts2+' 기준';
  macroLoaded=true;
}

function macroTick(){
  if(!macroLoaded) return;
  if(window.__wlRender) window.__wlRender(); /* 관심종목 — 다른 탭에 있어도 가격 알림이 보고 있다 */
  var pg=document.getElementById('page-macro');
  if(document.hidden || !pg || !pg.classList.contains('active')) return;   /* 안 보이는 동안에는 받지 않는다 */
  /* 2026-12-24: 예전에는 FMP 키가 없으면 원자재 · 시총은 한 번 받고 멈춰 있었다 */
  renderNews(); renderIndicesFMP(); renderCommoditiesFMP(); fetchStocks();
}

function fmpToast(msg,kind){
  try{ if(window.__cloudToast){ window.__cloudToast(msg,kind==='out'?'out':'ok'); return; } }catch(e){}
  /* 폴백: 자체 토스트 */
  var t=document.getElementById('fmpToastEl');
  if(!t){ t=document.createElement('div'); t.id='fmpToastEl'; document.body.appendChild(t); }
  t.className='fmp-toast'+(kind==='out'?' out':'');
  t.innerHTML=msg;
  requestAnimationFrame(function(){ t.classList.add('show'); });
  clearTimeout(t.__tm); t.__tm=setTimeout(function(){ t.classList.remove('show'); }, 3200);
}
function updateFmpBadge(){
  var badge=$id('fmpKeyBadge'); if(!badge) return;
  var k=''; try{ k=(localStorage.getItem('nn_fmp_key')||'').trim(); }catch(e){}
  if(k){ badge.textContent='적용됨'; badge.className='fmp-key-badge ok'; }
  else { badge.textContent='미입력'; badge.className='fmp-key-badge empty'; }
}
function bindMacroControls(){
  var saveBtn=$id('saveFmpBtn'), input=$id('fmpKeyMacro'), refresh=$id('macroRefresh');
  var existing=''; try{ existing=(localStorage.getItem('nn_fmp_key')||'').trim(); }catch(e){}
  if(input && existing) input.value=existing;
  updateFmpBadge();
  if(saveBtn) saveBtn.addEventListener('click',function(){
    var k=(input.value||'').trim();
    try{ localStorage.setItem('nn_fmp_key',k); }catch(e){}
    updateFmpBadge();
    var hint=$id('keyHint');
    if(k){
      if(hint) hint.innerHTML = '✓ <b style="color:#7ee0a8">FMP 키가 적용되었습니다</b> — 지수·원자재·주가가 실제 값으로 전환됩니다. (RESEARCH 탭과 공유) 잠시 후 데이터가 갱신됩니다.';
      fmpToast('✅ FMP 키가 적용되었습니다 · 실시간 데이터 전환 중', 'ok');
    } else {
      if(hint) hint.innerHTML = 'FMP 키가 삭제되었습니다. 지수·원자재·주가는 참고값으로 표시됩니다.';
      fmpToast('FMP 키가 삭제되었습니다 · 참고값 모드', 'out');
    }
    macroFetch();
  });
  if(refresh) refresh.addEventListener('click',function(){ megaAt=0; macroFetch(); fmpToast('🔄 새로고침했습니다', 'ok'); });
  /* KR 프록시 주소 */
  var wIn=$id('workerUrlMacro'), wBtn=$id('saveWorkerBtn'), wBadge=$id('workerBadge');
  function updWBadge(){ if(!wBadge) return; var w=workerUrl(); if(w){ wBadge.textContent='적용됨'; wBadge.className='fmp-key-badge ok'; } else { wBadge.textContent='미입력'; wBadge.className='fmp-key-badge empty'; } }
  if(wIn){ var ex=workerUrl(); if(ex) wIn.value=ex; }
  updWBadge();
  if(wBtn) wBtn.addEventListener('click',function(){
    var w=(wIn.value||'').trim();
    try{ localStorage.setItem('nn_worker_url',w); }catch(e){}
    updWBadge();
    if(w){ fmpToast('✅ 프록시가 적용되었습니다 · KR 실시간·뉴스 전환 중','ok'); }
    else { fmpToast('프록시가 삭제되었습니다','out'); }
    macroFetch();
  });
  /* 기준금리 — ECOS 키 (자동 갱신은 매크로 진입 시) */
  var ek=$id('ecosKey'), es=$id('ecosSave'), est=$id('ecosSt');
  function ecosStat(){
    if(!est) return;
    var k=''; try{ k=(localStorage.getItem('nn_ecos_key')||'').trim(); }catch(e){}
    est.innerHTML = k ? '✓ 인증키가 저장되어 있습니다 — 한국 기준금리도 자동으로 들어옵니다.' : '키가 없어도 미국 기준금리는 자동입니다. 한국 기준금리는 참고값(직접 수정 가능)으로 표시됩니다.';
  }
  if(ek){ try{ var ex=(localStorage.getItem('nn_ecos_key')||'').trim(); if(ex) ek.value=ex; }catch(e){} }
  ecosStat();
  if(es) es.addEventListener('click', function(){
    var v=(ek&&ek.value||'').trim();
    try{ localStorage.setItem('nn_ecos_key', v); }catch(e){}
    ecosStat();
    if(v){ fmpToast('✅ ECOS 키 저장 · 한국 기준금리를 불러옵니다','ok'); if(window.__polRefresh) window.__polRefresh(true); }
    else { fmpToast('ECOS 키를 지웠습니다','out'); if(typeof renderRates==='function') renderRates(); }
  });
}
/* 두 발급 가이드는 한 번에 하나만 (오른쪽 펼침 겹침 방지) */
(function(){
  var DUR=340;
  function bodyOf(g){ return g.querySelector('.mkg-guide-body'); }
  function isSideMode(b){
    try{ return window.getComputedStyle(b).position==='absolute'; }catch(e){ return false; }
  }
  function openIt(g){
    var b=bodyOf(g); if(!b) return;
    g.open=true;
    g.classList.add('mkg-anim');
    if(isSideMode(b)){
      /* 옆으로 펼쳐질 때: 살짝 밀려나며 나타남 */
      b.style.transition='none';
      b.style.opacity='0'; b.style.transform='translateX(-14px)';
      requestAnimationFrame(function(){
        b.style.transition='opacity '+DUR+'ms cubic-bezier(.22,1,.36,1),transform '+DUR+'ms cubic-bezier(.22,1,.36,1)';
        b.style.opacity='1'; b.style.transform='translateX(0)';
      });
    } else {
      /* 아래로 펼쳐질 때: 높이가 자라며 나타남 */
      b.style.transition='none';
      b.style.overflow='hidden'; b.style.height='0px'; b.style.opacity='0';
      requestAnimationFrame(function(){
        var h=b.scrollHeight;
        b.style.transition='height '+DUR+'ms cubic-bezier(.22,1,.36,1),opacity '+(DUR-80)+'ms ease';
        b.style.height=h+'px'; b.style.opacity='1';
      });
    }
    setTimeout(function(){
      b.style.transition=''; b.style.height=''; b.style.overflow=''; b.style.transform='';
      g.classList.remove('mkg-anim');
    }, DUR+40);
  }
  function closeIt(g, done){
    var b=bodyOf(g);
    if(!b){ g.open=false; if(done) done(); return; }
    g.classList.add('mkg-anim');
    if(isSideMode(b)){
      b.style.transition='opacity '+(DUR-100)+'ms ease,transform '+(DUR-100)+'ms cubic-bezier(.4,0,1,1)';
      b.style.opacity='0'; b.style.transform='translateX(-10px)';
    } else {
      b.style.overflow='hidden';
      b.style.height=b.scrollHeight+'px';
      requestAnimationFrame(function(){
        b.style.transition='height '+(DUR-60)+'ms cubic-bezier(.4,0,1,1),opacity '+(DUR-140)+'ms ease';
        b.style.height='0px'; b.style.opacity='0';
      });
    }
    setTimeout(function(){
      g.open=false;
      b.style.transition=''; b.style.height=''; b.style.overflow='';
      b.style.opacity=''; b.style.transform='';
      g.classList.remove('mkg-anim');
      if(done) done();
    }, DUR-40);
  }
  function bindGuides(){
    var guides=document.querySelectorAll('.macro-keyguide');
    if(!guides.length){ setTimeout(bindGuides, 200); return; }
    guides.forEach(function(g){
      var sm=g.querySelector('summary');
      if(!sm || sm.__anim) return;
      sm.__anim=1;
      sm.addEventListener('click', function(e){
        e.preventDefault();
        if(g.classList.contains('mkg-anim')) return;   /* 연타 방지 */
        if(g.open){ closeIt(g); return; }
        /* 다른 안내가 열려 있으면 닫고 나서 연다 */
        var other=null;
        guides.forEach(function(o){ if(o!==g && o.open) other=o; });
        if(other) closeIt(other, function(){ openIt(g); });
        else openIt(g);
      });
    });
  }
  (function ready(){
    if(document.querySelector('.macro-keyguide')){ bindGuides(); return; }
    if(document.body && document.readyState!=='loading'){ bindGuides(); return; }
    setTimeout(ready, 100);
  })();
})();
bindMacroControls();
setInterval(macroTick,120000);
/* ── [교정 완료] 마퀴 전광판 자바스크립트 엔진 (컴마 및 함수 누락 완벽 복구) ── */
function homeTickerCfg(symbols){
  return { symbols:symbols, showSymbolLogo:true, isTransparent:true, displayMode:'regular', colorTheme:'dark' }; /* regular = 종목명·주가 항상 한 줄 */
}

// 🏆 매크로 상단: 미국 시장 시가총액 1~20위 (순차) 티커테이프 마퀴


// 📊 1번 줄: 글로벌 시장 지표 및 채권/주식 변동성 지수 (MARKETS & MACRO)
/* ══ 마퀴 종목 편집 시스템 — 기본값 + 사용자 편집(localStorage) ══ */
var TK_DEFAULTS={
  home1:[
    {proName:'FOREXCOM:SPXUSD', title:'S&P 500'},
    {proName:'FOREXCOM:NSXUSD', title:'NASDAQ 100'},
    {proName:'SSE:000001',      title:'상하이종합'},
     {proName:'INDEX:NKY',       title:'NIKKEI 225'},
    {proName:'NASDAQ:SOXX',     title:'반도체 SOXX'},
    {proName:'CAPITALCOM:VIX',         title:'VIX 공포지수'},
    {proName:'NASDAQ:TLT',      title:'미국 장기채 TLT'},
    {proName:'CAPITALCOM:DXY',         title:'DXY'},
    {proName:'FX_IDC:USDKRW',   title:'USD/KRW'},
    {proName:'TVC:GOLD',        title:'GOLD'},
    {proName:'TVC:USOIL',       title:'WTI'},
    {proName:'FRED:DGS10',      title:'미국 10년물 금리'},
    {proName:'BINANCE:BTCUSDT',  title:'비트코인'},
    {proName:'BINANCE:ETHUSDT',  title:'이더리움'},
    {proName:'BINANCE:SOLUSDT',  title:'솔라나'}
  ],
  home2:[
    {proName:'NASDAQ:NVDA',  title:'엔비디아'},
    {proName:'NASDAQ:AAPL',  title:'애플'},
    {proName:'NASDAQ:GOOGL', title:'알파벳'},
    {proName:'NASDAQ:MSFT',  title:'마이크로소프트'},
    {proName:'NASDAQ:AMZN',  title:'아마존'},
    {proName:'NYSE:TSM',     title:'TSMC'},
    {proName:'NASDAQ:AVGO',  title:'브로드컴'},
    {proName:'NASDAQ:TSLA',  title:'테슬라'},
    {proName:'NASDAQ:MU',    title:'마이크론'},
    {proName:'NASDAQ:META',  title:'메타'},
    {proName:'NASDAQ:SPCX',  title:'스페이스X'},
    {proName:'NYSE:LLY',     title:'일라이릴리'},
    {proName:'NASDAQ:IREN',  title:'아이렌'},
    {proName:'NASDAQ:NBIS',  title:'네비우스'},
    {proName:'NASDAQ:RKLB',  title:'로켓랩'},
    {proName:'CBOE:DRAM',    title:'DRAM ETF'},
    {proName:'NYSE:CRCL',    title:'서클'},
    {proName:'NYSE:INFQ',    title:'인플렉션'}
  ],
  macro:[
    {proName:'NASDAQ:NVDA',  title:'엔비디아'},
    {proName:'NASDAQ:MSFT',  title:'마이크로소프트'},
    {proName:'NASDAQ:AAPL',  title:'애플'},
    {proName:'NASDAQ:GOOGL', title:'알파벳'},
    {proName:'NASDAQ:AMZN',  title:'아마존'},
    {proName:'NASDAQ:META',  title:'메타'},
    {proName:'NASDAQ:AVGO',  title:'브로드컴'},
    {proName:'NASDAQ:TSLA',  title:'테슬라'},
    {proName:'NYSE:BRK.B',   title:'버크셔'},
    {proName:'NYSE:TSM',     title:'TSMC'},
    {proName:'NYSE:LLY',     title:'일라이릴리'},
    {proName:'NYSE:WMT',     title:'월마트'},
    {proName:'NYSE:JPM',     title:'JP모건'},
    {proName:'NYSE:V',       title:'비자'},
    {proName:'NYSE:ORCL',    title:'오라클'},
    {proName:'NYSE:MA',      title:'마스터카드'},
    {proName:'NASDAQ:NFLX',  title:'넷플릭스'},
    {proName:'NYSE:XOM',     title:'엑슨모빌'},
    {proName:'NASDAQ:COST',  title:'코스트코'},
    {proName:'NYSE:JNJ',     title:'존슨앤존슨'}
  ]
};
var TK_KEY='nn_ticker_v1';
function tkLoadAll(){
  try{ var s=localStorage.getItem(TK_KEY); if(s){ var o=JSON.parse(s); if(o&&typeof o==='object') return o; } }catch(e){}
  return {};
}
function tkList(id){
  var all=tkLoadAll();
  var l=all[id];
  if(Array.isArray(l)&&l.length) return l;
  return JSON.parse(JSON.stringify(TK_DEFAULTS[id]||[]));
}
function tkSave(id,list){
  var all=tkLoadAll(); all[id]=list;
  try{ localStorage.setItem(TK_KEY, JSON.stringify(all)); }catch(e){}
}
function tkReset(id){
  var all=tkLoadAll(); delete all[id];
  try{ localStorage.setItem(TK_KEY, JSON.stringify(all)); }catch(e){}
}
function tkRebuild(id){
  var sel={home1:'#homeTicker1',home2:'#homeTicker2',macro:'#homeTicker1'}[id];
  if(!sel) return;
  var root=document.querySelector(sel); if(!root) return;
  root.__tvLoaded=false;
  var m=root.querySelector('.tradingview-widget-container__widget');
  if(m) m.innerHTML='';
  tvBuildIframe(sel,'ticker-tape', homeTickerCfg(tkList(id)));
}
window.__tkList=tkList; window.__tkSave=tkSave; window.__tkReset=tkReset; window.__tkRebuild=tkRebuild;

function initHomeTicker1(){ tvBuildIframe('#homeTicker1','ticker-tape', homeTickerCfg(tkList('home1'))); }
function initHomeTicker2(){ tvBuildIframe('#homeTicker2','ticker-tape', homeTickerCfg(tkList('home2'))); }


// 🚀 전광판 초기화 및 지연 로딩 가동 마스터 함수 (구조적 증발 복구 완료)
function initHomeTickers(){
  /* 마퀴는 MACRO 탭으로 이전됨 — 홈에서는 초기화하지 않음 */
}
/* 홈 재진입 시 재빌드 (TradingView 위젯은 display:none→다시보임 때 깨지므로) */
function rebuildHomeTickers(){
  ['#homeTicker1','#homeTicker2',].forEach(function(sel){
    var root=document.querySelector(sel);
    if(!root) return;
    root.__tvLoaded=false;
    var m=root.querySelector('.tradingview-widget-container__widget');
    if(m) m.innerHTML='';
  });
  initHomeTicker1(); initHomeTicker2();}
initHomeTickers();
// 창 크기 변경 시 히트맵 다시 그리기 (디바운스)
var __hmResizeT;
window.addEventListener('resize', function(){
  clearTimeout(__hmResizeT);
  __hmResizeT=setTimeout(function(){ if(typeof renderHeatmap==='function') renderHeatmap(); }, 200);
});


/* ══ 4K 단일 이미지 복원형 관성 패럴랙스 및 타임 가림막 통합 엔진 ══ */
var prevSec='';
/* ── 한국 공휴일 판정 (달력·시계 공용) ── */
var KR_FIXED=['01-01','03-01','05-05','06-06','08-15','10-03','10-09','12-25'];
var KR_EXTRA={
  '2026':['02-16','02-17','02-18','03-02','05-24','05-25','06-03','07-17','08-17','09-24','09-25','09-26','10-05'],
  /* 2027 — 한국천문연구원 2027 월력요항(설 · 노동절 · 부처님오신날 · 제헌절 · 추석 · 대체공휴일) 2026-12-20 확인 */
  '2027':['02-06','02-07','02-08','02-09','05-01','05-03','05-13','07-17','07-19','08-16','09-14','09-15','09-16','10-04','10-11','12-27']
};
function isKrHoliday(y,m,d){
  var mm=String(m).padStart(2,'0'), dd=String(d).padStart(2,'0'), key=mm+'-'+dd;
  return KR_FIXED.indexOf(key)>=0 || ((KR_EXTRA[String(y)]||[]).indexOf(key)>=0);
}
window.__isKrHoliday=isKrHoliday;

/* ══════════ 미니 실시간 캘린더 (날짜 클릭·호버 시 펼침) ══════════ */
var __calRef=null, __calPinned=false, __calHideT=null;
function initMiniCalendar(){
  var dateEl=document.getElementById('clkDate'); if(!dateEl || dateEl.__calBound) return;
  dateEl.__calBound=true;
  var wrap=document.querySelector('.nn-clock-wrap'); if(!wrap) return;
  var pop=document.getElementById('miniCal');
  if(!pop){
    pop=document.createElement('div');
    pop.id='miniCal'; pop.className='mini-cal';
    document.body.appendChild(pop);   /* 히어로 overflow:hidden 에 잘리지 않도록 body 직속 */
  }
  function place(){
    var r=dateEl.getBoundingClientRect();
    var w=pop.offsetWidth||236;
    var center=r.left + r.width/2;                       /* 날짜 텍스트 중심 */
    pop.style.left=Math.max(10, Math.min(center - w/2, window.innerWidth - w - 10))+'px';
    pop.style.top=(r.bottom+12)+'px';
  }
  var now=new Date();
  __calRef={y:now.getFullYear(), m:now.getMonth()};
  function show(){ clearTimeout(__calHideT); renderMiniCalendar(); place(); pop.classList.add('on'); }
  function hide(force){
    if(__calPinned && !force) return;
    clearTimeout(__calHideT);
    __calHideT=setTimeout(function(){ pop.classList.remove('on'); }, 220);
  }
  dateEl.addEventListener('mouseenter',show);
  dateEl.addEventListener('mouseleave',function(){ hide(false); });
  pop.addEventListener('mouseenter',function(){ clearTimeout(__calHideT); });
  pop.addEventListener('mouseleave',function(){ hide(false); });
  dateEl.addEventListener('click',function(e){
    e.stopPropagation();
    __calPinned=!__calPinned;
    if(__calPinned){ show(); pop.classList.add('pinned'); }
    else { pop.classList.remove('pinned'); hide(true); }
  });
  window.addEventListener('scroll',function(){ if(pop.classList.contains('on')) place(); },{passive:true});
  window.addEventListener('resize',function(){ if(pop.classList.contains('on')) place(); });
  document.addEventListener('click',function(e){
    if(!pop.contains(e.target) && e.target!==dateEl){
      __calPinned=false; pop.classList.remove('pinned'); hide(true);
    }
  });
}

function renderMiniCalendar(){
  var pop=document.getElementById('miniCal'); if(!pop || !__calRef) return;
  var Y=__calRef.y, Mo=__calRef.m;                 /* Mo: 0-11 */
  var today=new Date();
  var first=new Date(Y,Mo,1), last=new Date(Y,Mo+1,0);
  var startDow=first.getDay(), total=last.getDate();
  var MN=['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
  var head='<div class="mc-head">'
    + '<button type="button" class="mc-nav" data-mv="-1">&#8249;</button>'
    + '<div class="mc-title"><span class="mc-mon">'+MN[Mo]+'</span><span class="mc-year">'+Y+'</span></div>'
    + '<button type="button" class="mc-nav" data-mv="1">&#8250;</button>'
    + '</div>';
  /* D-DAY 일정 로드 (해당 월) */
  var evMap={}, evList=[];
  try{
    var raw=localStorage.getItem('nn_dday_v1');
    if(raw){
      var all=JSON.parse(raw);
      if(Array.isArray(all)){
        all.forEach(function(x){
          var p=String(x.d||'').split('-');
          if(p.length!==3) return;
          if(parseInt(p[0],10)===Y && parseInt(p[1],10)===Mo+1){
            var dd=parseInt(p[2],10);
            if(!evMap[dd]) evMap[dd]=[];
            evMap[dd].push(x.t||'');
            evList.push({d:dd, t:x.t||''});
          }
        });
      }
    }
  }catch(e){}
  evList.sort(function(a,b){ return a.d-b.d; });
  var dowNames=['S','M','T','W','T','F','S'];
  var grid='<div class="mc-grid">';
  for(var i=0;i<7;i++){
    var wc = i===0?' mc-sun':(i===6?' mc-sat':'');
    grid+='<span class="mc-dow'+wc+'">'+dowNames[i]+'</span>';
  }
  for(var b=0;b<startDow;b++) grid+='<span class="mc-cell mc-empty"></span>';
  for(var day=1;day<=total;day++){
    var dw=(startDow+day-1)%7;
    var cls='mc-cell';
    if(dw===0 || isKrHoliday(Y,Mo+1,day)) cls+=' mc-sun';
    else if(dw===6) cls+=' mc-sat';
    if(Y===today.getFullYear() && Mo===today.getMonth() && day===today.getDate()) cls+=' mc-today';
    var evs=evMap[day];
    if(evs && evs.length) cls+=' mc-ev';
    var ttl=(evs && evs.length) ? ' title="'+String(evs.join(' · ')).replace(/"/g,'&quot;')+'"' : '';
    grid+='<span class="'+cls+'"'+ttl+'>'+day+'</span>';
  }
  grid+='</div>';
  var hh=String(today.getHours()).padStart(2,'0'), mm=String(today.getMinutes()).padStart(2,'0');
  var foot='<div class="mc-foot"><span class="mc-live"><i></i>TODAY</span>'
    + '<span class="mc-now">'+today.getFullYear()+'.'+String(today.getMonth()+1).padStart(2,'0')+'.'+String(today.getDate()).padStart(2,'0')+' '+hh+':'+mm+'</span></div>';
  var evHtml='';
  if(evList.length){
    evHtml='<div class="mc-evlist">'+evList.slice(0,4).map(function(e){
      return '<div class="mc-ev-item"><span class="mc-ev-dot"></span>'
        + '<span class="mc-ev-d">'+String(e.d).padStart(2,'0')+'일</span>'
        + '<span class="mc-ev-t">'+String(e.t).replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</span></div>';
    }).join('')+'</div>';
  }
  pop.innerHTML=head+grid+evHtml+foot;
  pop.querySelectorAll('.mc-nav').forEach(function(b){
    b.onclick=function(e){
      e.stopPropagation();
      var mv=parseInt(b.getAttribute('data-mv'),10);
      var nm=__calRef.m+mv, ny=__calRef.y;
      if(nm<0){ nm=11; ny--; } else if(nm>11){ nm=0; ny++; }
      __calRef={y:ny,m:nm};
      renderMiniCalendar();
    };
  });
}

window.updateClock = function(){
  var el=document.getElementById('liveClock'); if(!el) return;
  var now=new Date();
  var y=now.getFullYear(), M=now.getMonth()+1, D=now.getDate();
  var mo=String(M).padStart(2,'0'), d=String(D).padStart(2,'0');
  var h=String(now.getHours()).padStart(2,'0'), mi=String(now.getMinutes()).padStart(2,'0'), s=String(now.getSeconds()).padStart(2,'0');
  var days=['SUN','MON','TUE','WED','THU','FRI','SAT'], dow=now.getDay(), dayStr=days[dow];

  /* 골격은 최초 1회만 생성 — 매초 재생성하지 않아 시·분 발광이 끊기지 않음 */
  if(!el.__built){
    el.innerHTML=
        '<span class="clk-cap">'
      +   '<span class="clk-brand"><i class="clk-dot"></i>ARCHIVE</span>'
      +   '<span class="clk-div"></span>'
      +   '<span class="clk-date" id="clkDate" title="클릭하면 달력이 열립니다"></span>'
      +   '<span class="clk-day" id="clkDay"></span>'
      +   '<span class="clk-div"></span>'
      +   '<span class="clk-time"><span class="clk-hm" id="clkHM" data-t=""><i class="hm-h"></i><i class="clk-colon">:</i><i class="hm-m"></i></span>'
      +     '<i class="clk-scolon">:</i><span class="clk-sec" id="clkSec" data-t=""></span></span>'
      + '</span>';
    el.__built=true;
    el.__prev={};
    try{ initMiniCalendar(); }catch(e){}
    setTimeout(function(){ try{ initMiniCalendar(); }catch(e){} }, 300);
  }
  var P=el.__prev, q=function(id){ return document.getElementById(id); };

  /* 날짜 (바뀔 때만 갱신) */
  var dateKey=y+'-'+mo+'-'+d;
  if(P.date!==dateKey){
    P.date=dateKey;
    var dt=q('clkDate'); if(dt) dt.innerHTML=y+'<i class="clk-sep">.</i>'+mo+'<i class="clk-sep">.</i>'+d;
    var dy=q('clkDay');
    if(dy){
      dy.textContent=dayStr;
      dy.className='clk-day'+((dow===0||isKrHoliday(y,M,D))?' clk-day-sun':(dow===6?' clk-day-sat':''));
    }
    if(typeof renderMiniCalendar==='function') renderMiniCalendar();
  }

  /* 시·분 (바뀔 때만 갱신 — 발광 애니메이션 유지) */
  var hm=h+':'+mi;
  if(P.hm!==hm){
    P.hm=hm;
    var hmEl=q('clkHM');
    if(hmEl){
      hmEl.setAttribute('data-t',hm);
      var hh=hmEl.querySelector('.hm-h'), mm2=hmEl.querySelector('.hm-m');
      if(hh) hh.textContent=h;
      if(mm2) mm2.textContent=mi;
    }
  }

  /* 초 (매초 롤 전환) */
  if(P.sec!==s){
    var secEl=q('clkSec');
    if(secEl){
      secEl.setAttribute('data-t',s);
      var d0=s.charAt(0), d1=s.charAt(1);
      var p0=(P.sec||'').charAt(0), p1=(P.sec||'').charAt(1);
      function mkDigit(nw, ol, changed){
        if(!changed || ol==='') return '<span class="clk-d">'+nw+'</span>';
        /* 2026-12-22 (§0-BP) d-fog = 미리 흐려 둔 숫자. 매 프레임 흐림을 다시 계산하지 않고 투명도만 바꿔 겹친다 */
        return '<span class="clk-d rolling"><i class="d-new">'+nw+'</i><i class="d-old">'+ol+'</i>'
          + '<i class="d-fog d-fogin" aria-hidden="true">'+nw+'</i><i class="d-fog d-fogout" aria-hidden="true">'+ol+'</i></span>';
      }
      secEl.innerHTML=mkDigit(d0,p0,!!P.sec&&d0!==p0)+mkDigit(d1,p1,!!P.sec&&d1!==p1);
    }
    P.sec=s;
  }
  prevSec=s;
};

var runParallax = function(){
  /* 2026-11-25 홀딩스 허브 버벅임의 큰 원인 하나를 고침:
     예전에는 처음 열 때의 .comp-card 를 모두 잡았는데, 지금 그 카드들은 허브 무대의 '숨은 팝업'(.hn-pop) 안에 있다.
     그래서 허브 근처를 스크롤할 때마다 보이지도 않는 카드 8장의 위치를 매 프레임 읽고(getBoundingClientRect) 바로 쓰기를
     번갈아 해 레이아웃을 장마다 다시 계산했고(프레임당 약 9ms), 카드에 걸린 transition 까지 매 프레임 새로 시작됐다.
     → 숨은 팝업 · 편집 중 카드는 빼고, 읽기를 모두 끝낸 뒤 한꺼번에 쓴다. 잡을 카드가 없으면 아예 돌지 않는다. */
  function pick(){ return [].filter.call(document.querySelectorAll('.comp-card'), function(c){ return !c.closest('.hn-pop') && !c.classList.contains('hub-editing'); }); }
  let cards = pick(), pickedAt = Date.now();
  let lastY = window.scrollY; let velocity = 0; let targetVelocity = 0;
  let running = false; let idleFrames = 0;
  function lerp(a, b, t){ return a + (b - a) * t; }
  function tick(){
    const currentY = window.scrollY; targetVelocity = currentY - lastY; lastY = currentY;
    velocity = lerp(velocity, targetVelocity, 0.2);
    if(Math.abs(velocity) < 0.08) velocity = 0; // 서브픽셀 꼬리 제거(하단 플리커 방지)

    let anyVisible = false;
    const vh = window.innerHeight;
    const rects = cards.map(function(card){ return card.isConnected ? card.getBoundingClientRect() : null; });   // 읽기 먼저 (한 번에)
    cards.forEach(function(card, ci){
      const rect = rects[ci];
      if(!rect || rect.bottom < -100 || rect.top > vh + 100){ return; }
      anyVisible = true;
      const ratio = card.dataset.parallax ? parseFloat(card.dataset.parallax) : 0.14;
      const centerOffset = (rect.top + rect.height / 2) - vh / 2;
      const bg = card.querySelector('.comp-bg');
      if(bg){
        // 카드 중심이 화면 중앙에서 떨어진 정도를 -1~1로 정규화
        var norm = centerOffset / (vh/2 + rect.height/2);
        if(norm < -1) norm = -1; if(norm > 1) norm = 1;
        // scale(1.18)로 생긴 약 9% 여유 안에서만 세로 이동 → 가장자리 안 드러남
        var shiftPct = norm * ratio * 3; // 카드 높이 대비 % (최대 약 ±3% — scale 1.22 여유 11% 내 안전)
        var sp = shiftPct.toFixed(1);
        if(bg.__sp !== sp){ bg.__sp = sp; bg.style.transform = 'scale(1.22) translateY(' + sp + '%)'; }
      }
      var floatY = velocity * 1.4 * ratio;
      // 과한 튐 방지: 최대 ±42px로 제한
      if(floatY > 42) floatY = 42; if(floatY < -42) floatY = -42;
      // reveal 떠오름이 완전히 끝난(reveal-done) 카드만 패럴랙스 적용 — 떠오르는 중엔 건드리지 않음
      var fy = Math.round(floatY); if(Math.abs(fy) < 1) fy = 0;
      if(!card.classList.contains('reveal-up') || card.classList.contains('reveal-done')){
        if(card.__fy !== fy){ card.__fy = fy; card.style.transform = 'translateY(' + fy + 'px)'; }
      }
    });

    // 스크롤이 멈추고 카드 움직임이 잦아들면 루프 정지 (CPU 절약)
    if(Math.abs(targetVelocity) < 0.5 && Math.abs(velocity) < 0.1){ idleFrames++; } else { idleFrames = 0; }
    if(idleFrames > 30 || !anyVisible){ running = false; return; }
    requestAnimationFrame(tick);
  }
  function start(){
    if(running) return;
    if(Date.now() - pickedAt > 1000){ cards = pick(); pickedAt = Date.now(); }   // 카드가 새로 그려졌을 수 있다 — 1초에 한 번만 다시 찾는다
    if(!cards.length) return;
    running = true; idleFrames = 0; lastY = window.scrollY; tick();
  }
  window.addEventListener('scroll', start, {passive:true});
  start();
};


/* ══ 노션 스타일 서식 지정, 이미지 클릭 크기 조절 및 자동 정렬 통합 엔진 (문법 완전 교정본) ══ */
var ECON_SEED_CONTENT = '<div class="np-note" contenteditable="false" style="border-left-color:rgba(204,255,0,.5)">📝 <b>예시 페이지입니다.</b> ECONOMICS 탭 사용법을 보여드리는 샘플이에요. 자유롭게 수정하거나 카드의 ✕로 삭제하세요.</div><h2>72의 법칙 (Rule of 72)</h2><p>복리 수익률로 <b>원금이 두 배</b>가 되는 데 걸리는 시간을 빠르게 어림하는 방법. <b>72 ÷ 연이율(%)</b> = 대략적인 소요 연수.</p><ul><li>연 6% → 72 ÷ 6 = <b>약 12년</b>이면 자산이 2배</li><li>연 9% → 72 ÷ 9 = <b>약 8년</b></li><li>인플레이션에도 적용 — 물가가 연 3%씩 오르면 24년 뒤 화폐가치는 절반</li></ul><blockquote>작은 수익률 차이가 장기적으로 자산 규모를 완전히 바꾼다 — 복리는 시간의 함수다.</blockquote><p><br></p>';
var MEDIA_SEED_CONTENT = '<div class="np-note" contenteditable="false" style="border-left-color:rgba(178,138,212,.6)">📝 <b>예시 페이지입니다.</b> MEDIA 탭 사용법을 보여드리는 샘플이에요. 다큐·영상·팟캐스트에서 얻은 인사이트를 이렇게 정리하세요. 자유롭게 수정하거나 ✕로 삭제하세요.</div><h2>다큐멘터리 · Inside Job (2010)</h2><div class="nn-props" contenteditable="false"><div class="nn-prop"><span class="np-k">🎬 유형</span><span class="np-v" contenteditable="true">다큐멘터리</span></div><div class="nn-prop"><span class="np-k">⭐ 추천도</span><span class="np-v" contenteditable="true">★★★★★</span></div></div><p>2008 금융위기의 구조적 원인을 추적한 다큐. 파생상품·신용평가사·규제 실패가 어떻게 맞물렸는지 보여준다.</p><div style="font-weight:700;margin-top:12px">📌 핵심 메모</div><ul><li>위기는 예측 불가능한 사고가 아니라 <b>인센티브 구조가 만든 필연</b>이었다.</li><li>리스크를 감춘 금융상품일수록 등급은 높았다 — 복잡성은 종종 위험의 위장막이다.</li></ul><p><br></p>';
/* ── 기기에만 두는 살림살이 칸 ──
   동기화 · 백업이 "이 기기에서 무슨 일이 있었는지" 적어 두는 장부다. 기록(데이터)이 아니다.
   백업 파일이나 자동 백업에는 같이 담기지만, 되돌릴 때 이것까지 옛 값으로 바꾸면 안 된다.
   특히 nn_local_touch_v1 / nn_last_push_v1 을 옛 값으로 되돌리면 "방금 되돌린 기록"이
   '아직 안 올라간 변경'으로 표시되지 않아서, 다음 접속 때 클라우드의 (망가진) 내용이
   되돌린 것을 다시 덮어쓴다. 그래서 파일 복구 · 백업 되돌리기는 이 칸들을 건너뛴다. */
window.__nnLocalOnlyKeys = {
  nn_local_touch_v1:1, nn_last_push_v1:1, nn_push_size_v1:1, nn_cloud_snap_idx_v1:1, nn_cloud_seen_v1:1,
  nn_last_sync:1, nn_auto_snap_v1:1, nn_export_hide_v1:1, nn_last_export_v1:1, nn_vault_rescue_v1:1,
  nn_restore_mark_v1:1, nn_sync_uid_v1:1, nn_sync_nomerge_v1:1, nn_gone_floor_v1:1,
  nn_item_base_v1:1, nn_item_time_v1:1,
  nn_mk_cache_v1:1,  /* 마지막으로 받은 시세 (§0-BX) */
  nn_one_snap_v1:1   /* 글 하나 되살리기 직전 모습의 목록 — 알맹이는 IndexedDB (nn-records · §0-CF) */
};

/* ── 되돌렸다는 표시 ──
   파일 복구 · 백업 되돌리기로 어떤 칸을 바꿔 넣었는지 적어 둔다 (nn_restore_mark_v1).
   동기화 블록이 다음에 클라우드와 맞출 때 이 표시를 읽어 "되돌린 내용이 기준"으로 처리한다.
   이 표시가 없으면, 로그인하지 않은 채 되돌린 뒤 로그인했을 때 클라우드의 옛 내용이
   방금 되돌린 것을 다시 덮어쓸 수 있다. */
window.__nnMarkRestored = function(keys, merged){      /* merged: 파일 '합치기' — 같은 글은 이 기기 것이 남은 경우 */
  /* 되돌린 노트 · 칸은 '되살린 것'으로 적는다 — 다른 기기가 들고 있는 지운 표시가 다시 없애지 못하게 (§0-BQ).
     되돌리기 전에 알던 지운 표시는 이 창의 메모리에 남아 있다 */
  try{
    var E = window.__nnGone, K = window.KnowledgeNotes;
    if (E && (keys || []).some(function(k){ return k === E.VK || k === E.GK; })
        && E.reviveStored(function(k, v){ localStorage.setItem(k, v); }, K && K.data && K.data._gone, { data:K && K.data, all:!merged })
        && keys.indexOf(E.VK) < 0) keys = keys.concat([E.VK]);
    if (E && keys && keys.indexOf(E.VK) >= 0 && window.__nnFreeze) window.__nnFreeze([E.VK]);
  }catch(e){}
  try{
    var prev = null;
    try{ prev = JSON.parse(localStorage.getItem('nn_restore_mark_v1') || 'null'); }catch(e){}
    var set = {};
    ((prev && prev.keys) || []).concat(keys || []).forEach(function(k){ if (k) set[k] = 1; });
    localStorage.setItem('nn_restore_mark_v1', JSON.stringify({ at: Date.now(), keys: Object.keys(set) }));
  }catch(e){}
};

/* ── 얼리기 ──
   저장소의 어떤 칸을 이 창 밖의 내용으로 통째로 바꿔 넣었을 때(클라우드 내려받기 · 백업 되돌리기 ·
   파일 복구) 부른다. 얼린 칸은 새로고침 전까지 어떤 저장도 받지 않는다 — 이 창의 메모리는
   바꿔 넣기 전 내용이라, 저장을 받아 주면 옛 내용이 새 내용을 덮는다.
   새로고침은 부른 쪽이 하지만, 어떤 이유로든 안 일어나면 8초 뒤 여기서 한다
   (얼린 채로 남으면 그 뒤의 기록이 조용히 저장되지 않기 때문이다). */
window.__nnFreeze = function(keys){
  window.__nnFrozenKeys = window.__nnFrozenKeys || {};
  (keys || []).forEach(function(k){ if (k) window.__nnFrozenKeys[k] = 1; });
  if (!window.__nnFreezeTimer) {
    window.__nnFreezeTimer = setTimeout(function(){ try{ location.reload(); }catch(e){} }, 8000);
  }
};

/* ══════════════════════════════════════════════════════════════════════
   지운 기록 (2026-12-22 · §0-BQ) — 한 기기에서 지운 글 · 단어 · 칸이 다른 기기에서 되살아나지 않게

   왜 되살아났나
     두 기기가 어긋났을 때의 합치기는 '없애는 일은 하지 않는다'가 원칙이라, 한쪽에만 있는 글은 늘 더했다.
     그런데 '다른 기기에서 새로 쓴 글'과 '이 기기에서 지운 글'은 둘 다 '한쪽에만 있는 글'로 보인다.
     그래서 휴대폰에서 지워도, 지운 줄 모르는 노트북이 무언가 저장하는 순간 되살아났다.

   어떻게 막나
     지웠다는 사실을 노트 저장본 안(data._gone)에 적는다 — 동기화 · 백업에 저절로 같이 간다.
       { id, t:칸 이름, at:지운 시각, e:지운 글을 마지막으로 고친 시각, h:지울 때 내용의 지문, w:[함께 바뀐 글], g:1(칸), back:되살린 시각 }
     · 지우는 곳이 여러 파일에 흩어져 있어(삭제 단추 · 겹친 단어 합치기 · 종목 노트 합치기 · 만든 탭 지우기 …)
       한 곳, save() 에서 '직전 저장 때 있던 것이 이번에 없다'로 알아낸다. 되돌리기는 '없던 것이 다시 있다'로 알아낸다.
     · 늦게 한 일이 이긴다 — 되살린 시각(back)이 지운 시각(at)보다 같거나 늦으면 살아 있는 글이다.

   ⚠ 기록이 사라지는 것이 되살아나는 것보다 나쁘다. 애매하면 남긴다.
     · 지울 때 본 내용과 다르고, 지운 판보다 나중에 고쳤거나 아직 아무 데도 안 올라간 글 → 남긴다.
     · 한 번에 아주 많이 사라진 저장은 사고로 본다 → 지운 표시를 남기지 않는다(다른 기기 것이 돌아온다).
     · 백업 되돌리기 · 백업 파일로 돌아온 글은 되살린 것으로 적는다(다른 기기의 지운 표시가 다시 없애지 못한다).
     · 칸(그룹)이 없어져도 안의 글은 칸 밖으로 나올 뿐 지워지지 않는다.
   예시 글 · 예시 칸은 예전 표시(_seedGone · §0-BN)가 맡는다 — 여기서는 다루지 않는다.
   배열 + id 모양인 까닭: 새로고침하지 않은 옛 화면의 합치기도 '없는 id 는 더한다'라서, 이 표시를 잃지 않고 날라 준다.

   같은 글을 두 기기에서 고쳤을 때 (2026-12-23 · §0-BT) — 나중에 고친 쪽을 남긴다
     예전 합치기는 같은 글이면 늘 '이 기기 것'을 남겼다. 그래서 휴대폰에서 고친 글이, 고친 줄 모르는 노트북이
     무언가 저장하는 순간 노트북의 옛 글로 덮였다. 이제 글마다 찍힌 고친 때(ed)를 견준다.
     · ed 는 save() 만 찍는다(글의 내용이 바뀌었을 때만). 열어만 본 시각(mtime)은 견주는 데 쓰지 않는다.
     · 이미 있던 ed 보다 늘 크게 찍는다 — 시계가 느린 기기라도 '보고 이어 고친 글'이 앞의 글에 지지 않는다.
     · 어느 쪽이 늦은지 모르면(표시가 없거나 같음) 예전처럼 이 기기 것을 남긴다.
     · 밀린 쪽은 부르는 곳(index.html)이 스냅샷으로 떠 둔다.
     · 백업 되돌리기로 바뀐 글은 '지금 고친 것'으로 적는다 — 안 그러면 다른 기기의 새 글이 되돌린 것을 다시 덮는다.
   ══════════════════════════════════════════════════════════════════════ */
window.__nnGone = (function(){
  var VK = 'nn_knowledge_vault_v2', GK = 'nn_knowledge_groups_v1';
  var KEEP_MS = 180 * 86400000, MAX = 3000;      /* 표시 보관: 180일 · 3000개 (하나에 100자 남짓) */
  /* 글의 '내용'이 아닌 칸 — 열어 본 시각 · 복습 기록 · 어느 칸에 있나 · 저절로 붙는 시세. 이것만 바뀐 것은 고친 것으로 치지 않는다 */
  var SOFT = { id:1, mtime:1, date:1, ed:1, ctime:1, createdAt:1, updatedAt:1, groupId:1, parentId:1, icon:1,
               srs:1, mem:1, star:1, collapsed:1, dupOk:1, snap:1, market:1 };
  /* 늘 있어야 하는 책 칸 — _loadStore 가 없으면 다시 넣는다 */
  function fixed(id){ return /^grp_books_(wish|reading|done)$/.test(String(id)); }
  function isEx(id){ var k = window.KnowledgeNotes; return !!(k && k._isExampleId && k._isExampleId(id)); }
  function isObj(v){ return !!v && typeof v === 'object' && !Array.isArray(v); }

  function parts(n){
    var f = {};
    Object.keys(n).forEach(function(k){
      var v = n[k];
      if (SOFT[k] || v === undefined || v === null || v === '' || typeof v === 'function') return;
      f[k] = (typeof v === 'object') ? JSON.stringify(v) : v;
    });
    return f;
  }
  function sameParts(a, b){
    var ka = Object.keys(a), i;
    if (ka.length !== Object.keys(b).length) return false;
    for (i = 0; i < ka.length; i++) if (a[ka[i]] !== b[ka[i]]) return false;
    return true;
  }
  function hash(n){
    var f = parts(n), s = Object.keys(f).sort().map(function(k){ return k + '=' + f[k]; }).join('\u0001');
    var a = 0xdeadbeef, b = 0x41c6ce57, i, c;
    for (i = 0; i < s.length; i++){ c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (b >>> 0).toString(36) + (a >>> 0).toString(36);
  }
  function whenOf(s){
    var m = /^(\d{4})\.(\d{1,2})\.(\d{1,2})(?:\s+(\d{1,2}):(\d{2}))?/.exec(String(s || ''));
    return m ? new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)).getTime() : 0;
  }
  /* 마지막으로 고친 때 — save() 가 찍는 ed. 그것이 생기기 전의 글은 아는 시각 가운데 가장 늦은 것 */
  function touch(n){
    var d = whenOf(n.date), t = Math.max(+n.ed || 0, d);
    if (!n.ed) t = Math.max(t, +n.mtime || 0, +n.ctime || 0);
    return t;
  }

  /* 두 기기의 같은 글을 견줄 때 쓰는 '고친 때'. touch 와 달리 mtime 은 보지 않는다(열기만 해도 바뀐다).
     ed 가 있는데 수정한 날짜(date)가 그보다 늦으면 옛 화면(ed 를 안 찍는 코드)에서 고친 것이다.
     다만 시차만큼(30분 단위) 벌어진 것은 다른 나라에서 쓴 날짜일 뿐이니 ed 를 믿는다 */
  function editedAt(n){
    var e = +n.ed || 0, d = whenOf(n.date);
    if (!e) return d || +n.ctime || 0;
    if (d - e < 60000) return e;
    var off = (d - e) % 1800000;
    return (off < 60000 || off > 1740000) ? e : d;
  }
  function newer(a, b){ return editedAt(a) > editedAt(b); }      /* a 가 b 보다 나중에 고친 것인가 — 모르면 false */
  function revAt(n){ var r = n.srs; return r ? (Date.parse(r.last_review || r.last || '') || 0) : 0; }
  /* 글 to 를 from 의 내용으로 통째로 바꾼다. 복습 기록은 더 나중에 복습한 쪽, 열어 본 시각은 늦은 쪽 */
  function takeOver(to, from){
    var keep = revAt(to) > revAt(from) ? { srs:to.srs, mem:to.mem } : null, mt = Math.max(+to.mtime || 0, +from.mtime || 0);
    Object.keys(to).forEach(function(k){ if (!(k in from)) delete to[k]; });
    Object.keys(from).forEach(function(k){ to[k] = from[k]; });
    if (keep){ to.srs = keep.srs; if (keep.mem === undefined) delete to.mem; else to.mem = keep.mem; }
    if (mt) to.mtime = mt;
  }
  /* base 저장본의 글 가운데 other 쪽이 나중에 고친 것을 바꿔 넣는다. 돌려주는 것: 바꾼 글의 수
     sure = true 면 other 에 고친 때(ed)가 분명히 찍힌 글만 · 예시 글은 뺀다 */
  function takeNewer(base, other, sure){
    var n = 0;
    eachArr(base, function(a, t){
      if (!Array.isArray(other[t])) return;
      var by = {};
      other[t].forEach(function(x){ if (isObj(x) && x.id) by[x.id] = x; });
      a.forEach(function(x){
        var o = isObj(x) && x.id ? by[x.id] : null;
        if (!o || (sure && (!o.ed || isEx(x.id)))) return;
        if (!newer(o, x) || sameParts(parts(o), parts(x))) return;
        takeOver(x, o); n++;
      });
    });
    return n;
  }

  /* 표시 목록 → { id: 표시 }. 같은 id 는 늦은 쪽을 살린다 */
  function toMap(){
    var m = {}, i;
    for (i = 0; i < arguments.length; i++){
      if (!Array.isArray(arguments[i])) continue;
      arguments[i].forEach(function(x){
        if (!isObj(x) || !x.id) return;
        var o = m[x.id];
        if (!o){ m[x.id] = x; return; }
        var late = ((+x.at || 0) > (+o.at || 0)) ? x : o, c = {};
        Object.keys(late).forEach(function(k){ c[k] = late[k]; });
        var back = Math.max(+x.back || 0, +o.back || 0);
        if (back) c.back = back;
        c.e = Math.max(+x.e || 0, +o.e || 0) || undefined;
        if (c.e === undefined) delete c.e;
        m[x.id] = c;
      });
    }
    return m;
  }
  function toArr(m){
    var now = Date.now();
    var a = Object.keys(m).map(function(k){ return m[k]; }).filter(function(x){ return now - Math.max(+x.at || 0, +x.back || 0) < KEEP_MS; });
    a.sort(function(x, y){ return (x.at - y.at) || (String(x.id) < String(y.id) ? -1 : 1); });
    return a.length > MAX ? a.slice(-MAX) : a;
  }
  function dead(m, id){ var g = m[id]; return !!(g && (+g.at || 0) > (+g.back || 0)); }
  function revive(m, id){
    if (!dead(m, id)) return false;
    var c = {}, g = m[id];
    Object.keys(g).forEach(function(k){ c[k] = g[k]; });
    c.back = Math.max(Date.now(), +g.at || 0); m[id] = c;
    return true;
  }
  /* 지운 표시가 있는 글이 눈앞에 있다 — 없애도 되는가.
     base: 이 시각 뒤에 고쳤으면 아직 아무 데도 안 올라간 것(이 기기가 마지막으로 올린 시각) */
  function shouldDrop(m, n, base){
    if (!dead(m, n.id)) return false;
    var g = m[n.id];
    if (g.g) return false;
    if (hash(n) === g.h) return true;
    var t = touch(n);
    return !(t > (+g.e || 0) || (base > 0 && t > base));
  }
  function eachArr(d, fn){ Object.keys(d || {}).forEach(function(t){ if (t.charAt(0) !== '_' && Array.isArray(d[t])) fn(d[t], t); }); }
  function find(d, id){
    var r = null;
    eachArr(d, function(a){ if (!r) for (var i = 0; i < a.length; i++) if (a[i] && a[i].id === id){ r = a[i]; return; } });
    return r;
  }

  /* 지워진 칸 걷어내기 — 안의 글은 칸 밖으로(다른 기기가 옮겨 둔 칸을 알면 그 칸으로), 하위 칸은 한 단계 위로 */
  function dropGroups(m, d, G, other){
    var n = 0;
    Object.keys(G || {}).forEach(function(t){
      var a = G[t]; if (!Array.isArray(a)) return;
      for (var i = a.length - 1; i >= 0; i--){
        var x = a[i];
        if (!x || !x.id || !dead(m, x.id) || !m[x.id].g || fixed(x.id) || isEx(x.id)) continue;
        a.splice(i, 1); n++;
        a.forEach(function(y){ if (y && y.parentId === x.id) y.parentId = x.parentId || null; });
      }
    });
    /* 지워진 칸을 가리키는 글 */
    eachArr(d, function(a, t){
      a.forEach(function(p){
        if (!p || !p.groupId || !dead(m, p.groupId) || !m[p.groupId].g || fixed(p.groupId) || isEx(p.groupId)) return;
        var o = other ? find(other, p.id) : null, to = o && o.groupId;
        p.groupId = (to && !dead(m, to) && ((G && G[t]) || []).some(function(x){ return x && x.id === to; })) ? to : null;
      });
    });
    return n;
  }

  /* 저장본 하나 안에서 — 지운 표시와 글이 같이 들어 있으면(옛 화면이 합친 저장본) 걷어낸다 */
  function settle(d, G){
    if (!d || !Array.isArray(d._gone) || !d._gone.length) return 0;
    var m = toMap(d._gone), n = 0, ch = false;
    eachArr(d, function(a){
      for (var i = a.length - 1; i >= 0; i--){
        var x = a[i];
        if (!isObj(x) || !x.id || !dead(m, x.id) || isEx(x.id)) continue;
        if (shouldDrop(m, x, 0)){ a.splice(i, 1); n++; }
        else ch = revive(m, x.id) || ch;
      }
    });
    n += dropGroups(m, d, G, null);
    if (ch) d._gone = toArr(m);
    return n;
  }

  /* 두 저장본 합치기 — L(이 기기) 을 제자리에서 고친다. C: 클라우드
     o: { base: 이 기기가 마지막으로 올린 시각, floor: 되돌리기 한 시각(그보다 먼저 지운 표시는 되돌린 글을 못 없앤다) }
     지우는 것은 '지운 표시가 있고, 그 뒤로 고치지 않은' 글뿐이다 */
  function mergeInto(L, LG, C, CG, o){
    o = o || {};
    var before = JSON.stringify(L._gone || []);
    var m = toMap(L._gone, C._gone), seed = {}, r = { added:0, dropped:0, adopted:0, newer:0, groups:0 };
    [L._seedGone, C._seedGone].forEach(function(a){ if (Array.isArray(a)) a.forEach(function(id){ seed[id] = 1; }); });
    if (Object.keys(seed).length) L._seedGone = Object.keys(seed);
    var here = {}, hereG = {};
    eachArr(L, function(a){ a.forEach(function(x){ if (x && x.id) here[x.id] = x; }); });
    Object.keys(LG || {}).forEach(function(t){ if (Array.isArray(LG[t])) LG[t].forEach(function(x){ if (x && x.id) hereG[x.id] = 1; }); });
    if (o.floor) Object.keys(m).forEach(function(id){ if ((here[id] || hereG[id]) && (+m[id].at || 0) <= o.floor) revive(m, id); });

    /* ① 다른 기기에서 지운 글을 이 기기에서도 */
    eachArr(L, function(a){
      for (var i = a.length - 1; i >= 0; i--){
        var x = a[i];
        if (!isObj(x) || !x.id || !dead(m, x.id) || isEx(x.id)) continue;
        var ok = shouldDrop(m, x, o.base || 0);
        /* 겹친 단어 합치기처럼 '지우면서 다른 글에 내용을 옮긴' 경우 — 옮겨 받은 글도 함께 가져와야 내용이 남는다.
           그 글을 이 기기에서 더 나중에 고쳤으면(누가 늦은지 모르면 아직 안 올린 것이면) 가져올 수 없으니 지우지 않는다 */
        var take = [];
        if (ok) (m[x.id].w || []).forEach(function(id){
          var lw = here[id], cw = find(C, id);
          if (!lw || !cw || hash(lw) === hash(cw)) return;
          var lt = touch(lw);
          if (newer(cw, lw)) take.push([lw, cw]);
          else if (newer(lw, cw) || (o.base > 0 && lt > o.base) || lt > touch(cw)) ok = false; else take.push([lw, cw]);
        });
        if (!ok){ revive(m, x.id); continue; }
        take.forEach(function(p){ takeOver(p[0], p[1]); r.adopted++; });
        a.splice(i, 1); delete here[x.id]; r.dropped++;
      }
    });

    /* ①-2 두 기기에 다 있는 글 — 다른 기기에서 나중에 고쳤으면 그쪽 내용으로 (§0-BT) */
    r.newer = takeNewer(L, C, false);

    /* ② 다른 기기에서 새로 쓴 글을 더한다 — 이 기기에서 지운 글은 빼고 */
    Object.keys(C).forEach(function(t){
      var cv = C[t];
      if (t.charAt(0) === '_') return;
      if (Array.isArray(cv)){
        if (L[t] === undefined) L[t] = [];
        if (!Array.isArray(L[t])) return;
        var ids = {};
        L[t].forEach(function(n){ if (n && n.id) ids[n.id] = 1; });
        cv.forEach(function(n){
          if (!isObj(n) || !n.id || ids[n.id] || seed[n.id]) return;
          if (dead(m, n.id)){ if (shouldDrop(m, n, 0)) return; revive(m, n.id); }
          L[t].push(n); ids[n.id] = 1; r.added++;
        });
      } else if (t === 'holdIntel' && isObj(cv)){
        if (!isObj(L.holdIntel)) L.holdIntel = {};
        Object.keys(cv).forEach(function(k){ if (!(k in L.holdIntel)){ L.holdIntel[k] = cv[k]; r.added++; } });
      }
    });

    /* ③ 칸 — 새 글이 가리키는 칸이 이 기기에 없으면 목록에서 안 보일 수 있다 */
    if (isObj(LG) && isObj(CG)){
      Object.keys(CG).forEach(function(t){
        if (!Array.isArray(CG[t])) return;
        if (!Array.isArray(LG[t])) LG[t] = [];
        var ids = {};
        LG[t].forEach(function(x){ if (x && x.id) ids[x.id] = 1; });
        CG[t].forEach(function(x){
          if (!x || !x.id || ids[x.id] || seed[x.id] || (dead(m, x.id) && m[x.id].g)) return;
          LG[t].push(x); ids[x.id] = 1; r.groups++;
        });
      });
    }
    if (isObj(LG)) r.groups += dropGroups(m, L, LG, C);

    var out = toArr(m);
    if (out.length || Array.isArray(L._gone)) L._gone = out;
    r.changed = !!(r.added || r.dropped || r.adopted || r.newer || r.groups || JSON.stringify(L._gone || []) !== before);
    return r;
  }

  /* 저장소에 방금 되돌려 넣은 저장본 — 거기 든 글 · 칸은 모두 '되살린 것'으로 적는다.
     carry: 되돌리기 전에 알던 지운 표시(되돌린 저장본에는 없다)
     was: 되돌리기 전 이 창의 기록 — 그것과 내용이 달라진 글은 '지금 고친 것'으로 적는다(§0-BT).
          { data, all } · all 이면 전에 없던 글도(통째로 되돌렸을 때). 파일 합치기에서는 없던 글은 본래의 고친 때를 둔다 */
  function reviveStored(write, carry, was){
    try{
      var raw = localStorage.getItem(VK); if (!raw) return false;
      var V = JSON.parse(raw); if (!isObj(V)) return false;
      var m = toMap(V._gone, carry), ids = Object.keys(m); if (!ids.length && !was) return false;
      if (was && isObj(was.data)){
        var now = Date.now(), old = {};
        eachArr(was.data, function(a){ a.forEach(function(x){ if (isObj(x) && x.id) old[x.id] = x; }); });
        eachArr(V, function(a){ a.forEach(function(x){
          if (!isObj(x) || !x.id || isEx(x.id)) return;
          var o = old[x.id];
          if (o ? !sameParts(parts(o), parts(x)) : was.all) x.ed = Math.max(now, (+x.ed || 0) + 1, ((o && +o.ed) || 0) + 1);
        }); });
      }
      var G = null; try{ G = JSON.parse(localStorage.getItem(GK) || 'null'); }catch(e){}
      eachArr(V, function(a){ a.forEach(function(x){ if (x && x.id) revive(m, x.id); }); });
      Object.keys(G || {}).forEach(function(t){ if (Array.isArray(G[t])) G[t].forEach(function(x){ if (x && x.id) revive(m, x.id); }); });
      if (ids.length) V._gone = toArr(m);
      var next = JSON.stringify(V); if (next === raw) return false;
      write(VK, next);
      return true;
    }catch(e){ return false; }
  }

  /* ── save() 가 쓰는 두 가지 ── */
  function look(d, G){          /* 지금 있는 글 · 칸을 적어 둔다 */
    var s = { items:{}, groups:{} };
    eachArr(d, function(a, t){ a.forEach(function(x){ if (isObj(x) && x.id) s.items[x.id] = { t:t, o:x, f:parts(x) }; }); });
    Object.keys(G || {}).forEach(function(t){ if (Array.isArray(G[t])) G[t].forEach(function(x){ if (x && x.id) s.groups[x.id] = t; }); });
    return s;
  }
  function record(prev, d, G){  /* 직전에 적어 둔 것과 견줘 고침 · 지움 · 되살림을 적는다. 돌려주는 것: 새로 적은 것 */
    var now = Date.now(), cur = look(d, G), m = null, edited = {}, lost = [], per = {}, had = 0;
    function map(){ return m || (m = toMap(d._gone)); }
    var known = Array.isArray(d._gone) && d._gone.length > 0;
    Object.keys(cur.items).forEach(function(id){
      var c = cur.items[id], p = prev.items[id];
      if (!p){ if (known) revive(map(), id); return; }
      if (!sameParts(p.f, c.f)){ c.o.ed = Math.max(now, (+c.o.ed || 0) + 1); (edited[c.t] = edited[c.t] || []).push(id); }
    });
    Object.keys(prev.items).forEach(function(id){
      var p = prev.items[id];
      if (p.t.indexOf('ct_') !== 0){ had++; per[p.t] = per[p.t] || { n:0, lost:0 }; per[p.t].n++; }
      if (cur.items[id] || isEx(id)) return;
      lost.push(id); if (per[p.t]) per[p.t].lost++;
    });
    /* 사고 막기 — 한 갈래(20개 이상)가 통째로 비었거나 전체의 절반 넘게 사라졌으면 표시하지 않는다.
       (만든 탭을 지우는 일은 확인 창을 거친 것이라 셈에서 뺀다) */
    var bulk = 0, wiped = {};
    Object.keys(per).forEach(function(t){ bulk += per[t].lost; if (per[t].n >= 20 && per[t].lost === per[t].n) wiped[t] = 1; });
    var accident = bulk >= 10 && bulk > had * 0.5;
    lost.forEach(function(id){
      var p = prev.items[id];
      if (per[p.t] && (accident || wiped[p.t])) return;
      if (dead(map(), id)) return;
      var old = map()[id], g = { id:id, t:p.t, at:Math.max(now, old && old.back ? old.back + 1 : 0), e:touch(p.o), h:hash(p.o) };
      if (old && old.back) g.back = old.back;
      if (edited[p.t]) g.w = edited[p.t].slice(0, 5);
      m[id] = g;
    });
    var gl = Object.keys(prev.groups).filter(function(id){ return !cur.groups[id] && !fixed(id) && !isEx(id); });
    if (!(gl.length >= 5 && !Object.keys(cur.groups).length)) gl.forEach(function(id){
      if (dead(map(), id)) return;
      var old = map()[id], g = { id:id, t:prev.groups[id], g:1, at:Math.max(now, old && old.back ? old.back + 1 : 0) };
      if (old && old.back) g.back = old.back;
      m[id] = g;
    });
    if (known) Object.keys(cur.groups).forEach(function(id){ if (!prev.groups[id]) revive(map(), id); });
    if (m){ var a = toArr(m); if (a.length || known) d._gone = a; }
    return cur;
  }

  return { VK:VK, GK:GK, toMap:toMap, toArr:toArr, dead:dead, revive:revive, shouldDrop:shouldDrop, hash:hash, touch:touch,
           newer:newer, takeNewer:takeNewer,
           settle:settle, mergeInto:mergeInto, reviveStored:reviveStored, look:look, record:record };
})();

/* ══════════════════════════════════════════════════════════════════════
   노트 밖의 기록 합치기 (2026-12-23 · §0-BW) — 관심종목 · 투자 논거 · 매매 일지 · 자산 · D-DAY · 설정 …

   왜 덮였나
     노트(vault)가 아닌 묶음은 두 기기가 어긋나면 합치지 않고 '이 기기 것'을 통째로 올렸다. 그래서 휴대폰에서 담은
     종목 · 고친 수량이, 그 사실을 모르는 노트북이 무언가 저장하는 순간(시세 자동 저장만으로도) 사라졌다.

   어떻게 막나 — 바탕을 두고 셋을 견준다
     기기마다 '마지막으로 클라우드와 맞춘 내용'의 지문을 항목마다 적어 둔다(바탕 · nn_item_base_v1).
       · 바탕과 같은 쪽은 안 고친 것 → 고친 쪽을 둔다.   · 둘 다 고쳤으면 나중에 고친 쪽(nn_item_time_v1).
       · 한쪽에만 있으면: 바탕에 없던 것 = 새로 더한 것 → 남긴다. 바탕 그대로이고 다른 쪽에 지운 때가 적혀 있으면 = 지운 것 → 뺀다.
         지웠어도 다른 쪽에서 고쳤으면 남긴다. 지운 때가 안 적혀 있으면 지운 것이 아니라 잃은 것으로 보고 남긴다.
       · 두 기기가 거의 동시에 올려 클라우드가 뒤로 갔으면(고친 때가 이 기기보다 이르다) 이 기기의 새것을 지키고 다시 올린다.
     고친 때는 클라우드 문서에도 칸 하나(nn_item_ed_v1)로 같이 올린다 — 옛 화면은 이 칸을 모르므로 없으면 '옛 화면이 올린 것'이다.
       옛 화면이 올린 값이 이 기기가 예전에 본 옛 값이면 받지 않는다(옛 내용을 든 채 올린 것이다).

   ⚠ 숫자는 섞지 않는다. 자산 · 주식 · 매매 기록은 한 줄(수량 · 평단 · 통화 …)을 통째로 한쪽 것으로 둔다. 더하지도 평균 내지도 않는다.
     저절로 바뀌는 칸(지금 시세 · 배당 · 환율)만 따로 본다 — 안 그러면 시세 자동 저장이 '나중에 고친 것'이 되어 수량을 덮는다.
   ⚠ 애매하면 남긴다. 목록이 한꺼번에 비어 버린 저장(10개 이상 · 절반 넘게)은 사고로 보고 지운 것으로 치지 않는다.

   모양(칸마다 어떻게 견줄지)은 SHAPE 표 한 곳. 표에 없는 새 칸은 통째로 하나로 본다(나중에 고친 쪽).
     { list, id }  목록 — 항목마다        { map }  이름표 묶음 — 이름표마다
     { rec, free } 한 항목 — free 면 칸마다 따로, 아니면 통째로 한 덩어리. f: 칸마다 다른 모양 · tie: 함께 다닐 칸들
     { rows } 복습 기록 — 양쪽을 모은다    max  늦은 쪽    quiet  저절로 바뀌는 칸(밀려도 알리지 않는다)
   ══════════════════════════════════════════════════════════════════════ */
window.__nnKeep = (function(){
  var ED = 'nn_item_ed_v1', KEEP_MS = 180 * 86400000, MAX_T = 2500, MAX_P = 1500;
  function isObj(v){ return !!v && typeof v === 'object' && !Array.isArray(v); }
  function has(o, k){ return Object.prototype.hasOwnProperty.call(o, k); }

  /* ── 모양 표 ── */
  var ATOM = {}, Q = { quiet:1 }, MAXV = { max:1, quiet:1 };
  var WHOLE = { rec:1 };
  function list(id, item, o){ var n = { list:1, id:id, item:item || ATOM }; if (o) Object.keys(o).forEach(function(k){ n[k] = o[k]; }); return n; }
  function map(item, f){ return { map:1, item:item || ATOM, f:f || {} }; }
  function key(){ var a = arguments; return function(x){ for (var i = 0; i < a.length; i++) if (isObj(x) && x[a[i]] !== undefined && x[a[i]] !== null && x[a[i]] !== '') return a[i] + ':' + x[a[i]]; return null; }; }
  var byId = key('id'), SAME = function(){ return null; };      /* SAME: 이름표가 없는 것 — 내용이 같으면 같은 것 */
  var WORDS = list(SAME, ATOM);
  var SHAPE = {
    nn_watchlist_v1: list(function(x){ return isObj(x) && x.sym ? x.market + ':' + String(x.sym).toLowerCase() : null; }, WHOLE),
    nn_wl_memo_v1: map(), nn_wl_alert_v1: map(), nn_wl_names_v1: map(Q), nn_wl_view_v1: { rec:1, free:1, quiet:1 },
    nn_rx_follow_v1: map({ rec:1, free:1 }, { _t:MAXV, _tbMig:WORDS }),
    nn_rx_pins_v1: map({ rec:1, free:1, f:{ pin:WORDS, hide:WORDS } }, { _t:MAXV }), nn_rx_crit_v1: map(map(), { _t:MAXV }), nn_rx_univ_v1: WORDS,
    nn_conviction_v1: list(byId, { rec:1, free:1, f:{ history:list(SAME, ATOM), updatedAt:MAXV } }),
    nn_journal_v1: list(byId, { rec:1, free:1, tie:['date', 'action', 'asset', 'price', 'qty', 'ccy', 'fx', 'fee', 'ratio', 'pos'] }),
    nn_review_v1: map({ rec:1, free:1 }), nn_diary_v1: map(), nn_week_note_v1: map(), nn_book_goal_v1: map(),
    nn_dday_v1: list(byId, WHOLE), nn_dday_hide_v1: WORDS, nn_relations_v1: list(byId, WHOLE), nn_thread_meta_v1: map(),
    nn_custom_tabs_v1: list(byId, WHOLE), nn_hidden_tabs_v1: WORDS, nn_thesis_tags_v1: WORDS, nn_book_categories_v1: list(key('name'), WHOLE),
    nn_bg_list_v1: list(byId, WHOLE), nn_macrowatch_v1: list(key('url', 'name'), WHOLE), nn_recent_v1: list(key('t'), WHOLE, { quiet:1 }),
    nn_apt_fav_v1: list(function(x){ return isObj(x) && x.apt ? x.lawd + ':' + x.apt : null; }, WHOLE), nn_ticker_v1: map(),
    nn_share_map_v1: map(), nn_share_bulk_v1: map(), nn_policy_v1: { rec:1, free:1, quiet:1 },
    nn_bq_state_v1: { rec:1, free:1, tie:['day', 'set', 'i'], quiet:1, f:{ seen:map(Q), hide:map(), keep:map() } },
    nn_srs_log_v1: { rows:3000 },
    nn_tb_watch: list(key('sym'), { rec:1, free:1, f:{ m:Q } }),
    nn_hold_v2: list(key('sym', 'tk'), WHOLE), nn_hold_order: list(SAME, ATOM, { quiet:1 }),
    nn_hub_v1: list(key('url', 'name'), WHOLE), nn_refdesk_v1: list(key('label'), { rec:1, free:1, f:{ chips:list(key('url', 'name'), WHOLE) } }),
    nn_masters_v2: { rec:1, free:1, f:{ list:list(byId, WHOLE) } },
    nn_assets_v1: { rec:1, free:1, f:{
      fx:Q, blur:Q, assets:list(byId, WHOLE), debts:list(byId, WHOLE), incomes:list(byId, WHOLE), realty:list(byId, WHOLE), divGoals:list(byId, WHOLE),
      stocks:list(byId, { rec:1, f:{ curPrice:Q, divPerShare:Q, name:ATOM, led:ATOM } }), sectors:WORDS, snapshots:list(key('d'), WHOLE), goal:map(), rebal:map() } }
      /* scenario · paper(모의 투자: 현금 · 보유 · 거래가 서로 맞아야 한다)는 통째로 */
  };

  /* ── 지문 — 빈 값('' · null · [] · {})은 모두 '없음'으로 같게 본다 ── */
  function empty(v){ return v === undefined || v === null || v === '' || (typeof v === 'object' && !Object.keys(v).length); }
  function canon(v){
    if (Array.isArray(v)) return '[' + v.map(function(x){ return empty(x) ? 'null' : canon(x); }).join(',') + ']';
    if (isObj(v)) return '{' + Object.keys(v).filter(function(k){ return !empty(v[k]); }).sort().map(function(k){ return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}';
    return JSON.stringify(v);
  }
  function hash(s){
    var a = 0xdeadbeef, b = 0x41c6ce57, i, c;
    for (i = 0; i < s.length; i++){ c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }
  function hv(v){ return empty(v) ? '' : hash(canon(v)); }

  /* 저장본(글자) → 값. 표에 있는 칸만 풀어 보고, 모양이 다르면 통째로 하나 */
  function fits(n, v){ return n.list || n.rows ? Array.isArray(v) : (n.map || n.rec ? isObj(v) : true); }
  function parse(k, raw){
    if (raw === null || raw === undefined) return { n:ATOM, v:undefined, raw:raw };
    var n = SHAPE[k];
    if (n) try{ var v = JSON.parse(raw); if (fits(n, v)) return { n:n, v:v, raw:raw }; }catch(e){}
    return { n:ATOM, v:raw, raw:raw, odd:!!n };
  }
  /* 목록의 항목마다 이름표 — 같은 이름표가 또 나오면 뒤에 번호 */
  function ids(n, a){
    var seen = {};
    return a.map(function(x){
      var id = n.id(x); if (id === null) id = '=' + (typeof x === 'string' && x.length < 40 ? x : hash(canon(x)));
      id = id.replace(/\//g, '\u2215');
      seen[id] = (seen[id] || 0) + 1;
      return seen[id] > 1 ? id + '~' + seen[id] : id;
    });
  }
  function names(n, L, C){ var o = {}, r = []; [L, C].forEach(function(x){ Object.keys(x || {}).forEach(function(k){ if (!has(o, k)){ o[k] = 1; r.push(k); } }); }); return r; }
  function pick(o, ks){ var r = {}; ks.forEach(function(k){ if (o && has(o, k)) r[k] = o[k]; }); return r; }
  /* 한 항목을 견줄 덩어리로 나눈다 → [{p: 자리 이름, ks: 칸들, n: 모양}] */
  function split(n, L, C){
    var f = n.f || {}, tie = n.tie || [], rest = [], out = [];
    names(n, L, C).forEach(function(k){
      if (has(f, k)) out.push({ p:k, ks:[k], n:f[k] });
      else if (tie.indexOf(k) >= 0) return;
      else if (n.free) out.push({ p:k, ks:[k], n:ATOM });
      else rest.push(k);
    });
    if (tie.length) out.push({ p:'*', ks:tie, n:ATOM, many:1 });
    if (rest.length) out.push({ p:'*', ks:rest, n:ATOM, many:1 });
    return out;
  }
  /* 항목 하나의 지문 — 지웠는지 · 그 뒤로 고쳤는지 볼 때. 저절로 바뀌는 칸은 빼고 */
  function solid(n, v){
    if (n.quiet && !n.rec && !n.list && !n.map) return undefined;
    if ((n.rec || n.map) && isObj(v)){
      var o = {};
      Object.keys(v).forEach(function(k){ var c = n.f && has(n.f, k) ? n.f[k] : (n.map ? n.item : ATOM), s = c.list || c.map || c.rec || !c.quiet ? v[k] : undefined; if (s !== undefined) o[k] = s; });
      return o;
    }
    return v;
  }
  function itemHash(n, v){ return hv(solid(n, v)) || '0'; }

  /* 값 하나의 모든 자리 → { 자리: 지문 }. quiet: 저절로 바뀌는 자리 · item: 항목(더하고 지우는 단위) 자리 */
  function atoms(n, v, p, out, q, it){
    if (n.rows) return;
    if (n.list && Array.isArray(v)){
      var a = ids(n, v);
      a.forEach(function(id, i){ var s = p + id; out[s] = itemHash(n.item, v[i]); it[s] = 1; if (n.quiet) q[s] = 1; if (n.item.f || n.item.free) atoms(n.item, v[i], s + '/', out, q, it); });
      out[p + '#'] = hash(a.join('|')); q[p + '#'] = 1;
      return;
    }
    if (n.map && isObj(v)){
      Object.keys(v).forEach(function(k){
        var c = has(n.f, k) ? n.f[k] : n.item, s = p + k.replace(/\//g, '\u2215');
        if (c === ATOM || c.quiet || !fits(c, v[k])){ out[s] = hv(v[k]) || '0'; if (c.quiet) q[s] = 1; else it[s] = 1; }
        else { if (!has(n.f, k)){ out[s] = itemHash(c, v[k]); it[s] = 1; } atoms(c, v[k], s + '/', out, q, it); }
      });
      return;
    }
    if (n.rec && isObj(v)){
      split(n, v, null).forEach(function(x){
        var s = p + x.p, w = x.many ? pick(v, x.ks) : v[x.p];
        if ((x.n.list || x.n.map || x.n.rec || x.n.rows) && fits(x.n, w)) atoms(x.n, w, s + '/', out, q, it);
        else { var h = hv(w); if (h) out[s] = h; if (x.n.quiet || n.quiet) q[s] = 1; }
      });
      return;
    }
    var h1 = hv(v); if (h1) out[p] = h1; if (n.quiet) q[p] = 1;
  }
  function look(k, raw){ var o = { h:{}, q:{}, it:{} }, x = parse(k, raw); if (raw !== null && raw !== undefined) atoms(x.n, x.v, x.n === ATOM ? '.' : '', o.h, o.q, o.it); return o; }

  /* ── 견주기 ── x: { b 바탕 | null, p 예전에 본 옛 지문들, n 이 판 뒤에 생긴 항목, tl · tc 고친 때, old 옛 화면이 올린 것 } */
  function stale(x, s, h){ var a = x.p && x.p[s]; return !!(x.old && a && a.indexOf(h) >= 0); }
  function decide(x, s, hl, hc, quiet){
    var tl = +x.tl[s] || 0, tc = +x.tc[s] || 0;
    if (hl === hc){ if (tl || tc) x.t[s] = Math.max(tl, tc); return '='; }
    var w = '', clash = false;
    if (x.b){
      var b = x.b[s] || ''; if (b === '0') b = '';
      if (hc === b) w = 'L';
      else if (hl === b) w = (x.old ? stale(x, s, hc) : tl > tc) ? 'L' : 'C';
      else if (stale(x, s, hc)) w = 'L';
    } else if (!hl || !hc) w = hl ? 'L' : 'C';
    if (!w){ clash = true; w = tc > tl ? 'C' : 'L'; }
    var t = w === 'C' ? tc : tl; if (t) x.t[s] = t;
    if (!quiet){
      if (clash){ if (w === 'C') x.r.lostL++; else x.r.lostC++; }
      if (w === 'C') x.r.got++;
    }
    return w;
  }
  function later(a, b){ return (typeof a === typeof b ? a >= b : String(a) >= String(b)) ? a : b; }

  /* 한쪽에만 있는 항목을 남길 것인가. side: 있는 쪽. 없는 쪽에 적힌 때 = 지운 때 */
  function keepOne(x, s, h, side, quiet){
    var known = !!(x.b && has(x.b, s)), same = known && x.b[s] === h, tl = +x.tl[s] || 0, tc = +x.tc[s] || 0, drop;
    if (side === 'L') drop = same && (x.old ? !(x.n && x.n[s]) : tc > tl);      /* 옛 화면은 지운 때를 못 적는다 — 이 판 뒤에 생긴 항목이면 몰라서 빠진 것으로 본다 */
    else drop = (known && !same) ? stale(x, s, h) : (!x.mass && !!x.b && (x.old ? (known ? tl > 0 : tl > 0 && stale(x, s, h)) : tl > tc));
    var own = side === 'L' ? tl : tc, other = side === 'L' ? tc : tl;
    if (!drop){
      if (own || other) x.t[s] = other >= own && other ? other + 1 : own;      /* 지운 때보다 늦게 적어 둔다 — 안 그러면 다음 기기가 다시 지운다 */
      if (side === 'C' && !quiet) x.r.got++;
    } else { x.t[s] = side === 'L' && tc <= tl ? Math.max(Date.now(), tl + 1) : Math.max(tl, tc); if (!quiet){ if (side === 'L') x.r.dropped++; else x.r.gone++; } }
    return !drop;
  }
  /* 남긴 항목 속의 고친 때도 챙긴다 */
  function carry(x, s, side){ var t = side === 'L' ? x.tl : x.tc; Object.keys(t).forEach(function(k){ if (k.indexOf(s + '/') === 0) x.t[k] = t[k]; }); }

  function merge(n, L, C, p, x, quiet){
    var i;
    quiet = quiet || !!n.quiet;
    if (n.rows){
      var seen = {}, all = [];
      [L, C].forEach(function(a){ (Array.isArray(a) ? a : []).forEach(function(e){ var k = Array.isArray(e) ? e[0] + '|' + e[1] : canon(e); if (!seen[k]){ seen[k] = 1; all.push(e); } }); });
      all.sort(function(a, b){ return (a && a[1] || 0) - (b && b[1] || 0); });
      return all.length > n.rows ? all.slice(-n.rows) : all;
    }
    if (n.list && Array.isArray(L) && Array.isArray(C)){
      var li = ids(n, L), ci = ids(n, C), lm = {}, cm = {}, res = {}, mass0 = x.mass;
      li.forEach(function(id, j){ lm[id] = L[j]; }); ci.forEach(function(id, j){ cm[id] = C[j]; });
      if (x.b){
        var had = ci.filter(function(id){ return has(x.b, p + id); }), lost = had.filter(function(id){ return !has(lm, id); });
        if (lost.length >= 10 && lost.length > had.length * 0.5) x.mass = true;
      }
      names(n, lm, cm).forEach(function(id){
        var s = p + id, inL = has(lm, id), inC = has(cm, id);
        if (inL && inC){ res[id] = part(n.item, lm[id], cm[id], s, x, quiet); return; }
        if (keepOne(x, s, itemHash(n.item, inL ? lm[id] : cm[id]), inL ? 'L' : 'C', quiet)){ res[id] = inL ? lm[id] : cm[id]; carry(x, s, inL ? 'L' : 'C'); }
      });
      x.mass = mass0;
      /* 순서 — 바꾼 쪽의 순서를 바탕으로, 다른 쪽에만 있는 것은 제 앞의 항목 뒤에 끼운다 */
      var w = decide(x, p + '#', hash(li.join('|')), hash(ci.join('|')), true), a = w === 'C' ? ci : li, o = w === 'C' ? li : ci;
      var out = a.filter(function(id){ return has(res, id); });
      o.forEach(function(id, j){
        if (!has(res, id) || out.indexOf(id) >= 0) return;
        var at = -1; for (var z = j - 1; z >= 0 && at < 0; z--) at = out.indexOf(o[z]);
        out.splice(at + 1, 0, id);
      });
      return out.map(function(id){ return res[id]; });
    }
    if (n.map && isObj(L) && isObj(C)){
      var m = {};
      names(n, L, C).forEach(function(k){
        var own = has(n.f, k), c = own ? n.f[k] : n.item, s = p + k.replace(/\//g, '\u2215'), inL = has(L, k), inC = has(C, k), v;
        if (inL && inC){ v = part(c, L[k], C[k], s, x, quiet); if (v !== undefined) m[k] = v; return; }
        if (own || c.quiet){ m[k] = inL ? L[k] : C[k]; return; }
        var it = inL ? L[k] : C[k], h = c === ATOM || !fits(c, it) ? (hv(it) || '0') : itemHash(c, it);
        if (keepOne(x, s, h, inL ? 'L' : 'C', quiet)){ m[k] = it; carry(x, s, inL ? 'L' : 'C'); }
      });
      return m;
    }
    if (n.rec && isObj(L) && isObj(C)){
      var r = {}, take = {};
      split(n, L, C).forEach(function(g){
        var s = p + g.p, a1 = g.many ? pick(L, g.ks) : L[g.p], b1 = g.many ? pick(C, g.ks) : C[g.p];
        if (g.many){ var from = decide(x, s, hv(a1), hv(b1), quiet) === 'C' ? C : L; g.ks.forEach(function(k){ if (has(from, k)) take[k] = from[k]; }); }
        else { var v = part(g.n, a1, b1, s, x, quiet); if (v !== undefined) take[g.p] = v; }
      });
      names(n, L, C).forEach(function(k){ if (has(take, k)) r[k] = take[k]; });
      return r;
    }
    return one(n, L, C, p, x, quiet);
  }
  function one(n, L, C, s, x, quiet){
    if (n.max && !empty(L) && !empty(C)){ if (L !== C) x.t[s] = Math.max(+x.tl[s] || 0, +x.tc[s] || 0); return later(L, C); }
    var w = decide(x, s, hv(L), hv(C), quiet || !!n.quiet);
    return w === 'C' ? C : (w === '=' && L === undefined ? C : L);
  }
  /* 자리 하나 — 속을 나눠 볼 수 있는 모양이면 안으로, 아니면 통째로 */
  function part(n, L, C, s, x, quiet){
    if ((n.list || n.map || n.rec || n.rows) && (fits(n, L) || L === undefined) && (fits(n, C) || C === undefined) && !(L === undefined && C === undefined)){
      var e = n.list || n.rows ? [] : {};
      if (n.rec && !n.free && !n.f) return one(ATOM, L, C, s, x, quiet);        /* 통째로 한 덩어리 */
      if (n.item !== ATOM || n.list || n.map || n.rec || n.rows) return merge(n, L === undefined ? e : L, C === undefined ? e : C, s + '/', x, quiet);
    }
    return one(n, L, C, s, x, quiet);
  }

  /* 칸 하나 합치기 — x.b 가 null 이면 바탕을 모르는 것(이 판을 처음 쓰는 기기) */
  function mergeKey(k, lraw, craw, x){
    if (typeof craw !== 'string') return lraw;
    if (lraw === null || lraw === undefined) return craw;      /* 이 기기에 칸이 없다 — 지운 것인지 알 수 없으니 받는다 */
    if (lraw === craw) return craw;
    var l = parse(k, lraw), c = parse(k, craw);
    if (l.odd && !c.odd){ x.r.lostL++; return craw; }           /* 이 기기 것이 깨졌다 */
    if (c.odd && !l.odd){ x.r.lostC++; return lraw; }
    if (l.n === ATOM || c.n === ATOM) return one(ATOM, lraw, craw, '.', x, false);
    var m = merge(l.n, l.v, c.v, '', x, false), cm = canon(m);
    return cm === canon(c.v) ? craw : (cm === canon(l.v) ? lraw : JSON.stringify(m));
  }

  /* ── 묶음 하나 ──
     keys: 묶음의 칸들 · local(k): 이 기기의 저장본 · cd: 클라우드 문서 · led: 장부 { base:{칸:{b, p, n}}, time:{칸:{자리:ms}} }
     → { out:{칸: 저장본}, t:{칸:{자리:ms}}, changed:[이 기기와 달라진 칸], behind: 클라우드와 다른가, r:{ 셈 } } */
  function mergeGroup(keys, local, cd, led){
    var ct = readTimes(cd), res = { out:{}, t:{}, changed:[], behind:false, r:{ lostL:0, lostC:0, got:0, dropped:0, gone:0 } };
    keys.forEach(function(k){
      var l = local(k), c = typeof cd[k] === 'string' ? cd[k] : null, B = led.base[k];
      var x = { b:B ? B.b : null, p:B && B.p, n:B && B.n, tl:led.time[k] || {}, tc:(ct && ct[k]) || {}, old:!ct, t:{}, r:res.r };
      var m = mergeKey(k, l, c, x);
      if (l === null && c === null) return;
      res.out[k] = m;
      if (c === null || l === null || l === c) x.t = union(x.tl, x.tc);
      else [x.tl, x.tc].forEach(function(t){ Object.keys(t).forEach(function(s){ if (!has(x.t, s)) x.t[s] = Math.max(+x.tl[s] || 0, +x.tc[s] || 0); }); });      /* 지운 때도 같이 나른다 */
      if (Object.keys(x.t).length) res.t[k] = x.t;
      if (m !== l && !(l !== null && c !== null && sameKey(k, m, l))) res.changed.push(k);
      if (m !== c) res.behind = true;
    });
    return res;
  }
  function sameKey(k, a, b){ if (a === b) return true; if (!SHAPE[k]) return false; try{ return canon(JSON.parse(a)) === canon(JSON.parse(b)); }catch(e){ return false; } }
  function union(a, b){ var o = {}; [a, b].forEach(function(m){ Object.keys(m || {}).forEach(function(s){ o[s] = Math.max(+o[s] || 0, +m[s] || 0); }); }); return o; }

  /* 고친 때 — 클라우드 문서에 넣고 빼기 */
  function readTimes(cd){ try{ var o = JSON.parse(cd[ED]); return o && isObj(o.t) ? o.t : null; }catch(e){ return null; } }
  function prune(t){
    var a = [], cut = Date.now() - KEEP_MS, o = {};
    Object.keys(t || {}).forEach(function(k){ Object.keys(t[k]).forEach(function(s){ if (+t[k][s] > cut) a.push([k, s, +t[k][s]]); }); });
    if (a.length > MAX_T){ a.sort(function(x, y){ return y[2] - x[2]; }); a.length = MAX_T; }
    a.forEach(function(e){ (o[e[0]] = o[e[0]] || {})[e[1]] = e[2]; });
    return o;
  }
  function writeTimes(t){ return JSON.stringify({ v:1, t:prune(t) }); }

  /* 저장할 때 — 무엇이 바뀌었는지 찾아 고친 때를 적는다(없어진 항목에는 지운 때). 앞의 때보다 늘 크게(시계가 느린 기기라도 '보고 이어 고친 것'은 안 진다) */
  function under(s, gone){ for (var i = s.indexOf('/'); i > 0; i = s.indexOf('/', i + 1)) if (gone(s.slice(0, i))) return true; return false; }
  function mark(time, k, a, b, now){
    var t = time[k] || {}, n = 0;
    function put(s){ t[s] = Math.max(now, (+t[s] || 0) + 1); n++; }
    Object.keys(b).forEach(function(s){ if (a[s] !== b[s]) put(s); });
    Object.keys(a).forEach(function(s){ if (!has(b, s) && s.slice(-1) !== '#' && !under(s, function(p){ return has(a, p) && !has(b, p); })) put(s); });
    if (n) time[k] = t;
    return n > 0;
  }
  function stamp(time, k, oldRaw, newRaw, now){
    if (oldRaw === newRaw || (SHAPE[k] && SHAPE[k].rows)) return false;
    return mark(time, k, look(k, oldRaw).h, look(k, newRaw).h, now);
  }
  /* 백업으로 되돌린 칸 — 바탕과 달라진 것은 모두 지금 고친(지운) 것 */
  function restored(led, k, raw, now){ if (raw === null || (SHAPE[k] && SHAPE[k].rows)) return; mark(led.time, k, led.base[k] ? led.base[k].b : {}, look(k, raw).h, now); }

  /* 맞춘 뒤 장부 고치기 — local: 이 기기에 지금 있는 것 · cloud: 방금 클라우드와 맞춘 것 · t: 그 고친 때
     둘이 같은 자리만 바탕을 옮긴다. 다른 자리(다른 기기 것이라 아직 이 기기에 안 넣은 것)는 옛 바탕 그대로 → 다음에 받는다 */
  function settle(led, k, local, cloud, t){
    if (cloud === null || cloud === undefined) return;
    if (SHAPE[k] && SHAPE[k].rows) return;
    var first = !led.base[k], B = led.base[k] || { b:{} }, l = look(k, local), c = local === cloud ? l : look(k, cloud), b = {}, P = B.p || {}, N = B.n || {}, T = led.time[k] || {}, s;
    for (s in l.h) if (l.h[s] === c.h[s]){
      b[s] = l.h[s];
      if (!l.q[s] && has(B.b, s) && B.b[s] !== l.h[s]){ var a = (P[s] || []).filter(function(h){ return h !== B.b[s] && h !== l.h[s]; }); a.push(B.b[s]); delete P[s]; P[s] = a.slice(-4); }
      if (l.it[s] && !first && !has(B.b, s)) N[s] = 1;
      if (t && +t[s]) T[s] = +t[s];
    }
    for (s in B.b) if (!has(b, s) && (has(l.h, s) || has(c.h, s))) b[s] = B.b[s];
    Object.keys(N).forEach(function(z){ if (!has(b, z)) delete N[z]; });
    /* 양쪽에서 없어진 항목 — 지운 때와 마지막 지문은 남겨 둔다(그 사실을 모르는 기기가 되살리지 못하게) */
    for (s in B.b) if (!has(b, s) && B.b[s] && !l.q[s] && s.slice(-1) !== '#' && !under(s, function(p){ return !has(l.h, p) && has(B.b, p); })) P[s] = (P[s] || []).filter(function(h){ return h !== B.b[s]; }).concat(B.b[s]).slice(-4);
    if (t) Object.keys(t).forEach(function(z){ if (!has(l.h, z) && !has(c.h, z)) T[z] = +t[z]; });
    Object.keys(T).forEach(function(z){ if (!has(l.h, z) && !has(c.h, z) && under(z, function(p){ return has(T, p) && !has(l.h, p) && !has(c.h, p); })) delete T[z]; });
    var pk = Object.keys(P); if (pk.length > MAX_P) pk.slice(0, pk.length - MAX_P).forEach(function(z){ delete P[z]; });
    var nb = { b:b }; if (Object.keys(P).length) nb.p = P; if (Object.keys(N).length) nb.n = N;
    led.base[k] = nb;
    if (Object.keys(T).length) led.time[k] = T; else delete led.time[k];
  }

  return { ED:ED, SHAPE:SHAPE, look:look, mergeGroup:mergeGroup, mergeKey:mergeKey, readTimes:readTimes, writeTimes:writeTimes, prune:prune, stamp:stamp, restored:restored, settle:settle, sameKey:sameKey };
})();

window.KnowledgeNotes = {
  data: { books: [], lexicon: [], economics: [], media: [], thesis: [] },
  activeIds: { books: null, lexicon: null, economics: null, media: null, thesis: null },

  /* ── 기록 보호 (2026-11) ──────────────────────────────────────────
     _ready       저장본을 다 읽기 전에는 false. 그동안 save() 는 아무것도 쓰지 않는다.
                  (읽기 전의 빈 data 가 저장본을 덮어쓰는 사고를 막는다 — 개선제안 F-1)
     _lastRaw     이 창이 마지막으로 읽었거나 쓴 저장본 그대로.
                  save() 직전에 저장소와 다르면 "다른 곳에서 바뀌었다"는 뜻이므로
                  덮어쓰지 않고 저장소 쪽을 다시 읽는다. */
  _ready: false,
  _lastRaw: null,
  _lastGroupsRaw: null,
  _seen: null,       /* 마지막으로 읽거나 저장했을 때 있던 글 · 칸 — 무엇이 지워졌는지는 이것과 견줘 안다 (§0-BQ) */

  init: function() {
    var self = this;
    if(!this._tablePopupBound){
      this._tablePopupBound = true;
      document.addEventListener('click', function(e){
        var inPopup = e.target.closest && e.target.closest('.nn-table-popup');
        var inCell = e.target.closest && e.target.closest('table.nn-table td');
        if(!inPopup && !inCell) self.hideTablePopup();
      }, true);
    }

    this._loadStore();          /* 이미 읽었으면 아무 일도 하지 않는다 */

    this.renderSidebar('books');
    this.renderSidebar('lexicon');
    this.renderSidebar('economics');
    this.renderSidebar('media');
  },

  /* 저장본 읽기 — 스크립트가 실행되는 즉시 한 번 (파일 맨 아래에서 호출).
     예전에는 init() 안에 있어서 그림까지 다 내려받은 뒤(window load)에야 읽었고,
     그 전에 다른 모듈이 save() 하면 빈 data 가 저장본을 덮어썼다. */
  _loadStore: function() {
    if (this._ready) return;
    var saved = null, hadSaved = false;
    try {
      saved = localStorage.getItem('nn_knowledge_vault_v2');
      if (saved) {
        this.data = JSON.parse(saved);
        if (!this.data || typeof this.data !== 'object' || Array.isArray(this.data)) throw new Error('vault shape');
        hadSaved = true;   /* 읽은 저장본이 있다 — 예시가 거기 없으면 회장님이 지운 것 (아래 '예시 넣기') */
// 📡 인텔리전스 리서치 전용 다차원 서브 메모리 할당
      this.data.holdIntel = this.data.holdIntel || {};
      this.data.thesis = this.data.thesis || [];
      } else {
        var initialBookContent = 
          '<div class="nn-callout"><span class="nn-callout-icon" contenteditable="false">💡</span><div class="nn-callout-body"><b>한 줄 총평:</b> 돈을 다루는 능력은 수학적 지능이 아니라 마음의 성향, 즉 심리의 문제다. 살아남는 자가 통찰을 얻는다.</div></div>' +
          '<p><br></p>' +
          '<table class="nn-table" style="width:100%;">' +
          '<tbody>' +
          '<tr><td style="background:#f5f3ee;font-weight:600;width:30%;">도서명</td><td style="background:#f5f3ee;font-weight:600;width:25%;">저자</td><td style="background:#f5f3ee;font-weight:600;width:25%;">평점</td><td style="background:#f5f3ee;font-weight:600;width:20%;">완독일</td></tr>' +
          '<tr><td>돈의 심리학</td><td>모건 하우절</td><td>⭐⭐⭐⭐⭐</td><td>2026.06.24</td></tr>' +
          '</tbody>' +
          '</table>' +
          '<p><br></p>' +
          '<h3>내 마음에 남은 핵심 문장들</h3>' +
          '<ul>' +
          '<li>"부자가 되는 것보다 부자로 남는 것이 더 어렵다. 여기에는 겸손함과 생존 능력이 필요하다."</li>' +
          '<li>"내가 원할 때, 원하는 사람과, 원하는 만큼 시간을 보낼 수 있다는 것. 그것이 돈이 주는 가장 큰 배당금이다."</li>' +
          '<li>"남들의 눈치나 유행에 휩쓸리지 않고, 나만의 자산 스케줄을 유지하는 독립성이 최고의 자산 방어 기제다."</li>' +
          '</ul>' +
          '<hr>' +
          '<h3>삶에 변화를 줄 행동 지침 (Action Item)</h3>' +
          '<div class="nn-check" contenteditable="false"><input type="checkbox"><span>매월 수입의 일정 비율은 자산 시장의 등락과 상관없이 무조건 적립식 우량주/ETF 매수하기</span></div>' +
          '<div class="nn-check" contenteditable="false"><input type="checkbox"><span>과시 소비성 지출 항목 점검하고 리서치 기록 도구 구독 자금으로 일원화하기</span></div>' +
          '<p><br></p>';

        this.data = {
          books: [],
          lexicon: [], economics: [], media: [], thesis: []
        };
      }
    } catch(e) {
      /* 저장본이 있는데 못 읽었다 — 버리지 않고 따로 보관해 둔다 */
      if (saved) this._rescueCorrupt(saved);
      this.data = { books: [], lexicon: [], economics: [], media: [], thesis: [] };
    }

    try {
    if(!this.groups) this.groups = {};
    var savedGroups = null;
    try { savedGroups = JSON.parse(localStorage.getItem('nn_knowledge_groups_v1')); } catch(e){}
    
    ['books', 'lexicon', 'economics', 'media'].forEach(function(t){
      if(!this.data[t]) this.data[t] = [];
      if(savedGroups && savedGroups[t]) {
        this.groups[t] = savedGroups[t];
        /* books 필수 3그룹 보정: 저장본에 누락된 기본 그룹 복원 */
        if (t === 'books') {
          var need = [
            { id: 'grp_books_wish', name: '사고 싶은 책 🛒', collapsed: false, parentId: null, icon: '🛒' },
            { id: 'grp_books_reading', name: '읽는 중 📖', collapsed: false, parentId: null, icon: '📖' },
            { id: 'grp_books_done', name: '완독 📚', collapsed: false, parentId: null, icon: '📚' }
          ];
          var have = this.groups[t].map(function(g){ return g.id; });
          need.forEach(function(ng, idx){ if(have.indexOf(ng.id)<0){ this.groups[t].splice(idx,0,ng); } }, this);
        }
        /* economics/media 예시 그룹 — 2026-12-21 바뀜(§0-BN)
           예전에는 저장본에 없으면 늘 다시 넣었다 → 회장님이 '(예시)' 칸을 지워도 새로고침마다 되살아났다.
           이제 저장본(그룹 목록)에 없으면 '지운 것'으로 보고 표시(_seedGone)만 남긴다.
           (이 칸은 처음부터 그룹 목록에 들어 있었으므로, 저장본에 없다는 것은 누군가 지웠다는 뜻이다) */
        if (t === 'economics' && !this.groups[t].some(function(g){ return g.id==='grp_econ_main'; })) this._seedGone('grp_econ_main', true);
        if (t === 'media' && !this.groups[t].some(function(g){ return g.id==='grp_media_main'; })) this._seedGone('grp_media_main', true);
        /* 예전 이름 → (예시) 라벨 1회 갱신 */
        this.groups[t].forEach(function(g){
          if(g.id==='grp_econ_main' && g.name==='핵심 개념 📈') g.name='핵심 개념 (예시) 📈';
          if(g.id==='grp_media_main' && g.name==='아카이브 🎬') g.name='아카이브 (예시) 🎬';
        });
      } else {
        if (t === 'books') {
          this.groups[t] = [
            { id: 'grp_books_wish', name: '사고 싶은 책 🛒', collapsed: false, parentId: null, icon: '🛒' },
            { id: 'grp_books_reading', name: '읽는 중 📖', collapsed: false, parentId: null, icon: '📖' },
            { id: 'grp_books_done', name: '완독 📚', collapsed: false, parentId: null, icon: '📚' }
          ];
        } else if (t === 'lexicon') {
          this.groups[t] = [
            { id: 'grp_lexicon_econ', name: '경제 관련 📊', collapsed: false, parentId: null, icon: '📊' },
            { id: 'grp_lexicon_general', name: '일반 관련 💡', collapsed: false, parentId: null, icon: '💡' },
            { id: 'grp_lexicon_english', name: '영어 단어 🔤', collapsed: false, parentId: null, icon: '📇' }
          ];
        } else if (t === 'economics') {
          this.groups[t] = [ { id: 'grp_econ_main', name: '핵심 개념 (예시) 📈', collapsed: false, parentId: null, icon: '📈' } ];
        } else if (t === 'media') {
          this.groups[t] = [ { id: 'grp_media_main', name: '아카이브 (예시) 🎬', collapsed: false, parentId: null, icon: '🎬' } ];
        } else {
          this.groups[t] = [];
        }
      }
      this.data[t].forEach(function(p){ if(!p.id) p.id = 'p_' + Math.random().toString(36).substr(2,9); });
      /* 예시 글 — 처음 온 사람(읽은 저장본이 없음)에게만 넣는다. 2026-12-21 바뀜(§0-BN)
         예전에는 저장본에 없고 '지운 표시'도 없으면 다시 넣었다. 그런데 표시가 생기기 전에 지웠거나,
         다른 기기 · 합치기를 거치며 표시가 빠진 저장본에서는 지운 예시가 되살아났다.
         예시는 메모리에 넣었다가 다음 저장 때 함께 저장되므로, 저장본에 없다면 지운 것이다 → 표시만 남긴다. */
      var SEEDS = { books: 'p_seed_lynch', economics: 'p_seed_econ', media: 'p_seed_media' };
      if (hadSaved && SEEDS[t] && !this._seedGone(SEEDS[t]) && !this.data[t].some(function(p){ return p && p.id === SEEDS[t]; })) {
        this._seedGone(SEEDS[t], true);
      }
      /* 예시 책: 서재가 비어있는 방문자에게 FROM MY LIBRARY 시연용 */
      if (t === 'books' && !this._seedGone('p_seed_lynch') && !this.data.books.some(function(b){ return b && b.id === 'p_seed_lynch'; })) {
        this.data.books.push({
          id: 'p_seed_lynch',
          title: '[예시] 전설로 떠나는 월가의 영웅',
          icon: '',
          cover: 'https://covers.openlibrary.org/b/isbn/0743200403-L.jpg',
          date: '2026-07-05',
          groupId: 'grp_books_done',
          content: '<div class="nn-props" contenteditable="false"><div class="nn-prop"><span class="np-k">✍️ 작가</span><span class="np-v" contenteditable="true" data-ph="비어 있음">피터 린치</span></div><div class="nn-prop"><span class="np-k">⭐ 별점</span><span class="np-stars" data-rating="4.5"><i class="st" data-v="1"><b class="h1" data-half="0.5"></b><b class="h2" data-half="1.0"></b></i><i class="st" data-v="2"><b class="h1" data-half="1.5"></b><b class="h2" data-half="2.0"></b></i><i class="st" data-v="3"><b class="h1" data-half="2.5"></b><b class="h2" data-half="3.0"></b></i><i class="st" data-v="4"><b class="h1" data-half="3.5"></b><b class="h2" data-half="4.0"></b></i><i class="st" data-v="5"><b class="h1" data-half="4.5"></b><b class="h2" data-half="5.0"></b></i></span></div><div class="nn-prop"><span class="np-k">🏷️ 종류</span><span class="np-cat" data-cat="투자"><span class="cat-chip">투자</span></span></div><div class="nn-prop"><span class="np-k">📅 읽기 시작한 날짜</span><span class="np-v" contenteditable="true" data-ph="예: 2026/07/01">2026/06/21 (일)</span></div><div class="nn-prop"><span class="np-k">🏁 다 읽은 날짜</span><span class="np-v" contenteditable="true" data-ph="예: 2026/07/08">2026/07/05 (일)</span></div></div><div class="np-note" contenteditable="false" style="border-left-color:rgba(127,168,212,.6)">📖 <b>이 책은 예시입니다.</b> BOOKS 사용법을 보여드리기 위한 샘플이에요. 위 작가·날짜·별점·종류를 눌러 직접 편집해 보고, 아래 구절도 자유롭게 바꿔보세요. 필요 없으면 카드의 ✕로 삭제하면 됩니다.</div><div style="font-weight:700;margin-top:12px">📌 인상 깊은 구절</div><div class="np-note" contenteditable="false">💡 점(•)에 쓴 문장은 이 책이 <b>완독</b> 그룹에 있을 때 홈 화면의 FROM MY LIBRARY 카드에 랜덤으로 표시됩니다. 백스페이스로 점을 지운 일반 줄은 표시되지 않아 자유 메모로 쓸 수 있어요.</div><ul><li>일상 속에서 위대한 기업의 단서를 가장 먼저 발견하는 사람은 언제나 평범한 개인 투자자다.</li><li>시장의 조정을 예측하려 애쓰다 잃은 돈이, 조정 그 자체로 잃은 돈보다 훨씬 많다.</li><li>텐베거의 비밀은 단순하다 — 뛰어난 기업을, 충분히 오래, 흔들리지 않고 보유하는 것.</li></ul><div><br></div>'
        });
      }
      /* 예시 페이지: economics / media (사용법 시연용) */
      if (t === 'economics' && !this._seedGone('p_seed_econ') && !this.data.economics.some(function(p){ return p && p.id === 'p_seed_econ'; })) {
        this.data.economics.push({ id: 'p_seed_econ', title: '[예시] 72의 법칙', icon: '📈', date: this._nowStr(), groupId: 'grp_econ_main', content: ECON_SEED_CONTENT });
      }
      if (t === 'media' && !this._seedGone('p_seed_media') && !this.data.media.some(function(p){ return p && p.id === 'p_seed_media'; })) {
        this.data.media.push({ id: 'p_seed_media', title: '[예시] TERAFAB — 사상 최대 반도체 팹', icon: '🎬', date: this._nowStr(), groupId: 'grp_media_main', url: 'https://www.youtube.com/watch?v=Txt3Wodav1o', content: 'Tesla·SpaceX·xAI가 로직·메모리·첨단 패키징을 한 지붕 아래 통합하는 초대형 반도체 제조 시설(TERAFAB) 구상. 수직 통합이 칩 공급망과 AI 하드웨어 경쟁에 어떤 의미인지 짚어볼 것. (예시 카드 — 링크를 붙이면 썸네일이 자동으로 뜹니다. ✕로 삭제하세요.)' });
      }
      /* 구버전 시드(예시 안내 없는)면 최신 안내 포함본으로 1회 교체 */
      if (t === 'books') {
        var _seed = this.data.books.filter(function(b){ return b && b.id === 'p_seed_lynch'; })[0];
        if (_seed && (_seed.content||'').indexOf('이 책은 예시입니다') === -1) {
          _seed.groupId = 'grp_books_done';
          _seed.content = '<div class="nn-props" contenteditable="false"><div class="nn-prop"><span class="np-k">✍️ 작가</span><span class="np-v" contenteditable="true" data-ph="비어 있음">피터 린치</span></div><div class="nn-prop"><span class="np-k">⭐ 별점</span><span class="np-stars" data-rating="4.5"><i class="st" data-v="1"><b class="h1" data-half="0.5"></b><b class="h2" data-half="1.0"></b></i><i class="st" data-v="2"><b class="h1" data-half="1.5"></b><b class="h2" data-half="2.0"></b></i><i class="st" data-v="3"><b class="h1" data-half="2.5"></b><b class="h2" data-half="3.0"></b></i><i class="st" data-v="4"><b class="h1" data-half="3.5"></b><b class="h2" data-half="4.0"></b></i><i class="st" data-v="5"><b class="h1" data-half="4.5"></b><b class="h2" data-half="5.0"></b></i></span></div><div class="nn-prop"><span class="np-k">🏷️ 종류</span><span class="np-cat" data-cat="투자"><span class="cat-chip">투자</span></span></div><div class="nn-prop"><span class="np-k">📅 읽기 시작한 날짜</span><span class="np-v" contenteditable="true" data-ph="예: 2026/07/01">2026/06/21 (일)</span></div><div class="nn-prop"><span class="np-k">🏁 다 읽은 날짜</span><span class="np-v" contenteditable="true" data-ph="예: 2026/07/08">2026/07/05 (일)</span></div></div><div class="np-note" contenteditable="false" style="border-left-color:rgba(127,168,212,.6)">📖 <b>이 책은 예시입니다.</b> BOOKS 사용법을 보여드리기 위한 샘플이에요. 위 작가·날짜·별점·종류를 눌러 직접 편집해 보고, 아래 구절도 자유롭게 바꿔보세요. 필요 없으면 카드의 ✕로 삭제하면 됩니다.</div><div style="font-weight:700;margin-top:12px">📌 인상 깊은 구절</div><div class="np-note" contenteditable="false">💡 점(•)에 쓴 문장은 이 책이 <b>완독</b> 그룹에 있을 때 홈 화면의 FROM MY LIBRARY 카드에 랜덤으로 표시됩니다. 백스페이스로 점을 지운 일반 줄은 표시되지 않아 자유 메모로 쓸 수 있어요.</div><ul><li>일상 속에서 위대한 기업의 단서를 가장 먼저 발견하는 사람은 언제나 평범한 개인 투자자다.</li><li>시장의 조정을 예측하려 애쓰다 잃은 돈이, 조정 그 자체로 잃은 돈보다 훨씬 많다.</li><li>텐베거의 비밀은 단순하다 — 뛰어난 기업을, 충분히 오래, 흔들리지 않고 보유하는 것.</li></ul><div><br></div>';
        }
      }
    }, this);
    } catch(e2) { try{ console.error('[notes] 기본 그룹 보정 실패', e2); }catch(_){} }
    try { this._dropGoneExamples(); } catch(e4) {}
    this._settleGone();

    /* 여기까지 왔으면 저장본을 읽은 것이다 — 이제부터 save() 를 허용한다 */
    try {
      this._lastRaw = localStorage.getItem('nn_knowledge_vault_v2');
      this._lastGroupsRaw = localStorage.getItem('nn_knowledge_groups_v1');
    } catch(e3) { this._lastRaw = null; this._lastGroupsRaw = null; }
    this._ready = true;
  },

  /* 예시 글(p_seed_*)을 사용자가 지웠는지 — 지운 것은 다음에 열어도 다시 넣지 않는다.
     표시는 저장본 안(data._seedGone)에 둔다. 그래야 동기화·백업·내보내기에 같이 따라간다.
     (예전에는 표시가 없어서, 지운 예시가 새로고침할 때마다 되살아났다) */
  _seedGone: function(id, set) {
    var d = this.data || {};
    if (set === undefined) return Array.isArray(d._seedGone) && d._seedGone.indexOf(id) >= 0;
    if (!Array.isArray(d._seedGone)) d._seedGone = [];
    var i = d._seedGone.indexOf(id);
    if (set && i < 0) d._seedGone.push(id);
    if (!set && i >= 0) d._seedGone.splice(i, 1);
  },

  /* 예시인가 — 예시 글(p_seed_* · 맥락 예시 rlx_*) · 예시 칸(grp_econ_main · grp_media_main · MEDIA 분류 칸 grp_media_*) */
  _isExampleId: function(id) {
    return /^(p_seed_|rlx_)/.test(String(id)) || /^grp_(econ_main|media_[a-z]+)$/.test(String(id));
  },

  /* 지운 표시가 있는데도 남아 있는 예시를 걷어낸다 (메모리만 · 다음 저장 때 함께) — 2026-12-21 (§0-BN)
     클라우드 합치기 · 백업 합치기는 '이 기기 것은 지우지 않는다'가 원칙이라,
     한 기기에서 지운 예시가 다른 기기의 옛 저장본을 타고 돌아올 수 있었다.
     예시만 대상이다 — 회장님이 쓴 글 · 만든 칸은 절대 건드리지 않는다. */
  _dropGoneExamples: function() {
    var d = this.data, self = this, n = 0;
    if (!d || !Array.isArray(d._seedGone) || !d._seedGone.length) return 0;
    var gone = {};
    d._seedGone.forEach(function(id){ if (self._isExampleId(id)) gone[id] = 1; });
    ['books', 'economics', 'media', 'lexicon', 'thesis'].forEach(function(t){
      var a = d[t];
      if (!Array.isArray(a)) return;
      for (var i = a.length - 1; i >= 0; i--) {
        if (a[i] && gone[a[i].id]) { if (self.activeIds && self.activeIds[t] === a[i].id) self.activeIds[t] = null; a.splice(i, 1); n++; }
      }
    });
    var G = this.groups || {};
    ['economics', 'media'].forEach(function(t){
      var g = G[t];
      if (!Array.isArray(g)) return;
      for (var i = g.length - 1; i >= 0; i--) {
        var x = g[i];
        if (!x || !gone[x.id]) continue;
        /* 칸을 지울 때와 똑같이 — 안의 글은 밖으로, 하위 칸은 한 단계 위로 */
        (d[t] || []).forEach(function(p){ if (p && p.groupId === x.id) p.groupId = null; });
        g.forEach(function(y){ if (y && y.parentId === x.id) y.parentId = x.parentId || null; });
        g.splice(i, 1); n++;
      }
    });
    return n;
  },

  /* 다른 기기에서 지운 글 · 칸이 저장본에 섞여 있으면 걷어내고(메모리만 · 다음 저장 때 함께), 지금 있는 것을 적어 둔다 (§0-BQ) */
  _settleGone: function() {
    var E = window.__nnGone, n = 0;
    try { n = E.settle(this.data, this.groups); } catch(e) { try{ console.warn('[notes] 지운 기록 반영 실패', e); }catch(_){} }
    try { this._seen = E.look(this.data, this.groups); } catch(e2) { this._seen = null; }
    return n;
  },

  /* 읽지 못한 저장본을 버리지 않는다 — 한 벌은 localStorage 에, 한 벌은 IndexedDB 에 */
  _rescueCorrupt: function(raw) {
    try{ console.error('[notes] 저장된 노트를 읽지 못했습니다 — 원본을 nn_vault_rescue_v1 에 보관합니다'); }catch(e){}
    try{ localStorage.setItem('nn_vault_rescue_v1', raw); }catch(e){}
    var tries = 0;
    (function put(){
      try{
        if (window.__nnBigStore && window.__nnBigStore.put) {
          window.__nnBigStore.put('rescue_' + Date.now(), { at: new Date().toISOString(), kind: 'rescue', raw: raw });
          return;
        }
      }catch(e){}
      if (++tries < 20) setTimeout(put, 500);
    })();
    setTimeout(function(){
      if (window.__nnToast) window.__nnToast('⚠ 저장된 노트를 읽지 못했습니다 — 원본은 따로 보관했습니다. 백업에서 되돌려 주세요', {kind:'del'});
    }, 3500);
  },

  /* 배열 ov 를 nv 와 같은 내용으로 — 같은 id 의 원소는 '같은 객체'를 유지한 채 내용만 바꾼다 */
  _syncArr: function(ov, nv) {
    var byId = {};
    ov.forEach(function(x){ if (x && typeof x === 'object' && x.id) byId[x.id] = x; });
    var out = nv.map(function(x){
      var o = (x && typeof x === 'object' && x.id) ? byId[x.id] : null;
      if (!o) return x;
      Object.keys(o).forEach(function(p){ if (!(p in x)) delete o[p]; });
      Object.keys(x).forEach(function(p){ o[p] = x[p]; });
      return o;
    });
    ov.length = 0;
    Array.prototype.push.apply(ov, out);
    return ov;
  },

  /* 새로 읽은 내용(d)을 메모리에 '제자리에서' 옮겨 담는다.
     열려 있는 편집기들은 노트 객체를 직접 쥐고 고친다 (note.groupId = … ; save()).
     data 를 통째로 새 객체로 갈아 끼우면 그 편집기가 쥔 객체는 어디에도 저장되지 않는
     허공의 것이 되어, 이후의 수정이 조용히 사라진다.
     그래서 data · 각 배열 · 같은 id 의 노트는 모두 원래 객체를 유지하고 내용만 바꾼다. */
  _adoptStore: function(d) {
    var self = this, cur = this.data;
    if (!cur || typeof cur !== 'object' || Array.isArray(cur)) { this.data = d; cur = d; }
    else {
      Object.keys(d).forEach(function(k){
        var nv = d[k], ov = cur[k];
        if (Array.isArray(nv) && Array.isArray(ov)) self._syncArr(ov, nv);
        else if (k === 'holdIntel' && nv && typeof nv === 'object' && !Array.isArray(nv)
                 && ov && typeof ov === 'object' && !Array.isArray(ov)) {
          Object.keys(ov).forEach(function(t){ if (!(t in nv)) delete ov[t]; });
          Object.keys(nv).forEach(function(t){
            if (Array.isArray(nv[t]) && Array.isArray(ov[t])) { ov[t].length = 0; Array.prototype.push.apply(ov[t], nv[t]); }
            else ov[t] = nv[t];
          });
        }
        else cur[k] = nv;
      });
      /* 새 내용에 없는 칸 — 배열은 비우되 칸은 남긴다(화면 코드가 배열을 기대한다), 나머지는 지운다 */
      Object.keys(cur).forEach(function(k){
        if (k in d) return;
        if (Array.isArray(cur[k])) cur[k].length = 0;
        else if (k !== 'holdIntel') delete cur[k];
      });
    }
    ['books','lexicon','economics','media','thesis'].forEach(function(t){ if (!Array.isArray(cur[t])) cur[t] = []; });
    if (!cur.holdIntel || typeof cur.holdIntel !== 'object') cur.holdIntel = {};
  },

  /* 저장소가 이 창 밖에서 바뀌었을 때(다른 창 · 클라우드 내려받기 · 백업 되돌리기)
     메모리 쪽을 버리고 저장소를 다시 읽는다. 저장소를 덮어쓰지 않는 것이 핵심이다. */
  _reloadFromStore: function(why) {
    var raw = null, graw = null, d = null, g = null, self = this;
    try { raw = localStorage.getItem('nn_knowledge_vault_v2'); graw = localStorage.getItem('nn_knowledge_groups_v1'); }
    catch(e) { return false; }
    try { d = raw ? JSON.parse(raw) : null; } catch(e) { d = null; }
    if (!d || typeof d !== 'object' || Array.isArray(d)) {
      /* 저장소가 비었거나 못 읽는 상태 — 메모리를 그대로 둔다 (다음 save 가 저장소를 되살린다) */
      this._lastRaw = raw; this._lastGroupsRaw = graw;
      return false;
    }
    /* 열려 있는 글의 지금 내용 — 다시 읽은 뒤 달라졌으면 편집기도 새 내용으로 그린다 (§0-BT) */
    var openWas = {};
    Object.keys(this.activeIds || {}).forEach(function(t){
      var n = self.activeIds[t] && (self.data[t] || []).filter(function(x){ return x && x.id === self.activeIds[t]; })[0];
      if (n) openWas[t] = { id:n.id, title:n.title, content:n.content };
    });
    var card = null;      /* 커서가 놓인 단어 · 영상 카드 */
    try{ card = document.activeElement && document.activeElement.closest && document.activeElement.closest('.lex-card, .media-card'); }catch(e){}
    var cardNote = function(){
      var id = card && String(card.id || '').replace(/^item-/, '');
      return id ? (self.data.lexicon || []).concat(self.data.media || []).filter(function(x){ return x && x.id === id; })[0] : null;
    };
    var cw = cardNote(); if (cw) cw = { title:cw.title, content:cw.content };
    this._adoptStore(d);
    try { g = graw ? JSON.parse(graw) : null; } catch(e) { g = null; }
    if (g && typeof g === 'object' && !Array.isArray(g)) {
      var og = this.groups || (this.groups = {});
      Object.keys(g).forEach(function(t){
        if (Array.isArray(g[t]) && Array.isArray(og[t])) self._syncArr(og[t], g[t]);
        else og[t] = g[t];
      });
      /* 새 내용에 없는 타입의 그룹은 그대로 둔다 (기본 그룹은 저장본에 없을 수도 있다) */
    }
    this._lastRaw = raw; this._lastGroupsRaw = graw;
    /* 다시 읽은 저장본에 지운 예시가 섞여 들어왔으면 걷어낸다(메모리만 · §0-BN) */
    try { this._dropGoneExamples(); } catch(e5) {}
    this._settleGone();

    /* 열려 있던 글이 사라졌으면 편집기를 닫는다 */
    var gone = [];
    Object.keys(this.activeIds || {}).forEach(function(t){
      var id = self.activeIds[t];
      if (id && !(self.data[t] || []).some(function(n){ return n && n.id === id; })) { self.activeIds[t] = null; gone.push(t); }
    });
    /* 'save' 는 뺀다 — 이 창에서 방금 친 글자가 화면에만 있을 때라, 다시 그리면 그 글자가 사라진다 */
    if (why !== 'save') {
      this._repaintOpen(openWas, why);
      /* 커서가 놓인 카드의 내용이 바뀌었으면 커서를 놓아 아래에서 바로 다시 그리게 한다 */
      var cn = cw && cardNote();
      if (cn && (cn.title !== cw.title || cn.content !== cw.content)) try{ document.activeElement.blur(); }catch(e6){}
    }
    var paint = function(){
      var types = ['books','lexicon','economics','media','daily','stock'];
      try{ (window.__nnCustomTabs ? window.__nnCustomTabs() : []).forEach(function(t){ if (t && t.id) types.push(t.id); }); }catch(e){}
      types.forEach(function(t){
        try{ if (document.getElementById(t + '-sidebar-list')) self.renderSidebar(t); }catch(e){}
      });
      gone.forEach(function(t){
        try{
          if (t === 'thesis') { if (window.ThesisApp && window.ThesisApp.close) window.ThesisApp.close(); }
          else self.renderEditor(t);
        }catch(e){}
      });
      /* 논지 목록 — 글을 쓰는 중이 아닐 때만 */
      try{
        var tl = document.getElementById('thesis-editor-layout');
        if (window.ThesisApp && window.ThesisApp.renderList && !(tl && tl.classList.contains('editing'))) window.ThesisApp.renderList();
      }catch(e){}
      try{ window.dispatchEvent(new CustomEvent('nn:vault-reloaded', { detail: { why: why } })); }catch(e){}
    };
    /* 이 창에서 글을 쓰는 중이면 목록 다시 그리기를 잠깐 미룬다 (커서를 빼앗지 않는다) */
    var wait = 0;
    (function later(){
      var a = document.activeElement, typing = false;
      try{ typing = !!(a && a.closest && a.closest('#page-notes, .kn-pane') && (a.isContentEditable || /^(INPUT|TEXTAREA)$/.test(a.tagName))); }catch(e){}
      if (typing && why !== 'save' && wait++ < 40) { setTimeout(later, 1500); return; }
      paint();
    })();
    if (why === 'save' && window.__nnToast) {
      window.__nnToast('다른 창에서 바뀐 기록을 먼저 불러왔습니다 — 방금 한 작업은 한 번 더 해 주세요');
    }
    return true;
  },

  /* 열어 둔 글이 다른 기기에서 고친 내용으로 바뀌었으면 편집기를 바로 다시 그린다 (2026-12-23 · §0-BT).
     편집기는 화면에 있는 글을 통째로 저장하므로, 옛 내용을 띄운 채 두면 한 글자만 이어 써도 새 내용을 덮는다.
     커서가 놓여 있어도 미루지 않는다 — 방금 이 기기에서 쓴 글이었다면 그쪽이 더 늦어 애초에 바뀌지 않는다. */
  _repaintOpen: function(was, why) {
    var self = this, n = 0;
    Object.keys(was || {}).forEach(function(t){
      var w = was[t];
      if (self.activeIds[t] !== w.id) return;
      var now = (self.data[t] || []).filter(function(x){ return x && x.id === w.id; })[0];
      if (!now || (now.title === w.title && now.content === w.content)) return;
      var main = document.getElementById(t + '-editor-main');
      if (!main || !main.querySelector('.note-editable-body')) return;
      var area = main.querySelector('.editor-scroll-area'), top = area ? area.scrollTop : 0, y = window.scrollY || 0;
      try{
        if (t === 'thesis') { if (window.ThesisApp && window.ThesisApp.repaint) window.ThesisApp.repaint(w.id); }
        else self.renderEditor(t);
        n++;
      }catch(e){ try{ console.warn('[notes] 열린 글 다시 그리기 실패', e); }catch(_){} }
      area = main.querySelector('.editor-scroll-area');
      if (area) area.scrollTop = top;
      try{ window.scrollTo(0, y); }catch(e2){}
    });
    if (n && why === 'cloud' && window.__nnToast) window.__nnToast('다른 기기에서 고친 내용이 있어, 열어 둔 글을 새 내용으로 바꿔 보여 드립니다');
    return n;
  },

  save: function() {
    /* ① 저장본을 읽기 전에는 쓰지 않는다 */
    if (!this._ready) return false;
    /* ② 방금 바깥에서 덮어쓴 칸(클라우드 내려받기 · 백업 되돌리기)은 새로고침 전까지 건드리지 않는다 */
    if (window.__nnFrozenKeys && window.__nnFrozenKeys['nn_knowledge_vault_v2']) return false;
    /* ③ 저장소가 이 창이 아는 것과 다르면 다른 곳에서 바뀐 것이다 — 덮어쓰지 않고 다시 읽는다 */
    var cur = null, curG = null;
    try { cur = localStorage.getItem('nn_knowledge_vault_v2'); curG = localStorage.getItem('nn_knowledge_groups_v1'); } catch(e) {}
    if ((cur !== null && cur !== this._lastRaw) || (curG !== null && this._lastGroupsRaw !== null && curG !== this._lastGroupsRaw)) {
      this._reloadFromStore('save');
      return false;
    }
    /* 무엇을 고쳤고 지웠고 되살렸는지 적는다 — 다른 기기와 합칠 때 쓴다 (§0-BQ) */
    try { this._seen = this._seen ? window.__nnGone.record(this._seen, this.data, this.groups) : window.__nnGone.look(this.data, this.groups); }
    catch(e) { try{ console.warn('[notes] 지운 기록 남기기 실패', e); }catch(_){} }
    var next;
    try { next = JSON.stringify(this.data); } catch(e) { return false; }
    /* ④ 한 번에 절반 넘게 줄어드는 저장이면 직전 상태를 먼저 떠 둔다 (10분에 한 번) */
    try {
      if (cur && cur.length > 4096 && next.length < cur.length * 0.5 && window.__nnBackup && window.__nnBackup.before) {
        var now = Date.now();
        if (!this._shrinkSnapAt || now - this._shrinkSnapAt > 600000) { this._shrinkSnapAt = now; window.__nnBackup.before(); }
      }
    } catch(e) {}
    try {
      localStorage.setItem('nn_knowledge_vault_v2', next);
      this._lastRaw = next;
      if (this.groups) {
        var gs = JSON.stringify(this.groups);
        localStorage.setItem('nn_knowledge_groups_v1', gs);
        this._lastGroupsRaw = gs;
      }
    } catch(e) {
      /* 저장 실패(용량 초과 등) — 저장소에 실제로 남은 값을 기준으로 다시 맞춘다 */
      try { this._lastRaw = localStorage.getItem('nn_knowledge_vault_v2'); this._lastGroupsRaw = localStorage.getItem('nn_knowledge_groups_v1'); } catch(_) {}
      return false;
    }
    return true;
  },

  createGroup: function(type, parentId) {
    if(!this.groups[type]) this.groups[type] = [];
    var newId = 'grp_' + Date.now() + Math.floor(Math.random()*1000);
    this.groups[type].push({ id: newId, name: '새 토글', collapsed: false, parentId: parentId || null, icon: '📁' });
    if(parentId){
      var parent = this.groups[type].find(function(x){ return x.id === parentId; });
      if(parent) parent.collapsed = false;
    }
    this.save(); this.renderSidebar(type);
    var self = this;
    setTimeout(function(){ self.startInlineRename(type, newId); }, 30);
  },

  startInlineRename: function(type, gid){
    var self = this;
    var nameEl = document.querySelector('[data-gname="'+gid+'"]');
    if(!nameEl) return;
    nameEl.contentEditable = 'true'; nameEl.classList.add('editing-name'); nameEl.focus();
    var range = document.createRange(); range.selectNodeContents(nameEl);
    var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);

    function finish(){
      nameEl.contentEditable = 'false'; nameEl.classList.remove('editing-name');
      var g = self.groups[type].find(function(x){ return x.id === gid; });
      if(g){ g.name = nameEl.textContent.trim() || '새 토글'; self.save(); }
      nameEl.removeEventListener('blur', finish); nameEl.removeEventListener('keydown', onKey);
    }
    function onKey(e){
      if(e.key === 'Enter'){ e.preventDefault(); nameEl.blur(); }
      else if(e.key === 'Escape'){ nameEl.blur(); }
    }
    nameEl.addEventListener('blur', finish); nameEl.addEventListener('keydown', onKey);
  },

  changeGroupIcon: function(type, gid){
    var self = this;
    var g = this.groups[type].find(function(x){ return x.id === gid; }); if(!g) return;
    var anchor = document.querySelector('[data-gicon="'+gid+'"]');
    this.showEmojiPicker(anchor, function(emoji){ g.icon = emoji; self.save(); self.renderSidebar(type); });
  },

  renameGroup: function(type, gid, e) {
    if(e) e.stopPropagation();
    var g = this.groups[type].find(function(x){ return x.id === gid; }); if(!g) return;
    var self=this;
    if(!window.__nnPrompt) return;
    window.__nnPrompt({ icon:'\ud83d\udcc1', title:'\ud1a0\uae00 \uc774\ub984 \ubcc0\uacbd', label:'\uc774\ub984', value:g.name, required:true,
      onOk:function(v){ g.name = v || g.name; self.save(); self.renderSidebar(type); } });
  },

  deleteGroup: function(type, gid, e) {
    if(e) e.stopPropagation();
    var self=this;
    if(!window.__nnConfirm) return;
    window.__nnConfirm({ title:'\ud1a0\uae00\uc744 \uc0ad\uc81c\ud560\uae4c\uc694?', msg:'\uc548\uc5d0 \ub4e4\uc5b4 \uc788\ub294 \ud398\uc774\uc9c0\ub294 \uc9c0\uc6cc\uc9c0\uc9c0 \uc54a\uace0 \ubc16\uc73c\ub85c \uc774\ub3d9\ud569\ub2c8\ub2e4.', ok:'\uc0ad\uc81c',
      onOk:function(){
    self.data[type].forEach(function(n){ if(n.groupId === gid) n.groupId = null; });
    var deleting = self.groups[type].find(function(x){ return x.id === gid; });
    var newParent = deleting ? deleting.parentId : null;
    self.groups[type].forEach(function(x){ if(x.parentId === gid) x.parentId = newParent; });
    self.groups[type] = self.groups[type].filter(function(x){ return x.id !== gid; });
    /* 예시 칸이면 지운 표시 — 다른 기기 · 합치기에서 되살아나지 않게 (§0-BN) */
    if (self._isExampleId(gid)) self._seedGone(gid, true);
    self.save(); self.renderSidebar(type);  } });
  },

  toggleGroup: function(type, gid) {
    var g = this.groups[type].find(function(x){ return x.id === gid; }); if(!g) return;
    g.collapsed = !g.collapsed; this.save(); this.renderSidebar(type);
  },

  moveToGroup: function(type, pageId, gid) {
    var p = this.data[type].find(function(n){ return n.id === pageId; }); if(!p) return;
    p.groupId = gid; this.save(); this.renderSidebar(type);
  },

  reorderPage: function(type, dragId, targetId, after) {
    var arr = this.data[type];
    var fromIdx = arr.findIndex(function(n){ return n.id === dragId; }); var dragNote = arr[fromIdx];
    if(fromIdx < 0) return;
    var targetNote = arr.find(function(n){ return n.id === targetId; }); if(!targetNote) return;
    dragNote.groupId = targetNote.groupId; arr.splice(fromIdx, 1);
    var targetIdx = arr.findIndex(function(n){ return n.id === targetId; });
    var insertIdx = after ? targetIdx + 1 : targetIdx;
    arr.splice(insertIdx, 0, dragNote); this.save(); this.renderSidebar(type);
  },

  create: function(type, groupId) {
    var dateStr = this._nowStr();
    /* 없는 칸으로는 넣지 않는다 — '+ 새 페이지 추가'는 예시 칸(grp_econ_main · grp_media_main)을 가리키는데,
       그 칸을 지웠으면 새 글이 어디에도 안 보였다(2026-12-21 · §0-BN). 그럴 땐 칸 밖에 둔다. */
    if (groupId && !((this.groups && this.groups[type]) || []).some(function(g){ return g && g.id === groupId; })) groupId = null;
    var newPage = {
      id: 'note_' + Date.now(),
      title: type === 'books' ? '제목 없는 페이지' : (type === 'lexicon' ? '새로운 용어 혹은 단어 기입' : '제목 없는 페이지'),
      content: (type==='books' ? (groupId==='grp_books_wish' ? '<div class="nn-props" contenteditable="false"><div class="nn-prop"><span class="np-k">✍️ 작가</span><span class="np-v" contenteditable="true" data-ph="비어 있음"></span></div><div class="nn-prop"><span class="np-k">🏷️ 종류</span><span class="np-cat" data-cat=""><span class="cat-chip empty">선택 안 함</span></span></div><div class="nn-prop"><span class="np-k">📌 알게 된 경로</span><span class="np-v" contenteditable="true" data-ph="예: 유튜브 추천 · 서점에서 발견"></span></div><div class="nn-prop"><span class="np-k">💰 예상 가격</span><span class="np-v" contenteditable="true" data-ph="예: 18,000원"></span></div><div class="nn-prop"><span class="np-k">⚡ 우선순위</span><span class="np-v" contenteditable="true" data-ph="예: 높음 · 다음 달에"></span></div></div><div style="font-weight:700;margin-top:12px">💭 왜 읽고 싶은가</div><div class="np-note" contenteditable="false">📚 기대하는 점을 적어두면, 나중에 실제로 읽고 나서 기대와 얼마나 맞았는지 비교할 수 있어요. 읽기 시작하면 별점·날짜·구절 칸이 자동으로 생깁니다.</div><ul><li><br></li></ul><div><br></div>' : '<div class="nn-props" contenteditable="false"><div class="nn-prop"><span class="np-k">✍️ 작가</span><span class="np-v" contenteditable="true" data-ph="비어 있음"></span></div><div class="nn-prop"><span class="np-k">⭐ 별점</span><span class="np-stars" data-rating="0"><i class="st" data-v="1"><b class="h1" data-half="0.5"></b><b class="h2" data-half="1.0"></b></i><i class="st" data-v="2"><b class="h1" data-half="1.5"></b><b class="h2" data-half="2.0"></b></i><i class="st" data-v="3"><b class="h1" data-half="2.5"></b><b class="h2" data-half="3.0"></b></i><i class="st" data-v="4"><b class="h1" data-half="3.5"></b><b class="h2" data-half="4.0"></b></i><i class="st" data-v="5"><b class="h1" data-half="4.5"></b><b class="h2" data-half="5.0"></b></i></span></div><div class="nn-prop"><span class="np-k">🏷️ 종류</span><span class="np-cat" data-cat=""><span class="cat-chip empty">선택 안 함</span></span></div><div class="nn-prop"><span class="np-k">📅 읽기 시작한 날짜</span><span class="np-v" contenteditable="true" data-ph="예: 2026/07/01"></span></div><div class="nn-prop"><span class="np-k">🏁 다 읽은 날짜</span><span class="np-v" contenteditable="true" data-ph="예: 2026/07/08"></span></div></div><div style="font-weight:700;margin-top:12px">📌 인상 깊은 구절</div><div class="np-note" contenteditable="false">💡 점(•)에 쓴 문장은 이 책이 <b>완독</b> 그룹에 있을 때 홈 화면의 FROM MY LIBRARY 카드에 랜덤으로 표시됩니다. 백스페이스로 점을 지운 일반 줄은 표시되지 않아 자유 메모로 쓸 수 있어요.</div><ul><li><br></li></ul><div><br></div>') : ''), date: dateStr, groupId: groupId || null,
      icon: (type === 'books' || type === 'economics') ? '' : (type === 'lexicon' ? '📇' : '📄')
    };
    this.data[type].unshift(newPage);
    if(type==='lexicon'){
      this.save(); this.renderSidebar(type);
      var self=this; setTimeout(function(){ var c=document.getElementById('item-'+newPage.id); if(c){ var t=c.querySelector('.lex-term'); if(t){ t.focus(); } c.scrollIntoView({block:'nearest'}); } }, 50);
    } else if(type==='media'){
      this.save(); this.renderSidebar(type);
      var self2=this; setTimeout(function(){ var c=document.getElementById('item-'+newPage.id); if(c){ var u=c.querySelector('.media-url'); if(u){ u.focus(); } c.scrollIntoView({block:'nearest'}); } }, 50);
    } else {
      this.save(); this.select(type, newPage.id);
    }
  },

  select: function(type, id) {
    var __n=(this.data[type]||[]).find(function(x){ return x.id===id; });
    if(__n){ __n.mtime=Date.now(); }
    this.activeIds[type] = id; this.save(); this.renderSidebar(type); this.renderEditor(type);
    var layout = document.getElementById(type + '-editor-layout');
    if(layout) layout.classList.add('editing');
  },

  closeEditor: function(type) {
    this.activeIds[type] = null; this.renderSidebar(type);
    var layout = document.getElementById(type + '-editor-layout');
    if(layout) layout.classList.remove('editing');
  },

  delete: function(type, id, event) {
    if (event) event.stopPropagation();
    var self=this, arr=this.data[type]||[];
    var idx=arr.findIndex(function(n){ return n.id===id; });
    if(idx<0) return;
    var removed=arr[idx];
    arr.splice(idx,1);
    if (this._isExampleId(id)) this._seedGone(id, true);
    if (this.activeIds[type] === id) this.activeIds[type] = null;
    this.save(); this.renderSidebar(type); this.renderEditor(type);
    var lb={books:'책',media:'미디어',lexicon:'용어',stock:'종목 노트'}[type]||'페이지';
    var ttl=((removed&&removed.title)||'').trim()||'제목 없음';
    if(window.__nnToast){
      window.__nnToast('🗑 '+lb+' "'+ttl+'" 삭제됨',{kind:'del',undo:function(){
        var a=self.data[type]||(self.data[type]=[]);
        a.splice(Math.min(idx,a.length),0,removed);
        if (self._isExampleId(id)) self._seedGone(id, false);
        self.save(); self.renderSidebar(type); self.renderEditor(type);
        if(window.__nnToast) window.__nnToast('↩ 복원되었습니다');
      }});
    }
  },

  _nowStr: function(){
    var now = new Date();
    return now.getFullYear() + '.' + String(now.getMonth() + 1).padStart(2, '0') + '.' + String(now.getDate()).padStart(2, '0') + ' ' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  },

  update: function(type, id, field, value) {
    var target = this.data[type].find(function(n) { return n.id === id; });
    if (target) {
      target[field] = value;
      if (type !== 'lexicon' && type !== 'media') { target.date = this._nowStr(); }
      this.save();
      if (type === 'lexicon' || type === 'media') { return; } /* 인라인 카드 편집 중 DOM 재기록 불필요 */
      if (field === 'title') {
        var sideEl = document.querySelector('#item-' + id + ' .page-title-text');
        if (sideEl) sideEl.textContent = value || '제목 없는 페이지';
      }
      var dateEl = document.querySelector('#item-' + id + ' .page-date-text');
      if (dateEl) dateEl.textContent = target.date + ' · 수정됨';
    }
  },

  changePageIcon: function(type, id){
    var self = this;
    var note = this.data[type].find(function(n){ return n.id === id; }); if(!note) return;
    var anchor = document.querySelector('#item-' + id + ' .page-icon');
    this.showEmojiPicker(anchor, function(emoji){ note.icon = emoji; self.save(); self.renderSidebar(type); });
  },

  _ensureCoverTip: function(){
    var self=this;
    if(self._coverTipEl && self._coverTipEl.isConnected) return self._coverTipEl;
    var tip=document.createElement('div'); tip.className='cover-tip-float';
    tip.innerHTML='<div class="cover-tip-title">🖼️ 책 표지 넣는 법</div>'
      +'<div class="ch-step"><span class="ch-n">1</span><div>이 <b>점선 슬롯</b>을 <b>클릭</b>하세요.</div></div>'
      +'<div class="ch-step"><span class="ch-n">2</span><div>표지 이미지의 <b>URL</b>을 붙여넣고 확인.</div></div>'
      +'<div class="ch-step"><span class="ch-n">3</span><div>URL은 <a href="https://www.google.com/search?q=book+cover&tbm=isch" target="_blank" rel="noopener">구글 이미지</a>·<a href="https://openlibrary.org" target="_blank" rel="noopener">Open Library</a>에서 <b>우클릭 → 이미지 주소 복사</b>.</div></div>';
    document.body.appendChild(tip);
    self._coverTipEl=tip;
    tip.addEventListener('mouseenter', function(){ self._coverTipHover=true; });
    tip.addEventListener('mouseleave', function(){ self._coverTipHover=false; self._scheduleHideCoverTip(); });
    return tip;
  },
  _showCoverTip: function(slot){
    var self=this;
    if(self._coverTipHideTimer){ clearTimeout(self._coverTipHideTimer); self._coverTipHideTimer=null; }
    var tip=self._ensureCoverTip();
    self._coverTipSlot=slot;
    /* 위치 계산 (툴팁이 이미 렌더돼 있어 크기 정확) */
    var r=slot.getBoundingClientRect();
    var tw=tip.offsetWidth||228, th=tip.offsetHeight||160;
    var left=r.right+12, top=r.top + r.height/2 - th/2;
    if(left+tw > window.innerWidth-10){ left=r.left-12-tw; }
    if(left < 10){ left=Math.max(10, r.left); top=r.bottom+10; }
    if(top < 10) top=10;
    if(top+th > window.innerHeight-10) top=Math.max(10, window.innerHeight-10-th);
    tip.style.left=Math.round(left)+'px'; tip.style.top=Math.round(top)+'px';
    tip.classList.add('show');
  },
  _scheduleHideCoverTip: function(){
    var self=this;
    if(self._coverTipHideTimer) clearTimeout(self._coverTipHideTimer);
    self._coverTipHideTimer=setTimeout(function(){
      if(self._coverTipHover) return;
      if(self._coverTipEl) self._coverTipEl.classList.remove('show');
    }, 120);
  },
  _hideCoverTip: function(){ this._scheduleHideCoverTip(); },

  changeBookCover: function(type, id) {
    var self=this;
    var note = this.data[type].find(function(n){ return n.id === id; });
    if(!note) return;
    /* 기존 모달 제거 */
    var old=document.getElementById('coverModal'); if(old) old.remove();
    var ov=document.createElement('div'); ov.id='coverModal'; ov.className='cover-modal-ov';
    ov.innerHTML=
      '<div class="cover-modal">'
      +'<div class="cm-head"><span class="cm-ic">🖼️</span><div><div class="cm-title">책 표지 설정</div><div class="cm-sub">이미지 URL을 붙여넣으세요</div></div></div>'
      +'<div class="cm-preview" id="cmPrev">'+(note.cover?'<img src="'+note.cover+'" alt="">':'<span class="cm-prev-ph">미리보기</span>')+'</div>'
      +'<input type="text" class="cm-input" id="cmInput" placeholder="https://... 표지 이미지 주소" value="'+(note.cover||'').replace(/"/g,'&quot;')+'">'
      +'<div class="cm-hint">💡 <a href="https://www.google.com/search?q=book+cover&tbm=isch" target="_blank" rel="noopener">구글 이미지</a>·<a href="https://openlibrary.org" target="_blank" rel="noopener">Open Library</a>에서 표지를 <b>우클릭 → 이미지 주소 복사</b></div>'
      +'<div class="cm-btns"><button class="cm-btn cm-cancel">취소</button>'+(note.cover?'<button class="cm-btn cm-clear">표지 삭제</button>':'')+'<button class="cm-btn cm-save">저장</button></div>'
      +'</div>';
    document.body.appendChild(ov);
    var input=ov.querySelector('#cmInput'), prev=ov.querySelector('#cmPrev');
    function close(){
    var side=document.querySelector('.th-esidebar'); if(side) side.innerHTML=''; ov.classList.remove('show'); setTimeout(function(){ if(ov.parentNode) ov.remove(); },200); }
    function apply(v){ var t=(v||'').trim(); if(t && window.__nnCheckImgUrl){ var c=window.__nnCheckImgUrl(t); if(!c.ok) return; t=c.url; } note.cover=t; self.save(); self.renderSidebar(type); close(); }
    input.oninput=function(){ var v=this.value.trim(); if(v){ prev.innerHTML='<img src="'+v.replace(/"/g,'&quot;')+'" alt="" onerror="this.parentNode.innerHTML=\'<span class=&quot;cm-prev-err&quot;>이미지를 불러올 수 없어요</span>\'">'; } else { prev.innerHTML='<span class="cm-prev-ph">미리보기</span>'; } };
    input.onkeydown=function(e){ if(e.key==='Enter'){ apply(input.value); } if(e.key==='Escape'){ close(); } };
    ov.querySelector('.cm-cancel').onclick=close;
    ov.querySelector('.cm-save').onclick=function(){ apply(input.value); };
    var clr=ov.querySelector('.cm-clear'); if(clr) clr.onclick=function(){ apply(''); };
    ov.onclick=function(e){ if(e.target===ov) close(); };
    requestAnimationFrame(function(){ ov.classList.add('show'); if(window.__nnRenderStorage) window.__nnRenderStorage(); input.focus(); });
  },

  showEmojiPicker: function(anchor, onPick){
    var existing = document.getElementById('nn-emoji-picker'); if(existing) existing.remove();
    var EMOJIS = ['📄','📝','📖','📚','📌','⭐','💡','✅','❤️','🔖','📊','📈','📉','💰','💵','🏦','🎬','🎵','🎨','📷','🌍','🚀','🔥','⚡','🧠','🔑','🗂','📁','📋','🎯','🏆','💎','🌱','☕','🍀','🔬','⚙️','🛠','📅','✍️'];
    var pop = document.createElement('div'); pop.id = 'nn-emoji-picker'; pop.className = 'nn-emoji-picker';
    pop.onmousedown = function(e){ e.preventDefault(); };
    EMOJIS.forEach(function(em){
      var b = document.createElement('button'); b.className = 'nn-emoji-cell'; b.textContent = em;
      b.onclick = function(e){ e.stopPropagation(); pop.remove(); onPick(em); }; pop.appendChild(b);
    });
    document.body.appendChild(pop);
    if(anchor){
      var rect = anchor.getBoundingClientRect(); var pr = pop.getBoundingClientRect();
      var left = rect.left + window.scrollX; var maxLeft = window.scrollX + document.documentElement.clientWidth - pr.width - 8;
      if(left > maxLeft) left = maxLeft; if(left < 4) left = 4;
      pop.style.left = left + 'px'; pop.style.top = (rect.bottom + window.scrollY + 6) + 'px';
    }
    setTimeout(function(){
      document.addEventListener('click', function closer(ev){
        if(!ev.target.closest('#nn-emoji-picker')){ pop.remove(); document.removeEventListener('click', closer, true); }
      }, true);
    }, 0);
  },

  execCmd: function(cmd, val) { try { return document.execCommand(cmd, false, val || null); } catch(e) { return false; } },
  insertImgUrl: function() { var self=this; if(!window.__nnImgModal) return; var restore = window.__nnSelSave ? window.__nnSelSave() : null; window.__nnImgModal({ multi:false, onInsert:function(html){ if(restore) restore(); self.execCmd('insertHTML', html); } }); },
  insertChecklist: function() { var html = '<div class="nn-check" contenteditable="false"><input type="checkbox" onchange="this.parentNode.classList.toggle(\'done\',this.checked)"><span contenteditable="true">할 일</span></div><p><br></p>'; this.execCmd('insertHTML', html); },
  insertCallout: function() { var html = '<div class="nn-callout"><span class="nn-callout-icon" contenteditable="false">💡</span><div class="nn-callout-body">여기에 강조할 내용을 입력하세요</div></div><p><br></p>'; this.execCmd('insertHTML', html); },
  insertLink: function() {
    var self=this;
    var sel=window.getSelection();
    var selectedText = sel ? String(sel.toString()||'').trim() : '';
    var restore = window.__nnSelSave ? window.__nnSelSave() : null;
    if(!window.__nnLinkModal) return;
    function esc2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
    window.__nnLinkModal({
      text: selectedText,
      onOk: function(url, text){
        if(restore) restore();
        if(selectedText){
          self.execCmd('createLink', url);
          try{
            var s2=window.getSelection();
            var a=s2 && s2.anchorNode ? (s2.anchorNode.parentNode) : null;
            if(a && a.tagName!=='A' && a.closest) a=a.closest('a');
            if(a && a.tagName==='A'){ a.target='_blank'; a.rel='noopener'; }
          }catch(e){}
        } else {
          self.execCmd('insertHTML', '<a href="'+esc2(url)+'" target="_blank" rel="noopener">'+esc2(text||url)+'</a>&nbsp;');
        }
      }
    });
  },

  insertTable: function(anchorBtn) {
    var self = this; var existing = document.getElementById('nn-grid-picker'); if(existing){ existing.remove(); return; }
    var sel = window.getSelection(); var savedRange = (sel && sel.rangeCount) ? sel.getRangeAt(0).cloneRange() : null;
    var MAXR = 8, MAXC = 10; var picker = document.createElement('div'); picker.id = 'nn-grid-picker'; picker.className = 'nn-grid-picker'; picker.onmousedown = function(e){ e.preventDefault(); };
    var label = document.createElement('div'); label.className = 'nn-grid-label'; label.textContent = '표 크기 선택'; picker.appendChild(label);
    var grid = document.createElement('div'); grid.className = 'nn-grid'; var cells = [];
    function paint(hr, hc){
      for(var r=0; r<MAXR; r++){ for(var c=0; c<MAXC; c++){ var on = (r <= hr && c <= hc); cells[r*MAXC + c].classList.toggle('on', on); } }
      label.textContent = (hr>=0 && hc>=0) ? (hc+1) + ' × ' + (hr+1) : '표 크기 선택';
    }
    for(var r=0; r<MAXR; r++){
      for(var c=0; c<MAXC; c++){
        var cell = document.createElement('div'); cell.className = 'nn-grid-cell';
        (function(rr, cc){
          cell.onmouseenter = function(){ paint(rr, cc); };
          cell.onclick = function(e){ e.stopPropagation(); picker.remove(); self._createTable(rr+1, cc+1, savedRange); };
        })(r, c); grid.appendChild(cell); cells.push(cell);
      }
    }
    picker.appendChild(grid); document.body.appendChild(picker);
    var btn = anchorBtn || document.querySelector('.tb-btn[data-action="table"]');
    if(btn){ var rect = btn.getBoundingClientRect(); var pr = picker.getBoundingClientRect(); picker.style.left = Math.min(rect.left + window.scrollX, window.scrollX + document.documentElement.clientWidth - pr.width - 8) + 'px'; picker.style.top = (rect.bottom + window.scrollY + 6) + 'px'; }
    setTimeout(function(){ document.addEventListener('click', function closer(ev){ if(!ev.target.closest('#nn-grid-picker') && !ev.target.closest('.tb-btn[data-action="table"]')){ picker.remove(); document.removeEventListener('click', closer, true); } }, true); }, 0);
  },

  _createTable: function(rows, cols, savedRange){ if(savedRange){ var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(savedRange); } var html = '<table class="nn-table"><tbody>'; for(var r=0; r<rows; r++){ html += '<tr>'; for(var c=0; c<cols; c++){ html += '<td>' + (r===0 ? '제목'+(c+1) : '') + '</td>'; } html += '</tr>'; } html += '</tbody></table><p><br></p>'; this.execCmd('insertHTML', html); },
  hideTablePopup: function(){ var p = document.getElementById('nn-table-popup'); if(p) p.remove(); },

  showTablePopup: function(td, type, noteId, editableBody){
    var self = this; this.hideTablePopup(); var table = td.closest('table.nn-table'); var row = td.parentNode; var colIndex = Array.prototype.indexOf.call(row.children, td);
    function commit(){ self.update(type, noteId, 'content', editableBody.innerHTML); }
    var pop = document.createElement('div'); pop.id = 'nn-table-popup'; pop.className = 'nn-table-popup'; pop.contentEditable = 'false'; pop.onmousedown = function(e){ e.preventDefault(); };
    var actions = [
      { ic:'⤓', tip:'아래 행 추가', fn:function(){ var nr=row.cloneNode(true); Array.prototype.forEach.call(nr.children,function(c){c.innerHTML='';c.style.background='';}); row.parentNode.insertBefore(nr,row.nextSibling); }},
      { ic:'⤒', tip:'위 행 추가', fn:function(){ var nr=row.cloneNode(true); Array.prototype.forEach.call(nr.children,function(c){c.innerHTML='';c.style.background='';}); row.parentNode.insertBefore(nr,row); }},
      { ic:'⇥', tip:'오른쪽 열 추가', fn:function(){ Array.prototype.forEach.call(table.rows,function(r){ r.insertCell(colIndex+1).innerHTML=''; }); }},
      { ic:'⇤', tip:'왼쪽 열 추가', fn:function(){ Array.prototype.forEach.call(table.rows,function(r){ r.insertCell(colIndex).innerHTML=''; }); }},
      { ic:'✕행', tip:'이 행 삭제', fn:function(){ if(table.rows.length>1) row.parentNode.removeChild(row); self.hideTablePopup(); }},
      { ic:'✕열', tip:'이 열 삭제', fn:function(){ if(table.rows[0].cells.length>1){ Array.prototype.forEach.call(table.rows,function(r){ if(r.cells[colIndex]) r.deleteCell(colIndex); }); } self.hideTablePopup(); }}
    ];
    actions.forEach(function(a){ var b=document.createElement('button'); b.className='nn-tp-btn'; b.textContent=a.ic; b.title=a.tip; b.onclick=function(ev){ ev.stopPropagation(); a.fn(); commit(); }; pop.appendChild(b); });
    var sep=document.createElement('span'); sep.className='nn-tp-sep'; pop.appendChild(sep);
    var colors = ['transparent','#ffe9b0','#ffd0c4','#d4f0d8','#cfe4f5','#e6d4f5','#f5d4e4'];
    colors.forEach(function(col){ var sw=document.createElement('button'); sw.className='nn-tp-swatch'; sw.style.background = col==='transparent' ? '#fff' : col; if(col==='transparent'){ sw.textContent='⌀'; sw.style.color='#999'; sw.style.fontSize='11px'; } sw.onclick=function(ev){ ev.stopPropagation(); td.style.background = col; commit(); }; pop.appendChild(sw); });
    var selectedCells = self._getSelectedCells ? self._getSelectedCells() : [];
    if(selectedCells.length > 1){ var mergeBtn=document.createElement('button'); mergeBtn.className='nn-tp-btn'; mergeBtn.textContent='⊞ 병합'; mergeBtn.onclick=function(ev){ ev.stopPropagation(); self.mergeCells(selectedCells, editableBody); commit(); self.hideTablePopup(); }; pop.appendChild(mergeBtn); }
    if(td.colSpan > 1 || td.rowSpan > 1){ var unmergeBtn=document.createElement('button'); unmergeBtn.className='nn-tp-btn'; unmergeBtn.textContent='⊟ 해제'; unmergeBtn.onclick=function(ev){ ev.stopPropagation(); self.unmergeCell(td, editableBody); commit(); self.hideTablePopup(); }; pop.appendChild(unmergeBtn); }
    var aligns = [{ ic:'⬅', val:'left' },{ ic:'⬌', val:'center' },{ ic:'➡', val:'right' }]; aligns.forEach(function(a){ var b=document.createElement('button'); b.className='nn-tp-btn'; b.textContent=a.ic; b.onclick=function(ev){ ev.stopPropagation(); td.style.textAlign=a.val; commit(); }; pop.appendChild(b); });
    var textColors = ['#1a1a1a','#e05555','#e8861f','#2e9e4f','#2a6fb0','#8a4fd4']; textColors.forEach(function(col){ var sw=document.createElement('button'); sw.className='nn-tp-swatch nn-tp-textsw'; sw.style.background = col; sw.onclick=function(ev){ ev.stopPropagation(); td.style.color = col; commit(); }; pop.appendChild(sw); });
    document.body.appendChild(pop); var rect = td.getBoundingClientRect(); var pr = pop.getBoundingClientRect(); var left = rect.left + window.scrollX; var topPos = rect.top + window.scrollY - pr.height - 8; if(topPos < window.scrollY + 4) topPos = rect.bottom + window.scrollY + 8; pop.style.left = Math.max(window.scrollX + 4, Math.min(left, window.scrollX + document.documentElement.clientWidth - pr.width - 8)) + 'px'; pop.style.top = topPos + 'px';
  },

  mergeCells: function(cells, editableBody){
    if(!cells || cells.length < 2) return; var table = cells[0].closest('table'); var rMin=Infinity,rMax=-Infinity,cMin=Infinity,cMax=-Infinity;
    cells.forEach(function(td){ var r=td.parentNode.rowIndex, c=td.cellIndex; rMin=Math.min(rMin,r); rMax=Math.max(rMax,r); cMin=Math.min(cMin,c); cMax=Math.max(cMax,c); });
    var rows = table.rows; var first = rows[rMin].cells[cMin]; var combinedText = []; cells.forEach(function(td){ if(td !== first){ var t = td.textContent.trim(); if(t) combinedText.push(t); } });
    for(var ri=rMax; ri>=rMin; ri--){ for(var ci=cMax; ci>=cMin; ci--){ var cell = rows[ri] && rows[ri].cells[ci]; if(cell && cell !== first && cell.classList.contains('nn-cell-selected')){ cell.parentNode.removeChild(cell); } } }
    first.colSpan = (cMax - cMin) + 1; first.rowSpan = (rMax - rMin) + 1; if(combinedText.length){ first.innerHTML = (first.textContent.trim() + ' ' + combinedText.join(' ')).trim(); }
    first.classList.remove('nn-cell-selected'); editableBody.querySelectorAll('.nn-cell-selected').forEach(function(c){ c.classList.remove('nn-cell-selected'); });
  },

  unmergeCell: function(td, editableBody){
    var cs = td.colSpan || 1, rs = td.rowSpan || 1; if(cs<=1 && rs<=1) return; var table = td.closest('table'); var startRow = td.parentNode.rowIndex; var startCol = td.cellIndex; td.colSpan = 1; td.rowSpan = 1;
    for(var ri=0; ri<rs; ri++){ var row = table.rows[startRow + ri]; if(!row) continue; for(var ci=0; ci<cs; ci++){ if(ri===0 && ci===0) continue; var refIndex = startCol + ci; var newCell = row.insertCell(Math.min(refIndex, row.cells.length)); newCell.innerHTML = ''; } }
  },

  insertGallery: function() {
    var self=this;
    if(!window.__nnImgModal){ return; }
    var restore = window.__nnSelSave ? window.__nnSelSave() : null;
    window.__nnImgModal({ multi:true, onInsert:function(html){ if(restore) restore(); self.execCmd('insertHTML', html); } });
  },

  lexConfirmDelete: function(card, id){
    var self=this;
    if(card.querySelector('.lex-confirm')) return;
    var ov=document.createElement('div'); ov.className='lex-confirm';
    ov.innerHTML='<div class="lc-msg">삭제할까요?</div><div class="lc-btns"><button class="lc-no">취소</button><button class="lc-yes">삭제</button></div>';
    ov.querySelector('.lc-no').onclick=function(e){ e.stopPropagation(); ov.classList.remove('show'); setTimeout(function(){ if(ov.parentNode) ov.remove(); },180); };
    ov.querySelector('.lc-yes').onclick=function(e){ e.stopPropagation();
      card.classList.add('lex-removing');
      setTimeout(function(){
        var arr=self.data.lexicon||[], at=-1;
        for(var i=0;i<arr.length;i++){ if(arr[i] && arr[i].id===id){ at=i; break; } }
        if(at<0) return;
        var removed=arr.splice(at,1)[0];
        self.save(); self.renderSidebar('lexicon');
        var ttl=String((removed&&removed.title)||'').trim()||'제목 없음';
        ttl=ttl.replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; });
        if(window.__nnToast) window.__nnToast('🗑 용어 "'+ttl+'" 삭제됨', {kind:'del', undo:function(){
          var a=self.data.lexicon||(self.data.lexicon=[]);
          if(a.some(function(n){ return n && n.id===id; })) return;
          a.splice(Math.min(at,a.length),0,removed);
          self.save(); self.renderSidebar('lexicon');
          if(window.__nnToast) window.__nnToast('↩ 복원되었습니다');
        }});
      }, 200);
    };
    card.appendChild(ov);
    requestAnimationFrame(function(){ ov.classList.add('show'); if(window.__nnRenderStorage) window.__nnRenderStorage(); });
  },

  _scrollTarget: function(){
    /* 실제로 스크롤되는 요소를 찾는다: page-media 조상 중 스크롤 가능한 것, 없으면 window */
    var el=document.getElementById('page-media');
    var node=el;
    while(node && node!==document.body){
      var st=getComputedStyle(node);
      if((st.overflowY==='auto'||st.overflowY==='scroll') && node.scrollHeight>node.clientHeight+4) return node;
      node=node.parentElement;
    }
    /* document 스크롤러 */
    return (document.scrollingElement||document.documentElement||document.body);
  },
  _doScroll: function(dy){
    var t=this._scrollTarget();
    if(t===window || t===document.scrollingElement || t===document.documentElement || t===document.body){
      window.scrollBy(0, dy);
    } else {
      t.scrollTop += dy;
    }
  },
  _startDragScroll: function(){
    var self=this;
    if(self._dragScrollOn) return;
    self._dragScrollOn=true; self._dragEdge=0;
    /* 드래그 중 마우스 휠 → 스크롤 (썸네일 잡은 채 휠 돌려도 이동) */
    self._onDragWheel=function(e){
      var dy = e.deltaY;
      if(dy===undefined || dy===0){ if(e.wheelDelta!==undefined) dy=-e.wheelDelta; else if(e.detail) dy=e.detail*40; }
      if(dy){ self._doScroll(dy); if(e.cancelable) e.preventDefault(); }
    };
    /* 마우스가 화면 상/하단(전체 폭)에 오면 자동 스크롤 — 좌우 위치 무관 */
    self._onDragOver=function(e){
      var h=window.innerHeight, edge=110;
      if(e.clientY < edge) self._dragEdge=-Math.ceil((edge-e.clientY)/4);
      else if(e.clientY > h-edge) self._dragEdge=Math.ceil((e.clientY-(h-edge))/4);
      else self._dragEdge=0;
    };
    /* drag 계열 + 일반 마우스 이동 모두 대응 */
    window.addEventListener('wheel', self._onDragWheel, {passive:false, capture:true});
    document.addEventListener('wheel', self._onDragWheel, {passive:false, capture:true});
    document.addEventListener('mousewheel', self._onDragWheel, {passive:false, capture:true});
    document.addEventListener('DOMMouseScroll', self._onDragWheel, {passive:false, capture:true});
    document.addEventListener('dragover', self._onDragOver, {passive:true});
    document.addEventListener('drag', self._onDragOver, {passive:true});
    var step=function(){
      if(!self._dragScrollOn) return;
      if(self._dragEdge!==0) self._doScroll(self._dragEdge);
      self._dragScrollRAF=requestAnimationFrame(step);
    };
    self._dragScrollRAF=requestAnimationFrame(step);
  },
  _stopDragScroll: function(){
    var self=this;
    self._dragScrollOn=false; self._dragEdge=0;
    if(self._onDragWheel){
      window.removeEventListener('wheel', self._onDragWheel, {capture:true});
      document.removeEventListener('wheel', self._onDragWheel, {capture:true});
      document.removeEventListener('mousewheel', self._onDragWheel, {capture:true});
      document.removeEventListener('DOMMouseScroll', self._onDragWheel, {capture:true});
    }
    if(self._onDragOver){ document.removeEventListener('dragover', self._onDragOver); document.removeEventListener('drag', self._onDragOver); }
    if(self._dragScrollRAF) cancelAnimationFrame(self._dragScrollRAF);
  },
  _ytId: function(url){
    if(!url) return null;
    var m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : null;
  },
  _buildMediaCard: function(note){
    var self=this;
    var card=document.createElement('div'); card.className='media-card'+(note.groupId?' in-group':' no-group'); card.id='item-'+note.id; card.draggable=true;
    card.ondragstart=function(e){ e.stopPropagation(); e.dataTransfer.setData('text/plain', note.id); card.classList.add('dragging'); self._draggingPageId=note.id; self._startDragScroll(); };
    card.ondragend=function(){ card.classList.remove('dragging'); self._stopDragScroll(); };
    card.ondragover=function(e){ e.preventDefault(); e.stopPropagation(); var d=self._draggingPageId; if(d&&d!==note.id){ var r=card.getBoundingClientRect(); var after=(e.clientY-r.top)>r.height/2; card.classList.toggle('drop-after',after); card.classList.toggle('drop-before',!after); } };
    card.ondragleave=function(){ card.classList.remove('drop-before','drop-after'); };
    card.ondrop=function(e){ e.preventDefault(); e.stopPropagation(); card.classList.remove('drop-before','drop-after'); var d=e.dataTransfer.getData('text/plain'); if(!d||d===note.id) return; var r=card.getBoundingClientRect(); var after=(e.clientY-r.top)>r.height/2; self.reorderPage('media', d, note.id, after); };
    /* 삭제 */
    var del=document.createElement('button'); del.className='media-del'; del.innerHTML='&#10005;'; del.title='삭제';
    del.onclick=function(e){ e.stopPropagation(); self.mediaConfirmDelete(card, note.id); };
    card.appendChild(del);
    /* 썸네일 영역 */
    var thumb=document.createElement('div'); thumb.className='media-thumb';
    var yid=self._ytId(note.url||'');
    function paintThumb(){
      var id=self._ytId(note.url||'');
      if(id){
        thumb.classList.remove('empty');
        thumb.innerHTML='<img src="https://i.ytimg.com/vi/'+id+'/hqdefault.jpg" alt="" loading="lazy"><span class="media-play">▶</span>';
        thumb.onclick=function(e){ e.stopPropagation(); window.open('https://www.youtube.com/watch?v='+id,'_blank','noopener'); };
      } else if(note.url){
        thumb.classList.remove('empty');
        thumb.innerHTML='<div class="media-link-ph">🔗<span>'+ (note.url.replace(/^https?:\/\//,'').slice(0,42)) +'</span></div>';
        thumb.onclick=function(e){ e.stopPropagation(); window.open(note.url,'_blank','noopener'); };
      } else {
        thumb.classList.add('empty');
        thumb.innerHTML='<div class="media-thumb-hint">▶ 유튜브·영상 링크를 붙여넣으면<br>썸네일이 자동으로 나타나요</div>';
        thumb.onclick=null;
      }
    }
    paintThumb();
    card.appendChild(thumb);
    /* URL 입력 */
    var urlIn=document.createElement('input'); urlIn.className='media-url'; urlIn.type='text';
    urlIn.placeholder='🔗 영상 링크 붙여넣기 (YouTube 등)'; urlIn.value=note.url||'';
    urlIn.onclick=function(e){ e.stopPropagation(); };
    urlIn.oninput=function(){ self.update('media', note.id, 'url', this.value.trim()); paintThumb(); };
    card.appendChild(urlIn);
    /* 제목 */
    var title=document.createElement('div'); title.className='media-title'; title.contentEditable='true';
    title.setAttribute('data-ph','제목 · 영상 이름'); title.textContent=(note.title&&note.title!=='제목 없는 페이지')?note.title:'';
    title.onclick=function(e){ e.stopPropagation(); };
    title.oninput=function(){ self.update('media', note.id, 'title', this.textContent.trim()||'제목 없는 페이지'); };
    card.appendChild(title);
    /* 메모 */
    var memo=document.createElement('div'); memo.className='media-memo'; memo.contentEditable='true';
    memo.setAttribute('data-ph','간단한 메모 · 인상 깊은 점을 적어보세요');
    var plain=(note.content||'').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
    memo.textContent=plain;
    memo.onclick=function(e){ e.stopPropagation(); };
    memo.oninput=function(){ self.update('media', note.id, 'content', this.textContent); };
    card.appendChild(memo);
    return card;
  },
  mediaConfirmDelete: function(card, id){
    var self=this;
    if(card.querySelector('.lex-confirm')) return;
    var ov=document.createElement('div'); ov.className='lex-confirm';
    ov.innerHTML='<div class="lc-msg">삭제할까요?</div><div class="lc-btns"><button class="lc-no">취소</button><button class="lc-yes">삭제</button></div>';
    ov.querySelector('.lc-no').onclick=function(e){ e.stopPropagation(); ov.classList.remove('show'); setTimeout(function(){ if(ov.parentNode) ov.remove(); },180); };
    ov.querySelector('.lc-yes').onclick=function(e){ e.stopPropagation();
      card.classList.add('lex-removing');
      setTimeout(function(){
        var arr=self.data.media||[], at=-1;
        for(var i=0;i<arr.length;i++){ if(arr[i] && arr[i].id===id){ at=i; break; } }
        if(at<0) return;
        var removed=arr.splice(at,1)[0];
        if(String(id).indexOf('p_seed_')===0) self._seedGone(id, true);
        self.save(); self.renderSidebar('media');
        var ttl=String((removed&&removed.title)||'').trim()||'제목 없음';
        ttl=ttl.replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; });
        if(window.__nnToast) window.__nnToast('🗑 미디어 "'+ttl+'" 삭제됨', {kind:'del', undo:function(){
          var a=self.data.media||(self.data.media=[]);
          if(a.some(function(n){ return n && n.id===id; })) return;
          a.splice(Math.min(at,a.length),0,removed);
          if(String(id).indexOf('p_seed_')===0) self._seedGone(id, false);
          self.save(); self.renderSidebar('media');
          if(window.__nnToast) window.__nnToast('↩ 복원되었습니다');
        }});
      }, 200);
    };
    card.appendChild(ov);
    requestAnimationFrame(function(){ ov.classList.add('show'); if(window.__nnRenderStorage) window.__nnRenderStorage(); });
  },

  _buildLexCard: function(note){
    var self=this;
    var card=document.createElement('div'); card.className='lex-card'; card.id='item-'+note.id; card.draggable=true;
    card.ondragstart=function(e){ e.stopPropagation(); e.dataTransfer.setData('text/plain', note.id); card.classList.add('dragging'); self._draggingPageId=note.id; };
    card.ondragend=function(){ card.classList.remove('dragging'); };
    card.ondragover=function(e){ e.preventDefault(); e.stopPropagation(); var d=self._draggingPageId; if(d&&d!==note.id){ var r=card.getBoundingClientRect(); var after=(e.clientY-r.top)>r.height/2; card.classList.toggle('drop-after',after); card.classList.toggle('drop-before',!after); } };
    card.ondragleave=function(){ card.classList.remove('drop-before','drop-after'); };
    card.ondrop=function(e){ e.preventDefault(); e.stopPropagation(); card.classList.remove('drop-before','drop-after'); var d=e.dataTransfer.getData('text/plain'); if(!d||d===note.id) return; var r=card.getBoundingClientRect(); var after=(e.clientY-r.top)>r.height/2; self.reorderPage('lexicon', d, note.id, after); };
    /* 암기 상태 클래스 */
    if(note.mem==='known') card.classList.add('mem-known');
    else if(note.mem==='hard') card.classList.add('mem-hard');
    /* 상단 우측 액션: 암기 토글 + 삭제 */
    var actions=document.createElement('div'); actions.className='lex-actions';
    var memBtn=document.createElement('button'); memBtn.className='lex-mem'; memBtn.type='button';
    var _mt={known:'✓ 외웠어요', hard:'✕ 헷갈려요'};
    memBtn.title='암기 상태 (클릭: 미정 → 외움 → 헷갈림)';
    memBtn.innerHTML = note.mem==='known' ? '✓' : (note.mem==='hard' ? '✕' : '○');
    memBtn.onclick=function(e){ e.stopPropagation();
      var nxt = note.mem==='known' ? 'hard' : (note.mem==='hard' ? '' : 'known');
      self.update('lexicon', note.id, 'mem', nxt);
      card.classList.remove('mem-known','mem-hard');
      if(nxt==='known') card.classList.add('mem-known'); else if(nxt==='hard') card.classList.add('mem-hard');
      memBtn.innerHTML = nxt==='known' ? '✓' : (nxt==='hard' ? '✕' : '○');
    };
    var del=document.createElement('button'); del.className='lex-del'; del.innerHTML='&#10005;'; del.title='삭제';
    del.onclick=function(e){ e.stopPropagation(); self.lexConfirmDelete(card, note.id); };
    actions.appendChild(memBtn); actions.appendChild(del);
    /* 단어(제목) — contentEditable */
    var term=document.createElement('div'); term.className='lex-term'; term.contentEditable='true';
    term.setAttribute('data-ph','단어 · 용어'); term.textContent=note.title==='새로운 용어 혹은 단어 기입'?'':(note.title||'');
    term.oninput=function(){ self.update('lexicon', note.id, 'title', this.textContent.trim()||'새로운 용어 혹은 단어 기입'); };
    term.onkeydown=function(e){ if(e.key==='Enter'){ e.preventDefault(); var d=card.querySelector('.lex-def'); if(d) d.focus(); } };
    /* 뜻(내용) — contentEditable, 순수 텍스트 */
    var def=document.createElement('div'); def.className='lex-def'; def.contentEditable='true';
    def.setAttribute('data-ph','뜻 · 설명을 입력하세요');
    var plain=(note.content||'').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
    def.textContent=plain;
    def.oninput=function(){ self.update('lexicon', note.id, 'content', this.textContent); };
    card.appendChild(actions); card.appendChild(term); card.appendChild(def);
    return card;
  },

  _buildPageItem: function(type, note, activeId) {
    var self = this;
    if (type === 'lexicon') { return self._buildLexCard(note); }
    if (type === 'media') { return self._buildMediaCard(note); }
    var item = document.createElement('div'); item.className = 'page-item' + (note.id === activeId ? ' active' : ''); item.id = 'item-' + note.id; item.draggable = true;
    item.onclick = function() { self.select(type, note.id); };
    item.ondragstart = function(e){ e.stopPropagation(); e.dataTransfer.setData('text/plain', note.id); item.classList.add('dragging'); self._draggingPageId = note.id; };
    item.ondragend = function(){ item.classList.remove('dragging'); };
    item.ondragover = function(e){ e.preventDefault(); e.stopPropagation(); var dragId = self._draggingPageId; if(dragId && dragId !== note.id){ var r = item.getBoundingClientRect(); var after = (e.clientY - r.top) > r.height / 2; item.classList.toggle('drop-after', after); item.classList.toggle('drop-before', !after); } };
    item.ondragleave = function(){ item.classList.remove('drop-before','drop-after'); };
    item.ondrop = function(e){ e.preventDefault(); e.stopPropagation(); item.classList.remove('drop-before','drop-after'); var dragId = e.dataTransfer.getData('text/plain'); if(!dragId || dragId === note.id) return; var r = item.getBoundingClientRect(); var after = (e.clientY - r.top) > r.height / 2; self.reorderPage(type, dragId, note.id, after); };
    var contentWrap = document.createElement('div'); contentWrap.style.display = 'flex'; contentWrap.style.gap = '12px'; contentWrap.style.alignItems = 'flex-start'; contentWrap.style.width = '100%';
    if (type === 'books') {
      var coverBtn = document.createElement('div'); coverBtn.className = 'book-cover' + (note.cover ? ' has-img' : '');
      if (note.cover) { coverBtn.style.backgroundImage = 'url(' + note.cover + ')'; }
      else {
        coverBtn.innerHTML = '&#43;<br>표지';
        coverBtn.onmouseenter = function(){ self._showCoverTip(coverBtn); };
        coverBtn.onmouseleave = function(){ self._scheduleHideCoverTip(); };
      }
      coverBtn.onclick = function(e){ e.stopPropagation(); self.changeBookCover(type, note.id); }; contentWrap.appendChild(coverBtn);
    }
    var header = document.createElement('div'); header.className = 'page-item-header'; header.style.flex = '1'; header.style.minWidth = '0'; header.style.display = 'flex'; header.style.flexDirection = 'column'; header.style.alignItems = 'stretch'; header.style.gap = '0';
    var topRow = document.createElement('div'); topRow.style.display = 'flex'; topRow.style.alignItems = 'center'; topRow.style.gap = '5px'; topRow.style.width = '100%';
    var pIcon = document.createElement('span'); pIcon.className = 'page-icon'; pIcon.textContent = (note.icon != null ? note.icon : '📄'); if(type==='books' || type==='economics'){ pIcon.style.display='none'; } pIcon.onclick = function(e){ e.stopPropagation(); self.changePageIcon(type, note.id); };
    var titleSpan = document.createElement('span'); titleSpan.className = 'page-title-text'; titleSpan.textContent = note.title || '제목 없는 페이지';
    if(type==='books'){
      try{
        var mcat=/data-cat="([^"]*)"/.exec(note.content||''); var cv=mcat?mcat[1]:'';
        if(cv){ var badge=document.createElement('span'); badge.className='pg-cat-badge'; badge.textContent=cv;
          var col=(window.__nnCatColor?window.__nnCatColor(cv):'#c9a96e')||'#c9a96e';
          var m6=/^#?([0-9a-f]{6})$/i.exec(col); var n6=m6?parseInt(m6[1],16):0xc9a96e;
          badge.style.color=col; badge.style.background='rgba('+((n6>>16)&255)+','+((n6>>8)&255)+','+(n6&255)+',.16)';
          topRow.__catBadge = badge;
        }
      }catch(e){}
    }
    var delBtn = document.createElement('button'); delBtn.className = 'page-del-btn'; delBtn.innerHTML = '&#10005;'; delBtn.onclick = function(e) { self.delete(type, note.id, e); };
    if(!(type==='books')){ topRow.appendChild(pIcon); } topRow.appendChild(titleSpan); if(topRow.__catBadge) topRow.appendChild(topRow.__catBadge);
    if(window.__nnIsShared && window.__nnIsShared(note.id)){
      var shb=document.createElement('span'); shb.className='pg-share-badge'; shb.textContent='🔗'; shb.title='공유 중 — 링크가 있는 누구나 볼 수 있습니다';
      topRow.appendChild(shb);
    }
    topRow.appendChild(delBtn);
    var dateDiv = document.createElement('div'); dateDiv.className = 'page-date-text'; dateDiv.style.paddingLeft = '0'; dateDiv.style.alignSelf = 'flex-start'; dateDiv.style.textAlign = 'left'; dateDiv.textContent = note.date ? (note.date + ' · 수정됨') : '';
    header.appendChild(topRow); header.appendChild(dateDiv);
    /* 완독 카드: 목록에서 별점 미리보기 */
    if(type==='books' && note.groupId==='grp_books_done'){
      try{
        var mr=/data-rating="([0-9.]+)"/.exec(note.content||''); var rating=mr?parseFloat(mr[1]):0;
        if(rating>0){
          var starRow=document.createElement('div'); starRow.className='pg-star-row';
          var full=Math.floor(rating), half=(rating-full)>=0.5;
          var sh='';
          for(var si=0; si<5; si++){
            if(si<full) sh+='<span class="pg-star full">★</span>';
            else if(si===full && half) sh+='<span class="pg-star half">★</span>';
            else sh+='<span class="pg-star">★</span>';
          }
          starRow.innerHTML=sh+'<span class="pg-star-num">'+rating.toFixed(1)+'</span>';
          starRow.style.alignSelf='flex-start';
          header.appendChild(starRow);
        }
      }catch(e){}
    }
    contentWrap.appendChild(header); item.appendChild(contentWrap); return item;
  },

  _attachDrop: function(zone, type, targetGroupId) {
    var self = this;
    zone.ondragover = function(e){ e.preventDefault(); e.stopPropagation(); zone.classList.add('drop-hover'); };
    zone.ondragleave = function(){ zone.classList.remove('drop-hover'); };
    zone.ondrop = function(e){ e.preventDefault(); e.stopPropagation(); zone.classList.remove('drop-hover'); var pageId = e.dataTransfer.getData('text/plain'); if(pageId) self.moveToGroup(type, pageId, targetGroupId); };
  },

  _buildGroup: function(type, g, activeId){
    var self = this; var groupEl = document.createElement('div'); groupEl.className = 'note-group' + (g.collapsed ? ' collapsed' : '');
    var gHeader = document.createElement('div'); gHeader.className = 'note-group-header';
    var arrow = document.createElement('span'); arrow.className = 'note-group-arrow'; arrow.innerHTML = g.collapsed ? '&#9656;' : '&#9662;'; arrow.onclick = function(e){ e.stopPropagation(); self.toggleGroup(type, g.id); };
    var gIcon = document.createElement('span'); gIcon.className = 'note-group-icon'; gIcon.textContent = g.icon || '📁'; gIcon.setAttribute('data-gicon', g.id); gIcon.onclick = function(e){ e.stopPropagation(); self.changeGroupIcon(type, g.id); };
    var gName = document.createElement('span'); gName.className = 'note-group-name'; gName.textContent = (g.name||'').replace(/\s*[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}\uFE0F]+\s*$/u,'').trim(); gName.setAttribute('data-gname', g.id); gName.ondblclick = function(e){ e.stopPropagation(); self.startInlineRename(type, g.id); };
    var gAddSub = document.createElement('button'); gAddSub.className = 'note-group-addsub'; gAddSub.innerHTML = '&#43;토글'; gAddSub.onclick = function(e){ e.stopPropagation(); self.createGroup(type, g.id); };
    var gDel = document.createElement('button'); gDel.className = 'note-group-del'; gDel.innerHTML = '&#10005; 삭제'; gDel.title='이 그룹(토글) 삭제'; gDel.onclick = function(e){ self.deleteGroup(type, g.id, e); };
    gHeader.appendChild(arrow); gHeader.appendChild(gIcon); gHeader.appendChild(gName);
    var pagesInGroup = self.data[type].filter(function(n){ return n.groupId === g.id; });
    var gCount = document.createElement('span'); gCount.className = 'note-group-count'; gCount.textContent = pagesInGroup.length; gHeader.appendChild(gCount);
    gHeader.appendChild(gAddSub); var _canDel = g.parentId || (type==='economics') || (type==='media'); if(_canDel){ gHeader.appendChild(gDel); }
    if(type==='books' && g.id==='grp_books_done'){
      var LBL={date:'최신순',rating:'별점순',cat:'카테고리별'};
      var sortBtn=document.createElement('button'); sortBtn.className='bk-sort-btn';
      sortBtn.innerHTML=(LBL[self._booksSort||'date'])+' ▾';
      sortBtn.onclick=function(e){
        e.stopPropagation();
        var old=document.querySelector('.bk-sort-menu'); if(old){ old.remove(); if(old.__for===g.id) return; }
        var menu=document.createElement('div'); menu.className='bk-sort-menu'; menu.__for=g.id;
        ['date','rating','cat'].forEach(function(k){
          var it=document.createElement('div'); it.className='bsi'+((self._booksSort||'date')===k?' on':''); it.textContent=LBL[k];
          it.onclick=function(ev){ ev.stopPropagation(); self._booksSort=k; menu.remove(); self.renderSidebar('books'); };
          menu.appendChild(it);
        });
        document.body.appendChild(menu);
        var r=sortBtn.getBoundingClientRect();
        menu.style.left=Math.min(r.left, window.innerWidth-menu.offsetWidth-8)+'px';
        menu.style.top=(r.bottom+4)+'px';
        setTimeout(function(){ document.addEventListener('mousedown', function h(ev){ if(!menu.contains(ev.target)&&ev.target!==sortBtn){ menu.remove(); document.removeEventListener('mousedown',h); } }); },0);
      };
      gHeader.insertBefore(sortBtn, gAddSub);
    }
    gHeader.ondragover = function(e){ e.preventDefault(); e.stopPropagation(); gHeader.classList.add('group-drop-target'); };
    gHeader.ondragleave = function(){ gHeader.classList.remove('group-drop-target'); };
    gHeader.ondrop = function(e){ e.preventDefault(); e.stopPropagation(); gHeader.classList.remove('group-drop-target'); var pageId = e.dataTransfer.getData('text/plain'); if(pageId){ if(g.collapsed) g.collapsed = false; self.moveToGroup(type, pageId, g.id); } };
    groupEl.appendChild(gHeader);
    var gBody = document.createElement('div'); gBody.className = 'note-group-body'; self._attachDrop(gBody, type, g.id);
    var childGroups = (self.groups[type] || []).filter(function(x){ return x.parentId === g.id; }); childGroups.forEach(function(cg){ gBody.appendChild(self._buildGroup(type, cg, activeId)); });
    if(pagesInGroup.length === 0 && childGroups.length === 0){ var empty = document.createElement('div'); empty.className = 'note-group-empty'; empty.textContent = (type==='lexicon' ? '＋ 아래 버튼으로 첫 단어를 추가해 보세요' : (type==='books' ? '여기로 책을 끌어다 놓으세요' : '여기로 페이지를 끌어다 놓으세요')); gBody.appendChild(empty); } 
    else {
      var _pg = pagesInGroup.slice();
      if(type==='books' && g.id==='grp_books_done'){
        var mode = self._booksSort || 'date';
        function _rating(n){ var m=/data-rating="([\d.]+)"/.exec(n.content||''); return m?parseFloat(m[1]):0; }
        function _cat(n){ var m=/data-cat="([^"]*)"/.exec(n.content||''); return m?m[1]:''; }
        if(mode==='rating') _pg.sort(function(a,b){ return _rating(b)-_rating(a); });
        else if(mode==='cat') _pg.sort(function(a,b){ return (_cat(a)||'힣').localeCompare(_cat(b)||'힣','ko'); });
        else _pg.sort(function(a,b){ return String(b.date||'').localeCompare(String(a.date||'')); });
      }
      if(type==='lexicon' && _pg.length>50){
        /* 50개 단위 접이식 하위 묶음 */
        var CHUNK=50;
        var foldStore={}; try{ foldStore=JSON.parse(localStorage.getItem('nn_lex_fold_v1')||'{}'); }catch(e){}
        for(var ci=0; ci<_pg.length; ci+=CHUNK){
          (function(ci){
            var slice=_pg.slice(ci, ci+CHUNK);
            var from=ci+1, to=ci+slice.length;
            var chunkKey=g.id+'_'+ci;
            var collapsed = !!foldStore[chunkKey];
            var sec=document.createElement('div'); sec.className='lex-chunk'+(collapsed?' collapsed':'');
            var sh=document.createElement('div'); sh.className='lex-chunk-head';
            sh.innerHTML='<span class="lex-chunk-arr">'+(collapsed?'▸':'▾')+'</span><span class="lex-chunk-t">'+from+' – '+to+'</span><span class="lex-chunk-c">'+slice.length+'</span>';
            sh.onclick=function(e){
              e.stopPropagation();
              var fs={}; try{ fs=JSON.parse(localStorage.getItem('nn_lex_fold_v1')||'{}'); }catch(e){}
              fs[chunkKey]=!fs[chunkKey];
              try{ localStorage.setItem('nn_lex_fold_v1', JSON.stringify(fs)); }catch(e){}
              self.renderSidebar('lexicon');
            };
            var sbody=document.createElement('div'); sbody.className='lex-chunk-body';
            slice.forEach(function(note){ sbody.appendChild(self._buildPageItem(type, note, activeId)); });
            sec.appendChild(sh); sec.appendChild(sbody); gBody.appendChild(sec);
          })(ci);
        }
      } else {
        _pg.forEach(function(note){ gBody.appendChild(self._buildPageItem(type, note, activeId)); });
      }
    }
    if (type === 'books' || type === 'lexicon') {
      var addCardBtn = document.createElement('button'); addCardBtn.className = 'kanban-add-btn'; addCardBtn.innerHTML = type === 'books' ? '&#43; 새 책 추가' : (type === 'media' ? '&#43; 새 영상·미디어 추가' : (type === 'lexicon' ? '&#43; 새 용어·개념 추가' : '&#43; 새 페이지 추가'));
      addCardBtn.onclick = function(e) { e.stopPropagation(); self.create(type, g.id); }; gBody.appendChild(addCardBtn);
    }
    groupEl.appendChild(gBody); return groupEl;
  },

  _buildLexQuiz: function(){
    var self=this;
    if(self._lexQuizExKnown===undefined){ try{ self._lexQuizExKnown = localStorage.getItem('nn_lex_quiz_exknown')==='1'; }catch(e){ self._lexQuizExKnown=false; } }
    var exKnown = self._lexQuizExKnown;
    var pool=(self.data.lexicon||[]).filter(function(n){
      var t=(n.title||'').trim(); if(!t||t==='새로운 용어 혹은 단어 기입') return false;
      var d=(n.content||'').replace(/<[^>]+>/g,'').trim(); if(!d) return false;
      if(exKnown && n.mem==='known') return false;
      return true;
    });
    var gp=document.createElement('div'); gp.className='bk-goal lex-quiz';
    if(pool.length<1){
      var allCount=(self.data.lexicon||[]).filter(function(n){ var t=(n.title||'').trim(); return t&&t!=='새로운 용어 혹은 단어 기입'&&(n.content||'').replace(/<[^>]+>/g,'').trim(); }).length;
      if(exKnown && allCount>0){
        gp.innerHTML='<div class="bk-goal-top"><span class="t">📝 VOCAB QUIZ</span><button class="lq-filter on">외운 것 제외</button></div>'
          +'<div class="lq-empty">아직 안 외운 단어가 없어요! 🎉<br>버튼을 눌러 전체 단어로 볼 수 있어요.</div>';
        var fb2=gp.querySelector('.lq-filter');
        if(fb2) fb2.onclick=function(e){ e.stopPropagation(); self._lexQuizExKnown=false; try{ localStorage.setItem('nn_lex_quiz_exknown','0'); }catch(x){} self._lexQuizCur=null; var host=document.getElementById('lexQuizHost'); if(host){ host.innerHTML=''; host.appendChild(self._buildLexQuiz()); } };
      } else {
        gp.innerHTML='<div class="bk-goal-top"><span class="t">📝 VOCAB QUIZ</span></div>'
          +'<div class="lq-empty">어휘를 등록하면<br>이곳에서 복습할 수 있어요.</div>';
      }
      return gp;
    }
    var cur = self._lexQuizCur;
    if(!cur || pool.indexOf(cur)<0){ cur = pool[Math.floor(Math.random()*pool.length)]; self._lexQuizCur=cur; self._lexQuizShown=false; }
    var grpName=(function(){ var g=(self.groups.lexicon||[]).filter(function(x){return x.id===cur.groupId;})[0]; return g?(g.name||'').replace(/\s*[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]+\s*$/u,'').trim():''; })();
    var defText=(cur.content||'').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
    var shown=self._lexQuizShown;
    gp.innerHTML='<div class="bk-goal-top"><span class="t">📝 VOCAB QUIZ</span>'
      +'<button class="lq-filter'+(exKnown?' on':'')+'" title="암기 완료(✓) 단어 제외 여부">'+(exKnown?'외운 것 제외':'전체 단어')+'</button></div>'
      +(grpName?'<div class="lq-tagrow"><span class="lq-tag">'+grpName+'</span></div>':'')
      +'<div class="lq-term">'+ (cur.title||'') +'</div>'
      +'<div class="lq-def'+(shown?' show':'')+'">'+ (shown? defText : '뜻을 떠올려 보세요 · 탭하면 정답') +'</div>'
      +'<div class="lq-btns">'
      +  '<button class="lq-b lq-show">'+(shown?'뜻 숨기기':'정답 보기')+'</button>'
      +  '<button class="lq-b lq-next">다음 단어 →</button>'
      +'</div>';
    var defEl=gp.querySelector('.lq-def');
    gp.querySelector('.lq-show').onclick=function(e){ e.stopPropagation(); self._lexQuizShown=!self._lexQuizShown; refresh(); };
    defEl.onclick=function(e){ e.stopPropagation(); if(!self._lexQuizShown){ self._lexQuizShown=true; refresh(); } };
    gp.querySelector('.lq-next').onclick=function(e){ e.stopPropagation();
      var pick=cur; if(pool.length>1){ while(pick===cur){ pick=pool[Math.floor(Math.random()*pool.length)]; } }
      self._lexQuizCur=pick; self._lexQuizShown=false; refresh();
    };
    var fb=gp.querySelector('.lq-filter');
    if(fb) fb.onclick=function(e){ e.stopPropagation();
      self._lexQuizExKnown=!self._lexQuizExKnown;
      try{ localStorage.setItem('nn_lex_quiz_exknown', self._lexQuizExKnown?'1':'0'); }catch(x){}
      self._lexQuizCur=null; self._lexQuizShown=false; refresh();
    };
    function refresh(){ var host=document.getElementById('lexQuizHost'); if(host){ host.innerHTML=''; host.appendChild(self._buildLexQuiz()); } }
    return gp;
  },

  _buildReadingGoal: function(){
    var self=this;
    var store={}; try{ store=JSON.parse(localStorage.getItem('nn_book_goal_v1')||'{}'); }catch(e){}
    var yr = store.__year || new Date().getFullYear();
    var goal = parseInt(store[yr]||'0',10)||0;
    var doneCount = self.data.books.filter(function(b){ return b && b.groupId==='grp_books_done'; }).length;
    var pct = goal>0 ? Math.min(100, Math.round(doneCount/goal*100)) : 0;
    var gp=document.createElement('div'); gp.className='bk-goal';
    gp.innerHTML='<div class="bk-goal-top">'
      +'<span class="t"><input type="number" class="bk-goal-year" value="'+yr+'" title="연도"> READING GOAL</span>'
      +'<span class="bk-goal-set">목표 <input type="number" min="0" class="bk-goal-num" value="'+(goal||'')+'" placeholder="0"> 권</span></div>'
      +'<div class="bk-goal-bar"><div class="bk-goal-fill" style="width:'+pct+'%"></div></div>'
      +'<div class="bk-goal-meta"><span>완독 <b>'+doneCount+'</b> / '+(goal||'—')+' 권</span><span>달성률 <b>'+(goal>0?pct+'%':'—')+'</b></span></div>';
    function save(o){ try{ localStorage.setItem('nn_book_goal_v1', JSON.stringify(o)); }catch(e){} }
    var yInp=gp.querySelector('.bk-goal-year'), nInp=gp.querySelector('.bk-goal-num');
    yInp.onclick=function(e){ e.stopPropagation(); };
    yInp.onchange=function(){ var o={}; try{ o=JSON.parse(localStorage.getItem('nn_book_goal_v1')||'{}'); }catch(e){} o.__year=parseInt(this.value,10)||new Date().getFullYear(); save(o); self.renderSidebar('books'); };
    nInp.onclick=function(e){ e.stopPropagation(); };
    nInp.onchange=function(){ var o={}; try{ o=JSON.parse(localStorage.getItem('nn_book_goal_v1')||'{}'); }catch(e){} o[yInp.value]=parseInt(this.value,10)||0; save(o); self.renderSidebar('books'); };
    return gp;
  },

  /* ══ 보이지 않는 칸의 목록은 나중에 그린다 (2026-12-21 첫 로딩 줄이기 · §0-BL) ══
     홈에서 사이트를 열어도 init() 이 책 · 단어 · 경제 · 미디어 네 칸 목록을 다 그리고(단어 669개면 카드 669장),
     단어 칸에 붙은 모듈들(퀴즈 · 🔊 · 글 N · 겹친 단어 …)이 그 위에 또 손을 댔다.
     휴대폰 첫 로딩의 0.4초 남짓이 아무도 안 보는 목록에 들어갔다(시험 크롬 · CPU 4배 느리게).
     이제 KNOWLEDGE 탭이 닫혀 있거나 그 칸이 숨어 있으면 '그려야 함'만 적어 두고 넘어간다.
     칸을 보여 줄 때 nn-notes 의 show() 가 언제나 renderSidebar 를 다시 부르므로 그때 그린다.
     데이터 · 저장은 건드리지 않는다 — 목록 화면(DOM)만 미룬다. renderEditor 는 그대로 둔다(저장 안전장치가 편집기를 본다).
     끄기: window.__nnLazySideOff = true */
  _lazySideT: { books:1, lexicon:1, economics:1, media:1 },
  _sideHidden: function(type){
    if(window.__nnLazySideOff || !this._lazySideT[type]) return false;
    var pane = document.getElementById('page-' + type), host = document.getElementById('page-notes');
    if(!pane || !host || !host.contains(pane)) return false;
    if(!host.classList.contains('active')) return true;
    return pane.style.display === 'none';
  },
  renderSidebar: function(type) {
    if(type==='thesis'){ if(window.ThesisApp) ThesisApp.renderList(); return; }
    if(this._sideHidden(type)){ (this._sideLater || (this._sideLater = {}))[type] = 1; return; }
    if(this._sideLater) delete this._sideLater[type];
    var container = document.getElementById(type + '-sidebar-list'); if (!container) return; container.innerHTML = '';
    var self = this; var activeId = this.activeIds[type]; var groups = this.groups[type] || [];
    groups.filter(function(g){ return !g.parentId; }).forEach(function(g){ container.appendChild(self._buildGroup(type, g, activeId)); });
    if(type==='books'){ var gh=document.getElementById('bkGoalHost'); if(gh){ gh.innerHTML=''; gh.appendChild(self._buildReadingGoal()); } }
    if(type==='lexicon'){ var qh=document.getElementById('lexQuizHost'); if(qh){ qh.innerHTML=''; qh.appendChild(self._buildLexQuiz()); } }
    var loosePages = this.data[type].filter(function(n){ return !n.groupId; });
    if(type==='media' && loosePages.length){
      var looseLabel = document.createElement('div'); looseLabel.className='media-loose-label';
      looseLabel.innerHTML='<span class="mll-ic">📥</span> 미분류 — 아직 토글에 넣지 않은 영상 <span class="mll-c">'+loosePages.length+'</span>';
      container.appendChild(looseLabel);
    }
    var ungrouped = document.createElement('div'); ungrouped.className = 'note-ungrouped' + (type==='media'?' media-loose':''); self._attachDrop(ungrouped, type, null);
    loosePages.forEach(function(note){ ungrouped.appendChild(self._buildPageItem(type, note, activeId)); });
    container.appendChild(ungrouped);
    var sb=document.createElement('div'); sb.className='nn-storage-bar nnsb-side'; container.appendChild(sb);
    if(window.__nnRenderStorage) window.__nnRenderStorage();
  },

  /* ── 단계 이동 시 필요한 항목 자동 보강/정리 ── */
  _syncBookFields: function(note, toGid){
    if(!note) return false;
    var box=document.createElement('div');
    box.innerHTML=note.content||'';
    var props=box.querySelector('.nn-props');
    if(!props) return false;
    var changed=false;

    function rowByKey(k){
      var rows=props.querySelectorAll('.nn-prop');
      for(var i=0;i<rows.length;i++){
        var kk=rows[i].querySelector('.np-k');
        if(kk && (kk.textContent||'').indexOf(k)>=0) return rows[i];
      }
      return null;
    }
    function hasKey(k){ return !!rowByKey(k); }
    function mkRow(html){ var d=document.createElement('div'); d.innerHTML=html; return d.firstElementChild; }
    function rowEmpty(row){
      if(!row) return true;
      var v=row.querySelector('.np-v');
      if(v) return !((v.textContent||'').trim());
      var st2=row.querySelector('.np-stars');
      if(st2) return (parseFloat(st2.getAttribute('data-rating'))||0)===0;
      return false;
    }
    /* '인상 깊은 구절' 섹션 찾기 → [제목, 안내, 목록] */
    function quoteParts(){
      var kids=Array.prototype.slice.call(box.children);
      for(var i=0;i<kids.length;i++){
        if((kids[i].textContent||'').indexOf('인상 깊은 구절')>=0 && kids[i].tagName!=='UL'){
          var head=kids[i], note2=null, list=null;
          for(var j=i+1;j<kids.length && j<=i+3;j++){
            if(!note2 && kids[j].classList && kids[j].classList.contains('np-note')){ note2=kids[j]; continue; }
            if(kids[j].tagName==='UL'){ list=kids[j]; break; }
          }
          return {head:head, note:note2, list:list};
        }
      }
      return null;
    }
    function listEmpty(ul){
      if(!ul) return true;
      return !((ul.textContent||'').replace(/\s+/g,'').trim());
    }

    var STARS='<div class="nn-prop"><span class="np-k">⭐ 별점</span><span class="np-stars" data-rating="0"><i class="st" data-v="1"><b class="h1" data-half="0.5"></b><b class="h2" data-half="1.0"></b></i><i class="st" data-v="2"><b class="h1" data-half="1.5"></b><b class="h2" data-half="2.0"></b></i><i class="st" data-v="3"><b class="h1" data-half="2.5"></b><b class="h2" data-half="3.0"></b></i><i class="st" data-v="4"><b class="h1" data-half="3.5"></b><b class="h2" data-half="4.0"></b></i><i class="st" data-v="5"><b class="h1" data-half="4.5"></b><b class="h2" data-half="5.0"></b></i></span></div>';

    if(toGid==='grp_books_wish'){
      /* 읽기 관련 항목은 '비어 있을 때만' 정리 — 입력값이 있으면 보존 */
      ['별점','읽기 시작한 날짜','다 읽은 날짜'].forEach(function(k){
        var r=rowByKey(k);
        if(r && rowEmpty(r)){ r.remove(); changed=true; }
      });
      var q=quoteParts();
      if(q && listEmpty(q.list)){
        if(q.head) q.head.remove();
        if(q.note) q.note.remove();
        if(q.list) q.list.remove();
        changed=true;
      }
      /* 구매 판단용 항목 보강 */
      if(!hasKey('알게 된 경로')){
        props.appendChild(mkRow('<div class="nn-prop"><span class="np-k">📌 알게 된 경로</span><span class="np-v" contenteditable="true" data-ph="예: 유튜브 추천 · 서점에서 발견"></span></div>'));
        changed=true;
      }
      if(!hasKey('예상 가격')){
        props.appendChild(mkRow('<div class="nn-prop"><span class="np-k">💰 예상 가격</span><span class="np-v" contenteditable="true" data-ph="예: 18,000원"></span></div>'));
        changed=true;
      }
      if(!hasKey('우선순위')){
        props.appendChild(mkRow('<div class="nn-prop"><span class="np-k">⚡ 우선순위</span><span class="np-v" contenteditable="true" data-ph="예: 높음 · 다음 달에"></span></div>'));
        changed=true;
      }
      /* '왜 읽고 싶은가' 섹션 */
      if((box.textContent||'').indexOf('왜 읽고 싶은가')<0){
        var sec=document.createElement('div');
        sec.innerHTML='<div style="font-weight:700;margin-top:12px">💭 왜 읽고 싶은가</div>'
          +'<div class="np-note" contenteditable="false">📚 기대하는 점을 적어두면, 나중에 읽고 나서 기대와 얼마나 맞았는지 비교할 수 있어요. 읽기 시작하면 별점·날짜·구절 칸이 자동으로 생깁니다.</div>'
          +'<ul><li><br></li></ul><div><br></div>';
        while(sec.firstChild) box.appendChild(sec.firstChild);
        changed=true;
      }
    }
    else if(toGid==='grp_books_reading' || toGid==='grp_books_done'){
      if(!hasKey('별점')){
        var starRow=mkRow(STARS);
        var catRow=rowByKey('종류');
        if(catRow) props.insertBefore(starRow, catRow); else props.appendChild(starRow);
        changed=true;
      }
      if(!hasKey('읽기 시작한 날짜')){
        props.appendChild(mkRow('<div class="nn-prop"><span class="np-k">📅 읽기 시작한 날짜</span><span class="np-v" contenteditable="true" data-ph="예: 2026/07/01"></span></div>'));
        changed=true;
      }
      if(!hasKey('다 읽은 날짜')){
        props.appendChild(mkRow('<div class="nn-prop"><span class="np-k">🏁 다 읽은 날짜</span><span class="np-v" contenteditable="true" data-ph="예: 2026/07/08"></span></div>'));
        changed=true;
      }
      /* 구매 계획 전용 항목: 비어 있으면 정리 (입력값이 있으면 기록으로 보존) */
      ['우선순위','알게 된 경로','예상 가격'].forEach(function(k){
        var r=rowByKey(k);
        if(r && rowEmpty(r)){ r.remove(); changed=true; }
      });
      /* '왜 읽고 싶은가' 섹션이 비어 있으면 정리 */
      var kids2=Array.prototype.slice.call(box.children);
      for(var w=0;w<kids2.length;w++){
        if((kids2[w].textContent||'').indexOf('왜 읽고 싶은가')>=0 && kids2[w].tagName!=='UL'){
          var wh=kids2[w], wn=null, wl=null;
          for(var z=w+1;z<kids2.length && z<=w+3;z++){
            if(!wn && kids2[z].classList && kids2[z].classList.contains('np-note')){ wn=kids2[z]; continue; }
            if(kids2[z].tagName==='UL'){ wl=kids2[z]; break; }
          }
          if(listEmpty(wl)){ wh.remove(); if(wn) wn.remove(); if(wl) wl.remove(); changed=true; }
          break;
        }
      }
      if((box.textContent||'').indexOf('인상 깊은 구절')<0){
        var sec2=document.createElement('div');
        sec2.innerHTML='<div style="font-weight:700;margin-top:12px">📌 인상 깊은 구절</div>'
          +'<div class="np-note" contenteditable="false">💡 점(•)에 쓴 문장은 이 책이 <b>완독</b> 그룹에 있을 때 홈 화면의 FROM MY LIBRARY 카드에 랜덤으로 표시됩니다.</div>'
          +'<ul><li><br></li></ul><div><br></div>';
        while(sec2.firstChild) box.appendChild(sec2.firstChild);
        changed=true;
      }
    }
    if(changed) note.content=box.innerHTML;
    return changed;
  },

  /* ── 책 전용 바: 단계 이동 · 네이버 검색 ── */
  _buildBookBar: function(note, titleInp){
    var self=this;
    var STAGES=[
      {id:'grp_books_wish',    lb:'사고 싶은 책', ic:'🛒'},
      {id:'grp_books_reading', lb:'읽는 중',     ic:'📖'},
      {id:'grp_books_done',    lb:'완독',        ic:'📚'}
    ];
    var wrap=document.createElement('div'); wrap.className='bk-bar';

    function paint(){
      var cur=note.groupId||'';
      var idx=-1;
      for(var i=0;i<STAGES.length;i++){ if(STAGES[i].id===cur){ idx=i; break; } }
      var h='<div class="bk-bar-r"><span class="bk-bar-k">단계</span><div class="bk-steps">';
      STAGES.forEach(function(st,i){
        var on = (i===idx);
        h+='<button type="button" class="bk-step'+(on?' on':'')+(i<idx?' passed':'')+'" data-g="'+st.id+'">'
          +'<span class="bk-step-ic">'+st.ic+'</span>'+st.lb+'</button>';
        if(i<STAGES.length-1) h+='<span class="bk-step-ar">›</span>';
      });
      h+='</div>';
      if(idx>-1 && idx<STAGES.length-1){
        var nx=STAGES[idx+1];
        h+='<button type="button" class="bk-next" data-g="'+nx.id+'">'+nx.ic+' '+nx.lb+'(으)로 이동 →</button>';
      }
      h+='</div>';
      h+='<div class="bk-bar-r"><span class="bk-bar-k">제목 확인</span>'
        +'<button type="button" class="bk-naver" id="bkNaver">🔍 네이버 책에서 검색</button>'
        +'<span class="bk-naver-h">제목이 맞는지, 실제 있는 책인지 확인해 보세요</span></div>';
      wrap.innerHTML=h;

      function moveTo(gid){
        var lb=''; STAGES.forEach(function(x){ if(x.id===gid) lb=x.lb; });
        var prev=note.groupId||null, prevContent=note.content;
        note.groupId=gid;
        var g=(self.groups && self.groups['books'])||[];
        var tg=g.find(function(x){ return x.id===gid; });
        if(tg) tg.collapsed=false;
        var grew=self._syncBookFields(note, gid);
        self.save(); self.renderSidebar('books');
        if(grew){ self.renderEditor('books'); }
        else { paint(); }
        if(window.__nnToast) window.__nnToast('✓ "'+lb+'"(으)로 옮겼습니다'+(grew?' · 항목이 추가되었습니다':''),{kind:'del',undo:function(){
          note.groupId=prev; note.content=prevContent;
          self.save(); self.renderSidebar('books'); self.renderEditor('books');
        }});
      }
      wrap.querySelectorAll('.bk-step').forEach(function(b){
        b.onclick=function(){ var g=b.getAttribute('data-g'); if(g!==(note.groupId||'')) moveTo(g); };
      });
      var nb=wrap.querySelector('.bk-next');
      if(nb) nb.onclick=function(){ moveTo(nb.getAttribute('data-g')); };
      var nv=wrap.querySelector('#bkNaver');
      if(nv) nv.onclick=function(){
        var q=((titleInp&&titleInp.value)||note.title||'').trim();
        if(!q || q==='제목 없는 페이지'){
          if(window.__nnToast) window.__nnToast('먼저 책 제목을 입력해 주세요',{kind:'del'});
          if(titleInp) titleInp.focus();
          return;
        }
        window.open('https://search.shopping.naver.com/book/search?query='+encodeURIComponent(q), '_blank', 'noopener');
      };
    }
    paint();
    return wrap;
  },

  renderEditor: function(type) {
    var mainContainer = document.getElementById(type + '-editor-main'); if (!mainContainer) return; mainContainer.innerHTML = '';
    var topRow = document.createElement('div'); topRow.className = 'editor-toprow';
    var backBtn = document.createElement('button'); backBtn.className = 'editor-back-btn'; backBtn.innerHTML = '← 목록으로'; backBtn.onclick = function(){ KnowledgeNotes.closeEditor(type); }; topRow.appendChild(backBtn);
    var shareBtn = document.createElement('button'); shareBtn.className = 'editor-share-btn'; shareBtn.innerHTML = '🔗 공유';
    shareBtn.title = '읽기 전용 링크를 만들어 다른 사람과 공유합니다';
    topRow.appendChild(shareBtn);
    /* 이 글의 예전 모습 — 백업에서 이 글만 되살린다 (nn-records.js · 2026-12-28) */
    if (window.__nnRecords && this.activeIds[type]) {
      var pastBtn = document.createElement('button'); pastBtn.className = 'editor-share-btn editor-past-btn'; pastBtn.textContent = '🕘 예전 모습';
      pastBtn.title = '백업에 남은 이 글의 예전 모습을 보고, 이 글만 되살립니다';
      pastBtn.onclick = function(){ window.__nnRecords.openNote(type, KnowledgeNotes.activeIds[type]); };
      topRow.appendChild(pastBtn);
    }
    mainContainer.appendChild(topRow);
    var activeId = this.activeIds[type]; var note = this.data[type].find(function(n) { return n.id === activeId; });
    if(type==='books' && note){ if(this._syncBookFields(note, note.groupId)) this.save(); }
    (function(){
      var KL={books:'BOOKS · 독서 기록', lexicon:'LEXICON · 용어', media:'MEDIA · 미디어', economics:'ECONOMICS · 경제 지식', thesis:'THESIS · 생각의 기록', stock:'STOCKS · 종목 공부 노트'};
      if(note){
        shareBtn.onclick = function(){ if(window.__nnShareOpen) window.__nnShareOpen(note, KL[type]||''); };
        if(window.__nnIsShared && window.__nnIsShared(note.id)){
          shareBtn.innerHTML='🌐 공유 중'; shareBtn.classList.add('on');
          shareBtn.title='링크가 있는 누구나 볼 수 있습니다 · 클릭하면 링크 확인·중지';
        }
      }
      else { shareBtn.style.display='none'; }
    })();
    if (!note) { var placeholder = document.createElement('div'); placeholder.className = 'editor-placeholder'; placeholder.innerHTML = '좌측 패널에서 카드를 추가하거나<br/>정리해 둔 단어를 선택하여 실시간 편집 및 지식을 누적하세요.'; mainContainer.appendChild(placeholder); return; }
    var self = this; var toolbar = document.createElement('div'); toolbar.className = 'editor-toolbar';
    toolbar.innerHTML = `<span class="tb-grp" data-g="글자"><button class="tb-btn" data-cmd="bold" style="font-weight:bold" data-tip="굵게 · Ctrl+B">B</button><button class="tb-btn" data-cmd="italic" style="font-style:italic" data-tip="기울임 · Ctrl+I">I</button><button class="tb-btn" data-cmd="underline" style="text-decoration:underline" data-tip="밑줄 · Ctrl+U">U</button><button class="tb-btn" data-cmd="strikeThrough" style="text-decoration:line-through" data-tip="취소선">S</button></span><span class="tb-grp" data-g="서체"><select class="tb-font" data-tip="글꼴을 바꿉니다 · 먼저 글자를 선택하세요"><option value="">글꼴</option><optgroup label="고딕"><option value="Pretendard">기본 고딕</option><option value="Noto Sans KR">노토 고딕</option><option value="Nanum Gothic">나눔고딕</option><option value="IBM Plex Sans KR">플렉스 고딕</option><option value="Gowun Dodum">고운돋움</option><option value="Sunflower">해바라기</option></optgroup><optgroup label="명조·세리프"><option value="Noto Serif KR">노토 명조</option><option value="Nanum Myeongjo">나눔명조</option><option value="Gowun Batang">고운바탕</option><option value="Song Myung">송명</option><option value="Hahmlet">함렛</option></optgroup><optgroup label="굵은 제목용"><option value="Gothic A1">고딕 A1</option><option value="Black Han Sans">검은고딕</option><option value="Do Hyeon">도현</option><option value="Jua">주아</option><option value="Stylish">스타일리시</option></optgroup><optgroup label="손글씨"><option value="Nanum Pen Script">나눔손글씨 펜</option><option value="Nanum Brush Script">나눔손글씨 붓</option><option value="Gaegu">개구</option><option value="Poor Story">푸어스토리</option><option value="Kirang Haerang">기랑해랑</option></optgroup><optgroup label="고정폭·영문"><option value="Nanum Gothic Coding">나눔고딕코딩</option><option value="Share Tech Mono">테크 모노</option><option value="Cormorant Garamond">Cormorant</option><option value="Bebas Neue">Bebas Neue</option><option value="Syne">Syne</option><option value="Orbitron">Orbitron</option></optgroup></select><span class="tb-sizewrap" data-tip="글자 크기 (px) · 먼저 글자를 선택하세요"><button type="button" class="tb-szbtn" data-sz="-1">−</button><input type="number" class="tb-size" min="8" max="140" step="1" value="16" aria-label="글자 크기"><button type="button" class="tb-szbtn" data-sz="1">＋</button></span></span><span class="tb-grp" data-g="제목"><button class="tb-btn" data-block="h1" data-tip="큰 제목">H1</button><button class="tb-btn" data-block="h2" data-tip="중간 제목">H2</button><button class="tb-btn" data-block="h3" data-tip="작은 제목">H3</button><button class="tb-btn" data-block="p" data-tip="본문으로 되돌리기">T</button></span><span class="tb-grp" data-g="목록"><button class="tb-btn" data-list="ul" data-tip="점 목록">&#8226; 목록</button><button class="tb-btn" data-list="ol" data-tip="번호 목록">1. 목록</button><button class="tb-btn tb-autolist" data-tip="엔터로 목록이 자동으로 이어지게 할지 정합니다">•&#8629;</button><button class="tb-btn" data-action="check" data-tip="체크박스 할 일">&#9745; 할일</button></span><span class="tb-grp" data-g="강조"><button class="tb-btn" data-block="blockquote" data-tip="인용문">&#8220; 인용</button><button class="tb-btn" data-action="callout" data-tip="강조 상자">&#128161; 콜아웃</button><button class="tb-btn" data-action="link" data-tip="링크 걸기">&#128279; 링크</button><button class="tb-btn" data-action="hr" data-tip="가로 구분선">&#8212; 구분선</button></span><span class="tb-grp" data-g="들여쓰기"><button class="tb-btn" data-action="outdent" data-tip="내어쓰기">&#8676;</button><button class="tb-btn" data-action="indent" data-tip="들여쓰기">&#8677;</button><div class="tb-color-group"></span><span class="tb-grp" data-g="색"><span class="tb-label" data-tip="선택한 글자의 색을 바꿉니다">글자색</span><button class="tb-swatch tb-fg-default" data-fore="#2b2823" style="background:#2b2823" data-tip="기본 글자색으로 되돌리기"></button><button class="tb-swatch" data-fore="#f0ede6" style="background:#f0ede6"></button><button class="tb-swatch" data-fore="#c9a96e" style="background:#c9a96e"></button><button class="tb-swatch" data-fore="#ff6e40" style="background:#ff6e40"></button><button class="tb-swatch" data-fore="#7a9e7e" style="background:#7a9e7e"></button><button class="tb-swatch" data-fore="#8ab4d4" style="background:#8ab4d4"></button><button class="tb-swatch" data-fore="#b28ad4" style="background:#b28ad4"></button><button class="tb-swatch" data-fore="#e05555" style="background:#e05555"></button></div><div class="tb-color-group"><span class="tb-label" data-tip="선택한 글자에 형광펜을 칠합니다">배경</span><button class="tb-swatch tb-bg" data-back="transparent" style="background:transparent;border:0.5px solid rgba(255,255,255,.3)"></button><button class="tb-swatch tb-bg" data-back="rgba(201,169,110,.25)" style="background:rgba(201,169,110,.45)"></button><button class="tb-swatch tb-bg" data-back="rgba(255,110,64,.25)" style="background:rgba(255,110,64,.45)"></button><button class="tb-swatch tb-bg" data-back="rgba(122,158,126,.25)" style="background:rgba(122,158,126,.45)"></button><button class="tb-swatch tb-bg" data-back="rgba(138,180,212,.25)" style="background:rgba(138,180,212,.45)"></button><button class="tb-swatch tb-bg" data-back="rgba(178,138,212,.25)" style="background:rgba(178,138,212,.45)"></button></div></span><span class="tb-grp" data-g="넣기"><button class="tb-btn" data-action="img" style="color:#1fe0ff" data-tip="사진 한 장 넣기">&#128247; 사진</button><button class="tb-btn" data-action="gallery" style="color:#1fe0ff" data-tip="사진 여러 장 넣기">&#128444; 사진 여러장</button><button class="tb-btn" data-action="table" data-tip="표 삽입">⊞ 표</button></span>`;
    toolbar.querySelectorAll('[data-cmd]').forEach(function(b){ b.onmousedown = function(e){ e.preventDefault(); }; b.onclick = function(){ self.execCmd(this.dataset.cmd); }; });
    toolbar.querySelectorAll('[data-block]').forEach(function(b){ b.onmousedown = function(e){ e.preventDefault(); }; b.onclick = function(){ self.execCmd('formatBlock', '<'+this.dataset.block+'>'); }; });
    toolbar.querySelectorAll('[data-list]').forEach(function(b){ b.onmousedown = function(e){ e.preventDefault(); }; b.onclick = function(){ self.execCmd(this.dataset.list === 'ol' ? 'insertOrderedList' : 'insertUnorderedList'); }; });
    toolbar.querySelectorAll('[data-action]').forEach(function(b){ b.onmousedown = function(e){ e.preventDefault(); }; b.onclick = function(){ if(this.dataset.action==='img') self.insertImgUrl(); if(this.dataset.action==='check') self.insertChecklist(); if(this.dataset.action==='callout') self.insertCallout(); if(this.dataset.action==='link') self.insertLink(); if(this.dataset.action==='hr') self.execCmd('insertHorizontalRule'); if(this.dataset.action==='indent') self.execCmd('indent'); if(this.dataset.action==='outdent') self.execCmd('outdent'); if(this.dataset.action==='table') self.insertTable(this); if(this.dataset.action==='gallery') self.insertGallery(); }; });
    toolbar.querySelectorAll('[data-fore]').forEach(function(b){ b.onmousedown = function(e){ e.preventDefault(); }; b.onclick = function(){ self.execCmd('foreColor', this.dataset.fore); }; });
    toolbar.querySelectorAll('[data-back]').forEach(function(b){ b.onmousedown = function(e){ e.preventDefault(); }; b.onclick = function(){ var c = this.dataset.back; self.execCmd('hiliteColor', c) || self.execCmd('backColor', c); }; });
    /* ── 글꼴 · 글자 크기 드롭다운 ── */
    (function(){
      var savedRange=null;
      /* editableBody는 이 시점에 아직 생성 전 → 필요할 때 찾아 쓴다 */
      function bodyEl(){ return mainContainer.querySelector('[contenteditable="true"]'); }
      function remember(){
        try{
          var sel=window.getSelection();
          if(sel && sel.rangeCount && !sel.isCollapsed) savedRange=sel.getRangeAt(0).cloneRange();
        }catch(e){}
      }
      function restore(){
        try{
          if(!savedRange) return false;
          var sel=window.getSelection();
          sel.removeAllRanges(); sel.addRange(savedRange);
          return !sel.isCollapsed;
        }catch(e){ return false; }
      }
      /* 드롭다운을 여는 순간 선택이 풀리므로 미리 저장 */
      ['mousedown','focus'].forEach(function(ev){
        toolbar.querySelectorAll('.tb-font,.tb-size,.tb-szbtn').forEach(function(el){
          el.addEventListener(ev, remember, true);
        });
      });
      var fsel=toolbar.querySelector('.tb-font');
      if(fsel) fsel.onchange=function(){
        var v=this.value; this.selectedIndex=0;
        if(!v) return;
        if(!restore()){ if(window.__nnToast) window.__nnToast('바꿀 글자를 먼저 선택해 주세요',{kind:'del'}); return; }
        if(inProps()){ if(window.__nnToast) window.__nnToast('작가·별점 같은 항목 칸은 글꼴을 바꿀 수 없어요 · 본문에서만 가능합니다',{kind:'del'}); return; }
        try{ document.execCommand('styleWithCSS', false, true); }catch(e){}
        self.execCmd('fontName', v);
        savedRange=null;
      };
      /* ── 글자 크기: 숫자 입력 + 증감 버튼 ── */
      var zin=toolbar.querySelector('.tb-size');
      /* 속성칸(작가·별점·종류 등)은 서식 대상에서 제외 — 본문만 허용 */
      function inProps(){
        try{
          var sel=window.getSelection();
          if(!sel || !sel.rangeCount) return false;
          var n=sel.getRangeAt(0).commonAncestorContainer;
          if(n.nodeType===3) n=n.parentNode;
          while(n && n!==document.body){
            if(n.classList && (n.classList.contains('nn-props') || n.classList.contains('np-v')
               || n.classList.contains('np-k') || n.classList.contains('np-stars')
               || n.classList.contains('np-cat') || n.classList.contains('bk-bar'))) return true;
            n=n.parentNode;
          }
        }catch(e){}
        return false;
      }
      function applySize(px){
        px=Math.max(8, Math.min(140, Math.round(px||0)));
        if(!px) return;
        if(!restore()){ if(window.__nnToast) window.__nnToast('크기를 바꿀 글자를 먼저 선택해 주세요',{kind:'del'}); return; }
        if(inProps()){ if(window.__nnToast) window.__nnToast('작가·별점 같은 항목 칸은 크기를 바꿀 수 없어요 · 본문에서만 가능합니다',{kind:'del'}); return; }
        try{ document.execCommand('styleWithCSS', false, true); }catch(e){}
        /* execCommand fontSize는 1~7 단계뿐이라 직접 span으로 감싼다 */
        try{
          var sel=window.getSelection();
          if(sel && sel.rangeCount && !sel.isCollapsed){
            var r=sel.getRangeAt(0);
            var span=document.createElement('span');
            span.style.fontSize=px+'px';
            span.appendChild(r.extractContents());
            r.insertNode(span);
            sel.removeAllRanges();
            var nr=document.createRange(); nr.selectNodeContents(span); sel.addRange(nr);
            savedRange=nr.cloneRange();
          }
        }catch(e){}
        try{ var _eb=bodyEl(); if(_eb) self.update(type, note.id, 'content', _eb.innerHTML); }catch(e){}
      }
      /* 선택한 글자의 현재 크기를 입력칸에 비춰 준다 */
      function reflectSize(){
        try{
          var sel=window.getSelection();
          if(!sel || !sel.rangeCount) return;
          var node=sel.getRangeAt(0).startContainer;
          if(node.nodeType===3) node=node.parentNode;
          var _eb2=bodyEl(); if(!_eb2 || !node || !_eb2.contains(node)) return;
          var cs=window.getComputedStyle(node).fontSize;
          var v=parseFloat(cs);
          if(v && zin && document.activeElement!==zin) zin.value=Math.round(v);
        }catch(e){}
      }
      (function bindReflect(){
        var eb=bodyEl();
        if(!eb){ setTimeout(bindReflect, 40); return; }
        eb.addEventListener('keyup', reflectSize);
        eb.addEventListener('mouseup', reflectSize);
      })();
      if(zin){
        zin.addEventListener('change', function(){ applySize(parseInt(zin.value,10)); });
        zin.addEventListener('keydown', function(e){
          if(e.key==='Enter'){ e.preventDefault(); applySize(parseInt(zin.value,10)); }
        });
      }
      toolbar.querySelectorAll('.tb-szbtn').forEach(function(b){
        b.addEventListener('mousedown', function(e){ e.preventDefault(); remember(); }, true);
        b.onclick=function(){
          var d=parseInt(b.getAttribute('data-sz'),10)||0;
          var cur=parseInt(zin&&zin.value,10)||16;
          var nv=Math.max(8, Math.min(140, cur+d));
          if(zin) zin.value=nv;
          applySize(nv);
        };
      });
    })();
    var titleInp = document.createElement('input'); titleInp.type = 'text'; titleInp.className = 'note-title-input'; titleInp.value = note.title; titleInp.placeholder = type === 'lexicon' ? '새로운 용어 혹은 단어 기입' : '제목 없는 페이지'; titleInp.oninput = function() { self.update(type, note.id, 'title', this.value); };
    var editableBody = document.createElement('div'); editableBody.className = 'note-editable-body'; editableBody.contentEditable = 'true'; editableBody.innerHTML = note.content; editableBody.oninput = function() { self.update(type, note.id, 'content', this.innerHTML); };
    if(type === 'books'){
      /* 줄바꿈 시 기본 입력 모드 = 불릿: 리스트 밖에서 Enter로 생긴 새 줄을 자동으로 점 목록으로 전환 */
      editableBody.addEventListener('keyup', function(e){
        if(e.key !== 'Enter' || e.shiftKey) return;
        var sel = window.getSelection(); if(!sel || !sel.rangeCount) return;
        var node = sel.anchorNode; if(!node) return;
        var el = node.nodeType === 1 ? node : node.parentElement; if(!el || !editableBody.contains(el)) return;
        if(el.closest('li, ul, ol, table, .nn-props, .nn-callout, .nn-check, .nn-gallery, h1, h2, h3, blockquote')) return;
        document.execCommand('insertUnorderedList');
      });
      /* 빈 점에서 백스페이스 → 점 제거(일반 줄) — 홈 카드에 안 나가는 자유 메모용 */
      /* ── 엔터로 목록을 이어갈지 여부 (기본: 이어감) ── */
    function autoListOn(){
      try{ return localStorage.getItem('nn_autolist_v1') !== '0'; }catch(e){ return true; }
    }
    function paintAutoListBtn(){
      var b = toolbar.querySelector('.tb-autolist');
      if(!b) return;
      var on = autoListOn();
      b.classList.toggle('on', on);
      b.setAttribute('data-tip', on
        ? '목록 자동 이어가기 · 켜짐 — 엔터를 누르면 다음 항목이 생깁니다'
        : '목록 자동 이어가기 · 꺼짐 — 엔터를 누르면 일반 줄로 빠져나옵니다');
    }
    (function(){
      var b = toolbar.querySelector('.tb-autolist');
      if(!b) return;
      paintAutoListBtn();
      b.onmousedown = function(ev){ ev.preventDefault(); };
      b.onclick = function(){
        try{ localStorage.setItem('nn_autolist_v1', autoListOn() ? '0' : '1'); }catch(e){}
        paintAutoListBtn();
        if(window.__nnToast) window.__nnToast(autoListOn()
          ? '엔터를 누르면 목록이 이어집니다'
          : '엔터를 누르면 목록을 빠져나옵니다');
      };
    })();

    editableBody.addEventListener('keydown', function(e){
      /* 자동 이어가기를 껐다면, 목록 안에서 엔터를 눌러도 일반 줄로 나온다 */
      if(e.key === 'Enter' && !e.shiftKey && !autoListOn()){
        try{
          var sel0 = window.getSelection();
          if(sel0 && sel0.rangeCount){
            var n0 = sel0.anchorNode;
            var e0 = n0 && (n0.nodeType === 1 ? n0 : n0.parentElement);
            var li0 = e0 && e0.closest ? e0.closest('li') : null;
            if(li0 && editableBody.contains(li0)){
              e.preventDefault();
              document.execCommand('insertParagraph');
              document.execCommand('insertUnorderedList');   /* 새로 생긴 항목을 일반 줄로 되돌림 */
              self.update(type, note.id, 'content', editableBody.innerHTML);
              return;
            }
          }
        }catch(err){}
      }
    });

    editableBody.addEventListener('keydown', function(e){
        if(e.key !== 'Backspace') return;
        var sel = window.getSelection(); if(!sel || !sel.rangeCount || !sel.isCollapsed) return;
        var node = sel.anchorNode; if(!node) return;
        var el2 = node.nodeType === 1 ? node : node.parentElement; if(!el2) return;
        var li = el2.closest('li'); if(!li || !editableBody.contains(li)) return;
        if((li.textContent||'').trim() !== '') return;
        e.preventDefault();
        document.execCommand('insertUnorderedList');
      });
    }
    editableBody.onclick = function(e) { if (e.target.tagName === 'IMG') { var body=this; if(window.__nnLightbox){ window.__nnLightbox(e.target, function(){ self.update(type, note.id, 'content', body.innerHTML); }); } } };
    editableBody.onclick = (function(prevHandler){ return function(e){ if(prevHandler) prevHandler.call(this, e); var td = e.target.closest ? e.target.closest('td') : null; if(td && td.closest('table.nn-table')){ self.showTablePopup(td, type, note.id, editableBody); } else if(!e.target.closest || !e.target.closest('.nn-table-popup')) { self.hideTablePopup(); } }; })(editableBody.onclick);
    var scrollArea = document.createElement('div'); scrollArea.className = 'editor-scroll-area'; scrollArea.appendChild(titleInp); /* 툴바는 제목 아래에 두고, 스크롤해도 따라오도록 고정한다 */ toolbar.classList.add('tb-sticky'); scrollArea.appendChild(toolbar);
    if(type === 'books'){ var bkBar = self._buildBookBar(note, titleInp); if(bkBar) scrollArea.appendChild(bkBar); }
    /* 연결 패널 — 이 기록과 이어지는 책·생각·종목 */
    if(note && window.__nnRelPanel && window.__nnRel){
      try{ scrollArea.appendChild(window.__nnRelPanel(window.__nnRel.makeRef('note', type, note.id))); }catch(e){}
    }
    scrollArea.appendChild(editableBody); mainContainer.appendChild(scrollArea);
  },

  exportData: function() {
    /* 전체 백업 — nn_ 로 시작하는 모든 키를 담는다.
       (예전에는 4종만 담아 관심종목·보유·자산·설정이 전부 유실됐다) */
    var data = {}, bare = !localStorage.getItem('nn_db_pin'), sec = window.__nnSecretKeys || {}, cut = 0;
    try{
      for(var i=0;i<localStorage.length;i++){
        var k = localStorage.key(i);
        if(!k || k.indexOf('nn_') !== 0) continue;
        if(k === 'nn_db_pin') continue;            /* 보호 PIN은 백업에서 제외 */
        if(bare && (sec[k] || k === 'nn_sync_uid_v1')){ if(sec[k] && localStorage.getItem(k)) cut++; continue; }   /* PIN 없이 받는 파일에는 연결 키 · 계정 번호를 넣지 않는다 (§0-CF) */
        data[k] = localStorage.getItem(k);
      }
    }catch(e){}

    var backup = {
      schemaVersion: 2,
      appVersion: 'v10',
      createdAt: new Date().toISOString(),
      noKeys: bare,                               /* 연결 키를 뺀 파일 — 불러올 때 알려 준다 */
      keyCount: Object.keys(data).length,
      data: data,
      /* 구버전 복원기와의 호환 — 예전 형식 필드도 함께 넣어 둔다 */
      vault: data['nn_knowledge_vault_v2'] || null,
      groups: data['nn_knowledge_groups_v1'] || null,
      holdOrder: data['nn_hold_order'] || null,
      finnhub: data['nn_finnhub'] || null
    };

    var json = JSON.stringify(backup);
    var now = new Date();
    var dateStr = now.getFullYear() + String(now.getMonth()+1).padStart(2,'0') + String(now.getDate()).padStart(2,'0');
    try{
      var blob = new Blob([json], {type:'application/json'});
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = 'newnormal_backup_' + dateStr + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
    }catch(e){
      var a2 = document.createElement('a');
      a2.href = 'data:text/json;charset=utf-8,' + encodeURIComponent(json);
      a2.download = 'newnormal_backup_' + dateStr + '.json';
      document.body.appendChild(a2); a2.click(); a2.remove();
    }
    if(window.__nnToast) window.__nnToast('✓ 백업 완료 — ' + backup.keyCount + '개 항목 · ' + Math.round(json.length/1024) + 'KB' + (cut ? ' · 연결 키는 뺐어요' : ''));
    return { cut:cut };
  },

  importData: function() {
    var input = document.createElement('input');
    input.type = 'file'; input.accept = '.json';
    input.onchange = function(e) {
      var file = e.target.files[0]; if(!file) return;
      var reader = new FileReader();
      reader.onload = function(evt) {
        var backup;
        try{ backup = JSON.parse(evt.target.result); }
        catch(err){
          if(window.__nnConfirm) window.__nnConfirm({title:'복구할 수 없습니다', msg:'백업 파일 형식이 올바르지 않거나 파일이 손상되었습니다.', ok:'확인', onOk:function(){}});
          else alert('올바르지 않은 백업 파일입니다.');
          return;
        }

        /* 신·구 형식 모두 받아들인다 */
        var map = {};
        if(backup && backup.data && typeof backup.data === 'object'){
          map = backup.data;                                   /* 신형식 (schemaVersion 2) */
        } else if(backup){
          if(backup.vault)     map['nn_knowledge_vault_v2'] = backup.vault;   /* 구형식 */
          if(backup.groups)    map['nn_knowledge_groups_v1'] = backup.groups;
          if(backup.holdOrder) map['nn_hold_order'] = backup.holdOrder;
          if(backup.finnhub)   map['nn_finnhub'] = backup.finnhub;
        }
        var keys = Object.keys(map);
        if(!keys.length){
          if(window.__nnToast) window.__nnToast('백업 파일에 복구할 데이터가 없습니다',{kind:'del'});
          return;
        }

        var ver = backup.schemaVersion || 1;
        var when = backup.createdAt ? String(backup.createdAt).slice(0,10) : '날짜 미상';
        /* 2026-12-16 (§0-AZ 3단계): 기본은 '합치기' — 고르는 창 · 합치기 · 직전 스냅샷은 nn-backup.js 가 한다.
           nn-backup 이 없을 때만 아래의 예전 방식(통째로 덮어쓰기)으로 */
        if(window.__nnBackup && window.__nnBackup.askImport){
          window.__nnBackup.askImport(map, { when: when, ver: ver, noKeys: !!backup.noKeys });
          return;
        }
        var run = function(){
          var ok=0, fail=0;
          var done = [];
          keys.forEach(function(k){
            if(k === 'nn_db_pin') return;
            if(window.__nnLocalOnlyKeys && window.__nnLocalOnlyKeys[k]) return;   /* 기기 장부는 되돌리지 않는다 */
            try{ localStorage.setItem(k, map[k]); ok++; done.push(k); }catch(err){ fail++; }
          });
          /* 새로고침 전까지 이 창의 옛 메모리가 복구한 칸을 다시 덮어쓰지 못하게 얼린다 */
          window.__nnMarkRestored(done);
          window.__nnFreeze(done);
          if(fail){
            if(window.__nnToast) window.__nnToast(ok+'개 복구 · '+fail+'개 실패 (저장 공간 부족)',{kind:'del'});
            setTimeout(function(){ location.reload(); }, 2600);
          } else {
            if(window.__nnToast) window.__nnToast('✓ '+ok+'개 항목을 복구했습니다 — 곧 새로고침됩니다');
            setTimeout(function(){ location.reload(); }, 1400);
          }
        };

        if(window.__nnConfirm){
          window.__nnConfirm({
            title: '백업을 복구할까요?',
            msg: '백업 시점: ' + when + ' · ' + keys.length + '개 항목 (형식 v' + ver + ')\n'
               + '지금 브라우저에 저장된 같은 이름의 기록은 덮어쓰기 됩니다.',
            ok: '복구', onOk: run
          });
        } else if(confirm('백업 '+keys.length+'개 항목을 복구할까요? 현재 기록은 덮어쓰기 됩니다.')) run();
      };
      reader.readAsText(file);
    };
    input.click();
  }
};

/* ── 저장본은 지금 바로 읽는다 (개선제안 F-1) ──
   화면에 붙이는 일(init)은 뒤에서 하지만, 데이터는 이 줄에서 이미 메모리에 올라와 있다.
   그래서 뒤따라 실행되는 nn-relations · nn-daily 같은 모듈이 '빈 저장소'를 볼 일이 없다. */
try { window.KnowledgeNotes._loadStore(); }
catch(e) { try{ console.error('[notes] 저장본 읽기 실패', e); }catch(_){} }

/* 다른 창(탭)에서 노트가 바뀌면 이 창의 메모리도 즉시 맞춘다.
   안 그러면 이 창이 옛 내용을 통째로 다시 저장해 다른 창에서 쓴 글을 지운다. */
window.addEventListener('storage', function(e){
  try{
    if (!e || (e.storageArea && e.storageArea !== window.localStorage)) return;
    if (e.key !== 'nn_knowledge_vault_v2' && e.key !== 'nn_knowledge_groups_v1') return;
    var k = window.KnowledgeNotes;
    if (!k || !k._ready) return;
    var cur = localStorage.getItem('nn_knowledge_vault_v2'), curG = localStorage.getItem('nn_knowledge_groups_v1');
    if (cur === k._lastRaw && curG === k._lastGroupsRaw) return;   /* 이미 같은 내용 */
    k._reloadFromStore('tab');
  }catch(err){}
});

/* ══════════ 마퀴 종목 편집기 ══════════ */
(function(){
  var META={
    home1:{sel:'#homeTicker1', lb:'매크로 1번 줄 · 글로벌 지표'},
    home2:{sel:'#homeTicker2', lb:'매크로 2번 줄 · 보유·관심 종목'},
    macro:{sel:'#homeTicker1', lb:'매크로 상단 · 글로벌 지표'}
  };
  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function W(){ return (typeof workerUrl==='function')?workerUrl():''; }

  function openEditor(id){
    var meta=META[id]; if(!meta) return;
    var list=(window.__tkList?window.__tkList(id):[]).slice();
    var prev=document.getElementById('tkEditOv'); if(prev) prev.remove();
    var ov=document.createElement('div');
    ov.id='tkEditOv'; ov.className='hub-modal-ov';
    ov.innerHTML='<div class="hub-modal tk-modal">'
      + '<div class="hm-title">마퀴 종목 편집</div>'
      + '<div class="tk-sub">'+esc(meta.lb)+'</div>'
      + '<label class="hm-lb">종목 검색 <span class="hm-hint">(기업명·티커 — 미국·한국·코인)</span></label>'
      + '<input class="hm-in" id="tkSearch" placeholder="예: 삼성전자, apple, NVDA, 비트코인" autocomplete="off">'
      + '<div class="wl-sr" id="tkSearchRes"></div>'
      + '<label class="hm-lb" style="margin-top:12px">직접 입력 <span class="hm-hint">(TradingView 심볼 · 예: NASDAQ:AAPL)</span></label>'
      + '<div class="tk-manual"><input class="hm-in" id="tkSym" placeholder="NASDAQ:AAPL" autocomplete="off">'
      +   '<input class="hm-in" id="tkName" placeholder="표시 이름" autocomplete="off">'
      +   '<button type="button" class="tk-addbtn" id="tkAdd">＋</button></div>'
      + '<label class="hm-lb" style="margin-top:14px">현재 목록 <span class="hm-hint" id="tkCount"></span></label>'
      + '<div class="tk-list" id="tkList"></div>'
      + '<div class="hm-btns"><button type="button" class="hm-btn tk-reset">기본값 복원</button>'
      +   '<button type="button" class="hm-btn hm-cancel">취소</button>'
      +   '<button type="button" class="hm-btn hm-save">저장</button></div>'
      + '</div>';
    document.body.appendChild(ov);
    var listEl=ov.querySelector('#tkList'), cntEl=ov.querySelector('#tkCount');
    var sIn=ov.querySelector('#tkSearch'), sRes=ov.querySelector('#tkSearchRes');

    function paint(){
      cntEl.textContent=list.length+'개';
      if(!list.length){ listEl.innerHTML='<div class="tk-empty">종목이 없습니다 — 위에서 추가하세요.</div>'; return; }
      listEl.innerHTML=list.map(function(x,i){
        return '<div class="tk-row" data-i="'+i+'">'
          + '<span class="tk-ord">'+String(i+1).padStart(2,'0')+'</span>'
          + '<span class="tk-nm">'+esc(x.title||'')+'</span>'
          + '<span class="tk-sy">'+esc(x.proName||'')+'</span>'
          + '<span class="tk-acts"><button type="button" class="tk-mv" data-d="-1" title="위로">▲</button>'
          +   '<button type="button" class="tk-mv" data-d="1" title="아래로">▼</button>'
          +   '<button type="button" class="tk-rm" title="삭제">✕</button></span>'
          + '</div>';
      }).join('');
      listEl.querySelectorAll('.tk-row').forEach(function(row){
        var i=parseInt(row.getAttribute('data-i'),10);
        row.querySelector('.tk-rm').onclick=function(){ list.splice(i,1); paint(); };
        row.querySelectorAll('.tk-mv').forEach(function(b){
          b.onclick=function(){
            var d=parseInt(b.getAttribute('data-d'),10), j=i+d;
            if(j<0||j>=list.length) return;
            var t=list[i]; list[i]=list[j]; list[j]=t; paint();
          };
        });
      });
    }
    function add(sym,name){
      sym=(sym||'').trim(); name=(name||'').trim()||sym;
      if(!sym){ if(window.__nnToast) window.__nnToast('심볼을 입력해 주세요',{kind:'del'}); return; }
      if(list.some(function(x){ return String(x.proName).toUpperCase()===sym.toUpperCase(); })){
        if(window.__nnToast) window.__nnToast('이미 목록에 있습니다',{kind:'del'}); return;
      }
      list.push({proName:sym, title:name}); paint();
    }
    ov.querySelector('#tkAdd').onclick=function(){
      add(ov.querySelector('#tkSym').value, ov.querySelector('#tkName').value);
      ov.querySelector('#tkSym').value=''; ov.querySelector('#tkName').value='';
    };

    /* 통합 검색 → TradingView 심볼로 변환 */
    var tmr=null, cache=[];
    function toTV(o){
      if(o.market==='kr') return 'KRX:'+o.sym;
      if(o.market==='crypto') return 'BINANCE:'+o.sym+'USDT';
      return o.sym;   /* 미국은 심볼만 넣으면 자동 인식 */
    }
    function doSearch(){
      var q=(sIn.value||'').trim();
      if(!q){ sRes.innerHTML=''; return; }
      var w=W();
      if(!w){ sRes.innerHTML='<div class="wl-sr-empty">검색은 프록시 연결 후 사용할 수 있어요. 아래에서 직접 입력해 주세요.</div>'; return; }
      sRes.innerHTML='<div class="wl-sr-empty">검색 중...</div>';
      fetch(w+'/search?q='+encodeURIComponent(q)).then(function(r){ return r.ok?r.json():[]; })
        .then(function(arr){
          if((sIn.value||'').trim()!==q) return;
          cache=Array.isArray(arr)?arr:[];
          if(!cache.length){ sRes.innerHTML='<div class="wl-sr-empty">결과가 없습니다.</div>'; return; }
          sRes.innerHTML=cache.map(function(o,i){
            var mk=o.market==='us'?'US':o.market==='kr'?'KR':'CRYPTO';
            return '<button type="button" class="wl-sr-item" data-i="'+i+'">'
              +'<span class="wl-mkt wl-mkt-'+o.market+'">'+mk+'</span>'
              +'<span class="wl-sr-sym">'+esc(o.sym)+'</span>'
              +'<span class="wl-sr-name">'+esc(o.name)+'</span></button>';
          }).join('');
          sRes.querySelectorAll('.wl-sr-item').forEach(function(b){
            b.onclick=function(){
              var o=cache[parseInt(b.getAttribute('data-i'),10)]; if(!o) return;
              add(toTV(o), o.name||o.sym);
              sIn.value=''; sRes.innerHTML='';
            };
          });
        }).catch(function(){ sRes.innerHTML='<div class="wl-sr-empty">검색 실패</div>'; });
    }
    sIn.addEventListener('input',function(){ clearTimeout(tmr); tmr=setTimeout(doSearch,450); });

    function close(){ ov.classList.remove('show'); setTimeout(function(){ if(ov.parentNode) ov.remove(); },200); }
    ov.querySelector('.hm-cancel').onclick=close;
    ov.onclick=function(e){ if(e.target===ov) close(); };
    ov.querySelector('.tk-reset').onclick=function(){
      if(window.__tkReset) window.__tkReset(id);
      list=(window.__tkList?window.__tkList(id):[]).slice();
      paint();
      if(window.__nnToast) window.__nnToast('기본값으로 되돌렸습니다 (저장을 눌러 적용)');
    };
    ov.querySelector('.hm-save').onclick=function(){
      if(!list.length){ if(window.__nnToast) window.__nnToast('최소 1개 종목이 필요합니다',{kind:'del'}); return; }
      if(window.__tkSave) window.__tkSave(id, list);
      if(window.__tkRebuild) window.__tkRebuild(id);
      close();
      if(window.__nnToast) window.__nnToast('✓ 마퀴가 업데이트되었습니다');
    };
    paint();
    requestAnimationFrame(function(){ ov.classList.add('show'); sIn.focus(); });
  }
  window.__tkEdit=openEditor;

  function dismissHint(){
    try{ localStorage.setItem('nn_tk_hint','1'); }catch(e){}
    document.querySelectorAll('.tk-tip').forEach(function(t){
      t.classList.remove('on');
      setTimeout(function(){ if(t.parentNode) t.remove(); },260);
    });
    document.querySelectorAll('.tk-edit-btn.tk-pulse').forEach(function(b){ b.classList.remove('tk-pulse'); });
  }

  /* 각 마퀴에 편집 버튼 부착 */
  function attach(){
    Object.keys(META).forEach(function(id){
      var root=document.querySelector(META[id].sel);
      if(!root || root.__tkBtn) return;
      var wrap=root.parentNode; if(!wrap) return;
      if(getComputedStyle(root).position==='static') root.style.position='relative';
      var b=document.createElement('button');
      b.type='button'; b.className='tk-edit-btn'; b.title='이 마퀴의 종목을 직접 편집합니다';
      b.innerHTML='<span class="tk-eb-ic">✎</span><span class="tk-eb-lb">종목 편집</span>';
      b.onclick=function(e){ e.stopPropagation(); dismissHint(); openEditor(id); };
      root.appendChild(b);
      root.__tkBtn=true;

      /* 최초 1회 안내 — 기능 존재를 알림 */
      var seen=false;
      try{ seen=localStorage.getItem('nn_tk_hint')==='1'; }catch(e){}
      if(!seen && id==='home1'){
        b.classList.add('tk-pulse');
        var tip=document.createElement('div');
        tip.className='tk-tip';
        tip.innerHTML='<b>마퀴 종목을 직접 편집할 수 있어요</b><span>여기를 눌러 추가 · 삭제 · 순서 변경</span>'
          + '<button type="button" class="tk-tip-x" aria-label="닫기">✕</button>';
        root.appendChild(tip);
        requestAnimationFrame(function(){ tip.classList.add('on'); });
        tip.querySelector('.tk-tip-x').onclick=function(e){ e.stopPropagation(); dismissHint(); };
        setTimeout(dismissHint, 14000);
      }
    });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',function(){ setTimeout(attach,400); });
  else setTimeout(attach,400);
  setInterval(attach,3000);
})();

/* ══════════ 커맨드 팔레트 (Ctrl+K / Cmd+K — 빠른 이동·검색) ══════════ */
(function(){
  var ov=null, inp=null, listEl=null, items=[], activeIdx=0;
  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  /* ── 어디서든 부르는 바로가기 (검색창 · 홈의 빠른 실행 줄 · 단축키가 같이 쓴다) ── */
  window.__nnGo = {
    /* 오늘 날짜의 일기를 연다 (없으면 만든다) */
    dailyToday: function(){
      if(typeof switchPage==='function') switchPage('daily');
      setTimeout(function(){ try{ var d=window.__nnDaily; if(d && d.open) d.open(d.today()); }catch(e){} }, 200);
    },
    /* 용어 탭의 LOOK UP 으로 — 낱말을 주면 바로 찾고, 없으면 찾기 칸에 커서만 둔다 */
    lookup: function(q){
      if(typeof switchPage==='function') switchPage('lexicon');
      q=String(q||'').trim();
      setTimeout(function(){
        try{
          var el=document.getElementById('lkQ');
          if(q && window.__nnLookup && window.__nnLookup.search){ if(el) el.value=q; window.__nnLookup.search(q); }
          else if(el) el.focus();
        }catch(e){}
      }, 300);
    },
    /* 종목 하나를 종목 분석 화면(KNOWLEDGE › 종목)에서 연다 */
    holding: function(sym){
      if(window.__nnStocks && window.__nnStocks.open){ window.__nnStocks.open(sym); return; }
      if(typeof switchPage==='function') switchPage('portfolio');
      setTimeout(function(){
        try{
          var list=document.querySelectorAll('#holdSide .hold-item');
          for(var i=0;i<list.length;i++){ if(list[i].getAttribute('data-sym')===sym){ list[i].click(); break; } }
        }catch(e){}
      }, 260);
    }
  };

  var TABS=[
    {t:'홈', sub:'HOME', page:'home'},
    {t:'노트', sub:'NOTES · 책 · 용어 · 미디어 · 경제 · 일기 · 종목', page:'notes'},
    {t:'일기', sub:'DAILY · 투자 일기 · diary', page:'daily'},
    {t:'매크로', sub:'MACRO · 실시간 시장', page:'macro'},
    {t:'리서치', sub:'RESEARCH', page:'research'},
    {t:'자산', sub:'ASSETS', page:'assets'},
    {t:'북스', sub:'BOOKS', page:'books'},
    {t:'미디어', sub:'MEDIA', page:'media'},
    {t:'렉시콘', sub:'LEXICON · 용어 사전 · 단어', page:'lexicon'},
    {t:'이코노믹스', sub:'ECONOMICS', page:'economics'},
    {t:'종목 분석', sub:'NOTES · STOCKS · 종목 공부 노트 · 차트 · 재무 · 보유 종목', page:'stock'},
    {t:'논지', sub:'THESIS · 생각의 기록', page:'thesis'},
    {t:'투자 논거', sub:'FLOW · 종목마다 논거 · 점검할 때 된 논거 · CONVICTION', page:'conviction'},   /* 2026-12-01: 탭은 없어졌다 — nn-notes 가 FLOW 목록으로 보낸다 */
    {t:'내 종목', sub:'MY STOCKS · 보유 · 관심 · 공부 · 논거를 한 장으로', page:'mystock'},
    {t:'매매 기록', sub:'JOURNAL · 언제 얼마에, 왜 그렇게 했는가', page:'journal'},
    {t:'흐름', sub:'FLOW · 지식에서 자본까지', page:'flow'},
    {t:'어바웃', sub:'ABOUT', page:'about'}
  ];
  var NOTE_META={books:{lb:'BOOKS',c:'#e8c47e'},media:{lb:'MEDIA',c:'#7fbef5'},lexicon:{lb:'LEXICON',c:'#aeb1b4'},economics:{lb:'ECON',c:'#7fd58c'},
                 daily:{lb:'일기',c:'#c2a0e8'},   /* 일기(daily)는 2026-11 에 추가 — 그 전에는 검색에 안 걸렸다 */
                 stock:{lb:'종목 노트',c:'#ff8a7a'}};   /* 종목 공부 노트(2026-11-30) — 티커 · 회사 이름으로도 찾는다 */
  /* THESIS 는 KnowledgeNotes.data.thesis 에 있지만 여는 방법이 다르다(ThesisApp.open).
     그래서 NOTE_META 에 넣지 않고 따로 수집한다. */
  var THESIS_C='#e0709c', CONV_C='#4d8bff', JN_C='#3fc4b0';

  /* 실행 명령 */
  function goHome(fn,delay){
    return function(){
      if(typeof switchPage==='function') switchPage('home');
      setTimeout(fn, delay||220);
    };
  }
  function scrollTo(sel,off){
    return goHome(function(){
      var el=document.querySelector(sel); if(!el) return;
      window.scrollTo({top:Math.max(0, el.getBoundingClientRect().top+window.pageYOffset-(off||60)), behavior:'smooth'});
    });
  }
  var CMDS=[
    /* 매일 쓰는 것 — 검색창을 열면 맨 위에 나온다 */
    {t:'오늘 일기 쓰기', sub:'DAILY · 오늘 날짜의 글을 연다', run:function(){ window.__nnGo.dailyToday(); }},
    {t:'단어 찾기', sub:'LEXICON · 사전에서 뜻을 찾아 카드로 저장', run:function(){ window.__nnGo.lookup(''); }},
    {t:'한 줄 담기', sub:'오늘 일기 끝에 바로 붙이기 · N', run:function(){ if(window.__nnCapture) window.__nnCapture.open(); }},
    {t:'오늘 단어 복습', sub:'LEXICON · VOCAB QUIZ', run:function(){ if(typeof switchPage==='function') switchPage('lexicon'); setTimeout(function(){ var h=document.getElementById('lexQuizHost'); if(h) try{ h.scrollIntoView({behavior:'smooth',block:'center'}); }catch(e){ h.scrollIntoView(); } }, 300); }},
    /* 배경 */
    {t:'배경화면 메뉴 열기', sub:'BACKDROP', run:function(){ var b=document.getElementById('bgSwitchBtn'); if(b) b.click(); }},
    {t:'다음 배경화면으로', sub:'즉시 전환', run:function(){ if(window.__bgNext) window.__bgNext(); }},
    {t:'이전 배경화면으로', sub:'즉시 전환', run:function(){ if(window.__bgPrev) window.__bgPrev(); }},
    {t:'배경화면 추가', sub:'이미지 URL로 등록', run:function(){ if(window.__bgAdd) window.__bgAdd(); }},
    {t:'배경 자동 전환 — 3분', sub:'자동 전환 켜기', run:function(){ if(window.__bgSetAuto) window.__bgSetAuto('3'); }},
    {t:'배경 자동 전환 — 10분', sub:'자동 전환 켜기', run:function(){ if(window.__bgSetAuto) window.__bgSetAuto('10'); }},
    {t:'배경 자동 전환 끄기', sub:'고정', run:function(){ if(window.__bgSetAuto) window.__bgSetAuto('off'); }},
    /* 기록 작성 */
    {t:'새 책 기록 쓰기', sub:'BOOKS', run:function(){ if(typeof switchPage==='function') switchPage('books'); setTimeout(function(){ try{ KnowledgeNotes.create('books'); }catch(e){} },240); }},
    {t:'새 용어 기록 쓰기', sub:'LEXICON', run:function(){ if(typeof switchPage==='function') switchPage('lexicon'); setTimeout(function(){ try{ KnowledgeNotes.create('lexicon'); }catch(e){} },240); }},
    {t:'새 미디어 기록 쓰기', sub:'MEDIA', run:function(){ if(typeof switchPage==='function') switchPage('media'); setTimeout(function(){ try{ KnowledgeNotes.create('media','grp_media_main'); }catch(e){} },240); }},
    {t:'새 경제 기록 쓰기', sub:'ECONOMICS', run:function(){ if(typeof switchPage==='function') switchPage('economics'); setTimeout(function(){ try{ KnowledgeNotes.create('economics','grp_econ_main'); }catch(e){} },240); }},
    {t:'새 글 쓰기', sub:'THESIS · 생각·메모 기록', run:function(){ if(typeof switchPage==='function') switchPage('thesis'); setTimeout(function(){ try{ ThesisApp.create(); }catch(e){} },260); }},
    {t:'생각의 기록 열기', sub:'THESIS', run:function(){ if(typeof switchPage==='function') switchPage('thesis'); }},
    /* 마퀴 */
    {t:'마퀴 종목 편집 — 히어로 1번 줄', sub:'글로벌 지표', run:function(){ if(window.__tkEdit) window.__tkEdit('home1'); }},
    {t:'마퀴 종목 편집 — 히어로 2번 줄', sub:'보유·관심 종목', run:function(){ if(window.__tkEdit) window.__tkEdit('home2'); }},
    {t:'마퀴 종목 편집 — 매크로 상단', sub:'시총 상위', run:function(){ if(window.__tkEdit) window.__tkEdit('macro'); }},
    /* 관심종목·매크로 */
    {t:'관심종목 추가', sub:'매크로 탭', run:function(){ if(typeof switchPage==='function') switchPage('macro'); setTimeout(function(){ var b=document.getElementById('wlAddBtn'); if(b) b.click(); },320); }},
    {t:'매크로 데이터 새로고침', sub:'실시간 지표 갱신', run:function(){ if(typeof switchPage==='function') switchPage('macro'); setTimeout(function(){ try{ if(typeof renderIndicesWorker==='function') renderIndicesWorker(); if(typeof renderRatesWorker==='function') renderRatesWorker(); if(typeof renderNews==='function') renderNews(); }catch(e){} },300); if(window.__nnToast) window.__nnToast('매크로 데이터를 갱신합니다'); }},
    /* 데일리 데스크 */
    {t:'D-DAY 일정 추가', sub:'데일리 데스크', run:goHome(function(){ var b=document.getElementById('ddAddBtn'); if(b) b.click(); })},
    {t:'오늘의 달력 열기', sub:'히어로 시계', run:goHome(function(){ var d=document.getElementById('clkDate'); if(d) d.click(); })},
    {t:'퀵 글랜스 편집', sub:'바로 가기 링크 추가·삭제·순서변경 (8개 지표 보드는 고정)', run:goHome(function(){ var b=document.getElementById('ddMacroEdit'); if(b) b.click(); })},
    {t:'패널 투명도 조절', sub:'모든 패널의 배경 투명도', run:function(){ if(window.__panelOpacityOpen) window.__panelOpacityOpen(); }},
    {t:'배경 계속 보이게', sub:'스크롤해도 배경 유지', run:function(){ try{ localStorage.setItem('nn_bg_mode_v1','fixed'); }catch(e){} document.documentElement.classList.remove('nn-bgmode-hero','nn-bgscroll-dark'); if(window.__bgScrollUpdate) window.__bgScrollUpdate(); }},
    {t:'배경 첫 화면만', sub:'스크롤하면 단색 바탕', run:function(){ try{ localStorage.setItem('nn_bg_mode_v1','hero'); }catch(e){} document.documentElement.classList.add('nn-bgmode-hero'); if(window.__bgScrollUpdate) window.__bgScrollUpdate(); }},
    {t:'모아서 공유', sub:'탭 전체 · 사이트 전체 링크', run:function(){ if(window.__nnShareBulk) window.__nnShareBulk(); }},
    {t:'탭 관리', sub:'새 탭 만들기 · 기본 탭 숨기기', run:function(){ if(window.__nnTabManager) window.__nnTabManager(); }},
    /* 섹션 이동 */
    {t:'데일리 데스크로 이동', sub:'브리핑 · D-DAY · 최근 기록', run:scrollTo('.daily-desk',70)},
    {t:'홀딩스 허브로 이동', sub:'보유 기업', run:scrollTo('.hub-section',56)},
    {t:'레퍼런스 데스크로 이동', sub:'참고 사이트', run:scrollTo('.ref-lane-section',56)},
    {t:'슈퍼 인베스터로 이동', sub:'투자 거장', run:scrollTo('.masters-section',56)},
    {t:'맨 위로', sub:'히어로', run:function(){ window.scrollTo({top:0,behavior:'smooth'}); }},
    /* 편집 모드 */
    {t:'홀딩스 허브 편집', sub:'기업 카드 추가·수정', run:goHome(function(){ if(window.hubToggleEdit) window.hubToggleEdit(); })},
    {t:'레퍼런스 데스크 편집', sub:'링크 추가·수정', run:goHome(function(){ if(window.rdToggleEdit) window.rdToggleEdit(); })},
    {t:'레퍼런스 데스크 보기 전환', sub:'쇼케이스 ↔ 전체 목록', run:goHome(function(){ if(window.rdToggleView) window.rdToggleView(); })},
    /* 데이터 */
    {t:'설정 열기', sub:'SETTINGS · 연결 키 · 화면 · 백업 · 단축키', run:function(){ if(window.__nnSettingsOpen) window.__nnSettingsOpen(); }},
    {t:'백업 · 되돌리기', sub:'SETTINGS · 날짜별 자동 백업에서 이 날로 되돌리기', run:function(){ if(window.__nnSettingsOpen) window.__nnSettingsOpen('data'); }},
    {t:'지운 글 · 잘못 고친 글 되살리기', sub:'백업에서 글 하나만 예전으로 · 다른 글은 그대로', run:function(){ if(window.__nnRecords) window.__nnRecords.open(); }},
    {t:'매매 날짜 살펴보기', sub:'하루 이르게 들어갔을 수 있는 날짜를 골라 고치기', run:function(){ if(window.__nnRecords) window.__nnRecords.openDates(); }},
    {t:'연결 키 설정', sub:'SETTINGS · Worker · FMP · Finnhub · ECOS · 국어사전 · 공공데이터', run:function(){ if(window.__nnSettingsOpen) window.__nnSettingsOpen('keys'); }},
    {t:'날아다니는 지폐 끄기 · 켜기', sub:'SETTINGS · 화면', run:function(){ if(window.__nnSettingsOpen) window.__nnSettingsOpen('look'); }},
    {t:'보호 PIN 정하기 · 바꾸기', sub:'백업 파일 내려받기 · 불러오기 때 묻는 번호 (안 정해도 됩니다)', run:function(){ if(window.dbChangePin) window.dbChangePin(); }},
    {t:'데이터 백업 내려받기', sub:'전체 내보내기', run:function(){ if(window.dbLock) window.dbLock('export'); }},
    {t:'데이터 백업 가져오기', sub:'백업 파일 불러오기', run:function(){ if(window.dbLock) window.dbLock('import'); }},
    {t:'부동산 계산기 열기', sub:'대출 · DSR · 취득세 · 양도세', run:function(){ if(typeof switchPage==='function') switchPage('assets'); setTimeout(function(){ var b=document.querySelector('.as-navbtn[data-sec="realty"]'); if(b) b.click(); },300); }},
    {t:'아파트 실거래가 조회', sub:'국토교통부 공공데이터', run:function(){ if(typeof switchPage==='function') switchPage('assets'); setTimeout(function(){ var b=document.querySelector('.as-navbtn[data-sec="apt"]'); if(b) b.click(); },300); }},
    {t:'배당 정보 불러오기', sub:'ASSETS · 배당 캘린더', run:function(){ if(typeof switchPage==='function') switchPage('assets'); setTimeout(function(){ var b=document.querySelector('.as-navbtn[data-sec="dividends"]'); if(b) b.click(); setTimeout(function(){ if(window.AssetsApp&&AssetsApp.divRefresh) AssetsApp.divRefresh(); },260); },300); }},
    {t:'청약 일정 보기', sub:'한국부동산원 청약홈', run:function(){ if(typeof switchPage==='function') switchPage('assets'); setTimeout(function(){ var b=document.querySelector('.as-navbtn[data-sec="subscribe"]'); if(b) b.click(); },300); }},
    {t:'관심종목 등락률순 정렬', sub:'MARKETS · 관심종목', run:function(){ if(typeof switchPage==='function') switchPage('macro'); if(window.__wlViewSet) window.__wlViewSet('sort','chgdesc'); }},
    {t:'관심종목 목표가 알림 켜기', sub:'브라우저 알림 권한 요청', run:function(){ if(window.__wlNotifyAsk) window.__wlNotifyAsk(); }},
    {t:'키보드 단축키 안내', sub:'? 키로도 열립니다', run:function(){ if(window.__ksOpen) window.__ksOpen(); }},
    {t:'자산 이용 안내 보기', sub:'ASSETS · 구조와 사용법', run:function(){ if(typeof switchPage==='function') switchPage('assets'); setTimeout(function(){ var b=document.querySelector('.as-navbtn[data-sec="guide"]'); if(b) b.click(); },300); }},
    {t:'보유 종목 시세 갱신', sub:'ASSETS · 실시간 평가', run:function(){ if(typeof switchPage==='function') switchPage('assets'); setTimeout(function(){ var b=document.querySelector('.as-navbtn[data-sec="stocks"]'); if(b) b.click(); setTimeout(function(){ if(window.AssetsApp&&AssetsApp.liveRefresh) AssetsApp.liveRefresh(); },260); },300); }},
    {t:'대출 원리금 계산', sub:'부동산 계산기', run:function(){ if(typeof switchPage==='function') switchPage('assets'); setTimeout(function(){ var b=document.querySelector('.as-navbtn[data-sec="realty"]'); if(b) b.click(); setTimeout(function(){ var t=document.querySelector('.rc-tab[data-t="loan"]'); if(t) t.click(); },220); },300); }},
    {t:'DSR 한도 계산', sub:'부동산 계산기', run:function(){ if(typeof switchPage==='function') switchPage('assets'); setTimeout(function(){ var b=document.querySelector('.as-navbtn[data-sec="realty"]'); if(b) b.click(); setTimeout(function(){ var t=document.querySelector('.rc-tab[data-t="dsr"]'); if(t) t.click(); },220); },300); }},
    {t:'저장 공간 확인', sub:'사용량 · 동기화 상태', run:function(){ if(typeof switchPage==='function') switchPage('macro'); setTimeout(function(){ if(window.__nnRenderStorage) window.__nnRenderStorage(); var b=document.querySelector('.nn-storage-bar'); if(b) b.scrollIntoView({behavior:'smooth',block:'center'}); },320); }}
  ];

  function collect(){
    var out=[];
    CMDS.forEach(function(x){
      out.push({kind:'cmd', lb:'실행', c:'#ff9e80', t:x.t, sub:x.sub,
        key:('실행 '+x.t+' '+x.sub).toLowerCase(), run:x.run});
    });
    TABS.forEach(function(x){
      out.push({kind:'tab', lb:'TAB', c:'#e0c389', t:x.t, sub:x.sub,
        key:(x.t+' '+x.sub).toLowerCase(),
        run:function(){ if(typeof switchPage==='function') switchPage(x.page); }});
    });
    try{
      var kn=window.KnowledgeNotes;
      if(kn && kn.data){
        Object.keys(NOTE_META).forEach(function(tp){
          (kn.data[tp]||[]).forEach(function(n){
            if(!n||!n.id) return;
            var title=(n.title||'').trim()||'제목 없음';
            var body='';
            try{
              var tmp=document.createElement('div'); tmp.innerHTML=String(n.content||'');
              body=(tmp.textContent||'').replace(/\s+/g,' ').trim();
            }catch(e){}
            if(tp==='stock' && !(n.title||'').trim()) title=String(n.tk||'')+' 공부 노트';
            out.push({kind:'note', lb:NOTE_META[tp].lb, c:NOTE_META[tp].c, t:title,
              sub:(tp==='daily'&&n.day)?('일기 · '+n.day):(tp==='stock'?('종목 노트 · '+String(n.tk||'')+(n.day?' · '+n.day:'')):'노트 열기'), mt:n.mtime||0,
              body:body, ntype:tp, nid:n.id,
              key:(title+' '+body+(tp==='daily'?' 일기 '+(n.day||''):'')+(tp==='stock'?' 종목 노트 '+String(n.tk||'')+' '+String(n.nm||''):'')).toLowerCase(),
              run:function(){
                /* 종목 노트는 그 종목을 고른 채로 연다 — 차트 · 재무가 같은 종목으로 바뀐다 */
                if(tp==='stock' && window.__nnStocks && window.__nnStocks.openNote){ window.__nnStocks.openNote(n.id); return; }
                /* 일기는 날짜로 연다 — 달력·갤러리와 같은 길을 타야 화면이 맞게 바뀐다 */
                if(tp==='daily' && n.day && window.__nnDaily && window.__nnDaily.open){
                  if(typeof switchPage==='function') switchPage('daily');
                  setTimeout(function(){ try{ window.__nnDaily.open(n.day); }catch(e){} }, 200);
                  return;
                }
                if(typeof switchPage==='function') switchPage(tp);
                setTimeout(function(){
                  try{
                    var k2=window.KnowledgeNotes;
                    var nn=(k2.data[tp]||[]).find(function(x){ return x.id===n.id; });
                    if(nn) nn.mtime=Date.now();
                    k2.activeIds[tp]=n.id; k2.save(); k2.renderSidebar(tp); k2.renderEditor(tp);
                  }catch(e){}
                },120);
              }});
          });
        });
      }
    }catch(e){}
    /* ── THESIS 글 — 여는 방법이 달라 따로 수집한다 ── */
    try{
      var kt=window.KnowledgeNotes;
      if(kt && kt.data && Array.isArray(kt.data.thesis)){
        kt.data.thesis.forEach(function(n){
          if(!n||!n.id) return;
          var title=(n.title||'').trim()||'제목 없음';
          var body='';
          try{
            var tmp=document.createElement('div'); tmp.innerHTML=String(n.content||'');
            body=(tmp.textContent||'').replace(/\s+/g,' ').trim();
          }catch(e){}
          out.push({kind:'thesis', lb:'THESIS', c:THESIS_C, t:title, sub:'생각의 기록 열기',
            mt:n.mtime||n.ctime||0, body:body,
            key:(title+' '+body).toLowerCase(),
            run:function(){
              if(typeof switchPage==='function') switchPage('thesis');
              setTimeout(function(){ try{ if(window.ThesisApp) window.ThesisApp.open(n.id); }catch(e){} },260);
            }});
        });
      }
    }catch(e){}

    /* ── 사용자가 만든 탭과 그 안의 기록 ── */
    try{
      var cts=window.__nnCustomTabs ? window.__nnCustomTabs() : [];
      var kc=window.KnowledgeNotes;
      cts.forEach(function(ct){
        if(!ct||!ct.id) return;
        var cc=ct.color||'#c9a96e';
        var cn=(ct.name||'내 탭');
        out.push({kind:'tab', lb:'TAB', c:cc, t:cn, sub:'내가 만든 탭',
          key:(cn+' '+ct.id).toLowerCase(),
          run:function(){ if(typeof switchPage==='function') switchPage(ct.id); }});
        var arr=(kc&&kc.data&&kc.data[ct.id])?kc.data[ct.id]:[];
        arr.forEach(function(n){
          if(!n||!n.id) return;
          var title=(n.title||'').trim()||'제목 없음';
          var body='';
          try{
            var tmp2=document.createElement('div'); tmp2.innerHTML=String(n.content||'');
            body=(tmp2.textContent||'').replace(/\s+/g,' ').trim();
          }catch(e){}
          out.push({kind:'note', lb:cn.toUpperCase().slice(0,9), c:cc, t:title, sub:'노트 열기',
            mt:n.mtime||0, body:body,
            key:(title+' '+body).toLowerCase(),
            run:function(){
              if(typeof switchPage==='function') switchPage(ct.id);
              setTimeout(function(){
                try{
                  var k3=window.KnowledgeNotes;
                  k3.activeIds[ct.id]=n.id; k3.save();
                  k3.renderSidebar(ct.id); k3.renderEditor(ct.id);
                }catch(e){}
              },260);
            }});
        });
      });
    }catch(e){}

    /* ── 투자 논거 ──
       제목만이 아니라 "왜 믿는가 · 무엇이 위험한가 · 무엇이 사실이면 깨지는가"까지
       색인한다. 몇 해 뒤 다시 찾게 되는 건 대개 그 문장들이다. */
    try{
      var C=window.__nnConv;
      if(C){
        C.all().forEach(function(x){
          if(!x||!x.id) return;
          var st=C.statusOf(x.status);
          var title=(x.title||'').trim()||'제목 없는 논거';
          var body=[x.summary||'']
            .concat(x.believe||[], x.risks||[], x.breaks||[])
            .filter(Boolean).join(' ');
          var subBits=[];
          if(st&&st.lb) subBits.push(st.lb);
          if(x.asset) subBits.push(x.asset);
          if(x.nextReview) subBits.push('검토 '+x.nextReview);
          out.push({kind:'conv', lb:'논거', c:CONV_C, t:title,
            sub:subBits.join(' · ')||'투자 논거',
            mt:Date.parse(x.updatedAt||x.createdAt||'')||0, body:body,
            key:(title+' '+(x.asset||'')+' '+body).toLowerCase(),
            run:function(){ try{ if(window.__nnConvOpen) window.__nnConvOpen(x.id); }catch(e){} }});   /* → 그 종목 페이지의 논거 카드 (2026-12-01) */
        });
      }
    }catch(e){}

    /* ── 투자 일지 ──
       "그때 이렇게 생각했다"와 복기 내용까지 넣는다.
       가격은 증권사에도 남지만 이 문장은 여기에만 있다. */
    try{
      var J=window.__nnJournal;
      if(J){
        J.all().forEach(function(x){
          if(!x||!x.id) return;
          var a=J.actionOf(x.action);
          var head=(x.asset?x.asset+' ':'')+((a&&a.lb)||'기록');
          var body=[].concat(x.why||[], x.risks||[], [x.outcome||'', x.lesson||''])
            .filter(Boolean).join(' ');
          var subBits2=[x.date||''];
          if(x.why&&x.why[0]) subBits2.push(x.why[0]);
          out.push({kind:'jn', lb:'매매', c:JN_C, t:head,
            sub:subBits2.filter(Boolean).join(' · ')||'매매 기록',
            mt:Date.parse(x.createdAt||'')||Date.parse((x.date||'')+'T00:00:00')||0, body:body,
            key:(head+' '+(x.date||'')+' '+body).toLowerCase(),
            run:function(){
              if(typeof switchPage==='function') switchPage('journal');
              setTimeout(function(){ try{ if(window.__nnJnOpen) window.__nnJnOpen(x.id); }catch(e){} },260);
            }});
        });
      }
    }catch(e){}

    /* 종목 한 장 — 종목 명부(nn-ticker.js)의 모든 종목. 티커 · 이름 일부를 쳐도 나온다 (개선제안 S-6) */
    try{
      var TKR=window.__nnTicker;
      if(TKR && TKR.list){
        TKR.list().forEach(function(en){
          if(!en || !en.tk || (en.src && en.src.mega && Object.keys(en.src).length===1)) return;
          var al=Object.keys(en.names||{}).map(function(k){ return en.names[k]; }).join(' ');
          out.push({kind:'tk', lb:'한 장', c:'#e8c47e', t:en.tk+(en.name?' · '+en.name:''), sub:'종목 한 장 — 보유 · 논거 · 매매 기록 · 일기를 한 번에',
            key:(en.tk+' '+al).toLowerCase(), run:function(){ TKR.open(en.tk); }});
        });
      }
    }catch(e){}
    /* 보유 종목 — 티커나 이름을 치면 종목 분석 화면으로 바로 */
    try{
      (typeof HOLDINGS!=='undefined' && Array.isArray(HOLDINGS) ? HOLDINGS : []).forEach(function(h){
        if(!h || !h.sym) return;
        out.push({kind:'hold', lb:'종목', c:'#ff8a7a', t:String(h.tk||'')+(h.nm?' · '+h.nm:''), sub:'종목 분석 열기 — 공부 노트 · 차트 · 재무',
          key:(String(h.tk||'')+' '+String(h.nm||'')+' '+String(h.sym||'')).toLowerCase(),
          run:function(){ window.__nnGo.holding(h.sym); }});
      });
    }catch(e){}
    try{
      var wl=JSON.parse(localStorage.getItem('nn_watchlist_v1')||'[]');
      wl.forEach(function(it){
        if(!it || !it.sym) return;
        out.push({kind:'watch', lb:'WATCH', c:'#ff9e80', t:it.sym, sub:'관심종목 — 매크로 탭',
          key:String(it.sym).toLowerCase(),
          run:function(){ if(typeof switchPage==='function') switchPage('macro'); }});
      });
    }catch(e){}
    try{
      var rd=JSON.parse(localStorage.getItem('nn_refdesk_v1')||'[]');
      (rd||[]).forEach(function(l){
        (l.chips||[]).forEach(function(c){
          out.push({kind:'link', lb:'DESK', c:'#8ab4ff', t:c.name||'', sub:(l.label||'')+' — 새 탭으로 열기',
            key:((c.name||'')+' '+(c.desc||'')+' '+(l.label||'')).toLowerCase(),
            run:function(){ window.open(c.url,'_blank','noopener'); }});
        });
      });
    }catch(e){}
    try{
      var hub=JSON.parse(localStorage.getItem('nn_hub_v1')||'[]');
      (hub||[]).forEach(function(c){
        if(!c||!c.name) return;
        out.push({kind:'hub', lb:'HUB', c:'#7fd58c', t:c.name, sub:'보유 기업 — 공식 홈페이지',
          key:(c.name+' '+(c.tag||'')).toLowerCase(),
          run:function(){ if(c.url) window.open(c.url,'_blank','noopener'); }});
      });
    }catch(e){}
    return out;
  }

  function ensure(){
    if(ov) return;
    ov=document.createElement('div');
    ov.id='cmdkOv';
    var isMacOS=false;
    try{ isMacOS=/Mac|iPhone|iPad|iPod/i.test(navigator.platform||navigator.userAgent||''); }catch(e){}
    ov.innerHTML='<div class="cmdk">'
      + '<div class="cmdk-in-wrap">'
      + '<svg class="cmdk-ic-svg" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M11 11 L14.5 14.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
      + '<input id="cmdkIn" placeholder="무엇을 찾으시나요?" autocomplete="off" spellcheck="false"></div>'
      + '<div class="cmdk-guide">내가 쓴 글을 <b>제목과 본문</b>으로 찾고, 탭 이동·설정 같은 <b>기능</b>도 바로 실행할 수 있어요.</div>'
      + '<div class="cmdk-list" id="cmdkList"></div>'
      + '<div class="cmdk-foot"><span>↑↓ 이동</span><span>Enter 실행</span><span>Esc 닫기</span>'
      + '<span class="cmdk-tip">어디서든 <b>'+(isMacOS?'⌘ K':'Ctrl + K')+'</b></span></div>'
      + '</div>';
    document.body.appendChild(ov);
    inp=ov.querySelector('#cmdkIn');
    listEl=ov.querySelector('#cmdkList');
    ov.addEventListener('mousedown',function(e){ if(e.target===ov) close(); });
    inp.addEventListener('input',refresh);
    inp.addEventListener('keydown',function(e){
      if(e.key==='ArrowDown'){ e.preventDefault(); move(1); }
      else if(e.key==='ArrowUp'){ e.preventDefault(); move(-1); }
      else if(e.key==='Enter'){ e.preventDefault(); exec(activeIdx); }
      else if(e.key==='Escape'){ e.preventDefault(); close(); }
    });
  }
  function refresh(){
    var q=(inp.value||'').trim().toLowerCase();
    var src=collect();
    if(!q){
      /* 아무것도 안 쳤을 때: 최근에 연 기록 5개 + 매일 쓰는 실행 4개.
         (예전에는 배경화면 명령 7개가 먼저 나왔다 — 그것들은 '배경'이라고 치면 나온다) */
      var notes=[];
      try{
        if(window.__nnRecent && window.__nnRecent.list){
          notes=window.__nnRecent.list(5).map(function(r){
            return {kind:'recent', lb:r.lb, c:r.c, t:r.title, sub:r.sub||'이어서 열기', run:r.open};
          });
        }
      }catch(e){ notes=[]; }
      if(!notes.length){
        notes=src.filter(function(x){ return x.mt; })
          .sort(function(a,b){ return (b.mt||0)-(a.mt||0); }).slice(0,5);
      }
      var QUICK=['오늘 일기 쓰기','한 줄 담기','단어 찾기','오늘 단어 복습'];
      var cmds=[];
      QUICK.forEach(function(nm){
        for(var qi=0;qi<src.length;qi++){ if(src[qi].kind==='cmd' && src[qi].t===nm){ cmds.push(src[qi]); break; } }
      });
      if(notes.length) notes[0].head='최근 기록';
      if(cmds.length) cmds[0].head='바로 실행';
      items=notes.concat(cmds);
    }else{
      items=src.filter(function(x){ return x.key.indexOf(q)>=0; }).slice(0,14);
      /* 맨 아래에 '사전에서 찾기' — 결과가 없으면 이 한 줄만 남으므로 Enter 로 바로 뜻을 찾는다 */
      var rawQ=(inp.value||'').trim();
      /* 티커나 종목 이름을 그대로 치면 '종목 한 장'을 맨 위에 (개선제안 S-6) */
      try{
        var TK2=window.__nnTicker, tk0=(TK2 && TK2.resolve) ? TK2.resolve(rawQ) : '';
        if(tk0){
          var en0=TK2.get(tk0)||{};
          items=items.filter(function(x){ return !(x.kind==='tk' && x.t.split(' · ')[0]===tk0); });
          items.unshift({kind:'tk', lb:'한 장', c:'#e8c47e', t:tk0+(en0.name?' · '+en0.name:''), sub:'종목 한 장 — 보유 · 논거 · 매매 기록 · 일기를 한 번에',
            key:'', run:function(){ TK2.open(tk0); }});
        }
      }catch(e){}
      if(rawQ && rawQ.length<=40){
        items.push({kind:'lookup', lb:'사전', c:'#aeb1b4', t:'“'+rawQ+'” 뜻 찾기', sub:'LEXICON · LOOK UP',
          key:'', run:function(){ window.__nnGo.lookup(rawQ); }});
      }
      /* 본문에서 매칭된 항목은 해당 문장을 미리보기로 */
      items.forEach(function(x){
        if(!x.body) return;
        if(x.t.toLowerCase().indexOf(q)>=0) return;   /* 제목 매칭이면 그대로 */
        var pos=x.body.toLowerCase().indexOf(q);
        if(pos<0) return;
        var st=Math.max(0,pos-24), en=st+62;
        x.sub=(st>0?'…':'')+x.body.slice(st, en).trim()+(en<x.body.length?'…':'');
      });
    }
    activeIdx=0;
    paint();
  }
  function paint(){
    if(!items.length){
      listEl.innerHTML='<div class="cmdk-empty">결과가 없습니다</div>';
      return;
    }
    listEl.innerHTML=items.map(function(x,i){
      return (x.head ? '<div class="cmdk-sec" style="padding:9px 14px 5px;font-size:10.5px;font-weight:700;letter-spacing:.14em;color:rgba(240,237,230,.42)">'+esc(x.head)+'</div>' : '')
        + '<div class="cmdk-item'+(i===activeIdx?' on':'')+'" data-i="'+i+'">'
        + '<span class="cmdk-badge" style="color:'+x.c+';border-color:'+x.c+'55;background:'+x.c+'12">'+x.lb+'</span>'
        + '<span class="cmdk-t">'+esc(x.t)+'</span>'
        + '<span class="cmdk-sub">'+esc(x.sub)+'</span>'
        + '</div>';
    }).join('');
    listEl.querySelectorAll('.cmdk-item').forEach(function(el){
      var i=parseInt(el.getAttribute('data-i'),10);
      el.onmouseenter=function(){ activeIdx=i; mark(); };
      el.onclick=function(){ exec(i); };
    });
    mark();
  }
  function mark(){
    listEl.querySelectorAll('.cmdk-item').forEach(function(el,i){
      el.classList.toggle('on', i===activeIdx);
    });
    var on=listEl.querySelector('.cmdk-item.on');
    if(on) on.scrollIntoView({block:'nearest'});
  }
  function move(d){
    if(!items.length) return;
    activeIdx=(activeIdx+d+items.length)%items.length;
    mark();
  }
  function exec(i){
    var x=items[i]; if(!x) return;
    close();
    /* 현재 클릭 이벤트가 끝난 뒤 실행 — 문서 클릭 리스너에 의해 메뉴가 즉시 닫히는 것 방지 */
    setTimeout(function(){ try{ x.run(); }catch(e){} }, 70);
  }
  function open(){
    ensure();
    ov.classList.add('show');
    inp.value=''; refresh();
    setTimeout(function(){ inp.focus(); },40);
  }
  function close(){ if(ov) ov.classList.remove('show'); }
  window.__nnCmdk=open;

  document.addEventListener('keydown',function(e){
    if((e.ctrlKey||e.metaKey) && (e.key==='k'||e.key==='K')){
      e.preventDefault();
      if(ov && ov.classList.contains('show')) close(); else open();
    }
  });
  function bindBtn(){
    var b=document.getElementById('cmdkBtn');
    if(b) b.onclick=function(){ open(); };
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',bindBtn); else bindBtn();
})();

/* ══════════ 오프라인 지원 (Service Worker) · 연결 상태 표시 ══════════ */
(function(){
  /* ── 연결 상태 배지 ── */
  var badge=null;
  function ensureBadge(){
    if(badge) return badge;
    badge=document.createElement('div');
    badge.className='net-badge';
    document.body.appendChild(badge);
    return badge;
  }
  function showOffline(){
    var b=ensureBadge();
    b.innerHTML='<i class="nb-dot"></i><span>오프라인 — 저장된 기록은 그대로 열람·작성할 수 있어요</span>';
    b.className='net-badge off show';
  }
  function showOnline(){
    if(!badge) return;
    badge.innerHTML='<i class="nb-dot"></i><span>연결이 복구되었습니다</span>';
    badge.className='net-badge on show';
    setTimeout(function(){ if(badge) badge.classList.remove('show'); }, 2600);
  }
  window.addEventListener('offline', showOffline);
  window.addEventListener('online', showOnline);
  if(navigator.onLine===false) setTimeout(showOffline, 600);

  /* ── 서비스 워커 등록 (https 환경에서만) ── */
  if(!('serviceWorker' in navigator)) return;
  if(location.protocol!=='https:' && location.hostname!=='localhost') return;

  window.addEventListener('load', function(){
    navigator.serviceWorker.register('sw.js').then(function(reg){
      /* 새 버전 감지 → 안내 */
      reg.addEventListener('updatefound', function(){
        var nw=reg.installing;
        if(!nw) return;
        nw.addEventListener('statechange', function(){
          if(nw.state==='installed' && navigator.serviceWorker.controller){
            if(window.__nnToast){
              window.__nnToast('✨ 새 버전이 준비되었습니다 — 새로고침하면 적용됩니다',{
                undo:function(){ nw.postMessage('SKIP_WAITING'); location.reload(); }
              });
            }
          }
        });
      });
    }).catch(function(){});
  });
})();

/* ══════════════════════════════════════════════════════
   관심종목 상세 드로어
   ══════════════════════════════════════════════════════ */
(function(){
  var MEMO_KEY='nn_wl_memo_v1';
  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function memoLoad(){ try{ var s=localStorage.getItem(MEMO_KEY); if(s){ var o=JSON.parse(s); if(o&&typeof o==='object') return o; } }catch(e){} return {}; }
  function memoSave(o){ try{ localStorage.setItem(MEMO_KEY, JSON.stringify(o)); }catch(e){} }

  function bigChart(arr, up){
    if(!Array.isArray(arr)||arr.length<3) return '<div class="wd-nochart">차트 데이터가 없습니다</div>';
    var w=560,h=170,pad=8;
    var lo=Math.min.apply(null,arr), hi=Math.max.apply(null,arr), span=(hi-lo)||1;
    var pts=arr.map(function(v,i){
      var x=pad+(i/(arr.length-1))*(w-pad*2);
      var y=pad+(1-(v-lo)/span)*(h-pad*2);
      return x.toFixed(1)+','+y.toFixed(1);
    });
    var col=up?'#4ade80':'#ff5b5b';
    var id='wdg'+Math.random().toString(36).slice(2,7);
    var last=pts[pts.length-1].split(',');
    return '<svg class="wd-chart" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none">'
      + '<defs><linearGradient id="'+id+'" x1="0" y1="0" x2="0" y2="1">'
      +  '<stop offset="0%" stop-color="'+col+'" stop-opacity=".3"/>'
      +  '<stop offset="100%" stop-color="'+col+'" stop-opacity="0"/></linearGradient></defs>'
      + '<polygon points="'+pad+','+(h-pad)+' '+pts.join(' ')+' '+(w-pad)+','+(h-pad)+'" fill="url(#'+id+')"/>'
      + '<polyline points="'+pts.join(' ')+'" fill="none" stroke="'+col+'" stroke-width="1.8" '
      +   'stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>'
      + '<circle cx="'+last[0]+'" cy="'+last[1]+'" r="3.2" fill="'+col+'"/>'
      + '</svg>';
  }

  function links(market, sym, name){
    var out=[];
    if(market==='us'){
      out.push(['TradingView','https://www.tradingview.com/symbols/'+encodeURIComponent(sym)+'/']);
      out.push(['Yahoo Finance','https://finance.yahoo.com/quote/'+encodeURIComponent(sym)]);
      out.push(['SEC 공시','https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&company='+encodeURIComponent(sym)+'&type=10-K&dateb=&owner=include&count=40']);
      out.push(['Finviz','https://finviz.com/quote.ashx?t='+encodeURIComponent(sym)]);
    }else if(market==='kr'){
      out.push(['네이버 금융','https://finance.naver.com/item/main.naver?code='+encodeURIComponent(sym)]);
      out.push(['TradingView','https://www.tradingview.com/symbols/KRX-'+encodeURIComponent(sym)+'/']);
      out.push(['전자공시 DART','https://dart.fss.or.kr/dsab007/main.do?textCrpNm='+encodeURIComponent(name||sym)]);
      out.push(['한경 컨센서스','https://consensus.hankyung.com/']);
    }else{
      out.push(['TradingView','https://www.tradingview.com/symbols/'+encodeURIComponent(sym)+'USD/']);
      out.push(['CoinGecko','https://www.coingecko.com/en/search?query='+encodeURIComponent(sym)]);
      out.push(['CoinMarketCap','https://coinmarketcap.com/currencies/']);
      out.push(['Upbit','https://upbit.com/exchange?code=CRIX.UPBIT.KRW-'+encodeURIComponent(sym)]);
    }
    return out.map(function(x){
      return '<a class="wd-link" href="'+x[1]+'" target="_blank" rel="noopener">'+x[0]+' ↗</a>';
    }).join('');
  }

  function fmt(n,cur){
    if(n==null||isNaN(n)) return '—';
    if(cur==='KRW') return Math.round(n).toLocaleString('ko-KR')+'원';
    return '$'+Number(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  }
  function fmtCap(n,cur){
    if(n==null||isNaN(n)||n<=0) return '—';
    if(cur==='KRW'){ return n>=1e12 ? (n/1e12).toFixed(2)+'조원' : Math.round(n/1e8).toLocaleString('ko-KR')+'억원'; }
    return n>=1e12 ? '$'+(n/1e12).toFixed(2)+'T' : n>=1e9 ? '$'+(n/1e9).toFixed(1)+'B' : '$'+(n/1e6).toFixed(0)+'M';
  }

  window.__wlDrawer=function(idx){
    var data=window.__wlData||[], res=window.__wlRes||{};
    var it=data[idx]; if(!it) return;
    var o=(res[it.market]||{})[it.sym]||null;
    var cur=(o&&o.cur)?o.cur:(it.market==='kr'?'KRW':'USD');
    var name=(o&&o.name)?o.name:it.sym;
    var up = o && o.chg!=null ? o.chg>=0 : true;
    var mk = it.market==='us'?'US':it.market==='kr'?'KR':'CRYPTO';
    var key=it.market+':'+it.sym;
    var memos=memoLoad();

    /* 코인의 hi52 · lo52 는 24시간 값 — Worker v21 이 주는 1년 값(hi1y · lo1y)이 있으면 카드처럼 52주로 (2026-12-22) */
    var p52=null, y1=!!(o && it.market==='crypto' && o.hi1y>0 && o.lo1y!=null);
    var rLo=o?(y1?o.lo1y:o.lo52):null, rHi=o?(y1?o.hi1y:o.hi52):null;
    if(o && o.price!=null && rLo!=null && rHi!=null && rHi>rLo)
      p52=Math.max(0,Math.min(100,(o.price-rLo)/(rHi-rLo)*100));

    var prev=document.getElementById('wlDrawer'); if(prev) prev.remove();
    var ov=document.createElement('div');
    ov.id='wlDrawer'; ov.className='wd-ov';
    ov.innerHTML='<div class="wd-panel">'
      + '<button type="button" class="wd-close" aria-label="닫기">✕</button>'
      + '<div class="wd-head">'
      +   '<span class="wl-mkt wl-mkt-'+it.market+'">'+mk+'</span>'
      +   '<span class="wd-sym">'+esc(String(it.sym).toUpperCase())+'</span>'
      + '</div>'
      + '<div class="wd-name">'+esc(name)+'</div>'
      + '<div class="wd-price">'+fmt(o?o.price:null,cur)
      +   (o&&o.chg!=null?'<span class="wd-chg '+(up?'wd-up':'wd-down')+'">'+(o.chg>=0?'+':'')+o.chg.toFixed(2)+'%</span>':'')
      + '</div>'
      + ((o&&o.spark)?'<div class="wd-chart-wrap">'+bigChart(o.spark,up)+'<div class="wd-chart-lb">최근 30거래일</div></div>'
                     :'<div class="wd-nochart">차트 데이터가 없습니다</div>')
      + (p52!=null?'<div class="wd-52"><div class="wd-52-head"><span>'+(it.market==='crypto'&&!y1?'24시간':'52주')+' 위치</span><b>'+p52.toFixed(0)+'%</b></div>'
        + '<div class="wd-52-bar"><i style="width:'+p52.toFixed(1)+'%"></i><span class="wd-52-dot" style="left:'+p52.toFixed(1)+'%"></span></div>'
        + '<div class="wd-52-lb"><span>저 '+fmt(rLo,cur)+'</span><span>고 '+fmt(rHi,cur)+'</span></div></div>':'')
      + '<div class="wd-stats">'
      +   '<div class="wd-st"><span>시가총액</span><b>'+fmtCap(o?o.mcap:null,cur)+'</b></div>'
      +   '<div class="wd-st"><span>통화</span><b>'+cur+'</b></div>'
      + '</div>'
      + (function(){
          var al=(window.__wlAlertGet?window.__wlAlertGet(key):{})||{};
          var p=(o&&o.price!=null&&!isNaN(o.price))?o.price:null;
          function dist(t){ if(t==null||p==null||p<=0) return ''; var d=(t-p)/p*100;
            return '<span class="wd-tg-d'+(d>=0?' up':' dn')+'">'+(d>=0?'+':'')+d.toFixed(1)+'%</span>'; }
          var step=(cur==='KRW')?'1':'0.01';
          return '<div class="wd-sec"><div class="wd-sec-t">\ubaa9\ud45c\uac00 \uc54c\ub9bc <span class="wd-auto">\uc790\ub3d9 \uc800\uc7a5</span></div>'
            +'<div class="wd-tg">'
            +'<div class="wd-tg-f"><label>\uc0c1\ub2e8 \ubaa9\ud45c\uac00 \u25b2</label>'
            +'<input type="number" step="'+step+'" id="wdTgHi" placeholder="\ub3c4\ub2ec \uc2dc \uc54c\ub9bc" value="'+(al.hi!=null?al.hi:'')+'">'
            +dist(al.hi!=null?al.hi:null)+'</div>'
            +'<div class="wd-tg-f"><label>\ud558\ub2e8 \ubaa9\ud45c\uac00 \u25bc</label>'
            +'<input type="number" step="'+step+'" id="wdTgLo" placeholder="\uc774\ud0c8 \uc2dc \uc54c\ub9bc" value="'+(al.lo!=null?al.lo:'')+'">'
            +dist(al.lo!=null?al.lo:null)+'</div>'
            +'</div>'
            +'<div class="wd-tg-n">\ud604\uc7ac\uac00\uac00 \uc0c1\ub2e8\uc744 \ub118\uac70\ub098 \ud558\ub2e8\uc744 \ub0b4\ub824\uac00\uba74 \uad00\uc2ec\uc885\ubaa9 \uc0c1\ub2e8\uc5d0 \ubc30\ub108\uac00 \ub73d\ub2c8\ub2e4. \ubc94\uc704 \uc548\uc73c\ub85c \ub3cc\uc544\uc624\uba74 \ub2e4\uc2dc \uac10\uc2dc\ud569\ub2c8\ub2e4.</div></div>'; })()
      + (window.__nnMine ? '<div class="wd-sec"><button type="button" class="wd-sheet" id="wdSheet">종목 한 장 열기<span>내 손익 · 산 이유 · 사고판 날 · 공부한 것</span></button></div>' : '')
      + '<div class="wd-sec"><div class="wd-sec-t">빠른 이동</div><div class="wd-links">'+links(it.market,it.sym,name)+'</div></div>'
      + '<div class="wd-sec"><div class="wd-sec-t">투자 메모 <span class="wd-auto">자동 저장</span></div>'
      +   '<textarea class="wd-memo" id="wdMemo" placeholder="매수 근거, 목표가, 체크포인트를 기록해두세요.">'+esc(memos[key]||'')+'</textarea></div>'
      + '</div>';
    document.body.appendChild(ov);

    function close(){ ov.classList.remove('show'); setTimeout(function(){ if(ov.parentNode) ov.remove(); },260); }
    ov.querySelector('.wd-close').onclick=close;
    (function(){ var b=ov.querySelector('#wdSheet'); if(b) b.onclick=function(){ close(); window.__nnMine.open(String(it.sym)); }; })();   /* 2026-12-27 · §0-CA */
    ov.addEventListener('click', function(e){ if(e.target===ov) close(); });
    document.addEventListener('keydown', function esc2(e){
      if(e.key==='Escape'){ close(); document.removeEventListener('keydown',esc2); }
    });
    /* 목표가 저장 */
    (function(){
      var hi=ov.querySelector('#wdTgHi'), lo=ov.querySelector('#wdTgLo'), tt=null;
      if(!hi||!lo) return;
      function commit(){
        if(!window.__wlAlertSet) return;
        window.__wlAlertSet(key, hi.value, lo.value);
        if(window.__wlRender) try{ window.__wlRender(); }catch(e){}
      }
      [hi,lo].forEach(function(el){
        el.addEventListener('input', function(){ clearTimeout(tt); tt=setTimeout(commit, 600); });
        el.addEventListener('change', function(){ clearTimeout(tt); commit(); });
      });
    })();

    var ta=ov.querySelector('#wdMemo'), t=null;
    ta.addEventListener('input', function(){
      clearTimeout(t);
      t=setTimeout(function(){
        var m=memoLoad(); 
        if(ta.value.trim()) m[key]=ta.value; else delete m[key];
        memoSave(m);
      }, 500);
    });
    requestAnimationFrame(function(){ ov.classList.add('show'); });
  };
})();

/* ══════════════════════════════════════════════════════
   부동산 계산기 — 대출 · DSR · 취득세 · 양도세 · 전월세
   ══════════════════════════════════════════════════════ */
(function(){
  var cur='loan';
  function won(n){
    if(n==null||isNaN(n)) return '—';
    n=Math.round(n);
    return n.toLocaleString('ko-KR')+'원';
  }
  function eok(n){
    if(n==null||isNaN(n)) return '—';
    var a=Math.abs(n);
    if(a>=1e8) return (n/1e8).toFixed(2).replace(/\.?0+$/,'')+'억원';
    if(a>=1e4) return Math.round(n/1e4).toLocaleString('ko-KR')+'만원';
    return Math.round(n).toLocaleString('ko-KR')+'원';
  }
  function num(id){
    var el=document.getElementById(id); if(!el) return 0;
    var v=parseFloat(String(el.value||'').replace(/,/g,''));
    return isNaN(v)?0:v;
  }
  function chk(id){ var el=document.getElementById(id); return !!(el&&el.checked); }
  function sel(id){ var el=document.getElementById(id); return el?el.value:''; }
  function row(lb,val,cls){ return '<div class="rc-r'+(cls?' '+cls:'')+'"><span>'+lb+'</span><b>'+val+'</b></div>'; }

  /* ── 1. 대출 원리금 ── */
  function formLoan(){
    return '<div class="rc-grid">'
      + '<div class="rc-form">'
      +   fld('rcLoanAmt','대출 금액','원','300000000')
      +   fld('rcLoanRate','연 이자율','%','4.2')
      +   fld('rcLoanYear','상환 기간','년','30')
      +   fld('rcLoanGrace','거치 기간','년','0')
      +   '<label class="rc-lb">상환 방식</label>'
      +   '<div class="rc-seg" id="rcLoanType">'
      +     '<button class="rc-segb on" data-v="eq">원리금 균등</button>'
      +     '<button class="rc-segb" data-v="pr">원금 균등</button>'
      +   '</div>'
      + '</div>'
      + '<div class="rc-out" id="rcLoanOut"></div>'
      + '</div>';
  }
  var loanType='eq';
  function calcLoan(){
    var P=num('rcLoanAmt'), r=num('rcLoanRate')/100/12, y=num('rcLoanYear'), g=num('rcLoanGrace');
    var n=Math.round(y*12), gn=Math.round(g*12);
    var out=document.getElementById('rcLoanOut'); if(!out) return;
    if(P<=0||n<=0){ out.innerHTML='<div class="rc-empty">금액과 기간을 입력하세요.</div>'; return; }
    var payN=n-gn; if(payN<=0) payN=n;
    var html='', totalInt=0, first=0, last=0;
    if(loanType==='eq'){
      var m = r>0 ? P*r*Math.pow(1+r,payN)/(Math.pow(1+r,payN)-1) : P/payN;
      first=m; last=m;
      totalInt = m*payN - P + (gn>0 ? P*r*gn : 0);
      html += row('월 상환액', won(m), 'rc-hi');
      if(gn>0) html += row('거치 기간 중 월 이자', won(P*r));
    } else {
      var pr=P/payN;
      first=pr+P*r;
      last=pr+pr*r;
      var sumInt=0;
      for(var i=0;i<payN;i++) sumInt += (P-pr*i)*r;
      totalInt = sumInt + (gn>0 ? P*r*gn : 0);
      html += row('첫 회 상환액', won(first), 'rc-hi');
      html += row('마지막 회 상환액', won(last));
      if(gn>0) html += row('거치 기간 중 월 이자', won(P*r));
    }
    html += row('총 이자', won(totalInt));
    html += row('총 상환액', won(P+totalInt));
    html += row('이자 비율', ((totalInt/P)*100).toFixed(1)+'%');
    out.innerHTML = html + '<div class="rc-note">※ 원금과 이자만 반영한 단순 계산입니다. 중도상환수수료·인지세·보증료 등은 제외됩니다.</div>';
  }

  /* ── 2. DSR ── */
  function formDsr(){
    return '<div class="rc-grid">'
      + '<div class="rc-form">'
      +   fld('rcDsrIncome','연 소득','원','60000000')
      +   fld('rcDsrExist','기존 대출 연간 원리금','원','0')
      +   fld('rcDsrAmt','신규 대출 금액','원','300000000')
      +   fld('rcDsrRate','신규 대출 금리','%','4.2')
      +   fld('rcDsrYear','신규 대출 기간','년','30')
      +   fld('rcDsrLimit','DSR 규제 한도','%','40')
      + '</div>'
      + '<div class="rc-out" id="rcDsrOut"></div>'
      + '</div>';
  }
  function annuity(P,rate,years){
    var r=rate/100/12, n=Math.round(years*12);
    if(n<=0) return 0;
    var m = r>0 ? P*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1) : P/n;
    return m*12;
  }
  function calcDsr(){
    var inc=num('rcDsrIncome'), ex=num('rcDsrExist');
    var amt=num('rcDsrAmt'), rate=num('rcDsrRate'), yr=num('rcDsrYear'), lim=num('rcDsrLimit')||40;
    var out=document.getElementById('rcDsrOut'); if(!out) return;
    if(inc<=0){ out.innerHTML='<div class="rc-empty">연 소득을 입력하세요.</div>'; return; }
    var newAnn=annuity(amt,rate,yr);
    var total=ex+newAnn;
    var dsr=total/inc*100;
    var room=inc*(lim/100)-ex;
    var maxLoan=0;
    if(room>0 && yr>0){
      var r=rate/100/12, n=Math.round(yr*12);
      var mMax=room/12;
      maxLoan = r>0 ? mMax*(Math.pow(1+r,n)-1)/(r*Math.pow(1+r,n)) : mMax*n;
    }
    var cls = dsr<=lim ? 'rc-ok' : 'rc-bad';
    out.innerHTML = row('신규 대출 연간 원리금', won(newAnn))
      + row('총 연간 원리금 (기존 포함)', won(total))
      + '<div class="rc-r rc-hi '+cls+'"><span>DSR</span><b>'+dsr.toFixed(1)+'%</b></div>'
      + '<div class="rc-bar"><i style="width:'+Math.min(100,dsr).toFixed(1)+'%" class="'+cls+'"></i>'
      +   '<span class="rc-bar-lim" style="left:'+Math.min(100,lim)+'%"></span></div>'
      + row(dsr<=lim?'✅ 규제 한도 이내':'⚠ 규제 한도 초과', dsr<=lim?'여유 '+(lim-dsr).toFixed(1)+'%p':'초과 '+(dsr-lim).toFixed(1)+'%p')
      + row('DSR '+lim+'% 기준 최대 대출 가능액', eok(maxLoan), 'rc-hi')
      + '<div class="rc-note">※ 스트레스 DSR·DTI·LTV 등 개별 규제와 은행 내부 기준에 따라 실제 한도는 달라집니다.</div>';
  }

  /* ── 3. 취득세 ── */
  function formAcq(){
    return '<div class="rc-grid">'
      + '<div class="rc-form">'
      +   fld('rcAcqPrice','취득 가액','원','700000000')
      +   '<label class="rc-lb">보유 주택 수 (취득 후)</label>'
      +   '<select class="rc-in" id="rcAcqCount"><option value="1">1주택</option><option value="2">2주택</option><option value="3">3주택</option><option value="4">4주택 이상 · 법인</option></select>'
      +   '<label class="rc-lb">지역</label>'
      +   '<select class="rc-in" id="rcAcqArea"><option value="n">비조정대상지역</option><option value="y">조정대상지역</option></select>'
      +   '<label class="rc-chkline"><input type="checkbox" id="rcAcq85"> 전용면적 85㎡ 초과 <span class="rc-hint">(농어촌특별세 대상)</span></label>'
      + '</div>'
      + '<div class="rc-out" id="rcAcqOut"></div>'
      + '</div>';
  }
  function calcAcq(){
    var p=num('rcAcqPrice'), cnt=parseInt(sel('rcAcqCount'),10)||1, adj=sel('rcAcqArea')==='y', over85=chk('rcAcq85');
    var out=document.getElementById('rcAcqOut'); if(!out) return;
    if(p<=0){ out.innerHTML='<div class="rc-empty">취득 가액을 입력하세요.</div>'; return; }
    var base, label;
    if(cnt===1){
      if(p<=600000000){ base=1; label='6억 이하 · 1%'; }
      else if(p<=900000000){
        var e=p/100000000;
        base = (e*2/3 - 3);
        base = Math.round(base*100)/100;
        label='6~9억 누진 · '+base.toFixed(2)+'%';
      }
      else { base=3; label='9억 초과 · 3%'; }
    } else if(cnt===2){ base = adj?8:(p<=600000000?1:(p<=900000000?2:3)); label = adj?'2주택 조정 · 8%':'2주택 비조정 · 일반세율'; }
    else if(cnt===3){ base = adj?12:8; label = adj?'3주택 조정 · 12%':'3주택 비조정 · 8%'; }
    else { base=12; label='4주택 이상·법인 · 12%'; }

    var acq=p*base/100;
    var eduRate = base<=1 ? 0.1 : (base>=8 ? 0.4 : base*0.1);
    if(cnt===1 && base>1 && base<3) eduRate=base*0.1;
    else if(cnt===1 && base===3) eduRate=0.3;
    var edu=p*eduRate/100;
    var farm = over85 ? p*(base>=8?1.0:0.2)/100 : 0;
    var total=acq+edu+farm;
    out.innerHTML = row('적용 세율', label, 'rc-hi')
      + row('취득세', won(acq))
      + row('지방교육세', won(edu))
      + row('농어촌특별세', over85?won(farm):'해당 없음')
      + '<div class="rc-r rc-total"><span>총 납부액</span><b>'+won(total)+'</b></div>'
      + row('취득가 대비', (total/p*100).toFixed(2)+'%')
      + '<div class="rc-note">※ 생애최초·신혼부부 감면, 일시적 2주택, 상속·증여 등 특례는 반영되지 않은 개략 계산입니다. 실제 세액은 관할 지자체 기준을 확인하세요.</div>';
  }

  /* ── 4. 양도소득세 ── */
  function formCgt(){
    return '<div class="rc-grid">'
      + '<div class="rc-form">'
      +   fld('rcCgtSell','양도 가액','원','1200000000')
      +   fld('rcCgtBuy','취득 가액','원','700000000')
      +   fld('rcCgtCost','필요 경비','원','20000000')
      +   fld('rcCgtHold','보유 기간','년','5')
      +   fld('rcCgtLive','거주 기간','년','5')
      +   '<label class="rc-chkline"><input type="checkbox" id="rcCgt1h" checked> 1세대 1주택 (12억까지 비과세)</label>'
      + '</div>'
      + '<div class="rc-out" id="rcCgtOut"></div>'
      + '</div>';
  }
  function calcCgt(){
    var sellP=num('rcCgtSell'), buyP=num('rcCgtBuy'), cost=num('rcCgtCost');
    var hold=num('rcCgtHold'), live=num('rcCgtLive'), one=chk('rcCgt1h');
    var out=document.getElementById('rcCgtOut'); if(!out) return;
    if(sellP<=0||buyP<=0){ out.innerHTML='<div class="rc-empty">양도가액과 취득가액을 입력하세요.</div>'; return; }
    var gain=sellP-buyP-cost;
    if(gain<=0){
      out.innerHTML=row('양도 차익', won(gain))+'<div class="rc-r rc-total"><span>예상 세액</span><b>0원</b></div>'
        + '<div class="rc-note">양도 차손이 발생해 납부할 세액이 없습니다.</div>';
      return;
    }
    var taxableGain=gain, exemptNote='';
    if(one && sellP>1200000000){
      taxableGain = gain*(sellP-1200000000)/sellP;
      exemptNote='12억 초과분만 과세';
    } else if(one){
      out.innerHTML=row('양도 차익', won(gain))
        + row('과세 대상', '없음 (12억 이하 비과세)')
        + '<div class="rc-r rc-total"><span>예상 세액</span><b>0원</b></div>'
        + '<div class="rc-note">※ 2년 이상 보유(조정지역은 2년 거주) 요건 충족 가정입니다.</div>';
      return;
    }
    /* 장기보유특별공제 */
    var ltd=0, ltdLabel='';
    if(one){
      var h=Math.min(10,Math.floor(hold)), l=Math.min(10,Math.floor(live));
      if(h>=3){ ltd=(h*4+Math.min(l,10)*4)/100; ltdLabel='1주택 특례 '+(ltd*100).toFixed(0)+'%'; }
    } else {
      var y=Math.min(15,Math.floor(hold));
      if(y>=3){ ltd=y*2/100; ltdLabel='일반 '+(ltd*100).toFixed(0)+'%'; }
    }
    if(ltd>0.8) ltd=0.8;
    var afterLtd=taxableGain*(1-ltd);
    var base=Math.max(0, afterLtd-2500000);
    var brackets=[[14000000,.06,0],[50000000,.15,1260000],[88000000,.24,5760000],
                  [150000000,.35,15440000],[300000000,.38,19940000],[500000000,.40,25940000],
                  [1000000000,.42,35940000],[Infinity,.45,65940000]];
    var rate=0, ded=0;
    for(var i=0;i<brackets.length;i++){ if(base<=brackets[i][0]){ rate=brackets[i][1]; ded=brackets[i][2]; break; } }
    var tax=Math.max(0, base*rate-ded);
    if(hold<1) tax=Math.max(tax, base*0.70);
    else if(hold<2) tax=Math.max(tax, base*0.60);
    var local=tax*0.1;
    out.innerHTML = row('양도 차익', won(gain))
      + (exemptNote?row('과세 대상 차익', won(taxableGain)+' ('+exemptNote+')'):'')
      + row('장기보유특별공제', ltd>0?('-'+won(taxableGain*ltd)+' ('+ltdLabel+')'):'해당 없음')
      + row('기본공제', '-'+won(Math.min(2500000, afterLtd)))
      + row('과세 표준', won(base), 'rc-hi')
      + row('적용 세율', (rate*100).toFixed(0)+'%'+(hold<2?' (단기 중과 적용)':''))
      + row('양도소득세', won(tax))
      + row('지방소득세 (10%)', won(local))
      + '<div class="rc-r rc-total"><span>총 납부 예상액</span><b>'+won(tax+local)+'</b></div>'
      + '<div class="rc-note">※ 다주택 중과, 조정대상지역 규정, 감면·이월과세 등은 반영되지 않은 간이 계산입니다. 실제 신고 전 세무 전문가 확인을 권합니다.</div>';
  }

  /* ── 5. 전월세 전환 ── */
  function formRent(){
    return '<div class="rc-grid">'
      + '<div class="rc-form">'
      +   fld('rcRentJeon','전세 보증금','원','500000000')
      +   fld('rcRentDep','월세 보증금','원','100000000')
      +   fld('rcRentRate','전환율','%','5.5')
      +   fld('rcRentMonthly','월세 (역산용)','원','0')
      + '</div>'
      + '<div class="rc-out" id="rcRentOut"></div>'
      + '</div>';
  }
  function calcRent(){
    var j=num('rcRentJeon'), d=num('rcRentDep'), r=num('rcRentRate'), m=num('rcRentMonthly');
    var out=document.getElementById('rcRentOut'); if(!out) return;
    if(j<=0||r<=0){ out.innerHTML='<div class="rc-empty">전세 보증금과 전환율을 입력하세요.</div>'; return; }
    var diff=j-d;
    var monthly=diff*(r/100)/12;
    var html=row('전환 대상 금액', eok(diff))
      + '<div class="rc-r rc-hi"><span>예상 월세</span><b>'+won(monthly)+'</b></div>'
      + row('연 환산', won(monthly*12));
    if(m>0){
      var needDep = j - (m*12/(r/100));
      html += '<div class="rc-div"></div>'
        + row('월세 '+eok(m)+' 기준 필요 보증금', eok(Math.max(0,needDep)), 'rc-hi');
    }
    out.innerHTML = html + '<div class="rc-note">※ 법정 전월세전환율은 기준금리+2%와 10% 중 낮은 값을 상한으로 합니다(주택임대차보호법). 실제 계약은 협의에 따릅니다.</div>';
  }

  function fld(id,lb,unit,def){
    return '<label class="rc-lb">'+lb+' <span class="rc-unit">'+unit+'</span></label>'
      + '<input class="rc-in" id="'+id+'" type="text" inputmode="numeric" value="'+def+'">';
  }

  var MAP={
    loan:{form:formLoan, calc:calcLoan},
    dsr :{form:formDsr,  calc:calcDsr},
    acq :{form:formAcq,  calc:calcAcq},
    cgt :{form:formCgt,  calc:calcCgt},
    rent:{form:formRent, calc:calcRent}
  };

  function mount(){
    var body=document.getElementById('rcBody'); if(!body) return;
    body.innerHTML=MAP[cur].form();
    /* 숫자 입력 천단위 표시 */
    body.querySelectorAll('.rc-in').forEach(function(el){
      if(el.tagName==='SELECT'){ el.addEventListener('change', MAP[cur].calc); return; }
      if(el.type==='text'){
        var fmt=function(){
          var v=String(el.value||'').replace(/[^0-9.]/g,'');
          if(v==='') { el.value=''; return; }
          var parts=v.split('.');
          el.value=Number(parts[0]).toLocaleString('ko-KR')+(parts.length>1?'.'+parts[1]:'');
        };
        el.addEventListener('input', function(){ fmt(); MAP[cur].calc(); });
        fmt();
      }
    });
    body.querySelectorAll('input[type=checkbox]').forEach(function(c){ c.addEventListener('change', MAP[cur].calc); });
    var segs=body.querySelectorAll('.rc-segb');
    segs.forEach(function(b){
      b.addEventListener('click', function(){
        segs.forEach(function(x){ x.classList.remove('on'); });
        b.classList.add('on'); loanType=b.getAttribute('data-v'); MAP[cur].calc();
      });
    });
    MAP[cur].calc();
  }

  window.__rcInit=function(){
    var tabs=document.getElementById('rcTabs'); if(!tabs) return;
    if(tabs.__bound){ mount(); return; }
    tabs.__bound=true;
    tabs.querySelectorAll('.rc-tab').forEach(function(b){
      b.addEventListener('click', function(){
        tabs.querySelectorAll('.rc-tab').forEach(function(x){ x.classList.remove('on'); });
        b.classList.add('on'); cur=b.getAttribute('data-t'); mount();
      });
    });
    mount();
  };
})();


/* ══════════════════════════════════════════════════════
   아파트 실거래가 — 국토교통부 공공데이터 (data.go.kr)
   ══════════════════════════════════════════════════════ */
(function(){
  var K_KEY='nn_apt_key', K_FAV='nn_apt_fav_v1', K_PREF='nn_apt_pref_v1';
  var API='https://apis.data.go.kr/1613000/RTMSDataSvcAptTradeDev/getRTMSDataSvcAptTradeDev';

  /* 전국 시군구 법정동코드 (5자리) */
  var REG=[
    ['서울특별시','11110 종로구|11140 중구|11170 용산구|11200 성동구|11215 광진구|11230 동대문구|11260 중랑구|11290 성북구|11305 강북구|11320 도봉구|11350 노원구|11380 은평구|11410 서대문구|11440 마포구|11470 양천구|11500 강서구|11530 구로구|11545 금천구|11560 영등포구|11590 동작구|11620 관악구|11650 서초구|11680 강남구|11710 송파구|11740 강동구'],
    ['부산광역시','26110 중구|26140 서구|26170 동구|26200 영도구|26230 부산진구|26260 동래구|26290 남구|26320 북구|26350 해운대구|26380 사하구|26410 금정구|26440 강서구|26470 연제구|26500 수영구|26530 사상구|26710 기장군'],
    ['대구광역시','27110 중구|27140 동구|27170 서구|27200 남구|27230 북구|27260 수성구|27290 달서구|27710 달성군|27720 군위군'],
    ['인천광역시','28110 중구|28140 동구|28177 미추홀구|28185 연수구|28200 남동구|28237 부평구|28245 계양구|28260 서구|28710 강화군|28720 옹진군'],
    ['광주광역시','29110 동구|29140 서구|29155 남구|29170 북구|29200 광산구'],
    ['대전광역시','30110 동구|30140 중구|30170 서구|30200 유성구|30230 대덕구'],
    ['울산광역시','31110 중구|31140 남구|31170 동구|31200 북구|31710 울주군'],
    ['세종특별자치시','36110 세종특별자치시'],
    ['경기도','41111 수원시 장안구|41113 수원시 권선구|41115 수원시 팔달구|41117 수원시 영통구|41131 성남시 수정구|41133 성남시 중원구|41135 성남시 분당구|41150 의정부시|41171 안양시 만안구|41173 안양시 동안구|41190 부천시|41210 광명시|41220 평택시|41250 동두천시|41271 안산시 상록구|41273 안산시 단원구|41281 고양시 덕양구|41285 고양시 일산동구|41287 고양시 일산서구|41290 과천시|41310 구리시|41360 남양주시|41370 오산시|41390 시흥시|41410 군포시|41430 의왕시|41450 하남시|41461 용인시 처인구|41463 용인시 기흥구|41465 용인시 수지구|41480 파주시|41500 이천시|41550 안성시|41570 김포시|41590 화성시|41610 광주시|41630 양주시|41650 포천시|41670 여주시|41800 연천군|41820 가평군|41830 양평군'],
    ['강원특별자치도','51110 춘천시|51130 원주시|51150 강릉시|51170 동해시|51190 태백시|51210 속초시|51230 삼척시|51720 홍천군|51730 횡성군|51750 영월군|51760 평창군|51770 정선군|51780 철원군|51790 화천군|51800 양구군|51810 인제군|51820 고성군|51830 양양군'],
    ['충청북도','43111 청주시 상당구|43112 청주시 서원구|43113 청주시 흥덕구|43114 청주시 청원구|43130 충주시|43150 제천시|43720 보은군|43730 옥천군|43740 영동군|43745 증평군|43750 진천군|43760 괴산군|43770 음성군|43800 단양군'],
    ['충청남도','44131 천안시 동남구|44133 천안시 서북구|44150 공주시|44180 보령시|44200 아산시|44210 서산시|44230 논산시|44250 계룡시|44270 당진시|44710 금산군|44760 부여군|44770 서천군|44790 청양군|44800 홍성군|44810 예산군|44825 태안군'],
    ['전북특별자치도','52111 전주시 완산구|52113 전주시 덕진구|52130 군산시|52140 익산시|52180 정읍시|52190 남원시|52210 김제시|52710 완주군|52720 진안군|52730 무주군|52740 장수군|52750 임실군|52770 순창군|52790 고창군|52800 부안군'],
    ['전라남도','46110 목포시|46130 여수시|46150 순천시|46170 나주시|46230 광양시|46710 담양군|46720 곡성군|46730 구례군|46770 고흥군|46780 보성군|46790 화순군|46800 장흥군|46810 강진군|46820 해남군|46830 영암군|46840 무안군|46860 함평군|46870 영광군|46880 장성군|46890 완도군|46900 진도군|46910 신안군'],
    ['경상북도','47111 포항시 남구|47113 포항시 북구|47130 경주시|47150 김천시|47170 안동시|47190 구미시|47210 영주시|47230 영천시|47250 상주시|47280 문경시|47290 경산시|47730 의성군|47750 청송군|47760 영양군|47770 영덕군|47820 청도군|47830 고령군|47840 성주군|47850 칠곡군|47900 예천군|47920 봉화군|47930 울진군|47940 울릉군'],
    ['경상남도','48121 창원시 의창구|48123 창원시 성산구|48125 창원시 마산합포구|48127 창원시 마산회원구|48129 창원시 진해구|48170 진주시|48220 통영시|48240 사천시|48250 김해시|48270 밀양시|48310 거제시|48330 양산시|48720 의령군|48730 함안군|48740 창녕군|48820 고성군|48840 남해군|48850 하동군|48860 산청군|48870 함양군|48880 거창군|48890 합천군'],
    ['제주특별자치도','50110 제주시|50130 서귀포시']
  ];
  var SGG=REG.map(function(r){ return r[1].split('|').map(function(x){ var i=x.indexOf(' '); return {c:x.slice(0,i), n:x.slice(i+1)}; }); });

  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function lsGet(k,d){ try{ var v=localStorage.getItem(k); return v==null?d:v; }catch(e){ return d; } }
  function lsSet(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
  function worker(){ try{ return (localStorage.getItem('nn_worker_url')||'').trim().replace(/\/+$/,''); }catch(e){ return ''; } }
  function apiKey(){ return (lsGet(K_KEY,'')||'').trim(); }
  /* data.go.kr 키는 Encoding(이미 %인코딩)/Decoding 두 형태로 배포됨 — 이중 인코딩 방지 */
  function encKey(k){ k=String(k||'').trim(); return /%[0-9A-Fa-f]{2}/.test(k) ? k : encodeURIComponent(k); }

  /* ── 상태 ── */
  var ST={ si:0, lawd:'11680', months:3, q:'', sort:'date', rows:[], busy:false, prog:'', err:'', via:'', done:false };
  try{ var pf=JSON.parse(lsGet(K_PREF,'{}')); if(pf&&typeof pf==='object'){ if(typeof pf.si==='number') ST.si=pf.si; if(pf.lawd) ST.lawd=pf.lawd; if(pf.months) ST.months=pf.months; } }catch(e){}
  function savePref(){ lsSet(K_PREF, JSON.stringify({si:ST.si, lawd:ST.lawd, months:ST.months})); }
  function favLoad(){ try{ var a=JSON.parse(lsGet(K_FAV,'[]')); return Array.isArray(a)?a:[]; }catch(e){ return []; } }
  function favSave(a){ lsSet(K_FAV, JSON.stringify(a)); }
  function favHas(lawd,apt){ return favLoad().some(function(f){ return f.lawd===lawd && f.apt===apt; }); }

  /* ── 숫자 포맷 ── */
  function eok(man){
    man=Math.round(man||0); if(!man) return '—';
    var neg=man<0; man=Math.abs(man);
    var e=Math.floor(man/10000), m=man%10000;
    var t = e>0 ? (e+'억'+(m? ' '+m.toLocaleString('ko-KR'):'')) : m.toLocaleString('ko-KR')+'만';
    return (neg?'-':'')+t;
  }
  function py(area){ return area/3.3058; }
  function n1(v){ return (Math.round(v*10)/10).toLocaleString('ko-KR',{maximumFractionDigits:1}); }
  function ymList(cnt){
    var out=[], d=new Date();
    for(var i=0;i<cnt;i++){ var y=d.getFullYear(), m=d.getMonth()+1; out.push(''+y+(m<10?'0':'')+m); d.setMonth(d.getMonth()-1); }
    return out;
  }

  /* ── 응답 파싱 (JSON/XML 모두 지원, 신·구 필드명 모두 흡수) ── */
  var ERRMSG={'30':'등록되지 않은 서비스키입니다. 발급 직후라면 최대 1시간 뒤 활성화됩니다.','31':'서비스키 활용기간이 만료되었습니다.','22':'일시적으로 요청 한도를 초과했습니다. 잠시 후 다시 시도하세요.','20':'서비스 접근이 거부되었습니다. 활용신청 승인 여부를 확인하세요.','10':'요청 파라미터가 잘못되었습니다.','12':'해당 오픈API 서비스가 없거나 폐기되었습니다.','01':'애플리케이션 오류입니다. 잠시 후 다시 시도하세요.'};
  function pick(o){ for(var i=1;i<arguments.length;i++){ var v=o[arguments[i]]; if(v!=null && String(v).trim()!=='') return String(v).trim(); } return ''; }
  function norm(o){
    var amt=parseInt(pick(o,'dealAmount','거래금액').replace(/[^0-9-]/g,''),10)||0;
    var area=parseFloat(pick(o,'excluUseAr','전용면적'))||0;
    return {
      apt: pick(o,'aptNm','아파트'),
      dong: pick(o,'umdNm','법정동'),
      area: area,
      floor: parseInt(pick(o,'floor','층'),10)||0,
      build: parseInt(pick(o,'buildYear','건축년도'),10)||0,
      amt: amt,
      unit: area>0 ? amt/py(area) : 0,
      y: parseInt(pick(o,'dealYear','년'),10)||0,
      m: parseInt(pick(o,'dealMonth','월'),10)||0,
      d: parseInt(pick(o,'dealDay','일'),10)||0,
      cancel: pick(o,'cdealType','해제여부'),
      gbn: pick(o,'dealingGbn','거래유형')
    };
  }
  function parseBody(txt){
    txt=String(txt||'').trim();
    if(!txt) throw new Error('빈 응답을 받았습니다.');
    if(txt.charAt(0)==='{' || txt.charAt(0)==='['){
      var j=JSON.parse(txt);
      var hd=j&&j.response&&j.response.header;
      if(hd && hd.resultCode && ['00','000','0'].indexOf(String(hd.resultCode))<0)
        throw new Error(ERRMSG[String(hd.resultCode)] || ('API 오류 ('+hd.resultCode+') '+(hd.resultMsg||'')));
      var bd=j&&j.response&&j.response.body;
      var it=bd&&bd.items&&bd.items.item;
      var arr = it ? (Array.isArray(it)?it:[it]) : [];
      return { items:arr.map(norm), total: (bd&&parseInt(bd.totalCount,10))||arr.length };
    }
    var doc=new DOMParser().parseFromString(txt,'text/xml');
    if(doc.getElementsByTagName('parsererror').length) throw new Error('응답을 해석할 수 없습니다 (형식 오류).');
    function tv(tag){ var e=doc.getElementsByTagName(tag)[0]; return e? (e.textContent||'').trim() : ''; }
    var rc=tv('returnReasonCode');
    if(rc) throw new Error(ERRMSG[rc] || ('API 오류 ('+rc+') '+tv('returnAuthMsg')));
    var code=tv('resultCode');
    if(code && ['00','000','0'].indexOf(code)<0) throw new Error(ERRMSG[code] || ('API 오류 ('+code+') '+tv('resultMsg')));
    var nodes=doc.getElementsByTagName('item'), out=[];
    for(var i=0;i<nodes.length;i++){
      var o={}, ch=nodes[i].children;
      for(var k=0;k<ch.length;k++) o[ch[k].tagName]=(ch[k].textContent||'').trim();
      out.push(norm(o));
    }
    return { items:out, total: parseInt(tv('totalCount'),10)||out.length };
  }

  /* ── 한 달치 조회 (Worker → 공용 프록시 순서로 시도) ── */
  async function fetchOne(lawd, ym, page){
    var k=apiKey();
    var target=API+'?serviceKey='+encKey(k)+'&LAWD_CD='+lawd+'&DEAL_YMD='+ym+'&numOfRows=1000&pageNo='+(page||1);
    var W=worker(), tries=[];
    if(W) tries.push({u:W+'/apt?lawd='+lawd+'&ym='+ym+'&page='+(page||1)+'&key='+encodeURIComponent(k), via:'worker'});
    tries.push({u:'https://api.allorigins.win/raw?url='+encodeURIComponent(target), via:'public'});
    var lastErr=null;
    for(var i=0;i<tries.length;i++){
      try{
        var r=await fetch(tries[i].u);
        if(!r.ok) throw new Error('HTTP '+r.status);
        var t=await r.text();
        var res=parseBody(t);
        ST.via=tries[i].via;
        return res;
      }catch(e){
        lastErr=e;
        /* API 자체가 명확한 오류를 돌려준 경우엔 다른 경로로 재시도해도 소용없음 */
        if(e && e.message && /서비스키|활용기간|한도|접근이 거부/.test(e.message)) throw e;
      }
    }
    throw lastErr || new Error('조회에 실패했습니다.');
  }

  async function runQuery(){
    if(ST.busy) return;
    if(!apiKey()){ ST.err='먼저 공공데이터 API 키를 입력하고 저장하세요.'; renderResult(); return; }
    ST.busy=true; ST.err=''; ST.done=false; ST.rows=[]; ST.via='';
    var yms=ymList(ST.months), all=[], lawd=ST.lawd;
    try{
      for(var i=0;i<yms.length;i++){
        ST.prog='조회 중 '+(i+1)+' / '+yms.length+'개월 ('+yms[i].slice(0,4)+'.'+yms[i].slice(4)+')';
        renderResult();
        var res=await fetchOne(lawd, yms[i], 1);
        all=all.concat(res.items);
        /* 1000건 초과 시 추가 페이지 (최대 3페이지) */
        if(res.total>1000){
          var pages=Math.min(3, Math.ceil(res.total/1000));
          for(var pg=2; pg<=pages; pg++){
            var r2=await fetchOne(lawd, yms[i], pg);
            all=all.concat(r2.items);
          }
        }
      }
      /* 강원(51)·전북(52) 신규 코드로 결과가 없으면 구 코드(42·45)로 자동 재시도 */
      if(!all.length && /^(51|52)/.test(lawd)){
        var legacy=(lawd.slice(0,2)==='51'?'42':'45')+lawd.slice(2);
        for(var j=0;j<yms.length;j++){
          ST.prog='구 지역코드로 재조회 '+(j+1)+' / '+yms.length+'개월';
          renderResult();
          var r3=await fetchOne(legacy, yms[j], 1);
          all=all.concat(r3.items);
        }
      }
      ST.rows=all.filter(function(x){ return x.amt>0 && !/O|o/.test(x.cancel||''); });
      ST.done=true;
    }catch(e){
      ST.err=(e&&e.message)||'조회에 실패했습니다.';
    }
    ST.busy=false; ST.prog='';
    renderResult();
  }

  /* ── 필터·정렬·집계 ── */
  function view(){
    var q=(ST.q||'').trim().toLowerCase();
    var r=ST.rows.filter(function(x){ return !q || (x.apt||'').toLowerCase().indexOf(q)>=0 || (x.dong||'').toLowerCase().indexOf(q)>=0; });
    var s=ST.sort;
    r=r.slice().sort(function(a,b){
      if(s==='amt') return b.amt-a.amt;
      if(s==='unit') return b.unit-a.unit;
      if(s==='area') return b.area-a.area;
      return (b.y*10000+b.m*100+b.d)-(a.y*10000+a.m*100+a.d);
    });
    return r;
  }
  function stats(r){
    if(!r.length) return null;
    var sum=0, us=0, un=0, hi=r[0], lo=r[0];
    r.forEach(function(x){ sum+=x.amt; if(x.unit>0){ us+=x.unit; un++; } if(x.amt>hi.amt) hi=x; if(x.amt<lo.amt) lo=x; });
    return { n:r.length, avg:sum/r.length, unit:un?us/un:0, hi:hi, lo:lo };
  }
  function monthly(r){
    var map={};
    r.forEach(function(x){ var k=x.y+'-'+(x.m<10?'0':'')+x.m; if(!map[k]) map[k]={n:0,s:0,u:0,un:0}; map[k].n++; map[k].s+=x.amt; if(x.unit>0){ map[k].u+=x.unit; map[k].un++; } });
    return Object.keys(map).sort().map(function(k){ return { k:k, n:map[k].n, avg:map[k].s/map[k].n, unit:map[k].un?map[k].u/map[k].un:0 }; });
  }
  function trendSvg(ms){
    if(ms.length<2) return '<div class="apt-empty">월별 추이는 2개월 이상 조회 시 표시됩니다.</div>';
    var w=680,h=130,pl=8,pr=8,pt=14,pb=26;
    var vals=ms.map(function(m){return m.avg;});
    var lo=Math.min.apply(null,vals), hi=Math.max.apply(null,vals), sp=(hi-lo)||1;
    if(hi===lo){ lo=hi*0.98; sp=hi*0.04||1; }
    var pts=ms.map(function(m,i){
      var x=pl+(ms.length===1?0.5:(i/(ms.length-1)))*(w-pl-pr);
      var y=pt+(1-(m.avg-lo)/sp)*(h-pt-pb);
      return [x,y];
    });
    var line=pts.map(function(p){return p[0].toFixed(1)+','+p[1].toFixed(1);}).join(' ');
    var area=pl+','+(h-pb)+' '+line+' '+(w-pr)+','+(h-pb);
    var dots=pts.map(function(p,i){ return '<circle cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="3.2" fill="#ff6b6b"/>'
      +'<text x="'+p[0].toFixed(1)+'" y="'+(p[1]-9).toFixed(1)+'" text-anchor="middle" class="apt-tv">'+eok(ms[i].avg)+'</text>'; }).join('');
    var labs=pts.map(function(p,i){ return '<text x="'+p[0].toFixed(1)+'" y="'+(h-8)+'" text-anchor="middle" class="apt-tx">'+ms[i].k.slice(2).replace('-','.')+'</text>'; }).join('');
    return '<svg class="apt-trend" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none">'
      +'<defs><linearGradient id="aptG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6b6b" stop-opacity=".28"/><stop offset="1" stop-color="#ff6b6b" stop-opacity="0"/></linearGradient></defs>'
      +'<polygon points="'+area+'" fill="url(#aptG)"/>'
      +'<polyline points="'+line+'" fill="none" stroke="#ff6b6b" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>'
      +dots+labs+'</svg>';
  }

  /* ── 렌더 ── */
  function regName(){
    var g=SGG[ST.si]||[], f=g.filter(function(x){return x.c===ST.lawd;})[0];
    return REG[ST.si][0]+(f?' '+f.n:'');
  }
  function renderResult(){
    var el=document.getElementById('aptResult'); if(!el) return;
    if(ST.busy){ el.innerHTML='<div class="as-card span12"><div class="apt-load"><span class="apt-spin"></span>'+esc(ST.prog||'조회 중…')+'</div></div>'; return; }
    if(ST.err){ el.innerHTML='<div class="as-card span12"><div class="apt-err">⚠ '+esc(ST.err)+'</div>'+guideHtml()+'</div>'; return; }
    if(!ST.done){ el.innerHTML='<div class="as-card span12"><div class="apt-empty">지역과 기간을 고르고 <b>실거래가 조회</b>를 눌러 주세요.</div></div>'; return; }
    var r=view(), st=stats(r), ms=monthly(r);
    if(!r.length){ el.innerHTML='<div class="as-card span12"><div class="apt-empty">조회된 거래가 없습니다. 기간을 늘리거나 다른 지역을 선택해 보세요.</div></div>'; return; }
    var viaTxt = ST.via==='worker' ? '내 프록시 경유' : '공용 프록시 경유';
    var rows=r.slice(0,300).map(function(x){
      var fav=favHas(ST.lawd,x.apt);
      return '<tr><td><button class="apt-star'+(fav?' on':'')+'" title="관심 단지" onclick="AptDeal.fav(\''+encodeURIComponent(x.apt).replace(/'/g,"%27")+'\')">'+(fav?'★':'☆')+'</button> '+esc(x.apt)+'</td>'
        +'<td class="apt-l">'+esc(x.dong)+'</td>'
        +'<td class="num">'+n1(x.area)+'㎡<span class="apt-sub">'+n1(py(x.area))+'평</span></td>'
        +'<td class="num">'+(x.floor||'—')+'층</td>'
        +'<td class="num apt-amt">'+eok(x.amt)+'</td>'
        +'<td class="num">'+eok(x.unit)+'</td>'
        +'<td class="num">'+String(x.y).slice(2)+'.'+(x.m<10?'0':'')+x.m+'.'+(x.d<10?'0':'')+x.d+'</td>'
        +'<td class="num">'+(x.build||'—')+'</td></tr>';
    }).join('');
    el.innerHTML=
      '<div class="as-card span12"><div class="as-card-t">'+esc(regName())+' · 최근 '+ST.months+'개월 <span class="as-mini">'+viaTxt+'</span></div>'
      +'<div class="as-kpis">'
      +'<div class="as-kpi"><div class="k">거래 건수</div><div class="v">'+st.n.toLocaleString('ko-KR')+'건</div></div>'
      +'<div class="as-kpi"><div class="k">평균 거래가</div><div class="v">'+eok(st.avg)+'</div></div>'
      +'<div class="as-kpi"><div class="k">평균 평단가</div><div class="v">'+eok(st.unit)+'<span class="apt-sub">1평 기준</span></div></div>'
      +'<div class="as-kpi"><div class="k">최고 거래가</div><div class="v">'+eok(st.hi.amt)+'</div></div>'
      +'<div class="as-kpi"><div class="k">최저 거래가</div><div class="v">'+eok(st.lo.amt)+'</div></div>'
      +'</div>'
      +'<div class="apt-hl">최고가 <b>'+esc(st.hi.apt)+'</b> '+n1(st.hi.area)+'㎡ '+st.hi.floor+'층 · 최저가 <b>'+esc(st.lo.apt)+'</b> '+n1(st.lo.area)+'㎡ '+st.lo.floor+'층</div>'
      +'</div>'
      +'<div class="as-card span12"><div class="as-card-t">월별 평균 거래가 추이</div>'+trendSvg(ms)+'</div>'
      +'<div class="as-card span12"><div class="as-card-t">거래 목록 <span class="as-mini">'+r.length.toLocaleString('ko-KR')+'건'+(r.length>300?' 중 최근 300건 표시':'')+'</span></div>'
      +'<div style="overflow-x:auto"><table class="as-table apt-table"><thead><tr><th>아파트</th><th class="apt-l">법정동</th><th>전용면적</th><th>층</th><th>거래금액</th><th>평단가</th><th>계약일</th><th>준공</th></tr></thead><tbody>'+rows+'</tbody></table></div></div>';
  }
  function renderFav(){
    var el=document.getElementById('aptFav'); if(!el) return;
    var f=favLoad();
    if(!f.length){ el.innerHTML='<div class="as-card span12"><div class="as-card-t">관심 단지</div><div class="apt-empty">거래 목록의 ☆ 를 누르면 관심 단지로 등록됩니다.</div></div>'; return; }
    var cards=f.map(function(x,i){
      var mine=ST.done ? ST.rows.filter(function(z){ return z.apt===x.apt; }) : [];
      var last=null;
      mine.forEach(function(z){ if(!last || (z.y*10000+z.m*100+z.d)>(last.y*10000+last.m*100+last.d)) last=z; });
      return '<div class="apt-fav">'
        +'<button class="apt-fav-x" title="삭제" onclick="AptDeal.favDel('+i+')">✕</button>'
        +'<div class="apt-fav-n">'+esc(x.apt)+'</div>'
        +'<div class="apt-fav-r">'+esc(x.rn||'')+'</div>'
        +(last? '<div class="apt-fav-p">'+eok(last.amt)+'</div><div class="apt-fav-s">'+n1(last.area)+'㎡ · '+last.floor+'층 · '+String(last.y).slice(2)+'.'+last.m+'.'+last.d+' · 최근 '+mine.length+'건</div>'
              : '<div class="apt-fav-s">현재 조회 결과에 없음</div>')
        +'<button class="apt-fav-go" onclick="AptDeal.favGo('+i+')">이 단지 조회</button>'
        +'</div>';
    }).join('');
    el.innerHTML='<div class="as-card span12"><div class="as-card-t">관심 단지 <span class="as-mini">'+f.length+'곳</span></div><div class="apt-favs">'+cards+'</div></div>';
  }
  function guideHtml(){
    var W=worker();
    return '<details class="apt-guide"><summary>연결이 안 될 때 — 설정 안내 보기</summary>'
      +'<div class="apt-g-b"><b>1. API 키 발급</b> — <a href="https://www.data.go.kr/data/15126469/openapi.do" target="_blank" rel="noopener">공공데이터포털 「국토교통부 아파트 매매 실거래가 상세 자료」</a> 에서 활용신청하면 즉시 승인됩니다. 마이페이지 → 개발계정에서 <b>일반 인증키</b>를 복사해 위 칸에 붙여넣으세요.</div>'
      +'<div class="apt-g-b"><b>2. 발급 직후 대기</b> — 키가 서버에 반영되는 데 최대 1시간이 걸립니다. 「등록되지 않은 서비스키」 오류는 대부분 이 때문입니다.</div>'
      +'<div class="apt-g-b"><b>3. 내 프록시(권장)</b> — 지금은 공용 프록시를 거쳐 조회합니다. 속도와 안정성을 위해 Cloudflare Worker에 아래 경로를 추가하면 자동으로 그쪽을 우선 사용합니다.'
      +'<pre class="apt-code">if (url.pathname === "/apt") {\n  const p = url.searchParams;\n  const api = "https://apis.data.go.kr/1613000/RTMSDataSvcAptTradeDev/getRTMSDataSvcAptTradeDev"\n    + "?serviceKey=" + encodeURIComponent(p.get("key") || "")\n    + "&LAWD_CD=" + (p.get("lawd") || "")\n    + "&DEAL_YMD=" + (p.get("ym") || "")\n    + "&numOfRows=1000&pageNo=" + (p.get("page") || "1");\n  const r = await fetch(api);\n  return new Response(await r.text(), {\n    headers: { "content-type": "application/xml; charset=utf-8",\n               "Access-Control-Allow-Origin": "*" }\n  });\n}</pre>'
      +'현재 프록시 주소: <code>'+(W?esc(W):'미설정 — MACRO 탭에서 설정')+'</code></div>'
      +'</details>';
  }

  /* ── 화면 구성 ── */
  function build(){
    var root=document.getElementById('aptRoot'); if(!root) return;
    var sidoOpt=REG.map(function(r,i){ return '<option value="'+i+'"'+(i===ST.si?' selected':'')+'>'+r[0]+'</option>'; }).join('');
    var sggOpt=(SGG[ST.si]||[]).map(function(x){ return '<option value="'+x.c+'"'+(x.c===ST.lawd?' selected':'')+'>'+x.n+'</option>'; }).join('');
    var mOpt=[1,3,6,12].map(function(m){ return '<option value="'+m+'"'+(m===ST.months?' selected':'')+'>최근 '+m+'개월</option>'; }).join('');
    var sOpt=[['date','최신순'],['amt','거래가 높은순'],['unit','평단가 높은순'],['area','면적 넓은순']].map(function(o){ return '<option value="'+o[0]+'"'+(o[0]===ST.sort?' selected':'')+'>'+o[1]+'</option>'; }).join('');
    var k=apiKey();
    root.innerHTML='<div class="as-grid">'
      +'<div class="as-card span12"><div class="as-card-t">공공데이터 API 키 <span class="as-mini">브라우저에만 저장됩니다</span></div>'
      +'<div class="apt-keyrow"><input type="password" id="aptKey" class="apt-in" placeholder="공공데이터포털 일반 인증키를 붙여넣으세요" value="'+esc(k)+'" autocomplete="off">'
      +'<button class="as-btn" id="aptKeySave">저장</button></div>'
      +'<div class="apt-keyst" id="aptKeySt">'+(k?'✓ 키가 저장되어 있습니다':'키를 입력해야 조회할 수 있습니다')+'</div>'
      +guideHtml()+'</div>'
      +'<div class="as-card span12"><div class="as-card-t">조회 조건</div>'
      +'<div class="apt-form">'
      +'<div class="apt-f"><label>시 · 도</label><select id="aptSido">'+sidoOpt+'</select></div>'
      +'<div class="apt-f"><label>시 · 군 · 구</label><select id="aptSgg">'+sggOpt+'</select></div>'
      +'<div class="apt-f"><label>조회 기간</label><select id="aptMonths">'+mOpt+'</select></div>'
      +'<div class="apt-f"><label>단지명 · 법정동 검색</label><input type="text" id="aptQ" class="apt-in" placeholder="예: 래미안, 은마, 대치동" value="'+esc(ST.q)+'" autocomplete="off"></div>'
      +'<div class="apt-f"><label>정렬</label><select id="aptSort">'+sOpt+'</select></div>'
      +'<div class="apt-f apt-f-btn"><button class="as-btn solid" id="aptRun">실거래가 조회</button></div>'
      +'</div>'
      +'<div class="as-note">국토교통부 실거래가 공개시스템 자료입니다. 계약일 기준이며 신고 기한(계약 후 30일) 때문에 최근 1개월 자료는 일부만 집계될 수 있습니다. 해제된 거래는 제외했습니다.</div>'
      +'</div>'
      +'<div id="aptFav" class="apt-slot"></div>'
      +'<div id="aptResult" class="apt-slot"></div>'
      +'</div>';

    document.getElementById('aptKeySave').onclick=function(){
      var v=(document.getElementById('aptKey').value||'').trim();
      lsSet(K_KEY,v);
      var st=document.getElementById('aptKeySt');
      if(st) st.innerHTML=v?'✓ 저장되었습니다':'키가 비어 있습니다';
      if(window.__nnToast) window.__nnToast(v?'✓ API 키가 저장되었습니다':'API 키를 지웠습니다');
    };
    document.getElementById('aptSido').onchange=function(){
      ST.si=parseInt(this.value,10)||0;
      var g=SGG[ST.si]||[]; ST.lawd=g.length?g[0].c:'';
      var sg=document.getElementById('aptSgg');
      if(sg) sg.innerHTML=g.map(function(x){ return '<option value="'+x.c+'">'+x.n+'</option>'; }).join('');
      savePref();
    };
    document.getElementById('aptSgg').onchange=function(){ ST.lawd=this.value; savePref(); };
    document.getElementById('aptMonths').onchange=function(){ ST.months=parseInt(this.value,10)||3; savePref(); };
    document.getElementById('aptSort').onchange=function(){ ST.sort=this.value; renderResult(); };
    var qi=document.getElementById('aptQ'), qt=null;
    qi.oninput=function(){ clearTimeout(qt); var v=this.value; qt=setTimeout(function(){ ST.q=v; renderResult(); },260); };
    qi.onkeydown=function(e){ if(e.key==='Enter'){ e.preventDefault(); clearTimeout(qt); ST.q=this.value; renderResult(); } };
    document.getElementById('aptRun').onclick=function(){ runQuery(); };
    renderFav(); renderResult();
  }

  window.AptDeal={
    fav:function(encApt){
      var apt=decodeURIComponent(encApt);
      var f=favLoad(), i=-1;
      f.forEach(function(x,ix){ if(x.lawd===ST.lawd && x.apt===apt) i=ix; });
      if(i>=0){ f.splice(i,1); if(window.__nnToast) window.__nnToast('관심 단지에서 해제했습니다'); }
      else { f.push({lawd:ST.lawd, apt:apt, rn:regName(), si:ST.si}); if(window.__nnToast) window.__nnToast('★ "'+apt+'" 관심 단지에 추가했습니다'); }
      favSave(f); renderFav(); renderResult();
    },
    favDel:function(i){ var f=favLoad(); i=parseInt(i,10); if(isNaN(i)||i<0||i>=f.length) return; var rm=f.splice(i,1)[0]; favSave(f); renderFav(); renderResult();
      if(window.__nnToast) window.__nnToast('🗑 즐겨찾기에서 뺐습니다', {kind:'del', undo:function(){ var g=favLoad(); g.splice(Math.min(i,g.length),0,rm); favSave(g); renderFav(); renderResult(); }}); },
    favGo:function(i){
      var f=favLoad()[i]; if(!f) return;
      ST.si=(typeof f.si==='number'?f.si:ST.si); ST.lawd=f.lawd; ST.q=f.apt; savePref();
      build(); runQuery();
    }
  };
  window.__aptInit=function(){ if(document.getElementById('aptRoot')) build(); };
})();

/* ══════════ 히어로 스크롤 유도 ══════════ */
(function(){
  /* ⑥ 히어로 스크롤 유도 */
  function ensureCue(){
    var hero=document.querySelector('.hero');
    if(!hero || hero.__cue) return;
    hero.__cue=true;
    var cue=document.createElement('button');
    cue.type='button'; cue.className='hero-cue'; cue.setAttribute('aria-label','아래로 이동');
    cue.innerHTML='<span class="hc-txt">SCROLL</span><span class="hc-line"><i></i></span>';
    cue.onclick=function(){
      var dd=document.querySelector('.daily-desk');
      var top=dd ? dd.getBoundingClientRect().top+window.pageYOffset-70 : window.innerHeight;
      window.scrollTo({top:Math.max(0,top),behavior:'smooth'});
    };
    hero.appendChild(cue);
    /* 스크롤을 시작하면 사라짐 */
    var gone=null;
    function fade(){
      var g=window.pageYOffset>60;
      if(g!==gone){ gone=g; cue.classList.toggle('gone', g); }   /* 2026-11-25: 상태가 바뀔 때만 (스크롤마다 class 를 다시 쓰지 않는다) */
    }
    window.addEventListener('scroll',fade,{passive:true});
    fade();
  }

  function boot(){ ensureCue(); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot);
  else setTimeout(boot,80);
})();

/* ══════════ 섹션 인디케이터 (우측 세로 내비게이션) ══════════ */
(function(){
  var NAV=[
    {k:'hero',  lb:'HOME',            sel:'.hero'},
    {k:'daily', lb:'DAILY DESK',      sel:'.daily-desk'},
    {k:'hub',   lb:'HOLDINGS HUB',    sel:null},
    {k:'desk',  lb:'REFERENCE DESK',  sel:null},
    {k:'mast',  lb:'SUPER INVESTORS', sel:'.masters-section'}
  ];
  var els={}, bar=null, dots={}, io=null, curKey=null;

  function resolve(){
    els.hero=document.querySelector('.hero');
    els.daily=document.querySelector('.daily-desk');
    var hg=document.getElementById('hubGrid');
    els.hub=hg?hg.closest('.company-section'):null;
    var rl=document.getElementById('rdLanes');
    els.desk=rl?rl.closest('.ref-lane-section'):null;
    els.mast=document.querySelector('.masters-section');
    /* 슈퍼인베스터가 데스크와 같은 요소로 잡히면 분리 */
    if(els.desk && els.mast && els.desk===els.mast) els.desk=null;
    return NAV.filter(function(n){ return !!els[n.k]; });
  }

  function build(){
    var list=resolve();
    if(list.length<2) return;
    if(bar) bar.remove();
    bar=document.createElement('nav');
    bar.className='sec-ind'; bar.setAttribute('aria-label','섹션 이동');
    bar.innerHTML=list.map(function(n){
      return '<button type="button" class="si-dot" data-k="'+n.k+'">'
        + '<span class="si-lb">'+n.lb+'</span><span class="si-pt"></span></button>';
    }).join('');
    document.body.appendChild(bar);
    dots={};
    bar.querySelectorAll('.si-dot').forEach(function(b){
      var k=b.getAttribute('data-k');
      dots[k]=b;
      b.onclick=function(){
        var el=els[k]; if(!el) return;
        var top=el.getBoundingClientRect().top+window.pageYOffset-(k==='hero'?0:56);
        window.scrollTo({top:Math.max(0,top),behavior:'smooth'});
      };
    });
    observe(list);
    updateVisibility();
  }

  function setActive(k){
    if(curKey===k) return;
    curKey=k;
    Object.keys(dots).forEach(function(x){ dots[x].classList.toggle('on', x===k); });
  }

  function observe(list){
    if(io) io.disconnect();
    if(!('IntersectionObserver' in window)) return;
    var seen={};
    io=new IntersectionObserver(function(es){
      es.forEach(function(e){ seen[e.target.__siKey]=e.isIntersecting?e.intersectionRatio:0; });
      var best=null, bv=0;
      list.forEach(function(n){
        var v=seen[n.k]||0;
        if(v>bv){ bv=v; best=n.k; }
      });
      if(best) setActive(best);
    },{root:null,rootMargin:'-45% 0px -45% 0px',threshold:[0,.01,.25,.5,1]});
    list.forEach(function(n){
      var el=els[n.k]; if(!el) return;
      el.__siKey=n.k; io.observe(el);
    });
  }

  /* 홈 탭에서만 표시 */
  function updateVisibility(){
    if(!bar) return;
    var home=document.getElementById('page-home');
    var on = home && home.classList.contains('active');
    bar.classList.toggle('show', !!on);
  }

  function boot(){
    build();
    window.addEventListener('resize',function(){ setTimeout(build,120); });
    document.addEventListener('click',function(){ setTimeout(updateVisibility,60); },true);
    setInterval(updateVisibility,1200);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot);
  else setTimeout(boot,60);
})();

/* ══════════ DAILY DESK — 오늘의 브리핑 · D-DAY · 최근 기록 ══════════ */
(function(){
  function $d(id){ return document.getElementById(id); }
  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function W(){ return (typeof workerUrl==='function') ? workerUrl() : ''; }
  function fmtChg(v){
    if(v==null||isNaN(v)) return '';
    var s=(v>=0?'+':'')+v.toFixed(2)+'%';
    return '<b class="'+(v>=0?'dd-pos':'dd-neg')+'">'+s+'</b>';
  }
  function fmtNum(v,dec){ if(v==null||isNaN(v)) return '—'; return Number(v).toLocaleString('en-US',{minimumFractionDigits:dec,maximumFractionDigits:dec}); }

  /* ── ① 오늘의 브리핑 ── */
  async function renderBriefing(){
    var dEl=$d('ddDate'), sEl=$d('ddSum'), pEl=$d('ddPills');
    if(!sEl) return;
    var now=new Date();
    if(dEl) dEl.textContent=now.getFullYear()+'.'+String(now.getMonth()+1).padStart(2,'0')+'.'+String(now.getDate()).padStart(2,'0')+' '+['일','월','화','수','목','금','토'][now.getDay()]+'요일';
    var w=W();
    if(!w){
      sEl.innerHTML='매크로 탭에서 프록시(Worker)를 연결하면 <b style="color:#e0c389">실시간 시장 브리핑</b>이 이 자리에 표시됩니다.';
      if(pEl) pEl.innerHTML='';
      return;
    }
    /* 관심종목 수집 */
    var wl=[];
    try{ wl=JSON.parse(localStorage.getItem('nn_watchlist_v1')||'[]'); }catch(e){}
    var us=['^GSPC','^IXIC'], kr=[], cr=[];
    wl.forEach(function(it){
      if(it.market==='us') us.push(it.sym);
      else if(it.market==='kr') kr.push(it.sym);
      else if(it.market==='crypto') cr.push(it.sym);
    });
    try{
      var qs=[w+'/kr'];
      var qp=w+'/quote?us='+encodeURIComponent(us.join(','));
      if(kr.length) qp+='&kr='+encodeURIComponent(kr.join(','));
      if(cr.length) qp+='&crypto='+encodeURIComponent(cr.join(','));
      qs.push(qp);
      var rs=await Promise.all(qs.map(function(u){ return fetch(u).then(function(r){ return r.ok?r.json():null; }).catch(function(){ return null; }); }));
      var krIdx=rs[0]||{}, q=rs[1]||{};
      var kospi=krIdx.kospi||{}, spx=(q.us||{})['^GSPC']||{}, ixic=(q.us||{})['^IXIC']||{};

      /* 오늘 숫자를 밖에서도 쓸 수 있게 둔다 — 투자 일기가 그날 시장을 함께 박제한다.
         나중에 소급해서 만들 수 없는 값이라 기록 시점에 잡아 두어야 한다. */
      try{
        window.__nnMarketToday = {
          date: now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0'),   /* 이 기기의 날짜 — UTC 로 적으면 한국 0~9시에 어제가 된다 (§0-BX) */
          kospi: (kospi.chg==null||isNaN(kospi.chg)) ? null : Number(kospi.chg),
          spx:   (spx.chg==null||isNaN(spx.chg))     ? null : Number(spx.chg),
          ixic:  (ixic.chg==null||isNaN(ixic.chg))   ? null : Number(ixic.chg),
          at: Date.now()
        };
      }catch(e){}

      /* 관심종목 최다 변동 */
      var top=null;
      function consider(name, chg){
        if(chg==null||isNaN(chg)) return;
        if(!top || Math.abs(chg)>Math.abs(top.chg)) top={name:name, chg:chg};
      }
      wl.forEach(function(it){
        var o=null, nm=it.sym;
        if(it.market==='us'){ o=(q.us||{})[it.sym]; }
        else if(it.market==='kr'){ o=(q.kr||{})[it.sym]; if(o&&o.name) nm=o.name; }
        else { o=(q.crypto||{})[it.sym]; if(o&&o.name) nm=o.name; }
        if(o) consider(nm, o.chg);
      });

      /* 요약 문장 */
      function word(c){ return c==null?'':(c>=0?'상승':'하락'); }
      var parts=[];
      if(kospi.chg!=null) parts.push('코스피 '+fmtChg(kospi.chg)+' '+word(kospi.chg));
      if(spx.chg!=null) parts.push('S&P500 '+fmtChg(spx.chg)+' '+word(spx.chg));
      var sum= parts.length ? parts.join(' · ') : '지수를 받지 못했습니다';
      if(!rs[0] && !rs[1]){ sEl.textContent=(navigator.onLine===false?MK_WHY.off:MK_WHY.net); if(pEl) pEl.innerHTML=''; return; }   /* 왜 못 받았는지 (§0-BX) */
      if(top) sum+=' — 관심종목 중 <b class="dd-hl">'+esc(top.name)+'</b>이(가) '+fmtChg(top.chg)+'로 가장 크게 움직였습니다.';
      else sum+='.';
      sEl.innerHTML=sum;

      /* 지표 알약 */
      if(pEl){
        var pills='';
        function pill(lb,price,chg,dec){
          if(price==null) return '';
          return '<span class="dd-pill"><span class="ddp-lb">'+lb+'</span><span class="ddp-v">'+fmtNum(price,dec)+'</span>'+fmtChg(chg)+'</span>';
        }
        pills+=pill('KOSPI',kospi.price,kospi.chg,2);
        pills+=pill('KOSDAQ',(krIdx.kosdaq||{}).price,(krIdx.kosdaq||{}).chg,2);
        pills+=pill('S&P 500',spx.price,spx.chg,2);
        pills+=pill('NASDAQ',ixic.price,ixic.chg,2);
        if(top) pills+='<span class="dd-pill ddp-top"><span class="ddp-lb">TOP MOVER</span><span class="ddp-v">'+esc(top.name)+'</span>'+fmtChg(top.chg)+'</span>';
        pEl.innerHTML=pills;
      }
    }catch(e){
      sEl.textContent='시장 데이터를 불러오지 못했습니다 — 잠시 후 자동 재시도합니다.';
    }
  }

  /* ── ② D-DAY (수동 + 자동) ── */
  var DD_KEY='nn_dday_v1';
  var DD_HIDE_KEY='nn_dday_hide_v1';   /* 숨긴 자동 일정 */

  /* ══ 확정 일정표 (기관 공식 발표 기준 · 연 1회 갱신) — 2026-12-20 다시 짬 ══
     예전 표는 FOMC 가 2027-01-27, CPI 가 2026-08-12 에서 끊겼고 금통위는 아예 없었다.
     · FOMC · 금통위 : MACRO 금리 칸의 결정일표(FOMC_DAYS · BOK_DAYS)를 그대로 쓴다
                       → 결정일이 바뀌면 nn-core.js 금리 칸 표 한 곳만 고치면 된다.
       점도표(SEP) 회의: 연준 일정표에 별표 — 2026 3·6·9·12월, 2027 3·6·9·11월
     · 미국 CPI · 고용보고서 : BLS 공식 발표일표 (2026-12-19 bls.gov 확인, 2027년 12월분까지 나와 있음)
       → 표가 끝나면 그 뒤 달은 띄우지 않는다(날짜를 지어내지 않음). 2027년 가을 BLS 가 2028 표를 내면 이어 붙일 것.
     · 고용보고서는 '첫째 금요일' 규칙이 틀릴 때가 있다(2027-01-01 은 미국 공휴일 → 실제 1월 8일). 그래서 규칙 대신 표를 쓴다. */
  var SEP_DAYS={'2026-03-18':1,'2026-06-17':1,'2026-09-16':1,'2026-12-09':1,'2027-03-17':1,'2027-06-09':1,'2027-09-15':1,'2027-11-17':1};
  var CPI_DAYS=['2026-11-10','2026-12-10','2027-01-13','2027-02-11','2027-03-10','2027-04-13','2027-05-12','2027-06-10',
                '2027-07-14','2027-08-11','2027-09-14','2027-10-14','2027-11-10','2027-12-10'];
  var JOBS_DAYS=['2026-11-06','2026-12-04','2027-01-08','2027-02-05','2027-03-05','2027-04-02','2027-05-07','2027-06-04',
                 '2027-07-02','2027-08-06','2027-09-03','2027-10-08','2027-11-05','2027-12-03'];
  /* 미국 증시(NYSE) 휴장일 — nyse.com Holidays & Trading Hours (2026-12-19 확인 · 2028년까지 나와 있음).
     한국도 쉬는 날이면 따로 넣지 않고 아래 '한국 증시 휴장' 줄을 '한·미 증시 휴장'으로 (D-DAY 8칸을 아끼려고) */
  var US_HOL={'2026-12-25':1,
    '2027-01-01':1,'2027-01-18':1,'2027-02-15':1,'2027-03-26':1,'2027-05-31':1,'2027-06-18':1,'2027-07-05':1,'2027-09-06':1,'2027-11-25':1,'2027-12-24':1,
    '2028-01-17':1,'2028-02-21':1,'2028-04-14':1,'2028-05-29':1,'2028-06-19':1,'2028-07-04':1,'2028-09-04':1,'2028-11-23':1,'2028-12-25':1};
  function krHol(d){ var p=d.split('-'); return typeof window.__isKrHoliday==='function' && !!window.__isKrHoliday(+p[0], +p[1], +p[2]); }
  var FIXED_EVENTS=(function(){
    var out=[], P=window.__nnPolDays||{}, i;
    Object.keys(US_HOL).forEach(function(d){ if(!krHol(d)) out.push({d:d, t:'미국 증시 휴장', tag:'NYSE'}); });
    (P.fomc||[]).forEach(function(d){ out.push({d:d, t:SEP_DAYS[d]?'FOMC 금리결정 · 점도표':'FOMC 금리결정', tag:'FOMC'}); });
    (P.bok||[]).forEach(function(d){ out.push({d:d, t:'금통위 기준금리 결정', tag:'BOK'}); });
    for(i=0;i<CPI_DAYS.length;i++) out.push({d:CPI_DAYS[i], t:'미국 CPI 발표', tag:'CPI'});
    for(i=0;i<JOBS_DAYS.length;i++) out.push({d:JOBS_DAYS[i], t:'미국 고용보고서', tag:'JOBS'});
    return out;
  })();

  function ymd(dt){
    return dt.getFullYear()+'-'+String(dt.getMonth()+1).padStart(2,'0')+'-'+String(dt.getDate()).padStart(2,'0');
  }
  function nthWeekday(y,m,weekday,nth){   /* m: 0-11, weekday: 0=일 */
    var d=new Date(y,m,1), cnt=0;
    while(d.getMonth()===m){
      if(d.getDay()===weekday){ cnt++; if(cnt===nth) return new Date(y,m,d.getDate()); }
      d.setDate(d.getDate()+1);
    }
    return null;
  }
  /* ══ 한국 증시 연말 휴장일 (2026-12-23) ══
     한국거래소는 공휴일이 아닌 12월 31일에도 장을 열지 않는다. 그날이 공휴일이나 주말이면 바로 앞 거래일에 쉰다
     (2022년은 12/30 금, 2023년은 12/29 금에 쉬었다). 해마다 되풀이되는 규칙이라 표 없이 계산한다.
     달력의 빨간 날(__isKrHoliday)에는 넣지 않는다 — 관공서 · 학교가 쉬는 날이 아니라 증시만 쉬는 날이라서. */
  function krxYearEnd(y){
    var d=new Date(y,11,31);
    while(d.getDay()===0 || d.getDay()===6 || krHol(ymd(d))) d.setDate(d.getDate()-1);
    return ymd(d);
  }
  /* 규칙으로 계산되는 일정 — 향후 100일 */
  function computedEvents(){
    var out=[], now=new Date();
    var start=new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var end=new Date(start.getTime()+100*86400000);
    for(var k=0;k<5;k++){
      var y=start.getFullYear(), m=start.getMonth()+k;
      var yy=y+Math.floor(m/12), mm=((m%12)+12)%12;
      /* 옵션만기 — 셋째 금요일 */
      var opt=nthWeekday(yy,mm,5,3);
      if(opt){
        var quad=(mm===2||mm===5||mm===8||mm===11);
        out.push({d:ymd(opt), t:quad?'쿼드러플 위칭 (네 마녀의 날)':'미국 옵션만기', tag:quad?'WITCH':'OPEX'});
      }
      /* 미국 고용보고서 — 규칙(첫째 금요일) 대신 위 BLS 공식 발표일표(JOBS_DAYS)를 쓴다 (2026-12-20) */
      /* 분기 마감 */
      if(mm===2||mm===5||mm===8||mm===11){
        var last=new Date(yy,mm+1,0);
        var qt='분기 마감 (Q'+(Math.floor(mm/3)+1)+')';
        /* 12/31 이 연말 휴장과 같은 날이면 한 줄로 (D-DAY 8칸을 아끼려고 · 휴대폰 폭에 들어가게 '연말'은 뺌) */
        if(mm===11 && krxYearEnd(yy)===ymd(last)) out.push({d:ymd(last), t:'한국 증시 휴장 · '+qt, tag:'KRX'});
        else out.push({d:ymd(last), t:qt, tag:'QTR'});
      }
    }
    /* 연말 휴장이 12/31 보다 앞당겨지는 해(12/31 이 주말)는 분기 마감과 날이 달라 따로 한 줄 */
    [start.getFullYear(), end.getFullYear()].forEach(function(y,k,a){
      if(k && y===a[0]) return;
      var ye=krxYearEnd(y);
      if(ye!==y+'-12-31') out.push({d:ye, t:'한국 증시 연말 휴장', tag:'KRX'});
    });
    /* 한국 증시 휴장 (공휴일) */
    if(typeof window.__isKrHoliday==='function'){
      var cur=new Date(start.getTime());
      while(cur<=end){
        /* 주말은 원래 장이 안 열리니 빼고 평일 휴장만 (2026-12-20) */
        if(cur.getDay()!==0 && cur.getDay()!==6 && window.__isKrHoliday(cur.getFullYear(), cur.getMonth()+1, cur.getDate())){
          out.push({d:ymd(cur), t:US_HOL[ymd(cur)]?'한·미 증시 휴장':'한국 증시 휴장', tag:'KRX'});
        }
        cur.setDate(cur.getDate()+1);
      }
    }
    return out.filter(function(x){
      var p=x.d.split('-'); var dt=new Date(+p[0],+p[1]-1,+p[2]);
      return dt>=start && dt<=end;
    });
  }

  /* Finnhub 무료 실적 캘린더 — 관심종목(미국) 다음 발표일 */
  var earningsCache=[];
  function fetchEarnings(){
    var key='';
    try{ key=localStorage.getItem('nn_finnhub')||''; }catch(e){}
    if(!key) return;
    var wl=[];
    try{ wl=JSON.parse(localStorage.getItem('nn_watchlist_v1')||'[]'); }catch(e){}
    var us=wl.filter(function(x){ return x.market==='us'; }).map(function(x){ return x.sym; }).slice(0,12);
    if(!us.length) return;
    var now=new Date();
    var from=ymd(now), to=ymd(new Date(now.getTime()+100*86400000));
    Promise.all(us.map(function(sym){
      return fetch('https://finnhub.io/api/v1/calendar/earnings?from='+from+'&to='+to+'&symbol='+encodeURIComponent(sym)+'&token='+encodeURIComponent(key))
        .then(function(r){ return r.ok?r.json():null; }).catch(function(){ return null; });
    })).then(function(rs){
      var acc=[];
      rs.forEach(function(r){
        var arr=(r&&r.earningsCalendar)||[];
        if(arr.length){
          arr.sort(function(a,b){ return String(a.date).localeCompare(String(b.date)); });
          var e=arr[0];
          if(e && e.date) acc.push({d:e.date, t:(e.symbol||'')+' 실적발표', tag:'EARN'});
        }
      });
      earningsCache=acc;
      if(acc.length) renderDday();
    }).catch(function(){});
  }

  /* 배당락일 — ASSETS 배당 모듈이 채워 넣음 */
  var divCache=[];
  window.__ddSetDiv=function(list){
    divCache=Array.isArray(list)?list:[];
    try{ renderDday(); }catch(e){}
  };

  /* 청약 일정 — ASSETS 청약 모듈이 채워 넣음 */
  var subCache=[];
  /* 다른 기기에서 바뀐 일정이 그 자리에서 들어왔을 때 다시 그린다 (index.html 동기화 · §0-BW) */
  window.__ddRender=function(){ try{ renderDday(); }catch(e){} };
  window.__ddSetSub=function(list){
    subCache=Array.isArray(list)?list:[];
    try{ renderDday(); }catch(e){}
  };

  function autoEvents(){
    var hide=[];
    try{ hide=JSON.parse(localStorage.getItem(DD_HIDE_KEY)||'[]'); }catch(e){}
    var all=FIXED_EVENTS.concat(computedEvents()).concat(earningsCache).concat(divCache).concat(subCache);
    return all.map(function(x){
      return {id:'auto_'+x.d+'_'+(x.tag||''), t:x.t, d:x.d, auto:true, tag:x.tag};
    }).filter(function(x){ return hide.indexOf(x.id)<0; });
  }

  function ddLoad(){
    try{
      var raw=localStorage.getItem(DD_KEY);
      if(raw){ var l=JSON.parse(raw); if(Array.isArray(l)) return l; }
    }catch(e){}
    var seed=[
      {id:'dd1', t:'FOMC 회의',     d:'2026-07-28'},
      {id:'dd2', t:'미국 CPI 발표', d:'2026-08-12'},
      {id:'dd3', t:'미국 옵션만기', d:'2026-08-21'}
    ];
    try{ localStorage.setItem(DD_KEY, JSON.stringify(seed)); }catch(e){}
    return seed;
  }
  function ddSave(l){ try{ localStorage.setItem(DD_KEY, JSON.stringify(l)); }catch(e){} }
  function ddDiff(dstr){
    var p=String(dstr||'').split('-');
    if(p.length!==3) return null;
    var t=new Date(+p[0], +p[1]-1, +p[2]);
    var n=new Date(); var n0=new Date(n.getFullYear(), n.getMonth(), n.getDate());
    return Math.round((t-n0)/86400000);
  }
  /* FOMC 는 미국 날짜 오후 2시 발표 = 한국은 다음 날 새벽. MACRO 금리 칸은 한국 날짜로 적어 두 화면이 하루 달라 보였다 (2026-12-24 · §0-BX) */
  function ddKst(x){
    if(!x.auto || !/^FOMC/.test(x.t||'')) return '';
    var p=String(x.d).split('-'), d=new Date(+p[0], +p[1]-1, +p[2]+1);
    return '<span class="ddi-kst">한국 '+(d.getMonth()+1)+'/'+d.getDate()+' 새벽</span>';
  }
  /* 일정표가 끝나기 두 달 전부터 한 줄로 알린다 — 표가 끝나면 일정이 소리 없이 사라졌다 (2026-12-24 · §0-BX) */
  function ddTableNote(){
    var P=window.__nnPolDays||{}, last=function(a){ a=(a||[]).slice().sort(); return a[a.length-1]||''; }, out=[];
    [['FOMC',last(P.fomc)],['금통위',last(P.bok)],['미국 CPI',last(CPI_DAYS)],['미국 고용보고서',last(JOBS_DAYS)],
     ['미국 증시 휴장',last(Object.keys(US_HOL))],['한국 공휴일',last(Object.keys(KR_EXTRA))+'-12-31']].forEach(function(r){
      var df=ddDiff(r[1]); if(df==null || df>60) return;
      var p=r[1].split('-'); out.push(r[0]+' '+(df<0?'끝남':(+p[1])+'/'+(+p[2])+'까지'));
    });
    return out.length ? '<div class="dd-empty dd-tbl-note">준비해 둔 일정표가 '+(out.length>1?'차례로 ':'')+'끝나 갑니다 · '+esc(out.join(' · '))+'<br>Claude 에게 “일정표 이어 붙여 줘”라고 말씀하시면 됩니다</div>' : '';
  }
  function renderDday(){
    var host=$d('ddDdayList'); if(!host) return;
    var man=ddLoad();
    /* 7일 이상 지난 수동 일정은 자동 정리 */
    var keep=man.filter(function(x){ var df=ddDiff(x.d); return df==null || df>=-7; });
    if(keep.length!==man.length){ ddSave(keep); man=keep; }
    var l=keep.concat(autoEvents())
      .filter(function(x){ var df=ddDiff(x.d); return df==null || df>=0; })
      .sort(function(a,b){ return String(a.d).localeCompare(String(b.d)); })
      .slice(0,8);
    if(!l.length){
      host.innerHTML='<div class="dd-empty">등록된 일정이 없습니다 — 우측 상단 ＋ 일정으로 추가하세요.</div>'+ddTableNote();
      return;
    }
    host.innerHTML=l.map(function(x){
      var df=ddDiff(x.d);
      var badge, cls='';
      if(df==null){ badge='—'; }
      else if(df>0){ badge='D-'+df; cls=(df<=7?' dd-soon':''); }
      else if(df===0){ badge='D-DAY'; cls=' dd-today'; }
      else { badge='D+'+(-df); cls=' dd-past'; }
      var dp=String(x.d).split('-');
      var dLb=dp.length===3 ? (dp[1]+'.'+dp[2]) : x.d;
      return '<div class="dd-item'+cls+(x.auto?' dd-auto':'')+'" data-id="'+esc(x.id)+'"'+(x.auto?' data-auto="1"':'')+'>'
        + '<span class="ddi-badge">'+badge+'</span>'
        + '<span class="ddi-t">'+esc(x.t)+ddKst(x)+(x.auto?'<span class="ddi-auto">AUTO</span>':'')+'</span>'
        + '<span class="ddi-d">'+esc(dLb)+'</span>'
        + '<button type="button" class="ddi-del" title="'+(x.auto?'목록에서 숨기기':'삭제')+'">&times;</button>'
        + '</div>';
    }).join('')+ddTableNote();
    host.querySelectorAll('.dd-item').forEach(function(it){
      var id=it.getAttribute('data-id');
      var isAuto=it.getAttribute('data-auto')==='1';
      it.querySelector('.ddi-del').onclick=function(e){
        e.stopPropagation();
        if(isAuto){
          var hide=[]; try{ hide=JSON.parse(localStorage.getItem(DD_HIDE_KEY)||'[]'); }catch(err){}
          hide.push(id);
          try{ localStorage.setItem(DD_HIDE_KEY, JSON.stringify(hide)); }catch(err){}
          renderDday();
          if(window.__nnToast) window.__nnToast('자동 일정을 숨겼습니다',{kind:'del',undo:function(){
            var h2=[]; try{ h2=JSON.parse(localStorage.getItem(DD_HIDE_KEY)||'[]'); }catch(err){}
            h2=h2.filter(function(z){ return z!==id; });
            try{ localStorage.setItem(DD_HIDE_KEY, JSON.stringify(h2)); }catch(err){}
            renderDday();
          }});
          return;
        }
        var l2=ddLoad(); var idx=l2.findIndex(function(x){ return x.id===id; });
        if(idx<0) return;
        var rm=l2[idx]; l2.splice(idx,1); ddSave(l2); renderDday();
        try{ if(typeof renderMiniCalendar==='function') renderMiniCalendar(); }catch(e){}
        if(window.__nnToast) window.__nnToast('🗑 "'+rm.t+'" 일정 삭제됨',{kind:'del',undo:function(){
          var l3=ddLoad(); l3.splice(Math.min(idx,l3.length),0,rm); ddSave(l3); renderDday();
        }});
      };
      it.onclick=function(){ if(!isAuto) openDdayModal(id); };
    });
  }
  function openDdayModal(editId){
    var l=ddLoad();
    var cur=editId ? l.find(function(x){ return x.id===editId; }) : null;
    var prev=document.getElementById('ddModalOv'); if(prev) prev.remove();
    var ov=document.createElement('div');
    ov.id='ddModalOv'; ov.className='hub-modal-ov';
    ov.innerHTML='<div class="hub-modal ddm-cal-modal" style="width:352px">'
      + '<div class="hm-title">'+(cur?'일정 수정':'일정 추가')+'</div>'
      + '<label class="hm-lb">일정 이름</label>'
      + '<input class="hm-in" id="ddmT" placeholder="예: FOMC 회의" value="'+esc(cur?cur.t:'')+'" autocomplete="off">'
      + '<label class="hm-lb" style="margin-top:11px">날짜</label>'
      + '<input id="ddmD" type="hidden" value="'+esc(cur?cur.d:'')+'">'
      + '<div class="ddcal" id="ddCal"></div>'
      + '<div class="hm-btns"><button type="button" class="hm-btn hm-cancel">취소</button>'
      + '<button type="button" class="hm-btn hm-save">'+(cur?'저장':'추가')+'</button></div>'
      + '</div>';
    document.body.appendChild(ov);

    /* ── 날짜 선택 달력 (히어로 미니 캘린더와 동일 디자인) ── */
    var hidden=ov.querySelector('#ddmD');
    var sel=null;
    if(cur && /^\d{4}-\d{2}-\d{2}$/.test(cur.d||'')){
      var pp=cur.d.split('-'); sel={y:+pp[0], m:+pp[1]-1, d:+pp[2]};
    }
    var todayD=new Date();
    var view={ y:(sel?sel.y:todayD.getFullYear()), m:(sel?sel.m:todayD.getMonth()) };
    function pad2(n){ return String(n).padStart(2,'0'); }
    function paintCal(){
      var host=ov.querySelector('#ddCal'); if(!host) return;
      var Y=view.y, Mo=view.m;
      var first=new Date(Y,Mo,1), last=new Date(Y,Mo+1,0);
      var startDow=first.getDay(), total=last.getDate();
      var MN=['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
      var h='<div class="mc-head">'
        + '<button type="button" class="mc-nav" data-mv="-1">&#8249;</button>'
        + '<div class="mc-title"><span class="mc-mon">'+MN[Mo]+'</span><span class="mc-year">'+Y+'</span></div>'
        + '<button type="button" class="mc-nav" data-mv="1">&#8250;</button></div>';
      var dowNames=['S','M','T','W','T','F','S'];
      h+='<div class="mc-grid">';
      for(var i=0;i<7;i++){
        var wc = i===0?' mc-sun':(i===6?' mc-sat':'');
        h+='<span class="mc-dow'+wc+'">'+dowNames[i]+'</span>';
      }
      for(var b=0;b<startDow;b++) h+='<span class="mc-cell mc-empty"></span>';
      for(var day=1;day<=total;day++){
        var dw=(startDow+day-1)%7;
        var cls='mc-cell ddc-pick';
        if(dw===0 || (typeof isKrHoliday==='function' && isKrHoliday(Y,Mo+1,day))) cls+=' mc-sun';
        else if(dw===6) cls+=' mc-sat';
        if(Y===todayD.getFullYear() && Mo===todayD.getMonth() && day===todayD.getDate()) cls+=' mc-today';
        if(sel && sel.y===Y && sel.m===Mo && sel.d===day) cls+=' ddc-sel';
        h+='<span class="'+cls+'" data-d="'+day+'">'+day+'</span>';
      }
      h+='</div>';
      var picked = sel ? (sel.y+'.'+pad2(sel.m+1)+'.'+pad2(sel.d)) : '날짜를 선택하세요';
      h+='<div class="ddc-foot"><span class="ddc-lb">선택</span><span class="ddc-val'+(sel?' on':'')+'">'+picked+'</span>'
        + '<button type="button" class="ddc-today">오늘</button></div>';
      host.innerHTML=h;
      host.querySelectorAll('.mc-nav').forEach(function(bn){
        bn.onclick=function(e){ e.preventDefault(); e.stopPropagation();
          var mv=parseInt(bn.getAttribute('data-mv'),10);
          var d2=new Date(view.y, view.m+mv, 1);
          view={y:d2.getFullYear(), m:d2.getMonth()}; paintCal();
        };
      });
      host.querySelectorAll('.ddc-pick').forEach(function(c){
        c.onclick=function(e){ e.stopPropagation();
          sel={y:view.y, m:view.m, d:parseInt(c.getAttribute('data-d'),10)};
          if(hidden) hidden.value=sel.y+'-'+pad2(sel.m+1)+'-'+pad2(sel.d);
          paintCal();
        };
      });
      var tb=host.querySelector('.ddc-today');
      if(tb) tb.onclick=function(e){ e.preventDefault(); e.stopPropagation();
        var n=new Date();
        view={y:n.getFullYear(), m:n.getMonth()};
        sel={y:n.getFullYear(), m:n.getMonth(), d:n.getDate()};
        if(hidden) hidden.value=sel.y+'-'+pad2(sel.m+1)+'-'+pad2(sel.d);
        paintCal();
      };
    }
    paintCal();

    function close(){ ov.classList.remove('show'); setTimeout(function(){ if(ov.parentNode) ov.remove(); },200); }
    ov.querySelector('.hm-cancel').onclick=close;
    ov.onclick=function(e){ if(e.target===ov) close(); };
    ov.querySelector('.hm-save').onclick=function(){
      var t=(ov.querySelector('#ddmT').value||'').trim();
      var d=(ov.querySelector('#ddmD').value||'').trim();
      if(!t){ if(window.__nnToast) window.__nnToast('일정 이름을 입력해 주세요',{kind:'del'}); return; }
      if(!/^\d{4}-\d{2}-\d{2}$/.test(d)){ if(window.__nnToast) window.__nnToast('날짜를 선택해 주세요',{kind:'del'}); return; }
      var l2=ddLoad();
      if(cur){
        var tg=l2.find(function(x){ return x.id===cur.id; });
        if(tg){ tg.t=t; tg.d=d; }
      }else{
        l2.push({id:'dd_'+Date.now(), t:t, d:d});
      }
      ddSave(l2); renderDday(); close();
      try{ if(typeof renderMiniCalendar==='function') renderMiniCalendar(); }catch(e){}
      if(window.__nnToast) window.__nnToast('✓ 일정이 '+(cur?'수정':'추가')+'되었습니다');
    };
    ov.addEventListener('keydown',function(e){ if(e.key==='Escape') close(); if(e.key==='Enter'){ e.preventDefault(); ov.querySelector('.hm-save').click(); } });
    requestAnimationFrame(function(){ ov.classList.add('show'); ov.querySelector('#ddmT').focus(); });
  }

  /* ── ③ 최근 기록 ── */
  /* 각 탭의 상징색과 일치 */
  var TYPE_META={
    books:{lb:'BOOKS', c:'#e8c47e', page:'books'},
    media:{lb:'MEDIA', c:'#7fbef5', page:'media'},
    lexicon:{lb:'LEXICON', c:'#aeb1b4', page:'lexicon'},
    economics:{lb:'ECON', c:'#7fd58c', page:'economics'},
    /* 2026-11-23 (개선제안 S-3): 일기도 '최근 기록'과 통계에 넣는다 — 예전에는 빠져 있었다 */
    daily:{lb:'DAILY', c:'#c2a0e8', page:'daily'},
    /* 2026-11-30: 종목 공부 노트 (KNOWLEDGE › 종목) */
    stock:{lb:'STOCK', c:'#ff8a7a', page:'stock'}
  };
  /* 일기는 연 적이 없으면 mtime 이 없다 — 그 날짜(정오)를 대신 쓴다 */
  function dayTs(day){ var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day||'')); return m? new Date(+m[1],+m[2]-1,+m[3],12).getTime() : 0; }
  function timeAgo(ts){
    if(!ts) return '';
    var s=Math.floor((Date.now()-ts)/1000);
    if(s<60) return '방금';
    if(s<3600) return Math.floor(s/60)+'분 전';
    if(s<86400) return Math.floor(s/3600)+'시간 전';
    return Math.floor(s/86400)+'일 전';
  }
  function stripHtml(s){
    var d=document.createElement('div'); d.innerHTML=String(s||'');
    return (d.textContent||'').replace(/\s+/g,' ').trim();
  }
  function renderRecent(){
    var host=$d('ddRecentList'); if(!host) return;
    var kn=window.KnowledgeNotes;
    if(!kn || !kn.data){ host.innerHTML='<div class="dd-empty">기록을 불러오는 중...</div>'; return; }
    var all=[];
    Object.keys(TYPE_META).forEach(function(t){
      (kn.data[t]||[]).forEach(function(n,i){
        if(!n||!n.id) return;
        var mt=n.mtime||0;
        if(t==='daily'){ if(!stripHtml(n.content)) return; mt=Math.max(mt, dayTs(n.day)); }   /* 빈 일기는 세지 않는다 */
        if(t==='stock'){ if(!stripHtml(n.content) && !(n.title||'').trim()) return; mt=Math.max(mt, dayTs(n.day)); }   /* 빈 종목 노트도 */
        all.push({type:t, id:n.id, title:(n.title||'').trim()||(t==='stock'?String(n.tk||'')+' 공부 노트':'제목 없음'),
          snippet:stripHtml(n.content).slice(0,52), mtime:mt, idx:i, day:n.day||''});
      });
    });
    if(!all.length){ host.innerHTML='<div class="dd-empty">아직 기록이 없습니다 — KNOWLEDGE 탭에서 첫 기록을 남겨보세요.</div>'; return; }
    all.sort(function(a,b){ return (b.mtime-a.mtime) || (b.idx-a.idx); });
    host.innerHTML=all.slice(0,4).map(function(n){
      var m=TYPE_META[n.type];
      return '<div class="dd-note" data-type="'+n.type+'" data-id="'+esc(n.id)+'"'+(n.day?' data-day="'+esc(n.day)+'"':'')+'>'
        + '<span class="ddn-badge" style="color:'+m.c+';border-color:'+m.c+'55;background:'+m.c+'14">'+m.lb+'</span>'
        + '<span class="ddn-body"><span class="ddn-t">'+esc(n.title)+'</span>'
        + (n.snippet?'<span class="ddn-s">'+esc(n.snippet)+'</span>':'')
        + '</span>'
        + (n.mtime?'<span class="ddn-ago">'+timeAgo(n.mtime)+'</span>':'')
        + '</div>';
    }).join('');
    renderStats(all);
    host.querySelectorAll('.dd-note').forEach(function(el){
      el.onclick=function(){
        var t=el.getAttribute('data-type'), id=el.getAttribute('data-id');
        var m=TYPE_META[t];
        /* 일기는 날짜로 연다 — 달력과 같은 길을 타야 화면이 맞게 바뀐다 */
        var dd=el.getAttribute('data-day');
        if(t==='stock' && window.__nnStocks && window.__nnStocks.openNote){ window.__nnStocks.openNote(id); return; }
        if(t==='daily' && dd && window.__nnDaily && window.__nnDaily.open){
          try{ if(typeof switchPage==='function') switchPage('daily'); }catch(e){}
          setTimeout(function(){ try{ window.__nnDaily.open(dd); }catch(e){} }, 200);
          return;
        }
        try{ if(typeof switchPage==='function') switchPage(m.page); }catch(e){}
        setTimeout(function(){
          try{
            var kn2=window.KnowledgeNotes;
            var n=(kn2.data[t]||[]).find(function(x){ return x.id===id; });
            if(n) n.mtime=Date.now();
            kn2.activeIds[t]=id; kn2.save();
            kn2.renderSidebar(t); kn2.renderEditor(t);
          }catch(e){}
        }, 120);
      };
    });
  }

  /* 기록 통계 — 이번 달 · 올해 · 전체 */
  function renderStats(all){
    var el=$d('ddStats'); if(!el) return;
    var now=new Date(), y=now.getFullYear(), m=now.getMonth();
    var mo=0, yr=0;
    (all||[]).forEach(function(n){
      if(!n.mtime) return;
      var d=new Date(n.mtime);
      if(d.getFullYear()===y){
        yr++;
        if(d.getMonth()===m) mo++;
      }
    });
    var total=(all||[]).length;
    el.innerHTML='<span class="dds-item"><b>'+mo+'</b><i>개</i><span class="dds-lb">이번 달</span></span>'
      + '<span class="dds-div"></span>'
      + '<span class="dds-item"><b>'+yr+'</b><i>개</i><span class="dds-lb">올해</span></span>'
      + '<span class="dds-div"></span>'
      + '<span class="dds-item"><b>'+total+'</b><i>개</i><span class="dds-lb">전체</span></span>';
  }

  /* ── 초기화 ── */
  function boot(){
    var add=$d('ddAddBtn');
    if(add) add.onclick=function(){ openDdayModal(null); };
    renderBriefing(); renderDday(); renderRecent();
    fetchEarnings(); setInterval(fetchEarnings, 6*3600000);
    setInterval(renderBriefing, 300000);   /* 5분 */
    setInterval(renderDday, 3600000);      /* 1시간 (자정 넘어감 대비) */
    setInterval(renderRecent, 60000);      /* 1분 */
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
})();

/* ══════════ THESIS — 논지 아카이브 (태그 분류 · 출처 중심) ══════════ */
window.ThesisApp = (function(){
  var TAG_KEY='nn_thesis_tags_v1', FILT_KEY='nn_thesis_filter_v1';
  var DEFAULT_TAGS=['거시·현금','코인·스테이블','부동산','개별 종목','시장 구조'];
  var filter='__all';

  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function KN(){ return window.KnowledgeNotes; }
  function list(){ var k=KN(); if(!k) return []; k.data.thesis=k.data.thesis||[]; return k.data.thesis; }
  function byId(id){ return list().find(function(n){ return n.id===id; })||null; }

  function tags(){
    try{ var s=localStorage.getItem(TAG_KEY); if(s){ var a=JSON.parse(s); if(Array.isArray(a)&&a.length) return a; } }catch(e){}
    return DEFAULT_TAGS.slice();
  }
  function saveTags(a){ try{ localStorage.setItem(TAG_KEY, JSON.stringify(a)); }catch(e){} }
  function loadFilter(){ try{ return localStorage.getItem(FILT_KEY)||'__all'; }catch(e){ return '__all'; } }
  function saveFilter(v){ try{ localStorage.setItem(FILT_KEY, v); }catch(e){} }

  function plain(html){
    var d=document.createElement('div'); d.innerHTML=String(html||'');
    d.querySelectorAll('.nn-props,.np-note,script,style').forEach(function(x){ x.remove(); });
    return (d.textContent||'').replace(/\s+/g,' ').trim();
  }
  function ago(ts){
    if(!ts) return '';
    var s=Math.floor((Date.now()-ts)/1000);
    if(s<60) return '방금';
    if(s<3600) return Math.floor(s/60)+'분 전';
    if(s<86400) return Math.floor(s/3600)+'시간 전';
    var d=Math.floor(s/86400);
    if(d<7) return d+'일 전';
    if(d<35) return Math.floor(d/7)+'주 전';
    return Math.floor(d/30)+'개월 전';
  }
  function mtime(n){ return n.mtime || n.ctime || 0; }

  /* ── 좌측 태그 패널 ── */
  function renderTags(){
    var host=document.getElementById('thTagBox'); if(!host) return;
    var L=list(), T=tags();
    var starN=L.filter(function(n){ return n.star; }).length;
    var cnt=function(v){ return v>0 ? '<span>'+v+'</span>' : ''; };
    var h='<div class="th-tg'+(filter==='__all'?' on':'')+'" data-t="__all">전체'+cnt(L.length)+'</div>'
      +'<div class="th-tg'+(filter==='__star'?' on':'')+'" data-t="__star">⭐ 중요'+cnt(starN)+'</div>'
      +'<div class="th-tsep"></div><div class="th-tlabel">주제</div>';
    T.forEach(function(t){
      var c=L.filter(function(n){ return (n.tags||[]).indexOf(t)>=0; }).length;
      h+='<div class="th-tg'+(filter===t?' on':'')+'" data-t="'+esc(t)+'">'+esc(t)+cnt(c)+'</div>';
    });
    var un=L.filter(function(n){ return !(n.tags||[]).length; }).length;
    if(un) h+='<div class="th-tg'+(filter==='__none'?' on':'')+'" data-t="__none">미분류'+cnt(un)+'</div>';
    h+='<button type="button" class="th-tedit" id="thTagEdit">주제 편집</button>';
    host.innerHTML=h;
    host.querySelectorAll('.th-tg').forEach(function(b){
      b.onclick=function(){ filter=b.getAttribute('data-t'); saveFilter(filter); renderTags(); renderCards(); };
    });
    var te=host.querySelector('#thTagEdit'); if(te) te.onclick=openTagEdit;
  }

  /* ── 카드 목록 ── */
  function filtered(){
    var L=list().slice();
    if(filter==='__star') L=L.filter(function(n){ return n.star; });
    else if(filter==='__none') L=L.filter(function(n){ return !(n.tags||[]).length; });
    else if(filter!=='__all') L=L.filter(function(n){ return (n.tags||[]).indexOf(filter)>=0; });
    L.sort(function(a,b){ return mtime(b)-mtime(a); });
    return L;
  }
  function renderCards(){
    var head=document.getElementById('thListHead'), host=document.getElementById('thCards');
    if(!host) return;
    var L=filtered();
    if(head){
      var lb = filter==='__all'?'전체':(filter==='__star'?'중요':(filter==='__none'?'미분류':filter));
      var srcN=0; L.forEach(function(n){ srcN+=(n.sources||[]).length; });
      head.innerHTML='<div class="th-lh-l"><span class="th-lh-t">'+esc(lb)+'</span>'
        +'<span class="th-lh-n">'+L.length+'</span>'
        +(srcN?'<span class="th-lh-sep"></span><span class="th-lh-src">출처 '+srcN+'</span>':'')+'</div>'
        +'<span class="th-lh-s">최근 수정순</span>';
    }
    if(!L.length){
      host.innerHTML='<div class="th-empty"><div class="th-e-i">🧭</div>'
        +'<b>'+(filter==='__all'?'아직 정리한 글이 없습니다':'이 주제에 해당하는 글이 없습니다')+'</b>'
        +'<p>책·뉴스·영상을 보고 든 생각을 정리해 두면,<br>나중에 판단의 근거를 되짚어볼 수 있습니다.</p>'
        +'<button type="button" class="th-e-btn" onclick="ThesisApp.create()">첫 글 쓰기</button></div>';
      return;
    }
    host.innerHTML=L.map(function(n,i){
      var tg=(n.tags||[]).map(function(t){ return '<span class="th-ctag">'+esc(t)+'</span>'; }).join('');
      var sym=(n.symbols||'').trim();
      var body=plain(n.content).slice(0,110);
      var src=(n.sources||[]).length;
      var idx=('0'+(i+1)).slice(-2);
      return '<div class="th-card'+(n.star?' starred':'')+'" data-id="'+n.id+'">'
        +'<span class="th-c-num">'+idx+'</span>'
        +'<div class="th-c-in">'
        +'<div class="th-c-top">'+(tg||'<span class="th-ctag none">미분류</span>')
        +(sym?'<span class="th-csym">'+esc(sym)+'</span>':'')
        +'<button type="button" class="th-cstar'+(n.star?' on':'')+'" data-id="'+n.id+'" title="중요 표시">'+(n.star?'★':'☆')+'</button></div>'
        +'<div class="th-c-title">'+((window.__nnIsShared&&window.__nnIsShared(n.id))?'<span class="th-c-share" title="공유 중">🔗</span>':'')+esc(n.title||'제목 없는 글')+'</div>'
        +(body?'<div class="th-c-body">'+esc(body)+'</div>':'')
        +'<div class="th-c-foot">'+(src?'<span class="th-cf-i src">'+src+'개의 출처</span>':'<span class="th-cf-i dim">출처 없음</span>')
        +'<span class="th-cf-i">'+ago(mtime(n))+'</span>'
        +'<button type="button" class="th-cdel" data-id="'+n.id+'" title="삭제">✕</button></div>'
        +'</div></div>';
    }).join('');
    host.querySelectorAll('.th-card').forEach(function(c){
      c.onclick=function(e){
        if(e.target.closest('.th-cstar')||e.target.closest('.th-cdel')) return;
        open(c.getAttribute('data-id'));
      };
    });
    host.querySelectorAll('.th-cstar').forEach(function(b){
      b.onclick=function(e){ e.stopPropagation();
        var n=byId(b.getAttribute('data-id')); if(!n) return;
        n.star=!n.star; KN().save(); renderTags(); renderCards();
      };
    });
    host.querySelectorAll('.th-cdel').forEach(function(b){
      b.onclick=function(e){ e.stopPropagation();
        var id=b.getAttribute('data-id'), n=byId(id); if(!n) return;
        var run=function(){
          var L2=list(), i=L2.findIndex(function(x){ return x.id===id; });
          if(i<0) return;
          var backup=L2[i]; L2.splice(i,1); KN().save(); renderTags(); renderCards();
          if(window.__nnToast) window.__nnToast('글을 삭제했습니다',{kind:'del',undo:function(){
            list().splice(Math.min(i,list().length),0,backup); KN().save(); renderTags(); renderCards();
          }});
        };
        if(window.__nnConfirm) window.__nnConfirm({
          title:'"'+(n.title||'제목 없는 글')+'"를 삭제할까요?',
          msg:'삭제 후에도 잠시 동안은 되돌리기로 복구할 수 있습니다.',
          ok:'삭제', onOk:run
        });
        else run();
      };
    });
  }

  /* ── 주제(태그) 편집 ── */
  function openTagEdit(){
    var prev=document.getElementById('thTagOv'); if(prev) prev.remove();
    var ov=document.createElement('div'); ov.id='thTagOv'; ov.className='hub-modal-ov';
    function rows(){
      return tags().map(function(t,i){
        return '<div class="th-trow"><input class="hm-in th-tin" data-i="'+i+'" value="'+esc(t)+'">'
          +'<button type="button" class="th-trm" data-i="'+i+'">✕</button></div>';
      }).join('');
    }
    ov.innerHTML='<div class="hub-modal" style="width:360px"><div class="hm-title">주제 편집</div>'
      +'<div class="th-trows" id="thTrows">'+rows()+'</div>'
      +'<button type="button" class="th-tadd" id="thTadd">+ 주제 추가</button>'
      +'<div class="ddm-hint">주제를 지워도 글은 남습니다. 해당 글은 미분류로 이동합니다.</div>'
      +'<div class="hm-btns"><button type="button" class="hm-btn hm-cancel">취소</button>'
      +'<button type="button" class="hm-btn hm-save">저장</button></div></div>';
    document.body.appendChild(ov);
    var box=ov.querySelector('#thTrows');
    function bind(){
      box.querySelectorAll('.th-trm').forEach(function(b){
        b.onclick=function(){ b.closest('.th-trow').remove(); };
      });
    }
    bind();
    ov.querySelector('#thTadd').onclick=function(){
      var d=document.createElement('div'); d.className='th-trow';
      d.innerHTML='<input class="hm-in th-tin" value=""><button type="button" class="th-trm">✕</button>';
      box.appendChild(d); bind(); d.querySelector('input').focus();
    };
    function close(){ ov.classList.remove('show'); setTimeout(function(){ if(ov.parentNode) ov.remove(); },200); }
    ov.querySelector('.hm-cancel').onclick=close;
    ov.querySelector('.hm-save').onclick=function(){
      var next=[], seen={};
      box.querySelectorAll('.th-tin').forEach(function(i){
        var v=(i.value||'').trim();
        if(v && !seen[v]){ seen[v]=1; next.push(v); }
      });
      if(!next.length) next=DEFAULT_TAGS.slice();
      saveTags(next);
      list().forEach(function(n){ n.tags=(n.tags||[]).filter(function(t){ return next.indexOf(t)>=0; }); });
      KN().save();
      if(filter!=='__all'&&filter!=='__star'&&filter!=='__none'&&next.indexOf(filter)<0){ filter='__all'; saveFilter(filter); }
      close(); renderTags(); renderCards();
    };
    ov.onclick=function(e){ if(e.target===ov) close(); };
    requestAnimationFrame(function(){ ov.classList.add('show'); });
  }

  /* ── 출처 패널 (에디터 상단) ── */
  function srcPanel(n){
    var wrap=document.createElement('div'); wrap.className='th-srcbox';
    function paint(){
      var S=n.sources||[];
      wrap.innerHTML='<div class="th-sb-h"><span class="th-sb-t">📚 근거가 된 출처 <b>'+S.length+'</b></span>'
        +'<button type="button" class="th-sb-add">+ 출처 추가</button></div>'
        +(S.length?'<div class="th-sb-l">'+S.map(function(x,i){
            var t=esc(x.title||x.url||'');
            return '<div class="th-sb-i">'+(x.url?'<a href="'+esc(x.url)+'" target="_blank" rel="noopener">'+t+'</a>':'<span>'+t+'</span>')
              +(x.note?'<i>'+esc(x.note)+'</i>':'')
              +'<button type="button" class="th-sb-rm" data-i="'+i+'">✕</button></div>';
          }).join('')+'</div>'
          :'<div class="th-sb-e">읽은 책·본 영상·기사 링크를 남겨두면 나중에 근거를 되짚기 쉽습니다.</div>');
      wrap.querySelector('.th-sb-add').onclick=function(){ addSrc(n, paint); };
      wrap.querySelectorAll('.th-sb-rm').forEach(function(b){
        b.onclick=function(){ (n.sources||[]).splice(parseInt(b.getAttribute('data-i'),10),1); KN().save(); paint(); };
      });
    }
    paint();
    return wrap;
  }
  function addSrc(n, done){
    var prev=document.getElementById('thSrcOv'); if(prev) prev.remove();
    var ov=document.createElement('div'); ov.id='thSrcOv'; ov.className='hub-modal-ov';
    ov.innerHTML='<div class="hub-modal" style="width:380px"><div class="hm-title">출처 추가</div>'
      +'<label class="hm-lb">제목</label><input class="hm-in" id="thSrcT" placeholder="예: 팬딩 · 유동성 축소 국면 정리" autocomplete="off">'
      +'<label class="hm-lb" style="margin-top:10px">링크 <span class="hm-hint">(선택)</span></label>'
      +'<input class="hm-in" id="thSrcU" placeholder="https://" autocomplete="off" spellcheck="false">'
      +'<label class="hm-lb" style="margin-top:10px">한 줄 메모 <span class="hm-hint">(선택)</span></label>'
      +'<input class="hm-in" id="thSrcN" placeholder="예: 3장 · 현금의 기회비용" autocomplete="off">'
      +'<div class="hm-btns"><button type="button" class="hm-btn hm-cancel">취소</button>'
      +'<button type="button" class="hm-btn hm-save">추가</button></div></div>';
    document.body.appendChild(ov);
    var t=ov.querySelector('#thSrcT'), u=ov.querySelector('#thSrcU'), m=ov.querySelector('#thSrcN');
    function close(){ ov.classList.remove('show'); setTimeout(function(){ if(ov.parentNode) ov.remove(); },200); }
    function ok(){
      var tv=(t.value||'').trim(); if(!tv){ t.focus(); return; }
      var uv=(u.value||'').trim();
      if(uv){
        if(/^\s*javascript:/i.test(uv)||/^\s*data:/i.test(uv)){ u.focus(); return; }
        if(!/^https?:\/\//i.test(uv)) uv='https://'+uv;
      }
      n.sources=n.sources||[];
      n.sources.push({title:tv, url:uv, note:(m.value||'').trim()});
      n.mtime=Date.now(); KN().save(); close(); if(done) done();
    }
    ov.querySelector('.hm-cancel').onclick=close;
    ov.querySelector('.hm-save').onclick=ok;
    ov.onclick=function(e){ if(e.target===ov) close(); };
    ov.addEventListener('keydown', function(e){ if(e.key==='Escape'){e.preventDefault();close();} if(e.key==='Enter'){e.preventDefault();ok();} });
    requestAnimationFrame(function(){ ov.classList.add('show'); t.focus(); });
  }

  /* ── 태그·종목 선택 바 ── */
  function metaBar(n){
    var wrap=document.createElement('div'); wrap.className='th-meta';
    function paint(){
      var T=tags(), cur=n.tags||[];
      wrap.innerHTML='<div class="th-m-r"><span class="th-m-k">주제</span><div class="th-m-tags">'
        +T.map(function(t){ return '<button type="button" class="th-mt'+(cur.indexOf(t)>=0?' on':'')+'" data-t="'+esc(t)+'">'+esc(t)+'</button>'; }).join('')
        +'</div></div>'
        +'<div class="th-m-r"><span class="th-m-k">관련 종목</span>'
        +'<input class="th-m-in" id="thSym" placeholder="예: $SPY · 현금비중 (선택)" value="'+esc(n.symbols||'')+'"></div>';
      wrap.querySelectorAll('.th-mt').forEach(function(b){
        b.onclick=function(){
          var t=b.getAttribute('data-t'); n.tags=n.tags||[];
          var i=n.tags.indexOf(t);
          if(i>=0) n.tags.splice(i,1); else n.tags.push(t);
          n.mtime=Date.now(); KN().save(); paint();
        };
      });
      var si=wrap.querySelector('#thSym');
      if(si) si.onchange=function(){ n.symbols=si.value.trim(); n.mtime=Date.now(); KN().save(); };
    }
    paint();
    return wrap;
  }

  /* ── 열기 / 닫기 ── */
  /* ── 편집 화면 좌측 패널: 이 글의 정보 + 다른 글로 바로 이동 ── */
  function renderEditorSide(cur){
    var host=document.querySelector('.th-esidebar');
    if(!host) return;
    var k=KN(); if(!k) return;
    var all=(k.data.thesis||[]).slice().sort(function(a,b){ return mtime(b)-mtime(a); });

    /* 본문에서 글자 수 계산 */
    var tmp=document.createElement('div');
    tmp.innerHTML=cur.content||'';
    var chars=(tmp.textContent||'').replace(/\s+/g,'').length;
    var srcN=(cur.sources||[]).length;
    var tags=(cur.tags||[]);

    var h='<div class="thes-side">';
    h+='<button type="button" class="thes-new" id="thesNew">＋ 새 글 쓰기</button>';
    h+='<div class="thes-s-sec">'
      +'<div class="thes-s-t">이 글</div>'
      +'<div class="thes-stat"><span>글자 수</span><b>'+chars.toLocaleString()+'</b></div>'
      +'<div class="thes-stat"><span>출처</span><b>'+srcN+'</b></div>'
      +'<div class="thes-stat"><span>수정</span><b>'+ago(mtime(cur))+'</b></div>'
      +'</div>';

    h+='<div class="thes-s-sec"><div class="thes-s-t">주제</div>'
      + (tags.length
          ? '<div class="thes-tags">'+tags.map(function(t){ return '<span class="thes-tag">'+esc(t)+'</span>'; }).join('')+'</div>'
          : '<div class="thes-empty">아래 본문 위쪽에서 주제를 고를 수 있어요.</div>')
      + '</div>';

    var others=all.filter(function(x){ return x.id!==cur.id; }).slice(0,14);
    h+='<div class="thes-s-sec thes-s-grow"><div class="thes-s-t">다른 글 <i>'+all.length+'</i></div>';
    if(!others.length){
      h+='<div class="thes-empty">아직 다른 글이 없습니다.</div>';
    } else {
      h+='<div class="thes-list">'+others.map(function(x){
        return '<button type="button" class="thes-item" data-id="'+x.id+'">'
          +'<span class="thes-i-t">'+esc(x.title||'제목 없는 글')+'</span>'
          +'<span class="thes-i-m">'+((x.sources||[]).length?((x.sources||[]).length+'개 출처'):'출처 없음')+'</span>'
          +'</button>';
      }).join('')+'</div>';
    }
    h+='</div>';

    h+='</div>';
    host.innerHTML=h;

    host.querySelectorAll('.thes-item').forEach(function(b){
      b.onclick=function(){ open(b.getAttribute('data-id')); };
    });
    var nb=host.querySelector('#thesNew');
    if(nb) nb.onclick=function(){ create(); };
  }

  /* quiet: 열려 있는 글을 새 내용으로 다시 그리기만 한다 — 열어 본 때를 안 찍고, 저장도 안 하고, 자리도 그대로 (§0-BT) */
  function open(id, quiet){
    var k=KN(); if(!k) return;
    var n=byId(id); if(!n) return;
    if(quiet!==true){
      n.mtime=Date.now();
      k.activeIds.thesis=id; k.save();
    }
    k.renderEditor('thesis');
    var wrap=document.getElementById('thWrap');
    var layout=document.getElementById('thesis-editor-layout');
    if(wrap) wrap.style.display='none';
    if(layout) layout.classList.add('editing');
    renderEditorSide(n);
    setTimeout(function(){
      try{
        var main=document.getElementById('thesis-editor-main');
        if(!main || !window.__nnRelPanel || !window.__nnRel) return;
        var old=main.querySelector('.rl-panel'); if(old) old.remove();
        var area=main.querySelector('.editor-scroll-area') || main;
        var panel=window.__nnRelPanel(window.__nnRel.makeRef('note','thesis', n.id));
        /* 다른 탭과 같이 본문 위쪽에 둔다 (제목·메타 다음) */
        var after=area.querySelector('.th-srcbox') || area.querySelector('.th-tagbox')
               || area.querySelector('.editor-toolbar') || null;
        if(after && after.nextSibling) area.insertBefore(panel, after.nextSibling);
        else if(after) area.appendChild(panel);
        else area.insertBefore(panel, area.firstChild);
      }catch(e){}
    }, 80);
    var main=document.getElementById('thesis-editor-main');
    if(main){
      var back=main.querySelector('.editor-back-btn');
      if(back){ back.innerHTML='\u2190 \uBAA9\uB85D\uC73C\uB85C'; back.onclick=function(){ close(); }; }
      var shb=main.querySelector('.editor-share-btn');
      if(shb) shb.onclick=function(){ if(window.__nnShareOpen) window.__nnShareOpen(n, 'THESIS \u00B7 \uC0DD\uAC01\uC758 \uAE30\uB85D'); };
      var sa=main.querySelector('.editor-scroll-area');
      if(sa){
        var body=sa.querySelector('[contenteditable="true"]');
        var mb=metaBar(n), sb=srcPanel(n);
        if(body){ sa.insertBefore(mb, body); sa.insertBefore(sb, body); }
        else { sa.appendChild(mb); sa.appendChild(sb); }
      }
    }
    if(quiet!==true) try{ window.scrollTo(0,0); }catch(e){}
  }
  function close(){
    var k=KN(); if(k){ k.activeIds.thesis=null; k.save(); }
    var layout=document.getElementById('thesis-editor-layout');
    if(layout) layout.classList.remove('editing');
    var main=document.getElementById('thesis-editor-main');
    if(main) main.innerHTML='';
    var wrap=document.getElementById('thWrap');
    if(wrap) wrap.style.display='';
    renderTags(); renderCards();
  }

  function create(){
    var k=KN(); if(!k) return;
    var n={ id:'note_'+Date.now(), title:'제목 없는 글', content:'', date:k._nowStr?k._nowStr():'',
            tags: (filter!=='__all'&&filter!=='__star'&&filter!=='__none')?[filter]:[],
            sources:[], symbols:'', star:false, ctime:Date.now(), mtime:Date.now() };
    list().unshift(n); k.save();
    open(n.id);
    setTimeout(function(){
      var sa=document.querySelector('#thesis-editor-main .editor-scroll-area');
      if(!sa) return;
      var t=sa.firstElementChild;
      if(t && t.focus){ t.focus();
        try{ var r=document.createRange(); r.selectNodeContents(t); var sel=window.getSelection(); sel.removeAllRanges(); sel.addRange(r); }catch(e){}
      }
    },90);
  }

  function render(){
    filter=loadFilter();
    var k=KN(); if(k) k.data.thesis=k.data.thesis||[];
    var layout=document.getElementById('thesis-editor-layout');
    var wrap=document.getElementById('thWrap');
    if(layout && !layout.classList.contains('editing')){
      if(wrap) wrap.style.display='';
      var main=document.getElementById('thesis-editor-main'); if(main) main.innerHTML='';
    }
    renderTags(); renderCards();
  }

  return { render:render, create:create, open:open, repaint:function(id){ open(id, true); }, close:close, renderList:function(){ renderTags(); renderCards(); } };
})();

/* ══════════ 배경 표시 방식 — 첫 화면만(홈) / 계속 보임 ══════════ */
(function(){
  var el=null, raf=0;
  function ensure(){
    el=document.getElementById('nnScrollBg');
    if(!el && document.body){
      el=document.createElement('div');
      el.id='nnScrollBg';
      document.body.appendChild(el);
    }
    return el;
  }
  function heroMode(){ return document.documentElement.classList.contains('nn-bgmode-hero'); }
  function homeActive(){
    var h=document.getElementById('page-home');
    return !!(h && h.classList.contains('active'));
  }
  function keepOnTop(e){
    var nx=e.nextElementSibling;
    while(nx){
      if(nx.classList && nx.classList.contains('nn-bg-layer')){
        try{ e.parentNode.appendChild(e); }catch(x){}
        return;
      }
      nx=nx.nextElementSibling;
    }
  }
  function update(){
    raf=0;
    var e=ensure(); if(!e) return;
    /* 홈 화면 + 첫화면만 모드에서만 동작 — 다른 탭은 기존처럼 배경 고정 */
    var lit = heroMode() && homeActive();
    try{ document.documentElement.classList.toggle('nn-lightsurface', lit); }catch(x){}
    if(!lit){ e.style.setProperty('display','none','important'); return; }
    keepOnTop(e);
    var hero=document.querySelector('#page-home .hero');
    var start = hero ? (hero.offsetTop + hero.offsetHeight) : (window.innerHeight||800);
    var docH = Math.max(
      document.documentElement.scrollHeight || 0,
      document.body ? document.body.scrollHeight : 0
    );
    var h = docH - start;
    if(h < 0) h = 0;
    /* body>div{height:auto!important} 패치 방어 — 인라인 !important 로 치수 고정 */
    e.style.setProperty('display','block','important');
    e.style.setProperty('position','absolute','important');
    e.style.setProperty('left','0','important');
    e.style.setProperty('width','100%','important');
    e.style.setProperty('z-index','-1','important');
    e.style.setProperty('top', start + 'px', 'important');
    e.style.setProperty('height', h + 'px', 'important');
    e.style.setProperty('min-height', h + 'px', 'important');
    e.style.setProperty('max-height','none','important');
  }
  function onEvt(){ if(!raf) raf=requestAnimationFrame(update); }
  window.__bgScrollUpdate=update;
  function boot(){
    ensure(); update();
    window.addEventListener('scroll', onEvt, {passive:true});
    window.addEventListener('resize', onEvt, {passive:true});
    window.addEventListener('load', onEvt);
    /* 콘텐츠 높이 변화(위젯 로딩 등) 대응 */
    setInterval(update, 1500);
  }
  (function ready(){
    if(document.body){ boot(); return; }
    setTimeout(ready, 40);
  })();
})();

/* ══════════════════════════════════════════════════════════════════════
   붙여넣기 자동 임베드 — 노션처럼 동영상 주소를 넣으면 화면이 뜬다
   지원: YouTube · Vimeo · 네이버TV
   그 외 주소는 건드리지 않고 그대로 둔다.
   ══════════════════════════════════════════════════════════════════════ */
(function(){
  if(window.__nnEmbedReady) return;
  window.__nnEmbedReady = true;

  function parse(url){
    url = String(url || '').trim();
    if(!/^https?:\/\//i.test(url)) return null;
    var m;
    /* YouTube */
    m = url.match(/(?:youtube\.com\/(?:watch\?[^#]*\bv=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{6,})/i);
    if(m) return { kind:'youtube', src:'https://www.youtube.com/embed/' + m[1], ratio:56.25 };
    /* Vimeo */
    m = url.match(/vimeo\.com\/(?:video\/)?(\d{6,})/i);
    if(m) return { kind:'vimeo', src:'https://player.vimeo.com/video/' + m[1], ratio:56.25 };
    /* 네이버TV */
    m = url.match(/tv\.naver\.com\/v\/(\d+)/i);
    if(m) return { kind:'navertv', src:'https://tv.naver.com/embed/' + m[1], ratio:56.25 };
    return null;
  }
  window.__nnParseEmbed = parse;

  function build(info){
    var wrap = document.createElement('div');
    wrap.className = 'nn-embed';
    wrap.setAttribute('contenteditable', 'false');
    wrap.innerHTML =
        '<div class="nn-embed-box" style="padding-bottom:' + info.ratio + '%">'
      +   '<iframe src="' + info.src + '" frameborder="0" loading="lazy" '
      +     'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" '
      +     'allowfullscreen></iframe>'
      + '</div>';
    return wrap;
  }
  window.__nnBuildEmbed = build;

  /* 편집 영역에 붙여넣기 감시 — 한 번만 등록 */
  document.addEventListener('paste', function(e){
    try{
      var body = e.target && e.target.closest && e.target.closest('[contenteditable="true"]');
      if(!body) return;
      var txt = (e.clipboardData || window.clipboardData);
      if(!txt) return;
      var url = (txt.getData('text/plain') || '').trim();
      if(!url || /\s/.test(url)) return;          /* 여러 줄·문장은 대상 아님 */
      var info = parse(url);
      if(!info) return;                            /* 알 수 없는 주소는 그대로 */

      e.preventDefault();
      var node = build(info);
      var sel = window.getSelection();
      if(sel && sel.rangeCount){
        var r = sel.getRangeAt(0);
        r.deleteContents();
        r.insertNode(node);
        /* 임베드 뒤에 빈 줄을 만들어 계속 쓸 수 있게 */
        var after = document.createElement('div');
        after.innerHTML = '<br>';
        if(node.nextSibling) node.parentNode.insertBefore(after, node.nextSibling);
        else node.parentNode.appendChild(after);
        var nr = document.createRange();
        nr.setStart(after, 0); nr.collapse(true);
        sel.removeAllRanges(); sel.addRange(nr);
      } else {
        body.appendChild(node);
      }
      body.dispatchEvent(new Event('input', {bubbles:true}));
      if(window.__nnToast) window.__nnToast('\u2713 ' +
        (info.kind === 'youtube' ? '유튜브' : info.kind === 'vimeo' ? 'Vimeo' : '네이버TV') + ' 영상을 넣었습니다');
    }catch(err){}
  }, true);
})();

/* ══════════ 예시 노트 제목 통일 ══════════
   시드는 한 번만 돌기 때문에, 이미 만들어진 노트의 제목은 바뀌지 않는다.
   [예시] 표기가 빠진 기본 제공 노트를 찾아 붙여 준다. */
(function(){
  var FIX = [
    { type:'books',     id:'p_seed_lynch', title:'[예시] 전설로 떠나는 월가의 영웅' },
    { type:'economics', id:'p_seed_econ',  title:'[예시] 72의 법칙' },
    { type:'media',     id:'p_seed_media', title:'[예시] TERAFAB — 사상 최대 반도체 팹' }
  ];
  function run(){
    try{
      var k = window.KnowledgeNotes;
      if(!k || !k.data) return false;
      var n = 0;
      FIX.forEach(function(f){
        var arr = k.data[f.type] || [];
        for(var i=0;i<arr.length;i++){
          if(arr[i].id !== f.id) continue;
          if(String(arr[i].title||'').indexOf('[예시]') === 0) break;
          arr[i].title = f.title;
          n++;
          break;
        }
      });
      if(n){
        k.save();
        FIX.forEach(function(f){ try{ k.renderSidebar(f.type); }catch(e){} });
      }
      return true;
    }catch(e){ return false; }
  }
  var tries = 0;
  (function wait(){
    if(run()) return;
    if(++tries > 40) return;
    setTimeout(wait, 300);
  })();
})();

/* ══════════ 홈 → 매크로 관심종목 바로가기 ══════════ */
/* 관심 종목 — 탭을 옮기지 않고 홈에서 바로 펼쳐 본다.
   매크로 탭까지 스크롤로 데려가는 방식은 위젯 로딩 때문에
   위치가 계속 밀려 체감이 나빴다. 목적은 '지금 뭘 보고 있는지'를
   확인하는 것이므로, 홈에서 바로 보여 주는 편이 빠르고 정확하다. */
window.__nnGoWatchlist = function(){
  try{
    var prev = document.getElementById('wlPeek');
    if(prev){ prev.remove(); return; }        /* 다시 누르면 닫힘 */

    var list = [];
    try{ list = JSON.parse(localStorage.getItem('nn_watchlist_v1') || '[]'); }catch(e){}

    var memo = {};
    try{ memo = JSON.parse(localStorage.getItem('nn_wl_memo_v1') || '{}'); }catch(e){}

    function esc(x){ return String(x==null?'':x)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

    var box = document.createElement('div');
    box.id = 'wlPeek'; box.className = 'wl-peek';

    var h = '<div class="wlp-head">'
      + '<span class="wlp-t">관심 종목</span>'
      + '<span class="wlp-n">' + list.length + '</span>'
      + '<span class="wlp-tag">간략 보기</span>'
      + '<button type="button" class="wlp-go">매크로 탭에서 보기 →</button>'
      + '<button type="button" class="wlp-x">✕</button>'
      + '</div>';

    if(!list.length){
      h += '<div class="wlp-empty">아직 등록한 관심 종목이 없습니다.<br>'
         + '매크로 탭에서 지켜볼 종목을 추가해 보세요.</div>';
    } else {
      h += '<div class="wlp-list">' + list.slice(0, 24).map(function(it){
        var sym = String(it.sym || it.tk || '');
        var tk = sym.replace(/^.*:/, '');
        var mm = memo[sym] || memo[tk] || '';
        /* 코스피 종목은 코드(005930)만 남아 무슨 회사인지 알 수 없다.
           저장된 이름이나 보유 목록에서 한글명을 찾아 함께 보여 준다. */
        var nm = it.nm || it.name || it.label || '';
        if(!nm){
          try{
            var H = window.HOLDINGS || [];
            for(var q=0;q<H.length;q++){
              if(String(H[q].tk).toUpperCase() === tk.toUpperCase()){ nm = H[q].nm || ''; break; }
            }
          }catch(e){}
        }
        if(!nm){
          /* 매크로 탭이 시세를 받아올 때 저장해 둔 종목명 */
          try{
            var NM = JSON.parse(localStorage.getItem('nn_wl_names_v1') || '{}');
            nm = NM[sym] || NM[tk] || '';
          }catch(e){}
        }
        if(!nm){
          try{
            var TK = JSON.parse(localStorage.getItem('nn_ticker_v1') || '{}');
            nm = TK[sym] || TK[tk] || '';
          }catch(e){}
        }
        var isCode = /^\d{6}$/.test(tk);
        return '<div class="wlp-i">'
          + '<span class="wlp-tk">' + esc(nm && isCode ? nm : tk) + '</span>'
          + ((nm && isCode) ? '<span class="wlp-nm">' + esc(tk) + '</span>'
              : (nm ? '<span class="wlp-nm">' + esc(nm) + '</span>' : ''))
          + (mm ? '<span class="wlp-memo">' + esc(mm) + '</span>' : '')
          + '</div>';
      }).join('') + '</div>';
      if(list.length > 24) h += '<div class="wlp-more">외 ' + (list.length - 24) + '종목</div>';
      if(list.some(function(it){ return /^\d{6}$/.test(String(it.sym||'').replace(/^.*:/,'')); })
         && !localStorage.getItem('nn_wl_names_v1')){
        h += '<div class="wlp-hint">종목명은 매크로 탭을 한 번 열어 시세를 불러오면 표시됩니다.</div>';
      }
      h += '<div class="wlp-note">종목명과 메모만 보여 드립니다. '
         + '<b>시세·차트·수익률</b>은 매크로 탭 <b>맨 위</b>의 '
         + '“나의 관심종목 · MY WATCHLIST” 카드에서 확인하세요.</div>';
    }
    box.innerHTML = h;

    /* 브리핑 카드 '안쪽'에 넣는다 — 지표 알약 바로 아래 */
    var pills = document.getElementById('ddPills');
    var brief = document.getElementById('ddBrief');
    if(pills && pills.parentNode) pills.parentNode.insertBefore(box, pills.nextSibling);
    else if(brief) brief.appendChild(box);
    else document.body.appendChild(box);

    box.querySelector('.wlp-x').onclick = function(){ box.remove(); };
    box.querySelector('.wlp-go').onclick = function(){
      box.remove();
      if(typeof switchPage === 'function') switchPage('macro');
      if(window.__nnToast) window.__nnToast('매크로 탭 맨 위 “나의 관심종목” 카드에서 시세를 볼 수 있어요');
    };
    requestAnimationFrame(function(){ box.classList.add('show'); });
  }catch(e){}
};



/* ══════════════════════════════════════════════════════════════════════
   저장 공간 여유 확보 — IndexedDB 백업 계층

   localStorage 는 약 5MB 로 제한된다. 주 3개씩 기록하면 5년쯤에
   3/4가 차고, 10년이면 넘친다.
   IndexedDB 는 디스크 여유의 상당 부분(보통 수 GB)을 쓸 수 있으므로,
   본문이 큰 기록을 이쪽으로 옮겨 숨통을 틔운다.

   원칙: 기존 동작을 바꾸지 않는다.
   - 평소에는 지금처럼 localStorage 를 그대로 쓴다
   - 용량이 70%를 넘으면, 큰 데이터를 IndexedDB 로 옮기고
     localStorage 에는 '어디에 있는지'만 남긴다
   ══════════════════════════════════════════════════════════════════════ */
(function(){
  if(window.__nnBigStore) return;

  var DB='nn_bigstore', STORE='blobs', db=null;

  function open(){
    return new Promise(function(res, rej){
      if(db) return res(db);
      if(!window.indexedDB) return rej(new Error('IndexedDB 없음'));
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function(){
        var d = r.result;
        if(!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE);
      };
      r.onsuccess = function(){ db = r.result; res(db); };
      r.onerror = function(){ rej(r.error); };
    });
  }
  function put(key, val){
    return open().then(function(d){
      return new Promise(function(res, rej){
        var tx = d.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(val, key);
        tx.oncomplete = function(){ res(true); };
        tx.onerror = function(){ rej(tx.error); };
      });
    });
  }
  function get(key){
    return open().then(function(d){
      return new Promise(function(res, rej){
        var tx = d.transaction(STORE, 'readonly');
        var q = tx.objectStore(STORE).get(key);
        q.onsuccess = function(){ res(q.result); };
        q.onerror = function(){ rej(q.error); };
      });
    });
  }

  /* 쓸 수 있는 공간이 얼마나 되는지 */
  function quota(){
    if(navigator.storage && navigator.storage.estimate){
      return navigator.storage.estimate().then(function(e){
        return { usage:e.usage||0, quota:e.quota||0 };
      });
    }
    return Promise.resolve(null);
  }

  window.__nnBigStore = { put:put, get:get, quota:quota, open:open };

  /* 용량 여유를 조회해 알려 주는 함수 — 설정 화면 등에서 쓴다 */
  window.__nnStorageDetail = function(){
    var local = 0;
    try{
      for(var i=0;i<localStorage.length;i++){
        var k = localStorage.key(i); if(!k) continue;
        local += (k.length + (localStorage.getItem(k)||'').length) * 2;
      }
    }catch(e){}
    return quota().then(function(q){
      return {
        localUsed: local,
        localLimit: 5*1024*1024,
        localPct: Math.round(local / (5*1024*1024) * 100),
        diskQuota: q ? q.quota : null,
        diskUsage: q ? q.usage : null
      };
    });
  };

  /* 브라우저가 저장소를 임의로 비우지 않도록 요청 (지원 시) */
  try{
    if(navigator.storage && navigator.storage.persist){
      navigator.storage.persisted().then(function(ok){
        if(!ok) navigator.storage.persist();
      });
    }
  }catch(e){}
})();

/* ══════════ 편집 툴바 고정 상태 감지 ══════════
   sticky로 위에 붙는 순간에만 그림자를 준다.
   붙지 않았을 때도 그림자가 있으면 공중에 뜬 것처럼 보여 어색하다. */
(function(){
  var raf = 0;
  function check(){
    raf = 0;
    document.querySelectorAll('.editor-toolbar.tb-sticky').forEach(function(tb){
      try{
        var cs = window.getComputedStyle(tb);
        var top = parseFloat(cs.top);
        if(!isFinite(top)) top = (window.innerWidth <= 760 ? 52 : 58);
        var stuck = tb.getBoundingClientRect().top <= top + 1;
        tb.classList.toggle('is-stuck', stuck);
      }catch(e){}
    });
  }
  function onScroll(){ if(!raf) raf = requestAnimationFrame(check); }
  window.addEventListener('scroll', onScroll, {passive:true});
  window.addEventListener('resize', onScroll, {passive:true});
  setInterval(check, 900);   /* 편집 화면이 새로 그려질 때도 반영 */
})();

/* ══════════ 저장 공간 안전장치 ══════════
   localStorage.setItem 을 한 겹 감싸 다음을 보장한다.
   ① 한도 초과로 저장이 실패하면 사용자에게 반드시 알린다
      (기존 코드는 79곳 전부 try/catch로 실패를 조용히 삼키고 있었다)
   ② 80%를 넘기면 미리 경고해 백업·정리를 유도한다
   기존 호출부는 한 줄도 고치지 않는다. */
(function(){
  if(window.__nnStorageGuard) return;
  window.__nnStorageGuard = true;

  var LIMIT = 5*1024*1024;
  var WARN_AT = 0.80;
  var lastFail = 0, warnedThisSession = false;

  var raw;
  try{ raw = localStorage.setItem.bind(localStorage); }catch(e){ return; }

  function used(){
    var t=0;
    try{
      for(var i=0;i<localStorage.length;i++){
        var k=localStorage.key(i); if(!k) continue;
        t += (k.length + (localStorage.getItem(k)||'').length) * 2;
      }
    }catch(e){}
    return t;
  }
  function fmt(b){ return b>=1048576 ? (b/1048576).toFixed(2)+'MB' : Math.round(b/1024)+'KB'; }

  function notifyFail(){
    var now = Date.now();
    if(now - lastFail < 8000) return;   /* 연속 실패 시 도배 방지 */
    lastFail = now;
    var msg = '저장 공간이 가득 차 기록이 저장되지 않았습니다 · 백업 후 정리해 주세요';
    if(window.__nnToast) window.__nnToast(msg, {kind:'del'});
    else { try{ alert(msg); }catch(e){} }
  }

  function maybeWarn(){
    if(warnedThisSession) return;
    var u = used();
    if(u < LIMIT*WARN_AT) return;
    warnedThisSession = true;
    if(window.__nnToast){
      window.__nnToast('저장 공간 ' + fmt(u) + ' / 5MB · 곧 가득 찹니다. 백업을 권합니다', {kind:'del'});
    }
  }

  var sinceCheck = 0;
  localStorage.setItem = function(k, v){
    try{
      raw(k, v);
    }catch(e){
      var quota = (e && (e.name==='QuotaExceededError'
                      || e.name==='NS_ERROR_DOM_QUOTA_REACHED'
                      || e.code===22 || e.code===1014));
      if(quota) notifyFail();
      throw e;   /* 기존 동작을 바꾸지 않도록 그대로 다시 던진다 */
    }
    /* 매번 전체를 재는 건 무거우므로 20회에 한 번만 점검 */
    if(++sinceCheck >= 20){ sinceCheck = 0; maybeWarn(); }
  };

  /* 진입 직후 한 번 점검 */
  setTimeout(maybeWarn, 3000);

  /* 수동 점검용 */
  window.__nnStorageCheck = function(){
    var u = used(), p = u/LIMIT*100;
    return { used:u, limit:LIMIT, pct:p, text:fmt(u)+' / 5MB',
             level:(p>=90?'danger':p>=WARN_AT*100?'warn':'ok') };
  };
})();

/* ══════════ 사용자 탭 — 추가 · 삭제 · 기본 탭 숨기기 ══════════ */
(function(){
  var TABS_KEY='nn_custom_tabs_v1', HIDE_KEY='nn_hidden_tabs_v1';
  /* 기본 탭 — BOOKS·LEXICON·MEDIA·ECONOMICS 는 NOTES 한 탭으로 합쳐졌다.
     숨기기는 네비 버튼 단위라 여기도 합친 이름으로 둔다. */
  var BUILTIN=[
    {k:'notes',     lb:'NOTES'},
    {k:'thesis',    lb:'THESIS'}
  ];
  var PALETTE=[
    '#c9a96e','#d4b483','#e0a94a','#d99b5f','#c98f6b',
    '#e0709c','#d4779b','#c96f8a','#b5698f','#d48fa8',
    '#7fa8d4','#6f96c9','#5b8fd4','#8fb4e0','#7bc0d4',
    '#8fb98f','#6fb08a','#5cae94','#8fc9c9','#a3c98f',
    '#b28ad4','#9b8ad4','#8f9fd4','#a88fc9','#c98fd4',
    '#d49a7f','#c98a6f','#d4c98f','#b9b06f','#9ba8b5'
  ];

  function esc(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function loadTabs(){ try{ var a=JSON.parse(localStorage.getItem(TABS_KEY)); return Array.isArray(a)?a:[]; }catch(e){ return []; } }
  function saveTabs(a){ try{ localStorage.setItem(TABS_KEY, JSON.stringify(a)); }catch(e){} }
  function loadHidden(){ try{ var a=JSON.parse(localStorage.getItem(HIDE_KEY)); return Array.isArray(a)?a:[]; }catch(e){ return []; } }
  function saveHidden(a){ try{ localStorage.setItem(HIDE_KEY, JSON.stringify(a)); }catch(e){} }
  function KN(){ return window.KnowledgeNotes; }
  window.__nnCustomTabs=loadTabs;

  /* ── 페이지 DOM 생성 (기존 지식 탭과 동일한 구조) ── */
  function ensurePage(t){
    if(document.getElementById('page-'+t.id)) return;
    var host=document.getElementById('page-lexicon');
    if(!host || !host.parentNode) return;
    var d=document.createElement('div');
    d.className='page'; d.id='page-'+t.id;
    d.innerHTML=
      '<div style="padding:30px 2.5rem 4rem;max-width:1200px;margin:0 auto;position:relative">'
      + '<div class="ct-eyebrow" style="color:'+esc(t.color)+'">'+esc((t.name||'').toUpperCase())+'</div>'
      + '<h1 class="ct-title">'+esc(t.name||'새 탭')+'</h1>'
      + '<p class="ct-sub">My Own Archive</p>'
      + '<div class="cove-line" style="max-width:520px;margin-top:18px;margin-bottom:8px;background:linear-gradient(90deg,'+esc(t.color)+',transparent)"></div>'
      + '<p class="hold-desc">내가 직접 만든 기록 공간입니다.<br/>좌측에서 페이지를 추가해 자유롭게 정리하세요.</p>'
      + '<div class="editor-layout books-board" id="'+t.id+'-editor-layout">'
      +   '<div class="editor-sidebar"><div id="'+t.id+'-sidebar-list" class="editor-sidebar-list"></div></div>'
      +   '<div class="editor-main" id="'+t.id+'-editor-main">'
      +     '<button class="editor-back-btn" onclick="KnowledgeNotes.closeEditor(\''+t.id+'\')">← 목록으로</button>'
      +     '<div class="editor-placeholder">좌측 패널에서 페이지를 추가하거나<br/>기록해 둔 내용을 선택해 편집하세요.</div>'
      +   '</div>'
      + '</div></div>';
    host.parentNode.insertBefore(d, host.nextSibling);
    /* 저장소 자리 마련 */
    var k=KN();
    if(k){
      if(!k.data[t.id]) k.data[t.id]=[];
      if(k.groups && !k.groups[t.id]) k.groups[t.id]=[];
      if(k.activeIds && k.activeIds[t.id]===undefined) k.activeIds[t.id]=null;
    }
  }

  /* ── 네비 메뉴 다시 그리기 ── */
  function renderNav(){
    var dd=document.querySelector('.ng-knowledge .nav-dropdown');
    if(!dd) return;
    var hidden=loadHidden(), tabs=loadTabs();
    BUILTIN.forEach(function(b){
      var btn=dd.querySelector('#nav-'+b.k);
      if(btn) btn.style.display = hidden.indexOf(b.k)>=0 ? 'none' : '';
    });
    dd.querySelectorAll('.ct-navbtn').forEach(function(n){ n.remove(); });
    tabs.forEach(function(t){
      var b=document.createElement('button');
      b.className='nbtn ct-navbtn'; b.id='nav-'+t.id; b.type='button';
      b.innerHTML=esc((t.name||'').toUpperCase())+'<div class="sh"></div>';
      b.style.color=t.color;
      b.onclick=function(){ if(typeof switchPage==='function') switchPage(t.id); };
      dd.appendChild(b);
    });
    var mg=dd.querySelector('.ct-manage');
    if(!mg){
      mg=document.createElement('button');
      mg.className='nbtn ct-manage'; mg.type='button';
      mg.innerHTML='＋ 탭 관리<div class="sh"></div>';
      mg.onclick=function(e){ e.stopPropagation(); openManager(); };
      dd.appendChild(mg);
    } else { dd.appendChild(mg); }
  }

  function applyAll(){
    loadTabs().forEach(ensurePage);
    renderNav();
  }
  window.__nnTabsApply=applyAll;

  /* ── 관리 창 ── */
  function openManager(){
    var prev=document.getElementById('ctOv'); if(prev) prev.remove();
    var ov=document.createElement('div'); ov.id='ctOv'; ov.className='hub-modal-ov';
    ov.innerHTML='<div class="hub-modal ct-modal"><div class="hm-title">탭 관리</div>'
      +'<div class="ct-hint">내 기록 공간을 새로 만들거나, 쓰지 않는 기본 탭을 메뉴에서 숨길 수 있습니다.</div>'
      +'<div class="ct-body" id="ctBody"></div>'
      +'<div class="hm-btns"><button type="button" class="hm-btn hm-save" id="ctDone">완료</button></div></div>';
    document.body.appendChild(ov);
    var body=ov.querySelector('#ctBody');
    function close(){ ov.classList.remove('show'); setTimeout(function(){ if(ov.parentNode) ov.remove(); },200); }
    ov.querySelector('#ctDone').onclick=close;
    ov.onclick=function(e){ if(e.target===ov) close(); };
    ov.addEventListener('keydown', function(e){ if(e.key==='Escape'){ e.preventDefault(); close(); } });

    function paint(){
      var tabs=loadTabs(), hidden=loadHidden(), k=KN();
      var h='<div class="ct-sec"><div class="ct-sec-t">내가 만든 탭</div>';
      if(!tabs.length){
        h+='<div class="ct-empty">아직 없습니다. 아래에서 만들어 보세요.</div>';
      } else {
        h+=tabs.map(function(t,i){
          var n=(k && k.data[t.id]) ? k.data[t.id].length : 0;
          return '<div class="ct-row"><span class="ct-dot" style="background:'+esc(t.color)+'"></span>'
            +'<span class="ct-nm">'+esc(t.name)+'</span>'
            +'<span class="ct-n">'+n+'개</span>'
            +'<button type="button" class="ct-x" data-del="'+i+'">삭제</button></div>';
        }).join('');
      }
      h+='<button type="button" class="ct-add" id="ctAdd">＋ 새 탭 만들기</button></div>';

      h+='<div class="ct-sec"><div class="ct-sec-t">기본 탭 표시</div>';
      h+=BUILTIN.map(function(b){
        var off=hidden.indexOf(b.k)>=0;
        var n=(k && k.data[b.k]) ? k.data[b.k].length : 0;
        return '<div class="ct-row"><span class="ct-nm">'+b.lb+'</span>'
          +'<span class="ct-n">'+n+'개</span>'
          +'<button type="button" class="ct-toggle'+(off?'':' on')+'" data-hide="'+b.k+'">'
          +(off?'숨김':'표시')+'</button></div>';
      }).join('');
      h+='<div class="ct-note">숨겨도 기록은 그대로 남습니다. 언제든 다시 표시할 수 있어요.</div></div>';
      body.innerHTML=h;
      bind();
    }

    function bind(){
      var addB=body.querySelector('#ctAdd');
      if(addB) addB.onclick=function(){ openAdd(paint); };
      body.querySelectorAll('[data-del]').forEach(function(b){
        b.onclick=function(){
          var i=parseInt(b.getAttribute('data-del'),10);
          var tabs=loadTabs(), t=tabs[i]; if(!t) return;
          var k=KN(); var n=(k && k.data[t.id]) ? k.data[t.id].length : 0;
          var run=function(){
            var a=loadTabs(); a.splice(i,1); saveTabs(a);
            try{
              if(k){ delete k.data[t.id]; if(k.groups) delete k.groups[t.id]; k.save(); }
            }catch(e){}
            /* 지우려는 탭이 지금 열려 있는지는 화면을 없애기 '전에' 확인해야 한다.
               (예전에는 없앤 뒤에 확인해서 항상 '아니오'가 됐고, 빈 화면이 남았다) */
            var pg=document.getElementById('page-'+t.id);
            var wasOpen=!!(pg && pg.classList.contains('active'));
            if(wasOpen && typeof switchPage==='function') switchPage('home');
            if(pg) pg.remove();
            renderNav(); paint();
            if(window.__nnToast) window.__nnToast('"'+t.name+'" 탭을 삭제했습니다',{kind:'del'});
          };
          if(window.__nnConfirm) window.__nnConfirm({
            title:'"'+t.name+'" 탭을 삭제할까요?',
            msg: n ? ('안에 기록된 '+n+'개의 페이지도 함께 지워집니다. 되돌릴 수 없습니다.') : '되돌릴 수 없습니다.',
            ok:'삭제', onOk:run
          });
          else run();
        };
      });
      body.querySelectorAll('[data-hide]').forEach(function(b){
        b.onclick=function(){
          var k2=b.getAttribute('data-hide');
          var hid=loadHidden(), i=hid.indexOf(k2);
          if(i>=0) hid.splice(i,1); else hid.push(k2);
          saveHidden(hid); renderNav(); paint();
          if(i<0 && document.querySelector('#page-'+k2+'.active') && typeof switchPage==='function') switchPage('home');
        };
      });
    }
    paint();
    requestAnimationFrame(function(){ ov.classList.add('show'); });
  }
  window.__nnTabManager=openManager;

  /* ── 새 탭 만들기 ── */
  function openAdd(after){
    var prev=document.getElementById('ctAddOv'); if(prev) prev.remove();
    var ov=document.createElement('div'); ov.id='ctAddOv'; ov.className='hub-modal-ov';
    ov.innerHTML='<div class="hub-modal ct-add-modal"><div class="hm-title">새 탭 만들기</div>'
      +'<label class="hm-lb">이름</label>'
      +'<input class="hm-in" id="ctName" placeholder="예: 아이디어 · 여행 기록" maxlength="14" autocomplete="off">'
      +'<label class="hm-lb" style="margin-top:14px">탭 색</label>'
      +'<div class="ct-colors" id="ctColors"></div>'
      +'<div class="hm-btns"><button type="button" class="hm-btn hm-cancel">취소</button>'
      +'<button type="button" class="hm-btn hm-save">만들기</button></div></div>';
    document.body.appendChild(ov);
    function close(){ ov.classList.remove('show'); setTimeout(function(){ if(ov.parentNode) ov.remove(); },200); }
    ov.querySelector('.hm-cancel').onclick=close;
    ov.onclick=function(e){ if(e.target===ov) close(); };

    var pickedColor=PALETTE[0];
    var cb=ov.querySelector('#ctColors');
    cb.innerHTML=PALETTE.map(function(c,i){ return '<button type="button" class="ct-c'+(i===0?' sel':'')+'" data-c="'+c+'" style="background:'+c+'"></button>'; }).join('');
    cb.querySelectorAll('.ct-c').forEach(function(b){
      b.onclick=function(){ cb.querySelectorAll('.ct-c').forEach(function(o){ o.classList.remove('sel'); });
        b.classList.add('sel'); pickedColor=b.getAttribute('data-c'); };
    });

    ov.querySelector('.hm-save').onclick=function(){
      var nm=(ov.querySelector('#ctName').value||'').trim();
      if(!nm){ if(window.__nnToast) window.__nnToast('탭 이름을 입력해 주세요',{kind:'del'}); return; }
      var tabs=loadTabs();
      if(tabs.length>=8){ if(window.__nnToast) window.__nnToast('탭은 최대 8개까지 만들 수 있습니다',{kind:'del'}); return; }
      if(tabs.some(function(x){ return x.name===nm; })){ if(window.__nnToast) window.__nnToast('같은 이름의 탭이 이미 있습니다',{kind:'del'}); return; }
      var t={ id:'ct_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),
              name:nm, color:pickedColor, createdAt:Date.now() };
      tabs.push(t); saveTabs(tabs);
      ensurePage(t); renderNav();
      try{ var k=KN(); if(k) k.save(); }catch(e){}
      close();
      if(after) after();
      if(window.__nnToast) window.__nnToast('✓ "'+nm+'" 탭을 만들었습니다');
    };
    requestAnimationFrame(function(){ ov.classList.add('show'); });
  }

  (function ready(){
    if(document.getElementById('page-lexicon') && window.KnowledgeNotes){ applyAll(); return; }
    if(document.body && document.readyState!=='loading'){ setTimeout(ready, 150); return; }
    setTimeout(ready, 120);
  })();
})();

/* ══════════ MACRO 연동 카드 — 필요할 때만 펼치기 ══════════ */
(function(){
  function boot(){
    var cards=document.querySelectorAll('.mp-card');
    if(!cards.length){ setTimeout(boot, 200); return; }
    cards.forEach(function(c){
      var face=c.querySelector('.mp-card-face');
      if(!face || face.__b) return;
      face.__b=1;
      face.onclick=function(){
        var wasOpen=c.classList.contains('open');
        document.querySelectorAll('.mp-card.open').forEach(function(o){ o.classList.remove('open'); });
        if(!wasOpen){
          c.classList.add('open');
          var inp=c.querySelector('.key-input');
          if(inp) setTimeout(function(){ try{ inp.focus(); }catch(e){} }, 220);
        }
      };
    });
    /* 아직 설정되지 않은 카드를 하나만 펼쳐 둔다 */
    var first=null;
    cards.forEach(function(c){
      var b=c.querySelector('.mp-c-badge');
      if(b && !/미입력/.test(b.textContent||'')) b.classList.add('on');
      if(!first && b && /미입력/.test(b.textContent||'')) first=c;
    });
    if(first) first.classList.add('open');
  }
  (function ready(){
    if(document.querySelector('.mp-card')){ boot(); return; }
    if(document.body && document.readyState!=='loading'){ boot(); return; }
    setTimeout(ready, 80);
  })();
})();

/* ══════════ 잘린 글자 자동 말풍선 ══════════
   말줄임(…)으로 잘린 요소에 마우스를 올리면 전체 내용을 보여준다.
   실제로 잘렸을 때만 뜨므로, 짧은 글에는 아무 일도 일어나지 않는다. */
(function(){
  var SEL = ['.note-group-name','.page-title-text','.bq-t','.mc-name','.mc-fund',
    '.news-title','.wl-name','.wl-sr-name','.sh-note b','.shv-toc-i','.sb-r-i b',
    '.po-lb','.ddm-txt b','.ddm-txt i','.ddi-t','.ddn-t','.ddn-s','.mc-ev-t',
    '.cmdk-t','.cmdk-sub','.tk-nm','.tk-sy','.mp-tick','.mp-name','.dvu-n',
    '.sb-biz','.intel-item-link','.nnd-pv-u','.media-link-ph span',
    '.thes-i-t','.page-item-title','.th-c-title','.mi-name','.rds-name','.rds-desc',
    '.fav-i-t','.ref-chip b','.comp-name'].join(',');

  var tip=null, hideT=0;
  function el(){
    if(tip && tip.parentNode) return tip;
    tip=document.createElement('div');
    tip.className='nn-eltip';
    document.body.appendChild(tip);
    return tip;
  }
  function isClipped(n){
    if(!n) return false;
    /* 가로 말줄임 또는 여러 줄 자르기(-webkit-line-clamp) 모두 감지 */
    return (n.scrollWidth - n.clientWidth > 1) || (n.scrollHeight - n.clientHeight > 1);
  }
  function show(n, forced){
    var txt=(forced || n.getAttribute('data-full') || n.textContent || '').trim();
    if(!txt) return;
    var t=el();
    t.textContent=txt;
    t.classList.add('show');
    var r=n.getBoundingClientRect();
    /* 먼저 그려서 크기를 잰 뒤 화면 안으로 밀어 넣는다 */
    t.style.left='0px'; t.style.top='-9999px';
    var w=t.offsetWidth, h=t.offsetHeight;
    var left=r.left + r.width/2 - w/2;
    left=Math.max(8, Math.min(left, window.innerWidth - w - 8));
    var top=r.bottom + 8;
    if(top + h > window.innerHeight - 8) top = r.top - h - 8;
    t.style.left=left+'px';
    t.style.top=Math.max(8, top)+'px';
  }
  function hide(){
    if(tip) tip.classList.remove('show');
  }
  document.addEventListener('mouseover', function(e){
    if(!e.target || !e.target.closest) return;
    /* 1) data-tip 이 붙은 요소는 설명을 그대로 보여준다 (툴바 버튼 등) */
    var tp=e.target.closest('[data-tip]');
    if(tp){
      clearTimeout(hideT);
      show(tp, tp.getAttribute('data-tip'));
      return;
    }
    /* 2) 말줄임으로 잘린 요소는 전체 내용을 보여준다 */
    var n=e.target.closest(SEL);
    if(!n){ return; }
    if(!isClipped(n)){ hide(); return; }
    clearTimeout(hideT);
    show(n);
  }, true);
  document.addEventListener('mouseout', function(e){
    if(!e.target || !e.target.closest) return;
    if(!e.target.closest('[data-tip]') && !e.target.closest(SEL)) return;
    clearTimeout(hideT);
    hideT=setTimeout(hide, 60);
  }, true);
  window.addEventListener('scroll', hide, {passive:true});
  window.addEventListener('resize', hide, {passive:true});
})();

/* ══════════ 네비 공유 버튼 ══════════ */
(function(){
  function boot(){
    var sb=document.getElementById('shareNavBtn');
    if(sb) sb.onclick=function(e){ e.stopPropagation(); if(window.__nnShareBulk) window.__nnShareBulk(); };
  }
  (function ready(){
    if(document.getElementById('shareNavBtn')){ boot(); return; }
    if(document.body && document.readyState!=='loading'){ boot(); return; }
    setTimeout(ready, 40);
  })();
})();

/* ══════════ 아카이브 공유 — 버튼 · 모달 · 읽기 전용 뷰어 ══════════ */
(function(){
  var MAP_KEY='nn_share_map_v1';   /* noteId → shareId */

  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function loadMap(){ try{ var o=JSON.parse(localStorage.getItem(MAP_KEY)); return (o&&typeof o==='object')?o:{}; }catch(e){ return {}; } }
  function saveMap(o){ try{ localStorage.setItem(MAP_KEY, JSON.stringify(o)); }catch(e){} }
  function api(){ return window.__nnShareApi || null; }
  function linkFor(id){ return location.origin + location.pathname + '?share=' + id; }

  /* 공유 내용에서 편집 전용 요소 제거 */
  function sanitize(html){
    var d=document.createElement('div');
    d.innerHTML=String(html||'');
    d.querySelectorAll('script,style,iframe,object,embed').forEach(function(x){ x.remove(); });
    d.querySelectorAll('[contenteditable]').forEach(function(x){ x.setAttribute('contenteditable','false'); });
    d.querySelectorAll('[onclick],[onerror],[onload]').forEach(function(x){
      x.removeAttribute('onclick'); x.removeAttribute('onerror'); x.removeAttribute('onload');
    });
    d.querySelectorAll('a[href]').forEach(function(a){
      var h=(a.getAttribute('href')||'').trim();
      if(/^\s*(javascript|data):/i.test(h)) a.removeAttribute('href');
      else { a.setAttribute('target','_blank'); a.setAttribute('rel','noopener noreferrer'); }
    });
    return d.innerHTML;
  }

  /* ── 공유 모달 ── */
  function open(note, kindLabel){
    if(!note){ return; }
    var A=api();
    if(!A || !A.ready()){
      if(window.__nnToast) window.__nnToast('공유하려면 먼저 우측 상단에서 로그인해 주세요',{kind:'del'});
      return;
    }
    var prev=document.getElementById('shOv'); if(prev) prev.remove();
    var map=loadMap();
    var existing=map[note.id]||'';

    var ov=document.createElement('div'); ov.id='shOv'; ov.className='hub-modal-ov';
    ov.innerHTML='<div class="hub-modal sh-modal"><div class="hm-title">공유</div>'
      +'<div class="sh-note"><b>'+esc(note.title||'제목 없음')+'</b><i>'+esc(kindLabel||'')+'</i></div>'
      +'<div class="sh-body" id="shBody"></div></div>';
    document.body.appendChild(ov);
    var body=ov.querySelector('#shBody');

    function close(){ ov.classList.remove('show'); setTimeout(function(){ if(ov.parentNode) ov.remove(); },200); }
    ov.onclick=function(e){ if(e.target===ov) close(); };
    ov.addEventListener('keydown', function(e){ if(e.key==='Escape'){ e.preventDefault(); close(); } });

    function paintOff(){
      body.innerHTML='<div class="sh-state"><span class="sh-lock">🔒</span>'
        +'<div><b>나만 볼 수 있음</b><p>링크를 만들면 누구나 이 글을 읽을 수 있습니다. 편집은 불가능하고, 보기만 가능합니다.</p></div></div>'
        +'<div class="hm-btns"><button type="button" class="hm-btn hm-cancel" id="shClose">닫기</button>'
        +'<button type="button" class="hm-btn hm-save" id="shMake">🔗 공유 링크 만들기</button></div>';
      body.querySelector('#shClose').onclick=close;
      body.querySelector('#shMake').onclick=function(){ make(); };
    }
    function paintOn(id){
      var url=linkFor(id);
      body.innerHTML='<div class="sh-state on"><span class="sh-lock">🌐</span>'
        +'<div><b>링크가 있는 누구나 볼 수 있음</b><p>읽기 전용입니다. 링크를 아는 사람만 접근할 수 있어요.</p></div></div>'
        +'<div class="sh-linkrow"><input class="sh-link" id="shLink" readonly value="'+esc(url)+'">'
        +'<button type="button" class="sh-copy" id="shCopy">복사</button></div>'
        +'<div class="sh-actions"><button type="button" class="sh-sub" id="shOpen">↗ 새 탭에서 열기</button>'
        +'<button type="button" class="sh-sub" id="shUpdate">↻ 최신 내용으로 갱신</button></div>'
        +'<div class="hm-btns"><button type="button" class="hm-btn hm-cancel" id="shStop">공유 중지</button>'
        +'<button type="button" class="hm-btn hm-save" id="shDone">완료</button></div>';
      var inp=body.querySelector('#shLink');
      body.querySelector('#shCopy').onclick=function(){
        try{
          if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url);
          else { inp.select(); document.execCommand('copy'); }
          if(window.__nnToast) window.__nnToast('✓ 링크를 복사했습니다');
        }catch(e){ inp.select(); }
      };
      body.querySelector('#shOpen').onclick=function(){ window.open(url,'_blank','noopener'); };
      body.querySelector('#shUpdate').onclick=function(){ make(id, true); };
      body.querySelector('#shDone').onclick=close;
      body.querySelector('#shStop').onclick=function(){
        var run=function(){
          A.revoke(id).then(function(){
            var m=loadMap(); delete m[note.id]; saveMap(m);
            paintOff();
            if(window.__nnToast) window.__nnToast('공유를 중지했습니다',{kind:'del'});
          }).catch(function(err){
            if(window.__nnToast) window.__nnToast('중지 실패: '+((err&&err.message)||''),{kind:'del'});
          });
        };
        if(window.__nnConfirm) window.__nnConfirm({title:'공유를 중지할까요?', msg:'기존 링크로는 더 이상 열람할 수 없게 됩니다.', ok:'중지', onOk:run});
        else run();
      };
    }
    function paintBusy(msg){
      body.innerHTML='<div class="sh-busy">'+esc(msg||'처리 중...')+'</div>';
    }
    function make(id, isUpdate){
      paintBusy(isUpdate?'최신 내용으로 갱신하는 중...':'공유 링크를 만드는 중...');
      A.create({
        id: id||null,
        title: note.title||'제목 없음',
        content: sanitize(note.content),
        kind: kindLabel||'',
        meta: note.date||''
      }).then(function(newId){
        var m=loadMap(); m[note.id]=newId; saveMap(m);
        paintOn(newId);
        if(window.__nnToast) window.__nnToast(isUpdate?'✓ 최신 내용으로 갱신했습니다':'✓ 공유 링크를 만들었습니다');
      }).catch(function(err){
        var msg=(err&&err.message)||'';
        body.innerHTML='<div class="sh-err"><b>공유하지 못했습니다</b><p>'+esc(msg)+'</p>'
          +'<p class="sh-err-h">Firebase 콘솔에서 <code>shares</code> 컬렉션의 보안 규칙을 설정해야 할 수 있습니다.</p></div>'
          +'<div class="hm-btns"><button type="button" class="hm-btn hm-cancel" id="shClose2">닫기</button>'
          +'<button type="button" class="hm-btn hm-save" id="shRetry">다시 시도</button></div>';
        body.querySelector('#shClose2').onclick=close;
        body.querySelector('#shRetry').onclick=function(){ make(id, isUpdate); };
      });
    }

    if(existing) paintOn(existing); else paintOff();
    requestAnimationFrame(function(){ ov.classList.add('show'); });
  }
  window.__nnShareOpen=open;
  window.__nnIsShared=function(noteId){ if(!noteId) return false; return !!loadMap()[noteId]; };
  window.__nnSharedCount=function(){ return Object.keys(loadMap()).length; };


  /* ══════════ 일괄 공유 — 탭 전체 · 사이트 전체 ══════════ */
  var BULK_KEY='nn_share_bulk_v1';   /* scope → shareId */
  function loadBulk(){ try{ var o=JSON.parse(localStorage.getItem(BULK_KEY)); return (o&&typeof o==='object')?o:{}; }catch(e){ return {}; } }
  function saveBulk(o){ try{ localStorage.setItem(BULK_KEY, JSON.stringify(o)); }catch(e){} }

  var TABS=[
    {k:'books',     lb:'BOOKS · 독서 기록'},
    {k:'lexicon',   lb:'LEXICON · 용어 사전'},
    {k:'media',     lb:'MEDIA · 미디어 인사이트'},
    {k:'economics', lb:'ECONOMICS · 경제 지식'},
    {k:'thesis',    lb:'THESIS · 생각의 기록'}
  ];
  function KN(){ return window.KnowledgeNotes; }
  function groupName(type, gid){
    try{
      var g=(KN().groups && KN().groups[type])||[];
      var f=g.find(function(x){ return x.id===gid; });
      return f ? String(f.name||'') : '';
    }catch(e){ return ''; }
  }
  function collect(type){
    var k=KN(); if(!k || !k.data || !k.data[type]) return [];
    return k.data[type].map(function(n){
      return {
        title: String(n.title||'제목 없음').slice(0,300),
        content: sanitize(n.content),
        group: groupName(type, n.groupId),
        date: String(n.date||'')
      };
    });
  }
  function bytesOf(obj){
    try{ return new Blob([JSON.stringify(obj)]).size; }
    catch(e){ return JSON.stringify(obj).length; }
  }
  function fmtSize(b){
    if(b<1024) return b+'B';
    if(b<1024*1024) return (b/1024).toFixed(0)+'KB';
    return (b/1024/1024).toFixed(2)+'MB';
  }

  function openBulk(){
    var A=api();
    if(!A || !A.ready()){
      if(window.__nnToast) window.__nnToast('공유하려면 먼저 우측 상단에서 로그인해 주세요',{kind:'del'});
      return;
    }
    var prev=document.getElementById('sbOv'); if(prev) prev.remove();
    var ov=document.createElement('div'); ov.id='sbOv'; ov.className='hub-modal-ov';
    ov.innerHTML='<div class="hub-modal sb-modal"><div class="hm-title">모아서 공유</div>'
      +'<div class="sb-hint">여러 글을 하나의 링크로 묶어 공유합니다. 받는 사람은 목차에서 글을 골라 읽을 수 있어요.</div>'
      +'<div class="sb-body" id="sbBody"></div>'
      +'<div class="hm-btns"><button type="button" class="hm-btn hm-save" id="sbDone">완료</button></div></div>';
    document.body.appendChild(ov);
    var body=ov.querySelector('#sbBody');
    function close(){ ov.classList.remove('show'); setTimeout(function(){ if(ov.parentNode) ov.remove(); },200); }
    ov.querySelector('#sbDone').onclick=close;
    ov.onclick=function(e){ if(e.target===ov) close(); };
    ov.addEventListener('keydown', function(e){ if(e.key==='Escape'){ e.preventDefault(); close(); } });

    function paint(){
      var bulk=loadBulk();
      var rows=TABS.map(function(t){
        var n=collect(t.k).length;
        var sid=bulk[t.k]||'';
        return row(t.k, t.lb, n+'개의 글', sid, n===0);
      }).join('');
      var allN=0; TABS.forEach(function(t){ allN+=collect(t.k).length; });
      var sidAll=bulk['__all']||'';
      body.innerHTML='<div class="sb-grp-t">탭 전체</div>'+rows
        +'<div class="sb-grp-t" style="margin-top:14px">사이트 전체</div>'
        +row('__all', '📚 모든 아카이브', allN+'개의 글 · 5개 탭', sidAll, allN===0);
      bind();
    }
    function row(key, lb, sub, sid, empty){
      return '<div class="sb-row'+(sid?' on':'')+'" data-k="'+key+'">'
        +'<div class="sb-r-i"><b>'+esc(lb)+'</b><i>'+esc(sub)+'</i></div>'
        +(sid
          ? '<button type="button" class="sb-b copy" data-a="copy" data-k="'+key+'">링크 복사</button>'
            +'<button type="button" class="sb-b up" data-a="up" data-k="'+key+'" title="최신 내용으로 갱신">↻</button>'
            +'<button type="button" class="sb-b stop" data-a="stop" data-k="'+key+'" title="공유 중지">✕</button>'
          : '<button type="button" class="sb-b make" data-a="make" data-k="'+key+'"'+(empty?' disabled':'')+'>'+(empty?'글 없음':'링크 만들기')+'</button>')
        +'</div>';
    }
    function bind(){
      body.querySelectorAll('.sb-b').forEach(function(b){
        b.onclick=function(){
          var k=b.getAttribute('data-k'), a=b.getAttribute('data-a');
          if(a==='make') make(k, false);
          else if(a==='up') make(k, true);
          else if(a==='copy'){
            var url=linkFor(loadBulk()[k]);
            try{
              if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url);
              if(window.__nnToast) window.__nnToast('✓ 링크를 복사했습니다 · '+url.slice(0,46)+'…');
            }catch(e){}
          }
          else if(a==='stop'){
            var run=function(){
              api().revoke(loadBulk()[k]).then(function(){
                var m=loadBulk(); delete m[k]; saveBulk(m); paint();
                if(window.__nnToast) window.__nnToast('공유를 중지했습니다',{kind:'del'});
              }).catch(function(err){
                if(window.__nnToast) window.__nnToast('중지 실패: '+((err&&err.message)||''),{kind:'del'});
              });
            };
            if(window.__nnConfirm) window.__nnConfirm({title:'공유를 중지할까요?', msg:'기존 링크로는 더 이상 열람할 수 없게 됩니다.', ok:'중지', onOk:run});
            else run();
          }
        };
      });
    }
    function make(key, isUpdate){
      var pages=[], title='', kind='';
      if(key==='__all'){
        TABS.forEach(function(t){
          collect(t.k).forEach(function(pg){ pg.tab=t.lb.split(' · ')[0]; pages.push(pg); });
        });
        title='전체 아카이브'; kind='NEWNORMAL · 전체';
      } else {
        var t=TABS.find(function(x){ return x.k===key; });
        pages=collect(key);
        pages.forEach(function(pg){ pg.tab=t.lb.split(' · ')[0]; });
        title=t.lb.split(' · ')[1]||t.lb; kind=t.lb;
      }
      if(!pages.length){ if(window.__nnToast) window.__nnToast('공유할 글이 없습니다',{kind:'del'}); return; }

      var size=bytesOf(pages);
      if(size > 900000){
        if(window.__nnToast) window.__nnToast('내용이 너무 큽니다 ('+fmtSize(size)+') · 탭별로 나눠 공유해 주세요',{kind:'del'});
        return;
      }
      body.innerHTML='<div class="sh-busy">'+(isUpdate?'최신 내용으로 갱신하는 중':'링크를 만드는 중')+'... ('+pages.length+'개 · '+fmtSize(size)+')</div>';
      api().create({
        id: isUpdate ? loadBulk()[key] : null,
        title: title, kind: kind, pages: pages, meta: pages.length+'개의 글'
      }).then(function(id){
        var m=loadBulk(); m[key]=id; saveBulk(m); paint();
        if(window.__nnToast) window.__nnToast(isUpdate?'✓ 갱신했습니다':'✓ 공유 링크를 만들었습니다 ('+pages.length+'개)');
      }).catch(function(err){
        paint();
        if(window.__nnToast) window.__nnToast('공유 실패: '+((err&&err.message)||''),{kind:'del'});
      });
    }
    paint();
    requestAnimationFrame(function(){ ov.classList.add('show'); });
  }
  window.__nnShareBulk=openBulk;

  /* ── 읽기 전용 뷰어 (?share=xxx) ── */
  function viewerId(){
    try{
      var m=/[?&]share=([A-Za-z0-9_-]{4,64})/.exec(location.search||'');
      return m?m[1]:'';
    }catch(e){ return ''; }
  }
  function showViewer(id){
    var ov=document.createElement('div'); ov.id='shViewer'; ov.className='sh-viewer';
    ov.innerHTML='<div class="shv-inner"><div class="shv-load">아카이브를 불러오는 중...</div></div>';
    document.body.appendChild(ov);
    document.documentElement.style.overflow='hidden';

    function bail(msg){
      ov.querySelector('.shv-inner').innerHTML='<div class="shv-err"><div class="shv-e-i">🔗</div>'
        +'<b>'+esc(msg)+'</b><p>링크가 만료되었거나 공유가 중지되었을 수 있습니다.</p>'
        +'<button type="button" class="shv-home" id="shvHome">NEWNORMAL 둘러보기</button></div>';
      var hb=ov.querySelector('#shvHome');
      if(hb) hb.onclick=function(){ location.href=location.origin+location.pathname; };
    }
    function head(d){
      return '<div class="shv-head"><span class="shv-brand">NEWNORMAL</span>'
        +(d.kind?'<span class="shv-kind">'+esc(d.kind)+'</span>':'')
        +'<button type="button" class="shv-x" id="shvX" title="닫기">✕</button></div>';
    }
    function metaLine(d, extra){
      return '<div class="shv-meta">'+(d.author?esc(d.author)+'님의 아카이브':'공유된 아카이브')
        +(d.createdAt?' · '+esc(String(d.createdAt).slice(0,10).replace(/-/g,'.')):'')
        +(extra?' · '+esc(extra):'')+'</div>';
    }
    function foot(){
      return '<div class="shv-foot"><span>읽기 전용으로 공유된 문서입니다</span>'
        +'<button type="button" class="shv-home" id="shvHome2">NEWNORMAL 둘러보기</button></div>';
    }
    function wire(){
      var x=ov.querySelector('#shvX');
      if(x) x.onclick=function(){ location.href=location.origin+location.pathname; };
      var h2=ov.querySelector('#shvHome2');
      if(h2) h2.onclick=function(){ location.href=location.origin+location.pathname; };
    }
    function draw(d){
      if(d.pages && d.pages.length){ drawCollection(d); return; }
      ov.querySelector('.shv-inner').innerHTML=
        head(d)
        +'<h1 class="shv-title">'+esc(d.title||'제목 없음')+'</h1>'
        +metaLine(d)
        +'<div class="shv-body">'+sanitize(d.content)+'</div>'
        +foot();
      wire();
    }
    function drawCollection(d){
      var pages=d.pages;
      /* 탭 → 그룹 순으로 묶기 */
      var order=[], byKey={};
      pages.forEach(function(pg, i){
        var key=(pg.tab||'')+'||'+(pg.group||'');
        if(!byKey[key]){ byKey[key]={tab:pg.tab||'', group:pg.group||'', items:[]}; order.push(key); }
        byKey[key].items.push({i:i, title:pg.title||'제목 없음', date:pg.date||''});
      });
      var toc=order.map(function(key){
        var g=byKey[key];
        return '<div class="shv-toc-g"><div class="shv-toc-gt">'
          +(g.tab?'<span class="shv-toc-tab">'+esc(g.tab)+'</span>':'')
          +(g.group?esc(g.group):'')+'</div>'
          + g.items.map(function(it){
              return '<button type="button" class="shv-toc-i" data-i="'+it.i+'">'+esc(it.title)+'</button>';
            }).join('')
          +'</div>';
      }).join('');

      ov.querySelector('.shv-inner').innerHTML=
        head(d)
        +'<h1 class="shv-title">'+esc(d.title||'제목 없음')+'</h1>'
        +metaLine(d, pages.length+'개의 글')
        +'<div class="shv-col"><aside class="shv-toc">'+toc+'</aside>'
        +'<div class="shv-pane" id="shvPane"></div></div>'
        +foot();
      wire();

      function show(idx){
        var pg=pages[idx]; if(!pg) return;
        var pane=ov.querySelector('#shvPane');
        pane.innerHTML='<div class="shv-p-h">'
          +(pg.group?'<span class="shv-p-g">'+esc(pg.group)+'</span>':'')
          +'<h2>'+esc(pg.title||'제목 없음')+'</h2>'
          +(pg.date?'<span class="shv-p-d">'+esc(pg.date)+'</span>':'')+'</div>'
          +'<div class="shv-body">'+sanitize(pg.content)+'</div>';
        ov.querySelectorAll('.shv-toc-i').forEach(function(b){
          b.classList.toggle('on', parseInt(b.getAttribute('data-i'),10)===idx);
        });
        try{ pane.scrollTop=0; }catch(e){}
      }
      ov.querySelectorAll('.shv-toc-i').forEach(function(b){
        b.onclick=function(){ show(parseInt(b.getAttribute('data-i'),10)); };
      });
      show(0);
    }
    function tryFetch(tries){
      var A=api();
      if(!A){
        if(tries>60){ bail('연결하지 못했습니다'); return; }
        setTimeout(function(){ tryFetch(tries+1); }, 200);
        return;
      }
      A.fetch(id).then(function(d){
        if(!d) bail('문서를 찾을 수 없습니다');
        else draw(d);
      }).catch(function(){ bail('문서를 불러오지 못했습니다'); });
    }
    tryFetch(0);
  }

  var vid=viewerId();
  if(vid){
    (function boot(){
      if(document.body){ showViewer(vid); return; }
      setTimeout(boot, 30);
    })();
  }
})();

/* ══════════ 패널 투명도 조절 ══════════ */
(function(){
  var KEY='nn_panel_opacity_v1';

  /* sel: 대상 · rgb: 기존 배경 RGB · def: 기존 알파(디폴트) */
  var PANELS=[
    {g:'홈', k:'ddBrief',  lb:"TODAY'S BRIEFING", sel:'.dd-brief',        rgb:'0,0,0',    def:.55},
    {g:'홈', k:'ddCard',   lb:'퀵 글랜스 · D-DAY · 최근 노트', sel:'.dd-card', rgb:'0,0,0', def:.55},
    {g:'홈', k:'ddmItem',  lb:'퀵 글랜스 바로 가기 칩', sel:'.ddm-item',      rgb:'255,255,255', def:.035},
    /* 2026-11-25: 홀딩스 허브의 검은 바탕은 이제 섹션이 아니라 안쪽 '액자'(.hub-frame)에 그린다 — 같은 값을 액자에도 준다 */
    {g:'홈', k:'hubSec',   lb:'레퍼런스 데스크',   sel:'.hub-section,.hub-section>.hub-frame',         rgb:'0,0,0',    def:.55},
    {g:'홈', k:'cmpSec',   lb:'홀딩스 허브 무대',  sel:'.company-section,.company-section>.hub-frame', rgb:'0,0,0',    def:.55},
    {g:'MACRO', k:'mcCard', lb:'매크로 카드',      sel:'.macro-card',      rgb:'8,8,8',    def:.55},
    {g:'MACRO', k:'mcPanel',lb:'API 설정 패널',   sel:'.macro-panel',     rgb:'26,20,17', def:.55},
    {g:'MACRO', k:'mcGuide',lb:'상세 안내 패널',   sel:'.macro-keyguide',  rgb:'44,28,20', def:.55},
    {g:'ASSETS', k:'asCard',lb:'자산 카드',        sel:'.as-card',         rgb:'16,16,20', def:.55},
    {g:'THESIS', k:'thCard',lb:'글 카드',          sel:'.th-card',         rgb:'0,0,0',    def:.55},
    {g:'THESIS', k:'thTag', lb:'주제 패널',        sel:'.th-tagbox',       rgb:'0,0,0',    def:.55},
    {g:'PORTFOLIO', k:'holdItem', lb:'보유 종목 타일', sel:'.hold-item',   rgb:'30,22,40', def:.55},
    {g:'KNOWLEDGE', k:'edMain', lb:'노트 편집 패널', sel:'.editor-main',   rgb:'255,255,255', def:1},
    {g:'KNOWLEDGE', k:'edSide', lb:'노트 목록 패널', sel:'.editor-sidebar',rgb:'255,255,255', def:.015},
    /* 2026-11-30: 리서치 갈래 패널(꾸준한 복리형 등 4개)과 직접 찾기 도구 — 기본을 거의 불투명하게(nn-research.js v2), 여기서 더 조절 */
    {g:'RESEARCH', k:'rxDoor', lb:'갈래 패널 4개 (꾸준한 복리형 등)', sel:'.rx-door:not(.on)', rgb:'16,18,17', def:.95},
    {g:'RESEARCH', k:'rxTool', lb:'직접 찾기 도구', sel:'.rx-tool', rgb:'16,18,17', def:.93}
  ];

  function load(){
    try{ var s=localStorage.getItem(KEY); if(s){ var o=JSON.parse(s); if(o&&typeof o==='object') return o; } }catch(e){}
    return {};
  }
  function save(o){ try{ localStorage.setItem(KEY, JSON.stringify(o)); }catch(e){} }
  function valOf(p, st){ var v=st[p.k]; return (typeof v==='number' && isFinite(v)) ? v : p.def; }

  function apply(){
    var st=load();
    var css='';
    PANELS.forEach(function(p){
      var v=valOf(p, st);
      if(Math.abs(v-p.def)<0.001) return;         /* 기본값이면 규칙 생략 */
      if(p.rgb==='grad'){
        var lo=Math.max(0, v-0.07);
        css+=p.sel+'{background:linear-gradient(155deg,rgba(28,20,16,'+v.toFixed(3)+'),rgba(18,14,12,'+lo.toFixed(3)+'))!important}\n';
      } else {
        css+=p.sel+'{background:rgba('+p.rgb+','+v.toFixed(3)+')!important}\n';
      }
    });
    var tag=document.getElementById('nnPanelOpacity');
    if(!tag){ tag=document.createElement('style'); tag.id='nnPanelOpacity'; document.head.appendChild(tag); }
    tag.textContent=css;
  }
  window.__panelOpacityApply=apply;

  function openModal(){
    var prev=document.getElementById('poOv'); if(prev) prev.remove();
    var st=load();
    var ov=document.createElement('div'); ov.id='poOv'; ov.className='hub-modal-ov';

    var groups=[];
    PANELS.forEach(function(p){
      var g=groups.find(function(x){ return x.name===p.g; });
      if(!g){ g={name:p.g, items:[]}; groups.push(g); }
      g.items.push(p);
    });

    var body=groups.map(function(g){
      return '<div class="po-grp"><div class="po-grp-t">'+g.name+'</div>'
        + g.items.map(function(p){
            var v=valOf(p, st);
            return '<div class="po-row" data-k="'+p.k+'">'
              +'<div class="po-r-h"><span class="po-lb">'+p.lb+'</span>'
              +'<span class="po-val">'+Math.round(v*100)+'%</span></div>'
              +'<input type="range" class="po-sl" min="0" max="100" step="1" value="'+Math.round(v*100)+'" data-k="'+p.k+'">'
              +'</div>';
          }).join('')
        + '</div>';
    }).join('');

    ov.innerHTML='<div class="hub-modal po-modal"><div class="hm-title">패널 투명도</div>'
      +'<div class="po-hint">숫자가 높을수록 패널이 진해지고, 낮을수록 뒤의 배경화면이 비쳐 보입니다.</div>'
      +'<div class="po-body">'+body+'</div>'
      +'<div class="hm-btns"><button type="button" class="hm-btn hm-cancel" id="poReset">전체 기본값</button>'
      +'<button type="button" class="hm-btn hm-save" id="poDone">완료</button></div></div>';
    document.body.appendChild(ov);

    function close(){ ov.classList.remove('show'); setTimeout(function(){ if(ov.parentNode) ov.remove(); },200); }

    ov.querySelectorAll('.po-sl').forEach(function(sl){
      sl.addEventListener('input', function(){
        var k=sl.getAttribute('data-k');
        var v=parseInt(sl.value,10)/100;
        var cur=load(); cur[k]=v; save(cur); apply();
        var row=sl.closest('.po-row'); if(row){ var vv=row.querySelector('.po-val'); if(vv) vv.textContent=sl.value+'%'; }
      });
    });
    var rs=ov.querySelector('#poReset');
    if(rs) rs.onclick=function(){
      save({}); apply();
      ov.querySelectorAll('.po-sl').forEach(function(sl){
        var p=PANELS.find(function(x){ return x.k===sl.getAttribute('data-k'); });
        if(!p) return;
        sl.value=Math.round(p.def*100);
        var row=sl.closest('.po-row'); if(row){ var vv=row.querySelector('.po-val'); if(vv) vv.textContent=sl.value+'%'; }
      });
      if(window.__nnToast) window.__nnToast('기본값으로 되돌렸습니다');
    };
    var dn=ov.querySelector('#poDone'); if(dn) dn.onclick=close;
    ov.onclick=function(e){ if(e.target===ov) close(); };
    ov.addEventListener('keydown', function(e){ if(e.key==='Escape'){ e.preventDefault(); close(); } });
    requestAnimationFrame(function(){ ov.classList.add('show'); });
  }
  window.__panelOpacityOpen=openModal;

  apply();
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', apply);
})();

/* ══════════ QUICK GLANCE — 자주 보는 지표 바로가기 (편집·순서변경) ══════════ */
(function(){
  var KEY='nn_macrowatch_v1';
  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  /* 기본 제공 목록 — TradingView 심볼로 바로 연결 */
  var DEFAULTS=[
    { name:'CNN 공포탐욕지수', sub:'Fear & Greed', ic:'😨', url:'https://edition.cnn.com/markets/fear-and-greed', ext:true },
    { name:'VIX 변동성지수', sub:'CBOE Volatility', ic:'📉', url:'https://www.tradingview.com/symbols/CBOE-VIX/' },
    { name:'미국 10년물 국채', sub:'US 10Y Yield', ic:'🏛️', url:'https://www.tradingview.com/symbols/TVC-US10Y/' },
    { name:'WTI 원유', sub:'Crude Oil', ic:'🛢️', url:'https://www.tradingview.com/symbols/TVC-USOIL/' },
    { name:'비트코인', sub:'BTC / USD', ic:'₿', url:'https://www.tradingview.com/symbols/BTCUSD/' }
  ];

  function load(){
    try{ var s=localStorage.getItem(KEY); if(s){ var a=JSON.parse(s); if(Array.isArray(a)) return a; } }catch(e){}
    return DEFAULTS.slice();
  }
  function save(a){ try{ localStorage.setItem(KEY, JSON.stringify(a)); }catch(e){} }

  var editing=false;

  var dragIdx=null;

  /* 2026-12-01: 위에 실시간 보드(nn-glance.js · 8개 지표)가 생겼다.
     보드와 같은 지표로 가는 링크(기본값의 10년물 · WTI · 비트코인)는 보기 모드에서 숨기고,
     편집 모드에서는 '보드에 있음'이라고만 알려 준다. 목록(nn_macrowatch_v1) 자체는 건드리지 않는다. */
  function onBoard(u){ try{ return !!(window.__nnGlance && window.__nnGlance.has(u)); }catch(e){ return false; } }

  function render(){
    var host=document.getElementById('ddMacroList'); if(!host) return;
    var list=load();
    var html=list.map(function(x,i){
      var dup=onBoard(x.url);
      if(dup && !editing) return '';
      var sub=dup ? '보드에 있어 숨김' : x.sub;
      var inner='<span class="ddm-ic">'+esc(x.ic||'📊')+'</span>'
        +'<span class="ddm-txt"><b>'+esc(x.name||'')+'</b>'+(sub?'<i>'+esc(sub)+'</i>':'')+'</span>'
        +'<span class="ddm-go">'+(x.ext?'↗':'→')+'</span>';
      if(editing){
        return '<div class="ddm-item ddm-edit'+(dup?' ddm-dup':'')+'" data-i="'+i+'" draggable="true">'
          +'<span class="ddm-grip" title="끌어서 순서 변경">⋮⋮</span>'+inner
          +'<button type="button" class="ddm-del" title="삭제" data-i="'+i+'">✕</button></div>';
      }
      return '<a class="ddm-item" href="'+esc(x.url||'#')+'" target="_blank" rel="noopener">'+inner+'</a>';
    }).join('');
    if(editing){
      html+='<button type="button" class="ddm-item ddm-add" id="ddmAddBtn"><span class="ddm-ic">＋</span>'
        +'<span class="ddm-txt"><b>지표 추가</b><i>TradingView·URL 링크</i></span></button>';
    }
    host.innerHTML=html;

    if(editing){
      host.querySelectorAll('.ddm-del').forEach(function(b){
        b.onclick=function(e){ e.stopPropagation(); e.preventDefault();
          var i=parseInt(b.getAttribute('data-i'),10);
          var a=load(); var gone=a[i];
          a.splice(i,1); save(a); render();
          if(window.__nnToast && gone) window.__nnToast('"'+(gone.name||'')+'" 삭제됨',{kind:'del',undo:function(){
            var b2=load(); b2.splice(Math.min(i,b2.length),0,gone); save(b2); render();
          }});
        };
      });
      var addB=host.querySelector('#ddmAddBtn');
      if(addB) addB.onclick=function(){ openAdd(); };
      bindDrag(host);
    }
  }

  /* ── 드래그로 순서 변경 ── */
  function bindDrag(host){
    var items=host.querySelectorAll('.ddm-edit');
    items.forEach(function(el){
      el.addEventListener('dragstart', function(e){
        dragIdx=parseInt(el.getAttribute('data-i'),10);
        el.classList.add('ddm-dragging');
        try{ e.dataTransfer.effectAllowed='move'; e.dataTransfer.setData('text/plain', String(dragIdx)); }catch(x){}
      });
      el.addEventListener('dragend', function(){
        el.classList.remove('ddm-dragging');
        host.querySelectorAll('.ddm-over').forEach(function(n){ n.classList.remove('ddm-over'); });
        dragIdx=null;
      });
      el.addEventListener('dragover', function(e){
        e.preventDefault();
        try{ e.dataTransfer.dropEffect='move'; }catch(x){}
        if(dragIdx===null) return;
        var t=parseInt(el.getAttribute('data-i'),10);
        if(t!==dragIdx) el.classList.add('ddm-over');
      });
      el.addEventListener('dragleave', function(){ el.classList.remove('ddm-over'); });
      el.addEventListener('drop', function(e){
        e.preventDefault(); e.stopPropagation();
        el.classList.remove('ddm-over');
        var to=parseInt(el.getAttribute('data-i'),10);
        var from=dragIdx;
        if(from===null || isNaN(to) || from===to) return;
        var a=load();
        if(from<0||from>=a.length||to<0||to>=a.length) return;
        var moved=a.splice(from,1)[0];
        a.splice(to,0,moved);
        save(a); dragIdx=null; render();
      });
    });
  }

  function openAdd(){
    var prev=document.getElementById('ddmModalOv'); if(prev) prev.remove();
    var ov=document.createElement('div');
    ov.id='ddmModalOv'; ov.className='hub-modal-ov';
    ov.innerHTML='<div class="hub-modal" style="width:380px">'
      +'<div class="hm-title">지표 추가</div>'
      +'<label class="hm-lb">이름</label>'
      +'<input class="hm-in" id="ddmName" placeholder="예: 나스닥 100" autocomplete="off">'
      +'<label class="hm-lb" style="margin-top:10px">부제 <span class="hm-hint">(선택)</span></label>'
      +'<input class="hm-in" id="ddmSub" placeholder="예: NASDAQ 100" autocomplete="off">'
      +'<label class="hm-lb" style="margin-top:10px">아이콘</label>'
      +'<div class="ddm-icrow"><button type="button" class="ddm-icbtn" id="ddmIcBtn">📊</button>'
      +'<span class="ddm-ichint">버튼을 눌러 이모지를 선택하세요</span></div>'
      +'<label class="hm-lb" style="margin-top:10px">링크 (URL)</label>'
      +'<input class="hm-in" id="ddmUrl" placeholder="https://www.tradingview.com/symbols/..." autocomplete="off" spellcheck="false">'
      +'<div class="ddm-hint">TradingView 심볼 페이지 주소나 아무 웹 링크나 넣을 수 있어요.</div>'
      +'<div class="hm-btns"><button type="button" class="hm-btn hm-cancel">취소</button>'
      +'<button type="button" class="hm-btn hm-save">추가</button></div>'
      +'</div>';
    document.body.appendChild(ov);
    var nm=ov.querySelector('#ddmName'), sub=ov.querySelector('#ddmSub'),
        icBtn=ov.querySelector('#ddmIcBtn'), url=ov.querySelector('#ddmUrl');
    var pickedIc='📊';
    var ICONS=['📊','📈','📉','💹','🏛️','🛢️','₿','💵','💰','🥇','🥈','⚡','🔥','😨','😱','🌡️','🧭','🎯','🚨','🔔','🌍','🇺🇸','🇰🇷','🏦','📌','⭐','💎','🪙','📰','⏱️'];
    if(icBtn) icBtn.onclick=function(e){
      e.stopPropagation();
      var old=document.getElementById('ddmIcPop'); if(old){ old.remove(); return; }
      var pop=document.createElement('div'); pop.id='ddmIcPop'; pop.className='ddm-icpop';
      pop.onmousedown=function(ev){ ev.preventDefault(); };
      ICONS.forEach(function(em){
        var b=document.createElement('button'); b.type='button'; b.className='ddm-iccell'; b.textContent=em;
        b.onclick=function(ev){ ev.stopPropagation(); pickedIc=em; icBtn.textContent=em; pop.remove(); };
        pop.appendChild(b);
      });
      document.body.appendChild(pop);
      var r=icBtn.getBoundingClientRect();
      var w=pop.offsetWidth||230;
      pop.style.left=Math.max(8, Math.min(r.left, window.innerWidth-w-8))+'px';
      pop.style.top=(r.bottom+6)+'px';
      setTimeout(function(){
        document.addEventListener('click', function closer(ev){
          if(!ev.target.closest('#ddmIcPop') && ev.target!==icBtn){ pop.remove(); document.removeEventListener('click', closer, true); }
        }, true);
      },0);
    };
    function close(){ var ip=document.getElementById('ddmIcPop'); if(ip) ip.remove();
      ov.classList.remove('show'); setTimeout(function(){ if(ov.parentNode) ov.remove(); },200); }
    function norm(v){ v=String(v||'').trim(); if(!v) return ''; if(!/^https?:\/\//i.test(v) && !/^\//.test(v)) v='https://'+v; return v; }
    function done(){
      var u=norm(url.value);
      var n=(nm.value||'').trim();
      if(!n){ nm.focus(); return; }
      if(!u || /^\s*javascript:/i.test(url.value) || /^\s*data:/i.test(url.value)){ url.focus(); return; }
      var a=load();
      a.push({ name:n, sub:(sub.value||'').trim(), ic:pickedIc||'📊', url:u, ext:!/tradingview\.com/i.test(u) });
      save(a); close(); render();
      if(window.__nnToast) window.__nnToast('✓ "'+n+'" 지표를 추가했습니다');
    }
    ov.querySelector('.hm-cancel').onclick=close;
    ov.querySelector('.hm-save').onclick=done;
    ov.onclick=function(e){ if(e.target===ov) close(); };
    ov.addEventListener('keydown', function(e){ if(e.key==='Escape'){ e.preventDefault(); close(); } if(e.key==='Enter'){ e.preventDefault(); done(); } });
    requestAnimationFrame(function(){ ov.classList.add('show'); nm.focus(); });
  }

  function boot(){
    var card=document.getElementById('ddMacroCard'); if(!card) return;
    var editBtn=document.getElementById('ddMacroEdit');
    if(editBtn) editBtn.onclick=function(){
      editing=!editing;
      editBtn.textContent = editing ? '✓ 완료' : '✎ 편집';
      editBtn.classList.toggle('on', editing);
      card.classList.toggle('ddm-editing', editing);
      render();
    };
    render();
  }
  window.__nnQuickLinks = { render: render };
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
})();

/* ══════════ 저장 공간 사용량 · 이미지 URL 안전장치 (공용) ══════════ */
(function(){
  var LIMIT=5*1024*1024; /* 브라우저 localStorage 통상 한도 5MB */

  /* 사용량(바이트) 계산 — nn_ 키 전체 */
  function usedBytes(){
    var t=0;
    try{
      for(var i=0;i<localStorage.length;i++){
        var k=localStorage.key(i); if(!k) continue;
        var v=localStorage.getItem(k)||'';
        t+=(k.length+v.length)*2; /* UTF-16 근사 */
      }
    }catch(e){}
    return t;
  }
  function fmtKB(b){ return b>=1048576 ? (b/1048576).toFixed(2)+'MB' : Math.round(b/1024)+'KB'; }
  /* 브라우저가 알려 주는 실제 여유 공간 (IndexedDB 포함).
     한 번 조회해 두고 재사용한다 — 매번 묻기엔 비동기라 번거롭다. */
  var diskQuota = 0;
  function askQuota(){
    try{
      if(navigator.storage && navigator.storage.estimate){
        navigator.storage.estimate().then(function(e){
          diskQuota = e.quota || 0;
          /* 렌더 함수가 아래에서 정의되므로, 정의된 뒤에 다시 그린다 */
          setTimeout(function(){
            if(window.__nnRenderStorage) window.__nnRenderStorage();
          }, 0);
        });
      }
    }catch(e){}
  }

  function fmtBig(b){
    if(b >= 1073741824) return (b/1073741824).toFixed(b >= 10737418240 ? 0 : 1) + 'GB';
    if(b >= 1048576) return Math.round(b/1048576) + 'MB';
    return Math.round(b/1024) + 'KB';
  }

  window.__nnStorageInfo=function(){
    var u=usedBytes(), p=Math.min(100, u/LIMIT*100);
    return {
      used:u, limit:LIMIT, pct:p,
      text:fmtKB(u)+' / 5MB',
      level:(p>=90?'danger':p>=70?'warn':'ok'),
      diskQuota: diskQuota,
      diskText: diskQuota ? fmtBig(diskQuota) : ''
    };
  };

  /* 사용량 바 렌더 (모든 .nn-storage-bar 요소) */
  window.__nnRenderStorage=function(){
    var info=window.__nnStorageInfo();
    document.querySelectorAll('.nn-storage-bar').forEach(function(el){
      var syncTxt='';
      try{
        var ls=parseInt(localStorage.getItem('nn_last_sync')||'0',10);
        if(ls){
          var sec=Math.floor((Date.now()-ls)/1000);
          var ago = sec<60?'방금':(sec<3600?Math.floor(sec/60)+'분 전':(sec<86400?Math.floor(sec/3600)+'시간 전':Math.floor(sec/86400)+'일 전'));
          syncTxt='<div class="nnsb-sync"><i></i>'+ago+' 클라우드 동기화됨</div>';
        }
      }catch(e){}
      el.innerHTML='<div class="nnsb-head"><span class="nnsb-lb">저장 공간</span>'
        +'<span class="nnsb-val nnsb-'+info.level+'">'+info.text+' ('+info.pct.toFixed(0)+'%)</span></div>'
        +'<div class="nnsb-track"><div class="nnsb-fill nnsb-'+info.level+'" style="width:'+info.pct.toFixed(1)+'%"></div></div>'
        +(info.level==='danger'
            ? '<div class="nnsb-msg">⚠ 빠른 저장 공간이 거의 찼습니다. 아래 여유 공간으로 자동 이전됩니다.</div>'
            : info.level==='warn'
              ? '<div class="nnsb-msg">빠른 저장 공간이 70%를 넘었습니다. 곧 여유 공간을 함께 사용합니다.</div>' : '')
        +'<div class="nnsb-more">'
        +  '<span class="nnsb-m-k">여유 공간</span>'
        +  '<span class="nnsb-m-v">' + (info.diskText || '확인 중') + '</span>'
        +  '<span class="nnsb-m-d">위 5MB는 <b>즉시 불러오는 영역</b>입니다. '
        +    '기록이 늘면 이 여유 공간을 함께 써서 <b>사실상 제한 없이</b> 저장합니다.'
        +    (info.diskText ? ' 현재 이 기기에서 ' + info.diskText + '까지 쓸 수 있습니다.' : '')
        +  '</span>'
        +'</div>'
        +syncTxt;
    });
  };

  askQuota();   /* 렌더 함수 정의 후 조회 시작 */

  /* 이미지 URL 안전장치: base64 등 위험 입력 차단 */
  window.__nnCheckImgUrl=function(url,opt){
    opt=opt||{};
    var u=String(url||'').trim();
    if(!u) return {ok:true, url:''};
    if(/^data:/i.test(u)){
      var kb=Math.round(u.length/1024);
      if(window.__nnToast) window.__nnToast('⚠ 이미지를 직접 붙여넣으면 저장 공간('+kb+'KB)을 크게 차지해 데이터가 손실될 수 있어요. postimg.cc 등에 올린 뒤 "직접 링크"를 붙여넣어 주세요.',{kind:'del'});
      else alert('이미지 데이터(base64)는 저장 공간을 크게 차지해 사용할 수 없습니다.\npostimg.cc 등에 올린 뒤 직접 링크를 붙여넣어 주세요.');
      return {ok:false, url:''};
    }
    if(!/^https?:\/\//i.test(u) && !/^\//.test(u)){
      if(window.__nnToast) window.__nnToast('이미지 주소는 https:// 로 시작해야 합니다.',{kind:'del'});
      return {ok:false, url:u};
    }
    /* 남은 공간 경고 */
    var info=window.__nnStorageInfo();
    if(info.level==='danger' && window.__nnToast) window.__nnToast('⚠ 저장 공간이 '+info.pct.toFixed(0)+'% 찼습니다. 정리를 권장합니다.');
    return {ok:true, url:u};
  };

  /* 붙여넣기 감시: 모든 텍스트 입력칸에 base64 유입 차단 */
  document.addEventListener('paste', function(e){
    var t=e.target;
    if(!t || !(t.tagName==='INPUT' || t.tagName==='TEXTAREA')) return;
    var txt=''; try{ txt=(e.clipboardData||window.clipboardData).getData('text')||''; }catch(x){ return; }
    if(/^data:image\//i.test(txt.trim())){
      e.preventDefault();
      if(window.__nnToast) window.__nnToast('⚠ 이미지 데이터는 붙여넣을 수 없어요. postimg.cc 등에 올린 뒤 "직접 링크"를 붙여넣어 주세요.',{kind:'del'});
    }
  }, true);

  /* 저장 실패(한도 초과) 감지 — 조용한 데이터 손실 방지 */
  var _si=localStorage.setItem.bind(localStorage);
  try{
    localStorage.setItem=function(k,v){
      /* 방금 바깥에서 통째로 바꿔 넣은 칸(클라우드 내려받기 · 백업 되돌리기 · 파일 복구)은
         곧 새로고침된다. 그 사이에 이 창의 옛 메모리가 다시 덮어쓰지 못하게 막는다. */
      if(window.__nnFrozenKeys && window.__nnFrozenKeys[k]) return;
      try{ return _si(k,v); }
      catch(err){
        if(window.__nnToast) window.__nnToast('⚠ 저장 실패 — 저장 공간이 가득 찼습니다. 항목을 정리한 뒤 다시 시도하세요.',{kind:'del'});
        throw err;
      }
    };
  }catch(e){}

  /* 주기적 갱신 */
  function boot(){ window.__nnRenderStorage(); setInterval(window.__nnRenderStorage, 20000); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
})();

/* ── 노트 화면 붙이기 ──
   예전에는 window load(그림까지 전부 내려받은 뒤)를 기다렸다. 그림 서버 한 곳이 느리면
   노트 목록이 몇 초씩 비어 있었고, 그 사이에 F-1 사고가 날 수 있었다.
   이제는 문서를 다 읽자마자(DOMContentLoaded) 붙인다. setTimeout 0 은 뒤따르는 모듈들의
   DOMContentLoaded 처리(목록 그리기 감싸기 등)가 먼저 끝나게 하려는 것이다. */
window.__nnBootNotes = function(){
  if (window.__nnNotesBooted) return;
  window.__nnNotesBooted = true;
  try { window.KnowledgeNotes.init(); }
  catch(e) { try{ console.error('[notes] 화면 붙이기 실패', e); }catch(_){} }
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(window.__nnBootNotes, 0); });
else setTimeout(window.__nnBootNotes, 0);

/* ══ BOOT LAUNCHER ══ */
window.addEventListener('load', function(){
  runAnim();
  // fallback: 인트로가 어떤 이유로 안 돌아도 로고가 영영 숨겨지지 않도록 보장
  setTimeout(function(){
    var lwfb=document.querySelector('.logo-wrap'); if(lwfb) lwfb.classList.add('intro-shown');
  }, 4500);
  window.updateClock();
  setInterval(window.updateClock, 1000);

  /* ── 로고: NEWNORMAL → NN → HOME 루프 ── */
  (function(){
    var inner = document.getElementById('logo-inner');
    var home  = document.getElementById('logo-home');
    var word  = document.getElementById('nnWord');
    if(!inner || !home || !word) return;
    var letters = Array.prototype.slice.call(word.querySelectorAll('.ltr'));
    if(letters.length < 4) return;
    home.style.transform='translateY(-50%) translateY(7px)';
    var A = letters[0], B = letters[3];                       // 남는 두 N
    var fades = letters.filter(function(_,i){ return i!==0 && i!==3; }); // EWORMAL
    var timers = [];
    function T(ms, fn){ timers.push(setTimeout(fn, ms)); }
    function clearAll(){ timers.forEach(clearTimeout); timers = []; }

    function measure(){                                       // 둘째 N이 첫 N 오른쪽에 닿는 거리
      var prev = B.style.transition; B.style.transition = 'none';
      B.style.transform = 'translateX(0)';
      var aRight = A.offsetLeft + A.offsetWidth;
      var gap = letters[1].offsetLeft - (letters[0].offsetLeft + letters[0].offsetWidth);
      var dx = (aRight + Math.max(gap,0)) - B.offsetLeft;
      B.style.transition = prev;
      return dx;
    }
    function collapse(){                                      // EWORMAL 페이드아웃 + N 이동 (동시 시작·동시 종료 0.95s)
      var dx = measure();
      fades.forEach(function(l){ l.style.transition='opacity .95s ease'; l.style.opacity='0'; });
      B.style.transition='transform .95s cubic-bezier(.62,0,.2,1)';
      B.style.transform='translateX('+dx+'px)';
    }
    function toHome(){                                        // NN → HOME 크로스페이드 + 살짝 플로팅
      inner.style.transition='opacity .6s ease'; inner.style.opacity='0';
      home.style.transition='opacity .6s ease, transform .6s cubic-bezier(.34,1,.3,1)';
      home.style.opacity='1'; home.style.transform='translateY(-50%) translateY(0)'; home.style.pointerEvents='auto';
    }
    function toFull(){                                        // HOME → NEWNORMAL (가려진 상태에서 리셋 후, 블러 풀리며 아련하게 복귀)
      home.style.transition='opacity .6s ease, transform .5s ease'; home.style.opacity='0'; home.style.transform='translateY(-50%) translateY(7px)'; home.style.pointerEvents='none';
      fades.forEach(function(l){ l.style.transition='none'; l.style.opacity='1'; });
      B.style.transition='none'; B.style.transform='translateX(0)';
      // 가려진 상태에서 '아련한' 시작값 세팅
      inner.style.transition='none';
      inner.style.opacity='0'; inner.style.filter='blur(6px)'; inner.style.transform='translateY(1px) scale(1.022)';
      void word.offsetWidth;
      // 부드럽게 선명해지며 등장
      inner.style.transition='opacity .95s ease, filter 1.05s ease, transform 1.05s cubic-bezier(.22,1,.36,1)';
      requestAnimationFrame(function(){
        inner.style.opacity='1'; inner.style.filter='blur(0px)'; inner.style.transform='translateY(0) scale(1)';
      });
    }
    function cycle(){
      clearAll();
      T(6000, collapse);                        // 6초 정지 → 이동(0.95s)
      T(6000+950+3000, toHome);                 // NN 3초 → HOME
      T(6000+950+3000+600+2000, toFull);        // HOME 2초 → NEWNORMAL(아련)
      T(6000+950+3000+600+2000+950, cycle);     // 루프 (총 약 13.5초)
    }
    function start(){                                          // 폰트 로드 + 인트로(로고·탭) 페이드인 이후 시작
      var fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
      fontsReady.then(function(){
        var lw = document.querySelector('.logo-wrap'); var tries = 0;
        (function waitIntro(){
          if((lw && lw.classList.contains('intro-shown')) || tries > 80){
            setTimeout(cycle, 800);            // 페이드인(.7s) 완료 후 시작
          } else { tries++; setTimeout(waitIntro, 200); }
        })();
      });
    }
    start();
  })();
  runParallax();
  window.__nnBootNotes();   /* 보통은 아래 DOMContentLoaded 에서 이미 끝나 있다 */

  /* ── 스크롤 리빌 (부드러운 플로팅 페이드인) ── */
  (function(){
    var els = document.querySelectorAll('.reveal-up');
    if(!els.length) return;
    if(!('IntersectionObserver' in window)){
      els.forEach(function(el){ el.classList.add('is-visible'); });
      return;
    }
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(entry.isIntersecting){
          var el = entry.target;
          // 같은 그룹 내 순서에 따라 약간씩 지연 (stagger)
          var delay = parseFloat(el.dataset.revealDelay || 0);
          el.style.transitionDelay = delay + 'ms';
          el.classList.add('is-visible');
          io.unobserve(el);
          // 카드: 떠오름(transform) 완전히 끝난 뒤에야 패럴랙스 허용
          if(el.classList.contains('comp-card')){
            el.addEventListener('transitionend', function(ev){
              if(ev.propertyName === 'transform'){ el.classList.add('reveal-done'); }
            }, { once:true });
            // 안전장치: transition이 안 끝나도 일정 시간 후 강제 허용
            setTimeout(function(){ el.classList.add('reveal-done'); }, delay + 1600);
          }
        }
      });
    }, { threshold: 0.05, rootMargin: '0px 0px 5% 0px' });

    // 카드 그룹은 순차 지연 부여
    var cards = document.querySelectorAll('.company-grid .comp-card.reveal-up');
    // 2열 그리드: 같은 줄 좌우는 거의 동시에, 줄이 바뀔 때만 약간 지연 (누적 방지)
    cards.forEach(function(c,i){
      var col = i % 2;               // 0=왼쪽, 1=오른쪽
      c.dataset.revealDelay = (col*70); // 줄마다 0 또는 70ms만 — 줄 간 누적 없음
    });
    var lanes = document.querySelectorAll('.ref-lane.reveal-up');
    lanes.forEach(function(l,i){ l.dataset.revealDelay = (i*110); });

    els.forEach(function(el){ io.observe(el); });
  })();
});

})();
