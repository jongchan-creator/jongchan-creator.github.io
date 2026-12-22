/* ═══════════════════════════════════════════════════════════════════════
   nn-calm.js — 보이지 않는 장식은 쉬게 하기 (2026-12-21 · §0-BO)

   왜 만들었나
   · 사이트를 열어만 둬도 끝없이 도는 장식(시계 숨쉬기 · 스크롤 안내 줄 ·
     홀딩스 허브 카드 흔들림 · 금색 줄 숨쉬기 · 지폐 날갯짓 등)이 화면 밖이나
     숨은 칸에서도 매 프레임 돌았다. 휴대폰(느린 CPU)에서 첫 화면에 가만히
     둬도 주 스레드가 83% 바빴다(장식을 다 멈추면 24%).
   · 겉모습은 그대로 두고, '화면에서 보이지 않는 동안만' 멈춘다. 다시 화면에
     들어오면 멈췄던 자리에서 이어 돈다(처음부터 다시 시작하지 않음).

   어떻게
   ① 끝없이 도는 CSS 애니메이션을 가진 요소를 찾아(document.getAnimations)
     그 요소와 바로 위 칸을 IntersectionObserver 로 지켜본다. 둘 다 화면 밖
     (위아래 160px 여유 밖)이면
     data-nn-calm 을 달고, CSS 가 그 요소와 ::before · ::after 의 움직임을
     멈춘다(animation-play-state). 들어오면 뗀다.
   ② 홀딩스 허브 카드는 화면 안이어도 1단계 전(hub-step-0)에는 안 보인다
     (visibility:hidden) — 이때도 멈춘다.
   ③ 미니 달력이 닫힌 동안(투명하게 떠 있음) 안쪽 점 깜빡임도 멈춘다.
   ④ 시계가 화면 밖이면 초가 바뀔 때의 흐림 · 올라옴 효과도 쉰다(숫자는 바뀜).
   ⑤ 스크롤 안내 줄(.hc-line i)은 top 을 움직여 매 프레임 다시 배치 · 그리기를
     했다 → 같은 거리를 transform 으로 움직여 GPU 가 맡게 했다(모습 같음).
   · 찾기는 처음 · 탭을 바꿀 때 · 3초마다(보이는 탭에서만) 한다. 지워진 요소는
     지켜보기에서 뺀다.
   · 끄기(확인용): localStorage nn_calm_off_v1 = '1' 또는 window.__nnCalm.off()

   건드리지 않는 것
   · 저장 · 동기화 코드 · 데이터. 보이는 장식의 모양 · 속도.
   · 지폐(nn-bill) 의 날아다니기 자체(보이는 동안은 그대로 · 화면 밖이면 날갯짓만 쉼).
   · 브라우저 탭을 숨기면(다른 탭 · 앱으로 가면) 브라우저가 이미 그리기를 멈춘다.
   ═══════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if(window.__nnCalm) return;
  var ATTR='data-nn-calm';
  var off=false;
  try{ off=localStorage.getItem('nn_calm_off_v1')==='1'; }catch(e){}

  var css=[
    /* ① 화면 밖 — 요소 자신과 ::before · ::after 의 움직임을 멈춘다 */
    '['+ATTR+'],['+ATTR+']::before,['+ATTR+']::after{animation-play-state:paused!important}',
    /* ② 홀딩스 허브 — 1단계 전에는 카드가 안 보이니 흔들림도 쉰다 */
    '.hub-section.hub-step-0 .hub-node,.hub-section.hub-step-0 .hn-tile{animation-play-state:paused!important}',
    /* ③ 미니 달력(#miniCal)은 닫혀 있어도 화면 위에 투명하게 떠 있다 — 닫힌 동안 안쪽 '실시간' 점 깜빡임도 쉰다 */
    '.mini-cal:not(.on) *,.mini-cal:not(.on) *::before,.mini-cal:not(.on) *::after{animation-play-state:paused!important}',
    /* ④ 시계가 화면 밖이면 초 바뀔 때의 흐림 · 올라옴 효과도 쉰다(숫자는 그대로 바뀜 · 들어오면 다음 초부터 다시) */
    '.clk-time['+ATTR+'] .clk-d i{animation-play-state:paused!important}',
    /* ⑤ 스크롤 안내 줄 — top(-34 → 34px) 대신 같은 거리의 transform(0 → 68px). 움직임을 줄이는 설정이면 원래대로 멈춤 */
    '@keyframes nnHcFlow{0%{transform:translateY(0)}55%,100%{transform:translateY(68px)}}',
    '@media (prefers-reduced-motion:no-preference){.hc-line i{animation-name:nnHcFlow!important}}'
  ].join('\n');

  function addCss(){
    if(document.getElementById('nnCalmCss')) return;
    var st=document.createElement('style'); st.id='nnCalmCss'; st.textContent=css;
    (document.head||document.documentElement).appendChild(st);
  }

  var io=null, watched=[], hosts=[];
  var stat={ scans:0 };

  function setCalm(el, on){
    if(on){ if(!el.hasAttribute(ATTR)) el.setAttribute(ATTR,''); }
    else if(el.hasAttribute(ATTR)) el.removeAttribute(ATTR);
  }

  /* 움직이는 요소 자신 + 그 바로 위 칸을 함께 본다 — 둘 중 하나라도 화면 안이면 돈다.
     (스크롤 안내 줄 · 반짝 띠처럼 '칸 밖에서 들어오는' 움직임은 자신만 보면 칸 밖에 있을 때
      멈춘 채 다시는 못 들어온다. 크기 0 인 칸은 자신이 받쳐 준다) */
  function hostOf(el){
    var p=el.parentElement;
    while(p && p!==document.body){
      var d=''; try{ d=getComputedStyle(p).display; }catch(e){}
      if(d!=='contents') return p;
      p=p.parentElement;
    }
    return null;
  }
  function update(el){
    var h=el.__nnCalmH;
    var vis=el.__nnCalmIn!==false || !!(h && h.__nnCalmIn!==false);
    setCalm(el, !vis);
  }
  function onSee(entries){
    for(var i=0;i<entries.length;i++){
      var t=entries[i].target;
      t.__nnCalmIn=entries[i].isIntersecting;
      if(t.__nnCalmA) update(t);
      var k=t.__nnCalmKids;
      if(k) for(var j=0;j<k.length;j++) update(k[j]);
    }
  }

  function watch(el){
    if(el.__nnCalmA) return;
    el.__nnCalmA=true;
    watched.push(el);
    var h=hostOf(el);
    if(h){
      el.__nnCalmH=h;
      if(!h.__nnCalmKids){ h.__nnCalmKids=[]; hosts.push(h); try{ io.observe(h); }catch(e){} }
      h.__nnCalmKids.push(el);
    }
    try{ io.observe(el); }catch(e){}
  }

  /* 지워진 요소는 지켜보기에서 뺀다 */
  function prune(){
    var keep=[], i;
    for(i=0;i<watched.length;i++){
      var w=watched[i];
      if(w.isConnected){ keep.push(w); continue; }
      try{ io.unobserve(w); }catch(e){}
      w.__nnCalmA=false;
    }
    watched=keep;
    var hk=[];
    for(i=0;i<hosts.length;i++){
      var h=hosts[i], kids=[];
      for(var j=0;j<h.__nnCalmKids.length;j++) if(h.__nnCalmKids[j].isConnected) kids.push(h.__nnCalmKids[j]);
      if(kids.length && h.isConnected){ h.__nnCalmKids=kids; hk.push(h); }
      else { h.__nnCalmKids=null; if(!h.__nnCalmA){ try{ io.unobserve(h); }catch(e){} } }
    }
    hosts=hk;
  }

  /* 스스로는 안 움직이지만 화면 밖이면 표시를 달아야 하는 칸(④ 시계) */
  function watchBox(el){
    if(el.__nnCalmA) return;
    el.__nnCalmA=true; watched.push(el);
    try{ io.observe(el); }catch(e){}
  }

  function scan(){
    if(off || !io || !document.getAnimations) return;
    stat.scans++;
    prune();
    var bx=document.querySelectorAll('.clk-time');
    for(var b=0;b<bx.length;b++) watchBox(bx[b]);
    var list;
    try{ list=document.getAnimations(); }catch(e){ return; }
    for(var i=0;i<list.length;i++){
      var a=list[i];
      if(!a.animationName) continue;                   /* CSS 애니메이션만(전환 · 지폐의 JS 움직임은 빼고) */
      var ef=a.effect; if(!ef || !ef.target) continue;
      var t=null; try{ t=ef.getTiming(); }catch(e){}
      if(!t || t.iterations!==Infinity) continue;      /* 한 번 도는 등장 효과는 그대로 */
      var el=ef.target;
      if(el && el.nodeType===1) watch(el);
    }
  }

  var scanT=0;
  function soon(ms){ clearTimeout(scanT); scanT=setTimeout(scan, ms||250); }

  function start(){
    if(off) return;
    addCss();
    if(typeof IntersectionObserver!=='function' || !document.getAnimations) return;
    io=new IntersectionObserver(onSee, { rootMargin:'160px 0px 160px 0px', threshold:0 });
    scan();
    setTimeout(scan, 1500);
    /* 3초마다 새로 생긴 장식을 찾는다(탭이 보일 때만 · 찾기는 1ms 안쪽) */
    setInterval(function(){ if(!document.hidden) scan(); }, 3000);
    /* 탭을 바꾸면 바로 한 번 더 */
    document.addEventListener('click', function(){ soon(400); }, true);
    window.addEventListener('hashchange', function(){ soon(300); });
    document.addEventListener('visibilitychange', function(){ if(!document.hidden) soon(200); });
  }

  function turnOff(){
    off=true;
    if(io){ try{ io.disconnect(); }catch(e){} }
    for(var i=0;i<watched.length;i++) setCalm(watched[i], false);
    watched=[]; hosts=[];
    var st=document.getElementById('nnCalmCss'); if(st) st.remove();
  }

  window.__nnCalm={
    v:1,
    off:turnOff,
    scan:scan,
    stats:function(){ var c=0; for(var i=0;i<watched.length;i++) if(watched[i].hasAttribute(ATTR)) c++; return { scans:stat.scans, watched:watched.length, hosts:hosts.length, calm:c, off:off }; }
  };

  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
