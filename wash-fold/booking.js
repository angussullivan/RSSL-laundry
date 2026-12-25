/* No personal details or card data are persisted in browser storage. */
(() => {
  const cfg = window.WASH_FOLD_CONFIG || {enabled:false};
  const preview = window.WASH_FOLD_PREVIEW_ONLY === true || new URLSearchParams(location.search).get('preview') === '1';
  const $ = id => document.getElementById(id);
  let humanToken = '';
  let busy = false, requestId = crypto.randomUUID(), previousPayload = '';
  const locale=()=>window.SiteI18n?.language==='en'?'en-AU':(window.SiteI18n?.language||'en-AU');
  const tr=(key,values={})=>window.SiteI18n?.t(key,values)||key;
  let shownDates=[],lastPreview=null,lastTestAlert=null;
  const money = cents => new Intl.NumberFormat(locale(),{style:'currency',currency:'AUD'}).format(cents/100);
  function quote(){
    const kg = Number($('weight').value);
    const cents = Math.max(4000, Math.round(kg*10)*80) + ($('detergent').value==='standard'?0:300);
    $('total').textContent = Number.isFinite(cents) && kg>0 ? money(cents) : '—';
    return cents;
  }
  $('weight').addEventListener('input',quote); $('detergent').addEventListener('change',quote);
  function previewDates(){
    const parts = new Intl.DateTimeFormat('en-CA',{timeZone:'Australia/Sydney',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
    const p = Object.fromEntries(parts.map(p=>[p.type,p.value]));
    const start = new Date(`${p.year}-${p.month}-${p.day}T12:00:00Z`);
    return Array.from({length:28},(_,i)=>{
      const d=new Date(start);d.setUTCDate(d.getUTCDate()+i);
      return {date:d.toISOString().slice(0,10),available:d.getUTCDay()!==0&&(i!==0||Number(p.hour)<10)?2:0};
    });
  }
  async function api(action,body){
    const response=await fetch(cfg.apiUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...body})});
    const data=await response.json();if(!response.ok)throw new Error(data.error||'We could not complete that request. Please try again.');return data;
  }
  function loadHumanCheck(){
    if(preview||!cfg.enabled||cfg.mode!=='production')return;
    if(!cfg.turnstileSiteKey){$('checkout').disabled=true;$('service-message').textContent='Online bookings are not ready yet.';return;}
    const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.onload=()=>window.turnstile.render('#human-check',{sitekey:cfg.turnstileSiteKey,callback:token=>{humanToken=token;},'expired-callback':()=>{humanToken='';}});document.head.append(script);
  }
  async function loadDates(){
    if(!cfg.enabled&&!preview){$('service-date').disabled=true;$('service-date').replaceChildren(new Option('Bookings opening soon',''));$('service-message').textContent='Wash & fold is coming soon. Explore your price below; online bookings are not open yet.';return;}
    try{
      const dates=preview?previewDates():(await api('availability',{})).dates;
      shownDates=dates;renderDates();
      $('service-date').disabled=false;
      $('service-message').textContent=preview?tr('testNotice'):cfg.mode==='sandbox'?'Test checkout — use CBA test cards only. No real bookings.':'Two bookings per day. Reserve your preferred day below.';
      $('checkout').textContent=preview?tr('testButton'):'Continue to secure payment';$('checkout').disabled=false;loadHumanCheck();
    }catch(e){$('service-date').disabled=true;$('service-date').replaceChildren(new Option('Dates temporarily unavailable',''));$('service-message').textContent='Online booking is temporarily unavailable. Please try again later or text us.';}
  }
  $('booking-form').addEventListener('submit',async e=>{
    e.preventDefault();if(busy||(!cfg.enabled&&!preview))return;
    if(!$('booking-form').reportValidity())return;
    const payload=Object.fromEntries(new FormData(e.target));payload.estimated_kg=Number(payload.estimated_kg);payload.accepted_terms=true;
    if(preview){
      if(!cfg.testAlertsEnabled){lastPreview=payload;renderSummary();$('result').focus();return;}
      const serial=JSON.stringify(payload);
      if(previousPayload&&previousPayload!==serial)requestId=crypto.randomUUID();
      previousPayload=serial;
      busy=true;$('checkout').disabled=true;$('result').className='';$('result').textContent=tr('testAlertSending');
      try{
        const receipt=await api('test_alert',{...payload,request_id:requestId});
        lastPreview=payload;lastTestAlert=receipt;renderSummary();
      }catch{
        lastPreview=null;lastTestAlert=null;$('result').className='error';$('result').textContent=tr('testAlertError');
      }finally{busy=false;$('checkout').disabled=false;$('result').focus();}
      return;
    }
    const serial=JSON.stringify(payload);if(previousPayload&&previousPayload!==serial)requestId=crypto.randomUUID();previousPayload=serial;
    if(cfg.mode==='production'&&!humanToken){$('result').textContent='Please complete the verification before continuing.';return;}
    busy=true;$('checkout').disabled=true;$('result').textContent='Reserving your day and opening secure checkout…';
    try{
      const data=await api('checkout',{...payload,request_id:requestId,turnstile_token:humanToken});
      const target=new URL(data.payment_url);
      if(!['https://sandbox.connectedpayments.commbank.com.au','https://connectedpayments.commbank.com.au'].includes(target.origin))throw new Error('Payment checkout is unavailable. Please contact us.');
      $('result').textContent=`Your reference is ${data.reference}. Your slot is held for 15 minutes. Complete payment to confirm.`;
      location.assign(target.href);
    }catch(e){$('result').textContent=e.message;$('result').className='error';$('result').focus();busy=false;$('checkout').disabled=false;humanToken='';if(window.turnstile)window.turnstile.reset();}
  });
  function renderDates(){
    if(!shownDates.length)return;
    const selected=$('service-date').value;
    $('service-date').replaceChildren(new Option(tr('chooseDay'),''));
    for(const d of shownDates){
      const label=new Intl.DateTimeFormat(locale(),{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(d.date+'T12:00:00Z'));
      const option=new Option(`${label} · ${d.available?tr('spots',{n:d.available}):tr('unavailable')}`,d.date);option.disabled=!d.available;$('service-date').add(option);
    }
    $('service-date').value=selected;
  }
  function renderSummary(){if(!lastPreview)return;const p=lastPreview;
    const date=new Intl.DateTimeFormat(locale(),{dateStyle:'medium',timeZone:'UTC'}).format(new Date(p.service_date+'T12:00:00Z'));
    $('result').textContent=tr('summary',{date,kg:p.estimated_kg,detergent:tr(p.detergent),price:money(Math.max(4000,Math.round(p.estimated_kg*10)*80)+(p.detergent==='standard'?0:300))})+(lastTestAlert?' '+tr('testAlertQueued',{ref:lastTestAlert.reference}):'');
  }
  window.addEventListener('site-language-change',()=>{quote();renderDates();renderSummary();});
  quote();loadDates();
})();
