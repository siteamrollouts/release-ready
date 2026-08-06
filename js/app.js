/* Release-Ready™ — tool logic. Splash → setup → quiz → (capture) → result.
   Presented as a tile/modal. Feeds every completer into the CRM (contact + org
   via the website-leads endpoint) and hands off to Team onboarding, pre-filled.
   Email capture is skippable so nobody is walled off from their result. */
(function(){
  'use strict';
  var $=function(s){return document.querySelector(s);};
  var CRM='https://admin.getteamnow.com/api/v1/website-leads';
  var TOOL_URL='https://releaseready.teamrollouts.com';
  var ONBOARD='https://app.teamrollouts.com/onboarding';

  var PILLARS={plan:'The plan',music:'The music',dist:'Distribution',assets:'The assets',mkt:'The marketing',aud:'The audience'};
  var Q=[
    {p:'plan', w:3, t:'Do you have a rollout plan — dates working back from release day?', h:'Announce, pre-save, release week, the wind-down after. One timeline everything hangs off.', gap:'A rollout plan with real dates'},
    {p:'plan', w:1, t:'Does every task have an owner and a deadline?', h:'Even if the owner is just you — a task with no date is a task that slips.', gap:'Owners &amp; deadlines on every task'},
    {p:'music', w:3, t:'Is your final master approved and locked?', h:'The one version that goes out — not “pretty much done”.', gap:'A locked, approved master'},
    {p:'music', w:2, t:'Metadata, credits and splits sorted?', h:'ISRCs, writer/producer credits, and who gets what — agreed before release, not after.', gap:'Metadata, credits &amp; splits'},
    {p:'dist', w:3, t:'Distributor picked and the delivery cutoff in your calendar?', h:'Miss the cutoff and the date moves. This is the deadline behind the deadline.', gap:'Distributor + delivery cutoff'},
    {p:'dist', w:2, t:'Pre-save / smart link live?', h:'The link that turns anticipation into day-one streams.', gap:'A live pre-save / smart link'},
    {p:'assets', w:3, t:'Final artwork ready — correct specs for every platform?', h:'Cover, and the crops DSPs and socials each demand.', gap:'Release-ready artwork'},
    {p:'assets', w:1, t:'Video, Canvas or motion assets sorted?', h:'Spotify Canvas, a teaser, a visualiser — the moving pieces of the moment.', gap:'Video / Canvas / motion'},
    {p:'mkt', w:2, t:'An announce + content plan for the weeks around release?', h:'What goes out, where, and when — not decided the night before.', gap:'An announce &amp; content plan'},
    {p:'mkt', w:2, t:'Playlist pitches lined up — editorial and user?', h:'Pitched ahead of time, not hoped for on release day.', gap:'Playlist pitches, lined up'},
    {p:'aud', w:2, t:'A way to capture and keep fans — pre-save, email, superfans?', h:'The difference between a spike and an audience you own.', gap:'A fan-capture plan'},
    {p:'aud', w:1, t:'A post-release plan to keep momentum after day one?', h:'Most releases die on day two. What keeps this one moving?', gap:'A post-release momentum plan'}
  ];
  var CORE=['plan','music','dist','assets'];
  var TIMING={'2':'under 2 weeks out','4':'2–6 weeks out','9':'6–12 weeks out','16':'3+ months out','-1':'no date set yet'};

  // subtle line icons for the six pillars (white outline, inherit currentColor)
  var ICONS={
    plan:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9h18M8 3v3M16 3v3"/></svg>',
    music:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
    dist:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M21 3 3 10.5l7 2.5 2.5 7L21 3z"/><path d="M10 13.5 21 3"/></svg>',
    assets:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M3 15l5-4 4 3 3-3 6 5"/><circle cx="8.5" cy="9.5" r="1.4"/></svg>',
    mkt:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M3 11v2a1 1 0 0 0 1 1h2l9 5V5L6 10H4a1 1 0 0 0-1 1z"/><path d="M18 8a4 4 0 0 1 0 8"/></svg>',
    aud:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 20a5.5 5.5 0 0 1 11 0M16 5.2a3.2 3.2 0 0 1 0 5.9M18.5 20a5.5 5.5 0 0 0-3-4.9"/></svg>'
  };
  function gradFor(pct){
    if(pct>=70)return 'linear-gradient(90deg,#8fd257,#d9fa87)';
    if(pct>=40)return 'linear-gradient(90deg,#d98a2b,#f2c860)';
    return 'linear-gradient(90deg,#c93b1e,#f56002)';
  }

  var st={release:'',weeks:null,name:'',email:'',i:0,ans:new Array(Q.length).fill(null)};

  /* ── screen switching + entrance animation ── */
  function playReveal(el){
    var items=el.querySelectorAll('[data-rv]');
    [].forEach.call(items,function(n,i){
      n.classList.remove('rv-play');
      n.style.animationDelay=(50+i*75)+'ms';
      void n.offsetWidth;
      n.classList.add('rv-play');
    });
  }
  function show(id){
    var live;
    ['splash','setup','quiz','capture','result'].forEach(function(s){
      var el=$('#'+s);var on=(s===id);el.classList.toggle('is-live',on);el.hidden=!on;if(on)live=el;
    });
    $('#shell').classList.toggle('on-splash',id==='splash');
    $('#reset').hidden=(id==='splash');
    $('#stick').hidden=(id!=='result');
    $('#foot').hidden=(id==='splash'||id==='result');
    $('#body').scrollTop=0;
    if(live)playReveal(live);
  }

  /* ── splash ── */
  $('#begin').addEventListener('click',function(){show('setup');});

  /* ── setup ── */
  var setupNext=$('#setupNext');
  $('#timing').addEventListener('click',function(e){var b=e.target.closest('.chip');if(!b)return;
    [].forEach.call(this.children,function(c){c.classList.toggle('on',c===b);});
    st.weeks=parseInt(b.dataset.w,10);setupNext.disabled=false;});
  $('#rname').addEventListener('input',function(){st.release=this.value.trim();});
  $('#setupBack').addEventListener('click',function(){show('splash');});
  setupNext.addEventListener('click',function(){st.i=0;show('quiz');renderQ();});

  /* ── quiz ── */
  var qNext=$('#qNext');
  function renderQ(){
    var q=Q[st.i];
    $('#qPillarLab').textContent=PILLARS[q.p];
    $('#qText').innerHTML=q.t;
    $('#qHint').innerHTML=q.h;
    var cur=st.ans[st.i];
    [].forEach.call(document.querySelectorAll('#opts .opt'),function(o){o.classList.toggle('on',cur!==null&&parseFloat(o.dataset.v)===cur);});
    qNext.disabled=(cur===null);
    qNext.querySelector('span').textContent=(st.i===Q.length-1?'':'→');
    qNext.childNodes[0].nodeValue=(st.i===Q.length-1?'See my score ':'Next ');
    var qEl=$('.q');qEl.classList.remove('animate');void qEl.offsetWidth;qEl.classList.add('animate');
    updateProgress();
  }
  function updateProgress(){
    var answered=st.ans.filter(function(a){return a!==null;}).length;
    var pct=Math.round(answered/Q.length*100);
    $('#meterFill').style.width=pct+'%';
    $('#qStep').textContent=pct+'% complete';
  }
  document.querySelectorAll('#opts .opt').forEach(function(o){o.addEventListener('click',function(){
    st.ans[st.i]=parseFloat(o.dataset.v);
    [].forEach.call(document.querySelectorAll('#opts .opt'),function(x){x.classList.toggle('on',x===o);});
    qNext.disabled=false;updateProgress();
  });});
  $('#qBack').addEventListener('click',function(){if(st.i>0){st.i--;renderQ();}else{show('setup');}});
  qNext.addEventListener('click',function(){
    if(st.ans[st.i]===null)return;
    if(st.i<Q.length-1){st.i++;renderQ();}else{show('capture');}
  });
  // keyboard: 1/2/3 pick an option, Enter advances
  document.addEventListener('keydown',function(e){
    if($('#quiz').hidden)return;
    var t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'))return;
    if(e.key==='1'||e.key==='2'||e.key==='3'){
      var o=document.querySelectorAll('#opts .opt')[parseInt(e.key,10)-1];
      if(o){o.click();e.preventDefault();}
    }else if(e.key==='Enter'&&!qNext.disabled&&document.activeElement!==qNext){qNext.click();e.preventDefault();}
  });

  /* ── capture (skippable) ── */
  var capNext=$('#capNext');
  function capValid(){var n=$('#cname').value.trim(),e=$('#cemail').value.trim();
    return n.length>0 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);}
  ['#cname','#cemail'].forEach(function(s){$(s).addEventListener('input',function(){capNext.disabled=!capValid();});
    $(s).addEventListener('keydown',function(e){if(e.key==='Enter'&&capValid())capNext.click();});});
  $('#capBack').addEventListener('click',function(){st.i=Q.length-1;show('quiz');renderQ();});
  capNext.addEventListener('click',function(){
    if(!capValid())return;
    st.name=$('#cname').value.trim();st.email=$('#cemail').value.trim();
    var R=computeResult();
    submitCRM(R);
    showResult(R);
  });
  $('#capSkip').addEventListener('click',function(){
    st.name='';st.email='';
    showResult(computeResult()); // no email → no CRM record
  });

  /* ── scoring ── */
  function computeResult(){
    var tot=0,max=0,pil={};Object.keys(PILLARS).forEach(function(k){pil[k]={s:0,m:0};});
    Q.forEach(function(q,idx){var v=st.ans[idx]||0;tot+=v*q.w;max+=q.w;pil[q.p].s+=v*q.w;pil[q.p].m+=q.w;});
    var score=Math.round(tot/max*100);
    var close=st.weeks!==null&&st.weeks>=0&&st.weeks<=6;
    var band;
    if(score<40)band={l:'Winging it.',c:'You’re running on vibes — the release is riding on memory and last-minute scrambles. The operation behind it barely exists yet.',col:'var(--red)',g:['#f56002','#e5654b'],k:'winging-it'};
    else if(score<65)band={l:'Getting there.',c:'The bones are forming, but there are real gaps that sink releases — and the clock is the thing you can’t get back.',col:'var(--amber)',g:['#e0902b','#f2c860'],k:'getting-there'};
    else if(score<85)band={l:'In good shape.',c:'You’re operating, not improvising. Close the last gaps and this one lands clean.',col:'var(--lime)',g:['#8fd257','#d9fa87'],k:'in-good-shape'};
    else band={l:'Release-ready.',c:'This is what “operated” looks like. The 90% is handled — now the song gets to do its job.',col:'var(--lime)',g:['#8fd257','#d9fa87'],k:'release-ready'};
    var gaps=[];Q.forEach(function(q,idx){if((st.ans[idx]||0)<1)gaps.push({q:q,idx:idx,urgent:close&&CORE.indexOf(q.p)>-1&&(st.ans[idx]||0)===0});});
    var missing=gaps.filter(function(g){return (st.ans[g.idx]||0)===0;}).length;
    var next=gaps.slice().sort(function(a,b){return (b.q.w||0)-(a.q.w||0)||a.idx-b.idx;}).slice(0,3);
    return {score:score,band:band,pil:pil,gaps:gaps,missing:missing,next:next,close:close};
  }

  /* ── result ── */
  function showResult(R){
    show('result');
    var dg=R.band.g;
    var d0=document.querySelector('#dialGrad .dg0'),d1=document.querySelector('#dialGrad .dg1');
    if(d0)d0.setAttribute('stop-color',dg[0]);if(d1)d1.setAttribute('stop-color',dg[1]);
    setTimeout(function(){$('#dialFill').style.strokeDashoffset=427-(427*R.score/100);},160);
    animateNum($('#scoreNum'),0,R.score,1200);
    $('#resLabel').textContent=R.band.l;$('#resLabel').style.color=R.band.col;
    $('#resCtx').textContent=R.band.c;
    $('#resDays').textContent=(TIMING[st.weeks]||'')+(st.release?(' · '+st.release):'');

    var barsEl=$('#bars');barsEl.innerHTML='';
    Object.keys(PILLARS).forEach(function(k){
      var pct=R.pil[k].m?Math.round(R.pil[k].s/R.pil[k].m*100):0;
      var d=document.createElement('div');d.className='bar';
      d.innerHTML='<span class="bar__n"><span class="bar__ic">'+ICONS[k]+'</span><span class="bar__lab">'+PILLARS[k]+'</span></span><span class="bar__t"><i style="background:'+gradFor(pct)+'"></i></span><span class="bar__p">'+pct+'%</span>';
      barsEl.appendChild(d);
      (function(el){setTimeout(function(){el.querySelector('.bar__t i').style.width=pct+'%';},300);})(d);
    });

    // "the 90% behind it" — honest count, correct singular/plural, critical call-out
    var n=R.gaps.length;
    var crit=R.gaps.filter(function(g){return CORE.indexOf(g.q.p)>-1 && (st.ans[g.idx]||0)===0;}).length;
    var sub;
    if(n===0){sub='You’re on top of it — nothing major outstanding.';}
    else{
      sub='<b>'+n+'</b> '+(n===1?'thing':'things')+' behind this release '+(n===1?'isn’t':'aren’t')+' sorted yet';
      if(crit>0)sub+=' — including <span class="crit">'+crit+' critical '+(crit===1?'action':'actions')+'</span> a landed release needs';
      sub+='.';
    }
    $('#revealSub').innerHTML=sub;

    var gapsEl=$('#gaps');gapsEl.innerHTML='';
    (R.gaps.length?R.gaps:[{q:{gap:'Nothing major outstanding — nice.'}}]).forEach(function(g){
      var d=document.createElement('div');d.className='gap';d.innerHTML='<i></i>'+g.q.gap+(g.urgent?'<span class="urgent">urgent</span>':'');gapsEl.appendChild(d);});

    // top recommendations as tick-off task cards — hidden entirely when there are none
    var recs=R.next;
    var nextSec=$('#nextTitle').parentNode;
    nextSec.hidden=(recs.length===0);
    if(recs.length){
      $('#nextTitle').innerHTML='Our top <span class="hl">'+recs.length+'</span> recommendation'+(recs.length===1?'':'s');
      var nl=$('#nextList');nl.innerHTML='';
      recs.forEach(function(g,i){
        var b=document.createElement('button');b.className='task';b.type='button';
        b.innerHTML='<span class="task__rank">'+(i+1)+'</span><span class="task__txt">'+g.q.gap+'</span><span class="task__box"></span>';
        nl.appendChild(b);
      });
    }

    // CTA adapts: high scorers get a "stay sharp" angle rather than "fix your mess"
    var ctaH=document.querySelector('#result .cta h2'),ctaP=document.querySelector('#result .cta p');
    if(R.score>=85){
      ctaH.innerHTML='Looks like you’ve <em>got this.</em>';
      ctaP.textContent='You clearly know the moves. Team keeps every release running this tight — so the next one lands just as clean, without living in your head.';
    }else{
      ctaH.innerHTML='Don’t just score it. <em>Run it.</em>';
      ctaP.textContent='Join Team for free today and make every rollout Release-Ready™.';
    }

    // onboarding hand-off, pre-filled — shared by the big CTA and the sticky bar
    var p=new URLSearchParams({plan:'free',utm_source:'release-ready',utm_medium:'tool',utm_campaign:'behind-every-release'});
    if(st.name)p.set('first_name',st.name);
    if(st.email)p.set('email',st.email);
    if(st.release)p.set('release',st.release);
    var href=ONBOARD+'?'+p.toString();
    $('#ctaStart').href=href;$('#stickCta').href=href;
    $('#stickScore').textContent=R.score;

    // paint the downloadable score card once fonts are ready
    if(document.fonts&&document.fonts.ready){document.fonts.ready.then(function(){drawCard(R);});}else{drawCard(R);}
  }

  /* ── CRM (fire-and-forget; endpoint creates contact + org, generic-email rules) ── */
  function submitCRM(R){
    if($('#hp').value)return; // honeypot
    if(!st.email)return;      // skipped capture → nothing to store
    try{
      fetch(CRM,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
        source_form:'release_ready',
        first_name:st.name,
        email:st.email,
        message:'Release-Ready™ tool — "'+(st.release||'untitled')+'" scored '+R.score+'% ('+R.band.l.replace('.','')+'), '+(TIMING[st.weeks]||'')+'.',
        utm_source:'release-ready',utm_medium:'tool',utm_campaign:'behind-every-release',
        page_url:location.href,
        website:''
      })}).catch(function(){});
    }catch(e){}
  }

  /* ── share (no score — a recommendation, not a humble-brag) ── */
  var SHARE_TEXT='Just used Team’s Release-Ready™ tool to score my next release — worth a look if you’ve got one coming.';
  var MSG=function(){return SHARE_TEXT+' '+TOOL_URL;};
  function enc(s){return encodeURIComponent(s);}
  // web share intents where supported; copy+open for apps that block prefilled web posts
  var PLATFORMS=[
    {k:'x',label:'X',url:function(){return 'https://twitter.com/intent/tweet?text='+enc(SHARE_TEXT)+'&url='+enc(TOOL_URL);},
      svg:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.9 2H22l-7.6 8.7L23 22h-6.8l-5.3-6.9L4.8 22H1.7l8.1-9.3L1 2h7l4.8 6.4L18.9 2zm-2.4 18h1.9L7.6 3.9H5.6L16.5 20z"/></svg>'},
    {k:'linkedin',label:'LinkedIn',url:function(){return 'https://www.linkedin.com/sharing/share-offsite/?url='+enc(TOOL_URL);},
      svg:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4.98 3.5A2.5 2.5 0 1 1 0 3.51 2.5 2.5 0 0 1 4.98 3.5zM.3 8.4h4.4V22H.3zM8.3 8.4h4.2v1.85h.06c.59-1.06 2.03-2.18 4.18-2.18 4.47 0 5.3 2.94 5.3 6.77V22h-4.4v-6.03c0-1.44-.03-3.3-2.01-3.3-2.01 0-2.32 1.57-2.32 3.19V22H8.3z"/></svg>'},
    {k:'facebook',label:'Facebook',url:function(){return 'https://www.facebook.com/sharer/sharer.php?u='+enc(TOOL_URL);},
      svg:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12z"/></svg>'},
    {k:'whatsapp',label:'WhatsApp',url:function(){return 'https://wa.me/?text='+enc(MSG());},
      svg:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.5 15.3L2 22l4.8-1.4A10 10 0 1 0 12 2zm0 18a8 8 0 0 1-4.1-1.1l-.3-.2-2.8.8.8-2.7-.2-.3A8 8 0 1 1 12 20zm4.4-6c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.5.1-.2.2-.6.8-.8 1-.1.1-.3.1-.5 0-.7-.3-1.4-.7-2-1.5-.2-.3.2-.3.5-1 .1-.1 0-.3 0-.4l-.7-1.7c-.2-.4-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 1.9s.8 2.2.9 2.3c.1.2 1.6 2.5 4 3.4 1.4.5 1.9.6 2.6.5.4-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1-.1-.1-.2-.1-.4-.2z"/></svg>'},
    {k:'instagram',label:'Instagram',copy:true,open:'https://www.instagram.com/',
      svg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none"/></svg>'},
    {k:'tiktok',label:'TikTok',copy:true,open:'https://www.tiktok.com/',
      svg:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14.5 3c.3 2.2 1.6 3.9 3.8 4.1v2.8c-1.3.1-2.5-.3-3.7-1v5.5a5.4 5.4 0 1 1-5.4-5.4c.3 0 .5 0 .8.05v2.9a2.6 2.6 0 1 0 1.8 2.45V3h2.6z"/></svg>'},
    {k:'snapchat',label:'Snapchat',copy:true,open:'https://www.snapchat.com/',
      svg:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.2c2.7 0 4 2 4 4.4 0 .8-.05 1.4-.08 1.9.3.16.7.05 1-.1.5-.24 1.2.44.8 1-.35.5-1.2.6-1.6.95-.3.28.35 1.3 1.05 2 .5.5 1.1.85 1.8 1 .5.1.5.8 0 1-.5.2-1.2.15-1.5.6-.2.3.02.9-.5 1-.7.15-1.5-.5-2.9-.5-1.35 0-1.9 1.1-3.35 1.1s-2-1.1-3.35-1.1c-1.4 0-2.2.65-2.9.5-.52-.1-.3-.7-.5-1-.3-.45-1-.4-1.5-.6-.5-.2-.5-.9 0-1 .7-.15 1.3-.5 1.8-1 .7-.7 1.35-1.72 1.05-2-.4-.35-1.25-.45-1.6-.95-.4-.56.3-1.24.8-1 .3.15.7.26 1 .1-.03-.5-.08-1.1-.08-1.9C8 4.2 9.3 2.2 12 2.2z"/></svg>'},
    {k:'email',label:'Email',url:function(){return 'mailto:?subject='+enc('A tool worth a look')+'&body='+enc(SHARE_TEXT+'\n\n'+TOOL_URL);},
      svg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/></svg>'}
  ];
  function buildShare(){
    var grid=$('#sharemGrid');grid.innerHTML='';
    PLATFORMS.forEach(function(p){
      var b=document.createElement('button');b.className='sp';b.type='button';
      b.innerHTML='<span class="sp__ic">'+p.svg+'</span><span class="sp__lab">'+p.label+'</span>';
      b.addEventListener('click',function(){shareTo(p);});
      grid.appendChild(b);
    });
  }
  function shareTo(p){
    if(p.copy){
      if(navigator.clipboard)navigator.clipboard.writeText(MSG());
      toastShare('Message copied — paste it into '+p.label);
      window.open(p.open,'_blank','noopener');
    }else{
      window.open(p.url(),'_blank','noopener');
      closeShare();
    }
  }
  function toastShare(t){var el=$('#sharemToast');el.textContent=t;el.classList.add('on');clearTimeout(el._t);el._t=setTimeout(function(){el.classList.remove('on');},2800);}
  function openShare(){buildShare();var m=$('#sharem');m.hidden=false;requestAnimationFrame(function(){m.classList.add('on');});}
  function closeShare(){var m=$('#sharem');m.classList.remove('on');setTimeout(function(){m.hidden=true;},260);}
  $('#shareBtn').addEventListener('click',openShare);
  $('#sharemX').addEventListener('click',closeShare);
  $('#sharemScrim').addEventListener('click',closeShare);
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!$('#sharem').hidden)closeShare();});
  $('#sharemCopy').addEventListener('click',function(){if(navigator.clipboard)navigator.clipboard.writeText(MSG());toastShare('Message & link copied');});
  $('#copyBtn').addEventListener('click',function(){copy(MSG(),this);});
  function copy(t,btn){var lbl=btn.textContent;if(navigator.clipboard)navigator.clipboard.writeText(t);btn.textContent='Copied ✓';setTimeout(function(){btn.textContent=lbl;},1600);}

  /* ── downloadable score card (canvas — just repaints numbers) ── */
  function roundRect(x,rx,ry,rw,rh,r){x.beginPath();x.moveTo(rx+r,ry);x.arcTo(rx+rw,ry,rx+rw,ry+rh,r);x.arcTo(rx+rw,ry+rh,rx,ry+rh,r);x.arcTo(rx,ry+rh,rx,ry,r);x.arcTo(rx,ry,rx+rw,ry,r);x.closePath();}
  function tracked(x,text,lx,ly,align,ls){var p=x.letterSpacing;x.letterSpacing=(ls||3)+'px';x.textAlign=align||'left';x.fillText(text,lx,ly);x.letterSpacing=p;x.textAlign='left';}
  var logoImg=new Image();var _lastR=null;
  logoImg.onload=function(){if(_lastR)drawCard(_lastR);};
  logoImg.src='assets/brand/team-logo-bone.svg';
  function drawCard(R){
    var cv=$('#cardCanvas');if(!cv||!cv.getContext)return;var x=cv.getContext('2d');var W=1080,H=1350;_lastR=R;
    x.clearRect(0,0,W,H);
    x.fillStyle='#0d0c0b';x.fillRect(0,0,W,H);
    var g=x.createRadialGradient(W*0.30,140,60,W*0.30,H*0.45,1080);g.addColorStop(0,'#1b140b');g.addColorStop(1,'#0d0c0b');x.fillStyle=g;x.fillRect(0,0,W,H);
    x.strokeStyle='rgba(239,235,227,.12)';x.lineWidth=2;roundRect(x,30,30,W-60,H-60,28);x.stroke();
    x.textBaseline='alphabetic';
    // header — real logo top-left, "behind every release" top-right
    if(logoImg.complete&&logoImg.naturalWidth){x.drawImage(logoImg,80,74,141,47);}
    x.fillStyle='rgba(239,235,227,.5)';x.font='600 24px InterV';tracked(x,'BEHIND EVERY RELEASE',W-80,105,'right',3);
    // headline — Nyght
    x.fillStyle='#efebe3';x.textAlign='left';
    x.font='300 86px Nyght';x.fillText('Are you',80,300);
    x.font='italic 300 86px Nyght';var ry=402;x.fillText('Release-Ready',80,ry);
    var rw=x.measureText('Release-Ready').width;
    x.font='italic 400 42px Nyght';var tmw=x.measureText('™').width;x.fillText('™',80+rw+8,ry-44);
    x.font='italic 300 86px Nyght';x.fillText('?',80+rw+8+tmw+8,ry);
    // score
    x.fillStyle='#d9fa87';x.font='600 26px InterV';tracked(x,'RELEASE READINESS SCORE',80,516,'left',3);
    x.fillStyle='#efebe3';x.font='300 210px Nyght';x.textAlign='left';x.fillText(String(R.score),78,694);
    var sw=x.measureText(String(R.score)).width;
    x.fillStyle='rgba(239,235,227,.4)';x.font='400 46px InterV';x.fillText('/100',78+sw+18,694);
    // category breakdown
    var keys=Object.keys(PILLARS),by=800,step=74;
    keys.forEach(function(k,i){
      var pct=R.pil[k].m?Math.round(R.pil[k].s/R.pil[k].m*100):0,yy=by+i*step;
      x.fillStyle='rgba(239,235,227,.72)';x.font='400 31px InterV';x.textAlign='left';x.fillText(PILLARS[k],80,yy);
      x.fillStyle='rgba(239,235,227,.5)';x.font='500 29px InterV';x.textAlign='right';x.fillText(pct+'%',W-80,yy);x.textAlign='left';
      var tx=80,tw=W-160,ty=yy+15,th=13;
      roundRect(x,tx,ty,tw,th,7);x.fillStyle='rgba(239,235,227,.09)';x.fill();
      roundRect(x,tx,ty,Math.max(th,tw*pct/100),th,7);x.fillStyle='#d9fa87';x.fill();
    });
    // footer — url in a meta-label pill
    x.font='600 25px InterV';x.letterSpacing='2.5px';var urlT='RELEASEREADY.TEAMROLLOUTS.COM';var uw=x.measureText(urlT).width;x.letterSpacing='0px';
    var pw=uw+56,ph=58,px0=80,py0=H-116;
    roundRect(x,px0,py0,pw,ph,ph/2);x.strokeStyle='rgba(239,235,227,.22)';x.lineWidth=2;x.stroke();
    x.fillStyle='rgba(239,235,227,.62)';x.textBaseline='middle';tracked(x,urlT,px0+28,py0+ph/2+1,'left',2.5);x.textBaseline='alphabetic';
  }
  $('#cardDl').addEventListener('click',function(){
    var cv=$('#cardCanvas');if(!cv.toBlob)return;
    cv.toBlob(function(blob){
      var a=document.createElement('a');a.href=URL.createObjectURL(blob);
      a.download='release-ready-score'+(st.release?('-'+st.release.replace(/\s+/g,'-').toLowerCase()):'')+'.png';
      document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href);},1500);
    },'image/png');
  });

  /* ── reset ── */
  function reset(){
    st={release:'',weeks:null,name:'',email:'',i:0,ans:new Array(Q.length).fill(null)};
    $('#rname').value='';$('#cname').value='';$('#cemail').value='';
    setupNext.disabled=true;capNext.disabled=true;
    [].forEach.call($('#timing').children,function(c){c.classList.remove('on');});
    $('#dialFill').style.strokeDashoffset=427;$('#meterFill').style.width='0%';
    show('splash');
  }
  $('#reset').addEventListener('click',reset);
  $('#restart').addEventListener('click',reset);

  /* ── tick off a recommendation (UI-only satisfaction) ── */
  $('#nextList').addEventListener('click',function(e){var t=e.target.closest('.task');if(t)t.classList.toggle('done');});

  /* ── util ── */
  function animateNum(el,from,to,ms){
    var start=null,dur=ms||600;
    function step(ts){if(!start)start=ts;var p=Math.min(1,(ts-start)/dur);el.textContent=Math.round(from+(to-from)*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(step);}
    requestAnimationFrame(step);
  }

  /* ── access gate (temporary; only the SHA-256 hash lives here, never the password) ── */
  (function(){
    var GATE_HASH='84d40862612dc08858f628788b54d1aa8c95264f765e25e3702da6a0705bf114';
    var gate=$('#gate'),form=$('#gateForm'),pw=$('#gatePw'),err=$('#gateErr');
    if(!gate)return;
    function unlock(remember){
      if(remember){try{localStorage.setItem('rr_access','ok');}catch(e){}}
      gate.classList.add('unlocked');
      setTimeout(function(){gate.hidden=true;},480);
      var sp=$('#splash');if(sp&&sp.classList.contains('is-live'))playReveal(sp);
    }
    var already=false;try{already=(localStorage.getItem('rr_access')==='ok');}catch(e){}
    if(already){gate.classList.add('unlocked');gate.hidden=true;}
    else{setTimeout(function(){pw&&pw.focus();},450);}
    function sha256hex(str){
      if(!(window.crypto&&crypto.subtle&&window.TextEncoder))return Promise.resolve(null);
      return crypto.subtle.digest('SHA-256',new TextEncoder().encode(str)).then(function(h){
        return Array.prototype.map.call(new Uint8Array(h),function(b){return ('0'+b.toString(16)).slice(-2);}).join('');
      });
    }
    form.addEventListener('submit',function(e){
      e.preventDefault();
      sha256hex(pw.value).then(function(hex){
        if(hex===GATE_HASH){unlock(true);}
        else{err.classList.add('show');gate.classList.add('shake');
          setTimeout(function(){gate.classList.remove('shake');},460);pw.select();}
      });
    });
    pw&&pw.addEventListener('input',function(){err.classList.remove('show');});
  })();

  /* ── init: play the splash entrance ── */
  playReveal($('#splash'));
})();
