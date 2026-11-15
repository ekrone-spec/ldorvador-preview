
var _yr=document.getElementById('yr'); if(_yr){_yr.textContent=new Date().getFullYear();}
var NAV=(performance.getEntriesByType&&performance.getEntriesByType('navigation')[0])||{};
var IS_BACK=NAV.type==='back_forward';
/* Fresh visits start at the hero; back/forward returns to where you were. */
if('scrollRestoration' in history){history.scrollRestoration=IS_BACK?'auto':'manual';}
try{
  if(document.querySelector('.hero')){
    if(sessionStorage.getItem('ldv-intro-seen')){
      document.documentElement.classList.add('no-intro');
    }
    sessionStorage.setItem('ldv-intro-seen','1');
  }
}catch(e){}
var header=document.getElementById('header');
function onScroll(){header.classList.toggle('scrolled', window.scrollY> window.innerHeight-90);header.classList.toggle('logo-min', window.scrollY>18)}
onScroll(); window.addEventListener('scroll',onScroll,{passive:true});
window.addEventListener('load',function(){
  if(!IS_BACK && !(location.hash && document.querySelector(location.hash))) window.scrollTo(0,0);
  onScroll();
});
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.08});
document.querySelectorAll('.reveal, .gv').forEach(function(el){io.observe(el)});
/* map: hold 5s after it's in view, then begin the very slow zoom (only if a map exists) */
var mapwrap=document.getElementById('mapwrap');
if(mapwrap){
  var mapFired=false;
  var mio=new IntersectionObserver(function(es){es.forEach(function(e){
    if(e.isIntersecting && !mapFired){mapFired=true;setTimeout(function(){var m=document.getElementById('map'); if(m){m.classList.add('map-in');}},5000);}
  })},{threshold:.5});
  mio.observe(mapwrap);
}

/* curtain footer: the page lifts to reveal the fixed footer beneath it */
(function(){
  var f=document.querySelector('footer'), below=document.querySelector('.below, .gcurtain');
  if(!f||!below) return;
  function layout(){
    var h=f.offsetHeight;
    below.style.marginBottom=h+'px';
    // keep it hidden over the hero; once the page has lifted past the footer's
    // own height it is covered by .below, and only the end-scroll gap reveals it
    f.style.visibility = (window.scrollY > h*0.9) ? 'visible' : 'hidden';
  }
  layout();
  window.addEventListener('scroll',layout,{passive:true});
  window.addEventListener('resize',layout);
  window.addEventListener('load',layout);
})();




/* Section headers land large and settle into place as the section arrives. */
(function(){
  var heads=[].slice.call(document.querySelectorAll('.sec-head'));
  if(!heads.length) return;
  if(window.matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  var MAX=0.85;            // extra scale at the moment the section appears
  var rtl=getComputedStyle(document.documentElement).direction==='rtl';
  var ticking=false;
  function frame(){
    ticking=false;
    var vh=window.innerHeight;
    for(var i=0;i<heads.length;i++){
      var h=heads[i];
      var sec=h.closest('section')||h.parentNode;
      var top=sec.getBoundingClientRect().top;
      // p: 0 when the section top sits at the viewport bottom, 1 once it reaches the top
      var p=(vh-top)/vh;
      p=p<0?0:(p>1?1:p);
      var e=1-Math.pow(1-p,3);           // ease out
      // Never let the scaled header run past its container. transform-origin
      // pins one edge, so measure the room on the side it actually grows toward.
      var own=h.offsetWidth||1;
      var par=h.parentElement, cap=1+MAX;
      if(par){
        var pr=par.getBoundingClientRect(), pcs=getComputedStyle(par);
        var cl=pr.left+(parseFloat(pcs.paddingLeft)||0);
        var cr=pr.right-(parseFloat(pcs.paddingRight)||0);
        var hb=h.getBoundingClientRect();
        var room=rtl?(hb.right-cl):(cr-hb.left);
        if(room>0) cap=Math.max(1,room/own);
      }
      var top_=Math.min(1+MAX,cap);
      h.style.setProperty('--hs',(1+(1-e)*(top_-1)).toFixed(4));
    }
  }
  function onScrollHead(){ if(!ticking){ticking=true;requestAnimationFrame(frame);} }
  frame();
  window.addEventListener('scroll',onScrollHead,{passive:true});
  window.addEventListener('resize',onScrollHead);
  window.addEventListener('load',frame);
})();

/* Discover Curacao: auto-gliding gallery. Float accumulator so it glides
   sub-pixel; pauses on hover; scroll or swipe to move faster; seamless loop. */
(function(){
  var reduce=window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  document.querySelectorAll('.jscroll').forEach(function(sc){
    var half=0; function measure(){half=sc.scrollWidth/2;}
    measure(); window.addEventListener('load',measure); window.addEventListener('resize',measure);
    if(reduce) return;
    var pos=0, paused=false;
    sc.addEventListener('mouseenter',function(){paused=true;});
    sc.addEventListener('mouseleave',function(){paused=false;});
    sc.addEventListener('scroll',function(){ if(Math.abs(sc.scrollLeft-pos)>2) pos=sc.scrollLeft; });
    function tick(){
      if(half<=0) measure();
      if(!paused && half>0){ pos+=0.55; if(pos>=half) pos-=half; else if(pos<0) pos+=half; sc.scrollLeft=pos; }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
})();

/* Anchor jumps. Sections are stacked sticky: a pinned section reports a client
   rect top of 0, so the browser's own anchor maths can land in the wrong place.
   Element heights are unaffected by sticky, so we derive the flow position by
   summing the heights of the preceding siblings. */
(function(){
  function flowTopOf(node){
    var below=document.querySelector('.below');
    if(!below) return null;
    var sec=node;
    while(sec && sec.parentElement!==below) sec=sec.parentElement;
    if(!sec) return null;                       // not inside .below
    var y=below.getBoundingClientRect().top+window.pageYOffset;
    var kids=below.children;
    for(var i=0;i<kids.length;i++){
      if(kids[i]===sec) break;
      y+=kids[i].getBoundingClientRect().height;
    }
    return Math.round(y);
  }
  document.addEventListener('click',function(e){
    var a=e.target.closest && e.target.closest('a[href*="#"]');
    if(!a) return;
    var href=a.getAttribute('href')||'';
    var i=href.indexOf('#');
    var path=href.slice(0,i), hash=href.slice(i);
    if(hash.length<2) return;
    if(path && path.indexOf('index.html')===-1) return;   // link to another page
    var t=document.querySelector(hash);
    if(!t) return;
    var y=flowTopOf(t);
    if(y===null) return;                        // let the browser handle it
    e.preventDefault();
    y=Math.max(0,y-(parseFloat(getComputedStyle(t).scrollMarginTop)||0));
    var reduce=window.matchMedia('(prefers-reduced-motion:reduce)').matches;
    window.scrollTo({top:y,behavior:reduce?'auto':'smooth'});
    if(history.replaceState) history.replaceState(null,'',hash);
    if(document.activeElement && document.activeElement.blur) document.activeElement.blur();
  });
  /* Arriving from another page (nav "Inquire", submenu items): the browser's
     own anchor jump is wrong for stacked sticky sections, and the old
     load-handler used to force the page to the top. Land it properly. */
  function landOnHash(){
    var t=location.hash && location.hash.length>1 && document.querySelector(location.hash);
    if(!t) return;
    var y=flowTopOf(t);
    if(y===null) return;
    y=Math.max(0,y-(parseFloat(getComputedStyle(t).scrollMarginTop)||0));
    window.scrollTo({top:y,behavior:'auto'});
  }
  window.addEventListener('load',function(){
    landOnHash();
    setTimeout(landOnHash,350);   // again after images settle heights
  });
})();

/* Hero video rotation. The still image carries the hero by default; the clips
   only load on a wide screen, with motion allowed and no data-saver set.

   Crossfade notes: only the incoming clip animates, stacked above the outgoing
   one, so the two never sit at part opacity together and reveal the background
   through the gap. The fade does not start until the incoming frame is actually
   decodable, and each clip is rewound so it always enters on its first frame. */
(function(){
  var box=document.querySelector('.hero-videos');
  if(!box) return;
  var vids=[].slice.call(box.querySelectorAll('.hero-video'));
  if(!vids.length) return;
  // Each clip is 9.6s. It is shown for HOLD then covered over FADE, so it is
  // hidden by 9.2s and never reaches its end while on screen. That end-of-clip
  // jump was the snap. `loop` is off for the same reason.
  var HOLD=7000, FADE=2200, CLIP=9600, i=0, timer=null, started=false;

  function eligible(){
    if(window.matchMedia('(prefers-reduced-motion:reduce)').matches) return false;
    var w=window.innerWidth||document.documentElement.clientWidth||0;
    if(w<820) return false;
    var c=navigator.connection||{};
    if(c.saveData || /(^|-)2g$/.test(c.effectiveType||'')) return false;
    return true;
  }
  function load(v){
    if(v.dataset.loaded) return;
    v.dataset.loaded='1'; v.preload='auto';
    v.src=v.getAttribute('data-src'); v.load();
  }
  var cancelRetry=null;
  function retryLater(n){
    /* One pending retry at most, and it only acts if its clip is still the
       current one - stale retries replaying old clips caused a visible
       ping-pong (1-2-1-3-2) once a user gesture unlocked autoplay. */
    if(cancelRetry) cancelRetry();
    function again(){ cleanup(); if(n===i) reveal(n); }
    function cleanup(){
      clearTimeout(t); cancelRetry=null;
      document.removeEventListener('visibilitychange', again);
      window.removeEventListener('pointerdown', again);
      window.removeEventListener('scroll', again);
    }
    var t=setTimeout(again, 700);
    document.addEventListener('visibilitychange', again, {once:true});
    window.addEventListener('pointerdown', again, {once:true});
    window.addEventListener('scroll', again, {once:true, passive:true});
    cancelRetry=cleanup;
  }
  var firstRevealDone=false;
  function reveal(n){
    var v=vids[n];
    /* The inline head-start script may already have clip 1 playing and
       visible: adopt it as is, never rewind it (that was a visible restart). */
    if(n===0 && !firstRevealDone && v.dataset.live && !v.paused){
      firstRevealDone=true;
      setTimeout(function(){ v.style.transition=''; }, 500);
      load(vids[1%vids.length]);
      return;
    }
    v.dataset.app='1';                      // app.js owns this reveal; the inline head-start listener stands down
    try{ v.currentTime=0; }catch(e){}      // always enter on the first frame
    function shown(){
      /* Rule: a clip is either PLAYING or INVISIBLE. It only becomes visible
         here, after play() has actually succeeded, so a paused video (and the
         play icon browsers draw on one) can never be on screen. */
      vids.forEach(function(o,k){ o.style.zIndex = (k===n) ? 2 : 1; });
      var fastFirst = (n===0 && !firstRevealDone);
      if(fastFirst){
        // The very first reveal replaces the poster still, so a quick fade
        // reads as fast; later cross-fades keep the slower CSS transition.
        v.style.transition='opacity .5s ease-out';
      }
      v.classList.add('on');                // only the incoming animates
      if(fastFirst){
        firstRevealDone=true;
        setTimeout(function(){ v.style.transition=''; }, 500);
      }
      setTimeout(function(){                // retire the others once it is covered
        vids.forEach(function(o,k){
          if(k!==n){ o.classList.remove('on'); o.pause(); }
        });
      }, FADE);
      load(vids[(n+1)%vids.length]);        // fetch the next one ahead of its turn
    }
    /* Visibility follows the 'playing' EVENT, not the play() promise: strict
       Safari denies JS play() but still honours the native autoplay attribute
       on muted+playsinline video, and 'playing' fires either way. */
    var revealed=false;
    function onPlaying(){
      if(revealed) return; revealed=true;
      /* 'playing' means started, not painted: fading in on it can show a
         dark un-composited frame. requestVideoFrameCallback (Safari 15.4+,
         Chrome) fires when a real frame reaches the compositor. */
      if(v.requestVideoFrameCallback) v.requestVideoFrameCallback(function(){ shown(); });
      else requestAnimationFrame(function(){ shown(); });
    }
    v.addEventListener('playing', onPlaying, {once:true});
    var p=v.play();
    if(p&&p.catch) p.catch(function(){
      if(!revealed) retryLater(n);   // native autoplay may still land; retry is a backstop
    });
  }
  /* If the browser pauses the visible clip later (Energy Saver, tab tricks),
     try once to resume; failing that, hide it so the poster shows instead of
     a frozen frame wearing a play icon. */
  vids.forEach(function(v){
    v.addEventListener('pause', function(){
      if(!v.classList.contains('on') || v.ended) return;
      setTimeout(function(){
        if(!v.paused || !v.classList.contains('on')) return;
        var p=v.play();
        if(p&&p.catch) p.catch(function(){ v.classList.remove('on'); });
        setTimeout(function(){ if(v.paused) v.classList.remove('on'); }, 400);
      }, 250);
    });
  });
  function show(n){
    if(cancelRetry) cancelRetry();
    /* Call play() straight away: Safari will not fetch data for a video until
       play() is invoked (it ignores preload=auto), so waiting for canplay
       first deadlocks there. reveal() only makes the clip visible once the
       play() promise resolves, which is the real "frames are ready" signal. */
    load(vids[n]);
    reveal(n);
  }
  function start(){
    if(started||!eligible()) return;
    started=true;
    show(0);
    /* If the inline head-start already has clip 1 running, it is older than
       this call: hand over when ITS hold is up, so it never reaches its last
       frame on screen. Later clips keep the regular HOLD rhythm. */
    var next=function(){ i=(i+1)%vids.length; show(i); };
    var age=(vids[0].dataset.live && !vids[0].paused) ? vids[0].currentTime*1000 : 0;
    setTimeout(function(){ next(); timer=setInterval(next, HOLD); }, Math.max(400, HOLD-age));
  }
  if(eligible()) load(vids[0]);             // warm the first clip's fetch NOW
  function kickoff(){
    /* two rAFs = after first paint: Safari rejects play() invoked pre-paint */
    requestAnimationFrame(function(){ requestAnimationFrame(start); });
  }
  if(document.readyState==='loading')
    document.addEventListener('DOMContentLoaded', kickoff, {once:true});
  else kickoff();
  window.addEventListener('load', start, {once:true});
  window.addEventListener('resize', start);
})();

/* Enlarge a Discover photo. The carousel keeps gliding underneath, so the
   overlay pauses nothing; it just sits on top until dismissed. */
(function(){
  var lb=document.getElementById('lightbox');
  if(!lb) return;
  var img=lb.querySelector('img'), cap=lb.querySelector('figcaption');
  var closeBtn=lb.querySelector('.lb-close'), lastFocus=null;
  function open(card){
    var full=card.getAttribute('data-full'); if(!full) return;
    var t=card.querySelector('.teaser .jt'), s=card.querySelector('.teaser .jd');
    lastFocus=card;
    img.src=full;
    img.alt=t?t.textContent:'';
    if(cap){cap.textContent=[t&&t.textContent, s&&s.textContent].filter(Boolean).join(' \u00b7 ');}
    lb.hidden=false;
    requestAnimationFrame(function(){ lb.classList.add('open'); });
    if(closeBtn){closeBtn.focus();}
    document.body.style.overflow='hidden';
  }
  function close(){
    lb.classList.remove('open');
    document.body.style.overflow='';
    setTimeout(function(){ lb.hidden=true; img.removeAttribute('src'); }, 350);
    if(lastFocus && lastFocus.focus) lastFocus.focus();
  }
  document.addEventListener('click',function(e){
    if(e.target.closest('.lb-close')){ close(); return; }
    if(!lb.hidden && e.target===lb){ close(); return; }
    var card=e.target.closest && e.target.closest('.jcard[data-full]');
    if(card && !e.target.closest('a')){ e.preventDefault(); open(card); }
  });
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape' && !lb.hidden){ close(); return; }
    var card=document.activeElement && document.activeElement.closest
             && document.activeElement.closest('.jcard[data-full]');
    if(card && (e.key==='Enter'||e.key===' ')){ e.preventDefault(); open(card); }
  });
})();

/* Mobile menu. The panel is built from the existing nav, language switcher and
   CTA, so every locale gets it without a second copy of the markup. */
(function(){
  var btn=document.querySelector('.navtoggle'), panel=document.getElementById('mobilenav');
  if(!btn||!panel) return;
  var built=false;
  function build(){
    if(built) return; built=true;
    var nav=document.querySelector('nav.main');
    if(nav){
      [].forEach.call(nav.children,function(node){
        if(node.matches('a')){ panel.appendChild(node.cloneNode(true)); return; }
        var top=node.querySelector(':scope > a');           // the About item
        if(top) panel.appendChild(top.cloneNode(true));
        var sub=node.querySelector('.submenu');
        if(sub){
          var wrap=document.createElement('div'); wrap.className='sub';
          [].forEach.call(sub.querySelectorAll('a'),function(a){ wrap.appendChild(a.cloneNode(true)); });
          panel.appendChild(wrap);
        }
      });
    }
    var lang=document.querySelector('.header-cta .lang');
    if(lang){ var l=lang.cloneNode(true); l.className='m-lang'; panel.appendChild(l); }
    var cta=document.querySelector('.header-cta .btn');
    if(cta) panel.appendChild(cta.cloneNode(true));
  }
  function open(){
    build(); panel.hidden=false;
    requestAnimationFrame(function(){ panel.classList.add('open'); });
    btn.setAttribute('aria-expanded','true');
    document.body.style.overflow='hidden';
  }
  function close(){
    panel.classList.remove('open');
    btn.setAttribute('aria-expanded','false');
    document.body.style.overflow='';
    setTimeout(function(){ panel.hidden=true; },300);
  }
  btn.addEventListener('click',function(){
    btn.getAttribute('aria-expanded')==='true' ? close() : open();
  });
  panel.addEventListener('click',function(e){ if(e.target.closest('a')) close(); });
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape' && btn.getAttribute('aria-expanded')==='true') close();
  });
  window.addEventListener('resize',function(){
    if(window.innerWidth>980 && btn.getAttribute('aria-expanded')==='true') close();
  });
})();

/* Nav dropdowns (Journeys, About). Hover already reveals these on pointer
   devices (@media(hover:hover) in the CSS); this adds tap-to-open on touch
   and full keyboard control (Enter/Space toggles, Escape closes) with a
   proper aria-expanded state, for every .navitem.has-sub in the header. */
(function(){
  var items = document.querySelectorAll('.navitem.has-sub');
  [].forEach.call(items, function(item){
    var trigger = item.querySelector(':scope > a');
    var menu = item.querySelector('.submenu');
    if(!trigger || !menu) return;
    function isOpen(){ return trigger.getAttribute('aria-expanded') === 'true'; }
    function open(){ item.classList.add('open'); trigger.setAttribute('aria-expanded','true'); }
    function close(){ item.classList.remove('open'); trigger.setAttribute('aria-expanded','false'); }
    trigger.addEventListener('click', function(e){
      if(!window.matchMedia('(hover:hover)').matches){
        e.preventDefault();
        isOpen() ? close() : open();
      }
    });
    trigger.addEventListener('keydown', function(e){
      if(e.key === 'Enter' || e.key === ' '){
        e.preventDefault();
        isOpen() ? close() : open();
      } else if(e.key === 'Escape'){
        close();
      } else if(e.key === 'ArrowDown'){
        e.preventDefault(); open();
        var first = menu.querySelector('a'); if(first) first.focus();
      }
    });
    menu.addEventListener('keydown', function(e){
      if(e.key === 'Escape'){ close(); trigger.focus(); }
    });
    document.addEventListener('click', function(e){
      if(!item.contains(e.target)) close();
    });
    item.addEventListener('focusout', function(e){
      if(!item.contains(e.relatedTarget)) close();
    });
  });
})();

/* Testimonials glide on their own where there is no cursor to drag with.
   Any touch or scroll hands control back to the reader. */
(function(){
  var q=document.querySelector('.quotes');
  if(!q) return;
  if(window.matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  if(window.matchMedia('(hover:hover)').matches) return;   // pointer devices can drag
  var pos=0, paused=false, resume=null;
  function hold(){
    paused=true; clearTimeout(resume);
    resume=setTimeout(function(){ pos=q.scrollLeft; paused=false; },4000);
  }
  ['touchstart','pointerdown','wheel'].forEach(function(ev){
    q.addEventListener(ev,hold,{passive:true});
  });
  var io=new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting) tick(); });
  },{threshold:.25});
  io.observe(q);
  var running=false;
  function tick(){
    if(running) return; running=true;
    pos=q.scrollLeft;
    (function step(){
      var max=q.scrollWidth-q.clientWidth;
      if(!paused && max>0){
        pos+=0.35;
        if(pos>=max) pos=0;
        q.scrollLeft=pos;
      }
      requestAnimationFrame(step);
    })();
  }
})();

var i18n={
 en:{},
 es:{brand_sub:'Viajes de Herencia Jud\u00eda',nav_journeys:'Viajes',nav_trips:'Pr\u00f3ximas Salidas',nav_about:'Nosotros',nav_faq:'Preguntas',cta_plan:'Planifica tu Viaje',cta_enquire:'Consultar un Viaje',
   hero_h1:'De generaci\u00f3n en generaci\u00f3n,<br><em>al otro lado del mar.</em>',hero_lede:'Viajes de herencia jud\u00eda a Curazao, hogar de una de las comunidades jud\u00edas m\u00e1s antiguas y duraderas de las Am\u00e9ricas. Organizamos cada detalle, para que solo tengas que llegar.',hero_cta1:'Ver Pr\u00f3ximas Salidas',hero_cta2:'Planear un viaje privado',
   story_eyebrow:'Willemstad \u00b7 desde 1651',story_stmt:'Durante m\u00e1s de <em>375 a\u00f1os</em>, las familias jud\u00edas han comerciado, rezado y construido un hogar en esta isla. Te ayudamos a entrar en esa historia viva, no como visitante, sino como familia que regresa.',story_cta:'Descubre los viajes',pill_h2:'Cuatro formas en que la isla permanece contigo',trips_h2:'Pr\u00f3ximos viajes con plazas disponibles',reserve:'Reservar',svc_h2:'Lo que organizamos para ti',voices_h2:'Viajeros que se sintieron en casa',faq_h2:'Preguntas frecuentes',contact_h2:'Cu\u00e9ntanos qui\u00e9n viaja. Del resto nos encargamos nosotros.',f_submit:'Enviar consulta',foot_lang:'Disponible en English \u00b7 Espa\u00f1ol \u00b7 Nederlands \u00b7 \u05e2\u05d1\u05e8\u05d9\u05ea'},
 nl:{brand_sub:'Joodse Erfgoedreizen',nav_journeys:'Reizen',nav_trips:'Komende Reizen',nav_about:'Over ons',nav_faq:'Vragen',cta_plan:'Plan uw Reis',cta_enquire:'Informeer naar een Reis',
   hero_h1:'Van generatie op generatie,<br><em>over de zee.</em>',hero_lede:'Joodse erfgoedreizen naar Cura\u00e7ao, thuis van een van de oudste en meest duurzame Joodse gemeenschappen van Amerika. Wij regelen elk detail, zodat u alleen hoeft aan te komen.',hero_cta1:'Bekijk Komende Reizen',hero_cta2:'Plan een priv\u00e9reis',
   story_eyebrow:'Willemstad \u00b7 sinds 1651',story_stmt:'Al meer dan <em>375 jaar</em> handelen, bidden en wonen Joodse families op dit eiland. Wij helpen u dat levende verhaal binnen te stappen, niet als bezoeker, maar als familie die terugkeert.',story_cta:'Ontdek de reizen',pill_h2:'Vier manieren waarop het eiland bij u blijft',trips_h2:'Komende reizen met nog vrije plaatsen',reserve:'Reserveren',svc_h2:'Wat wij voor u regelen',voices_h2:'Reizigers die zich thuis voelden',faq_h2:'Veelgestelde vragen',contact_h2:'Vertel ons wie er reist. Wij doen de rest.',f_submit:'Aanvraag versturen',foot_lang:'Beschikbaar in English \u00b7 Espa\u00f1ol \u00b7 Nederlands \u00b7 \u05e2\u05d1\u05e8\u05d9\u05ea'},
 he:{brand_sub:'\u05de\u05d5\u05e8\u05e9\u05ea \u05d9\u05d4\u05d5\u05d3\u05d9\u05ea',nav_journeys:'\u05de\u05e1\u05e2\u05d5\u05ea',nav_trips:'\u05d8\u05d9\u05d5\u05dc\u05d9\u05dd \u05e7\u05e8\u05d5\u05d1\u05d9\u05dd',nav_about:'\u05d0\u05d5\u05d3\u05d5\u05ea',nav_faq:'\u05e9\u05d0\u05dc\u05d5\u05ea',cta_plan:'\u05ea\u05db\u05e0\u05e0\u05d5 \u05d0\u05ea \u05d4\u05de\u05e1\u05e2',cta_enquire:'\u05dc\u05d1\u05e8\u05e8 \u05e2\u05dc \u05d8\u05d9\u05d5\u05dc',
   hero_h1:'\u05dc\u05d3\u05d5\u05e8 \u05d5\u05d3\u05d5\u05e8,<br><em>\u05de\u05e2\u05d1\u05e8 \u05dc\u05d9\u05dd.</em>',hero_lede:'\u05de\u05e1\u05e2\u05d5\u05ea \u05de\u05d5\u05e8\u05e9\u05ea \u05d9\u05d4\u05d5\u05d3\u05d9\u05ea \u05dc\u05e7\u05d5\u05e8\u05e1\u05d0\u05d5, \u05d1\u05d9\u05ea\u05d4 \u05e9\u05dc \u05d0\u05d7\u05ea \u05d4\u05e7\u05d4\u05d9\u05dc\u05d5\u05ea \u05d4\u05d9\u05d4\u05d5\u05d3\u05d9\u05d5\u05ea \u05d4\u05e2\u05ea\u05d9\u05e7\u05d5\u05ea \u05d5\u05d4\u05de\u05ea\u05de\u05e9\u05db\u05d5\u05ea \u05d1\u05d9\u05d1\u05e9\u05ea \u05d0\u05de\u05e8\u05d9\u05e7\u05d4. \u05d0\u05e0\u05d7\u05e0\u05d5 \u05de\u05e1\u05d3\u05d9\u05e8\u05d9\u05dd \u05db\u05dc \u05e4\u05e8\u05d8, \u05db\u05d3\u05d9 \u05e9\u05ea\u05d5\u05db\u05dc\u05d5 \u05e4\u05e9\u05d5\u05d8 \u05dc\u05d4\u05d2\u05d9\u05e2.',hero_cta1:'\u05d8\u05d9\u05d5\u05dc\u05d9\u05dd \u05e7\u05e8\u05d5\u05d1\u05d9\u05dd',hero_cta2:'\u05dc\u05ea\u05db\u05e0\u05df \u05de\u05e1\u05e2 \u05e4\u05e8\u05d8\u05d9',
   story_eyebrow:'\u05d5\u05d9\u05dc\u05de\u05e1\u05d8\u05d0\u05d3 \u00b7 \u05de\u05d0\u05d6 1651',story_stmt:'\u05d1\u05de\u05e9\u05da \u05d9\u05d5\u05ea\u05e8 \u05de\u05be<em>375 \u05e9\u05e0\u05d4</em> \u05de\u05e9\u05e4\u05d7\u05d5\u05ea \u05d9\u05d4\u05d5\u05d3\u05d9\u05d5\u05ea \u05e1\u05d7\u05e8\u05d5, \u05d4\u05ea\u05e4\u05dc\u05dc\u05d5 \u05d5\u05d1\u05e0\u05d5 \u05d1\u05d9\u05ea \u05d1\u05d0\u05d9 \u05d4\u05d6\u05d4. \u05d0\u05e0\u05d7\u05e0\u05d5 \u05e2\u05d5\u05d6\u05e8\u05d9\u05dd \u05dc\u05db\u05dd \u05dc\u05d4\u05d9\u05db\u05e0\u05e1 \u05d0\u05dc \u05d4\u05e1\u05d9\u05e4\u05d5\u05e8 \u05d4\u05d7\u05d9 \u05d4\u05d6\u05d4, \u05dc\u05d0 \u05db\u05d0\u05d5\u05e8\u05d7\u05d9\u05dd, \u05d0\u05dc\u05d0 \u05db\u05de\u05e9\u05e4\u05d7\u05d4 \u05e9\u05e9\u05d1\u05d4 \u05d4\u05d1\u05d9\u05ea\u05d4.',story_cta:'\u05d2\u05dc\u05d5 \u05d0\u05ea \u05d4\u05de\u05e1\u05e2\u05d5\u05ea',pill_h2:'\u05d0\u05e8\u05d1\u05e2 \u05d3\u05e8\u05db\u05d9\u05dd \u05e9\u05d1\u05d4\u05df \u05d4\u05d0\u05d9 \u05e0\u05e9\u05d0\u05e8 \u05d0\u05d9\u05ea\u05db\u05dd',trips_h2:'\u05d8\u05d9\u05d5\u05dc\u05d9\u05dd \u05e7\u05e8\u05d5\u05d1\u05d9\u05dd \u05e2\u05dd \u05de\u05e7\u05d5\u05de\u05d5\u05ea \u05e4\u05e0\u05d5\u05d9\u05d9\u05dd',reserve:'\u05dc\u05e9\u05de\u05d5\u05e8 \u05de\u05e7\u05d5\u05dd',svc_h2:'\u05de\u05d4 \u05d0\u05e0\u05d7\u05e0\u05d5 \u05de\u05e1\u05d3\u05d9\u05e8\u05d9\u05dd \u05e2\u05d1\u05d5\u05e8\u05db\u05dd',voices_h2:'\u05de\u05d8\u05d9\u05d9\u05dc\u05d9\u05dd \u05e9\u05d4\u05e8\u05d2\u05d9\u05e9\u05d5 \u05d1\u05d1\u05d9\u05ea',faq_h2:'\u05e9\u05d0\u05dc\u05d5\u05ea \u05e0\u05e4\u05d5\u05e6\u05d5\u05ea',contact_h2:'\u05e1\u05e4\u05e8\u05d5 \u05dc\u05e0\u05d5 \u05de\u05d9 \u05de\u05d2\u05d9\u05e2. \u05d0\u05ea \u05d4\u05e9\u05d0\u05e8 \u05e0\u05e2\u05e9\u05d4 \u05d0\u05e0\u05d7\u05e0\u05d5.',f_submit:'\u05e9\u05dc\u05d7\u05d5 \u05e4\u05e0\u05d9\u05d9\u05d4',foot_lang:'\u05d6\u05de\u05d9\u05df \u05d1\u05d0\u05e0\u05d2\u05dc\u05d9\u05ea \u00b7 \u05e1\u05e4\u05e8\u05d3\u05d9\u05ea \u00b7 \u05d4\u05d5\u05dc\u05e0\u05d3\u05d9\u05ea \u00b7 \u05e2\u05d1\u05e8\u05d9\u05ea'}
};
var enStore={};
document.querySelectorAll('[data-i18n]').forEach(function(el){enStore[el.getAttribute('data-i18n')]=el.innerHTML});
function setLang(l){
 var d=i18n[l]||{};
 document.querySelectorAll('[data-i18n]').forEach(function(el){var k=el.getAttribute('data-i18n');el.innerHTML=(l==='en')?enStore[k]:(d[k]!==undefined?d[k]:enStore[k])});
 document.documentElement.setAttribute('lang',l);document.documentElement.setAttribute('dir',l==='he'?'rtl':'ltr');
 document.querySelectorAll('.lang button').forEach(function(b){b.setAttribute('aria-pressed',b.getAttribute('data-lang')===l)});
}
document.querySelectorAll('.lang button').forEach(function(b){b.addEventListener('click',function(){setLang(b.getAttribute('data-lang'))})});

/* contact form: async submit to Web3Forms, messages from data-ok/data-err */
(function(){
  var f = document.getElementById('inquiryform');
  if (!f) return;
  f.addEventListener('submit', function(e){
    e.preventDefault();
    var note = f.querySelector('.formnote');
    var btn = f.querySelector('button[type=submit]');
    function say(msg){ if(note){ note.textContent = msg; } else { alert(msg); } }
    btn.disabled = true;
    fetch(f.action, {method:'POST', body:new FormData(f), headers:{'Accept':'application/json'}})
      .then(function(r){ return r.json(); })
      .then(function(j){
        say(j.success ? f.dataset.ok : f.dataset.err);
        if (j.success) {
          /* keep the form's footprint so the page height does not collapse
             (a sudden shrink mid-scroll dumped mobile users behind the page) */
          f.style.minHeight = f.offsetHeight + 'px';
          f.reset(); f.classList.add('sent');
          if (note && note.scrollIntoView) note.scrollIntoView({block:'center', behavior:'smooth'});
        }
      })
      .catch(function(){ say(f.dataset.err); })
      .finally(function(){ btn.disabled = false; });
  });
})();

/* group interest form: async submit to /api/interest */
(function(){
  var f = document.getElementById('interestform');
  if (!f) return;
  var MSG_OK = 'Thank you \u2014 your interest has been registered. We will contact you once the program and booking details are finalized.';
  var MSG_RATE = 'Too many submissions from this connection. Please try again in an hour or email us.';
  var MSG_ERR = 'Something went wrong sending your message. Please email us directly at connect@ldorvadortravel.com.';
  var MSG_CAPTCHA = 'Please complete the verification and try again.';
  var MSG_CAPTCHA_DOWN = 'Verification is temporarily unavailable. Please try again in a minute.';
  function resetTurnstile(){
    if (window.turnstile && typeof window.turnstile.reset === 'function') {
      try { window.turnstile.reset(); } catch (e) {}
    }
  }
  f.addEventListener('submit', function(e){
    e.preventDefault();
    var note = f.querySelector('.formnote');
    var btn = f.querySelector('button[type=submit]');
    function say(msg){ if(note){ note.textContent = msg; } else { alert(msg); } }
    var tsInput = f.querySelector('[name="cf-turnstile-response"]');
    if (window.turnstile && (!tsInput || !tsInput.value)) {
      say(MSG_CAPTCHA);
      return;
    }
    btn.disabled = true;
    fetch(f.action, {method:'POST', body:new FormData(f), headers:{'Accept':'application/json'}})
      .then(function(r){
        return r.json().catch(function(){ return {}; }).then(function(j){ return {status:r.status, ok:r.ok, body:j}; });
      })
      .then(function(res){
        if (res.ok && res.body && res.body.ok) {
          say(MSG_OK);
          /* keep the form's footprint so the page height does not collapse
             (a sudden shrink mid-scroll dumped mobile users behind the page) */
          f.style.minHeight = f.offsetHeight + 'px';
          f.reset(); f.classList.add('sent');
          if (note && note.scrollIntoView) note.scrollIntoView({block:'center', behavior:'smooth'});
        } else if (res.status === 429) {
          say(MSG_RATE);
        } else if (res.status === 400 && res.body && res.body.error === 'captcha') {
          say(MSG_CAPTCHA);
          resetTurnstile();
        } else if (res.status === 503 && res.body && res.body.error === 'captcha_unavailable') {
          say(MSG_CAPTCHA_DOWN);
          resetTurnstile();
        } else {
          say(MSG_ERR);
        }
      })
      .catch(function(){ say(MSG_ERR); })
      .finally(function(){ btn.disabled = false; });
  });
})();

/* Group trip page: underline the current anchor-nav link, and show/hide the
   mobile sticky CTA once the hero has scrolled by and #register is reached. */
(function(){
  var nav = document.getElementById('groupnav');
  var tray = document.getElementById('grouptray');
  var register = document.getElementById('register');
  if (!nav && !tray) return;
  var links = nav ? [].slice.call(nav.querySelectorAll('a[data-gnav]')) : [];
  var sections = links.map(function(a){ return document.getElementById(a.getAttribute('href').slice(1)); });

  // Exactly one link is ever active: pick the section whose top is closest
  // above the nav line (i.e. the last one we've scrolled past), falling back
  // to the first section if none has been reached yet. At the bottom of the
  // page Register always wins, even if its own section is short enough that
  // a later section's line would otherwise win.
  function updateActive(){
    if (!links.length) return;
    var hdr = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 108;
    var gnav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gnav')) || nav.offsetHeight;
    var line = hdr + gnav + 20; // matches #overview,#itinerary,... scroll-margin-top exactly
    var atBottom = (window.innerHeight + window.scrollY) >= (document.documentElement.scrollHeight - 2);
    var activeIdx = 0;
    for (var i = 0; i < sections.length; i++) {
      var s = sections[i];
      if (!s) continue;
      if (s.getBoundingClientRect().top <= line + 1) activeIdx = i;
    }
    if (atBottom) activeIdx = links.length - 1;
    links.forEach(function(a, i){ a.classList.toggle('active', i === activeIdx); });
    if (tray) tray.classList.toggle('show', window.scrollY > window.innerHeight * 0.6 && sections[activeIdx] !== register);
  }
  updateActive();
  window.addEventListener('scroll', updateActive, {passive:true});
  window.addEventListener('resize', updateActive);

  var spacer = document.querySelector('.grouphero-spacer');
  var heroEl = document.querySelector('.grouphero');
  if (spacer && heroEl) {
    var syncSpacer = function(){ spacer.style.height = heroEl.offsetHeight + 'px'; };
    syncSpacer(); window.addEventListener('resize', syncSpacer);
    if (window.ResizeObserver) new ResizeObserver(syncSpacer).observe(heroEl);
  }
  if (nav && spacer) {
    var hdr2 = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 108;
    var navH2 = nav.offsetHeight;
    var hio = new IntersectionObserver(function(es){
      nav.classList.toggle('out', !es[0].isIntersecting);
    }, {rootMargin: '-' + (hdr2 + navH2) + 'px 0px 0px 0px'});
    hio.observe(spacer);
  }
})();

/* Group trip page: the day-by-day flow is styled as an always-open staggered
   list, not an accordion (CSS alone can't force this \u2014 a closed <details>'s
   non-summary content is skipped from the parent's own layout sizing by the
   browser even when display is overridden, which collapses the day box and
   overlaps the next day). Force every day open on load and ignore clicks on
   its heading so it can never collapse. */
document.querySelectorAll('details.group-day').forEach(function(d){
  d.open = true;
  var s = d.querySelector(':scope > summary');
  if (s) s.addEventListener('click', function(e){ e.preventDefault(); });
});

/* Optional-tour picker: select + Add button; each added tour is a hidden optional[] input. */
(function(){
  var fs = document.getElementById('optionals'); if (!fs) return;
  var data = []; try { data = JSON.parse(fs.getAttribute('data-optionals') || '[]'); } catch(e){}
  var sel = document.getElementById('optionalchoice'), btn = document.getElementById('optionaladd'),
      box = document.getElementById('optionaladded'), desc = fs.querySelector('.optional-desc');
  function find(n){ for (var i=0;i<data.length;i++) if (data[i].name === n) return data[i]; return null; }
  function usd(v){ return '$' + Number(v||0).toLocaleString('en-US'); }
  [].slice.call(sel.options).forEach(function(o){ var t = find(o.value); if (t) o.textContent = t.name + ' - ' + usd(t.price) + ' per guest'; });
  function refresh(){
    var t = find(sel.value);
    btn.hidden = !t;
    if (t) btn.textContent = 'Add ' + t.name;
    var text = t ? t.description : (data.length === 1 ? data[0].description : '');
    desc.textContent = text || ''; desc.hidden = !text;
  }
  sel.addEventListener('change', refresh);
  btn.addEventListener('click', function(){
    var t = find(sel.value); if (!t) return;
    var dup = [].some.call(fs.querySelectorAll('input[name="optional[]"]'), function(i){ return i.value === t.name; });
    if (!dup) {
      var h = document.createElement('input'); h.type = 'hidden'; h.name = 'optional[]'; h.value = t.name;
      var line = document.createElement('p'); line.className = 'group-notify-note optional-added';
      line.appendChild(document.createTextNode('Added: ' + t.name + ' \u2014 ' + usd(t.price) + ' per guest.'));
      var rm = document.createElement('button'); rm.type = 'button'; rm.textContent = 'Remove';
      rm.addEventListener('click', function(){ h.remove(); line.remove(); });
      line.appendChild(rm); box.appendChild(h); box.appendChild(line);
    }
    sel.value = ''; refresh();
  });
  refresh();
})();

/* Group booking forms (reserve + traveler details). Posts JSON to the Worker:
   named fields, checked boxes/radios only, optional[] collected as the array
   "optional". Reserve success returns {ok:true, checkout_url}. */
(function(){
  function serialize(f){
    var out = {}, opt = [];
    [].slice.call(f.elements).forEach(function(el){
      if (!el.name || el.disabled) return;
      if ((el.type === 'checkbox' || el.type === 'radio') && !el.checked) return;
      if (el.name === 'optional[]') { opt.push(el.value); return; }
      out[el.name] = el.value;
    });
    if (opt.length) out.optional = opt;
    return out;
  }
  function wire(f, opts){
    var note = f.querySelector('.formnote');
    var MSG_RATE = 'Too many submissions from this connection. Please try again in an hour or email us.';
    var MSG_ERR = 'Something went wrong sending your message. Please email us directly at connect@ldorvadortravel.com.';
    var MSG_CAPTCHA = 'Please complete the verification and try again.';
    var MSG_CAPTCHA_DOWN = 'Verification is temporarily unavailable. Please try again in a minute.';
    function say(msg){ if(note){ note.textContent = msg; } else { alert(msg); } }
    function resetTurnstile(){
      if (window.turnstile && typeof window.turnstile.reset === 'function') {
        try { window.turnstile.reset(); } catch (e) {}
      }
    }
    /* Visible validation: Safari (iOS especially) shows nothing for a required
       radio that is visually hidden (room / payment tiles), so the submit just
       dies silently. Mark the field's wrapper, say so in the note, and scroll
       the first problem into view. Cleared as soon as the field changes. */
    var MSG_FIELDS = 'Please complete the highlighted fields.';
    function wrapOf(el){ return el.closest('.field, .pay-options, .room-options, .group-check, fieldset') || el; }
    f.addEventListener('invalid', function(e){ wrapOf(e.target).classList.add('is-invalid'); }, true);
    f.addEventListener('input', function(e){ if (e.target.validity && e.target.validity.valid) wrapOf(e.target).classList.remove('is-invalid'); }, true);
    f.addEventListener('change', function(e){ if (e.target.validity && e.target.validity.valid) wrapOf(e.target).classList.remove('is-invalid'); }, true);
    var sbtn = f.querySelector('button[type=submit]');
    if (sbtn) sbtn.addEventListener('click', function(){
      setTimeout(function(){
        if (f.checkValidity()) return;
        say(MSG_FIELDS);
        var first = f.querySelector('.is-invalid');
        if (first) first.scrollIntoView({behavior:'smooth', block:'center'});
      }, 0);
    });
    f.addEventListener('submit', function(e){
      e.preventDefault();
      if (opts.check) { var bad = opts.check(serialize(f)); if (bad) { say(bad); return; } }
      var btn = f.querySelector('button[type=submit]');
      var tsInput = f.querySelector('[name="cf-turnstile-response"]');
      if (f.querySelector('.cf-turnstile') && window.turnstile && (!tsInput || !tsInput.value)) { say(MSG_CAPTCHA); return; }
      btn.disabled = true;
      fetch(f.action, {method:'POST', body:JSON.stringify(serialize(f)),
                       headers:{'Content-Type':'application/json','Accept':'application/json'}})
        .then(function(r){
          return r.json().catch(function(){ return {}; }).then(function(j){ return {status:r.status, ok:r.ok, body:j}; });
        })
        .then(function(res){
          if (res.ok && res.body && res.body.ok) {
            if (opts.onOk(res.body, say, f, note)) return;
          } else if (res.status === 429) { say(MSG_RATE);
          } else if (res.status === 400 && res.body && res.body.error === 'captcha') { say(MSG_CAPTCHA); resetTurnstile();
          } else if (res.status === 503 && res.body && res.body.error === 'captcha_unavailable') { say(MSG_CAPTCHA_DOWN); resetTurnstile();
          } else if (res.status === 400 && res.body && res.body.error === 'validation' && res.body.errors) {
            say('Please check the form: ' + res.body.errors.join('; ') + '.'); resetTurnstile();
          } else { say(res.body && res.body.message ? res.body.message : MSG_ERR); resetTurnstile(); }
          btn.disabled = false;
        })
        .catch(function(){ say(MSG_ERR); btn.disabled = false; });
    });
  }
  function show(el, on){ if (!el) return; if (on) el.removeAttribute('hidden'); else el.setAttribute('hidden', ''); }

  var b = document.getElementById('bookingform');
  if (b) {
    var dbl = document.getElementById('roomdouble');
    var sum = document.getElementById('depositsum');
    var dep = sum ? parseFloat(sum.getAttribute('data-deposit')) || 0 : 0;
    var fmt = function(n){ return '$' + Math.round(n).toLocaleString('en-US'); };
    var fmtc = function(c){ return (c / 100).toLocaleString('en-US', {style:'currency', currency:'USD'}); };
    function sync(){
      var room = b.querySelector('[name="room"]:checked');
      var two = !!room && room.value === 'double';
      show(dbl, two);
      [].slice.call(b.querySelectorAll('[name="bed"]')).forEach(function(r){ r.required = two; });
      [].slice.call(b.querySelectorAll('[name="roommate_booking"]')).forEach(function(r){ r.required = two; });
      var rb = b.querySelector('[name="roommate_booking"]:checked');
      var sep = two && !!rb && rb.value === 'separate';
      show(document.getElementById('partnerref'), sep);
      if (sum && room) {
        var pax = (two && !sep) ? 2 : 1;
        var pm = b.querySelector('[name="pay_method"]:checked');
        var depC = Math.round(dep * 100) * pax;
        var feeC = (pm && pm.value === 'card') ? Math.round(depC * 0.03) : 0;
        sum.innerHTML = 'Deposit ' + fmt(dep) + ' &times; ' + (pax === 2 ? '2 travelers' : '1 traveler') + ': <strong>' + fmtc(depC) + '</strong>' +
          (feeC ? '<br>Credit card processing fee (3%): <strong>' + fmtc(feeC) + '</strong>' : '') +
          '<br>Total due now: <strong>' + fmtc(depC + feeC) + '</strong>';
      }
    }
    [].slice.call(b.querySelectorAll('[name="room"]')).forEach(function(r){ r.addEventListener('change', sync); });
    [].slice.call(b.querySelectorAll('[name="roommate_booking"]')).forEach(function(r){ r.addEventListener('change', sync); });
    [].slice.call(b.querySelectorAll('[name="pay_method"]')).forEach(function(r){ r.addEventListener('change', sync); });
    sync();
    function digits(v){ return String(v || '').replace(/\D/g, ''); }
    function phoneBad(v, c){
      var n = digits(v);
      if (c === 'OTHER') return String(v).trim().charAt(0) !== '+' || n.length < 8 || n.length > 15;
      return !(n.length === 10 || (n.length === 11 && n.charAt(0) === '1'));
    }
    function lc(v){ return String(v || '').trim().toLowerCase(); }
    wire(b, {check: function(v){
      var pm = 'Please enter a valid phone number (10 digits for US/Canada).';
      if (v.phone && phoneBad(v.phone, v.phone_country)) return pm;
      if (v.ec_phone && phoneBad(v.ec_phone, v.ec_phone_country)) return pm;
      if (v.rm_phone && v.room === 'double' && phoneBad(v.rm_phone, v.phone_country)) return pm;
      if (lc(v.ec_email) && lc(v.ec_email) === lc(v.email)) return "Emergency contact email must be different from the traveler's.";
      if (v.room === 'double' && lc(v.ec_email) && lc(v.ec_email) === lc(v.rm_email)) return "Emergency contact email must be different from the roommate's.";
      if (v.ec_phone && v.phone && digits(v.ec_phone) === digits(v.phone)) return "Emergency contact phone must be different from the traveler's.";
      if (v.room === 'double' && lc(v.rm_first_name + ' ' + v.rm_last_name) === lc(v.first_name + ' ' + v.last_name)) return 'Roommate must be a different person.';
      return '';
    }, onOk: function(body, say){
      if (body.checkout_url) { location.href = body.checkout_url; return true; }
      say('Something went wrong sending your message. Please email us directly at connect@ldorvadortravel.com.');
      return false;
    }});
  }

  var br = document.getElementById('bref');
  if (br) {
    var rq = new URLSearchParams(location.search);
    var rf = rq.get('ref');
    [].slice.call(document.querySelectorAll('.bref')).forEach(function(el){ if (rf) el.textContent = rf; });  /* textContent: never parsed as HTML */
    var which = rq.get('test') === '1' ? 'test' : rq.get('balance') === '1' ? 'balance' : rq.get('pm') === 'card' ? 'card' : 'ach';
    [].slice.call(document.querySelectorAll('[data-msg]')).forEach(function(el){ show(el, el.getAttribute('data-msg') === which); });
    var rt = document.getElementById('rtitle');
    if (rt && which === 'balance') rt.textContent = 'Thank you \u2014 your balance payment is in';
    if (rt && which === 'test') rt.textContent = 'Test payment received';
  }

  var bal = document.getElementById('balancepage');
  if (bal) {
    var bq = new URLSearchParams(location.search);
    var bref = bq.get('ref') || '', btok = bq.get('t') || '';
    var bnote = bal.querySelector('.formnote');
    var bsay = function(m){ if (bnote) bnote.textContent = m; };
    var money = function(c){ return (c / 100).toLocaleString('en-US', {style:'currency', currency:'USD'}); };
    var bmsg = document.getElementById('balmsg');
    var bbody = document.getElementById('balbody');
    var BERR = 'We could not load your balance. Please use the link in your email, or contact us at connect@ldorvadortravel.com.';
    fetch('/api/balance?ref=' + encodeURIComponent(bref) + '&t=' + encodeURIComponent(btok), {headers:{'Accept':'application/json'}})
      .then(function(r){ return r.json().catch(function(){ return {}; }); })
      .then(function(j){
        if (!bmsg) return;
        if (!j || !j.ok) { bmsg.textContent = BERR; return; }
        [].slice.call(bal.querySelectorAll('.bref')).forEach(function(el){ el.textContent = j.booking_ref; });
        if (j.status === 'balance_paid') { bmsg.textContent = 'Your balance for booking ' + j.booking_ref + ' has been paid. Thank you.'; return; }
        if (!j.payable) { bmsg.textContent = 'Your balance is not ready to pay yet. We will email you when it is.'; return; }
        var tb = document.getElementById('ballines');
        j.lines.forEach(function(l){
          var tr = document.createElement('tr');
          var a = document.createElement('td'); a.textContent = l.label;
          var c = document.createElement('td'); c.textContent = money(l.cents); c.className = 'num';
          tr.appendChild(a); tr.appendChild(c); tb.appendChild(tr);
        });
        var setT = function(id, v){ var el = document.getElementById(id); if (el) el.textContent = v; };
        setT('baltotal', money(j.total_cents));
        setT('balfee', money(j.card_fee_cents));
        setT('balcardtotal', money(j.total_cents + j.card_fee_cents));
        if (bmsg) { bmsg.textContent = ''; show(bmsg, false); } show(bbody, true);
      })
      .catch(function(){ if (bmsg) bmsg.textContent = BERR; });
    [].slice.call(bal.querySelectorAll('[data-pay]')).forEach(function(btn){
      btn.addEventListener('click', function(){
        var all = bal.querySelectorAll('[data-pay]');
        [].forEach.call(all, function(x){ x.disabled = true; });
        bsay('Opening the secure payment page\u2026');
        fetch('/api/balance/checkout', {method:'POST', headers:{'Content-Type':'application/json','Accept':'application/json'},
          body: JSON.stringify({ref: bref, t: btok, pay_method: btn.getAttribute('data-pay')})})
          .then(function(r){ return r.json().catch(function(){ return {}; }); })
          .then(function(j){
            if (j && j.ok && j.checkout_url) { location.href = j.checkout_url; return; }
            bsay((j && j.message) || BERR);
            [].forEach.call(all, function(x){ x.disabled = false; });
          })
          .catch(function(){ bsay(BERR); [].forEach.call(all, function(x){ x.disabled = false; }); });
      });
    });
  }

  var d = document.getElementById('detailsform');
  if (d) {
    var q = new URLSearchParams(location.search);
    d.querySelector('[name="ref"]').value = q.get('ref') || '';
    d.querySelector('[name="t"]').value = q.get('t') || '';
    var g2 = document.getElementById('guest2');
    if (q.get('pax') === '2' && g2) {
      show(g2, true);
      [].slice.call(g2.querySelectorAll('input')).forEach(function(i){ i.required = true; });
    }
    wire(d, {onOk: function(body, say, f, note){
      say('Thank you, your details are saved.');
      f.style.minHeight = f.offsetHeight + 'px';
      f.reset(); f.classList.add('sent');
      if (note && note.scrollIntoView) note.scrollIntoView({block:'center', behavior:'smooth'});
      return true;
    }});
  }
})();
