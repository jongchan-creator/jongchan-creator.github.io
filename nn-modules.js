/* ══════════════════════════════════════════════════════════════════════
   NEWNORMAL — nn-modules.js
   부가 모듈 — 별점 · 카테고리 · 공유 · 탭 관리 · 툴팁 · 저장 안전장치

   ⚠ 이 파일은 index.html 에서 정해진 순서로 불러옵니다.
     순서를 바꾸거나 async/defer 를 붙이면 '함수를 찾을 수 없음' 오류가 납니다.
     로딩 순서: nn-core.js → nn-assets.js → nn-modules.js
   ══════════════════════════════════════════════════════════════════════ */


/* ── 별점(0.5단위) + 책 종류 카테고리 (추가/삭제/수정) ── */
(function(){
  var CATKEY='nn_book_categories_v1';
  var PAL=['#c9a96e','#7fa8d4','#8fb98f','#d48fa8','#b28ad4','#d4b48f','#8fc9c9','#d49a7f','#a8b0bb','#c98f8f'];
  var DEF=[['소설','#d48fa8'],['인문','#b28ad4'],['경제','#7fa8d4'],['경영','#8fb98f'],['투자','#c9a96e'],['과학','#8fc9c9'],['역사','#d4b48f'],['에세이','#d49a7f'],['자기계발','#d4c98f'],['기타','#a8b0bb']].map(function(x){return {name:x[0],color:x[1]};});
  /* 기존 카테고리와 겹치지 않는 색을 자동 배정 */
  var EXTRA=['#e05252','#52b788','#4a90d9','#e0a800','#9b59b6','#e67e22','#5bc0be','#f28ab2','#7f8fa6','#b5a642','#6ab04c','#eb4d4b','#686de0','#30336b','#badc58','#f0932b'];
  function pickFreeColor(list){
    var used={}; (list||[]).forEach(function(c){ used[String(c.color||'').toLowerCase()]=1; });
    var pool=PAL.concat(EXTRA);
    for(var i=0;i<pool.length;i++){ if(!used[pool[i].toLowerCase()]) return pool[i]; }
    /* 전부 소진되면 기존과 가장 먼 색을 생성 (HSL 균등 분할) */
    var n=(list||[]).length;
    var hue=Math.round((n*137.508)%360);
    return hslHex(hue, 46, 62);
  }
  function hslHex(h,sPct,lPct){
    var sN=sPct/100, lN=lPct/100;
    var c=(1-Math.abs(2*lN-1))*sN, x=c*(1-Math.abs(((h/60)%2)-1)), m2=lN-c/2;
    var r=0,g=0,b=0;
    if(h<60){r=c;g=x;} else if(h<120){r=x;g=c;} else if(h<180){g=c;b=x;}
    else if(h<240){g=x;b=c;} else if(h<300){r=x;b=c;} else {r=c;b=x;}
    function hx(v){ return ('0'+Math.round((v+m2)*255).toString(16)).slice(-2); }
    return '#'+hx(r)+hx(g)+hx(b);
  }
  function cats(){ try{ var a=JSON.parse(localStorage.getItem(CATKEY)); if(Array.isArray(a)&&a.length){ return a.map(function(x){ return (typeof x==='string')?{name:x,color:PAL[0]}:x; }); } }catch(e){} return DEF.map(function(x){return {name:x.name,color:x.color};}); }
  function saveCats(a){ try{ localStorage.setItem(CATKEY, JSON.stringify(a)); }catch(e){} }
  function catColor(name){ if(!name) return ''; var f=cats().filter(function(c){return c.name===name;})[0]; return f?f.color:'#c9a96e'; }
  window.__nnCatColor=catColor;
  function fireSave(node){ var eb=node.closest('.note-editable-body'); if(eb) eb.dispatchEvent(new Event('input',{bubbles:false})); }

  /* 별점 채움 렌더 */
  function paintStars(box){
    var r=parseFloat(box.getAttribute('data-rating'))||0;
    box.querySelectorAll('.st').forEach(function(st,idx){
      var v=idx+1;
      var f=st.querySelector('.fill'); if(!f){ f=document.createElement('span'); f.className='fill'; st.insertBefore(f, st.firstChild); }
      var pct = r>=v ? 100 : (r>=v-0.5 ? 50 : 0);
      f.style.width=pct+'%';
    });
    var num=box.querySelector('.rate-num'); if(!num){ num=document.createElement('span'); num.className='rate-num'; box.appendChild(num); }
    num.textContent=r>0 ? r.toFixed(1) : '';
  }
  function initStars(root){ (root||document).querySelectorAll('.np-stars').forEach(paintStars); }

  document.addEventListener('click', function(e){
    /* 별점 클릭: 반쪽 단위 */
    var half=e.target.closest('.np-stars .h1, .np-stars .h2');
    if(half){
      var box=half.closest('.np-stars');
      var val=parseFloat(half.getAttribute('data-half'));
      var cur=parseFloat(box.getAttribute('data-rating'))||0;
      if(cur===val) val=val-0.5<=0 && val<=0.5 ? 0 : val; /* 같은 곳 재클릭시 그대로 */
      box.setAttribute('data-rating', String(val));
      paintStars(box); fireSave(box);
      return;
    }
    /* 카테고리 칩 클릭 → 메뉴 */
    var cat=e.target.closest('.np-cat');
    if(cat){ openCatMenu(cat); return; }
  });

  var menu=null, menuTarget=null;
  function closeMenu(){ if(menu){ menu.remove(); menu=null; menuTarget=null; } }
  document.addEventListener('mousedown', function(e){ if(menu && !menu.contains(e.target) && !(menuTarget&&menuTarget.contains(e.target))) closeMenu(); });
  document.addEventListener('keydown', function(e){ if(e.key==='Escape') closeMenu(); });

  function tint(chip, color){
    if(color){ chip.style.background=hexA(color,.16); chip.style.borderColor=hexA(color,.5); chip.style.color=color; }
    else { chip.style.background=''; chip.style.borderColor=''; chip.style.color=''; }
  }
  function hexA(hex,a){ var m=/^#?([0-9a-f]{6})$/i.exec(hex||''); if(!m) return 'rgba(201,169,110,'+a+')'; var n=parseInt(m[1],16); return 'rgba('+((n>>16)&255)+','+((n>>8)&255)+','+(n&255)+','+a+')'; }
  function setCat(target, val){
    target.setAttribute('data-cat', val||'');
    var chip=target.querySelector('.cat-chip');
    if(!chip){ chip=document.createElement('span'); chip.className='cat-chip'; target.appendChild(chip); }
    chip.textContent = val || '선택 안 함';
    chip.classList.toggle('empty', !val);
    tint(chip, val?catColor(val):'');
    fireSave(target);
  }
  /* 기존 저장된 칩들 색 입히기 */
  function paintChips(root){ (root||document).querySelectorAll('.np-cat').forEach(function(t){ var v=t.getAttribute('data-cat')||''; var chip=t.querySelector('.cat-chip'); if(chip) tint(chip, v?catColor(v):''); }); }
  function openCatMenu(target){
    closeMenu(); menuTarget=target;
    menu=document.createElement('div'); menu.className='cat-menu';
    render();
    document.body.appendChild(menu);
    var r=target.getBoundingClientRect();
    menu.style.left=Math.min(r.left, window.innerWidth-menu.offsetWidth-8)+'px';
    menu.style.top=Math.min(r.bottom+5, window.innerHeight-menu.offsetHeight-8)+'px';

    function render(){
      var list=cats(); var cur=target.getAttribute('data-cat')||'';
      var h='';
      h+='<div class="ci" data-pick=""><span class="dot" style="visibility:hidden"></span><span class="lbl none">선택 안 함</span></div>';
      list.forEach(function(c,ci){
        h+='<div class="ci" data-pick="'+c.name+'" data-ci="'+ci+'" draggable="true"><span class="cg" title="끌어서 순서 변경">⋮⋮</span><span class="dot" style="background:'+c.color+'"></span><span class="lbl">'+(c.name===cur?'✓ ':'')+c.name+'</span><span class="pl" data-pl="'+c.name+'" title="색상">🎨</span><span class="ed" data-ed="'+c.name+'">수정</span><span class="dl" data-dl="'+c.name+'">삭제</span></div>';
      });
      h+='<div class="add" data-add="1">＋ 새 종류 추가</div>';
      menu.innerHTML=h;
      menu.querySelectorAll('[data-pick]').forEach(function(el){
        el.onclick=function(ev){ if(ev.target.closest('.ed,.dl,.pl')) return; setCat(target, el.getAttribute('data-pick')); closeMenu(); };
      });
      menu.querySelectorAll('.pl').forEach(function(el){
        el.onclick=function(ev){ ev.stopPropagation(); openPalette(el, el.getAttribute('data-pl')); };
      });
      menu.querySelectorAll('.ed').forEach(function(el){
        el.onclick=function(ev){ ev.stopPropagation(); var old=el.getAttribute('data-ed');
        var run=function(nv){ if(nv==null) return; nv=String(nv).trim(); if(!nv) return;
          var a=cats(); for(var i=0;i<a.length;i++){ if(a[i].name===old){ a[i].name=nv; break; } }
          saveCats(a); if((target.getAttribute('data-cat')||'')===old) setCat(target,nv); paintChips(); render(); };
        if(window.__nnPrompt) window.__nnPrompt({title:'종류 이름 수정', label:'이름', value:old, required:true, onOk:run});
        else run(prompt('종류 이름 수정', old)); };
      });
      menu.querySelectorAll('.dl').forEach(function(el){
        el.onclick=function(ev){ ev.stopPropagation(); var c=el.getAttribute('data-dl');
        var run=function(){ var a=cats().filter(function(x){return x.name!==c;}); saveCats(a); if((target.getAttribute('data-cat')||'')===c) setCat(target,''); render(); };
        if(window.__nnConfirm) window.__nnConfirm({title:'"'+c+'" 종류를 삭제할까요?', msg:'이 종류를 쓰던 책은 "선택 안 함"이 됩니다.', ok:'삭제', onOk:run});
        else if(confirm('"'+c+'" 종류를 삭제할까요?')) run(); };
      });
      menu.querySelector('[data-add]').onclick=function(){
        var run=function(nv){
          if(nv==null) return; nv=String(nv).trim(); if(!nv) return;
          var a=cats();
          if(a.some(function(x){return x.name===nv;})){
            if(window.__nnToast) window.__nnToast('이미 있는 종류입니다',{kind:'del'});
            return;
          }
          var col=pickFreeColor(a);
          a.push({name:nv,color:col}); saveCats(a); render();
          if(window.__nnToast) window.__nnToast('✓ "'+nv+'" 종류를 추가했습니다');
        };
        if(window.__nnPrompt) window.__nnPrompt({title:'새 종류 추가', label:'종류 이름', placeholder:'예: 심리학', value:'', onOk:run});
        else run(prompt('새 종류 이름'));
      };
      /* 순서 변경 (드래그) */
      var dIdx=null;
      menu.querySelectorAll('.ci[data-ci]').forEach(function(el){
        el.addEventListener('dragstart', function(ev){
          dIdx=parseInt(el.getAttribute('data-ci'),10);
          el.classList.add('ci-drag');
          try{ ev.dataTransfer.effectAllowed='move'; ev.dataTransfer.setData('text/plain',String(dIdx)); }catch(x){}
        });
        el.addEventListener('dragend', function(){
          el.classList.remove('ci-drag');
          menu.querySelectorAll('.ci-over').forEach(function(n){ n.classList.remove('ci-over'); });
          dIdx=null;
        });
        el.addEventListener('dragover', function(ev){
          ev.preventDefault();
          try{ ev.dataTransfer.dropEffect='move'; }catch(x){}
          if(dIdx===null) return;
          var t=parseInt(el.getAttribute('data-ci'),10);
          if(t!==dIdx) el.classList.add('ci-over');
        });
        el.addEventListener('dragleave', function(){ el.classList.remove('ci-over'); });
        el.addEventListener('drop', function(ev){
          ev.preventDefault(); ev.stopPropagation();
          el.classList.remove('ci-over');
          var to=parseInt(el.getAttribute('data-ci'),10), from=dIdx;
          if(from===null||isNaN(to)||from===to) return;
          var a=cats();
          if(from<0||from>=a.length||to<0||to>=a.length) return;
          var mv=a.splice(from,1)[0];
          a.splice(to,0,mv);
          saveCats(a); dIdx=null; render();
        });
      });
    }
    function openPalette(anchorEl, name){
      var old=menu.querySelector('.pal-pop'); if(old) old.remove();
      var pop=document.createElement('div'); pop.className='pal-pop';
      PAL.concat(['#e05252','#52b788','#4a90d9','#e0a800','#9b59b6','#e67e22']).forEach(function(col){
        var s=document.createElement('span'); s.className='sw'; s.style.background=col;
        s.onclick=function(ev){ ev.stopPropagation(); var a=cats(); for(var i=0;i<a.length;i++){ if(a[i].name===name){ a[i].color=col; break; } } saveCats(a); if((target.getAttribute('data-cat')||'')===name) setCat(target,name); paintChips(); render(); };
        pop.appendChild(s);
      });
      anchorEl.closest('.ci').appendChild(pop);
    }
  }

  /* 에디터 열릴 때 별점 초기 렌더 (동적 노트) */
  var mo=new MutationObserver(function(muts){
    muts.forEach(function(m){ [].forEach.call(m.addedNodes||[], function(n){
      if(n.nodeType===1){ if(n.querySelector) initStars(n); if(n.classList&&n.classList.contains('np-stars')) paintStars(n); if(n.querySelector) paintChips(n); }
    }); });
  });
  function boot(){ initStars(document); paintChips(document); mo.observe(document.body,{childList:true,subtree:true}); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
/* ── 날짜 속성 칸: 실시간 달력 팝업으로 입력 ── */
(function(){
  var pop=null, target=null, vy=0, vm=0;
  var WD=['일','월','화','수','목','금','토'];
  function pad(n){ return (n<10?'0':'')+n; }
  function build(){
    pop=document.createElement('div'); pop.className='nn-cal'; pop.style.display='none';
    document.body.appendChild(pop);
    document.addEventListener('mousedown', function(e){
      if(pop.style.display==='none') return;
      if(pop.contains(e.target) || (target && (e.target===target || target.contains(e.target)))) return;
      hide();
    });
    document.addEventListener('keydown', function(e){ if(e.key==='Escape') hide(); });
  }
  function render(){
    var today=new Date(), ty=today.getFullYear(), tm=today.getMonth(), td=today.getDate();
    var first=new Date(vy,vm,1).getDay(), days=new Date(vy,vm+1,0).getDate();
    var h='<div class="nn-cal-h"><b>'+vy+'년 '+(vm+1)+'월</b><div class="nn-cal-nav"><button data-nav="-1">‹</button><button data-nav="1">›</button></div></div>';
    h+='<div class="nn-cal-w">'+WD.map(function(w){ return '<span>'+w+'</span>'; }).join('')+'</div>';
    h+='<div class="nn-cal-g">';
    for(var b=0;b<first;b++) h+='<button class="blank"></button>';
    for(var d=1;d<=days;d++){
      var wd=(first+d-1)%7;
      var cls=(wd===0?'sun':(wd===6?'sat':''))+((vy===ty&&vm===tm&&d===td)?' today':'');
      h+='<button data-d="'+d+'" class="'+cls.trim()+'">'+d+'</button>';
    }
    h+='</div>';
    pop.innerHTML=h;
    pop.querySelectorAll('[data-nav]').forEach(function(b){
      b.onclick=function(){ vm+=parseInt(this.dataset.nav,10); if(vm<0){vm=11;vy--;} if(vm>11){vm=0;vy++;} render(); };
    });
    pop.querySelectorAll('[data-d]').forEach(function(b){
      b.onclick=function(){ pick(vy,vm,parseInt(this.dataset.d,10)); };
    });
  }
  var toastEl=null, toastT=null;
  function toast(msg){
    if(!toastEl){ toastEl=document.createElement('div'); toastEl.className='nn-toast'; document.body.appendChild(toastEl); }
    toastEl.innerHTML='<span class="ic">\u26a0</span>'+msg;
    toastEl.classList.add('show');
    clearTimeout(toastT); toastT=setTimeout(function(){ toastEl.classList.remove('show'); }, 2600);
  }
  function parseDate(txt){
    var m=/(\d{4})\/(\d{1,2})\/(\d{1,2})/.exec(txt||''); if(!m) return null;
    return new Date(parseInt(m[1],10), parseInt(m[2],10)-1, parseInt(m[3],10));
  }
  function pick(y,m,d){
    if(!target) return;
    var picked=new Date(y,m,d);
    /* 읽기 시작 ↔ 다 읽은 날짜 순서 검증 */
    var kText=(target.previousElementSibling&&target.previousElementSibling.textContent)||'';
    var props=target.closest('.nn-props');
    if(props){
      var isStart=/읽기 시작/.test(kText), isEnd=/다 읽은|완독/.test(kText);
      var rows=props.querySelectorAll('.np-v');
      var startV=null, endV=null;
      rows.forEach(function(v){
        var k=(v.previousElementSibling&&v.previousElementSibling.textContent)||'';
        if(/읽기 시작/.test(k)) startV=parseDate(v.textContent);
        if(/다 읽은|완독/.test(k)) endV=parseDate(v.textContent);
      });
      if(isStart && endV && picked>endV){ toast('읽기 시작한 날짜는 다 읽은 날짜보다 이후일 수 없어요.'); return; }
      if(isEnd && startV && picked<startV){ toast('다 읽은 날짜는 읽기 시작한 날짜보다 이전일 수 없어요.'); return; }
    }
    target.textContent=y+'/'+pad(m+1)+'/'+pad(d)+' ('+WD[picked.getDay()]+')';
    var eb=target.closest('.note-editable-body');
    if(eb) eb.dispatchEvent(new Event('input',{bubbles:false}));
    hide();
  }
  function show(el){
    target=el;
    var now=new Date(); vy=now.getFullYear(); vm=now.getMonth();
    var m=(el.textContent||'').match(/(\d{4})\/(\d{1,2})/);
    if(m){ vy=parseInt(m[1],10); vm=parseInt(m[2],10)-1; }
    render();
    var r=el.getBoundingClientRect();
    pop.style.display='block';
    pop.style.left=Math.max(8, Math.min(r.left, window.innerWidth-272))+'px';
    pop.style.top=Math.min(r.bottom+6, window.innerHeight-330)+'px';
  }
  function hide(){ if(pop) pop.style.display='none'; target=null; }
  document.addEventListener('click', function(e){
    var v=e.target.closest('.np-v'); if(!v) return;
    var k=v.previousElementSibling;
    if(!k || !k.classList || !k.classList.contains('np-k')) return;
    if(!/날짜|읽기 시작|완독/.test(k.textContent||'')) return;
    if(!pop) build();
    show(v);
  });
})();

/* ══════════ HOLDINGS HUB — 편집 가능 (추가·수정·삭제·드래그, 클라우드 동기화) ══════════ */
(function(){
  var HUB_KEY='nn_hub_v1';
  /* 공용 토스트 (실행취소 지원) — 전역 1회 정의 */
  if(!window.__nnToast){
    window.__nnToast=function(msg, opts){
      opts=opts||{};
      var t=document.getElementById('nnToastEl');
      if(!t){ t=document.createElement('div'); t.id='nnToastEl'; t.className='nn-toast'; document.body.appendChild(t); }
      var undoBtn = opts.undo ? '<button type="button" class="nn-toast-undo">실행취소</button>' : '';
      t.innerHTML='<span class="nn-toast-msg">'+msg+'</span>'+undoBtn;
      t.className='nn-toast'+(opts.kind==='del'?' del':'');
      requestAnimationFrame(function(){ t.classList.add('show'); });
      clearTimeout(t.__tm);
      var dur = opts.undo ? 5000 : 2600;
      t.__tm=setTimeout(function(){ t.classList.remove('show'); }, dur);
      if(opts.undo){
        var ub=t.querySelector('.nn-toast-undo');
        if(ub) ub.onclick=function(){ clearTimeout(t.__tm); t.classList.remove('show'); try{ opts.undo(); }catch(e){} };
      }
    };
  }
  var SEED=[
    {url:'https://www.tesla.com',dom:'tesla.com',tag:'Automotive & Energy',name:'TESLA',desc:'FSD & ESS & ROBOTICS & ROBOTAXI',bg:'https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=800&q=80',color:'#ff4444'},
    {url:'https://www.nvidia.com',dom:'nvidia.com',tag:'AI Computing Platform',name:'NVIDIA',desc:'GPU를 필두로 하여 AI 내러티브를 지배하는 빅테크',bg:'https://images.unsplash.com/photo-1697577418970-95d99b5a55cf?auto=format&fit=crop&w=800&q=80',color:'#9cf500'},
    {url:'https://www.iren.com',dom:'iren.com',tag:'Next-Gen Data Center',name:'IREN',desc:'AI 데이터센터 & 전력 인프라 기업',bg:'https://images.unsplash.com/photo-1695668548342-c0c1ad479aee?auto=format&fit=crop&w=800&q=80',color:'#33ffcc'},
    {url:'https://www.rocketlabusa.com',dom:'rocketlabusa.com',tag:'Space Systems & Launch',name:'ROCKET LAB',desc:'항공우주 제조 & 발사 서비스 제공사',bg:'https://images.unsplash.com/photo-1516849841032-87cbac4d88f7?auto=format&fit=crop&w=800&q=80',color:'#ffffff'},
    {url:'https://www.roundhillinvestments.com',dom:'roundhillinvestments.com',tag:'Roundhill Investments',name:'DRAM ETF',desc:'메모리 반도체 산업 집중 ETF',bg:'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80',color:'#66f0ff'},
    {url:'https://www.google.com',dom:'google.com',tag:'Alphabet',name:'GOOGLE',desc:'세계 최대의 검색·AI·광고 플랫폼',bg:'https://images.unsplash.com/photo-1766371900950-929959f2bb67?auto=format&fit=crop&w=800&q=80',color:'#73a5ff'},
    {url:'https://www.circle.com',dom:'circle.com',tag:'Stablecoin Issuer',name:'CIRCLE',desc:'USDC 스테이블코인 발행사 · 디지털 달러',bg:'https://images.unsplash.com/photo-1671469904766-a3728219d3b7?auto=format&fit=crop&w=800&q=80',color:'#be9eff'},
    {url:'https://www.infleqtion.com',dom:'infleqtion.com',tag:'Quantum AI',name:'INFLEQTION',desc:'중성원자 양자컴퓨팅 기반 AI 스타트업',bg:'https://images.unsplash.com/photo-1507668077129-56e32842fceb?auto=format&fit=crop&w=800&q=80',color:'#ff9e80'}
  ];
  var hubEdit=false, dragIdx=-1;
  function load(){ try{ var s=localStorage.getItem(HUB_KEY); if(s){ var a=JSON.parse(s); if(Array.isArray(a)) return a; } }catch(e){} return SEED.slice(); }
  function save(a){ try{ localStorage.setItem(HUB_KEY, JSON.stringify(a)); }catch(e){} }
  function esc(s){ return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  /* ══════════ HOLDINGS HUB — 스테이지 (검은 캔버스 · 성좌 배치 · 호버 확장) ══════════ */
  /* 중앙 텍스트 영역(x 30~70 / y 33~67)을 피해 배치 */
  var HUB_POS=[
    [11,17],[21,29],[7,44],[16,57],[25,70],[13,84],
    [75,16],[87,28],[79,43],[91,57],[73,71],[86,83],
    [40,9],[59,7],[34,89],[57,91]
  ];
  var HUB_ANCH=[[16,45],[84,45],[50,10],[50,90]];
  function hubClusterOf(p){
    if(p[1]<14) return 2;
    if(p[1]>86) return 3;
    return p[0]<50 ? 0 : 1;
  }
  function removeStage(sec){ if(!sec) return; var st=sec.querySelector('.hub-stage'); if(st) st.remove(); }

  function buildStage(sec, data){
    if(!sec) return;
    removeStage(sec);
    var stage=document.createElement('div');
    stage.className='hub-stage';

    /* 연결선 */
    /* 카드별 위치: 사용자가 지정했으면 그 값, 없으면 기본 슬롯 순환 */
    function posOf(c,i){
      if(c && c.px!=null && c.py!=null) return [c.px, c.py];
      return HUB_POS[i % HUB_POS.length];
    }
    /* 2026-11-25: 선을 두 장(짝·홀)으로 나눠 그린다 — 선마다 따로 깜빡이던 것(SVG 안쪽 애니메이션 = 매 프레임 다시 그림)을
       '장' 단위 투명도 애니메이션(GPU 합성만)으로 바꿨다. 두 장의 박자를 엇갈려 예전처럼 선마다 다르게 숨 쉬는 느낌은 남긴다 */
    var linesA='', linesB='';
    for(var i=0;i<data.length;i++){
      var p=posOf(data[i],i), a=HUB_ANCH[hubClusterOf(p)];
      var ln='<line x1="'+p[0]+'" y1="'+p[1]+'" x2="'+a[0]+'" y2="'+a[1]+'"/>';
      if(i%2) linesB+=ln; else linesA+=ln;
    }
    /* 좌·우 앵커만 중앙 카피 쪽으로 연결 (글씨 앞에서 멈춤) · 상·하는 세로선이 글씨를 관통해 제외 */
    linesA+='<line class="hl-core" x1="'+HUB_ANCH[0][0]+'" y1="'+HUB_ANCH[0][1]+'" x2="29" y2="49"/>';
    linesB+='<line class="hl-core" x1="'+HUB_ANCH[1][0]+'" y1="'+HUB_ANCH[1][1]+'" x2="71" y2="49"/>';

    /* 중앙 카피 */
    var center=''
      + '<div class="hub-center">'
      +   '<div class="hub-eyebrow">CONVICTION</div>'
      +   '<h2 class="hub-headline">The companies<br/>I actually own.</h2>'
      +   '<p class="hub-lede">Every position in my portfolio — their official sites, filings, and stories, one hover away.</p>'
      +   '<p class="hub-lede-kr">카드에 마우스를 올리면 펼쳐지고, 클릭하면 공식 홈페이지로 이동합니다.</p>'
      + '</div>';

    /* 노드(축소 카드) */
    var nodes='';
    for(var n=0;n<data.length;n++){
      var c=data[n], pos=posOf(c,n);
      var side = pos[0]<50 ? 'r' : 'l';                 /* 팝업은 항상 좌/우로 (브릿지 정렬) */
      var vert = pos[1]<34 ? 'vt' : (pos[1]>66 ? 'vb' : 'vm');  /* 세로는 정렬만 */
      var thumb = c.bg
        ? '<span class="hn-img" style="background-image:url(\'' + esc(c.bg) + '\')"></span>'
        : '<span class="hn-img hn-img-plain"></span>';
      var mini = c.dom
        ? '<img class="hn-logo" src="https://www.google.com/s2/favicons?domain='+esc(c.dom)+'&sz=64" alt="" loading="lazy" onerror="this.style.display=\'none\'">'
        : '';
      var logoBig = c.dom ? '<img src="https://unavatar.io/'+esc(c.dom)+'?fallback=false" alt="" onerror="if(!this.__f){this.__f=1;this.src=\'https://www.google.com/s2/favicons?domain='+esc(c.dom)+'&sz=128\';}else{this.style.display=\'none\';}">' : '';
      var bgs = c.bg ? 'background-image:url(\'' + esc(c.bg) + '\')' : '';
      var cvar = c.color ? '--comp-hi:'+esc(c.color)+';' : '';
      nodes+='<div class="hub-node hn-'+side+' hn-'+vert+'" style="left:'+pos[0]+'%;top:'+pos[1]+'%;'+cvar+'--d:'+(n*0.42).toFixed(2)+'s;--dur:'+(8+(n%6)*1.4).toFixed(1)+'s" data-i="'+n+'">'
        + '<div class="hn-tile">'+thumb+mini+'</div>'
        + '<div class="hn-name">'+esc(c.name)+'</div>'
        + '<div class="hn-pop">'
        +   '<div class="comp-card is-visible">'
        +     '<div class="comp-bg" style="'+bgs+'"></div>'
        +     '<div class="comp-logo">'+logoBig+'</div>'
        +     '<div class="comp-content">'
        +       '<div class="comp-tag">'+esc(c.tag)+'</div>'
        +       '<div class="comp-name">'+esc(c.name)+'</div>'
        +       '<div class="comp-desc">'+esc(c.desc)+'</div>'
        +       '<a href="'+esc(c.url)+'" target="_blank" rel="noopener" class="comp-btn">홈페이지 <span class="cb-arrow">&#10142;</span></a>'
        +     '</div>'
        +   '</div>'
        + '</div>'
        + '</div>';
    }

    stage.innerHTML='<div class="hub-lw" aria-hidden="true">'
      + '<svg class="hub-lines hl-a" viewBox="0 0 100 100" preserveAspectRatio="none">'+linesA+'</svg>'
      + '<svg class="hub-lines hl-b" viewBox="0 0 100 100" preserveAspectRatio="none">'+linesB+'</svg></div>'+center+nodes;
    var gridEl=sec.querySelector('.company-grid');
    if(gridEl) sec.insertBefore(stage, gridEl); else sec.appendChild(stage);
    initHubExpand(sec);
  }

  /* ── 스크롤 확장: 안쪽 라운드 박스 → 화면 가득 (Anthropic 방식) ──
     2026-11-25 다시 만듦 (회장님: "스크롤할 때마다 약간씩 커지는 게 버벅여서 부자연스럽다")
     예전: 두 번에 걸쳐 단(段)으로 커졌다 — 단이 바뀔 때마다 섹션 자체의 폭 · 안쪽 여백 · 모서리를 0.85초 동안 바꿨고,
           그동안 매 프레임 섹션 안의 모든 것(제목 · 선 · 카드 · 그림자)을 다시 배치하고 다시 그렸다. 섹션을 가운데 맞추는
           translateX(-50%) 도 폭을 따라 매 프레임 바뀌어 안쪽이 통째로 다시 그려졌다. 1440px 에서 두 번째 단은 겨우 100px 라
           '툭' 하고 끊기는 느낌까지 더해졌다.
     지금: 섹션은 처음부터 화면 폭 그대로 두고(다시 배치할 일이 없다), 검은 바탕 · 테두리 · 둥근 모서리는 안이 빈 '액자' 한 장
           (.hub-frame · 자기 층)에만 그린다. 액자의 좌우 여백과 모서리만 연속으로 줄인다 — 매 프레임 하는 일은 빈 상자 하나의
           크기 바꾸기뿐이라 버벅일 일이 없다. 카드 · 선은 예전처럼 중간쯤에서 나타난다.
           안쪽(제목 · 카드 배치)의 폭은 예전 1단계 폭으로 고정 — 커질 때 제목줄이 옆으로 밀리던 것도 없어졌다.
     2026-11-27 한 번 더 (회장님: "스크롤에 따라 확장되는 효과를 그냥 부드럽게 쭉 이어지면서 자연스럽게 커지도록")
       남아 있던 끊김 두 가지를 없앴다.
       ① 마우스 휠은 한 칸씩 '툭툭' 굴러간다. 액자 폭을 스크롤 위치에 바로 붙여 두었더니 휠 한 칸마다 액자도 한 칸씩
          커졌다 멈췄다를 되풀이했다. 이제 스크롤 위치는 '목표'만 정하고, 화면의 액자는 임계 감쇠 용수철(critically damped
          spring)로 그 목표를 따라간다 — 휠 칸 사이가 메워져 굴리는 동안 끊김 없이 쭉 이어서 커지고, 멈출 때도 스르르
          멈춘다(넘치거나 되튀지 않는다). 커지는 구간도 조금 길게 잡았다(섹션 윗변이 화면 88% → 22%).
       ② 가운데 큰 글(HOLDINGS HUB 제목 묶음)은 0 → 0.6 → 1 세 칸으로 0.85초씩 커졌다(--hubP). 이제 액자와 같은 값으로
          단 없이 함께 커진다. 움직이는 동안만 자기 층(will-change)을 주고, 멈추면 풀어서 글자를 또렷하게 다시 그린다.
       매 프레임 하는 일은 숫자 몇 개 계산 + 빈 액자 크기 · 제목 크기 바꾸기뿐. 멈춰 있으면 아무것도 돌지 않는다.
       '움직임 줄이기' 설정이면 용수철 없이 바로 맞춘다. */
  var HUB_FX_CSS=[
    '.hub-section.hub-fx{max-width:none!important;padding-left:0!important;padding-right:0!important;border-radius:0!important;',
    '  background:transparent!important;border-color:transparent!important;box-shadow:none!important;transition:none!important}',
    '.hub-section.hub-fx.hub-step-2{border-left:1px solid transparent!important;border-right:1px solid transparent!important}',   /* 가득 단계에서 테두리를 빼며 1px 밀리던 것 방지 */
    '.hub-fx>.hub-frame{position:absolute;top:0;bottom:0;left:var(--hx,0px);right:var(--hx,0px);z-index:-1;pointer-events:none;',
    '  border-radius:var(--hr,0px);background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.16);',
    '  border-left-color:rgba(255,255,255,calc(.16 * var(--hb,1)));border-right-color:rgba(255,255,255,calc(.16 * var(--hb,1)));',
    '  box-shadow:0 30px 90px -40px rgba(0,0,0,.9);contain:strict;will-change:transform}',
    'html.nn-bgmode-hero:not(.nn-bgscroll-dark) .hub-fx>.hub-frame{display:none!important}',
    /* 안쪽 폭 — 제목줄은 처음 상자 안쪽 폭, 무대 · 편집 칸은 예전 1단계 안쪽 폭 (JS 가 화면 폭으로 계산해 넣는다) */
    '.hub-fx .port-header,.hub-fx .cove-line{max-width:min(1100px,var(--hub-hw,1032px))!important}',
    '.hub-fx .hub-stage{width:auto;max-width:var(--hub-cw,1252px);margin-left:auto;margin-right:auto}',
    '.hub-fx .company-grid{width:auto;max-width:var(--hub-hw,1032px);margin-left:auto;margin-right:auto}',   /* 편집 칸은 처음 상자 안쪽 폭 — 어느 단계에서 편집해도 액자 밖으로 안 나간다 */
    /* 가운데 큰 글 — 크기는 JS 가 액자와 같은 값으로 매 프레임 준다 (예전 0.85초 단계 전환은 끈다) */
    '.hub-fx .hub-center{transition:none!important}',
    /* 선: 두 장을 통째로 숨 쉬게(합성만) · 카드가 나타날 때 함께 나타난다 */
    '.hub-fx .hub-lw{position:absolute;inset:0;z-index:1;pointer-events:none;opacity:0;transition:opacity .9s cubic-bezier(.22,1,.36,1)}',
    '.hub-fx.hub-step-1 .hub-lw,.hub-fx.hub-step-2 .hub-lw{opacity:1}',
    '.hub-fx .hub-lines line{animation:none!important;opacity:1!important;transition:none!important}',
    '.hub-fx .hub-lines{will-change:opacity;animation:hubLinesBreath 7s ease-in-out infinite}',
    '.hub-fx .hub-lines.hl-b{animation-delay:-3.5s}',
    '@keyframes hubLinesBreath{0%,100%{opacity:.42}50%{opacity:.82}}',
    '@media (max-width:1100px){.hub-fx .hub-lw{display:none}}',
    '@media (prefers-reduced-motion:reduce){.hub-fx .hub-lines{animation:none;opacity:.62}}'
  ].join('\n');
  function hubFxCss(){
    if(document.getElementById('nnHubFxCss')) return;
    var s=document.createElement('style'); s.id='nnHubFxCss'; s.textContent=HUB_FX_CSS;
    (document.head||document.documentElement).appendChild(s);
  }
  var HUB_OMEGA=6.2;   /* 용수철 세기 — 클수록 빨리 따라붙는다 (6.2 → 휠을 멈추면 약 0.6초 안에 스르르 멈춤) */
  function initHubExpand(sec){
    if(!sec) return;
    if(sec.__expandBound){ if(sec.__hubRefresh) sec.__hubRefresh(); return; }   /* 무대를 다시 그렸을 때 — 새 제목 묶음에 지금 크기를 바로 준다 */
    sec.__expandBound=true;
    hubFxCss();
    var fr=null;
    for(var c=sec.firstElementChild;c;c=c.nextElementSibling){ if(c.classList.contains('hub-frame')){ fr=c; break; } }
    if(!fr){ fr=document.createElement('div'); fr.className='hub-frame'; fr.setAttribute('aria-hidden','true'); sec.insertBefore(fr, sec.firstChild); }
    sec.classList.add('hub-fx');
    var RM=!!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var MQ=window.matchMedia ? window.matchMedia('(max-width:1100px)') : null;
    var raf=0, geo=null, lastKey='', step=-1, need=true, first=true;
    var tgt=0, cur=0, vel=0, lastT=0, snapUntil=performance.now()+700;   /* 막 열렸을 때(브라우저가 스크롤 자리를 되살리는 동안)는 바로 맞춘다 */
    var cen=null, cenS=-1, cenLive=false;
    /* 화면 폭이 바뀔 때만 — 섹션 폭 · 안쪽 폭을 정한다 (스크롤 중에는 건드리지 않는다) */
    function measure(){
      var vw=document.documentElement.clientWidth||window.innerWidth||1200;
      var W0=Math.min(1080,vw-72), W1=Math.min(1340,vw-32);
      geo={vw:vw, W0:W0};
      sec.style.setProperty('width',vw+'px','important');
      sec.style.setProperty('--hub-hw',Math.max(0,W0-48)+'px');
      sec.style.setProperty('--hub-cw',Math.max(0,W1-88)+'px');
      lastKey='';
    }
    /* 목표: 섹션 윗변이 화면 88% 지점 → 22% 지점으로 올라오는 동안 0 → 1 */
    function target(){
      var r=sec.getBoundingClientRect(), vh=window.innerHeight||800;
      var p=(vh*0.88-r.top)/(vh*0.66);
      return p<0?0:(p>1?1:p);
    }
    /* 가운데 큰 글 — 액자와 같은 값으로 1 → 1.11 (휴대폰 배치에서는 손대지 않는다) */
    function center(e, moving){
      if(MQ && MQ.matches){ if(cen){ cen.style.transform=''; cen.style.willChange=''; } cen=null; cenS=-1; cenLive=false; return; }
      if(!cen || !cen.isConnected){ cen=sec.querySelector('.hub-center'); cenS=-1; cenLive=false; if(!cen) return; }
      if(moving && !cenLive){ cen.style.willChange='transform'; cenLive=true; }
      var s=1+0.11*e;
      if(Math.abs(s-cenS)>0.0002){ cenS=s; cen.style.transform='translate(-50%,-50%) scale('+s.toFixed(4)+')'; }
      if(!moving && cenLive){ cen.style.willChange=''; cenLive=false; }        /* 멈추면 층을 풀어 글자를 또렷하게 */
    }
    function paint(x, moving){
      var e=x*x*(3-2*x);                                   /* 양끝을 부드럽게 (smoothstep) */
      var W=geo.W0+(geo.vw-geo.W0)*e, hx=Math.max(0,(geo.vw-W)/2), R=30*(1-e);
      var key=hx.toFixed(1)+'|'+R.toFixed(1);
      if(key!==lastKey){
        lastKey=key;
        fr.style.setProperty('--hx',hx.toFixed(1)+'px');
        fr.style.setProperty('--hr',R.toFixed(1)+'px');
        fr.style.setProperty('--hb',Math.min(1,hx/18).toFixed(2));   /* 화면 가득에 가까워지면 좌우 테두리는 스르르 사라진다 */
      }
      center(e, moving);
      /* 카드 · 선 등장(1단계) · 가득(2단계) — 문턱 근처에서 떨리지 않게 올라갈 때와 내려갈 때 문턱을 달리 둔다 */
      var s=step<0?(e>=0.92?2:(e>=0.40?1:0)):step;
      if(s<1 && e>=0.40) s=1;
      if(s>=1 && e<0.28) s=0;
      if(s<2 && e>=0.92) s=2;
      if(s===2 && e<0.84) s=1;
      if(s!==step){
        step=s;
        sec.classList.remove('hub-step-0','hub-step-1','hub-step-2');
        sec.classList.add('hub-step-'+s);
      }
    }
    function frame(now){
      raf=0;
      if(!geo) measure();
      if(need){
        need=false; tgt=target();
        if(first || RM || now<snapUntil){ first=false; cur=tgt; vel=0; lastT=0; paint(cur,false); return; }   /* 처음 · 움직임 줄이기: 바로 맞춤 */
      }
      /* 임계 감쇠 용수철 — 정확한 해(프레임이 늦어도 같은 곡선) */
      var dt=lastT ? Math.max(0,Math.min(0.05,(now-lastT)/1000)) : 1/60; lastT=now;
      var x0=cur-tgt, c1=vel+HUB_OMEGA*x0, ex=Math.exp(-HUB_OMEGA*dt);
      cur=tgt+(x0+c1*dt)*ex;
      vel=(vel-HUB_OMEGA*c1*dt)*ex;
      var done=Math.abs(cur-tgt)<0.0005 && Math.abs(vel)<0.003;
      if(done){ cur=tgt; vel=0; lastT=0; }
      paint(cur<0?0:(cur>1?1:cur), !done);
      if(!done) raf=requestAnimationFrame(frame);
    }
    function kick(){ if(!raf) raf=requestAnimationFrame(frame); }
    function onScroll(){ need=true; kick(); }
    function onResize(){ geo=null; need=true; kick(); }
    sec.__hubRefresh=function(){ cen=null; cenS=-1; cenLive=false; lastKey=''; need=true; kick(); };
    sec.__hubState=function(){ return { tgt:tgt, cur:cur, vel:vel, step:step, live:!!raf }; };   /* 시험용 */
    window.addEventListener('scroll',onScroll,{passive:true});
    window.addEventListener('resize',onResize);
    frame(performance.now());
  }

  function render(){
    var grid=document.getElementById('hubGrid'); if(!grid) return;
    var data=load();
    var sec=grid.closest('.company-section');
    if(sec){ sec.classList.add('hub-section'); sec.classList.toggle('hub-editing-mode', !!hubEdit); }
    if(!hubEdit){ grid.innerHTML=''; buildStage(sec, data); return; }
    removeStage(sec);
    var h='';
    for(var i=0;i<data.length;i++){
      var c=data[i];
      var logo = c.dom ? '<img src="https://unavatar.io/'+esc(c.dom)+'?fallback=false" alt="" onerror="if(!this.__f){this.__f=1;this.src=\'https://www.google.com/s2/favicons?domain='+esc(c.dom)+'&sz=128\';}else{this.style.display=\'none\';}">' : '';
      var bg = c.bg ? 'background-image:url(\''+esc(c.bg)+'\')' : '';
      var cvar = c.color ? ' style="--comp-hi:'+esc(c.color)+'"' : '';
      h+='<div class="comp-card is-visible'+(hubEdit?' hub-editing':'')+'" data-i="'+i+'"'+cvar+(hubEdit?' draggable="true"':'')+'>'
        + '<div class="comp-bg" style="'+bg+'"></div>'
        + '<div class="comp-logo">'+logo+'</div>'
        + '<div class="comp-content">'
        + '<div class="comp-tag">'+esc(c.tag)+'</div>'
        + '<div class="comp-name">'+esc(c.name)+'</div>'
        + '<div class="comp-desc">'+esc(c.desc)+'</div>'
        + (hubEdit?'':'<a href="'+esc(c.url)+'" target="_blank" rel="noopener" class="comp-btn">홈페이지 <span class="cb-arrow">&#10142;</span></a>')
        + '</div>'
        + (hubEdit?'<div class="hub-card-ctrl"><button type="button" class="hub-cc-edit" onclick="window.hubEditCard('+i+')">✎</button><button type="button" class="hub-cc-del" onclick="window.hubDelCard('+i+')">✕</button></div>':'')
        + '</div>';
    }
    if(hubEdit){
      h+='<button type="button" class="comp-card is-visible hub-add-card" onclick="window.hubAddCard()"><div class="hub-add-inner"><span class="hub-add-plus">＋</span><span class="hub-add-txt">기업 추가</span></div></button>';
    }
    grid.innerHTML=h;
    if(hubEdit) bindDrag(grid);
  }

  function bindDrag(grid){
    var dragEl=null;
    grid.classList.add('hub-drag-live');
    var cards=grid.querySelectorAll('.comp-card[draggable="true"]');
    cards.forEach(function(card){
      card.addEventListener('dragstart',function(e){ dragEl=card; card.classList.add('hub-drag'); e.dataTransfer.effectAllowed='move'; try{ e.dataTransfer.setData('text/plain',''); }catch(_){} });
      card.addEventListener('dragend',function(){ if(dragEl) dragEl.classList.remove('hub-drag'); dragEl=null; commitOrder(grid); });
    });
    /* 그리드 전역 dragover: 마우스 위치 기준으로 dragEl을 실시간 재배치 → 다른 카드가 비켜남 */
    grid.addEventListener('dragover',function(e){
      e.preventDefault();
      if(!dragEl) return;
      var after=getDragAfter(grid, e.clientX, e.clientY);
      if(after==null){ var addBtn=grid.querySelector('.hub-add-card'); if(addBtn) grid.insertBefore(dragEl, addBtn); else grid.appendChild(dragEl); }
      else grid.insertBefore(dragEl, after);
    });
  }
  function getDragAfter(grid, x, y){
    var els=[].slice.call(grid.querySelectorAll('.comp-card[draggable="true"]:not(.hub-drag)'));
    var closest={dist:-Infinity, el:null};
    for(var i=0;i<els.length;i++){
      var b=els[i].getBoundingClientRect();
      var oy=y-(b.top+b.height/2), ox=x-(b.left+b.width/2);
      /* 같은 행 우선: y가 카드 범위 안이면 x로 판단 */
      var offset = (y < b.bottom && y > b.top) ? ox : (oy<0? -1e9 : 1e9);
      if(offset<0 && offset>closest.dist){ closest={dist:offset, el:els[i]}; }
    }
    return closest.el;
  }
  function commitOrder(grid){
    var order=[].slice.call(grid.querySelectorAll('.comp-card[draggable="true"]')).map(function(el){ return parseInt(el.getAttribute('data-i')); });
    var data=load(); var newData=order.map(function(i){ return data[i]; }).filter(Boolean);
    if(newData.length===data.length){ save(newData); render(); }
  }

  var hubSnapshot=null;
  window.hubToggleEdit=function(){
    hubEdit=!hubEdit;
    var b=document.getElementById('hubEditToggle'), cb=document.getElementById('hubCancelBtn');
    if(hubEdit){ hubSnapshot=JSON.stringify(load()); }
    if(b){ b.textContent=hubEdit?'✓ 완료':'✎ 편집'; b.classList.toggle('on',hubEdit); }
    if(cb){ cb.style.display=hubEdit?'':'none'; }
    if(!hubEdit && hubSnapshot){ window.__nnToast('✓ 변경사항이 저장되었습니다'); hubSnapshot=null; }
    render();
  };
  window.hubCancelEdit=function(){
    if(hubSnapshot!=null){ try{ localStorage.setItem(HUB_KEY, hubSnapshot); }catch(e){} }
    hubSnapshot=null; hubEdit=false;
    var b=document.getElementById('hubEditToggle'), cb=document.getElementById('hubCancelBtn');
    if(b){ b.textContent='✎ 편집'; b.classList.remove('on'); }
    if(cb){ cb.style.display='none'; }
    window.__nnToast('↩ 편집을 취소했습니다');
    render();
  };
  window.hubDelCard=function(i){ var data=load(); if(!data[i]) return; var removed=data[i], pos=i; data.splice(i,1); save(data); render(); window.__nnToast('🗑 "'+removed.name+'" 삭제됨', {kind:'del', undo:function(){ var d=load(); d.splice(pos,0,removed); save(d); render(); window.__nnToast('↩ 복원되었습니다'); }}); };
  window.hubAddCard=function(){ hubOpenModal(-1); };
  window.hubEditCard=function(i){ hubOpenModal(i); };

  window.hubShowImgHelp=function(ev){ ev.stopPropagation();
    hubHelpPop(ev.currentTarget, '🖼️ 배경 이미지 넣는 법',
      '<div class="hhp-step"><b>1.</b> 원하는 이미지를 웹에서 찾습니다 (<a href="https://unsplash.com" target="_blank" rel="noopener">Unsplash</a>·<a href="https://www.google.com/search?tbm=isch" target="_blank" rel="noopener">구글 이미지</a> 등).</div>'
     +'<div class="hhp-step"><b>2.</b> 이미지 위에서 <b>우클릭 → 이미지 주소 복사</b>를 누릅니다.</div>'
     +'<div class="hhp-step"><b>3.</b> 복사한 주소(https://…jpg/png 등)를 이 칸에 붙여넣습니다.</div>'
     +'<div class="hhp-tip">💡 비워두면 기본 배경이 적용됩니다.</div>');
  };
  window.hubShowLogoHelp=function(ev){ ev.stopPropagation();
    hubHelpPop(ev.currentTarget, '🏢 로고 자동 표시',
      '<div class="hhp-step">기업 <b>홈페이지 도메인</b>만 적으면 로고가 자동으로 표시됩니다.</div>'
     +'<div class="hhp-step">예: <b>tesla.com</b>, <b>nvidia.com</b>, <b>apple.com</b></div>'
     +'<div class="hhp-tip">💡 "https://"나 "www."는 빼고 도메인만 적어도 됩니다.</div>');
  };
  function hubClosePop(){
    var p=document.getElementById('hubHelpPop');
    if(p){ p.classList.remove('show'); setTimeout(function(){ if(p.parentNode) p.remove(); },170); }
    hubHelpPop._owner=null;
  }
  function hubHelpPop(anchorEl, title, body){
    var existing=document.getElementById('hubHelpPop');
    /* 같은 버튼을 다시 누르면 토글(닫기) */
    if(existing && hubHelpPop._owner===anchorEl){ hubClosePop(); return; }
    if(existing) existing.remove();
    var pop=document.createElement('div'); pop.id='hubHelpPop'; pop.className='hub-help-pop';
    pop.innerHTML='<div class="hhp-title">'+title+'</div>'+body;
    document.body.appendChild(pop);
    hubHelpPop._owner=anchorEl;
    var r=anchorEl.getBoundingClientRect();
    var pw=270, ph=pop.offsetHeight;
    var left=r.left, top=r.bottom+8;
    if(left+pw>window.innerWidth-10) left=window.innerWidth-10-pw;
    if(top+ph>window.innerHeight-10) top=r.top-ph-8;
    pop.style.left=Math.max(10,left)+'px'; pop.style.top=Math.max(10,top)+'px';
    requestAnimationFrame(function(){ pop.classList.add('show'); });
    /* 마우스가 팝업에 들어왔다 나가면 페이드아웃 */
    var entered=false;
    pop.addEventListener('mouseenter', function(){ entered=true; });
    pop.addEventListener('mouseleave', function(){ if(entered) hubClosePop(); });
    /* 바깥 클릭 시 닫기 */
    setTimeout(function(){
      document.addEventListener('click', function close(e){ var pp=document.getElementById('hubHelpPop'); if(!pp){ document.removeEventListener('click',close); return; } if(!pp.contains(e.target) && e.target!==anchorEl){ hubClosePop(); document.removeEventListener('click',close); } });
    },0);
  }
  function hubOpenModal(idx){
    var data=load();
    var c = idx>=0 ? data[idx] : {url:'',dom:'',tag:'',name:'',desc:'',bg:''};
    var ov=document.getElementById('hubModal'); if(ov) ov.remove();
    ov=document.createElement('div'); ov.id='hubModal'; ov.className='hub-modal-ov';
    ov.innerHTML='<div class="hub-modal">'
      +'<div class="hm-title">'+(idx>=0?'기업 카드 수정':'기업 카드 추가')+'</div>'
      +'<label class="hm-lb">기업명 (영문)</label><input class="hm-in" id="hmName" value="'+esc(c.name)+'" placeholder="예: TESLA">'
      +'<label class="hm-lb">태그 (분야)</label><input class="hm-in" id="hmTag" value="'+esc(c.tag)+'" placeholder="예: AI Computing Platform">'
      +'<label class="hm-lb">설명 (한글)</label><input class="hm-in" id="hmDesc" value="'+esc(c.desc)+'" placeholder="예: AI 반도체 선두 기업">'
      +'<label class="hm-lb">홈페이지 URL</label><input class="hm-in" id="hmUrl" value="'+esc(c.url)+'" placeholder="https://...">'
      +'<label class="hm-lb">로고 도메인 <span class="hm-hint">(로고 자동 표시)</span> <button type="button" class="hm-help-btn" onclick="window.hubShowLogoHelp(event)">?</button></label><input class="hm-in" id="hmDom" value="'+esc(c.dom)+'" placeholder="예: tesla.com">' 
      +'<label class="hm-lb">배경 이미지 URL <span class="hm-hint">(선택)</span> <button type="button" class="hm-help-btn" onclick="window.hubShowImgHelp(event)">?</button></label><input class="hm-in" id="hmBg" value="'+esc(c.bg)+'" placeholder="https://... (비우면 기본 배경)">' 
      +'<label class="hm-lb">상징 색상 <span class="hm-hint">(마우스 올릴 때 기업명 색)</span></label>'
      +'<div class="hm-color-row" id="hmColorRow">'
      +   ['#ff4444','#9cf500','#33ffcc','#ffffff','#66f0ff','#73a5ff','#be9eff','#ff9e80','#ffd24a','#4ae0a8'].map(function(col){ return '<button type="button" class="hm-sw'+(c.color===col?' sel':'')+'" data-col="'+col+'" style="background:'+col+'"></button>'; }).join('')
      +   '<input type="color" class="hm-color-pick" id="hmColorPick" value="'+(c.color&&/^#[0-9a-fA-F]{6}$/.test(c.color)?c.color:'#c9a96e')+'">'
      +'</div>'
      +'<label class="hm-lb">스테이지 위치 <span class="hm-hint">(비우면 자동 배치 · 0~100 %)</span></label>'
      +'<div class="hm-pos-row">'
      +   '<span class="hm-pos-lb">가로 X</span><input class="hm-in hm-pos" id="hmPx" type="number" min="0" max="100" value="'+(c.px!=null?c.px:'')+'" placeholder="자동">'
      +   '<span class="hm-pos-lb">세로 Y</span><input class="hm-in hm-pos" id="hmPy" type="number" min="0" max="100" value="'+(c.py!=null?c.py:'')+'" placeholder="자동">'
      +'</div>'
      +'<div class="hm-pos-hint">가운데 글씨 영역(가로 30~70 · 세로 33~67)은 피해서 지정하세요.</div>'
      +'<div class="nn-storage-bar" style="margin-top:10px"></div>'
      +'<div class="hm-btns"><button type="button" class="hm-btn hm-cancel">취소</button><button type="button" class="hm-btn hm-save">저장</button></div>'
      +'</div>';
    document.body.appendChild(ov);
    function close(){ ov.classList.remove('show'); setTimeout(function(){ if(ov.parentNode) ov.remove(); },200); }
    ov.querySelector('.hm-cancel').onclick=close;
    ov.onclick=function(e){ if(e.target===ov) close(); };
    /* 색 선택 */
    var selColor = c.color || '';
    var swRow=ov.querySelector('#hmColorRow');
    swRow.querySelectorAll('.hm-sw').forEach(function(sw){
      sw.onclick=function(){ selColor=sw.getAttribute('data-col'); swRow.querySelectorAll('.hm-sw').forEach(function(x){x.classList.remove('sel');}); sw.classList.add('sel'); };
    });
    ov.querySelector('#hmColorPick').oninput=function(){ selColor=this.value; swRow.querySelectorAll('.hm-sw').forEach(function(x){x.classList.remove('sel');}); };
    ov.querySelector('.hm-save').onclick=function(){
      var __bg=(ov.querySelector('#hmBg').value||'').trim();
      if(__bg && window.__nnCheckImgUrl){ var __c=window.__nnCheckImgUrl(__bg); if(!__c.ok) return; __bg=__c.url; }
      function __num(el){ var v=(el&&el.value||'').trim(); if(v==='') return null; var n=parseFloat(v); return isNaN(n)?null:Math.max(0,Math.min(100,n)); }
      var nc={ name:ov.querySelector('#hmName').value.trim(), tag:ov.querySelector('#hmTag').value.trim(), desc:ov.querySelector('#hmDesc').value.trim(), url:ov.querySelector('#hmUrl').value.trim(), dom:ov.querySelector('#hmDom').value.trim().replace(/^https?:\/\//,'').replace(/\/.*$/,''), bg:__bg, color:selColor,
        px:__num(ov.querySelector('#hmPx')), py:__num(ov.querySelector('#hmPy')) };
      if(!nc.name){ if(window.__nnToast) window.__nnToast('기업명을 입력하세요',{kind:'del'}); else alert('기업명을 입력하세요.'); return; }
      var d=load();
      if(idx>=0) d[idx]=nc; else d.push(nc);
      save(d); close(); render();
    };
    requestAnimationFrame(function(){ ov.classList.add('show'); if(window.__nnRenderStorage) window.__nnRenderStorage(); ov.querySelector('#hmName').focus(); });
  }

  /* 초기 렌더 + 클라우드 복원 후 재렌더 대응 */
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',render); else render();
  window.__hubRender=render;
})();


/* ══════════ REFERENCE DESK — 편집 가능 (레인·칩 추가·수정·삭제·드래그, 클라우드 동기화) ══════════ */
(function(){
  var RD_KEY='nn_refdesk_v1';
  /* 1회 마이그레이션: REAL ESTATE 레인에 재산세 계산기 추가 */
  (function(){
    try{
      if(localStorage.getItem('nn_rd_mig_tax')==='1') return;
      var raw=localStorage.getItem(RD_KEY);
      if(raw){
        var l=JSON.parse(raw);
        if(Array.isArray(l)){
          var lane=l.find(function(x){ return String(x.label||'').toUpperCase().indexOf('REAL')>=0; });
          if(lane && Array.isArray(lane.chips)){
            var exists=lane.chips.some(function(c){ return String(c.url||'').indexOf('xn--989a00a691bdfa717h')>=0; });
            if(!exists){
              lane.chips.push({url:'https://xn--989a00a691bdfa717h.com/%EC%9E%AC%EC%82%B0%EC%84%B8%EA%B3%84%EC%82%B0%EA%B8%B0',name:'재산세 계산기',desc:'주택 · 토지 · 상가 세액'});
              localStorage.setItem(RD_KEY, JSON.stringify(l));
            }
          }
        }
      }
      localStorage.setItem('nn_rd_mig_tax','1');
    }catch(e){}
  })();
  /* 1회 마이그레이션: INTELLIGENCE 레인에 App Economy Insights 추가 */
  (function(){
    try{
      if(localStorage.getItem('nn_rd_mig_aei')==='1') return;
      var raw=localStorage.getItem(RD_KEY);
      if(raw){
        var l=JSON.parse(raw);
        if(Array.isArray(l)){
          var lane=l.find(function(x){ return String(x.label||'').toUpperCase().indexOf('INTELLIGENCE')>=0; });
          if(lane && Array.isArray(lane.chips)){
            var exists=lane.chips.some(function(c){ return String(c.url||'').indexOf('appeconomyinsights')>=0; });
            if(!exists){
              lane.chips.push({url:'https://www.appeconomyinsights.com/',name:'App Economy Insights',desc:'기업 수익구조 인포그래픽'});
              localStorage.setItem(RD_KEY, JSON.stringify(l));
            }
          }
        }
      }
      localStorage.setItem('nn_rd_mig_aei','1');
    }catch(e){}
  })();
  var RD_SEED=[
    {label:'EQUITY',chips:[
      {url:'https://www.google.com/finance/beta',name:'Google Finance',desc:'글로벌 시세 플랫폼'},
      {url:'https://finance.yahoo.com/',name:'Yahoo Finance',desc:'글로벌 시세 플랫폼'},
      {url:'https://seekingalpha.com/',name:'Seeking Alpha',desc:'글로벌 퀀트 · 어닝'},
      {url:'https://finviz.com/',name:'Finviz',desc:'Heatmap'},
      {url:'https://kr.tradingview.com/',name:'TradingView',desc:'차트 · 지표'},
      {url:'https://stockanalysis.com/watchlist/',name:'StockAnalysis',desc:'PT 탐색'},
      {url:'https://finbox.com/',name:'Finbox',desc:'적정 주가 모델링'},
      {url:'https://fanding.kr/feeds',name:'팬딩',desc:'투자 커뮤니티'},
      {url:'https://padorbubu.com/',name:'파돌부부',desc:'아이렌 분석'},
      {url:'https://www.dataroma.com/',name:'Dataroma',desc:'고래 포트폴리오'},
    ]},
    {label:'ETF & FLOW',chips:[
      {url:'https://www.etf.com/',name:'ETF.com',desc:'미국 ETF 상세 분석'},
      {url:'https://kind.krx.co.kr/',name:'KIND 한국거래소',desc:'국내 자금 동향 · 공매도'},
      {url:'https://timeetf.co.kr/m11_view.php?idx=6&cate=001',name:'TIMEFOLIO AI ETF',desc:'구성종목 참고'},
    ]},
    {label:'RESEARCH',chips:[
      {url:'https://consensus.hankyung.com/analysis/list?skinType=industry',name:'한경 컨센서스',desc:'국내외 리포트 통합'},
      {url:'https://www.hankyung.com/globalmarket/usa-stock-nasdaq100',name:'한경 글로벌마켓',desc:'S&P500·나스닥'},
      {url:'https://securities.miraeasset.com/',name:'미래에셋 리서치',desc:'글로벌 투자 전략'},
      {url:'https://www1.kiwoom.com/h/invest/research/VAnalCCView?dummyVal=0',name:'키움증권 리서치',desc:'해외기업 분석'},
      {url:'https://www.hanaw.com/main/research/research/RC_080000_P.cmd?tabIdx=3',name:'하나증권 리서치',desc:'산업 및 매크로'},
      {url:'https://www.myasset.com/myasset/research/rs_list/rs_list.cmd?cd006=&cd007=RE02&cd008=&searchKeyGubun=&keyword=&jongMok_keyword=&keyword_in=&startCalendar=&endCalendar=&pgCnt=&page=1#spot',name:'유안타증권 리서치',desc:'글로벌 인더스트리'},
    ]},
    {label:'REAL ESTATE',chips:[
      {url:'https://land.naver.com/',name:'네이버 부동산',desc:'실거래가 · 시세'},
      {url:'https://kbland.kr/',name:'KB부동산',desc:'매물 통계 · 시세'},
      {url:'https://asil.kr/',name:'아실',desc:'아파트 빅데이터 분석'},
      {url:'https://xn--989a00a691bdfa717h.com/%EC%9E%AC%EC%82%B0%EC%84%B8%EA%B3%84%EC%82%B0%EA%B8%B0',name:'재산세 계산기',desc:'주택 · 토지 · 상가 세액'},
    ]},
    {label:'MACRO',chips:[
      {url:'https://www.saveticker.com/login',name:'오선 Save',desc:'실시간 뉴스'},
      {url:'https://kr.investing.com/',name:'Investing.com',desc:'실시간 속보 · 캘린더'},
      {url:'https://polymarket.com/ko',name:'Polymarket',desc:'예측 시장'},
      {url:'https://edition.cnn.com/markets/fear-and-greed',name:'Fear & Greed',desc:'CNN 공포탐욕지수'},
      {url:'https://www.forbes.com/real-time-billionaires/',name:'Forbes 부자 순위',desc:'글로벌 부자 순위'},
      {url:'https://companiesmarketcap.com/',name:'Market Cap Rank',desc:'시가총액 랭킹'},
      {url:'https://x.com/home',name:'X',desc:'Raw data & Article'},
      {url:'https://truthsocial.com/@realDonaldTrump',name:'Truth Social',desc:'트럼프 피드'},
      {url:'https://fred.stlouisfed.org/',name:'FRED',desc:'연준 경제 통계 데이터'},
      {url:'https://tradingeconomics.com/',name:'Trading Economics',desc:'글로벌 지표 캘린더'},
      {url:'https://ecos.bok.or.kr/',name:'ECOS 한국은행',desc:'국내 거시경제 지표'},
    ]},
    {label:'CRYPTO',chips:[
      {url:'https://cryptoquant.com/',name:'CryptoQuant',desc:'기관급 온체인 데이터'},
      {url:'https://coinmarketcap.com/ko/',name:'CoinMarketCap',desc:'글로벌 시세 · 점유율'},
      {url:'https://defillama.com/',name:'DefiLlama',desc:'디파이 TVL 자금 추적'},
    ]},
    {label:'INTELLIGENCE',chips:[
      {url:'http://openinsider.com/',name:'Open Insider',desc:'내부자 거래 추적'},
      {url:'https://shortvolume.com/index.php?t=GOOG',name:'Short Volume',desc:'공매도 데이터'},
      {url:'https://www.sec.gov/edgar/search/',name:'SEC EDGAR',desc:'미국 기업 공시 원문'},
      {url:'https://dart.fss.or.kr/',name:'DART 전자공시',desc:'국내 기업 공시 원문'},
      {url:'https://www.visualcapitalist.com/',name:'Visual Capitalist',desc:'글로벌 인포그래픽'},
      {url:'https://www.appeconomyinsights.com/',name:'App Economy Insights',desc:'기업 수익구조 인포그래픽'},
    ]},
  ];
  var rdEdit=false, dragChip=null; /* {lane,idx} */
  function load(){ try{ var s=localStorage.getItem(RD_KEY); if(s){ var a=JSON.parse(s); if(Array.isArray(a)) return a; } }catch(e){} return JSON.parse(JSON.stringify(RD_SEED)); }
  function save(a){ try{ localStorage.setItem(RD_KEY, JSON.stringify(a)); }catch(e){} }
  function esc(s){ return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  function render(){
    var host=document.getElementById('rdLanes'); if(!host) return;
    var data=load(); var h='';
    for(var li=0;li<data.length;li++){
      var lane=data[li];
      h+='<div class="ref-lane is-visible" data-lane="'+li+'">';
      h+='<div class="ref-lane-label">'+esc(lane.label)
        + (rdEdit?'<span class="rd-lane-ctrl"><button type="button" onclick="window.rdEditLane('+li+')">✎</button><button type="button" onclick="window.rdDelLane('+li+')">✕</button></span>':'')
        + '</div>';
      h+='<div class="ref-lane-chips">';
      for(var ci=0;ci<lane.chips.length;ci++){
        var c=lane.chips[ci];
        if(rdEdit){
          h+='<div class="ref-chip rd-chip-edit" draggable="true" data-lane="'+li+'" data-idx="'+ci+'">'
            +'<span class="rc-name">'+esc(c.name)+'</span><span class="rc-desc">'+esc(c.desc)+'</span>'
            +'<span class="rd-chip-ctrl"><button type="button" onclick="window.rdEditChip('+li+','+ci+')">✎</button><button type="button" onclick="window.rdDelChip('+li+','+ci+')">✕</button></span>'
            +'</div>';
        } else {
          h+='<a href="'+esc(c.url)+'" target="_blank" rel="noopener" class="ref-chip">'
            +'<span class="rc-name">'+esc(c.name)+'</span><span class="rc-desc">'+esc(c.desc)+'</span></a>';
        }
      }
      if(rdEdit){ h+='<button type="button" class="ref-chip rd-add-chip" onclick="window.rdAddChip('+li+')">＋ 링크 추가</button>'; }
      h+='</div></div>';
    }
    if(rdEdit){ h+='<button type="button" class="rd-add-lane" onclick="window.rdAddLane()">＋ 카테고리 추가</button>'; }
    host.innerHTML=h;
    if(rdEdit) bindDrag(host);
    try{ if(window.__rdBindLaneDrag) window.__rdBindLaneDrag(); }catch(e){}
    observeLanes(host);
    renderShowcase();
    applyView();
  }

  /* 레인이 화면에 들어오면 칩들이 순차적으로 떠오르며 등장 */
  function observeLanes(host){
    var lanes=host.querySelectorAll('.ref-lane');
    if(!('IntersectionObserver' in window)){ lanes.forEach(function(l){ l.classList.add('rl-in'); l.querySelectorAll('.ref-chip').forEach(function(ch){ ch.classList.add('rc-done'); }); }); return; }
    function markDone(lane){
      setTimeout(function(){
        lane.querySelectorAll('.ref-chip').forEach(function(ch){ ch.classList.add('rc-done'); });
      }, 1000);
    }
    var io=new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('rl-in'); markDone(e.target); io.unobserve(e.target); } });
    },{root:null,rootMargin:'0px 0px -8% 0px',threshold:0.15});
    lanes.forEach(function(l){ io.observe(l); });
  }

  function bindDrag(host){
    var dragEl=null;
    host.querySelectorAll('.rd-chip-edit').forEach(function(ch){
      ch.addEventListener('dragstart',function(e){ dragEl=ch; ch.classList.add('hub-drag'); e.dataTransfer.effectAllowed='move'; try{ e.dataTransfer.setData('text/plain',''); }catch(_){} });
      ch.addEventListener('dragend',function(){ if(dragEl) dragEl.classList.remove('hub-drag'); dragEl=null; commitChipOrder(host); });
    });
    /* 각 레인의 칩 영역에서 실시간 재배치 (레인 간 이동도 지원) */
    host.querySelectorAll('.ref-lane-chips').forEach(function(zone){
      zone.addEventListener('dragover',function(e){
        e.preventDefault();
        if(!dragEl) return;
        var after=getChipAfter(zone, e.clientX, e.clientY);
        if(after==null){ var addBtn=zone.querySelector('.rd-add-chip'); if(addBtn) zone.insertBefore(dragEl, addBtn); else zone.appendChild(dragEl); }
        else zone.insertBefore(dragEl, after);
      });
    });
  }
  function getChipAfter(zone, x, y){
    var els=[].slice.call(zone.querySelectorAll('.rd-chip-edit:not(.hub-drag)'));
    var closest={dist:-Infinity, el:null};
    for(var i=0;i<els.length;i++){
      var b=els[i].getBoundingClientRect();
      var offset = (y < b.bottom && y > b.top) ? (x-(b.left+b.width/2)) : ((y<(b.top+b.height/2))? -1e9 : 1e9);
      if(offset<0 && offset>closest.dist){ closest={dist:offset, el:els[i]}; }
    }
    return closest.el;
  }
  function commitChipOrder(host){
    var data=load();
    var lanes=[].slice.call(host.querySelectorAll('.ref-lane'));
    var newData=[];
    lanes.forEach(function(laneEl){
      var li=parseInt(laneEl.getAttribute('data-lane'));
      var src=data[li]; if(!src) return;
      var chips=[].slice.call(laneEl.querySelectorAll('.rd-chip-edit')).map(function(ch){
        return data[parseInt(ch.getAttribute('data-lane'))].chips[parseInt(ch.getAttribute('data-idx'))];
      }).filter(Boolean);
      newData.push({label:src.label, chips:chips});
    });
    if(newData.length===data.length){ save(newData); render(); }
  }

  /* ══════════ 쇼케이스 뷰 (ASML 스타일 — 좌 타이포·카테고리 / 우 드래그 카드) ══════════ */
  var RD_VIEW_KEY='nn_rd_view_v1';
  var rdView=(function(){ try{ return localStorage.getItem(RD_VIEW_KEY)==='full'?'full':'show'; }catch(e){ return 'show'; } })();
  var rdCatScroll=0;
  var rdShowCat=0;
  function rdsThumb(u){ return 'https://s0.wp.com/mshots/v1/'+encodeURIComponent(u)+'?w=700&h=980'; }
  function rdsThumb2(u){ return 'https://image.thum.io/get/width/700/crop/980/noanimate/'+u; }
  function rdsFav(u){
    var host=''; try{ host=new URL(u).hostname; }catch(e){}
    return 'https://www.google.com/s2/favicons?domain='+encodeURIComponent(host)+'&sz=128';
  }
  /* 썸네일 실패 시 2차 서비스 → 그래도 실패하면 로고 폴백 */
  window.__rdsImgFail=function(img){
    var alt=img.getAttribute('data-alt');
    if(alt && !img.__tried){ img.__tried=1; img.src=alt; return; }
    var p=img.parentNode;
    if(p){ p.classList.add('rds-fb'); }
    img.remove();
  };
  function applyView(){
    var sc=document.getElementById('rdShowcase'), ln=document.getElementById('rdLanes');
    var vb=document.getElementById('rdViewToggle');
    var full = rdEdit || rdView==='full';
    if(sc) sc.style.display = full?'none':'';
    if(ln) ln.style.display = full?'':'none';
    var sec=sc?sc.closest('.ref-lane-section'):null;
    if(sec){ sec.classList.add('rd-bleed'); sec.classList.toggle('rd-bleed-full', full); }
    if(vb){
      vb.textContent = (rdView==='full') ? '▦ 쇼케이스' : '☰ 전체 목록';
      vb.style.display = rdEdit ? 'none' : '';
    }
  }
  window.rdToggleView=function(){
    rdView = (rdView==='full') ? 'show' : 'full';
    try{ localStorage.setItem(RD_VIEW_KEY, rdView); }catch(e){}
    applyView();
  };
  function renderShowcase(){
    var sc=document.getElementById('rdShowcase'); if(!sc) return;
    var data=load();
    if(!data.length){ sc.innerHTML=''; return; }
    if(rdShowCat>=data.length) rdShowCat=0;
    var lane=data[rdShowCat]||{chips:[]};
    var cats=data.map(function(l,i){
      return '<button type="button" class="rds-cat'+(i===rdShowCat?' on':'')+'" data-i="'+i+'">'
        + '<span class="rdc-i">'+String(i+1).padStart(2,'0')+'</span>'
        + '<span class="rdc-lb">'+esc(l.label||'')+'</span>'
        + '<span class="rds-cat-n">'+((l.chips||[]).length)+'</span></button>';
    }).join('');
    var cards=(lane.chips||[]).map(function(c){
      return '<a class="rds-card" href="'+esc(c.url)+'" target="_blank" rel="noopener" draggable="false">'
        + '<span class="rds-img"><img src="'+esc(rdsThumb(c.url))+'" data-alt="'+esc(rdsThumb2(c.url))+'" alt="" loading="lazy" draggable="false" onerror="window.__rdsImgFail(this)">'
        +   '<img class="rds-fav" src="'+esc(rdsFav(c.url))+'" alt="" loading="lazy" draggable="false" onerror="this.remove()"></span>'
        + '<span class="rds-meta"><span class="rds-name">'+esc(c.name||'')+'</span>'
        +   (c.desc?'<span class="rds-desc">'+esc(c.desc)+'</span>':'')
        +   '<span class="rds-dash"></span></span>'
        + '</a>';
    }).join('');
    var total=data.reduce(function(a,l){ return a+((l.chips||[]).length); },0);
    sc.innerHTML=
      '<div class="rds-left">'
      + '<h3 class="rds-head">Every source,<br>one desk.</h3>'
      + '<div class="rds-rule"></div>'
      + '<p class="rds-sub">' + data.length + ' categories · ' + total + ' sources</p>'
      + '</div>'
      + '<div class="rds-right">'
      +   '<div class="rds-cats">'+cats+'</div>'
      +   '<div class="rds-stage">'
      +     '<div class="rds-strip" id="rdsStrip">'+(cards||'<div class="rds-none">이 카테고리에는 아직 링크가 없습니다.</div>')+'</div>'
      +     '<div class="rds-hint" id="rdsHint" aria-hidden="true">'
      +       '<span class="rdsh-a rdsh-l">&#8592;</span>'
      +       '<span class="rdsh-hand"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'
      +         '<path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11"/><path d="M12 11V4.5a1.5 1.5 0 0 1 3 0V11"/>'
      +         '<path d="M15 11V6.5a1.5 1.5 0 0 1 3 0V13"/><path d="M9 11V9a1.5 1.5 0 0 0-3 0v5.5"/>'
      +         '<path d="M6 14.5c0 3.6 2.6 6.5 6 6.5s6-2.9 6-6.5"/></svg></span>'
      +       '<span class="rdsh-a rdsh-r">&#8594;</span>'
      +     '</div>'
      +   '</div>'
      + '</div>';
    /* 카테고리 줄의 가로 스크롤 위치 복원 (전환해도 목록이 처음으로 튀지 않도록) */
    var catRow=sc.querySelector('.rds-cats');
    if(catRow){
      if(typeof rdCatScroll==='number' && rdCatScroll>0){ catRow.scrollLeft=rdCatScroll; }
      catRow.addEventListener('scroll', function(){ rdCatScroll=catRow.scrollLeft; }, {passive:true});
    }
    sc.querySelectorAll('.rds-cat').forEach(function(b){
      b.onclick=function(){
        var row=sc.querySelector('.rds-cats');
        if(row) rdCatScroll=row.scrollLeft;
        rdShowCat=parseInt(b.getAttribute('data-i'),10)||0;
        renderShowcase();
        /* 선택한 카테고리가 화면 밖이면 부드럽게 그 위치만 맞춤 */
        var row2=sc.querySelector('.rds-cats');
        var act=row2 && row2.querySelector('.rds-cat.on');
        if(row2 && act){
          var l=act.offsetLeft, w=act.offsetWidth, vs=row2.scrollLeft, vw=row2.clientWidth;
          if(l < vs+8){ row2.scrollTo({left:Math.max(0,l-16), behavior:'smooth'}); }
          else if(l+w > vs+vw-8){ row2.scrollTo({left:l+w-vw+16, behavior:'smooth'}); }
        }
      };
    });
    var stripEl=document.getElementById('rdsStrip');
    bindStripDrag(stripEl);
    if(stripEl){
      try{ if(localStorage.getItem('nn_rds_hint')==='1') sc.querySelector('.rds-hint').classList.add('hid'); }catch(e){}
      var hideHint=function(){
        var h=sc.querySelector('.rds-hint'); if(h) h.classList.add('hid');
        try{ localStorage.setItem('nn_rds_hint','1'); }catch(e){}
      };
      stripEl.addEventListener('pointerdown',hideHint,{once:true});
      stripEl.addEventListener('scroll',hideHint,{once:true,passive:true});
    }
    bindStripDrag(sc.querySelector('.rds-cats'));
  }
  function bindStripDrag(st){
    if(!st || st.__drag) return; st.__drag=true;
    /* 세로 휠 → 가로 스크롤 */
    st.addEventListener('wheel',function(e){
      if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){
        var max=st.scrollWidth-st.clientWidth;
        if(max<=0) return;
        var next=st.scrollLeft+e.deltaY;
        if(next>0 && next<max){ e.preventDefault(); st.scrollLeft=next; }
      }
    },{passive:false});
    var down=false, sx=0, sl=0, moved=false, over=0;
    function springBack(){
      if(!over){ st.style.transform=''; st.style.transition=''; return; }
      over=0;
      st.style.transition='transform .72s cubic-bezier(.16,1.62,.36,1)';  /* 탄력 스프링 */
      st.style.transform='translateX(0)';
      setTimeout(function(){ st.style.transition=''; st.style.transform=''; }, 760);
    }
    st.addEventListener('pointerdown',function(e){
      down=true; moved=false; sx=e.clientX; sl=st.scrollLeft;
      st.classList.add('dragging');
      st.style.transition=''; /* 드래그 중엔 즉시 반응 */
    });
    window.addEventListener('pointermove',function(e){
      if(!down) return;
      var dx=e.clientX-sx;
      if(Math.abs(dx)>4) moved=true;
      var target=sl-dx, max=Math.max(0, st.scrollWidth-st.clientWidth), o=0;
      if(target<0){ o=target; st.scrollLeft=0; }
      else if(target>max){ o=target-max; st.scrollLeft=max; }
      else { st.scrollLeft=target; }
      if(o){
        /* 저항: 끌수록 둔해지고 최대 120px까지만 늘어남 */
        var mag=Math.min(Math.abs(o)*0.42, 120);
        over=(o<0?-1:1)*mag;
        st.style.transform='translateX('+(-over)+'px)';
      }else if(over){
        over=0; st.style.transform='';
      }
    });
    window.addEventListener('pointerup',function(){
      if(down){ down=false; st.classList.remove('dragging'); springBack(); }
    });
    window.addEventListener('pointercancel',function(){
      if(down){ down=false; st.classList.remove('dragging'); springBack(); }
    });
    st.addEventListener('click',function(e){ if(moved){ e.preventDefault(); e.stopPropagation(); moved=false; } },true);
  }

  var rdSnapshot=null;
  window.rdToggleEdit=function(){
    rdEdit=!rdEdit;
    var b=document.getElementById('rdEditToggle'), cb=document.getElementById('rdCancelBtn');
    if(rdEdit){ rdSnapshot=JSON.stringify(load()); }
    if(b){ b.textContent=rdEdit?'✓ 완료':'✎ 편집'; b.classList.toggle('on',rdEdit); }
    if(cb){ cb.style.display=rdEdit?'':'none'; }
    if(!rdEdit && rdSnapshot){ window.__nnToast('✓ 변경사항이 저장되었습니다'); rdSnapshot=null; }
    render();
  };
  window.rdCancelEdit=function(){
    if(rdSnapshot!=null){ try{ localStorage.setItem(RD_KEY, rdSnapshot); }catch(e){} }
    rdSnapshot=null; rdEdit=false;
    var b=document.getElementById('rdEditToggle'), cb=document.getElementById('rdCancelBtn');
    if(b){ b.textContent='✎ 편집'; b.classList.remove('on'); }
    if(cb){ cb.style.display='none'; }
    window.__nnToast('↩ 편집을 취소했습니다');
    render();
  };
  window.rdDelChip=function(l,i){ var d=load(); if(!d[l]||!d[l].chips[i]) return; var removed=d[l].chips[i], pl=l, pi=i; d[l].chips.splice(i,1); save(d); render(); window.__nnToast('🗑 "'+removed.name+'" 삭제됨', {kind:'del', undo:function(){ var dd=load(); if(dd[pl]){ dd[pl].chips.splice(pi,0,removed); save(dd); render(); window.__nnToast('↩ 복원되었습니다'); } }}); };
  window.rdAddChip=function(l){ rdChipModal(l,-1); };
  window.rdEditChip=function(l,i){ rdChipModal(l,i); };
  window.rdDelLane=function(l){ var d=load(); if(!d[l]) return; var removed=d[l], pos=l; d.splice(l,1); save(d); render(); window.__nnToast('🗑 "'+removed.label+'" 카테고리 삭제됨', {kind:'del', undo:function(){ var dd=load(); dd.splice(pos,0,removed); save(dd); render(); window.__nnToast('↩ 복원되었습니다'); }}); };
  window.rdAddLane=function(){
    var run=function(name){
      name=String(name||'').trim(); if(!name) return;
      var d=load(); d.push({label:name,chips:[]}); save(d); render();
      if(window.__nnToast) window.__nnToast('\u2713 "'+name+'" 카테고리를 추가했습니다');
    };
    if(window.__nnPrompt) window.__nnPrompt({
      title:'새 카테고리', label:'이름', value:'',
      placeholder:'예: EQUITY · MACRO · 리서치', required:true, onOk:run
    });
    else { var n=prompt('새 카테고리 이름:',''); if(n!==null) run(n); }
  };
  window.rdEditLane=function(l){
    var d=load(); if(!d[l]) return;
    var run=function(name){
      name=String(name||'').trim(); if(!name) return;
      var dd=load(); if(!dd[l]) return;
      dd[l].label=name; save(dd); render();
    };
    if(window.__nnPrompt) window.__nnPrompt({
      title:'카테고리 이름', label:'이름', value:d[l].label, required:true, onOk:run
    });
    else { var n=prompt('카테고리 이름 수정:',d[l].label); if(n!==null) run(n); }
  };

  /* ── 카테고리 순서 바꾸기 (끌어다 놓기) ── */
  /* 편집 모드 상태를 밖에서도 읽을 수 있게 (드래그 바인딩이 참조) */
  window.__rdIsEdit=function(){ return !!rdEdit; };

  window.rdMoveLane=function(from,to){
    var d=load();
    if(from===to || from<0 || to<0 || from>=d.length || to>=d.length) return;
    var it=d.splice(from,1)[0];
    d.splice(to,0,it);
    save(d); render();
  };
  function bindLaneDrag(){
    var host=document.getElementById('refDeskFull') || document;
    var lanes=host.querySelectorAll('.ref-lane');
    var dragIdx=null;
    lanes.forEach(function(el,i){
      var editing = window.__rdIsEdit ? window.__rdIsEdit() : false;
      if(!editing){ el.removeAttribute('draggable'); el.classList.remove('rd-drag-on'); return; }
      el.setAttribute('draggable','true');
      el.classList.add('rd-drag-on');
      el.ondragstart=function(e){
        dragIdx=i; el.classList.add('rd-dragging');
        try{ e.dataTransfer.effectAllowed='move'; e.dataTransfer.setData('text/plain', String(i)); }catch(x){}
      };
      el.ondragend=function(){
        dragIdx=null; el.classList.remove('rd-dragging');
        lanes.forEach(function(o){ o.classList.remove('rd-over'); });
      };
      el.ondragover=function(e){ e.preventDefault(); el.classList.add('rd-over'); };
      el.ondragleave=function(){ el.classList.remove('rd-over'); };
      el.ondrop=function(e){
        e.preventDefault(); el.classList.remove('rd-over');
        var from=dragIdx;
        if(from===null){ try{ from=parseInt(e.dataTransfer.getData('text/plain'),10); }catch(x){} }
        if(from===null || isNaN(from)) return;
        window.rdMoveLane(from, i);
      };
    });
  }
  window.__rdBindLaneDrag=bindLaneDrag;

  function rdChipModal(lane,idx){
    var d=load();
    var c = idx>=0 ? d[lane].chips[idx] : {url:'',name:'',desc:''};
    var ov=document.getElementById('rdModal'); if(ov) ov.remove();
    ov=document.createElement('div'); ov.id='rdModal'; ov.className='hub-modal-ov';
    ov.innerHTML='<div class="hub-modal">'
      +'<div class="hm-title">'+(idx>=0?'링크 수정':'링크 추가')+'</div>'
      +'<label class="hm-lb">이름</label><input class="hm-in" id="rcName" value="'+esc(c.name)+'" placeholder="예: Yahoo Finance">'
      +'<label class="hm-lb">설명</label><input class="hm-in" id="rcDesc" value="'+esc(c.desc)+'" placeholder="예: 글로벌 시세 플랫폼">'
      +'<label class="hm-lb">URL</label><input class="hm-in" id="rcUrl" value="'+esc(c.url)+'" placeholder="https://...">'
      +'<div class="nn-storage-bar" style="margin-top:10px"></div>'
      +'<div class="hm-btns"><button type="button" class="hm-btn hm-cancel">취소</button><button type="button" class="hm-btn hm-save">저장</button></div>'
      +'</div>';
    document.body.appendChild(ov);
    function close(){ ov.classList.remove('show'); setTimeout(function(){ if(ov.parentNode) ov.remove(); },200); }
    ov.querySelector('.hm-cancel').onclick=close;
    ov.onclick=function(e){ if(e.target===ov) close(); };
    ov.querySelector('.hm-save').onclick=function(){
      var nc={ name:ov.querySelector('#rcName').value.trim(), desc:ov.querySelector('#rcDesc').value.trim(), url:ov.querySelector('#rcUrl').value.trim() };
      if(!nc.name){ if(window.__nnToast) window.__nnToast('이름을 입력하세요',{kind:'del'}); else alert('이름을 입력하세요.'); return; }
      var dd=load(); if(idx>=0) dd[lane].chips[idx]=nc; else dd[lane].chips.push(nc); save(dd); close(); render();
    };
    requestAnimationFrame(function(){ ov.classList.add('show'); if(window.__nnRenderStorage) window.__nnRenderStorage(); ov.querySelector('#rcName').focus(); });
  }

  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',render); else render();
  window.__rdRender=render;
})();


/* ══════════════════════════════════════════════════════════════════════
   API 키 입력칸 — 내가 뭘 넣었는지 확인할 수 있게
   비밀번호처럼 가려진 칸에 '보기' 버튼을 붙인다.
   붙여넣기 실수(앞뒤 공백·줄바꿈·따옴표)도 저장 전에 정리한다.
   ══════════════════════════════════════════════════════════════════════ */
(function(){
  if(window.__nnKeyReveal) return;
  window.__nnKeyReveal = true;

  var TARGETS = ['#ecosKey', '#csKey', '#aptKey', '#fmpKeyMacro', '#workerUrlMacro', '#finnhubKey'];

  function attach(inp){
    if(!inp || inp.__rev) return;
    inp.__rev = true;

    /* 감싸는 상자 */
    var wrap = document.createElement('span');
    wrap.className = 'nn-keywrap';
    inp.parentNode.insertBefore(wrap, inp);
    wrap.appendChild(inp);

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'nn-keyeye';
    btn.setAttribute('data-tip', '입력한 내용 보기');
    btn.textContent = '보기';
    wrap.appendChild(btn);

    var shown = false;
    btn.onclick = function(e){
      e.preventDefault(); e.stopPropagation();
      shown = !shown;
      inp.type = shown ? 'text' : 'password';
      btn.textContent = shown ? '숨기기' : '보기';
      btn.classList.toggle('on', shown);
      btn.setAttribute('data-tip', shown ? '다시 가리기' : '입력한 내용 보기');
    };

    /* 글자 수를 보여 주면 붙여넣기가 제대로 됐는지 바로 안다 */
    var cnt = document.createElement('span');
    cnt.className = 'nn-keycnt';
    wrap.appendChild(cnt);
    function paintCnt(){
      var v = inp.value || '';
      cnt.textContent = v ? (v.length + '자') : '';
      cnt.classList.toggle('warn', /^\s|\s$|[\r\n"']/.test(v));
    }
    inp.addEventListener('input', paintCnt);
    paintCnt();

    /* 붙여넣기 직후 눈에 보이지 않는 문자를 정리한다 */
    inp.addEventListener('paste', function(){
      setTimeout(function(){
        var v = (inp.value || '');
        var cleaned = v.replace(/[\r\n\t]/g, '').replace(/^["'\s]+|["'\s]+$/g, '');
        if(cleaned !== v){
          inp.value = cleaned;
          paintCnt();
          if(window.__nnToast) window.__nnToast('붙여넣은 값의 공백·따옴표를 정리했습니다');
        }
      }, 10);
    });
  }

  function scan(){
    TARGETS.forEach(function(sel){
      document.querySelectorAll(sel).forEach(attach);
    });
  }
  scan();
  /* 나중에 그려지는 칸도 붙잡는다 */
  var n = 0;
  var iv = setInterval(function(){ scan(); if(++n > 40) clearInterval(iv); }, 500);
  document.addEventListener('click', function(){ setTimeout(scan, 300); }, true);
})();

/* ══════════ 배경화면 관리 (목록·이름편집·추가삭제·자동전환) ══════════ */
(function(){
  var LIST_KEY='nn_bg_list_v1', CUR_KEY='nn_site_bg_v1', AUTO_KEY='nn_bg_auto_v1';
  var DEFAULT_BGS=[
    {id:'trading', name:'Blue Gradient',          url:'https://i.postimg.cc/nzQf9kNm/pexels-tima-miroshnichenko-5912576.jpg'},
    {id:'bg7',     name:'White & Beige',          url:'https://i.postimg.cc/L89ZtPvt/pexels-steve-13934811.jpg'},
    {id:'bg3',     name:'Trading Room',           url:'https://i.postimg.cc/kgnRXDDf/pexels-thales13-38412413.jpg'},
    {id:'bg5',     name:'Ocean View',             url:'https://i.postimg.cc/905r3QvP/pexels-doruqpasha-38023373.jpg'},
    {id:'bg8',     name:'Olympic Park',           url:'https://i.postimg.cc/dQG7g6xN/pexels-annyshatalova-8573211.jpg'},
    {id:'bg9',     name:'Seoul Nightscape',       url:'https://i.postimg.cc/cLnPcKH3/pexels-ethan-brooke-1123775-5038998.jpg'},
    {id:'times',   name:'Times Square Night',     url:'https://images.pexels.com/photos/12729169/pexels-photo-12729169.jpeg'}
  ];
  /* 예전에 한글로 저장된 기본 배경 이름을 영문으로 되돌린다 */
  (function migrateBgNames(){
    try{
      if(localStorage.getItem('nn_bg_name_en_v1') === '1') return;
      var raw = localStorage.getItem(LIST_KEY);
      if(raw){
        var l = JSON.parse(raw);
        if(Array.isArray(l)){
          var MAP = {};
          DEFAULT_BGS.forEach(function(d){ MAP[d.id] = d.name; });
          var changed = false;
          l.forEach(function(it){
            if(it && MAP[it.id] && /[\uAC00-\uD7A3]/.test(String(it.name||''))){
              it.name = MAP[it.id]; changed = true;
            }
          });
          if(changed) localStorage.setItem(LIST_KEY, JSON.stringify(l));
        }
      }
      localStorage.setItem('nn_bg_name_en_v1','1');
    }catch(e){}
  })();

  function loadList(){
    try{ var s=localStorage.getItem(LIST_KEY); if(s){ var a=JSON.parse(s); if(Array.isArray(a)&&a.length) return a; } }catch(e){}
    return JSON.parse(JSON.stringify(DEFAULT_BGS));
  }
  function saveList(a){ try{ localStorage.setItem(LIST_KEY, JSON.stringify(a)); }catch(e){} }
  function current(){ try{ return localStorage.getItem(CUR_KEY)||'trading'; }catch(e){ return 'trading'; } }
  function autoMode(){ try{ return localStorage.getItem(AUTO_KEY)||'5'; }catch(e){ return '5'; } }
  /* 1회 마이그레이션: 자동 전환 기본값을 3분으로 */
  (function(){
    try{
      if(localStorage.getItem('nn_bg_auto_mig')==='1') return;
      var cur=localStorage.getItem(AUTO_KEY);
      if(!cur || cur==='off') localStorage.setItem(AUTO_KEY,'3');
      localStorage.setItem('nn_bg_auto_mig','1');
    }catch(e){}
  })();
  function esc(s){ return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  /* ── 배경 렌더: 상시 2중 레이어(A/B) 크로스페이드 — 층위·캐스케이드 간섭 원천 차단 ── */
  var _bgA=null,_bgB=null,_bgActive=null;
  function ensureLayers(){
    if(_bgA&&_bgB) return;
    function mk(){
      var d=document.createElement('div');
      d.className='nn-bg-layer';
      d.style.cssText='position:fixed;top:0;left:0;z-index:-1;pointer-events:none;opacity:0;background-size:cover;background-position:center center;background-repeat:no-repeat';
      /* body>div{height:auto !important} 광역 패치 방어 — 인라인 !important로 치수 고정 */
      d.style.setProperty('width','100vw','important');
      d.style.setProperty('height','100vh','important');
      d.style.setProperty('max-height','100vh','important');
      document.body.appendChild(d); return d;
    }
    _bgA=mk(); _bgB=mk(); _bgActive=_bgA;
    document.documentElement.classList.add('bg-js'); /* 레이어 가동 → 의사요소 배경 투명화 (CSS 연동) */
  }
  function paintLayer(el,cssUrl){ el.style.backgroundImage='linear-gradient(rgba(10,10,14,0.02), rgba(6,6,8,0.05)), '+cssUrl; }
  /* rAF 수동 페이드 — CSS transition 의존 없이 매 프레임 직접 구동 (배칭·캐스케이드 무관) */
  function fadeIn(el,dur,done){
    el.style.transition='none';
    el.style.opacity='0';
    var t0=null;
    function step(ts){
      if(t0===null) t0=ts;
      var p=Math.min(1,(ts-t0)/dur);
      var e=p*p*(3-2*p); /* smoothstep */
      el.style.opacity=String(e);
      if(p<1) requestAnimationFrame(step);
      else if(done) done();
    }
    requestAnimationFrame(step);
  }
  function apply(id, fade){
    var list=loadList();
    var bg=list.find(function(b){return b.id===id;})||list[0];
    if(!bg) return;
    var cssUrl="url('"+bg.url+"')";
    if(!document.body){ document.documentElement.style.setProperty('--site-bg',cssUrl); return; } /* DOM 준비 전: 변수만 설정 (의사요소가 표시) — build()에서 재적용 */
    ensureLayers();
    if(!fade){
      document.documentElement.style.setProperty('--site-bg',cssUrl);
      paintLayer(_bgActive,cssUrl);
      _bgActive.style.opacity='1';
      ((_bgActive===_bgA)?_bgB:_bgA).style.opacity='0';
      var pim=new Image(); pim.src=bg.url;
      return;
    }
    var back=(_bgActive===_bgA)?_bgB:_bgA;
    var front=_bgActive;
    var started=false;
    function startFade(){
      if(started) return; started=true;
      paintLayer(back,cssUrl);
      document.body.appendChild(back);   /* 새 레이어를 항상 최상단으로 */
      _bgActive=back;
      fadeIn(back, 900, function(){
        front.style.opacity='0';         /* 완전히 덮인 뒤 이전 레이어 정리 */
        document.documentElement.style.setProperty('--site-bg',cssUrl);
      });
    }
    var im=new Image();
    im.onload=startFade;
    im.onerror=startFade;                /* 프리로드 실패해도 페이드 강행 (CSS 배경은 별도 로드) */
    im.src=bg.url;
    setTimeout(startFade, 1200);         /* 프리로드 지연 시에도 강행 */
  }
  function setBg(id){ try{ localStorage.setItem(CUR_KEY,id); }catch(e){} apply(id, true); renderMenu(); }
  /* ── 사진마다 밝기 — ☀ · ☾ 표시 · [자동 · 밝게 · 어둡게] (2026-12-16 §0-AZ 6단계) ──
     · 목록 항목에 tone:'light'|'dark' 를 적는다(없으면 자동). nn_bg_list_v1 은 ☁ SYNC 라 휴대폰 · 노트북이 같은 값
     · 자동일 때 표시는 nn-polish.js 가 재어 둔 축소본(📱 nn_bg_tone_v1)의 위쪽 5줄(약 40% — 메뉴 띠 · 머리글이 놓이는 곳) 평균 밝기 Y ≥ 0.30 → ☀
       못 읽은 사진은 ?, 아직 한 번도 안 띄운 사진은 · (띄우면 nn-polish 가 잰다)
     · window.__nnBgTone(주소?) → 'light' | 'dark' | '' — 지금 화면에 보이는 사진(--site-bg) 기준. 머리글(5단계)이 먼저 따른다
     · 바꾸면 document 에 'nn-bgtone' 알림 + 메뉴 띠 다시 보기(__nnNavUpdate — 메뉴 띠가 이 값을 따를지는 nn-polish.js 몫) */
  var TONE_KEY='nn_bg_tone_v1';
  function toneOf(b){ return (b && (b.tone==='light'||b.tone==='dark')) ? b.tone : ''; }
  function shownUrl(){
    var v=''; try{ v=document.documentElement.style.getPropertyValue('--site-bg'); }catch(e){}
    var m=/url\(\s*(['"]?)(.*?)\1\s*\)/.exec(v||''); return m?m[2]:'';
  }
  /* 재어 둔 밝기 — {Y} · {fail:true} · null(아직 모름) */
  function measured(url){
    var g=null;
    try{ var o=JSON.parse(localStorage.getItem(TONE_KEY)||'{}'); g=o && o[url]; }catch(e){ g=null; }
    if(g && g.fail) return { fail:true };
    if(!(g && g.px && g.w && g.h && g.px.length===g.w*g.h*3)) return null;
    function lin(v){ v/=255; return v<=0.04045 ? v/12.92 : Math.pow((v+0.055)/1.055,2.4); }
    var rows=Math.min(g.h, Math.max(1, Math.round(g.h*0.4))), r=0, gg=0, bb=0, n=0;
    for(var y=0;y<rows;y++) for(var x=0;x<g.w;x++){ var q=(y*g.w+x)*3; r+=g.px[q]; gg+=g.px[q+1]; bb+=g.px[q+2]; n++; }
    r/=n; gg/=n; bb/=n;
    return { Y:0.2126*lin(r)+0.7152*lin(gg)+0.0722*lin(bb) };
  }
  /* 목록 한 줄의 표시: {k:'light'|'dark'|'unk'|'wait', fix, tip} */
  function toneBadge(b){
    var t=toneOf(b);
    if(t) return { k:t, fix:true, tip:(t==='light'?'밝게':'어둡게')+'로 정해 둠' };
    var m=measured(b.url);
    if(m && m.fail) return { k:'unk', fix:false, tip:'자동 · 사진 서버가 읽기를 막아 밝기를 몰라요 — 이 사진을 띄우고 밝게 · 어둡게로 정해 주세요' };
    if(!m) return { k:'wait', fix:false, tip:'자동 · 아직 안 쟀어요(한 번 띄우면 잽니다)' };
    return { k:(m.Y>=0.30?'light':'dark'), fix:false, tip:'자동 · 재어 보니 '+(m.Y>=0.30?'밝음':'어두움') };
  }
  function fireTone(){
    try{
      var ev;
      if(typeof CustomEvent==='function') ev=new CustomEvent('nn-bgtone');
      else { ev=document.createEvent('Event'); ev.initEvent('nn-bgtone',false,false); }
      document.dispatchEvent(ev);
    }catch(e){}
    try{ if(window.__nnNavUpdate) window.__nnNavUpdate(); }catch(e){}
  }
  function setTone(id, tone){
    var l=loadList(), hit=false;
    for(var i=0;i<l.length;i++){
      if(l[i].id!==id) continue;
      if(tone==='light'||tone==='dark') l[i].tone=tone; else delete l[i].tone;
      hit=true; break;
    }
    if(!hit) return false;
    saveList(l); renderMenu(); fireTone();
    return true;
  }
  window.__nnBgTone=function(u){
    var url=u||shownUrl(), l=loadList(), i;
    for(i=0;i<l.length;i++) if(l[i].url===url) return toneOf(l[i]);
    if(!u && !url){ var cur=current(); for(i=0;i<l.length;i++) if(l[i].id===cur) return toneOf(l[i]); }
    return '';
  };
  window.__nnBgSetTone=function(tone, id){ return setTone(id||current(), tone); };
  window.__nnBgToneInfo=function(){
    return loadList().map(function(b){ var d=toneBadge(b); return { id:b.id, name:b.name, tone:toneOf(b)||'auto', shows:d.k, fixed:d.fix }; });
  };
  /* 커맨드 팔레트용 전역 */
  window.__bgNext=function(){
    var l=loadList(); if(!l.length) return;
    var cur=current(), i=l.findIndex(function(b){ return b.id===cur; });
    setBg(l[(i+1+l.length)%l.length].id);
  };
  window.__bgPrev=function(){
    var l=loadList(); if(!l.length) return;
    var cur=current(), i=l.findIndex(function(b){ return b.id===cur; });
    setBg(l[(i-1+l.length)%l.length].id);
  };
  window.__bgSetAuto=function(m){ setAuto(m); };
  window.__bgAdd=function(){ openAddBgModal(); };
  /* 최초 진입 배경도 페이드인 — 두 초기화 지점(모듈 로드·DOM 준비)이 중복 실행되지 않게 1회 가드 */
  var _bgInit=false;
  function initBg(){
    if(_bgInit) return;
    if(!document.body) return; /* DOM 준비 전이면 build()에서 재시도 */
    _bgInit=true;
    apply(current(), true);
  }

  /* 자동 전환 타이머 */
  var autoTimer=null;
  function setupAuto(){
    if(autoTimer){ clearInterval(autoTimer); autoTimer=null; }
    var mode=autoMode();
    if(mode==='off') return;
    var mins=parseInt(mode)||10;
    autoTimer=setInterval(function(){
      var list=loadList(); if(list.length<2) return;
      var cur=current(); var idx=list.findIndex(function(b){return b.id===cur;});
      var next=list[(idx+1)%list.length];
      setBg(next.id);
    }, mins*60000);
  }
  function setAuto(mode){ try{ localStorage.setItem(AUTO_KEY,mode); }catch(e){} setupAuto(); renderMenu(); }

  /* ── 배경 추가 모달 (구식 prompt 대체) ── */
  function openAddBgModal(){
    var prev=document.getElementById('bgAddModal'); if(prev) prev.remove();
    var ov=document.createElement('div'); ov.id='bgAddModal'; ov.className='bga-ov';
    ov.innerHTML='<div class="bga-card">'
      +'<div class="bga-head"><span class="bga-ic">🖼</span><div><div class="bga-title">배경화면 추가</div>'
      +'<div class="bga-sub">이미지 주소를 붙여넣으면 미리보기가 나타납니다</div></div></div>'
      +'<div class="bga-prev" id="bgaPrev"><span class="bga-prev-ph">미리보기</span></div>'
      +'<label class="bga-lb">이미지 주소 (URL)</label>'
      +'<input class="bga-in" id="bgaUrl" placeholder="https://i.postimg.cc/…jpg" autocomplete="off">'
      +'<label class="bga-lb" style="margin-top:11px">이름</label>'
      +'<input class="bga-in" id="bgaName" placeholder="내 배경" autocomplete="off">'
      +'<div class="bga-hint">캡처 이미지는 <b>postimg.cc</b> 등에 올린 뒤 <b>직접 링크</b>를 붙여넣으세요.</div>'
      +'<div class="bga-btns"><button type="button" class="bga-btn bga-cancel">취소</button>'
      +'<button type="button" class="bga-btn bga-save">추가</button></div>'
      +'</div>';
    document.body.appendChild(ov);
    var uIn=ov.querySelector('#bgaUrl'), nIn=ov.querySelector('#bgaName'), pv=ov.querySelector('#bgaPrev');
    function close(){ ov.classList.remove('show'); setTimeout(function(){ if(ov.parentNode) ov.remove(); },200); }
    uIn.oninput=function(){
      var v=this.value.trim();
      if(v){ pv.innerHTML='<img src="'+v.replace(/"/g,'&quot;')+'" alt="" onerror="this.parentNode.innerHTML=\'<span class=&quot;bga-prev-err&quot;>이미지를 불러올 수 없어요</span>\'">'; }
      else { pv.innerHTML='<span class="bga-prev-ph">미리보기</span>'; }
    };
    function submit(){
      var url=(uIn.value||'').trim();
      if(!url){ if(window.__nnToast) window.__nnToast('이미지 주소를 입력해 주세요',{kind:'del'}); uIn.focus(); return; }
      if(window.__nnCheckImgUrl){ var c=window.__nnCheckImgUrl(url); if(!c.ok) return; url=c.url; }
      var name=(nIn.value||'').trim()||'내 배경';
      var l=loadList();
      l.push({id:'user_'+Date.now(), name:name, url:url});
      saveList(l); renderMenu(); close();
      if(window.__nnToast) window.__nnToast('✓ "'+name+'" 배경이 추가되었습니다');
    }
    ov.querySelector('.bga-cancel').onclick=close;
    ov.querySelector('.bga-save').onclick=submit;
    ov.onclick=function(e){ if(e.target===ov) close(); };
    ov.addEventListener('keydown',function(e){ if(e.key==='Enter'){ e.preventDefault(); submit(); } if(e.key==='Escape') close(); });
    requestAnimationFrame(function(){ ov.classList.add('show'); uIn.focus(); });
  }

  function toneCss(){
    if(document.getElementById('nnBgToneCss')) return;
    var st=document.createElement('style'); st.id='nnBgToneCss';
    st.textContent=[
      '.bgm-tone{flex-shrink:0;width:18px;height:18px;margin-left:-4px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:11.5px;line-height:1;color:rgba(255,255,255,.28)}',
      '.bgm-tone.t-light{color:#f2d27a}',
      '.bgm-tone.t-dark{color:#a9bde0}',
      '.bgm-tone.t-unk{color:rgba(255,255,255,.45);font-size:10px;font-weight:700}',
      '.bgm-tone.fix{box-shadow:inset 0 0 0 1px rgba(201,169,110,.7);background:rgba(201,169,110,.12)}'
    ].join('\n');
    (document.head||document.documentElement).appendChild(st);
  }
  function build(){
    toneCss();
    initBg(); /* DOM 준비 후 최초 배경 페이드인 */
    var menu=document.createElement('div');
    menu.id='bgSwitchMenu'; menu.className='bg-switch-menu';
    document.body.appendChild(menu);
    renderMenu();
    var btn=document.getElementById('bgSwitchBtn');
    if(btn) btn.onclick=function(e){ e.stopPropagation(); var m=document.getElementById('bgSwitchMenu');
      if(m){ if(!m.classList.contains('show')){
        renderMenu();                                                          /* 그사이 잰 밝기 · 받은 값으로 (§0-AZ 6단계) */
        var r=btn.getBoundingClientRect();
        var txt=btn.querySelector('.bgn-txt');
        var tr=(txt && txt.offsetWidth) ? txt.getBoundingClientRect() : r;   /* BACKDROP 글씨 기준 */
        var anchor=tr.left + tr.width/2;                                      /* 글씨 중심 */
        var mw=m.offsetWidth||274;
        m.style.left=Math.max(10, Math.min(anchor - mw/2, window.innerWidth - mw - 10))+'px';
        var top=r.bottom+10;
        m.style.top=top+'px';
        /* 화면 아래로 잘리지 않도록 남은 높이에 맞춤 */
        m.style.setProperty('max-height', Math.max(220, window.innerHeight - top - 16)+'px', 'important');
        m.style.setProperty('height','auto','important');
        m.style.setProperty('overflow-y','auto','important');
      } m.classList.toggle('show'); } };
    window.addEventListener('resize', function(){
      var m=document.getElementById('bgSwitchMenu');
      if(m && m.classList.contains('show')){
        var t=parseFloat(m.style.top)||70;
        m.style.setProperty('max-height', Math.max(220, window.innerHeight - t - 16)+'px', 'important');
      }
    }, {passive:true});
    document.addEventListener('click',function(e){ var m=document.getElementById('bgSwitchMenu'); if(m && m.classList.contains('show') && !m.contains(e.target) && e.target.id!=='bgSwitchBtn' && !e.target.closest('#bgSwitchBtn')){ m.classList.remove('show'); } });
  }

  function renderMenu(){
    var menu=document.getElementById('bgSwitchMenu'); if(!menu) return;
    var list=loadList(), cur=current(), mode=autoMode();
    var h='<div class="bgm-title">배경화면</div>';
    h+=list.map(function(b,i){
      return '<div class="bgm-item'+(b.id===cur?' sel':'')+'" data-id="'+b.id+'">'
        +'<span class="bgm-thumb" style="background-image:url(\''+esc(b.url)+'\')"></span>'
        +(function(){ var d=toneBadge(b); return '<span class="bgm-tone t-'+d.k+(d.fix?' fix':'')+'" title="'+esc(d.tip)+'" aria-label="'+esc(d.tip)+'">'+(d.k==='light'?'☀':d.k==='dark'?'☾':d.k==='unk'?'?':'·')+'</span>'; })()
        +'<span class="bgm-name">'+esc(b.name)+'</span>'
        +(b.id===cur?'<span class="bgm-check">✓</span>':'')
        +'<span class="bgm-ctrl"><button type="button" class="bgm-edit" data-i="'+i+'" title="이름 편집">✎</button><button type="button" class="bgm-del" data-i="'+i+'" title="삭제">✕</button></span>'
        +'</div>';
    }).join('');
    h+='<button type="button" class="bgm-add" id="bgmAdd">＋ 배경 추가</button>';
    h+='<div class="bgm-divider"></div>';
    /* 지금 사진의 밝기 — 자동 · 밝게 · 어둡게 (§0-AZ 6단계) */
    var curB=null; for(var ci=0;ci<list.length;ci++){ if(list[ci].id===cur){ curB=list[ci]; break; } }
    if(curB){
      var ct=toneOf(curB), cd=toneBadge(curB);
      h+='<div class="bgm-auto-row"><span class="bgm-auto-label">사진 밝기</span><div class="bgm-auto-opts">'
        +[['auto','자동'],['light','☀ 밝게'],['dark','☾ 어둡게']].map(function(o){
          var on=(o[0]==='auto') ? !ct : (ct===o[0]);
          return '<button type="button" class="bgm-mode-opt bgm-tone-opt'+(on?' sel':'')+'" data-tone="'+o[0]+'">'+o[1]+'</button>';
        }).join('')+'</div></div>';
      h+='<div class="bgm-note">'+esc(curB.name)+' — '+(ct
        ? (ct==='light' ? '밝은 사진으로 정해 둠. 탭 머리글을 먹색으로 보여 줘요.' : '어두운 사진으로 정해 둠. 탭 머리글을 흰 글씨로 보여 줘요.')
        : (cd.k==='unk' ? '사진 서버가 읽기를 막아 밝기를 몰라요. 밝게 · 어둡게로 정해 주세요.'
          : cd.k==='wait' ? '아직 밝기를 재는 중이에요.'
          : '재어 보니 '+(cd.k==='light'?'밝아요(☀)':'어두워요(☾)')+'. 자동이 맞지 않으면 직접 정해 주세요.'))
        +'</div>';
      h+='<div class="bgm-divider"></div>';
    }
    h+='<div class="bgm-auto-row"><span class="bgm-auto-label">자동 전환</span><div class="bgm-auto-opts">'
      +[['off','끄기'],['3','3분'],['5','5분'],['10','10분'],['30','30분']].map(function(o){
        return '<button type="button" class="bgm-auto-opt'+(mode===o[0]?' sel':'')+'" data-mode="'+o[0]+'">'+o[1]+'</button>';
      }).join('')+'</div></div>';
    h+='<div class="bgm-divider"></div>';
    /* 배경 표시 방식 */
    var bmode='hero', bscroll='light';
    try{ bmode=localStorage.getItem('nn_bg_mode_v1')||'hero'; bscroll=localStorage.getItem('nn_bg_scroll_v1')||'light'; }catch(e){}
    h+='<div class="bgm-auto-row"><span class="bgm-auto-label">배경 표시</span><div class="bgm-auto-opts">'
      +'<button type="button" class="bgm-mode-opt'+(bmode==='fixed'?' sel':'')+'" data-bmode="fixed">계속 보임</button>'
      +'<button type="button" class="bgm-mode-opt'+(bmode==='hero'?' sel':'')+'" data-bmode="hero">첫 화면만</button>'
      +'</div></div>';
    h+='<div class="bgm-note">'+(bmode==='hero'
      ? '첫 화면에서는 배경화면이 꽉 차게 보이고, 스크롤을 내리면 단색 바탕으로 넘어갑니다.'
      : '스크롤을 내려도 배경화면이 그대로 보입니다.')+'</div>';
    if(bmode==='hero'){
      h+='<div class="bgm-auto-row"><span class="bgm-auto-label">스크롤 바탕</span><div class="bgm-auto-opts">'
        +'<button type="button" class="bgm-mode-opt'+(bscroll==='dark'?' sel':'')+'" data-bscroll="dark">어둡게</button>'
        +'<button type="button" class="bgm-mode-opt'+(bscroll==='light'?' sel':'')+'" data-bscroll="light">밝게</button>'
        +'</div></div>';
    }
    h+='<div class="bgm-divider"></div>';
    h+='<button type="button" class="bgm-opacity" id="bgmOpacity">🎚 패널 투명도 조절</button>';
    menu.innerHTML=h;
    /* 배경 표시 방식 적용 */
    function applyBgMode(){
      var m2='hero', c2='light';
      try{ m2=localStorage.getItem('nn_bg_mode_v1')||'hero'; c2=localStorage.getItem('nn_bg_scroll_v1')||'light'; }catch(e){}
      var r=document.documentElement;
      r.classList.toggle('nn-bgmode-hero', m2==='hero');
      r.classList.toggle('nn-bgscroll-dark', m2==='hero' && c2==='dark');
      if(window.__bgScrollUpdate) window.__bgScrollUpdate();
    }
    window.__bgApplyMode=applyBgMode;
    menu.querySelectorAll('[data-bmode]').forEach(function(b){
      b.onclick=function(e){ e.stopPropagation();
        var mv=b.getAttribute('data-bmode');
        try{
          localStorage.setItem('nn_bg_mode_v1', mv);
        }catch(x){}
        applyBgMode(); renderMenu();
      };
    });
    menu.querySelectorAll('[data-bscroll]').forEach(function(b){
      b.onclick=function(e){ e.stopPropagation();
        try{ localStorage.setItem('nn_bg_scroll_v1', b.getAttribute('data-bscroll')); }catch(x){}
        applyBgMode(); renderMenu();
      };
    });
    var opB=menu.querySelector('#bgmOpacity');
    if(opB) opB.onclick=function(e){ e.stopPropagation(); if(window.__panelOpacityOpen) window.__panelOpacityOpen(); };
    /* 배경 선택 (컨트롤 버튼 제외 영역 클릭) */
    menu.querySelectorAll('.bgm-item').forEach(function(it){
      it.addEventListener('click',function(e){
        if(e.target.closest('.bgm-ctrl')) return;
        setBg(it.getAttribute('data-id'));
        if(window.__nnToast) window.__nnToast('🌆 배경화면이 변경되었습니다');
      });
    });
    /* 이름 편집 */
    menu.querySelectorAll('.bgm-edit').forEach(function(b){
      b.onclick=function(e){ e.stopPropagation();
        var i=parseInt(b.getAttribute('data-i')); var l=loadList();
        var run=function(nm){
          nm=String(nm||'').trim(); if(!nm) return;
          var ll=loadList(); if(!ll[i]) return;
          ll[i].name=nm; saveList(ll); renderMenu();
        };
        if(window.__nnPrompt) window.__nnPrompt({title:'배경화면 이름', label:'이름', value:(l[i]||{}).name||'', required:true, onOk:run});
        else { var nm0=prompt('배경화면 이름:', (l[i]||{}).name||''); if(nm0!==null) run(nm0); }
      };
    });
    /* 삭제 (토스트 실행취소) */
    menu.querySelectorAll('.bgm-del').forEach(function(b){
      b.onclick=function(e){ e.stopPropagation();
        var i=parseInt(b.getAttribute('data-i')); var l=loadList();
        if(l.length<=1){ if(window.__nnToast) window.__nnToast('마지막 배경은 삭제할 수 없습니다'); return; }
        var removed=l[i], pos=i;
        l.splice(i,1); saveList(l);
        if(removed.id===current()) setBg(l[0].id); else renderMenu();
        if(window.__nnToast) window.__nnToast('🗑 "'+removed.name+'" 삭제됨',{kind:'del',undo:function(){ var ll=loadList(); ll.splice(pos,0,removed); saveList(ll); renderMenu(); if(window.__nnToast) window.__nnToast('↩ 복원되었습니다'); }});
      };
    });
    /* 추가 */
    var add=menu.querySelector('#bgmAdd');
    if(add) add.onclick=function(e){ e.stopPropagation(); openAddBgModal(); };
    /* 사진 밝기 (§0-AZ 6단계) */
    menu.querySelectorAll('[data-tone]').forEach(function(b){
      b.onclick=function(e){ e.stopPropagation();
        var tv=b.getAttribute('data-tone');
        setTone(current(), tv==='auto' ? '' : tv);
        if(window.__nnToast) window.__nnToast(tv==='auto' ? '사진 밝기를 자동으로 봅니다' : (tv==='light' ? '☀ 이 사진을 밝은 사진으로 정했어요' : '☾ 이 사진을 어두운 사진으로 정했어요'));
      };
    });
    /* 자동 전환 옵션 */
    menu.querySelectorAll('.bgm-auto-opt').forEach(function(b){
      b.onclick=function(e){ e.stopPropagation(); setAuto(b.getAttribute('data-mode'));
        if(window.__nnToast) window.__nnToast(b.getAttribute('data-mode')==='off'?'자동 전환을 껐습니다':'🔄 '+b.textContent+'마다 자동 전환됩니다'); };
    });
  }

  /* 1회 마이그레이션: 기존 저장 목록의 이름·순서를 새 체계로 갱신 */
  (function(){
    try{
      if(localStorage.getItem('nn_bg_mig_v2')!=='1'){
        var MAP={'트레이딩룸':['Blue Gradient',0],'시티뷰3':['Ocean View',1],'시티뷰1':['Trading Room',2],'시티뷰2':['White & Beige',3],'타임스퀘어야경':['Times Square Night',4],'별이빛나는밤':['New York Night Skyline',5]};
        var raw=localStorage.getItem(LIST_KEY);
        if(raw){
          var l=JSON.parse(raw);
          if(Array.isArray(l)&&l.length){
            var norm=function(s){ return String(s||'').replace(/\s+/g,''); };
            l.forEach(function(b){ var m=MAP[norm(b.name)]; if(m){ b.name=m[0]; b.__o=m[1]; } else { b.__o=99; } });
            l.sort(function(a,b){ return a.__o-b.__o; });
            l.forEach(function(b){ delete b.__o; });
            localStorage.setItem(LIST_KEY, JSON.stringify(l));
          }
        }
        localStorage.setItem('nn_bg_mig_v2','1');
      }
    }catch(e){}
    /* v3: 기본 배경 'New York Night Skyline' 제거 */
    try{
      if(localStorage.getItem('nn_bg_mig_v3')!=='1'){
        var raw3=localStorage.getItem(LIST_KEY);
        if(raw3){
          var l3=JSON.parse(raw3);
          if(Array.isArray(l3)){
            var f3=l3.filter(function(b){ return b.id!=='bg6' && String(b.name||'').replace(/\s+/g,'')!=='NewYorkNightSkyline'; });
            if(f3.length) localStorage.setItem(LIST_KEY, JSON.stringify(f3));
            if(localStorage.getItem(CUR_KEY)==='bg6' && f3.length) localStorage.setItem(CUR_KEY, f3[0].id);
          }
        }
        localStorage.setItem('nn_bg_mig_v3','1');
      }
    }catch(e){}
    /* v4: 기본 배경 'Seoul'(bg4) 제거 + 신규 3종(bg7·bg8·bg9) 추가 */
    try{
      if(localStorage.getItem('nn_bg_mig_v4')!=='1'){
        var raw4=localStorage.getItem(LIST_KEY);
        if(raw4){
          var l4=JSON.parse(raw4);
          if(Array.isArray(l4)){
            /* Seoul 제거 (id 또는 이름 기준) */
            l4=l4.filter(function(b){ return b.id!=='bg4' && String(b.name||'').replace(/\s+/g,'')!=='Seoul'; });
            /* 신규 기본 배경 중, 사용자 목록에 없는 것만 추가 */
            var adds=[
              {id:'bg7', name:'White & Beige',   url:'https://i.postimg.cc/L89ZtPvt/pexels-steve-13934811.jpg'},
              {id:'bg8', name:'Olympic Park',     url:'https://i.postimg.cc/dQG7g6xN/pexels-annyshatalova-8573211.jpg'},
              {id:'bg9', name:'Seoul Nightscape', url:'https://i.postimg.cc/cLnPcKH3/pexels-ethan-brooke-1123775-5038998.jpg'}
            ];
            adds.forEach(function(nb){
              var has=l4.some(function(b){ return b.id===nb.id || b.url===nb.url; });
              if(!has) l4.push(nb);
            });
            localStorage.setItem(LIST_KEY, JSON.stringify(l4));
            /* Seoul을 배경으로 쓰고 있었으면 첫 배경으로 폴백 */
            if(localStorage.getItem(CUR_KEY)==='bg4' && l4.length) localStorage.setItem(CUR_KEY, l4[0].id);
          }
        }
        localStorage.setItem('nn_bg_mig_v4','1');
      }
    }catch(e){}
    /* v5: 기본 배경 표시 순서 재정렬 (Blue Gradient → White & Beige → Trading Room → Ocean View) */
    try{
      if(localStorage.getItem('nn_bg_mig_v5')!=='1'){
        var raw5=localStorage.getItem(LIST_KEY);
        if(raw5){
          var l5=JSON.parse(raw5);
          if(Array.isArray(l5)&&l5.length){
            var ORD={'trading':0,'bg7':1,'bg3':2,'bg5':3,'bg8':4,'bg9':5,'times':6};
            l5.forEach(function(b,i){ b.__o=(ORD[b.id]!=null?ORD[b.id]:100+i); });
            l5.sort(function(a,b){ return a.__o-b.__o; });
            l5.forEach(function(b){ delete b.__o; });
            localStorage.setItem(LIST_KEY, JSON.stringify(l5));
          }
        }
        localStorage.setItem('nn_bg_mig_v5','1');
      }
    }catch(e){}
  })();
  initBg();
  setupAuto();
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',build); else build();
})();

/* ══════════ 페이지 머리글 — 밝은 배경화면이면 먹색 (2026-12-16 §0-AZ 5단계) ══════════
   각 탭 맨 위 머리글(영문 작은 글씨 · 큰 제목 · 부제 · 설명 두 줄) 뒤에 보이는 배경화면 부분의 밝기를 잰다.
   · 밝기 자료는 nn-polish.js 가 만들어 둔 사진 축소본(📱 nn_bg_tone_v1 · 16×12)을 읽기만 한다 — 사진을 다시 받지 않는다
   · 배경은 꽉 채우기 · 가운데 맞춤 · 화면에 고정이라, 머리글 자리(화면 좌표)를 사진 칸으로 바꿔 평균 밝기 Y 를 낸다
   · Y ≥ 0.32 이면 밝음, 0.28 아래로 내려가야 다시 어두움(경계에서 깜빡이지 않게)
   · 밝으면 머리글 글씨에 .nn-ph-lt — 제목 먹색, 부제·설명 짙은 회색, 영문 작은 글씨는 제 색을 어둡게, 그림자는 크림빛 빛무리
   · 사진마다 '밝게 · 어둡게'를 직접 골라 두었으면(window.__nnBgTone · 6단계) 그 값을 먼저 따른다
   · 축소본이 아직 없거나 사진을 못 읽었으면 지금 모습(흰 글씨) 그대로
   · 홈 탭에는 이 머리글이 없다. 메뉴 띠(nn-polish.js)는 건드리지 않는다
   · 규칙마다 :not(#nnPhX):not(#nnPhY) — 탭별로 #page-… 를 붙여 쓴 !important 규칙(id 하나)보다 늘 이기게 하려는 것 */
(function(){
  var TONE_KEY='nn_bg_tone_v1', ON=0.32, OFF=0.28;
  var CSS=[
    '.nn-ph-h1.nn-ph-lt:not(#nnPhX):not(#nnPhY){color:#1d1a15!important;text-shadow:0 0 18px rgba(255,253,248,.6),0 0 3px rgba(255,253,248,.5)!important}',
    '.nn-ph-eb.nn-ph-lt:not(#nnPhX):not(#nnPhY){filter:brightness(.45) saturate(1.5)!important;text-shadow:none!important}',
    '.nn-ph-sub.nn-ph-lt:not(#nnPhX):not(#nnPhY){color:rgba(43,38,30,.74)!important;text-shadow:0 0 10px rgba(255,253,248,.55)!important}',
    '.nn-ph-desc.nn-ph-lt:not(#nnPhX):not(#nnPhY){color:rgba(29,26,21,.88)!important;text-shadow:0 0 12px rgba(255,253,248,.6),0 0 2px rgba(255,253,248,.45)!important}',
    '.nn-ph-desc.nn-ph-lt:not(#nnPhX):not(#nnPhY) b{color:#14120f!important}',
    '.nn-ph-h1,.nn-ph-eb,.nn-ph-sub,.nn-ph-desc{transition:color .45s ease,text-shadow .45s ease,filter .45s ease}'
  ].join('\n');
  function injectCss(){
    if(document.getElementById('nnPhCss')) return;
    var st=document.createElement('style'); st.id='nnPhCss'; st.textContent=CSS;
    (document.head||document.documentElement).appendChild(st);
  }
  /* ── 머리글 찾아 표시 — 정적인 큰 제목(h1)만. 창·카드 안의 다른 h1 은 건드리지 않는다 ── */
  var SEL='h1.as-h1, .research-header > h1, .macro-header > h1, .kn-pane > div > h1:not([class]), .page > div > h1:not([class])';
  var groups=[];
  function hasCls(el,c){ return !!(el && el.classList && el.classList.contains(c)); }
  function isDesc(el){ return hasCls(el,'hold-desc')||hasCls(el,'macro-desc')||hasCls(el,'as-hdesc'); }
  function tagAll(){
    var hs=document.querySelectorAll(SEL);
    for(var i=0;i<hs.length;i++){
      var h=hs[i]; if(h.getAttribute('data-nnph')) continue;
      h.setAttribute('data-nnph','1');
      var g={ h:h, els:[h], lt:false };
      h.classList.add('nn-ph-h1');
      var p=h.previousElementSibling;
      if(p && p.tagName==='DIV' && !/cove/.test(p.className||'')){ p.classList.add('nn-ph-eb'); g.els.push(p); }
      var n=h.nextElementSibling, sub=false;
      for(var k=0;n && k<5;k++, n=n.nextElementSibling){
        if(isDesc(n)){ n.classList.add('nn-ph-desc'); g.els.push(n); break; }
        if(n.tagName==='DIV' && n.firstElementChild && isDesc(n.firstElementChild)){ n.firstElementChild.classList.add('nn-ph-desc'); g.els.push(n.firstElementChild); break; }
        if(n.tagName==='P' && !sub){ n.classList.add('nn-ph-sub'); g.els.push(n); sub=true; continue; }
        if(/cove/.test(n.className||'')) continue;
        break;
      }
      groups.push(g);
    }
  }
  /* ── 사진 축소본 · 지금 배경 주소 (nn-polish.js 와 같은 방식으로 읽기만) ── */
  function bgUrl(){
    var v='';
    try{ v=document.documentElement.style.getPropertyValue('--site-bg'); }catch(e){}
    var m=/url\(\s*(['"]?)(.*?)\1\s*\)/.exec(v||'');
    return m?m[2]:'';
  }
  var failed=false;                                          /* 이 사진은 nn-polish.js 가 못 읽었다({fail}) — 기다려도 안 생긴다 */
  function gridFor(url){
    failed=false;
    if(!url) return null;
    try{
      var o=JSON.parse(localStorage.getItem(TONE_KEY)||'{}'), g=o && o[url];
      if(g && g.px && g.w && g.h && g.px.length===g.w*g.h*3) return g;
      if(g && g.fail) failed=true;
    }catch(e){}
    return null;
  }
  /* 화면의 한 네모(px) 뒤 배경화면 평균 밝기 Y (0 검정 ~ 1 흰색) — 배경은 꽉 채우기 · 가운데 · 고정 */
  function lin(v){ v/=255; return v<=0.04045 ? v/12.92 : Math.pow((v+0.055)/1.055,2.4); }
  function rectY(g,L,T,R,B){
    var vw=window.innerWidth||1, vh=window.innerHeight||1, ar=g.ar||(g.w/g.h), dw, dh, ox, oy;
    if(vw/vh>ar){ dw=vw; dh=vw/ar; ox=0; oy=(vh-dh)/2; } else { dh=vh; dw=vh*ar; oy=0; ox=(vw-dw)/2; }
    var cx0=Math.floor((L-ox)/dw*g.w), cx1=Math.ceil((R-ox)/dw*g.w)-1;
    var cy0=Math.floor((T-oy)/dh*g.h), cy1=Math.ceil((B-oy)/dh*g.h)-1;
    cx0=Math.max(0,Math.min(g.w-1,cx0)); cx1=Math.max(cx0,Math.min(g.w-1,cx1));
    cy0=Math.max(0,Math.min(g.h-1,cy0)); cy1=Math.max(cy0,Math.min(g.h-1,cy1));
    var r=0,gg=0,b=0,n=0;
    for(var y=cy0;y<=cy1;y++) for(var x=cx0;x<=cx1;x++){ var q=(y*g.w+x)*3; r+=g.px[q]; gg+=g.px[q+1]; b+=g.px[q+2]; n++; }
    if(!n) return null;
    r/=n; gg/=n; b/=n;
    return 0.2126*lin(r)+0.7152*lin(gg)+0.0722*lin(b);
  }
  /* 머리글 한 묶음이 차지한 네모 — 화면 밖은 잘라 낸다. 안 보이면 null */
  function boxOf(g){
    var vw=window.innerWidth||1, vh=window.innerHeight||1, L=1e9,T=1e9,R=-1e9,B=-1e9, any=false;
    for(var i=0;i<g.els.length;i++){
      var el=g.els[i]; if(!el.getClientRects().length) continue;
      /* 글씨가 실제로 놓인 자리만 — 제목 줄은 상자가 화면 끝까지 넓어도 글은 왼쪽에 있다 */
      var r=null;
      try{ var rg=document.createRange(); rg.selectNodeContents(el); r=rg.getBoundingClientRect(); }catch(e){ r=null; }
      if(!r || !r.width || !r.height) r=el.getBoundingClientRect();
      if(!r.width || !r.height) continue;
      any=true; L=Math.min(L,r.left); T=Math.min(T,r.top); R=Math.max(R,r.right); B=Math.max(B,r.bottom);
    }
    if(!any) return null;
    L=Math.max(0,L); T=Math.max(0,T); R=Math.min(vw,R); B=Math.min(vh,B);
    if(R-L<4||B-T<4) return null;
    return [L,T,R,B];
  }
  function setLt(g,lt){
    if(g.lt===lt) return;
    g.lt=lt;
    for(var i=0;i<g.els.length;i++) g.els[i].classList.toggle('nn-ph-lt',lt);
  }
  var last={ url:'', manual:'', known:false }, raf=0, waitN=0, waitT=0;
  function manualTone(){
    try{ if(typeof window.__nnBgTone==='function'){ var t=window.__nnBgTone(); if(t==='light'||t==='dark') return t; } }catch(e){}
    return '';
  }
  function update(){
    raf=0;
    if(!groups.length) tagAll();
    var url=bgUrl(), man=manualTone(), grid=man?null:gridFor(url);
    last.url=url; last.manual=man; last.known=!!grid;
    for(var i=0;i<groups.length;i++){
      var g=groups[i];
      if(man){ setLt(g, man==='light'); continue; }
      if(!grid){ setLt(g,false); continue; }
      var bx=boxOf(g); if(!bx) continue;                     /* 안 보이는 머리글은 그대로 둔다 */
      var Y=rectY(grid,bx[0],bx[1],bx[2],bx[3]); if(Y==null) continue;
      g.Y=Math.round(Y*1000)/1000;
      setLt(g, g.lt ? Y>=OFF : Y>=ON);
    }
    /* 축소본이 아직 없으면(nn-polish.js 가 사진을 읽는 중) 잠시 뒤 다시 — 사진 하나에 최대 30번(약 45초) */
    if(!man && url && !grid && !failed){
      if(waitN<30 && !waitT){ waitN++; waitT=setTimeout(function(){ waitT=0; onEvt(); },1500); }
    }
  }
  function onEvt(){ if(!raf) raf=(window.requestAnimationFrame||function(f){ return setTimeout(f,16); })(update); }
  window.__nnHeadTone=function(){
    update();
    return { url:last.url, manual:last.manual, known:last.known, heads:groups.map(function(g){ return { title:(g.h.textContent||'').trim(), light:g.lt, Y:g.Y==null?null:g.Y }; }) };
  };
  window.__nnHeadToneUpdate=onEvt;
  function init(){
    injectCss(); tagAll(); onEvt();
    window.addEventListener('scroll',onEvt,{passive:true});
    window.addEventListener('resize',onEvt,{passive:true});
    /* 탭 · 하위 탭을 바꾸면 보이는 머리글이 바뀐다 */
    document.addEventListener('click',function(){ setTimeout(onEvt,60); setTimeout(onEvt,450); },true);
    document.addEventListener('nn-bgtone',onEvt);
    window.addEventListener('storage',function(e){ if(!e || !e.key || e.key===TONE_KEY) onEvt(); });
    /* 배경화면이 바뀌면(페이드가 끝나며 --site-bg 가 바뀐다) 다시 잰다 */
    if(window.MutationObserver){
      var prev=bgUrl();
      new MutationObserver(function(){ var u=bgUrl(); if(u!==prev){ prev=u; waitN=0; onEvt(); } })
        .observe(document.documentElement,{attributes:true,attributeFilter:['style']});
    }
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();

/* ══════════ 편집기 선택영역 보존 · 공용 대화상자 ══════════ */
(function(){
  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  /* 모달을 열면 contenteditable 의 커서가 사라진다.
     열기 직전에 편집기와 Range 를 붙잡아 두었다가 삽입 직전에 되돌린다. */
  window.__nnSelSave=function(){
    var el=document.activeElement, ed=null;
    try{
      if(el){
        if(el.isContentEditable) ed=el;
        else if(el.closest) ed=el.closest('[contenteditable="true"]');
      }
    }catch(e){}
    var range=null;
    try{
      var s=window.getSelection();
      if(s && s.rangeCount){
        var r=s.getRangeAt(0);
        if(!ed || ed.contains(r.commonAncestorContainer)) range=r.cloneRange();
      }
    }catch(e){}
    return function restore(){
      try{
        if(ed && ed.focus) ed.focus();
        if(range){
          var s2=window.getSelection();
          s2.removeAllRanges(); s2.addRange(range);
        }
      }catch(e){}
      return !!ed;
    };
  };

  function shell(opts){
    var ov=document.createElement('div');
    ov.className='bga-ov nnd-ov';
    ov.innerHTML='<div class="bga-card nnd-card">'
      +'<div class="bga-head"><span class="bga-ic">'+(opts.icon||'\u270e')+'</span><div>'
      +'<div class="bga-title">'+esc(opts.title||'')+'</div>'
      +(opts.sub?'<div class="bga-sub">'+esc(opts.sub)+'</div>':'')
      +'</div></div>'
      + opts.body
      +'<div class="bga-btns"><button type="button" class="bga-btn bga-cancel">'+esc(opts.cancel||'\ucde8\uc18c')+'</button>'
      +'<button type="button" class="bga-btn bga-save'+(opts.danger?' nnd-danger':'')+'">'+esc(opts.ok||'\ud655\uc778')+'</button></div>'
      +'</div>';
    document.body.appendChild(ov);
    var closed=false;
    function close(){
      if(closed) return; closed=true;
      ov.classList.remove('show');
      setTimeout(function(){ if(ov.parentNode) ov.remove(); },220);
    }
    ov.querySelector('.bga-cancel').onclick=close;
    ov.addEventListener('click',function(e){ if(e.target===ov) close(); });
    ov.addEventListener('keydown',function(e){ if(e.key==='Escape'){ e.preventDefault(); close(); } });
    requestAnimationFrame(function(){ ov.classList.add('show'); });
    return { ov:ov, close:close, ok:ov.querySelector('.bga-save') };
  }

  /* 한 줄 입력 — prompt() 대체 */
  window.__nnPrompt=function(o){
    o=o||{};
    var m=shell({
      icon:o.icon||'\u270e', title:o.title||'', sub:o.sub, ok:o.ok||'\uc800\uc7a5',
      body:'<label class="bga-lb">'+esc(o.label||'')+'</label>'
          +'<input class="bga-in" id="nndIn" autocomplete="off" spellcheck="false" placeholder="'+esc(o.placeholder||'')+'" value="'+esc(o.value||'')+'">'
    });
    var inp=m.ov.querySelector('#nndIn');
    function done(){
      var v=inp.value.trim();
      if(o.required && !v){ inp.focus(); return; }
      m.close();
      if(o.onOk) o.onOk(v);
    }
    m.ok.onclick=done;
    inp.addEventListener('keydown',function(e){ if(e.key==='Enter'){ e.preventDefault(); done(); } });
    setTimeout(function(){ inp.focus(); inp.select(); },60);
  };

  /* 확인 — confirm() 대체 */
  window.__nnConfirm=function(o){
    o=o||{};
    var m=shell({
      icon:o.icon||'\u26a0', title:o.title||'', sub:o.sub, ok:o.ok||'\ud655\uc778', danger:o.danger!==false,
      body: o.msg ? '<div class="nnd-msg">'+esc(o.msg)+'</div>' : ''
    });
    m.ok.onclick=function(){ m.close(); if(o.onOk) o.onOk(); };
    setTimeout(function(){ m.ok.focus(); },60);
  };

  /* 링크 삽입 — URL + 표시 텍스트를 한 번에 */
  window.__nnLinkModal=function(o){
    o=o||{};
    var hasSel=!!o.text;
    var m=shell({
      icon:'\ud83d\udd17', title:'\ub9c1\ud06c \uc0bd\uc785', ok:'\uc0bd\uc785',
      sub: hasSel ? '\uc120\ud0dd\ud55c \uae00\uc790\uc5d0 \ub9c1\ud06c\ub97c \uac78\uc5b4\uc90d\ub2c8\ub2e4' : '\uc8fc\uc18c\uc640 \ud654\uba74\uc5d0 \ubcf4\uc77c \uae00\uc790\ub97c \uc785\ub825\ud558\uc138\uc694',
      body:'<label class="bga-lb">\uc8fc\uc18c (URL)</label>'
          +'<input class="bga-in" id="nndUrl" placeholder="https://" autocomplete="off" spellcheck="false" value="'+esc(o.url||'')+'">'
          +'<label class="bga-lb" style="margin-top:11px">\ud45c\uc2dc\ud560 \uae00\uc790</label>'
          +'<input class="bga-in" id="nndTxt" autocomplete="off" spellcheck="false" value="'+esc(o.text||'')+'"'+(hasSel?' disabled':'')+'>'
          +(hasSel?'<div class="nnd-note">\uc774\ubbf8 \uc120\ud0dd\ud55c \uae00\uc790\uac00 \uadf8\ub300\ub85c \uc0ac\uc6a9\ub429\ub2c8\ub2e4.</div>':'')
          +'<div class="nnd-prev" id="nndPrev"></div>'
    });
    var u=m.ov.querySelector('#nndUrl'), t=m.ov.querySelector('#nndTxt'), pv=m.ov.querySelector('#nndPrev');
    function norm(v){
      v=String(v||'').trim();
      if(!v) return '';
      if(!/^([a-z][a-z0-9+.-]*:|\/\/|\/|#)/i.test(v)) v='https://'+v;
      return v;
    }
    function bad(v){ return /^\s*javascript:/i.test(v) || /^\s*data:/i.test(v); }
    function refresh(){
      var url=norm(u.value), txt=(hasSel? o.text : t.value.trim()) || url;
      if(!url){ pv.className='nnd-prev'; pv.textContent=''; m.ok.disabled=true; return; }
      if(bad(u.value)){ pv.className='nnd-prev err'; pv.textContent='\uc0ac\uc6a9\ud560 \uc218 \uc5c6\ub294 \uc8fc\uc18c\uc785\ub2c8\ub2e4'; m.ok.disabled=true; return; }
      m.ok.disabled=false;
      pv.className='nnd-prev on';
      pv.innerHTML='<span class="nnd-pv-lb">\ubbf8\ub9ac\ubcf4\uae30</span><a>'+esc(txt)+'</a><span class="nnd-pv-u">'+esc(url)+'</span>';
    }
    [u,t].forEach(function(el){ el.addEventListener('input', refresh); });
    function done(){
      var url=norm(u.value);
      if(!url || bad(u.value)) return;
      m.close();
      if(o.onOk) o.onOk(url, hasSel? o.text : (t.value.trim()||url));
    }
    m.ok.onclick=done;
    [u,t].forEach(function(el){ el.addEventListener('keydown',function(e){ if(e.key==='Enter'){ e.preventDefault(); done(); } }); });
    refresh();
    setTimeout(function(){ u.focus(); u.select(); },60);
  };
})();

/* ══════════ 사진 삽입 모달 ══════════ */
(function(){
  var LAYOUTS=[
    ['grid',    '\uadf8\ub9ac\ub4dc',  '\uc815\uc0ac\uac01 \uaca9\uc790\ub85c \ubc30\uc5f4'],
    ['row',     '\uac00\ub85c',    '\ud55c \uc904\ub85c \ub098\ub780\ud788'],
    ['col',     '\uc138\ub85c',    '\uc704\uc5d0\uc11c \uc544\ub798\ub85c'],
    ['collage', '\ucf5c\ub77c\uc8fc', '\ud06c\uae30\ub97c \uc11e\uc5b4 \ubc30\uce58']
  ];
  var ov=null;

  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function close(){
    if(!ov) return;
    var el=ov; ov=null;
    el.classList.remove('show');
    setTimeout(function(){ if(el&&el.parentNode) el.remove(); },220);
  }
  function parseUrls(raw){
    return String(raw||'').split(/[\n,\s]+/).map(function(u){ return u.trim(); }).filter(Boolean);
  }
  /* 안전장치 통과분만 반환 */
  function safeUrls(list, quiet){
    if(!window.__nnCheckImgUrl) return list;
    var out=[];
    list.forEach(function(u){
      var c=window.__nnCheckImgUrl(u, quiet?{quiet:true}:undefined);
      if(c && c.ok) out.push(c.url||u);
    });
    return out;
  }

  /* opts: {multi:Boolean, onInsert:function(html)} */
  window.__nnImgModal=function(opts){
    opts=opts||{};
    var multi=!!opts.multi;
    if(ov) close();
    var layout='grid';

    ov=document.createElement('div');
    ov.className='bga-ov nnim-ov';
    ov.innerHTML='<div class="bga-card nnim-card">'
      +'<div class="bga-head"><span class="bga-ic">\ud83d\uddbc</span><div>'
      +'<div class="bga-title">'+(multi?'\uc0ac\uc9c4 \uc5ec\ub7ec\uc7a5 \uc0bd\uc785':'\uc0ac\uc9c4 \uc0bd\uc785')+'</div>'
      +'<div class="bga-sub">'+(multi?'\uc8fc\uc18c\ub97c \uc904\ubc14\uafc8\uc73c\ub85c \uc5ec\ub7ec \uac1c \ub123\uc744 \uc218 \uc788\uc2b5\ub2c8\ub2e4':'\uc774\ubbf8\uc9c0 \uc8fc\uc18c\ub97c \ubd99\uc5ec\ub123\uc73c\uba74 \ubbf8\ub9ac\ubcf4\uae30\uac00 \ud45c\uc2dc\ub429\ub2c8\ub2e4')+'</div></div></div>'
      +'<label class="bga-lb">\uc774\ubbf8\uc9c0 \uc8fc\uc18c (URL)</label>'
      +(multi
        ? '<textarea class="bga-in nnim-ta" id="nnimUrls" rows="4" placeholder="https://i.postimg.cc/....jpg\nhttps://i.postimg.cc/....jpg" spellcheck="false"></textarea>'
        : '<input class="bga-in" id="nnimUrls" placeholder="https://i.postimg.cc/....jpg" autocomplete="off" spellcheck="false">')
      +'<div class="nnim-cnt" id="nnimCnt"></div>'
      +(multi ? '<div class="nnim-lay" id="nnimLay"><label class="bga-lb" style="margin:0 0 7px">\ubc30\uce58</label><div class="nnim-lays">'
          + LAYOUTS.map(function(l){ return '<button type="button" class="nnim-l'+(l[0]==='grid'?' on':'')+'" data-l="'+l[0]+'"><span class="nnim-l-ic nnim-ic-'+l[0]+'"><i></i><i></i><i></i><i></i></span><b>'+l[1]+'</b><em>'+l[2]+'</em></button>'; }).join('')
          + '</div></div>' : '')
      +'<div class="nnim-prev" id="nnimPrev"><span class="bga-prev-ph">\ubbf8\ub9ac\ubcf4\uae30</span></div>'
      +'<div class="bga-hint">\ucea1\ucc98 \uc774\ubbf8\uc9c0\ub294 <b>postimg.cc</b> \ub4f1\uc5d0 \uc62c\ub9b0 \ub4a4 <b>\uc9c1\uc811 \ub9c1\ud06c</b>\ub97c \ubd99\uc5ec\ub123\uc73c\uc138\uc694.</div>'
      +'<div class="bga-btns"><button type="button" class="bga-btn bga-cancel">\ucde8\uc18c</button>'
      +'<button type="button" class="bga-btn bga-save" disabled>\uc0bd\uc785</button></div>'
      +'</div>';
    document.body.appendChild(ov);

    var inp=ov.querySelector('#nnimUrls');
    var prev=ov.querySelector('#nnimPrev');
    var cnt=ov.querySelector('#nnimCnt');
    var layWrap=ov.querySelector('#nnimLay');
    var saveBtn=ov.querySelector('.bga-save');
    var tmr=null;

    function urls(){ return parseUrls(inp.value); }
    function refresh(){
      var list=urls();
      var n=list.length;
      saveBtn.disabled = (n===0);
      cnt.textContent = n ? (n+'\uc7a5') : '';
      if(layWrap) layWrap.style.display = (n>1) ? '' : 'none';
      if(!n){ prev.className='nnim-prev'; prev.innerHTML='<span class="bga-prev-ph">\ubbf8\ub9ac\ubcf4\uae30</span>'; return; }
      var lay = (n>1) ? layout : 'single';
      prev.className='nnim-prev on nn-gallery nn-gallery-'+lay;
      prev.innerHTML=list.slice(0,8).map(function(u){
        return '<img src="'+esc(u)+'" alt="" onerror="this.classList.add(\'nnim-bad\')">';
      }).join('') + (n>8 ? '<span class="nnim-more">+'+(n-8)+'</span>' : '');
    }
    inp.addEventListener('input', function(){ clearTimeout(tmr); tmr=setTimeout(refresh, 320); });
    inp.addEventListener('change', refresh);

    if(layWrap){
      layWrap.querySelectorAll('.nnim-l').forEach(function(b){
        b.onclick=function(){
          layout=b.getAttribute('data-l');
          layWrap.querySelectorAll('.nnim-l').forEach(function(x){ x.classList.toggle('on', x===b); });
          refresh();
        };
      });
    }
    ov.querySelector('.bga-cancel').onclick=close;
    ov.addEventListener('click', function(e){ if(e.target===ov) close(); });
    ov.addEventListener('keydown', function(e){
      if(e.key==='Escape'){ e.preventDefault(); close(); }
      if(e.key==='Enter' && (e.ctrlKey||e.metaKey||!multi)){ e.preventDefault(); saveBtn.click(); }
    });
    saveBtn.onclick=function(){
      var list=safeUrls(urls());
      if(!list.length){ close(); return; }
      var html;
      if(list.length===1 && !multi){
        html='<img src="'+esc(list[0])+'"><p><br></p>';
      } else {
        var lay = list.length>1 ? layout : 'single';
        html='<div class="nn-gallery nn-gallery-'+lay+'" contenteditable="false">'
           + list.map(function(u){ return '<img src="'+esc(u)+'">'; }).join('')
           + '</div><p><br></p>';
      }
      close();
      if(opts.onInsert) opts.onInsert(html);
      if(window.__nnToast) window.__nnToast('\u2713 \uc0ac\uc9c4 '+list.length+'\uc7a5\uc744 \uc0bd\uc785\ud588\uc2b5\ub2c8\ub2e4');
    };
    requestAnimationFrame(function(){ ov.classList.add('show'); inp.focus(); });
  };
})();

/* ══════════ 숫자 카운트업 ══════════ */
(function(){
  var prev={};           /* key → 직전 값 */
  var running={};        /* key → rAF id */
  var reduce=false;
  try{ reduce=window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}

  /* el: 대상 · key: 식별자 · val: 새 값 · fmt: 숫자→문자 포맷 함수 */
  window.__nnCount=function(el, key, val, fmt){
    if(!el || val==null || isNaN(val)) return;
    var from=prev[key];
    prev[key]=val;
    if(reduce || from==null || from===val || !isFinite(from)){ el.textContent=fmt(val); return; }
    var diff=val-from;
    /* 변화가 0.01% 미만이면 애니메이션 생략 */
    if(Math.abs(diff) < Math.abs(val)*0.0001){ el.textContent=fmt(val); return; }
    if(running[key]) cancelAnimationFrame(running[key]);
    var t0=performance.now(), dur=620;
    el.classList.remove('nnc-up','nnc-dn');
    void el.offsetWidth;
    el.classList.add(diff>0?'nnc-up':'nnc-dn');
    (function tick(now){
      var p=Math.min(1,(now-t0)/dur);
      var e=1-Math.pow(1-p,3);            /* easeOutCubic */
      el.textContent=fmt(from+diff*e);
      if(p<1) running[key]=requestAnimationFrame(tick);
      else{
        delete running[key];
        el.textContent=fmt(val);
        setTimeout(function(){ el.classList.remove('nnc-up','nnc-dn'); }, 700);
      }
    })(t0);
  };
  window.__nnCountSeed=function(key,val){ if(val!=null&&!isNaN(val)) prev[key]=val; };
})();

/* ══════════ 노트 이미지 라이트박스 ══════════ */
(function(){
  var box=null, curImg=null, onResize=null;
  var SIZES=[['50%','50%'],['75%','75%'],['100%','100%']];

  function close(){
    if(!box) return;
    box.classList.remove('show');
    var el=box; box=null; curImg=null; onResize=null;
    document.removeEventListener('keydown', keyHandler, true);
    setTimeout(function(){ if(el&&el.parentNode) el.remove(); },240);
  }
  function keyHandler(e){
    if(!box) return;
    if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); close(); }
  }
  function applySize(w){
    if(!curImg) return;
    curImg.style.width=w;
    curImg.style.height='auto';
    if(onResize) onResize();
    if(box) box.querySelectorAll('.nl-sz').forEach(function(b){
      b.classList.toggle('on', b.getAttribute('data-w')===w);
    });
    if(window.__nnToast) window.__nnToast('\uc0ac\uc9c4 \ud06c\uae30 '+w);
  }
  /* img : 노트 안의 이미지 / save : 변경 후 저장 콜백 */
  window.__nnLightbox=function(img, save){
    if(box) close();
    curImg=img; onResize=save||null;
    var src=img.getAttribute('src')||'';
    var cw=(img.style.width||'100%');
    box=document.createElement('div');
    box.className='nn-lightbox';
    box.innerHTML='<button type="button" class="nl-x" aria-label="\ub2eb\uae30">\u2715</button>'
      +'<div class="nl-stage"><img class="nl-img" alt=""></div>'
      +'<div class="nl-bar">'
      +'<span class="nl-lb">\ub178\ud2b8 \uc548 \ud45c\uc2dc \ud06c\uae30</span>'
      + SIZES.map(function(s){ return '<button type="button" class="nl-sz'+(cw===s[0]?' on':'')+'" data-w="'+s[0]+'">'+s[1]+'</button>'; }).join('')
      +'<a class="nl-open" target="_blank" rel="noopener">\uc6d0\ubcf8 \uc5f4\uae30</a>'
      +'</div>';
    document.body.appendChild(box);
    var im=box.querySelector('.nl-img');
    im.src=src;
    var a=box.querySelector('.nl-open'); if(a) a.href=src;
    box.querySelector('.nl-x').onclick=close;
    box.addEventListener('click',function(e){
      if(e.target===box || e.target.classList.contains('nl-stage')) close();
    });
    box.querySelectorAll('.nl-sz').forEach(function(b){
      b.onclick=function(e){ e.stopPropagation(); applySize(b.getAttribute('data-w')); };
    });
    document.addEventListener('keydown', keyHandler, true);
    requestAnimationFrame(function(){ box.classList.add('show'); });
  };
})();

/* ══════════ 키보드 단축키 · 안내창 (?) ══════════ */
(function(){
  /* 입력 중에는 단축키를 막는다 — 오작동의 가장 큰 원인 */
  function typing(e){
    var t=e.target;
    if(!t) return false;
    if(t.isContentEditable) return true;
    var tag=(t.tagName||'').toUpperCase();
    if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT') return true;
    if(t.closest && t.closest('[contenteditable="true"]')) return true;
    return false;
  }
  function modalOpen(){
    /* 실제로 존재하는 오버레이만 검사 — 하나라도 열려 있으면 단축키를 넘긴다 */
    if(document.querySelector('.hub-modal-ov, .wd-ov, .nn-lightbox, .bga-ov, .cover-modal-ov, .lex-confirm, #nnSetOv, #capOv.show, #msOv, #siEdOv')) return true;
    var c=document.getElementById('cmdkOv');
    if(c && c.classList.contains('show')) return true;
    return false;
  }

  /* 숫자 키는 상단 메뉴의 왼쪽→오른쪽 순서와 같다 (2026-11 재배정 · 개선제안 S-7).
     예전 배정은 탭 통합 이전 구성이라 4번이 사라진 PORTFOLIO 였고, 일기·논지·논거·흐름에는 번호가 없었다.
     NOTES(2번)는 마지막으로 보던 하위 탭(책·용어·미디어·경제·일기)으로 열린다. */
  var PAGES=[
    ['home','HOME'],['notes','NOTES'],['thesis','THESIS'],
    ['macro','MACRO'],['research','RESEARCH'],
    ['assets','ASSETS'],['flow','FLOW'],['about','ABOUT'],
    ['mystock','MY STOCKS'],['journal','JOURNAL']            /* 2026-12-27: 9 · 0 — 손에 익은 1~8 은 그대로 둔다 */   /* 2026-12-01: CONVICTION 탭은 없어졌다(논거 → 종목 페이지 · 목록 → FLOW) */
  ];

  var KEYS=[
    { g:'\uc774\ub3d9', rows:[
      ['1 ~ 8', '상단 메뉴 순서대로 — HOME · NOTES · THESIS · MACRO · RESEARCH · ASSETS · FLOW · ABOUT'],
      ['9 · 0', '내 종목 · 매매 기록'],
      ['H', 'HOME\uc73c\ub85c'],
      ['D', '투자 일기로'],
      ['L', '용어 사전으로 — 단어 찾기 칸에 바로 커서'],
      ['N', '한 줄 담기 — 오늘 일기 끝에 바로 붙이기'],
      ['Space · 1 ~ 4', '단어 복습 — 정답 보기 · 다시 / 어려움 / 알맞음 / 쉬움 (용어 탭)'],
      ['Ctrl / \u2318 + K', '\ucee4\ub9e8\ub4dc \ud314\ub808\ud2b8 \u2014 \ubaa8\ub4e0 \uae30\ub2a5 \uac80\uc0c9'],
    ]},
    { g:'\ubc30\uacbd', rows:[
      ['B', '\ub2e4\uc74c \ubc30\uacbd\uc73c\ub85c'],
      ['Shift + B', '\uc774\uc804 \ubc30\uacbd\uc73c\ub85c'],
    ]},
    { g:'\uae30\ud0c0', rows:[
      ['?', '\uc774 \uc548\ub0b4\ucc3d \uc5f4\uae30 / \ub2eb\uae30'],
      ['Esc', '\uc5f4\ub9b0 \ucc3d \u00b7 \ud328\ub110 \ub2eb\uae30'],
    ]}
  ];

  var ov=null;
  function close(){
    if(!ov) return;
    ov.classList.remove('show');
    var el=ov; ov=null;
    setTimeout(function(){ if(el&&el.parentNode) el.remove(); },240);
  }
  function open(){
    if(ov){ close(); return; }
    ov=document.createElement('div');
    ov.className='ks-ov';
    var body=KEYS.map(function(sec){
      return '<div class="ks-g"><div class="ks-gt">'+sec.g+'</div>'
        + sec.rows.map(function(r){
            var keys=r[0].split(' + ').map(function(k){ return '<kbd>'+k+'</kbd>'; }).join('<span class="ks-plus">+</span>');
            return '<div class="ks-r"><div class="ks-k">'+keys+'</div><div class="ks-d">'+r[1]+'</div></div>';
          }).join('')
        + '</div>';
    }).join('');
    ov.innerHTML='<div class="ks-panel" role="dialog" aria-label="\ud0a4\ubcf4\ub4dc \ub2e8\ucd95\ud0a4">'
      +'<button type="button" class="ks-x" aria-label="\ub2eb\uae30">\u2715</button>'
      +'<div class="ks-h">KEYBOARD SHORTCUTS</div>'
      +'<div class="ks-sub">\ud0a4\ubcf4\ub4dc\ub9cc\uc73c\ub85c \ube60\ub974\uac8c \uc6c0\uc9c1\uc774\uc138\uc694. \uae00\uc744 \uc4f0\ub294 \uc911\uc5d0\ub294 \ub3d9\uc791\ud558\uc9c0 \uc54a\uc2b5\ub2c8\ub2e4.</div>'
      +'<div class="ks-body">'+body+'</div></div>';
    document.body.appendChild(ov);
    ov.querySelector('.ks-x').onclick=close;
    ov.addEventListener('click',function(e){ if(e.target===ov) close(); });
    requestAnimationFrame(function(){ ov.classList.add('show'); });
  }
  window.__ksOpen=open;
  window.__ksList=KEYS;   /* 설정 창(nn-settings.js)의 '단축키' 칸이 같은 목록을 보여 준다 */

  document.addEventListener('keydown', function(e){
    if(e.defaultPrevented) return;
    /* ? 는 Shift 조합이므로 별도 처리 */
    if(e.key==='?' && !typing(e) && !e.ctrlKey && !e.metaKey && !e.altKey){
      e.preventDefault(); open(); return;
    }
    if(ov && e.key==='Escape'){ e.preventDefault(); close(); return; }
    if(typing(e) || modalOpen()) return;
    if(e.ctrlKey || e.metaKey || e.altKey) return;

    if(e.key>='0' && e.key<='9'){
      var idx=(parseInt(e.key,10)+9)%10, pg=PAGES[idx];
      if(pg && typeof switchPage==='function'){ e.preventDefault(); switchPage(pg[0]);
        if(window.__nnToast) window.__nnToast(pg[1]); }
      return;
    }
    /* 글쇠 위치(e.code)로도 받는다 — 한글 입력 상태에서는 e.key 가 'ㅗ' · 'ㅠ' 처럼 들어온다 */
    var code=e.code||'';
    if(e.key==='h'||e.key==='H'||code==='KeyH'){ if(typeof switchPage==='function'){ e.preventDefault(); switchPage('home'); } return; }
    if(code==='KeyD'){ if(typeof switchPage==='function'){ e.preventDefault(); switchPage('daily'); if(window.__nnToast) window.__nnToast('투자 일기'); } return; }
    if(code==='KeyL'){
      if(typeof switchPage==='function'){
        e.preventDefault(); switchPage('lexicon');
        if(window.__nnToast) window.__nnToast('용어 사전');
        setTimeout(function(){ var q=document.getElementById('lkQ'); if(q){ try{ q.focus(); }catch(x){} } }, 350);
      }
      return;
    }
    if(e.key==='b'||(code==='KeyB'&&!e.shiftKey)){ if(window.__bgNext){ e.preventDefault(); window.__bgNext(); } return; }
    if(e.key==='B'||(code==='KeyB'&&e.shiftKey)){ if(window.__bgPrev){ e.preventDefault(); window.__bgPrev(); } return; }
  });
})();

/* ══════════ 관심종목 목표가 알림 ══════════ */
(function(){
  var AK='nn_wl_alert_v1', VK='nn_wl_view_v1', DK='nn_wl_alert_dismiss';
  function ld(k,d){ try{ var s=localStorage.getItem(k); if(s){ var o=JSON.parse(s); if(o&&typeof o==='object') return o; } }catch(e){} return d; }
  function sv(k,o){ try{ localStorage.setItem(k, JSON.stringify(o)); }catch(e){} }
  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function n(v){ var x=parseFloat(v); return (isNaN(x)||x<=0)?null:x; }

  function alerts(){ return ld(AK,{}); }
  function keyOf(it){ return it.market+':'+it.sym; }
  function getA(key){ var a=alerts()[key]; return a&&typeof a==='object' ? a : {}; }
  function setA(key, hi, lo){
    var all=alerts(), cur=all[key]||{};
    var o={};
    if(n(hi)!=null) o.hi=n(hi);
    if(n(lo)!=null) o.lo=n(lo);
    /* 목표가가 바뀌면 발동 이력 초기화 */
    if(cur.hi!==o.hi) delete cur.hiAt;
    if(cur.lo!==o.lo) delete cur.loAt;
    if(cur.hiAt) o.hiAt=cur.hiAt;
    if(cur.loAt) o.loAt=cur.loAt;
    if(o.hi==null && o.lo==null) delete all[key]; else all[key]=o;
    sv(AK, all);
  }
  window.__wlAlertGet=getA;
  window.__wlAlertSet=setA;

  /* 시세 대조 — 밴드를 벗어나면 발동, 안으로 돌아오면 재무장 */
  function evaluate(data, res){
    var all=alerts(), fired=[], changed=false;
    (data||[]).forEach(function(it){
      var key=keyOf(it), a=all[key]; if(!a) return;
      var o=((res||{})[it.market]||{})[it.sym]; if(!o || o.price==null || isNaN(o.price)) return;
      var p=o.price, cur=o.cur||(it.market==='kr'?'KRW':'USD');
      if(a.hi!=null){
        if(p>=a.hi){ if(!a.hiAt){ a.hiAt=Date.now(); changed=true; fired.push({it:it,dir:'hi',target:a.hi,price:p,cur:cur}); } }
        else if(a.hiAt){ delete a.hiAt; changed=true; }
      }
      if(a.lo!=null){
        if(p<=a.lo){ if(!a.loAt){ a.loAt=Date.now(); changed=true; fired.push({it:it,dir:'lo',target:a.lo,price:p,cur:cur}); } }
        else if(a.loAt){ delete a.loAt; changed=true; }
      }
    });
    if(changed) sv(AK, all);
    return fired;
  }

  /* 현재 발동 중인 항목 (배너용) */
  function active(data, res){
    var all=alerts(), out=[];
    (data||[]).forEach(function(it){
      var key=keyOf(it), a=all[key]; if(!a) return;
      var o=((res||{})[it.market]||{})[it.sym]; if(!o||o.price==null) return;
      var cur=o.cur||(it.market==='kr'?'KRW':'USD');
      if(a.hi!=null && o.price>=a.hi) out.push({it:it,dir:'hi',target:a.hi,price:o.price,cur:cur,at:a.hiAt});
      if(a.lo!=null && o.price<=a.lo) out.push({it:it,dir:'lo',target:a.lo,price:o.price,cur:cur,at:a.loAt});
    });
    return out;
  }

  function money(v,cur){
    if(v==null||isNaN(v)) return '—';
    if(cur==='KRW') return '\u20a9'+Math.round(v).toLocaleString('ko-KR');
    return '$'+v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  }
  window.__wlMoney=money;

  /* 브라우저 알림 */
  function notify(f){
    try{
      if(!('Notification' in window) || Notification.permission!=='granted') return;
      var t=f.it.sym.toUpperCase()+' '+(f.dir==='hi'?'\ubaa9\ud45c\uac00 \ub3c4\ub2ec':'\ud558\ub2e8\uac00 \uc774\ud0c8');
      new Notification(t, { body: money(f.price,f.cur)+' \u00b7 \ubaa9\ud45c '+money(f.target,f.cur), tag:'nnwl_'+keyOf(f.it)+'_'+f.dir });
    }catch(e){}
  }
  window.__wlNotifyAsk=function(){
    if(!('Notification' in window)){ if(window.__nnToast) window.__nnToast('\uc774 \ube0c\ub77c\uc6b0\uc800\ub294 \uc54c\ub9bc\uc744 \uc9c0\uc6d0\ud558\uc9c0 \uc54a\uc2b5\ub2c8\ub2e4'); return; }
    if(Notification.permission==='granted'){ if(window.__nnToast) window.__nnToast('\u2713 \ube0c\ub77c\uc6b0\uc800 \uc54c\ub9bc\uc774 \uc774\ubbf8 \ucf1c\uc838 \uc788\uc2b5\ub2c8\ub2e4'); return; }
    if(Notification.permission==='denied'){ if(window.__nnToast) window.__nnToast('\ube0c\ub77c\uc6b0\uc800 \uc124\uc815\uc5d0\uc11c \uc54c\ub9bc\uc744 \ud5c8\uc6a9\ud574 \uc8fc\uc138\uc694'); return; }
    Notification.requestPermission().then(function(p){
      if(window.__nnToast) window.__nnToast(p==='granted' ? '\u2713 \ubaa9\ud45c\uac00 \ub3c4\ub2ec \uc2dc \uc54c\ub9bc\uc744 \ubcf4\ub0c5\ub2c8\ub2e4' : '\uc54c\ub9bc\uc774 \ud5c8\uc6a9\ub418\uc9c0 \uc54a\uc558\uc2b5\ub2c8\ub2e4');
    }).catch(function(){});
  };

  /* 배너 렌더 */
  window.__wlAlertRender=function(data, res){
    /* 평가·알림은 배너 DOM 유무와 무관하게 항상 수행 */
    var fired=evaluate(data,res);
    fired.forEach(function(f){
      notify(f);
      if(window.__nnToast) window.__nnToast('\ud83c\udfaf '+esc(f.it.sym.toUpperCase())+' '+(f.dir==='hi'?'\ubaa9\ud45c\uac00 \ub3c4\ub2ec':'\ud558\ub2e8\uac00 \uc774\ud0c8')+' \u00b7 '+money(f.price,f.cur));
    });
    if(fired.length){ try{ localStorage.removeItem(DK); }catch(e){} }

    var host=document.getElementById('wlAlertBar'); if(!host) return;
    var act=active(data,res);
    var dis=''; try{ dis=localStorage.getItem(DK)||''; }catch(e){}
    var sig=act.map(function(x){ return keyOf(x.it)+x.dir; }).sort().join('|');
    if(!act.length || dis===sig){ host.innerHTML=''; host.style.display='none'; return; }
    host.style.display='';
    host.innerHTML='<div class="wla-bar"><span class="wla-ico">\ud83c\udfaf</span><div class="wla-list">'
      + act.map(function(x){
          return '<span class="wla-i '+(x.dir==='hi'?'up':'dn')+'"><b>'+esc(x.it.sym.toUpperCase())+'</b> '
            + (x.dir==='hi'?'\ubaa9\ud45c':'\ud558\ub2e8') + ' ' + money(x.target,x.cur)
            + ' <i>\u2192 ' + money(x.price,x.cur) + '</i></span>';
        }).join('')
      + '</div><button type="button" class="wla-x" title="\ub2eb\uae30">\u2715</button></div>';
    var xb=host.querySelector('.wla-x');
    if(xb) xb.onclick=function(){ try{ localStorage.setItem(DK, sig); }catch(e){} host.innerHTML=''; host.style.display='none'; };
  };

  /* 보기 설정 (시장 필터 · 정렬) */
  window.__wlView=function(){ var v=ld(VK,{}); return { mkt:v.mkt||'all', sort:v.sort||'added' }; };
  window.__wlViewSet=function(k,val){ var v=ld(VK,{}); v[k]=val; sv(VK,v); if(window.__wlRender) window.__wlRender(); };
})();

/* ══════════ MY WATCHLIST — 관심종목 (미국·한국·암호화폐, 시총·52주, 클라우드 동기화) ══════════ */
(function(){
  var WL_KEY='nn_watchlist_v1';
  function load(){ try{ var s=localStorage.getItem(WL_KEY); if(s){ var a=JSON.parse(s); if(Array.isArray(a)) return a; } }catch(e){} return []; }
  function save(a){ try{ localStorage.setItem(WL_KEY, JSON.stringify(a)); }catch(e){} }
  function wlWorker(){ try{ return (localStorage.getItem('nn_worker_url')||'').trim().replace(/\/+$/,''); }catch(e){ return ''; } }
  function esc(s){ return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  /* 숫자 포맷 */
  function fmtPrice(v,cur){ if(v==null||isNaN(v)) return '—';
    if(cur==='KRW') return '₩'+Math.round(v).toLocaleString('ko-KR');
    return '$'+v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  }
  function fmtMcap(v,cur){ if(v==null||isNaN(v)||v<=0) return '—';
    if(cur==='KRW'){ // 원 단위
      if(v>=1e12) return '₩'+(v/1e12).toLocaleString('ko-KR',{maximumFractionDigits:1})+'조';
      return '₩'+Math.round(v/1e8).toLocaleString('ko-KR')+'억';
    }
    if(v>=1e12) return '$'+(v/1e12).toFixed(2)+'T';
    if(v>=1e9) return '$'+(v/1e9).toFixed(1)+'B';
    if(v>=1e6) return '$'+(v/1e6).toFixed(0)+'M';
    return '$'+v.toLocaleString('en-US');
  }
  function chgBadge(c){ if(c==null||isNaN(c)) return '<span class="t-chg-badge">—</span>';
    var cls=c>0?'t-up':c<0?'t-dn':'t-neu', ar=c>0?'▲':c<0?'▼':'';
    return '<span class="'+cls+'"><span class="t-chg-badge">'+(ar?ar+' ':'')+(c>0?'+':'')+c.toFixed(2)+'%</span></span>';
  }
  /* 스파크라인 — 최근 종가 배열을 얇은 선그래프로 */
  function sparkSvg(arr, up){
    if(!Array.isArray(arr) || arr.length<3) return '';
    var w=190, h=34, pad=2;
    var lo=Math.min.apply(null,arr), hi=Math.max.apply(null,arr);
    if(!isFinite(lo)||!isFinite(hi)) return '';
    var span=(hi-lo)||1;
    var pts=arr.map(function(v,i){
      var x=pad+(i/(arr.length-1))*(w-pad*2);
      var y=pad+(1-(v-lo)/span)*(h-pad*2);
      return x.toFixed(1)+','+y.toFixed(1);
    });
    var col=up?'#4ade80':'#ff5b5b';
    var id='sg'+Math.random().toString(36).slice(2,8);
    var last=pts[pts.length-1].split(',');
    return '<svg class="wl-spark" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" aria-hidden="true">'
      + '<defs><linearGradient id="'+id+'" x1="0" y1="0" x2="0" y2="1">'
      +   '<stop offset="0%" stop-color="'+col+'" stop-opacity=".28"/>'
      +   '<stop offset="100%" stop-color="'+col+'" stop-opacity="0"/></linearGradient></defs>'
      + '<polygon points="'+pad+','+(h-pad)+' '+pts.join(' ')+' '+(w-pad)+','+(h-pad)+'" fill="url(#'+id+')"/>'
      + '<polyline points="'+pts.join(' ')+'" fill="none" stroke="'+col+'" stroke-width="1.4" '
      +   'stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>'
      + '<circle cx="'+last[0]+'" cy="'+last[1]+'" r="2" fill="'+col+'"/>'
      + '</svg>';
  }
  function pct52(price,lo,hi){ if(price==null||lo==null||hi==null||hi<=lo) return null;
    var p=(price-lo)/(hi-lo)*100; return Math.max(0,Math.min(100,p));
  }
  /* ══ 52주 고점 대비 (2026-12-21) — '고점에서 얼마나 내려와 있나' 한 칸 ══
     미국 = Worker /quote 가 주는 최근 1년 종가 최고값, 한국 = 네이버 52주 최고가(장중).
     암호화폐의 hi52 · lo52 는 24시간 고가 · 저가라 52주 값이 아니다 → Worker v21 이 따로 주는
     hi1y · lo1y(최근 1년 종가 최고 · 최저)가 있을 때만 그린다. 옛 Worker · 상장 1년 미만 코인이면 없다(null).
     지금 값이 고점 이상이면 '신고가', 반올림해서 0.0% 면 '고점 근처'. */
  function rng52(it,o){
    if(!o) return {lo:null,hi:null,lb:'52주'};
    if(it.market!=='crypto') return {lo:o.lo52,hi:o.hi52,lb:'52주'};
    if(o.hi1y!=null&&o.lo1y!=null&&o.hi1y>0) return {lo:o.lo1y,hi:o.hi1y,lb:'52주'};
    return {lo:o.lo52,hi:o.hi52,lb:'24H'};
  }
  function dd52(it,o){
    if(!o) return null;
    var g=rng52(it,o);
    if(g.lb!=='52주') return null;
    var p=o.price, h=g.hi;
    if(p==null||isNaN(p)||h==null||isNaN(h)||!(h>0)) return null;
    if(p>=h) return {t:'신고가',cls:'wl-dd-top'};
    var r=Math.round((p/h-1)*1000)/10;
    if(r===0) return {t:'고점 근처',cls:'wl-dd-near'};
    return {t:'\u2212'+Math.abs(r).toFixed(1)+'%',cls:''};
  }
  /* '고점에서 많이 빠진순' 정렬 값 (2026-12-23) — 카드의 '52주 고점 대비' 칸과 같은 기준.
     신고가는 모두 0(내려온 게 없음), 칸이 없는 종목(1년 고점을 모르는 코인 · 시세를 못 받은 종목)은 null → 늘 맨 뒤 */
  function ddVal(it,o){
    if(!dd52(it,o)) return null;
    return Math.min(0, o.price/rng52(it,o).hi-1);
  }
  /* 52주 고점 대비 칸 색 — 시가총액(금빛)과 나란히 서도 '돈'처럼 안 보이게 흰 글자, 신고가만 금빛 */
  (function(){
    if(document.getElementById('nnWlDdCss')) return;
    var st=document.createElement('style'); st.id='nnWlDdCss';
    st.textContent='.wl-meta-v.wl-dd{color:rgba(255,255,255,.84)}.wl-meta-v.wl-dd-top{color:#e8c47e}.wl-meta-v.wl-dd-near{color:rgba(255,255,255,.7);font-weight:600}';
    (document.head||document.documentElement).appendChild(st);
  })();

  /* 목표가 배지 — 현재가와 목표가의 거리 */
  function targetBadge(it,o,cur){
    if(!window.__wlAlertGet) return '';
    var a=window.__wlAlertGet(it.market+':'+it.sym);
    if(!a || (a.hi==null && a.lo==null)) return '';
    var p=(o&&o.price!=null&&!isNaN(o.price))?o.price:null;
    var parts=[];
    if(a.hi!=null){
      var d=(p!=null&&a.hi>0)?((a.hi-p)/p*100):null;
      var hit=(p!=null&&p>=a.hi);
      parts.push('<span class="wlt'+(hit?' hit':'')+'"><i>\u25b2</i>'+fmtPrice(a.hi,cur)
        +(d!=null?'<em>'+(hit?'\ub3c4\ub2ec':(d>0?'+':'')+d.toFixed(1)+'%')+'</em>':'')+'</span>');
    }
    if(a.lo!=null){
      var d2=(p!=null&&a.lo>0)?((a.lo-p)/p*100):null;
      var hit2=(p!=null&&p<=a.lo);
      parts.push('<span class="wlt lo'+(hit2?' hit':'')+'"><i>\u25bc</i>'+fmtPrice(a.lo,cur)
        +(d2!=null?'<em>'+(hit2?'\ub3c4\ub2ec':d2.toFixed(1)+'%')+'</em>':'')+'</span>');
    }
    return parts.length? '<div class="wlt-row">'+parts.join('')+'</div>' : '';
  }

  /* 필터·정렬 컨트롤 */
  var MKTS=[['all','\uc804\uccb4'],['us','\ubbf8\uad6d'],['kr','\ud55c\uad6d'],['crypto','\ucf54\uc778']];
  var SORTS=[['added','\ub4f1\ub85d\uc21c'],['chgdesc','\ub4f1\ub77d\ub960 \ub192\uc740\uc21c'],['chgasc','\ub4f1\ub77d\ub960 \ub0ae\uc740\uc21c'],['mcap','\uc2dc\uac00\ucd1d\uc561\uc21c'],['p52','52\uc8fc \uc704\uce58\uc21c'],['dd52','고점에서 많이 빠진순'],['name','\uc774\ub984\uc21c']];
  function renderCtl(V, data, shown){
    var host=document.getElementById('wlCtl'); if(!host) return;
    var cnt={all:data.length,us:0,kr:0,crypto:0};
    data.forEach(function(x){ if(cnt[x.market]!=null) cnt[x.market]++; });
    var tabs=MKTS.filter(function(m){ return m[0]==='all' || cnt[m[0]]>0; }).map(function(m){
      return '<button type="button" class="wlc-tab'+(V.mkt===m[0]?' on':'')+'" data-mkt="'+m[0]+'">'+m[1]
        +'<span class="wlc-n">'+cnt[m[0]]+'</span></button>';
    }).join('');
    var opts=SORTS.map(function(o){ return '<option value="'+o[0]+'"'+(V.sort===o[0]?' selected':'')+'>'+o[1]+'</option>'; }).join('');
    host.innerHTML='<div class="wlc-tabs">'+tabs+'</div>'
      +'<div class="wlc-right"><select class="wlc-sel" id="wlSortSel">'+opts+'</select>'
      +'<button type="button" class="wlc-bell" id="wlBell" title="\ubaa9\ud45c\uac00 \ub3c4\ub2ec \uc2dc \ube0c\ub77c\uc6b0\uc800 \uc54c\ub9bc">\ud83d\udd14</button></div>';
    host.querySelectorAll('.wlc-tab').forEach(function(b){
      b.onclick=function(){ if(window.__wlViewSet) window.__wlViewSet('mkt', b.getAttribute('data-mkt')); };
    });
    var sel=host.querySelector('#wlSortSel');
    if(sel) sel.onchange=function(){ if(window.__wlViewSet) window.__wlViewSet('sort', sel.value); };
    var bell=host.querySelector('#wlBell');
    if(bell){
      try{ if(('Notification' in window) && Notification.permission==='granted') bell.classList.add('on'); }catch(e){}
      bell.onclick=function(){ if(window.__wlNotifyAsk) window.__wlNotifyAsk(); };
    }
  }

  window.__wlRender=render;
  function render(){
    var host=document.getElementById('wlRows'), tag=document.getElementById('wlTag'); if(!host) return;
    var data=load();
    var ctl=document.getElementById('wlCtl'), abar=document.getElementById('wlAlertBar');
    if(!data.length){ host.innerHTML='<div class="wl-empty">＋ 종목 추가 버튼으로 미국·한국 주식이나 암호화폐를 등록해 보세요.</div>'; if(tag){tag.textContent='비어 있음';tag.className='sim-tag';} if(ctl) ctl.innerHTML=''; if(abar){abar.innerHTML='';abar.style.display='none';} return; }
    var W=wlWorker();
    if(!W){ 
      host.innerHTML='<div class="wl-empty">관심종목 시세는 프록시가 필요합니다. 위 통합 패널에 Worker 주소를 입력하세요.</div>';
      if(tag){tag.textContent='프록시 필요';tag.className='sim-tag';} if(ctl) ctl.innerHTML=''; return;
    }
    /* 로딩 표시 (기존 카드 유지하면서) */
    if(!host.querySelector('.wl-card')) host.innerHTML='<div class="t-loading">시세 불러오는 중...</div>';
    fetchAndRender(W,data,host,tag);
  }

  async function fetchAndRender(W,data,host,tag){
    var us=data.filter(function(x){return x.market==='us';}).map(function(x){return x.sym;});
    var kr=data.filter(function(x){return x.market==='kr';}).map(function(x){return x.sym;});
    var cr=data.filter(function(x){return x.market==='crypto';}).map(function(x){return x.sym;});
    var qs=[];
    if(us.length) qs.push('us='+encodeURIComponent(us.join(',')));
    if(kr.length) qs.push('kr='+encodeURIComponent(kr.join(',')));
    if(cr.length) qs.push('crypto='+encodeURIComponent(cr.join(',')));
    var res={us:{},kr:{},crypto:{}}, wlWhy='';
    try{
      var r=await fetch(W+'/quote?'+qs.join('&'));
      if(r.ok) res=await r.json(); else wlWhy=r.status===403?'deny':'net';
    }catch(e){ wlWhy=navigator.onLine===false?'off':'net'; }
    res=res||{}; ['us','kr','crypto'].forEach(function(m){ res[m]=res[m]||{}; });
    /* 2026-12-24 (§0-BX) — 못 받았으면 카드를 비우지 않고 마지막 값 + 까닭 한 줄. 꼬리표도 '실시간' 대신 '장중 · 12/23 종가' */
    var MK=window.__nnMk, wlAt=0;
    if(!wlWhy && !data.some(function(it){ var q=res[it.market][it.sym]; return q && q.price>0; })) wlWhy='empty';
    if(MK){
      if(!wlWhy) MK.save('wl', res);
      else { var kept=MK.load('wl'); if(kept && kept.d && kept.d.us){ res=kept.d; wlAt=kept.at; } }
    }
    function whenOf(it, q){ return (MK && q && q.price>0) ? MK.when(q, it.market==='crypto') : {k:'',txt:'',day:''}; }
    if(tag){
      var tg=(wlWhy||!MK) ? {t:wlAt?'받아 둔 값':'받지 못함', c:wlAt?'end-tag':'sim-tag'}
        : MK.tag(data.map(function(it){ return whenOf(it, res[it.market][it.sym]); }).filter(function(w,i){ var q=res[data[i].market][data[i].sym]; return q && q.price>0; }));
      tag.textContent=tg.t; tag.className=tg.c;
    }
    /* 미국 종목 시총은 Worker v23 이 함께 준다. (예전 FMP 보완은 fmpQuote 가 이 파일에서 보이지 않아 한 번도 돌지 않았다 — 뺐다) */

    window.__wlRes=res; window.__wlData=data;
    if(window.__wlAlertRender && !wlWhy) try{ window.__wlAlertRender(data,res); }catch(e){}   /* 받아 둔 옛 값으로 목표가 알림을 울리지 않는다 */

    /* 필터·정렬 — data-i 는 반드시 원본 인덱스를 유지 (삭제·드로어가 이를 참조) */
    var V=(window.__wlView?window.__wlView():{mkt:'all',sort:'added'});
    var order=data.map(function(_,k){ return k; });
    if(V.mkt!=='all') order=order.filter(function(k){ return data[k].market===V.mkt; });
    function qo(k){ return (res[data[k].market]||{})[data[k].sym]||null; }
    function gv(o,f){ return (o && o[f]!=null && !isNaN(o[f])) ? o[f] : null; }
    function mcapUsd(o){
      var m=gv(o,'mcap'); if(m==null) return null;
      var c=(o&&o.cur)||'USD';
      if(c==='KRW'){ var fx=window.__nnFx&&window.__nnFx.peek(), u=fx&&fx.pairs&&fx.pairs.usdkrw; return m/((u&&u.p>0)?u.p:1390); }   /* 홈 · MACRO 와 같은 환율 */
      return m;
    }
    if(V.sort!=='added'){
      order.sort(function(a,b){
        if(V.sort==='name') return String(data[a].sym).toUpperCase().localeCompare(String(data[b].sym).toUpperCase());
        var oa=qo(a), ob=qo(b), va, vb;
        if(V.sort==='mcap'){ va=mcapUsd(oa); vb=mcapUsd(ob); }
        else if(V.sort==='p52'){ var ga=rng52(data[a],oa), gb=rng52(data[b],ob); va=oa?pct52(oa.price,ga.lo,ga.hi):null; vb=ob?pct52(ob.price,gb.lo,gb.hi):null; }
        else if(V.sort==='dd52'){ va=ddVal(data[a],oa); vb=ddVal(data[b],ob); }
        else { va=gv(oa,'chg'); vb=gv(ob,'chg'); }
        if(va==null && vb==null) return 0;
        if(va==null) return 1;
        if(vb==null) return -1;
        return (V.sort==='chgasc'||V.sort==='dd52') ? (va-vb) : (vb-va);
      });
    }
    renderCtl(V, data, order.length);
    if(!order.length){
      host.innerHTML='<div class="wl-empty">\uc774 \uc870\uac74\uc5d0 \ub9de\ub294 \uc885\ubaa9\uc774 \uc5c6\uc2b5\ub2c8\ub2e4.</div>';
      return;
    }
    var h='';
    for(var oi=0;oi<order.length;oi++){
      var i=order[oi];
      var it=data[i];
      var o=(res[it.market]||{})[it.sym]||null;
      var name=o&&o.name?o.name:it.sym;
      /* 종목명을 저장해 둔다 — 홈 간략 보기에서 코드 대신 이름을 쓰기 위해 */
      try{
        if(o && o.name){
          var NMC = JSON.parse(localStorage.getItem('nn_wl_names_v1') || '{}');
          if(NMC[it.sym] !== o.name){
            NMC[it.sym] = o.name;
            localStorage.setItem('nn_wl_names_v1', JSON.stringify(NMC));
          }
        }
      }catch(e){}
      var cur=o&&o.cur?o.cur:(it.market==='kr'?'KRW':'USD');
      var mktLabel=it.market==='us'?'US':it.market==='kr'?'KR':'CRYPTO';
      var mktCls=it.market;
      var rg=rng52(it,o);
      var p52=o?pct52(o.price,rg.lo,rg.hi):null;
      var dd=dd52(it,o);
      h+='<div class="wl-card wl-clickable" data-i="'+i+'" title="클릭하면 상세 정보가 열립니다">'
        +'<button class="wl-del" data-i="'+i+'" title="삭제">✕</button>'
        +'<div class="wl-card-top">'
        +'<span class="wl-mkt wl-mkt-'+mktCls+'">'+mktLabel+'</span>'
        +'<span class="wl-sym">'+esc(it.sym.toUpperCase())+'</span>'
        +(function(w){ return (w.txt && it.market!=='crypto') ? '<span class="wl-when">'+esc(w.txt)+'</span>' : ''; })(wlWhy?{txt:''}:whenOf(it,o))
        +'</div>'
        +'<div class="wl-name">'+esc(name)+'</div>'
        +'<div class="wl-price-row"><span class="wl-price"'+((o&&o.price!=null&&!isNaN(o.price))?(' data-ck="'+esc(it.market+':'+it.sym)+'" data-cv="'+o.price+'" data-cc="'+esc(cur)+'"'):'')+'>'+(o?fmtPrice(o.price,cur):'—')+'</span>'+(o?chgBadge(o.chg):'')+'</div>'
        +((o&&o.spark)?'<div class="wl-spark-wrap">'+sparkSvg(o.spark, (o.chg==null?true:o.chg>=0))+'</div>':'')
        +'<div class="wl-meta">'
        +'<div class="wl-meta-item"><span class="wl-meta-lb">시가총액</span><span class="wl-meta-v">'+(o?fmtMcap(o.mcap,cur):'—')+'</span></div>'
        +(dd?'<div class="wl-meta-item"><span class="wl-meta-lb">52주 고점 대비</span><span class="wl-meta-v wl-dd '+dd.cls+'">'+esc(dd.t)+'</span></div>':'')
        +'</div>'
        +(p52!=null?(function(){ var rlb = rg.lb;
          return '<div class="wl-52"><div class="wl-52-bar"><div class="wl-52-fill" style="width:'+p52.toFixed(0)+'%"></div><div class="wl-52-dot" style="left:'+p52.toFixed(0)+'%"></div></div>'
          +'<div class="wl-52-lb"><span>'+rlb+' 저 '+fmtPrice(rg.lo,cur)+'</span><span>고 '+fmtPrice(rg.hi,cur)+'</span></div></div>'; })():'')
        +targetBadge(it,o,cur)
        +'</div>';
    }
    if(wlWhy && MK) h=MK.note(MK.why[wlWhy], wlAt)+h;
    host.innerHTML=h;
    /* 시세 숫자 카운트업 — 갱신된 값만 굴러가게 */
    if(window.__nnCount){
      host.querySelectorAll('.wl-price[data-ck]').forEach(function(el){
        var ck=el.getAttribute('data-ck');
        var v=parseFloat(el.getAttribute('data-cv'));
        var c=el.getAttribute('data-cc')||'USD';
        if(isNaN(v)) return;
        window.__nnCount(el, ck, v, function(n){ return fmtPrice(n, c); });
      });
    }
    /* 카드 클릭 → 상세 드로어 */
    host.querySelectorAll('.wl-card').forEach(function(c){
      c.addEventListener('click', function(){
        var i=parseInt(c.getAttribute('data-i'),10);
        if(window.__wlDrawer) window.__wlDrawer(i);
      });
    });
    /* 삭제 바인딩 */
    host.querySelectorAll('.wl-del').forEach(function(b){
      b.onclick=function(e){ e.stopPropagation();
        var i=parseInt(b.getAttribute('data-i')); var d=load(); if(!d[i]) return;
        var removed=d[i], pos=i; d.splice(i,1); save(d); render();
        if(window.__nnToast) window.__nnToast('🗑 "'+removed.sym.toUpperCase()+'" 삭제됨',{kind:'del',undo:function(){ var dd=load(); dd.splice(pos,0,removed); save(dd); render(); if(window.__nnToast) window.__nnToast('↩ 복원되었습니다'); }});
      };
    });
  }

  /* 추가 모달 */
  window.__wlAdd=function(){
    var ov=document.getElementById('wlModal'); if(ov) ov.remove();
    ov=document.createElement('div'); ov.id='wlModal'; ov.className='hub-modal-ov';
    ov.innerHTML='<div class="hub-modal">'
      +'<div class="hm-title">관심종목 추가</div>'
      +'<label class="hm-lb">종목 검색 <span class="hm-hint">(기업명·티커·코드 — 미국·한국·코인 통합)</span></label>'
      +'<input class="hm-in" id="wlSearchIn" placeholder="예: 삼성전자, apple, NVDA, 비트코인" autocomplete="off">'
      +'<div class="wl-sr" id="wlSearchRes"></div>'
      +'<label class="hm-lb" style="margin-top:12px">시장 선택 <span class="hm-hint">(직접 입력 시)</span></label>'
      +'<div class="wl-mkt-pick" id="wlMktPick">'
      +  '<button type="button" class="wl-mkt-opt sel" data-m="us">미국 주식</button>'
      +  '<button type="button" class="wl-mkt-opt" data-m="kr">한국 주식</button>'
      +  '<button type="button" class="wl-mkt-opt" data-m="crypto">암호화폐</button>'
      +'</div>'
      +'<label class="hm-lb" id="wlSymLb">티커 <span class="hm-hint">(예: AAPL, NVDA, TSLA)</span></label>'
      +'<input class="hm-in" id="wlSymIn" placeholder="AAPL" autocomplete="off">'
      +'<div class="hm-btns"><button type="button" class="hm-btn hm-cancel">취소</button><button type="button" class="hm-btn hm-save">추가</button></div>'
      +'</div>';
    document.body.appendChild(ov);
    var market='us';
    var lb=ov.querySelector('#wlSymLb'), inp=ov.querySelector('#wlSymIn');
    ov.querySelectorAll('.wl-mkt-opt').forEach(function(b){
      b.onclick=function(){ market=b.getAttribute('data-m');
        ov.querySelectorAll('.wl-mkt-opt').forEach(function(x){x.classList.remove('sel');}); b.classList.add('sel');
        if(market==='us'){ lb.innerHTML='티커 <span class="hm-hint">(예: AAPL, NVDA, TSLA)</span>'; inp.placeholder='AAPL'; }
        else if(market==='kr'){ lb.innerHTML='종목코드 6자리 <span class="hm-hint">(예: 005930 삼성전자)</span>'; inp.placeholder='005930'; }
        else{ lb.innerHTML='코인 심볼 <span class="hm-hint">(예: BTC, ETH, SOL — bitcoin 같은 이름도 가능)</span>'; inp.placeholder='BTC'; }
      };
    });
    /* 통합 검색 (Worker /search — 미국·한국·코인) */
    var sIn=ov.querySelector('#wlSearchIn'), sRes=ov.querySelector('#wlSearchRes'), sTimer=null, sList=[];
    function setMarket(m){
      market=m;
      ov.querySelectorAll('.wl-mkt-opt').forEach(function(x){ x.classList.toggle('sel', x.getAttribute('data-m')===m); });
      if(m==='us'){ lb.innerHTML='티커 <span class="hm-hint">(예: AAPL, NVDA, TSLA)</span>'; inp.placeholder='AAPL'; }
      else if(m==='kr'){ lb.innerHTML='종목코드 6자리 <span class="hm-hint">(예: 005930 삼성전자)</span>'; inp.placeholder='005930'; }
      else{ lb.innerHTML='코인 심볼 <span class="hm-hint">(예: BTC, ETH, SOL)</span>'; inp.placeholder='BTC'; }
    }
    function doSearch(){
      var q=(sIn.value||'').trim();
      if(!q){ sRes.innerHTML=''; return; }
      var W=wlWorker();
      if(!W){ sRes.innerHTML='<div class="wl-sr-empty">검색은 프록시(Worker) 연결 후 사용할 수 있어요. 아래에서 직접 입력해 주세요.</div>'; return; }
      sRes.innerHTML='<div class="wl-sr-empty">검색 중...</div>';
      fetch(W+'/search?q='+encodeURIComponent(q))
        .then(function(r){ return r.ok?r.json():[]; })
        .then(function(list){
          if((sIn.value||'').trim()!==q) return;
          sList=Array.isArray(list)?list:[];
          if(!sList.length){ sRes.innerHTML='<div class="wl-sr-empty">결과가 없습니다 — 아래에서 직접 입력할 수도 있어요.</div>'; return; }
          sRes.innerHTML=sList.map(function(o,i){
            var mk=o.market==='us'?'US':o.market==='kr'?'KR':'CRYPTO';
            return '<button type="button" class="wl-sr-item" data-i="'+i+'">'
              +'<span class="wl-mkt wl-mkt-'+o.market+'">'+mk+'</span>'
              +'<span class="wl-sr-sym">'+esc(o.sym)+'</span>'
              +'<span class="wl-sr-name">'+esc(o.name)+(o.exch?' · '+esc(o.exch):'')+'</span></button>';
          }).join('');
          sRes.querySelectorAll('.wl-sr-item').forEach(function(b){
            b.onclick=function(){
              var o=sList[parseInt(b.getAttribute('data-i'),10)]; if(!o) return;
              setMarket(o.market);
              inp.value=o.sym;
              sRes.querySelectorAll('.wl-sr-item').forEach(function(x){x.classList.remove('on');});
              b.classList.add('on');
            };
          });
        })
        .catch(function(){ sRes.innerHTML='<div class="wl-sr-empty">검색 실패 — 직접 입력해 주세요.</div>'; });
    }
    sIn.addEventListener('input',function(){ clearTimeout(sTimer); sTimer=setTimeout(doSearch,450); });
    sIn.addEventListener('keydown',function(e){ if(e.key==='Enter'){ e.preventDefault(); clearTimeout(sTimer); doSearch(); } });
    function close(){ ov.classList.remove('show'); setTimeout(function(){ if(ov.parentNode) ov.remove(); },200); }
    ov.querySelector('.hm-cancel').onclick=close;
    ov.onclick=function(e){ if(e.target===ov) close(); };
    ov.querySelector('.hm-save').onclick=function(){
      var sym=(inp.value||'').trim();
      if(market!=='crypto') sym=sym.toUpperCase();
      else sym=sym.toLowerCase();
      if(!sym){ if(window.__nnToast) window.__nnToast('티커 · 코드를 입력하세요',{kind:'del'}); else alert('티커/코드를 입력하세요.'); return; }
      var d=load();
      if(d.some(function(x){return x.market===market && x.sym.toLowerCase()===sym.toLowerCase();})){ if(window.__nnToast) window.__nnToast('이미 추가된 종목입니다',{kind:'del'}); else alert('이미 추가된 종목입니다.'); close(); return; }
      d.push({market:market, sym:sym}); save(d); close(); render();
      if(window.__nnToast) window.__nnToast('✓ "'+sym.toUpperCase()+'" 추가됨');
    };
    requestAnimationFrame(function(){ ov.classList.add('show'); if(window.__nnRenderStorage) window.__nnRenderStorage(); sIn.focus(); });
    inp.addEventListener('keydown',function(e){ if(e.key==='Enter') ov.querySelector('.hm-save').click(); });
  };

  function bind(){
    var btn=document.getElementById('wlAddBtn');
    if(btn) btn.onclick=window.__wlAdd;
    render();
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',bind); else bind();
})();

